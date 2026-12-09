"""Actual old/new DFL workers and browser HTTP cache; no league services used."""
import json,os,re,subprocess,threading
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('DFL_IMAGE_REVIEW_DIR','/tmp/dfl-image-review'));OUT.mkdir(parents=True,exist_ok=True)
NEW=(ROOT/'version.txt').read_text().strip();OLD='1.639.0'
old_worker=subprocess.check_output(['git','show','6ff0a1dc:sw.js'],cwd=ROOT,text=True)
state={'new':False,'image_requests':[]}
def svg(new):
 return ('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" fill="'+('#efc94c' if new else '#c8102e')+'"/><text x="24" y="70" font-family="sans-serif" font-size="28">'+('CURRENT' if new else 'OLD')+'</text></svg>').encode()
HTML=b'''<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>DFL image cache verification</title><style>body{background:#191816;color:#fff4d7;font:16px system-ui;padding:20px}img{display:block;margin:20px 0;max-width:100%}</style><h1>DFL image cache</h1><p id="status">Artwork fixture</p><img id="art" src="assets/arcade-champion.webp"><script>window.loaded=false;const art=document.getElementById('art');art.onload=()=>window.loaded=true;if(art.complete&&art.naturalWidth)window.loaded=true;</script>'''
class H(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def send(self,body,kind,cache='no-store',etag=None):
  self.send_response(200);self.send_header('Content-Type',kind);self.send_header('Cache-Control',cache)
  if etag:self.send_header('ETag',etag)
  self.end_headers();self.wfile.write(body if isinstance(body,bytes) else body.encode())
 def do_GET(self):
  path=self.path.split('?')[0]
  if path=='/dfl-hq/sw.js':return self.send((ROOT/'sw.js').read_text() if state['new'] else old_worker,'application/javascript')
  if '/js/bundle/' in path and path.endswith('/precache.js'):
   v=NEW if state['new'] else OLD;module='./js/bundle/'+v+'/app.js'
   return self.send('self.DFL_BUNDLE_RELEASE='+json.dumps(v)+';self.DFL_BUNDLE_SHELL=['+json.dumps(module)+'];self.DFL_BUNDLE_STARTUP=['+json.dumps(module)+'];self.DFL_BOOT_ASSETS=["./index.html"];self.DFL_BUNDLE_ROUTES={};self.DFL_ROUTE_ASSETS={};','application/javascript')
  if '/js/bundle/' in path:return self.send('export {};','application/javascript')
  if path.endswith('/assets/arcade-champion.webp'):
   state['image_requests'].append({'new':state['new'],'path':self.path,'cache':self.headers.get('Cache-Control'),'ifNoneMatch':self.headers.get('If-None-Match')})
   return self.send(svg(state['new']),'image/svg+xml','public, max-age=31536000','"new-art"' if state['new'] else '"old-art"')
  if path.endswith('/missing.webp'):
   self.send_response(404);self.end_headers();return
  if path.endswith('/image-review.html') or path.endswith('/index.html') or path=='/dfl-hq/':return self.send(HTML,'text/html')
  self.send_response(404);self.end_headers()
server=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}/dfl-hq/'
checks=[]
def check(name,ok):
 checks.append({'name':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('DFL_REVIEW_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':390,'height':844},service_workers='allow');page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'image-review.html');page.wait_for_function('loaded')
 def pixel():return page.evaluate("()=>{const c=document.createElement('canvas');c.width=240;c.height=120;c.getContext('2d').drawImage(document.getElementById('art'),0,0);return [...c.getContext('2d').getImageData(2,2,1,1).data].slice(0,3)}")
 check('old image was resident in browser HTTP cache',pixel()==[200,16,46])
 page.evaluate("navigator.serviceWorker.register('sw.js',{updateViaCache:'none'})");page.wait_for_function('!!navigator.serviceWorker.controller')
 page.evaluate("""async()=>{const k='dfl-hq-v1.639.0';const a=await caches.open(k);const r=await fetch('assets/arcade-champion.webp',{cache:'reload'});await a.put('assets/arcade-champion.webp',r);const data=await caches.open('dfl-sleeper-players-v1');await data.put('players.json',new Response('saved league data'));const old=await caches.open('dfl-hq-v1.379.0-images');await old.put('assets/arcade-champion.webp',new Response('retired image'));localStorage.setItem('dfl.review.preferences','keep me')}""")
 page.screenshot(path=str(OUT/'before.png'));state['new']=True
 page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();await new Promise(resolve=>{if(r.active?.scriptURL&&navigator.serviceWorker.controller){const channel=new MessageChannel();channel.port1.onmessage=e=>{if(e.data?.release==="""+json.dumps(NEW)+""")resolve();else navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true})};navigator.serviceWorker.controller.postMessage({type:'DFL_APP_RELEASE'},[channel.port2])}else navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true})})}""")
 page.wait_for_function("async()=>{const ch=new MessageChannel();return await new Promise(resolve=>{ch.port1.onmessage=e=>resolve(e.data.release==="+json.dumps(NEW)+");navigator.serviceWorker.controller.postMessage({type:'DFL_APP_RELEASE'},[ch.port2])})}")
 page.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration();await new Promise((resolve,reject)=>{const w=r.active;const timer=setTimeout(()=>reject(Error('Activation timed out')),30000);const ready=()=>{if(w.state==='activated'){clearTimeout(timer);w.removeEventListener('statechange',ready);resolve()}};w.addEventListener('statechange',ready);ready()})}""")
 check('old app and artwork caches were automatically retired',page.evaluate("async()=>!(await caches.keys()).some(k=>k.startsWith('dfl-hq-v')&&!k.startsWith('dfl-hq-v"+NEW+"'))"))
 check('Sleeper data and saved preferences survived the update',page.evaluate("async()=>await(await(await caches.open('dfl-sleeper-players-v1')).match('players.json')).text()==='saved league data'&&localStorage.getItem('dfl.review.preferences')==='keep me'"))
 # Seed a bad current-shell image too: an unchanged URL must not win over network.
 page.evaluate("async v=>{const c=await caches.open('dfl-hq-v'+v);await c.put('assets/arcade-champion.webp',new Response('<svg xmlns=\"http://www.w3.org/2000/svg\"/>',{headers:{'Content-Type':'image/svg+xml'}}))}",NEW)
 page.goto(base+'image-review.html?u='+NEW);page.wait_for_function('loaded')
 check('first displayed pixels after update are current despite the fresh HTTP entry',pixel()==[239,201,76])
 check('image refresh did not add a cache-busting query',all(x['path']=='/dfl-hq/assets/arcade-champion.webp' for x in state['image_requests']))
 image_count=len(state['image_requests'])
 page.evaluate("async()=>{const p=await Promise.all(Array.from({length:6},()=>fetch('assets/arcade-champion.webp')));return Promise.all(p.map(r=>r.text()))}")
 check('repeated views reuse the recently validated image',len(state['image_requests'])==image_count)
 page.screenshot(path=str(OUT/'after.png'));c.set_offline(True)
 check('current artwork remains available offline',page.evaluate("async()=>{const r=await fetch('assets/arcade-champion.webp',{cache:'reload'});return(await r.text()).includes('CURRENT')}"))
 # A retired worker can recreate an old cache after activation. Never borrow it.
 page.evaluate("async()=>{const old=await caches.open('dfl-hq-v1.379.0');await old.put('https://a.espncdn.com/retired.webp',new Response('retired pixels',{headers:{'Content-Type':'image/webp'}}))}")
 check('offline requests never borrow retired external images',page.evaluate("async()=>{try{await fetch('https://a.espncdn.com/retired.webp');return false}catch{return true}}"))
 check('cached JSON and preferences stay intact after offline image use',page.evaluate("async()=>await(await(await caches.open('dfl-sleeper-players-v1')).match('players.json')).text()==='saved league data'&&localStorage.getItem('dfl.review.preferences')==='keep me'"))
 check('no uncaught browser exceptions',not errors)
 c.close();b.close()
server.shutdown()
