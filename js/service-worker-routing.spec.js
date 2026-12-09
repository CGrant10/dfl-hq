import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const source = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const scope = 'https://example.com/dfl-hq/';
function worker({ offline = false, saved = {}, legacy = {}, bundle=null, release=null, failPath=null, htmlPath=null,startup=null,bootAssets=[],routes={},routeAssets={},clients=[],savedImages={},reply=null,storageFails=false,clock=()=>Date.now(),otherCaches=[] } = {}) {
  const handlers = {};
  const precached = [];
  const key = request => new URL(typeof request === 'string' ? request : request.url, scope).href;
  const entries = new Map([[`${scope}index.html`, new Response('Cached app shell', { headers: { 'Content-Type': 'text/html' } })],
    ...Object.entries(saved).map(([path, value]) => [new URL(path, scope).href, new Response(typeof value==='string'?value:value.body, { headers: { 'Content-Type': typeof value==='string'?'text/html':value.type } })])]);
  const imageEntries=new Map(Object.entries(savedImages).map(([path,value])=>[new URL(path,scope).href,new Response(value.body,{headers:{'Content-Type':value.type}})]));
  const cacheName=source.match(/const CACHE_NAME = "([^"]+)"/)[1],deletedCaches=[],cacheNames=new Set([cacheName,cacheName+'-images',...otherCaches]);
  const legacyEntries=new Map(Object.entries(legacy).map(([path,value])=>[new URL(path,scope).href,new Response(typeof value==='string'?value:value.body,{headers:{'Content-Type':typeof value==='string'?'application/javascript':value.type}})]));
  const match = async request => (entries.get(key(request))||legacyEntries.get(key(request)))?.clone();
  const currentMatch=async(request,options={})=>{
    const url=key(request),entry=entries.get(url)||(options.ignoreSearch?[...entries].find(([path])=>path.split('?')[0]===url.split('?')[0])?.[1]:null);
    return entry?.clone();
  };
  const fetch = vi.fn(async request => {
    if (offline) throw new Error('Offline');
    const url = key(request);
    if(reply)return reply(request);
    if(failPath&&url===new URL(failPath,scope).href)return new Response("Missing",{status:503});
    if(htmlPath&&url===new URL(htmlPath,scope).href)return new Response("Wrong document",{headers:{"Content-Type":"text/html"}});
    const image = /\.(?:webp|png|jpg|svg)$/.test(new URL(url).pathname);
    const script=new URL(url).pathname.endsWith('.js');
    return new Response(url === `${scope}index.html` ? 'Fresh app shell' : image ? 'Image bytes' : script?'Fresh module':'Design preview', {
      headers: { 'Content-Type': image ? 'image/webp' : script?'application/javascript':'text/html' },
    });
  });
  const runtime = {
    URL, Request, Response, fetch, console, AbortController, setTimeout, clearTimeout,
    Date:class extends Date{static now(){return clock()}},
    location: { origin: 'https://example.com' },
    caches: { match, keys:async()=>[...cacheNames],delete:async name=>{deletedCaches.push(name);return cacheNames.delete(name)},open: async name => {
      if(storageFails)throw Error('Cache storage unavailable');
      const values=name===cacheName+'-images'?imageEntries:entries;
      return {match:name===cacheName+'-images'?async request=>values.get(key(request))?.clone():currentMatch,
        add:async request=>precached.push(request),put:async(request,response)=>values.set(key(request),response),
        keys:async()=>[...values.keys()].map(url=>new Request(url)),delete:async request=>values.delete(key(request))};
    } },
    self: { clients:{matchAll:async()=>clients,claim:async()=>{}},registration: { scope },skipWaiting:async()=>{},addEventListener: (name, callback) => { handlers[name] = callback; } },
  };
  if(bundle!==null)runtime.importScripts=()=>{
    runtime.self.DFL_BUNDLE_RELEASE=release||JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version;
    runtime.self.DFL_BUNDLE_SHELL=bundle;
    if(startup){runtime.self.DFL_BUNDLE_STARTUP=startup;runtime.self.DFL_BOOT_ASSETS=bootAssets;runtime.self.DFL_BUNDLE_ROUTES=routes;runtime.self.DFL_ROUTE_ASSETS=routeAssets;}
  };
  runInNewContext(source,runtime);
  return {
    fetch,imageEntries,entries,deletedCaches,seedCache:name=>cacheNames.add(name),
    async activate(){let pending;handlers.activate({waitUntil:promise=>pending=promise});await pending;},
    releaseMessage(data,port){handlers.message({data,ports:port?[port]:[]});},
    async install(){let pending;handlers.install({waitUntil:promise=>pending=promise});await pending;return precached;},
    async warm(){let pending;handlers.message({data:{type:'DFL_CACHE_EXTRAS'},source:{url:scope},waitUntil:promise=>pending=promise});await pending;return precached;},
    async request(path,options={}) {
      let response;
      const pending = [];
      const {mode='navigate',destination='document',...init}=options;
      const request=new Request(new URL(path,scope),{...init,mode:mode==='navigate'?'cors':mode});
      Object.defineProperties(request,{mode:{value:mode},destination:{value:destination}});
      handlers.fetch({
        request,
        waitUntil: promise => pending.push(promise), respondWith: promise => { response = promise; },
      });
      const result = await response;
      await Promise.all(pending);
      return result;
    },
    navigate(path){return this.request(path);},
  };
}

