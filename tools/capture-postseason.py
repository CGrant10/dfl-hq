"""DFL playoff presentation: production models, Home controller and styles.
Isolated league fixtures; never sends writes or notifications.
"""
import json,os,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('DFL_POSTSEASON_REVIEW_DIR',ROOT.parent/'dfl-playoff-review'));OUT.mkdir(parents=True,exist_ok=True)
head=(ROOT/'index.html').read_text().split('</head>')[0]+'<link rel="stylesheet" href="css/stakes.css"></head>'
html=head+'''<body><header class="topbar" style="height:56px">DFL</header><main id="view" class="view" data-route="stakes" data-page-system data-daily-desk="stakes" data-cabinet-system="1"></main><nav id="tabbar" class="tabbar"><a href="#/home">Home</a><a href="#/stakes">Playoffs</a></nav><div id="more" class="hidden"><a href="#/stakes"><span class="qn-label">Playoff Race</span></a></div><script type="module">
import {buildPostseason,postseasonBroadcast} from './js/postseason-model.js';
import {postseasonMarkup,homePostseasonCard,homePostseasonPicture} from './js/postseason-ui.js';
import {homeNewspaperMasthead,homeBroadcastDeck} from './js/home-presentation.js';
import {homeStudioTabs,mountHomeStudio} from './js/home-studio.js';
import {renderStage,startStage} from './js/broadcast-stage.js';
import {saveMode} from './js/theme.js';
const root=document.querySelector('#view');let studio=null,stage=null;
window.qaTheme=saveMode;
const teams=Array.from({length:12},(_,i)=>({id:String(i+1),rosterId:String(i+1),sleeperUserId:'u'+(i+1),name:i===0?'The Extremely Long Bayou Bombers Championship Team Name':'DFL Team '+(i+1),identity:{display_name:'Member '+(i+1),profile_image:'/tools/fixtures/player-portrait.png',profile_photo_source:'dfl'}}));
window.qaRace=(week,final=false)=>{
 const winners=[...Array.from({length:4},(_,i)=>({m:i+1,r:1,t1:i*2+1,t2:i*2+2})),{r:2,m:5,t1_from:{w:1},t2_from:{w:2}},{r:2,m:6,t1_from:{w:3},t2_from:{w:4}},{r:2,m:7,t1_from:{l:1},t2_from:{l:2}},{r:3,m:9,p:1,t1_from:{w:5},t2_from:{w:6}},{r:3,m:10,p:3,t1_from:{l:5},t2_from:{l:6}}];
 if(week>=16)for(const g of winners.filter(g=>g.r===1)){g.w=g.t1;g.l=g.t2;}
 if(week>=17){Object.assign(winners.find(g=>g.m===5),{w:1,l:3});Object.assign(winners.find(g=>g.m===6),{w:5,l:7});}
 if(final)Object.assign(winners.find(g=>g.m===9),{w:1,l:5});
 const slates=[15,16,17].filter(w=>w<=week).map(w=>({week:w,rows:teams.map((t,i)=>({roster_id:Number(t.rosterId),matchup_id:Math.floor(i/2)+1,points:110.23+i}))}));
 const postseason=buildPostseason({week,teams,winners,losers:[],slates});return {season:2026,week,rows:postseason.rows,postseason};
};
window.qaDraw=(week,kind='bracket',font=16,final=false)=>{
 studio?.stop();stage?.stop();document.documentElement.style.fontSize=font+'px';root.dataset.route=kind==='home'?'home':'stakes';
 const race=qaRace(week,final);window.qaCurrentRace=race;
 if(kind==='home'){
  root.innerHTML='<div id="home-wrap" data-home-layout="wire" data-home-edition="sports-desk" data-home-studio>'+homeNewspaperMasthead({now:new Date('2026-12-16T12:00:00Z')})+'<div data-home-playoff-lead>'+ (week>=15?homePostseasonPicture(race,'u1'):'')+'</div>'+homeStudioTabs()+'<section id="home-studio-panel-week" data-home-studio-panel="week">'+'</section><section id="home-studio-panel-league" data-home-studio-panel="league" hidden></section><div class="home-broadcast"></div></div>';
  studio=mountHomeStudio(root,{memberId:1});studio.update({week});
  const deck=homeBroadcastDeck([postseasonBroadcast(race)],{week,now:new Date('2026-12-16T12:00:00Z')});root.querySelector('.home-broadcast').innerHTML=renderStage(deck,{editorial:true,wide:true});stage=startStage(root.querySelector('[data-bx-stage]'),deck);stage.suspend('review',true);
 }else root.innerHTML='<div class="stakes-page">'+postseasonMarkup(race,{owner:'u1'})+'</div>';
};
window.qaRound=n=>{root.querySelector('.stakes-page').innerHTML=postseasonMarkup(qaCurrentRace,{owner:'u1',round:n,expanded:['post:bowl']});};
window.qaReady=true;
</script></body></html>'''
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  path=self.path.split('?')[0]
  if path=='/postseason.html':body=html;mime='text/html'
  elif path=='/js/supabase.js':body='export const configured=false;export const db=()=>({rpc:async()=>({data:null,error:null})});';mime='text/javascript'
  else:return super().do_GET()
  self.send_response(200);self.send_header('Content-Type',mime);self.end_headers();self.wfile.write(body.encode())
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();checks=[];errors=[]
def check(name,ok):
 checks.append({'check':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':390,'height':844},service_workers='block');page.route('https://**/*',lambda r:r.abort());page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{server.server_port}/postseason.html');page.wait_for_function('qaReady');page.evaluate('document.fonts.ready');page.evaluate('document.documentElement.removeAttribute("data-app-boot")')
 for mode in ['light','dark']:
  page.evaluate('qaTheme',mode)
  for width in [320,390,430]:
   page.set_viewport_size({'width':width,'height':844})
   for font in [16,32]:
    for week in [15,16,17,18]:
     tag=f'{mode}/{width}/{font}/W{week}';page.evaluate('([week,font])=>qaDraw(week,"bracket",font,week===18)',[week,font]);page.wait_for_timeout(100)
     check(tag+' bracket stays within the screen',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
     check(tag+' names stay on one line',page.locator('.postseason-side strong,.postseason-hero h2').evaluate_all('els=>els.every(e=>getComputedStyle(e).whiteSpace==="nowrap"&&e.getBoundingClientRect().width>0)'))
     check(tag+' championship is Week 17',page.locator('h1').inner_text()==('Championship Week' if week==17 else 'Season results' if week==18 else 'DFL Playoffs'))
     check(tag+' regular-season probability tools are retired',page.locator('.race-whatif,.race-sim-table,.race-metrics').count()==0 and '%' not in page.locator('[data-postseason-hero]').inner_text())
     if width in [320,390] and font==16:page.screenshot(path=str(OUT/f'{mode}-{width}-w{week}-bracket.png'))
     page.evaluate('qaRound(1)');check(tag+' past rounds and open bowl remain available',page.locator('[data-postseason-round="1"]').get_attribute('aria-pressed')=='true' and page.locator('[data-postseason-detail="bowl"]').get_attribute('open') is not None)
     page.evaluate('([week,font])=>qaDraw(week,"home",font,week===18)',[week,font]);page.wait_for_timeout(100)
     check(tag+' Home stays within the screen',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
     check(tag+' Home uses the matching playoff phase',page.locator('[data-home-edition-week]').inner_text()==('Championship · W17' if week==17 else 'Season complete' if week==18 else f'Playoffs · W{week}'))
     check(tag+' Home card opens the actual bracket',page.locator('.home-playoff-picture>footer>a').get_attribute('href')=='#/stakes?owner=u1')
     check(tag+' Home playoff lead is above the broadcast',page.locator('.home-playoff-picture').evaluate('e=>e.getBoundingClientRect().top<document.querySelector(".home-broadcast").getBoundingClientRect().top'))
     check(tag+' Home keeps every team accessible',page.locator('.home-playoff-field a').count()==12)
     page.locator('.home-playoff-field>summary').click();check(tag+' field opens cleanly without overflow',page.locator('.home-playoff-field').evaluate('e=>e.open') and page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
     page.locator('.home-playoff-field>summary').click()
     if width in [320,390] and font==16:page.screenshot(path=str(OUT/f'{mode}-{width}-w{week}-home.png'))
 page.evaluate('qaDraw(15,"home");');page.evaluate('qaDraw(14,"home");');check('returning to Week 14 restores the regular view',page.locator('[data-home-studio-tab="week"]').inner_text()=='Your week' and page.locator('[data-home-edition-week]').inner_text()=='Week 14')
 check('no browser errors',not errors);browser.close()
server.shutdown();print(json.dumps({'checks':len(checks),'errors':errors}))
