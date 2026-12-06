"""Shared action/empty/loading/profile review; local fixtures, no league writes."""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];FIXTURE=Path(os.environ['DFL_REVIEW_DIR']);OUT=Path(os.environ['DFL_ACTIONS_DIR']);OUT.mkdir(parents=True,exist_ok=True)
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  if self.path.split('?')[0]=='/cabinet-actions.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write((FIXTURE/'index.html').read_bytes());return
  super().do_GET()
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();checks=[];errors=[]
def check(name,ok):
 checks.append({'check':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for mode in ['light','dark']:
  for width in [320,390]:
   c=b.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,service_workers='block');c.route('https://**/*',lambda r:r.fulfill(content_type='image/png',body=(ROOT/'tools/fixtures/player-portrait.png').read_bytes()) if r.request.resource_type=='image' else r.abort());page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{server.server_port}/cabinet-actions.html');page.wait_for_function('window.reviewStage');page.evaluate('reviewSetTheme',mode);page.evaluate('document.fonts.ready');tag=f'{mode}/{width}'
   page.evaluate('''async()=>{
    document.documentElement.removeAttribute('data-app-boot');reviewStage.suspend('actions-review',true);window.root=document.getElementById('view');root.dataset.route='trade';root.innerHTML='<header><h1>Trades</h1></header><ul><li class="trade-watch-empty">Keep your trade targets here.</li></ul><button class="btn" id="save-target">Save target</button><div class="state is-error"><strong>Could not load offers.</strong><button class="btn">Retry</button></div>';
    window.idle=await import('./js/cabinet-page.js');window.stopIdle=idle.mountCabinetPage(root,{delay:200});window.actions=await import('./js/cabinet-feedback.js');scrollTo({top:0,behavior:'instant'});
   }''');page.wait_for_selector('.cabinet-bench');page.wait_for_function('document.querySelector(".cabinet-bench img").naturalWidth>0');page.wait_for_timeout(100)
   check(tag+' true empty state has a reserved bench; retry stays plain',page.locator('.trade-watch-empty.cabinet-empty').count()==1 and page.locator('.state.is-error .cabinet-idle').count()==0 and page.locator('.state.is-error button').text_content()=='Retry')
   check(tag+' readable empty state fits without decorative collision',page.locator('.trade-watch-empty').evaluate('e=>{const r=e.getBoundingClientRect(),b=e.querySelector(".cabinet-bench").getBoundingClientRect();return r.height>=64&&b.right<=r.left+70&&getComputedStyle(e).textAlign==="left"}') and page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
   page.screenshot(path=str(OUT/f'{mode}-{width}-empty.png'))
   for size in [16,32]:
    page.evaluate('size=>document.documentElement.style.fontSize=size+"px"',size);check(tag+f' empty state fits at {size}px base',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
   page.evaluate('document.documentElement.style.fontSize="";stopIdle();window.anchor=document.querySelector("#save-target");anchor.scrollIntoView({block:"center",behavior:"instant"})')
   check(tag+' zero/invalid SIN never celebrates',page.evaluate('actions.confirmCabinetAction(anchor,{kind:"sin",amount:0})===false&&actions.confirmCabinetAction(anchor,{kind:"sin",amount:NaN})===false'))
   page.evaluate('actions.confirmCabinetAction(anchor,{kind:"target"})');check(tag+' saved target confirms without changing its label',page.locator('.cabinet-confirm.is-saved').count()==1 and page.locator('#save-target').text_content()=='Save target')
   page.wait_for_timeout(650);check(tag+' saved feedback removes itself',page.locator('.cabinet-confirm').count()==0)
   page.evaluate('actions.confirmCabinetAction(anchor,{kind:"sin",amount:50})');page.wait_for_function('document.querySelector(".cabinet-confirm img")?.getAnimations().length>0');page.locator('.cabinet-confirm img').evaluate('e=>{const a=e.getAnimations()[0];a.pause();a.currentTime=160;const p=e.parentElement.getAnimations()[0];p.pause();p.currentTime=300}')
   page.screenshot(path=str(OUT/f'{mode}-{width}-coin.png'));check(tag+' coin stays inside phone',page.locator('.cabinet-confirm').evaluate('e=>{const r=e.getBoundingClientRect();return e.offsetWidth===32&&r.left>=0&&r.right<=innerWidth}'))
   page.evaluate('actions.confirmCabinetAction(anchor,{kind:"target"})');check(tag+' rapid confirmations replace instead of stacking',page.locator('.cabinet-confirm').count()==1)
   page.evaluate('document.documentElement.dataset.uiMotion="off";dispatchEvent(new Event("dfl:ui-motion-change"))');check(tag+' motion off cancels feedback',page.locator('.cabinet-confirm').count()==0 and page.evaluate('actions.confirmCabinetAction(anchor,{kind:"target"})===false'))
   page.evaluate('document.documentElement.dataset.uiMotion="on"');page.emulate_media(reduced_motion='reduce');check(tag+' reduced motion keeps confirmations static',page.evaluate('actions.confirmCabinetAction(anchor,{kind:"target"})===false'));page.emulate_media(reduced_motion='no-preference')
   page.evaluate('actions.confirmCabinetAction(anchor,{kind:"target"});dispatchEvent(new Event("resize"))');check(tag+' resize cleans up feedback',page.locator('.cabinet-confirm').count()==0)
   page.evaluate('''async()=>{const {routePlaceholder}=await import('./js/route-placeholder.js');root.innerHTML=routePlaceholder('clubhouse');scrollTo({top:0,behavior:'instant'})}''');page.wait_for_timeout(100);page.screenshot(path=str(OUT/f'{mode}-{width}-loading.png'));check(tag+' scoreboard loading never invents a number',page.locator('.loading-scoreboard').count()==1 and page.locator('.loading-scoreboard').inner_text()=='' and page.locator('#route-placeholder').get_attribute('aria-label')=='Loading Clubhouse')
   page.evaluate('''async()=>{
    window.profile=await import('./js/profile-route-motion.js');profile.mountProfileRouteMotion();location.hash='#/clubhouse';root.dataset.route='clubhouse';root.innerHTML='<header><h1>Clubhouse</h1></header><div class="clubhouse-game-side"><span class="dfl-team-mark" style="display:block;width:40px;height:40px"><img src="tools/fixtures/player-portrait.png" style="width:100%;height:100%"></span><a href="#/profile?id=7">Bayou Bombers</a></div>';scrollTo({top:0,behavior:'instant'});window.source=document.querySelector('.dfl-team-mark');window.link=root.querySelector('a');link.addEventListener('click',e=>e.preventDefault());link.click();location.hash='#/profile?id=7';window.previous={dataset:{route:'clubhouse'}};
    await profile.renderWithProfileMotion(()=>{root.dataset.route='profile';root.innerHTML='<header><h1>Team profile</h1></header><span class="dfl-team-mark ph-team-mark" style="display:block;width:80px;height:80px"><img src="tools/fixtures/player-portrait.png" style="width:100%;height:100%"></span><h2>Bayou Bombers</h2>';},previous,location.hash);
   }''');page.wait_for_timeout(100)
   check(tag+' profile connects the actual avatar',page.locator('.ph-team-mark').evaluate('e=>e.style.viewTransitionName==="dfl-profile-mark"'))
   page.wait_for_timeout(500);check(tag+' profile settles with no stale transition name',page.locator('.ph-team-mark').evaluate('e=>e.style.viewTransitionName===""') and page.evaluate('scrollY===0'))
   page.screenshot(path=str(OUT/f'{mode}-{width}-profile.png'));c.close()
 check('no browser exceptions',not errors);b.close()
server.shutdown();print(json.dumps({'checks':len(checks),'errors':errors}))