describe('installed app worker navigation', () => {
  const imageOptions={mode:'cors',destination:'image'};
  const image=(body,headers={})=>new Response(body,{headers:{'Content-Type':'image/webp',...headers}});
  it('displays the fresh artwork on its first request instead of showing a stale cached frame',async()=>{
    const sw=worker({saved:{'assets/arcade-champion.webp':{body:'Old artwork',type:'image/webp'}}});
    const response=await sw.request('assets/arcade-champion.webp',imageOptions);
    expect(await response.text()).toBe('Image bytes');expect(sw.fetch.mock.calls[0][0].cache).toBe('no-cache');
    expect(await sw.imageEntries.get(scope+'assets/arcade-champion.webp').clone().text()).toBe('Image bytes');
  });
  it('shares repeated image requests and rechecks changed pixels after a minute without a timer loop',async()=>{
    let now=1000,pixels='First photo',finish;
    const sw=worker({clock:()=>now,reply:()=>new Promise(resolve=>finish=()=>resolve(image(pixels)))});
    const first=sw.request('assets/photo.webp',imageOptions),second=sw.request('assets/photo.webp',imageOptions);
    await vi.waitFor(()=>expect(finish).toBeTypeOf('function'));finish();
    expect(await(await first).text()).toBe('First photo');expect(await(await second).text()).toBe('First photo');expect(sw.fetch).toHaveBeenCalledTimes(1);
    pixels='Updated photo';now+=30000;
    expect(await(await sw.request('assets/photo.webp',imageOptions)).text()).toBe('First photo');expect(sw.fetch).toHaveBeenCalledTimes(1);
    now+=31000;finish=null;const updated=sw.request('assets/photo.webp',imageOptions);await vi.waitFor(()=>expect(finish).toBeTypeOf('function'));finish();
    expect(await(await updated).text()).toBe('Updated photo');expect(sw.fetch).toHaveBeenCalledTimes(2);
  });
  it.each(['reload','no-cache','no-store'])('honors an explicit image %s immediately',async cache=>{
    let pixels='Initial';const sw=worker({reply:async()=>image(pixels)});
    await sw.request('assets/photo.webp',imageOptions);pixels='Changed';
    expect(await(await sw.request('assets/photo.webp',{...imageOptions,cache})).text()).toBe('Changed');expect(sw.fetch).toHaveBeenCalledTimes(2);
  });
  it('preserves signed photo URLs and credentials without adding cache-busting parameters',async()=>{
    const path='https://league.supabase.co/storage/v1/object/sign/avatar/photo.webp?token=a%2Bb&download=0',sw=worker({reply:async()=>image('Uploaded photo')});
    expect(await(await sw.request(path,{...imageOptions,credentials:'include'})).text()).toBe('Uploaded photo');
    const sent=sw.fetch.mock.calls[0][0];expect(sent.url).toBe(path);expect(sent.credentials).toBe('include');expect(sent.cache).toBe('no-cache');
  });
  it('refreshes Sleeper avatars without a file extension while leaving API responses alone',async()=>{
    const sw=worker({reply:async()=>image('Current avatar')});
    expect(await(await sw.request('https://sleepercdn.com/avatars/thumbs/avatar-hash',{mode:'no-cors',destination:'image'})).text()).toBe('Current avatar');
    expect(await sw.request('https://league.supabase.co/rest/v1/members',{mode:'cors',destination:''})).toBeUndefined();expect(sw.fetch).toHaveBeenCalledTimes(1);
  });
  it('keeps current offline artwork but never borrows images from retired caches or other revisions',async()=>{
    const saved={'assets/photo.webp':{body:'Current offline image',type:'image/webp'}};
    expect(await(await worker({offline:true,saved}).request('assets/photo.webp',imageOptions)).text()).toBe('Current offline image');
    const old=worker({offline:true,legacy:{'https://a.espncdn.com/photo.webp':{body:'Retired photo',type:'image/webp'}}});
    expect((await old.request('https://a.espncdn.com/photo.webp',imageOptions)).type).toBe('error');
    expect((await worker({offline:true,saved}).request('assets/photo.webp?revision=new',imageOptions)).type).toBe('error');
  });
  it('does not overwrite a good image with HTML or an upstream failure',async()=>{
    const savedImages={'assets/photo.webp':{body:'Good image',type:'image/webp'}};
    for(const reply of [async()=>new Response('Login page',{headers:{'Content-Type':'text/html'}}),async()=>new Response('Unavailable',{status:503})]){
      const sw=worker({savedImages,reply});expect(await(await sw.request('assets/photo.webp',imageOptions)).text()).toBe('Good image');
      expect(await sw.imageEntries.get(scope+'assets/photo.webp').clone().text()).toBe('Good image');
    }
  });
  it.each([404,410])('removes explicitly deleted images from both current caches: %s',async status=>{
    const photo={body:'Removed image',type:'image/webp'},sw=worker({saved:{'assets/photo.webp':photo},savedImages:{'assets/photo.webp':photo},reply:async()=>new Response('Gone',{status})});
    expect((await sw.request('assets/photo.webp',imageOptions)).status).toBe(status);
    expect(sw.imageEntries.has(scope+'assets/photo.webp')).toBe(false);expect(sw.entries.has(scope+'assets/photo.webp')).toBe(false);
  });
  it('still displays images when Cache Storage is unavailable',async()=>{
    expect(await(await worker({storageFails:true}).request('assets/photo.webp',imageOptions)).text()).toBe('Image bytes');
  });
  it('does not retain images marked no-store',async()=>{
    const sw=worker({reply:async()=>image('Private image',{'Cache-Control':'no-store'})});
    expect(await(await sw.request('assets/photo.webp',imageOptions)).text()).toBe('Private image');expect(sw.imageEntries.size).toBe(0);
  });
  const opaqueImage=()=>{
    const r=new Response('');Object.defineProperties(r,{type:{value:'opaque'},status:{value:0},ok:{value:false},clone:{value:opaqueImage}});return r;
  };
  it('keeps a trusted opaque photo offline without returning it to a CORS fetch',async()=>{
    let offline=false;const path='https://sleepercdn.com/avatars/thumbs/current-avatar';
    const sw=worker({reply:async()=>{if(offline)throw Error('Offline');return opaqueImage()}});
    expect((await sw.request(path,{mode:'no-cors',destination:'image'})).type).toBe('opaque');offline=true;
    expect((await sw.request(path,{mode:'no-cors',destination:'image'})).type).toBe('opaque');expect(sw.fetch).toHaveBeenCalledTimes(1);
    expect((await sw.request(path,{mode:'cors',destination:'image',cache:'reload'})).type).toBe('error');
  });
  it('does not persist an opaque image from an unrecognized private host',async()=>{
    const sw=worker({reply:async()=>opaqueImage()});
    expect((await sw.request('https://private.example/photo.webp',{mode:'no-cors',destination:'image'})).type).toBe('opaque');expect(sw.imageEntries.size).toBe(0);
  });
  it('bounds accumulated image variants without clearing saved league data',async()=>{
    const sw=worker();for(let i=0;i<208;i++)await sw.request('assets/photo-'+i+'.webp',imageOptions);
    expect(sw.imageEntries.size).toBe(192);expect(sw.entries.has(scope+'index.html')).toBe(true);
  });
  it('retires old artwork caches during activation and preserves current images and Sleeper data',async()=>{
    const current='dfl-hq-v'+JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version;
    const sw=worker({otherCaches:['dfl-hq-v1.379.0','dfl-hq-v1.639.0-images','dfl-sleeper-players-v1','unrelated-app-cache']});
    await sw.activate();expect(sw.deletedCaches).toEqual(['dfl-hq-v1.379.0','dfl-hq-v1.639.0-images']);expect(sw.deletedCaches).not.toContain(current+'-images');
  });
  it('cleans up a retired cache recreated by an old client before optional warming',async()=>{
    const sw=worker();await sw.activate();sw.seedCache('dfl-hq-v1.379.0-images');await sw.warm();
    expect(sw.deletedCaches).toContain('dfl-hq-v1.379.0-images');
  });
  it('caches the soft opening halo for offline launch and defers other artwork until after the first route',async()=>{
    const sw=worker({bundle:['./js/bundle/test/app.js']});const initial=[...await sw.install()];
    expect(initial.filter(r=>r.url.includes('/assets/')).map(r=>r.url)).toEqual([scope+'assets/loading-soft-halo.webp']);
    const warmed=await sw.warm();expect(warmed.some(r=>r.url.endsWith('/assets/dfl-daily-hero.webp'))).toBe(true);
    expect(warmed.filter(r=>r.url.endsWith('/assets/loading-soft-halo.webp'))).toHaveLength(1);
  });
  it('activates with only startup dependencies and the open route; unrelated pages warm afterward',async()=>{
    const app='./js/bundle/test/app.js',home='./js/bundle/test/pages/home.js',book='./js/bundle/test/pages/sportsbook.js',unused='./js/bundle/test/pages/golf.js';
    const sw=worker({bundle:[app,home,book,unused],startup:[app,home],bootAssets:['./index.html'],routes:{sportsbook:[book]},routeAssets:{sportsbook:['./css/sportsbook.css']},clients:[{url:scope+'#/sportsbook?product=pickem'}]});
    const assets=await sw.install();expect(sw.fetch.mock.calls.map(([r])=>r.url)).toEqual([app,home,book].map(path=>new URL(path,scope).href));
    expect(assets.some(r=>r.url===scope+'css/sportsbook.css')).toBe(true);expect(sw.fetch.mock.calls.some(([r])=>r.url.startsWith('https://cdn.'))).toBe(false);
    await sw.warm();expect(sw.fetch.mock.calls.some(([r])=>r.url.endsWith('/pages/golf.js'))).toBe(true);
  });
  it('does not let a broken unused page block initial activation',async()=>{
    const app='./js/bundle/test/app.js',unused='./js/bundle/test/pages/golf.js';
    const sw=worker({bundle:[app,unused],startup:[app],failPath:unused});await expect(sw.install()).resolves.toBeDefined();await expect(sw.warm()).resolves.toBeDefined();
  });
  it('still rejects a missing critical startup module',async()=>{
    const app='./js/bundle/test/app.js';await expect(worker({bundle:[app],startup:[app],failPath:app}).install()).rejects.toThrow('Application module unavailable');
  });
  it('does not re-download an immutable cached bundle during normal navigation',async()=>{
    const path='./js/bundle/test/app.js',sw=worker({bundle:[path],saved:{[path]:{body:'Cached release module',type:'application/javascript'}}});
    expect(await(await sw.request(path,{mode:'cors',destination:'script',cache:'default'})).text()).toBe('Cached release module');expect(sw.fetch).not.toHaveBeenCalled();
  });
  it('installs the compiled graph without fetching a duplicate raw app graph',async()=>{
    const files=['./js/bundle/test/app.js','./js/bundle/test/pages/calendar.js'],sw=worker({bundle:files});
    const other=await sw.install();
    expect(sw.fetch.mock.calls.map(([r])=>r.url)).toEqual(files.map(p=>new URL(p,scope).href));
    expect(other.some(r=>r.url.endsWith('/js/app.js'))).toBe(false);
    expect(other.some(r=>r.url.endsWith('/js/workers/trade-offers.js'))).toBe(true);
  });
  it.each(['missing','html'])('rejects an incomplete bundle instead of activating a broken release: %s',async failure=>{
    const path='./js/bundle/test/app.js',sw=worker({bundle:[path],[failure==='missing'?'failPath':'htmlPath']:path});
    await expect(sw.install()).rejects.toThrow('Application module unavailable');
  });
  it('rejects an empty or mismatched worker bundle manifest',()=>{
    expect(()=>worker({bundle:[]})).toThrow('release mismatch');
    expect(()=>worker({bundle:['./js/bundle/test/app.js'],release:'1.379.0'})).toThrow('release mismatch');
  });
  it('serves a cached compiled page under a fresh Retry URL offline',async()=>{
    const path='js/bundle/test/pages/calendar.js',sw=worker({offline:true,bundle:['./'+path],saved:{[path]:{body:'Current compiled page',type:'application/javascript'}}});
    const response=await sw.request(path+'?recovery=1',{mode:'cors',destination:'script'});
    expect(await response.text()).toBe('Current compiled page');
  });
  it('does not boot an old module from a retired cache recreated by a late request',async()=>{
    const sw=worker({legacy:{'js/team-analyzer.js':'Retired model'}});
    expect(await (await sw.request('js/team-analyzer.js',{mode:'cors',destination:'script'})).text()).toBe('Fresh module');
  });
  it('does not borrow an uncached local module from an older release while offline',async()=>{
    const sw=worker({offline:true,legacy:{'js/pages/uncached-example.js':'Retired page'}});
    expect((await sw.request('js/pages/uncached-example.js',{mode:'cors',destination:'script'})).type).toBe('error');
  });
  it('reports the controlling release without responding to unrelated messages',()=>{
    const sw=worker(),postMessage=vi.fn();
    sw.releaseMessage({type:'DFL_APP_RELEASE'},{postMessage});
    expect(postMessage).toHaveBeenCalledWith({release:JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version});
    sw.releaseMessage({type:'unrelated'},{postMessage});
    sw.releaseMessage({type:'DFL_APP_RELEASE'});
    expect(postMessage).toHaveBeenCalledTimes(1);
  });
  it('revalidates HTTP cache entries when constructing a new release cache',async()=>{
    const requests=await worker().install();
    expect(requests.length).toBeGreaterThan(100);
    expect(requests.every(request=>request.cache==='no-cache')).toBe(true);
    expect(requests.some(request=>request.url===`${scope}js/team-analyzer.js`)).toBe(true);
  });
  it.each(['reload','no-cache','no-store'])('waits for current script code when an update requests %s',async cache=>{
    const sw=worker({saved:{'js/team-analyzer.js':{body:'Old module',type:'application/javascript'}}});
    const response=await sw.request('js/team-analyzer.js',{mode:'cors',destination:'script',cache});
    expect(await response.text()).toBe('Fresh module');
  });
  it('keeps ordinary script requests fast while revalidating their cache',async()=>{
    const sw=worker({saved:{'js/team-analyzer.js':{body:'Cached module',type:'application/javascript'}}});
    expect(await (await sw.request('js/team-analyzer.js',{mode:'cors',destination:'script',cache:'default'})).text()).toBe('Cached module');
  });
  it('retains a valid module for offline update requests without serving HTML as script',async()=>{
    const sw=worker({offline:true,saved:{'js/team-analyzer.js':{body:'Cached module',type:'application/javascript'}}});
    expect(await (await sw.request('js/team-analyzer.js',{mode:'cors',destination:'script',cache:'reload'})).text()).toBe('Cached module');
    const wrong=worker({offline:true,saved:{'js/team-analyzer.js':'Cached HTML'}});
    expect((await wrong.request('js/team-analyzer.js',{mode:'cors',destination:'script',cache:'reload'})).type).toBe('error');
  });
  it.each(['./', 'index.html', './#/home', './#/trade'])('keeps the cached app shell at the app entry %s', async path => {
    const sw = worker();
    expect(await (await sw.navigate(path)).text()).toBe('Cached app shell');
    expect(sw.fetch.mock.calls[0][0].url).toBe(`${scope}index.html`);
  });
  it('waits for fresh app HTML when the update button adds its query', async () => {
    const sw = worker();
    expect(await (await sw.navigate('./?u=release')).text()).toBe('Fresh app shell');
  });
  it.each(['design/home-options/', 'design/home-options/index.html', 'design/home-options/?u=preview'])('opens the standalone page itself at %s', async path => {
    const sw = worker();
    expect(await (await sw.navigate(path)).text()).toBe('Design preview');
    expect(sw.fetch.mock.calls[0][0].url).toBe(new URL(path, scope).href);
  });
  it('opens an image with its image response rather than HTML', async () => {
    const sw = worker();
    const response = await sw.navigate('design/home-options/option-1.webp');
    expect(response.headers.get('Content-Type')).toBe('image/webp');
    expect(await response.text()).toBe('Image bytes');
  });
  it('keeps the app available offline', async () => {
    expect(await (await worker({ offline: true }).navigate('./')).text()).toBe('Cached app shell');
  });
  it('uses a previously cached standalone page when offline', async () => {
    const sw = worker({ offline: true, saved: { 'design/home-options/': 'Saved design preview' } });
    expect(await (await sw.navigate('design/home-options/')).text()).toBe('Saved design preview');
  });
  it('does not replace an uncached standalone page with the app while offline', async () => {
    const response = await worker({ offline: true }).navigate('design/home-options/');
    expect(response.type).toBe('error');
    expect(response.status).toBe(0);
  });
});
