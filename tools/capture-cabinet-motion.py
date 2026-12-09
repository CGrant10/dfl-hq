"""Selected Cabinet effects: actual production sprites, controllers and layout.
Isolated renderer fixture; no provider writes or notification sends.
"""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
FIXTURE=Path(os.environ.get('DFL_REVIEW_DIR',ROOT.parent/'dfl-review'))
OUT=Path(os.environ.get('DFL_CABINET_DIR',FIXTURE/'cabinet'));OUT.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  if self.path.split('?')[0]=='/cabinet.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write((FIXTURE/'index.html').read_bytes());return
  super().do_GET()
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
checks=[];errors=[]
def check(name,ok):
 checks.append({'check':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('DFL_REVIEW_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 for mode in ['light','dark']:
  for width in [320,390]:
   context=browser.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,service_workers='block')
   context.route('https://**/*',lambda r:r.fulfill(content_type='image/png',body=(ROOT/'tools/fixtures/player-portrait.png').read_bytes()) if r.request.resource_type=='image' else r.abort())
   page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{server.server_port}/cabinet.html');page.wait_for_function('window.reviewStage');page.evaluate('document.fonts.ready');page.evaluate('reviewSetTheme',mode);page.evaluate('document.documentElement.removeAttribute("data-app-boot");document.querySelector("#tabbar").hidden=false;document.querySelector("#tabbar").style.visibility="visible"');tag=f'{mode}/{width}'
   check(tag+' square display and squared reading fonts loaded',page.evaluate('document.fonts.check(\'700 20px "Bungee"\')&&document.fonts.check(\'500 14px "Chakra Petch"\')') and 'Chakra Petch' in page.locator('#tabbar a:visible').first.evaluate('e=>getComputedStyle(e).fontFamily'))
   check(tag+' opening does not play a navigation hop',page.locator('.arcade-nav-football').count()==0)
   page.evaluate('''()=>{
    const bar=document.querySelector('#tabbar');bar.addEventListener('click',e=>{const a=e.target.closest('a,.tabmore');if(!a)return;e.preventDefault();if(a.matches('.tabmore'))a.setAttribute('aria-expanded',String(a.getAttribute('aria-expanded')!=='true'));else{bar.querySelectorAll('a').forEach(n=>n.classList.toggle('on',n===a));bar.querySelector('.tabmore')?.setAttribute('aria-expanded','false')}reviewSyncNav()});
    window.navBoxes=()=>[...bar.querySelectorAll('a,.tabmore')].map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
   }''')
   before=page.evaluate('navBoxes()');page.locator('#tabbar a:visible').nth(1).click();page.wait_for_selector('.arcade-nav-football',state='attached')
   check(tag+' hop is decorative and remains inside the navigation icon track',page.locator('.arcade-nav-football').evaluate('e=>{const r=e.getBoundingClientRect(),b=document.querySelector("#tabbar").getBoundingClientRect();return e.getAttribute("aria-hidden")==="true"&&getComputedStyle(e).pointerEvents==="none"&&r.top>=b.top-3&&r.bottom<=b.top+37}') and before==page.evaluate('navBoxes()'))
   # Rapid taps sample the currently painted ball rather than queuing a backlog.
   page.locator('#tabbar a:visible').nth(2).click();check(tag+' rapid reversal owns a single ball',page.locator('.arcade-nav-football').count()==1)
   page.wait_for_timeout(550);check(tag+' hop finishes without a ghost',page.locator('.arcade-nav-football').count()==0)
   page.locator('#tabbar a:visible').nth(2).click();check(tag+' tapping the selected route does not replay',page.locator('.arcade-nav-football').count()==0)
   page.locator('#tabbar .tabmore:visible').click();page.wait_for_timeout(500);page.locator('#tabbar .tabmore:visible').click();check(tag+' closing More does not hop',page.locator('.arcade-nav-football').count()==0)
   page.locator('#tabbar a:visible').first.click();page.evaluate("document.documentElement.dataset.uiMotion='off';dispatchEvent(new Event('dfl:ui-motion-change'))");check(tag+' switching motion off cancels in flight',page.locator('.arcade-nav-football').count()==0)
   page.locator('#tabbar a:visible').nth(1).click();check(tag+' disabled motion leaves navigation static',page.locator('.arcade-nav-football').count()==0)
   page.evaluate("document.documentElement.dataset.uiMotion='on';dispatchEvent(new Event('dfl:ui-motion-change'))")
   page.emulate_media(reduced_motion='reduce');page.locator('#tabbar a:visible').nth(2).click();check(tag+' reduced motion leaves navigation static',page.locator('.arcade-nav-football').count()==0);page.emulate_media(reduced_motion='no-preference')
   page.evaluate('''async()=>{
    reviewStage.stop();const {renderStage,startStage}=await import('./js/broadcast-stage.js');
    const champ=reviewDeck.find(s=>s.treatment==='champion'&&s.variant!=='chip');
    document.querySelector('.home-broadcast').innerHTML=renderStage([champ],{editorial:true,wide:true});
    window.champStage=startStage(document.querySelector('[data-bx-stage]'),[champ]);champStage.suspend('cabinet-review',true);
    document.querySelector('[data-bx-stage]').scrollIntoView({block:'center'});
   }''');page.wait_for_selector('.arcade-champion-peak',state='attached');page.wait_for_function("document.querySelector('.arcade-champion-peak')&&Number(getComputedStyle(document.querySelector('.arcade-champion-peak')).opacity)>.95");page.wait_for_timeout(500)
   before=page.locator('.bx-brief:not(.bx-leaving):not(.bx-preview)').evaluate('e=>[...e.querySelectorAll(":scope>.bx-kicker,:scope>.bx-head,:scope>.bx-brief-body,:scope>.bx-brief-action")].map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})')
   page.wait_for_timeout(150);page.screenshot(path=str(OUT/f'{mode}-{width}-salute.png'))
   check(tag+' salute only changes illustration opacity',page.locator('.arcade-champion-peak').count()==1 and page.locator('.bx-brief:not(.bx-leaving):not(.bx-preview)').evaluate('e=>[...e.querySelectorAll(":scope>.bx-kicker,:scope>.bx-head,:scope>.bx-brief-body,:scope>.bx-brief-action")].map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})')==before)
   page.wait_for_timeout(850);check(tag+' champion retains one repeating pose owner',page.locator('.arcade-champion-peak').count()==1 and page.locator('[data-idle-actor="broadcast"]').count()==1)
   page.evaluate('scrollTo(0,0)');page.locator('[data-bx-stage]').scroll_into_view_if_needed();page.wait_for_timeout(150);check(tag+' scrolling back resumes one salute owner',page.locator('.arcade-champion-peak').count()==1)
   # The actual side-by-side renderer owns the corridor. No effect changes
   # its height, players' names, scores or stat positions.
   page.evaluate('''async()=>{
    champStage.stop();const {matchupLineupHtml}=await import('./js/game-day-lineup-comparison.js');const {createArcadePlays}=await import('./js/arcade-motion.js');
    const player=(id,roster)=>({id,roster,name:'Ja’Marr Chase',position:'WR',slot:'WR',nflTeam:'CIN',points:16.4,state:'live'});
    const sides=[{roster:1,name:'Bayou Bombers',lineup:[player('7564',1)]},{roster:2,name:'Klutch Sports Group',lineup:[player('7564',2)]}];
    const view=document.querySelector('#view');view.dataset.route='clubhouse';view.innerHTML='<div class="clubhouse-command-center" data-clubhouse-design="stadium">'+matchupLineupHtml({id:7,sides})+'</div>';
    window.arcadePlays=createArcadePlays();window.row=document.querySelector('[data-gameday-row]');window.pair=row.closest('.gd-compare-row');pair.scrollIntoView({block:'center'});
    window.rowGeometry=()=>[...pair.querySelectorAll('.dfl-player-copy,.gameday-player-score,.gd-player-stat-line')].map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
   }''');page.wait_for_timeout(120)
   page.evaluate("scrollTo({top:0,behavior:'instant'})");page.evaluate('document.fonts.ready');page.wait_for_timeout(200)
   before=page.evaluate('rowGeometry()');page.evaluate('arcadePlays.dash(row)');page.wait_for_selector('.arcade-td-lane',state='attached');page.wait_for_timeout(250)
   check(tag+' runner occupies its own clear bottom corridor',page.locator('.arcade-td-lane').evaluate('e=>{const r=e.getBoundingClientRect(),pair=e.closest(".gd-compare-row"),b=pair.getBoundingClientRect();return r.width>50&&r.height===32&&r.bottom<=b.bottom+1&&[...pair.querySelectorAll(".dfl-player-copy,.gameday-player-score,.gd-player-stat-line")].every(n=>n.getBoundingClientRect().bottom<=r.top+1)}') and before==page.evaluate('rowGeometry()'))
   page.screenshot(path=str(OUT/f'{mode}-{width}-runner.png'));page.evaluate("document.documentElement.dataset.uiMotion='off';dispatchEvent(new Event('dfl:ui-motion-change'))");check(tag+' runner cancels immediately when disabled',page.locator('.arcade-td-lane').count()==0)
   page.evaluate('arcadePlays.dash(row)');check(tag+' disabled touchdown effect stays static',page.locator('.arcade-td-lane').count()==0)
   page.evaluate("document.documentElement.dataset.uiMotion='on';dispatchEvent(new Event('dfl:ui-motion-change'))");page.emulate_media(reduced_motion='reduce');page.evaluate('arcadePlays.dash(row)');check(tag+' reduced-motion touchdown effect stays static',page.locator('.arcade-td-lane').count()==0);page.emulate_media(reduced_motion='no-preference');page.wait_for_function("document.documentElement.dataset.uiMotion==='on'&&!matchMedia('(prefers-reduced-motion:reduce)').matches");page.wait_for_timeout(200);page.evaluate('arcadePlays.dash(row)');page.wait_for_selector('.arcade-td-lane',state='attached');page.evaluate('arcadePlays.stop()');check(tag+' route teardown removes every runner',page.locator('.arcade-td-lane').count()==0)
   check(tag+' mobile page never overflows',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
   context.close()
 check('no browser exceptions',not errors);browser.close()
server.shutdown();print(json.dumps({'checks':len(checks),'errors':errors}))
