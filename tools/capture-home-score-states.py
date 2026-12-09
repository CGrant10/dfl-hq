"""Actual Home matchup controller, delayed projections and score refreshes. No remote data."""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('DFL_SCORE_STATES_DIR','/tmp/dfl-score-states'));OUT.mkdir(parents=True,exist_ok=True)
HTML='''<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/css/tokens.css"><link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/css/ui.css"><link rel="stylesheet" href="/css/app-shared.css"><style>body{margin:0}#view{padding:24px 16px;width:100%;box-sizing:border-box}</style><main id="view" class="view" data-route="home"><div id="home-wrap" data-home-studio data-home-edition="sports-desk"><div id="score-host"></div></div></main>'''
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  if self.path.split('?')[0]=='/score.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(HTML.encode());return
  super().do_GET()
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();checks=[]
def check(name,ok):
 checks.append({'name':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
source=(ROOT/'js/home-matchup-preview.js').read_text();source=source[source.index('export function mountHomeMatchupPreview'):].replace('export function','function',1)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('DFL_REVIEW_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 for width in [320,390]:
  for mode in ['light','dark']:
   c=b.new_context(viewport={'width':width,'height':720},is_mobile=True,has_touch=True,service_workers='block');c.route('https://**/*',lambda r:r.abort());page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{server.server_port}/score.html')
   page.evaluate("m=>{document.documentElement.dataset.mode=m;document.documentElement.dataset.theme=m}",mode)
   page.evaluate('''async source=>{
    const {homeGameDayMatchup,homeGameDayPhase,homeMatchupScoreState}=await import('/js/home-presentation.js');const {buildGameDay}=await import('/js/game-day-model.js');const {patchGameDay}=await import('/js/game-day-dom.js');
    const host=document.getElementById('score-host');window.scoreState={phase:'upcoming',points:[0,0],fail:false};let resolveWeekly;const weekly=new Promise(r=>resolveWeekly=r);
    const members=[{id:1,sleeper_user_id:'a',team_name:'The Bastards of the Very Long League Team'},{id:2,sleeper_user_id:'b',team_name:'Deadly'}];
    const week={leagueId:'fixture',season:2026,week:14,completed:false,games:[{matchup_id:1,user1:'a',user2:'b',roster1:1,roster2:2}]};
    const h={homeGameDayMatchup,homeGameDayPhase,homeMatchupScoreState,buildGameDay,patchGameDay,
     readPageChoice:()=> 'off',syncHomePrimaryAction:()=>{},syncLeadMarkers:()=>{},animateScoreChanges:()=>()=>{},
     mountScoreFreshness:()=>({update:()=>{},stop:()=>{}}),mountLiveScoreRefresh:({refresh})=>({start:()=>void refresh(),request:force=>refresh(force),stop:()=>{}}),
     loadClubhouseIndex:async()=>[{season:2026,week:14}],loadClubhouseWeek:async()=>week,loadLeagueState:async()=>({season:2026,currentWeek:14}),
     loadWeeklyRosters:async()=>{if(scoreState.fail)throw Error('Unavailable');return [1,2].map((n,i)=>({roster_id:n,points:scoreState.points[i],players:[String(n)],starters:[String(n)],players_points:{[n]:scoreState.points[i]}}))},
     loadPlayers:async()=>({'1':{n:'First QB',p:'QB',t:'KC'},'2':{n:'Second QB',p:'QB',t:'BUF'}}),
     loadNflGameDay:async()=>({teams:new Map(['KC','BUF'].map(t=>[t,{key:scoreState.phase}])),payload:{events:[{id:1,status:{type:{state:scoreState.phase==='live'?'in':scoreState.phase==='final'?'post':'pre'}}}]}}),
     sleeper:{league:async()=>({roster_positions:['QB']}),rosters:async()=>[]},loadLore:async()=>({matchups:[]}),buildRecordArchive:()=>null,gameDayOpeningWeek:w=>w.week,
     loadLatestLeagueResults:async()=>null,reconcileLeagueResults:()=>({standings:[]})};
    const mount=new Function(...Object.keys(h),'return ('+source+');')(...Object.values(h));window.stopScore=mount(host,{members,member:members[0],weekly,active:()=>true});
    window.finishProjection=()=>resolveWeekly({season:2026,week:14,teams:[{sleeper_user_id:'a',projection:111.2,lineupIsSet:true},{sleeper_user_id:'b',projection:98.6,lineupIsSet:true}]});
    window.refreshScore=()=>host.querySelector('[data-gameday-retry]').click();
   }''',source)
   tag=f'{width}/{mode}';page.wait_for_selector('[data-home-score-kind="projection-pending"]')
   def shot(name):page.screenshot(path=str(OUT/f'{width}-{mode}-{name}.png'))
   check(tag+' delayed projections show placeholders without fake zeros',page.locator('.home-score-pending').count()==2 and '0.00' not in page.locator('.gameday-matchup').inner_text());shot('pending')
   page.evaluate('finishProjection()');page.wait_for_selector('[data-home-score-kind="projected"]')
   check(tag+' resolved projections have one visible state label',page.locator('[data-home-game-phase]').inner_text()=='Projected' and page.locator('.home-projected-total').all_inner_texts()==['111.2','98.6'] and page.locator('.home-team-total>small').evaluate_all("es=>es.every(e=>e.getBoundingClientRect().width<=1)"));shot('projected')
   page.evaluate("scoreState.phase='live';refreshScore()");page.wait_for_selector('[data-home-score-kind="live"]')
   check(tag+' a true live zero stays visible and is eligible for score effects',page.locator('[data-home-game-phase]').inner_text()=='Live' and page.locator('[data-gameday-total-key]').count()==2 and '0.00' in page.locator('.gameday-matchup').inner_text())
   page.evaluate("scoreState.phase='final';scoreState.points=[9.2,0];refreshScore()");page.wait_for_selector('[data-home-score-kind="final"]')
   check(tag+' finished starters show final actual points',page.locator('[data-home-game-phase]').inner_text()=='Final' and '9.20' in page.locator('.gameday-matchup').inner_text() and '0.00' in page.locator('.gameday-matchup').inner_text());shot('final')
   page.evaluate('scoreState.fail=true;refreshScore()');page.wait_for_selector('[data-gameday-recovery]:not([hidden])')
   check(tag+' a failed refresh retains the last verified scores',page.locator('[data-home-score-kind="final"]').count()==1 and '9.20' in page.locator('.gameday-matchup').inner_text())
   page.evaluate('scoreState.fail=false');page.locator('[data-gameday-retry]').focus();page.locator('[data-gameday-retry]').click();page.wait_for_selector('[data-gameday-recovery][hidden]',state='attached')
   check(tag+' successful Retry returns focus to the matchup',page.locator('.gameday-matchup').evaluate('e=>e===document.activeElement'))
   check(tag+' state labels and long names fit without browser errors',page.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.home-team-name>strong')].every(e=>getComputedStyle(e).whiteSpace==='nowrap')") and not errors)
   page.evaluate('stopScore()');c.close()
 b.close()
server.shutdown()
