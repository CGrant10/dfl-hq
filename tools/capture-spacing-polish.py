"""Actual shared CSS/controllers: rail gutters, labels, enlarged headers/icons."""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];FIXTURE=Path(os.environ['DFL_REVIEW_DIR']);OUT=Path(os.environ['DFL_SPACING_DIR']);OUT.mkdir(parents=True,exist_ok=True)
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  if self.path.split('?')[0]=='/spacing.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write((FIXTURE/'index.html').read_bytes());return
  super().do_GET()
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();checks=[];errors=[]
def check(name,ok):
 checks.append({'check':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for mode in ['light','dark']:
  for width in [320,390,430]:
   c=b.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,service_workers='block');c.route('https://**/*',lambda r:r.fulfill(content_type='image/png',body=(ROOT/'tools/fixtures/player-portrait.png').read_bytes()) if r.request.resource_type=='image' else r.abort());page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{server.server_port}/spacing.html');page.wait_for_function('window.reviewStage');page.evaluate('reviewSetTheme',mode);page.evaluate('document.fonts.ready');tag=f'{mode}/{width}'
   page.evaluate('''async()=>{
    document.documentElement.removeAttribute('data-app-boot');reviewStage.stop();typeof reviewPageMotion==='function'?reviewPageMotion():reviewPageMotion?.stop?.();window.root=document.querySelector('#view');root.dataset.route='analyzer';root.setAttribute('data-page-system','');
    const entrance=document.createElement('style');entrance.textContent='@keyframes spacing-rail-entry { from {transform:translateY(6px)} to {transform:none} } .spacing-rail-entry {animation:spacing-rail-entry 440ms ease-out}';document.head.append(entrance);const {icon}=await import('./js/icons.js');root.innerHTML=`<header class="page-head ta-page-head" style="display:flex;justify-content:space-between;align-items:center"><h1>Team Analyzer</h1><a class="btn ghost" href="#/keepers">Keepers</a></header><div id="hist-tabs" class="tabs tabscroll spacing-rail-entry" style="display:flex;overflow-x:auto;gap:8px"><button role="tab" aria-selected="true" style="flex:none;min-height:44px;white-space:nowrap">Weeks</button><button role="tab" style="flex:none;min-height:44px;white-space:nowrap">Hall of Fame</button><button role="tab" style="flex:none;min-height:44px;white-space:nowrap">Moments</button><button role="tab" style="flex:none;min-height:44px;white-space:nowrap">Yearbook</button></div><p><button class="btn ghost" id="icon-action">${icon('football',{size:18,className:'ico-sm'})}<span>Open Sleeper</span></button></p><p><button class="btn ghost" id="long-action">${icon('check',{size:18})}<span>Save selected trade targets</span></button></p>`;
    const {mountTabScrollCues}=await import('./js/tab-scroll-cues.js');window.mountCues=mountTabScrollCues;window.stopCues=mountCues(root);scrollTo({top:0,behavior:'instant'});
   }''');page.wait_for_timeout(180)
   def rail_check(label):
    check(tag+' '+label,page.evaluate('''()=>{const bar=document.querySelector('#hist-tabs'),b=bar.getBoundingClientRect();return [...document.querySelectorAll('.dfl-scroll-cue:not([hidden])')].every(c=>{const r=c.getBoundingClientRect();return r.left>=8&&r.right<=innerWidth-8&&(r.right<=b.left||r.left>=b.right)})}'''))
   rail_check('arrows have separate gutters outside tab text')
   page.locator('#hist-tabs button').last.focus();page.wait_for_timeout(450)
   check(tag+' keyboard reveals the entire final tab',page.locator('#hist-tabs button').last.evaluate('e=>{const r=e.getBoundingClientRect(),b=e.parentElement.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1}'));rail_check('final tab stays clear of the arrows')
   check(tag+' arrows realign after a finite page entrance',page.evaluate('''()=>{const b=document.querySelector('#hist-tabs').getBoundingClientRect();return [...document.querySelectorAll('.dfl-scroll-cue:not([hidden])')].every(e=>Math.abs(e.getBoundingClientRect().top-b.top)<1)}'''))
   page.locator('#hist-tabs').evaluate('e=>e.scrollLeft=0');page.wait_for_timeout(150);rail_check('manual swipe position is preserved')
   check(tag+' manual browsing does not snap to selected tab',page.locator('#hist-tabs').evaluate('e=>e.scrollLeft===0'))
   for size in [16,32]:
    page.evaluate('size=>document.documentElement.style.fontSize=size+"px"',size);page.wait_for_timeout(120)
    check(tag+f' header and icons fit at {size}px base',page.evaluate('''()=>{const nodes=[...root.querySelectorAll('.page-head h1,.page-head>a,#icon-action,#long-action')];return document.documentElement.scrollWidth<=innerWidth&&nodes.every(e=>{const r=e.getBoundingClientRect();return r.left>=15&&r.right<=innerWidth-15&&e.scrollWidth<=e.clientWidth+1})&&[...root.querySelectorAll('.btn>.ico')].every(e=>e.getBoundingClientRect().width===18)&&getComputedStyle(root.querySelector('#icon-action>.ico')).marginRight==='0px'}'''))
    page.screenshot(path=str(OUT/f'{mode}-{width}-{size}.png'))
   page.evaluate('document.documentElement.style.fontSize=""');page.set_viewport_size({'width':768,'height':844});page.wait_for_timeout(180)
   check(tag+' unnecessary gutters disappear on a wider screen',page.locator('#hist-tabs').get_attribute('data-tab-cue-rail') is None)
   page.set_viewport_size({'width':width,'height':844});page.wait_for_timeout(180);rail_check('resize restores only needed cues')
   page.evaluate('stopCues()');check(tag+' teardown restores rail geometry and removes cues',page.locator('.dfl-scroll-cue,[data-tab-cue-rail]').count()==0)
   check(tag+' route teardown preserves geometry for Back snapshots',page.evaluate('''()=>{window.stopCues=mountCues(root);const b=root.querySelector('#hist-tabs');b.scrollLeft=b.scrollWidth;const x=b.scrollLeft,w=b.clientWidth;stopCues({preserveLayout:true});return b.clientWidth===w&&b.scrollLeft===x&&!root.querySelector('.dfl-scroll-cue')}'''));c.close()
 check('no browser exceptions',not errors);b.close()
server.shutdown();print(json.dumps({'checks':len(checks),'errors':errors}))
