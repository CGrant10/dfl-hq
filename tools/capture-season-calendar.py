"""Production season model, Home controller and CSS across the fantasy calendar.
Local fixtures only. No remote writes, notifications or league mutations.
"""
import json,os,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('DFL_SEASON_REVIEW_DIR',ROOT.parent/'dfl-season-calendar-review'));OUT.mkdir(parents=True,exist_ok=True)
head=(ROOT/'index.html').read_text().split('</head>')[0]+'</head>'
html=head+'''<body><main id="view" class="view" data-route="home" data-page-system data-daily-desk="home" data-cabinet-system="1"></main><div id="more" class="hidden"><a href="#/stakes"><span class="qn-label">Playoff Race</span></a></div><script type="module">
import {appSeason} from './js/app-season.js';
import {homeNewspaperMasthead,homeBroadcastDeck,homeLeagueTools} from './js/home-presentation.js';
import {homeStudioTabs,mountHomeStudio} from './js/home-studio.js';
import {renderStage,startStage} from './js/broadcast-stage.js';
import {saveMode} from './js/theme.js';
let studio,stage;const root=document.querySelector('#view');window.qaTheme=saveMode;
const cases={
 unknown:{nfl:{}},
 offseason:{nfl:{season:2027,season_type:'off',week:0}},
 draft:{nfl:{season:2027,season_type:'pre',week:1},league:{season:2027,status:'pre_draft'},draft:{season:2027,status:'pre_draft',start_time_ms:Date.parse('2027-08-28T23:00:00Z')}},
 drafting:{nfl:{season:2027,season_type:'pre',week:1},league:{season:2027,status:'pre_draft'},draft:{season:2027,status:'drafting'}},
 preseason:{nfl:{season:2027,season_type:'pre',week:2},league:{season:2027,status:'in_season'},draft:{season:2027,status:'complete'}},
 regular:{nfl:{season:2026,season_type:'regular',week:3}},
 push:{nfl:{season:2026,season_type:'regular',week:14}},
 first:{nfl:{season:2026,season_type:'regular',week:15}},
 semis:{nfl:{season:2026,season_type:'regular',week:16}},
 title:{nfl:{season:2026,season_type:'regular',week:17}},
 results:{nfl:{season:2026,season_type:'regular',week:18}},
 january:{nfl:{season:2026,season_type:'post',week:1}},
};
window.qaDraw=(key,font=16)=>{
 studio?.stop();stage?.stop();document.documentElement.style.fontSize=font+'px';
 const c=appSeason({league:{season:2026,status:'in_season'},now:new Date('2027-08-01T12:00:00Z'),...cases[key]});window.qaContext=c;
 root.innerHTML='<div id="home-wrap" data-home-layout="wire" data-home-edition="sports-desk" data-home-studio>'+homeNewspaperMasthead()+homeStudioTabs()+'<div class="home-broadcast"></div><section id="home-studio-panel-week" data-home-studio-panel="week"><div data-home-focus-slot><h2>Weekly lineup advice</h2></div></section><section id="home-studio-panel-league" data-home-studio-panel="league" hidden><h2>Power rankings</h2></section><section data-home-week-part="plan">Weekly outlook</section><div data-home-pickem-slot>Weekly pick’em</div>'+homeLeagueTools()+'<button data-home-jump="scores">Matchup</button><button data-home-jump="week">Your week</button></div>';
 studio=mountHomeStudio(root);studio.update({week:c.currentWeek,seasonContext:c});
 const deck=homeBroadcastDeck([],{week:c.currentWeek,seasonContext:c});root.querySelector('.home-broadcast').innerHTML=renderStage(deck,{editorial:true,wide:true});stage=startStage(root.querySelector('[data-bx-stage]'),deck);stage.suspend('review',true);
};
window.qaTransition=(key)=>{const c=appSeason({league:{season:2026},...cases[key]});qaContext=c;studio.update({week:c.currentWeek,seasonContext:c});};
window.qaReady=true;
</script></body></html>'''
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  path=self.path.split('?')[0]
  if path=='/season-review.html':body=html;mime='text/html'
  elif path=='/js/supabase.js':body='export const configured=false;export const db=()=>({rpc:async()=>({data:null,error:null})});';mime='text/javascript'
  else:return super().do_GET()
  self.send_response(200);self.send_header('Content-Type',mime);self.end_headers();self.wfile.write(body.encode())
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();checks=[];errors=[]
def check(name,ok):
 checks.append({'check':name,'pass':bool(ok)});
 if not ok:
  page.screenshot(path=str(OUT/'failed.png'),full_page=True);print(page.locator('.season-focus').evaluate('e=>{const a=[];for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);a.push([n.tagName,n.id,n.className,s.display,s.visibility,s.opacity,JSON.stringify(n.getBoundingClientRect())])}return a}'),flush=True)
 assert ok,name
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':390,'height':844},service_workers='block');page.route('https://**/*',lambda r:r.abort());page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{server.server_port}/season-review.html');page.wait_for_function('qaReady');page.evaluate('document.fonts.ready');page.evaluate('document.documentElement.removeAttribute("data-app-boot")')
 for mode in ['light','dark']:
  page.evaluate('qaTheme',mode)
  for width in [320,390,430]:
   page.set_viewport_size({'width':width,'height':844})
   for font in [16,32]:
    for case in ['unknown','offseason','draft','drafting','preseason','regular','push','first','semis','title','results','january']:
     tag=f'{mode}/{width}/{font}/{case}';page.evaluate('([k,f])=>qaDraw(k,f)',[case,font]);page.wait_for_timeout(30)
     check(tag+' fits viewport',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
     c=page.evaluate('qaContext');check(tag+' matching tab',page.locator('[data-home-studio-tab="week"]').text_content()==c['tabLabel'])
     check(tag+' weekly advice gated',page.locator('[data-home-week-part="plan"]').is_visible()==c['competitionActive'])
     check(tag+' shared phase',page.evaluate('document.documentElement.dataset.seasonStage')==c['key'])
     if not c['competitionActive']:
      check(tag+' season focus/action',page.locator('.season-focus a.btn').is_visible())
      check(tag+' meaningful links',page.locator('.season-focus a').evaluate_all('els=>els.every(e=>e.getAttribute("href")&&e.textContent.trim())'))
      check(tag+' no text/controls outside card',page.locator('.season-focus').evaluate('e=>{const b=e.getBoundingClientRect();return [...e.querySelectorAll("a,h2,small")].filter(n=>n.checkVisibility()).every(n=>{const r=n.getBoundingClientRect();return r.left>=b.left&&r.right<=b.right+1&&n.scrollWidth<=n.clientWidth+1})}'))
     if width==390 and font==16 and case in ['offseason','draft','preseason','title','results']:
      page.wait_for_timeout(650);page.screenshot(path=str(OUT/f'{mode}-{case}.png'),full_page=True)
 page.evaluate('qaDraw("offseason");qaTransition("first")');check('return to competition restores weekly tools',page.locator('[data-home-week-part="plan"]').is_visible() and page.locator('.home-tool-card[href="#/sportsbook"]').count()==1)
 page.evaluate('qaDraw("january")');check('January results are stamped with the completed season',page.locator('[data-home-edition-week]').text_content()=='2026 · Season results')
 check('anniversary uses the completed season',page.locator('.dfl-anniversary__number').text_content()=='10');check('no browser errors',not errors);browser.close()
server.shutdown();(OUT/'failed.png').unlink(missing_ok=True);(OUT/'checks.json').write_text(json.dumps(checks,indent=2));print(json.dumps({'checks':len(checks),'errors':errors}))
