"""Finite two-frame page-idle sprites, actual Home renderer and shared finish.
No league writes, push notifications, invented scores or broadcast rework.
"""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];FIXTURE=Path(os.environ.get('DFL_REVIEW_DIR',ROOT.parent/'dfl-review'));OUT=Path(os.environ.get('DFL_CABINET_DIR',FIXTURE/'life'));OUT.mkdir(parents=True,exist_ok=True)
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  if self.path.split('?')[0]=='/cabinet-life.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write((FIXTURE/'index.html').read_bytes());return
  super().do_GET()
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();checks=[];errors=[]
def check(name,ok):
 checks.append({'check':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for mode in ['light','dark']:
  for width in [320,390]:
   c=browser.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,service_workers='block');c.route('https://**/*',lambda r:r.fulfill(content_type='image/png',body=(ROOT/'tools/fixtures/player-portrait.png').read_bytes()) if r.request.resource_type=='image' else r.abort())
   page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{server.server_port}/cabinet-life.html');page.wait_for_function('window.reviewStage');page.evaluate('reviewSetTheme',mode);page.evaluate('document.fonts.ready');tag=f'{mode}/{width}'
   page.evaluate('''async()=>{
    document.documentElement.removeAttribute('data-app-boot');reviewStage.suspend('life-review',true);
    const root=document.querySelector('#view');window.pageGeometry=()=>{const box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};return [root.scrollHeight,...[...root.querySelectorAll('.home-team-name,.home-team-total,.home-reel-feature h2')].map(box)]};
    window.beforeGeometry=pageGeometry();const {mountCabinetPage}=await import('./js/cabinet-page.js');window.mountCabinetPage=mountCabinetPage;window.lifeStop=mountCabinetPage(root,{delay:200,interval:10000});
   }''');page.wait_for_timeout(250)
   slots=page.locator('.cabinet-idle').evaluate_all('ns=>ns.map(n=>({hidden:n.hidden,title:n.parentElement.textContent.trim(),rect:n.getBoundingClientRect().toJSON()}))');print('SLOTS',tag,json.dumps(slots),flush=True)
   check(tag+' decorative sprites preserve page and score geometry',page.evaluate('JSON.stringify(beforeGeometry)===JSON.stringify(pageGeometry())'))
   check(tag+' at most three small original sideline sprites',1<=len(slots)<=3 and page.locator('.cabinet-idle').evaluate_all('ns=>ns.every(n=>n.getAttribute("aria-hidden")==="true"&&getComputedStyle(n).pointerEvents==="none"&&n.offsetWidth<=40)'))
   target=page.locator('.cabinet-idle:not([hidden])').first;target.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})');page.wait_for_selector('[data-arcade-playing]',state='attached',timeout=5000)
   frame=page.locator('[data-arcade-playing]').evaluate('e=>{const image=e.querySelector("img"),a=image.getAnimations()[0];a.pause();a.currentTime=100;const rest=getComputedStyle(image).transform;a.currentTime=350;const action=getComputedStyle(image).transform;return {rest,action}}')
   check(tag+' real two-frame poses switch without moving text',frame['rest']!=frame['action'])
   page.screenshot(path=str(OUT/f'{mode}-{width}-idle.png'))
   page.locator('[data-arcade-playing]').evaluate('e=>{const a=e.querySelector("img").getAnimations()[0];a.currentTime=1550;a.play()}');page.wait_for_timeout(250)
   check(tag+' short idle action settles back to its resting pose',page.locator('[data-arcade-playing]').count()==0 and page.locator('.cabinet-idle img').evaluate_all('ns=>ns.every(n=>n.getAnimations().length===0)'))
   page.evaluate("document.documentElement.dataset.uiMotion='off';dispatchEvent(new Event('dfl:ui-motion-change'))");page.wait_for_timeout(350)
   check(tag+' motion off leaves readable static sprites',page.locator('[data-arcade-playing]').count()==0 and target.is_visible())
   page.emulate_media(reduced_motion='reduce');page.wait_for_timeout(100);check(tag+' reduced motion has no idle animation',page.locator('[data-arcade-playing]').count()==0)
   page.emulate_media(reduced_motion='no-preference');page.wait_for_function("document.documentElement.dataset.uiMotion==='on'");page.wait_for_selector('[data-arcade-playing]',state='attached',timeout=5000)
   page.evaluate("document.querySelector('#view').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0}))")
   check(tag+' user interaction immediately pauses the idle action',page.locator('[data-arcade-playing]').count()==0)
   page.wait_for_selector('[data-arcade-playing]',state='attached',timeout=5000);page.evaluate("const d=document.createElement('dialog');d.id='idle-review-dialog';document.body.append(d);d.showModal()")
   page.wait_for_timeout(100);check(tag+' modal viewing pauses the sideline action',page.locator('[data-arcade-playing]').count()==0)
   page.evaluate("document.querySelector('#idle-review-dialog').close();document.querySelector('#idle-review-dialog').remove()")
   page.wait_for_selector('[data-arcade-playing]',state='attached',timeout=5000);page.evaluate('lifeStop()')
   check(tag+' route teardown removes sprites and animation work',page.locator('.cabinet-idle').count()==0)
   page.wait_for_timeout(400);check(tag+' stopped timers cannot reinsert a sprite',page.locator('.cabinet-idle').count()==0)
   check(tag+' broadcast owns no cabinet panels or idle artwork',page.locator('.bx-stage [data-cabinet-panel],.bx-stage .cabinet-idle').count()==0)
   check(tag+' phone never overflows',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
   # A real header composition verifies that page art does not cover controls.
   page.evaluate('''()=>{
    const root=document.querySelector('#view');root.dataset.route='clubhouse';root.innerHTML='<div class="clubhouse-command-center" data-clubhouse-design="stadium"><header class="clubhouse-header"><div class="clubhouse-topline"><h1>Clubhouse</h1><button type="button">Week 13</button></div></header><section class="clubhouse-duel" data-matchup-state="final"><span class="clubhouse-matchup-state" data-state="final">Final</span><div class="clubhouse-game-teams"><div class="clubhouse-game-side"><strong data-matchup-score-value>130.30</strong></div></div></section><div style="height:1200px"></div></div>';scrollTo({top:0,behavior:'instant'});window.lifeStop=mountCabinetPage(root,{delay:200,interval:10000});
   }''');page.wait_for_timeout(300)
   check(tag+' finalized matchup uses the referee pose',page.locator('.cabinet-idle img').first.evaluate('e=>{const m=new DOMMatrixReadOnly(e.style.transform),size=e.parentElement.offsetWidth;return m.m42===-3*size}'))
   page.wait_for_selector('[data-arcade-playing]',state='attached',timeout=5000);page.evaluate('scrollTo({top:900,behavior:"instant"})');page.wait_for_timeout(100)
   check(tag+' offscreen sprites stop without scroll-driven animation',page.locator('[data-arcade-playing]').count()==0)
   page.evaluate('lifeStop()')
   page.evaluate("document.querySelector('#view').dataset.route='trade';document.querySelector('#view').innerHTML='<header><h1>Trades</h1></header><button type=button class=btn id=press-review>Review lineup</button><details class=td-alert-receipt><summary class=td-receipt-summary>Completed trade</summary><div class=td-receipt-body><div class=td-ink-verdict><strong>Value edge</strong></div></div></details>';scrollTo({top:0,behavior:'instant'});lifeStop=mountCabinetPage(document.querySelector('#view'),{delay:10000,interval:10000})")
   button=page.locator('#press-review');box=button.bounding_box();page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);page.mouse.down();page.wait_for_timeout(120)
   check(tag+' primary button compresses its edge with a stable touch target',button.get_attribute('data-ui-pressed')=='true' and button.evaluate('e=>e.offsetHeight>=44&&getComputedStyle(e).translate.includes("2px")'))
   page.mouse.up();page.wait_for_timeout(200);check(tag+' button release clears pressed state',button.get_attribute('data-ui-pressed') is None)
   page.locator('.td-receipt-summary').click();page.wait_for_timeout(100)
   stamp=page.locator('.td-ink-verdict>strong')
   check(tag+' completed receipt stamps its actual verdict without changing it',stamp.inner_text()=='Value edge' and stamp.evaluate('e=>e.getAnimations().length===1'))
   page.wait_for_timeout(350);check(tag+' receipt verdict settles cleanly',stamp.evaluate('e=>e.getAnimations().length===0&&getComputedStyle(e).transform==="none"'))
   page.locator('.td-receipt-summary').click();page.wait_for_timeout(100);page.evaluate("document.documentElement.dataset.uiMotion='off';dispatchEvent(new Event('dfl:ui-motion-change'))");page.locator('.td-receipt-summary').click();page.wait_for_timeout(100)
   check(tag+' disabled motion keeps the receipt verdict static',stamp.evaluate('e=>e.getAnimations().length===0'))
   page.evaluate('lifeStop()');c.close()
 check('no browser exceptions',not errors);browser.close()
server.shutdown();print(json.dumps({'checks':len(checks),'errors':errors}))
