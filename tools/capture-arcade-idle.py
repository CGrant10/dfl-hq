"""Idle owners with real controllers, kit renderer and production CSS.
No API calls, writes, notifications or race outcomes. Requires Playwright.
"""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('DFL_IDLE_REVIEW_DIR','/tmp/dfl-idle-review'));OUT.mkdir(parents=True,exist_ok=True)
head=(ROOT/'index.html').read_text().split('</head>')[0]+'</head>'
html=head+'''<body><header class="topbar" style="height:56px">DFL</header><main id="view" class="view" style="min-height:1500px"></main><nav id="tabbar" class="tabbar"><button id="more-btn" aria-expanded="false">More</button></nav><div id="more" class="hidden" role="dialog" aria-modal="true"></div><script type="module">
import {mountArcadePage,mountIdleActors} from './js/arcade-idle.js';
import {mountCabinetPage} from './js/cabinet-page.js';
import {clubhouseDuelHtml} from './js/clubhouse-duel.js';
import {mountPersonalRacerIdle} from './js/arena/racer-idle.js';
import {defaultRacerKit} from './js/arena/racer-character.js';
import {saveMode} from './js/theme.js';
const root=document.querySelector('#view');window.qaTheme=saveMode;let stop=()=>{};
window.qaStop=()=>stop();
window.qaRoute=route=>{
 stop();scrollTo(0,0);root.dataset.route=route;root.dataset.pageSystem='';root.dataset.dailyDesk=route;
 const game={id:1,sides:[{roster:1,name:'Bayou',score:99.7,remaining:3,identity:{}},{roster:2,name:'Full Send',score:101.8,remaining:2,identity:{}}]};
 if(route==='home')root.innerHTML='<div id="home-wrap" data-home-layout="wire" data-home-edition="sports-desk" data-home-arcade=""><section class="gameday-card" data-gameday-card><header><div><h2>Your matchup</h2><span class="home-game-phase">Projected</span></div></header><p>Bayou Bombers · Full Send</p></section><section class="home-reel-feature"><header><h2>Weekend reel</h2><a href="#">Browse clips</a></header></section></div>';
 else if(route==='clubhouse')root.innerHTML='<div class="clubhouse-command-center" data-clubhouse-design="stadium"><div class="clubhouse-topline"><header class="page-head clubhouse-header"><div><h1>Clubhouse</h1><div class="clubhouse-edition">2026 Season</div></div></header></div>'+clubhouseDuelHtml(game,{completed:false})+'</div>';
 else if(route==='sportsbook')root.innerHTML='<section id="sportsbook-wrap" class="sb-lineboard"><header class="sb-masthead page-identity"><div class="sb-brand"><h1>Sportsbook</h1><button class="linkbtn sb-my-bets">My bets <span>0</span></button></div><div class="sb-account"><div class="sb-wallet"><small>BANKROLL</small><strong>420</strong><span>SIN</span></div><section class="sb-bankroll"><div class="sb-claim-row"><button type="button" class="btn sb-claim" id="sb-claim">Claim 50 SIN</button></div></section></div></header></section>';
 else root.innerHTML='<header class="page-head"><h1>Trades</h1></header><div class="trade-watch-empty">No offers yet.</div>';
 if(route==='trade'){stop=mountCabinetPage(root,{delay:60});}else stop=mountArcadePage(root,{delay:80,turn:1100});
};
window.qaArena=()=>{
 stop();scrollTo(0,0);root.dataset.route='arena';root.innerHTML='<section class="sr-room" data-race-state="idle"><canvas width="112" height="122" aria-hidden="true" style="width:80px;height:88px;margin-top:50px"></canvas><input aria-label="Test input"></section>';
 window.qaKit=defaultRacerKit('7',{number:77,jersey:'#bb2038'});const room=root.firstElementChild;
 const owner=mountPersonalRacerIdle(room,{canvas:()=>room.querySelector('canvas'),getRacer:()=>({id:'7',kit:qaKit}),allowed:()=>room.dataset.raceState==='idle'});stop=owner.stop;window.qaRepaint=owner.repaint;
};
window.qaReady=true;
</script></body></html>'''
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  if self.path.split('?')[0]=='/js/supabase.js':
   self.send_response(200);self.send_header('Content-Type','text/javascript');self.end_headers();self.wfile.write(b'export const configured=false;export const db=()=>({rpc:async()=>({data:null,error:null}),from:()=>({select(){return this},eq(){return this},maybeSingle:async()=>({data:null,error:null})})});');return
  if self.path.split('?')[0]=='/idle.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(html.encode());return
  super().do_GET()
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
checks=[];errors=[]
def check(name,ok):
 checks.append({'check':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in [320,390,430]:
  for mode in ['light','dark']:
   c=browser.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,service_workers='block');page=c.new_page();page.on('pageerror',lambda e:(errors.append(str(e)),print('BROWSER ERROR',str(e),flush=True)))
   c.route('https://**/*',lambda r:r.abort());page.goto(f'http://127.0.0.1:{server.server_port}/idle.html');page.wait_for_function('window.qaReady');page.evaluate('document.fonts.ready');page.evaluate('qaTheme',mode);page.evaluate('document.documentElement.removeAttribute("data-app-boot")');tag=f'{mode}/{width}'
   for route,kind in [('home','quarterback'),('clubhouse','pennant'),('sportsbook','coin')]:
    page.evaluate('qaRoute',route);page.wait_for_timeout(500)
    actor=page.locator('[data-idle-actor="'+kind+'"]:not([hidden])')
    check(tag+'/'+route+' mounts its own clipped art',actor.count()==1 and actor.evaluate('e=>{const s=getComputedStyle(e),img=e.querySelector("img");return e.getAttribute("aria-hidden")==="true"&&s.pointerEvents==="none"&&s.overflow==="hidden"&&img.complete&&img.naturalWidth>0}'))
    check(tag+'/'+route+' fits the page',actor.evaluate('e=>{const r=e.getBoundingClientRect();return r.left>=16&&r.right<=innerWidth-16}') and page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    before=page.locator('#view h1,#view h2,#view strong,#view button').evaluate_all('els=>els.map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})')
    page.wait_for_function('document.querySelector("[data-idle-playing]")');frames=[]
    for _ in range(6):
     frames.append(actor.locator('img').get_attribute('style'));check(tag+'/'+route+' one moving owner',page.locator('[data-idle-playing]').count()<=1);page.wait_for_timeout(230)
    check(tag+'/'+route+' visibly changes frames',len(set(frames))==2)
    after=page.locator('#view h1,#view h2,#view strong,#view button').evaluate_all('els=>els.map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})');print('GEOMETRY DIFF',before,after,flush=True) if before!=after else None;check(tag+'/'+route+' never shifts data or controls',before==after)
    page.screenshot(path=str(OUT/f'{mode}-{width}-{route}.png'))
    page.emulate_media(reduced_motion='reduce');page.wait_for_timeout(100);check(tag+'/'+route+' reduced motion stops the loop',page.locator('[data-idle-playing]').count()==0);page.emulate_media(reduced_motion='no-preference')
    page.evaluate('document.documentElement.style.fontSize="32px"');page.wait_for_timeout(150);check(tag+'/'+route+' enlarged text keeps art inside edges',page.locator('[data-idle-actor]:not([hidden])').evaluate_all('els=>els.every(e=>{const r=e.getBoundingClientRect();return r.left>=16&&r.right<=innerWidth-16})') and page.evaluate('document.documentElement.scrollWidth<=innerWidth'));page.evaluate('document.documentElement.style.fontSize="16px"')
   page.evaluate('qaRoute("clubhouse")');page.wait_for_timeout(200)
   check(tag+' crowd fits the scoreboard gap',page.locator('[data-idle-actor="crowd"]:not([hidden])').count()==1)
   page.evaluate('document.querySelector(".clubhouse-duel").innerHTML=document.querySelector(".clubhouse-duel").innerHTML.replace(/<span class="arcade-idle-actor"[\\s\\S]*?<\\/span>$/,"")')
   page.wait_for_timeout(200);check(tag+' replacing scoreboard children restores exactly one crowd',page.locator('[data-idle-actor="crowd"]:not([hidden])').count()==1)
   page.evaluate('qaRoute("trade")');check(tag+' Trades never mounts a legacy figure, including first paint',page.locator('.cabinet-idle,[data-idle-actor]').count()==0);page.wait_for_timeout(300);check(tag+' Trades stays clear after loading',page.locator('.cabinet-idle,[data-idle-actor]').count()==0)
   c.close()
 # Lifecycle tests use real timings for the personalized renderer.
 c=browser.new_context(viewport={'width':390,'height':844},service_workers='block');page=c.new_page();page.on('pageerror',lambda e:(errors.append(str(e)),print('BROWSER ERROR',str(e),flush=True)));c.route('https://**/*',lambda r:r.abort());page.goto(f'http://127.0.0.1:{server.server_port}/idle.html');page.wait_for_function('window.qaReady');page.evaluate('document.documentElement.removeAttribute("data-app-boot");qaArena()');canvas=page.locator('#view canvas');base=canvas.evaluate('e=>e.toDataURL()');kit=page.evaluate('JSON.stringify(qaKit)')
 page.wait_for_function('document.querySelector("[data-idle-playing]")');poses=[]
 for _ in range(8):poses.append(canvas.evaluate('e=>e.toDataURL()'));page.wait_for_timeout(300)
 check('personal racer has four distinct idle poses',len(set(poses))==4);check('idle never changes the saved kit',kit==page.evaluate('JSON.stringify(qaKit)'))
 page.evaluate('document.querySelector(".sr-room").dataset.raceState="running"');page.wait_for_timeout(100);check('race start immediately releases idle painting',page.locator('[data-idle-playing]').count()==0 and canvas.evaluate('e=>e.toDataURL()')==base)
 page.evaluate('document.querySelector(".sr-room").dataset.raceState="idle"');page.wait_for_function('document.querySelector("[data-idle-playing]")')
 for label,action in [('pointer','document.querySelector("canvas").dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}))'),('scroll','document.dispatchEvent(new Event("scroll"))')]:
  page.evaluate(action);check(label+' immediately pauses the owner',page.locator('[data-idle-playing]').count()==0);page.wait_for_function('document.querySelector("[data-idle-playing]")')
 page.locator('input').focus();page.wait_for_timeout(2800);check('editing keeps the idle stopped',page.locator('[data-idle-playing]').count()==0);page.locator('input').blur();page.wait_for_function('document.querySelector("[data-idle-playing]")')
 page.evaluate('document.querySelector("#more-btn").setAttribute("aria-expanded","true")');page.wait_for_timeout(100);check('More immediately pauses the owner',page.locator('[data-idle-playing]').count()==0);page.evaluate('document.querySelector("#more-btn").setAttribute("aria-expanded","false")');page.wait_for_function('document.querySelector("[data-idle-playing]")')
 page.evaluate('window.d=document.createElement("dialog");document.body.append(d);d.showModal()');page.wait_for_timeout(100);check('open dialog pauses the owner',page.locator('[data-idle-playing]').count()==0);page.evaluate('d.close();d.remove()');page.wait_for_function('document.querySelector("[data-idle-playing]")')
 page.evaluate('document.documentElement.dataset.uiMotion="off";dispatchEvent(new Event("dfl:ui-motion-change"))');page.wait_for_timeout(2800);check('Motion off leaves no loop',page.locator('[data-idle-playing]').count()==0);page.evaluate('document.documentElement.dataset.uiMotion="on";dispatchEvent(new Event("dfl:ui-motion-change"))');page.wait_for_function('document.querySelector("[data-idle-playing]")')
 page.evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"))');page.wait_for_timeout(2800);check('background app stops all idle painting',page.locator('[data-idle-playing]').count()==0);page.evaluate('delete document.hidden;document.dispatchEvent(new Event("visibilitychange"))');page.wait_for_function('document.querySelector("[data-idle-playing]")')
 page.evaluate('scrollTo(0,1000)');page.wait_for_timeout(2800);check('offscreen art stays paused',page.locator('[data-idle-playing]').count()==0);page.evaluate('scrollTo(0,0)');page.wait_for_function('document.querySelector("[data-idle-playing]")')
 page.evaluate('qaStop()');saved=canvas.evaluate('e=>e.toDataURL()');page.wait_for_timeout(3000);check('teardown prevents late painting',page.locator('[data-idle-playing]').count()==0 and saved==canvas.evaluate('e=>e.toDataURL()'))
 page.evaluate('qaKit={...qaKit,jersey:"#f5ca28"};qaArena();qaKit={...qaKit,jersey:"#f5ca28"};qaRepaint()');check('saved uniform repaint remains personalized',canvas.evaluate('e=>e.toDataURL()')!=base)
 c.close();check('no browser errors',not errors);browser.close()
server.shutdown();print(json.dumps({'checks':len(checks),'errors':errors}))
