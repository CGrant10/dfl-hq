"""Compiled app clarity workflows and captures; remote mutations are blocked.
Set DFL_REAL_DIR for evidence, DFL_REVIEW_WIDTH for mobile width, and
DFL_AUDIT_ROUTES to limit the current-data routes under review.
"""
import json,os,re,threading,urllib.request
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('DFL_CODE_ROOT',str(Path(__file__).resolve().parents[1])));OUT=Path(os.environ['DFL_REAL_DIR']);OUT.mkdir(parents=True,exist_ok=True)
config=(ROOT/'js/config.js').read_text();api=re.search(r'SUPABASE_URL = "([^"]+)"',config)[1];key=re.search(r'SUPABASE_ANON_KEY = "([^"]+)"',config)[1]
req=urllib.request.Request(api+'/rest/v1/members?select=id&active=eq.true&sleeper_user_id=not.is.null&order=id.asc&limit=1',headers={'apikey':key,'Authorization':'Bearer '+key})
with urllib.request.urlopen(req,timeout=30) as response:member=json.loads(response.read())[0]
if os.environ.get('DFL_REVIEW_MEMBER'):member={'id':int(os.environ['DFL_REVIEW_MEMBER'])}
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def log_message(self,*a):pass
server=None
if os.environ.get('DFL_PUBLIC'):base='https://cgrant10.github.io/dfl-hq/';theme_path='/dfl-hq/js/theme.js'
else:
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}/';theme_path='/js/theme.js'
reads={'home_bootstrap','clubhouse_week_index','clubhouse_week_data','nfl_live_week','pickem_current_board','lore_bootstrap','league_power_current','league_power_edition','roster_advice_read','get_trade_alerts','activity_feed','member_wall_latest','trade_intentions_list','dfl_call_lock','dfl_call_standings','sportsbook_prop_index','sportsbook_my_live_account'}
reads.update({'notification_inbox','notification_unread_count','my_push_preferences','my_push_delivery_status','known_push_preferences','profile_lock_status','trade_room_list','trade_room_current','trade_counter_suggestions'})
wallet={'balance':420,'claimable':50,'claimable_days':1,'next_daily_at':'2026-11-06T09:00:00Z'};claims=[];checks=[];errors=[];interactions=[];width=int(os.environ.get('DFL_REVIEW_WIDTH','390'));font=int(os.environ.get('DFL_REVIEW_FONT','16'))
main=['home','clubhouse','trade','analyzer','profile','history'];secondary=['stakes','finances','calendar','polls','notifications','wall','rules','facts'];group=os.environ.get('DFL_AUDIT_GROUP','all');routes=main if group=='main' else secondary if group=='secondary' else main+secondary
if os.environ.get('DFL_AUDIT_ROUTES'):routes=os.environ['DFL_AUDIT_ROUTES'].split(',')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);c=b.new_context(timezone_id='America/Chicago',viewport={'width':width,'height':int(os.environ.get('DFL_REVIEW_HEIGHT','844'))},is_mobile=True,has_touch=True,service_workers='block')
 c.add_init_script('localStorage.setItem("dfl.memberId",'+json.dumps(str(member['id']))+')')
 def guard(r):
  q=r.request
  if 'cdn.jsdelivr.net/' in q.url:return r.abort()
  name=q.url.split('/rpc/')[-1].split('?')[0]
  if 'supabase.co/' in q.url and '/rpc/' in q.url:
   if name=='sportsbook_touch_wallet':return r.fulfill(status=200,content_type='application/json',body=json.dumps([wallet]))
   if name=='sportsbook_my_live_account':return r.fulfill(status=200,content_type='application/json',body=json.dumps({'member_id':member['id'],'balance':wallet['balance'],'bets':[],'ledger':[]}))
   if name=='sportsbook_claim_daily':
    credited=wallet['claimable'];claims.append(credited);wallet.update(balance=wallet['balance']+credited,claimable=0,claimable_days=0)
    return r.fulfill(status=200,content_type='application/json',body=json.dumps([{'credited':credited}]))
  if '/rpc/my_player_watchlist' in q.url:return r.fulfill(status=200,content_type='application/json',body='[]')
  if q.method not in ['GET','HEAD','OPTIONS'] and 'supabase.co/' in q.url and name not in reads:return r.fulfill(status=200,content_type='application/json',body='null')
  r.continue_()
 c.add_init_script("const openingObserver=new MutationObserver(()=>{const el=document.querySelector('#splash.has-soft-halo');if(el){window.openingObserved={round:el.querySelectorAll('img[src*=dfl-logo]').length,shield:el.querySelectorAll('img[src*=app-update]').length,banks:el.querySelectorAll('.update-stadium-bank').length,art:getComputedStyle(el).backgroundImage};openingObserver.disconnect()}});openingObserver.observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})");c.route('**/*',guard);page=c.new_page();page.on('pageerror',lambda e:(errors.append(str(e)),print('BROWSER ERROR',str(e),flush=True)))
 page.goto(base+'?review=consistency#/home',wait_until='domcontentloaded',timeout=60000);page.wait_for_selector('#view #home-wrap',timeout=90000)
 assert page.locator('meta[name="dfl-app-version"]').get_attribute('content')==(ROOT/'version.txt').read_text().strip()
 opening=page.evaluate('window.openingObserved');assert opening and opening['round']==1 and opening['shield']==0 and opening['banks']==0 and opening['art']=='none',opening;print('PASS real opening',flush=True)
 page.evaluate('(s)=>document.documentElement.style.fontSize=s',str(font)+'px')


 for mode in ['light','dark']:
  page.evaluate("location.hash='#/profile'");page.wait_for_selector('[data-mode-pick="'+mode+'"]',state='attached',timeout=60000)
  button=page.locator('[data-mode-pick="'+mode+'"]');button.evaluate("e=>{for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true}");button.click();page.wait_for_timeout(300)
  for route in os.environ.get('DFL_AUDIT_ROUTES','home,clubhouse,trade,sportsbook,analyzer,notifications,profile,history,facts,finances,calendar,polls,proposals,rules,wall,stakes,keepers,golf,arena').split(','):
   page.evaluate('route=>location.hash="#/"+route',route)
   ready=True
   try:page.wait_for_selector('#view[data-route="'+route+'"]:not(.is-route-loading):not([aria-busy="true"])',timeout=30000)
   except Exception:ready=False
   if route=='trade':
    page.wait_for_selector('.tb-offer',timeout=90000)
    assert page.locator('.tb-offer [data-tob-compare]').first.is_visible()
   page.wait_for_timeout(450);page.evaluate('scrollTo(0,0)')
   metrics=page.evaluate("""()=>{
    const root=document.querySelector('#view');return {ready:!root.classList.contains('is-route-loading'),route:root.dataset.route,desk:root.dataset.dailyDesk,overflow:document.documentElement.scrollWidth>innerWidth+1,metricOverflow:[...root.querySelectorAll('.fin-summary-card .stat')].some(cell=>{const box=cell.getBoundingClientRect();return [...cell.children].some(e=>{const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect();return b.left<box.left-1||b.right>box.right+1})}),error:root.querySelector('.state.is-error')?.innerText||'',headings:[...root.querySelectorAll('h1,h2')].slice(0,8).map(e=>({text:e.textContent.trim().slice(0,70),font:getComputedStyle(e).fontSize,line:getComputedStyle(e).lineHeight})),small:[...root.querySelectorAll('small,.tiny')].filter(e=>e.checkVisibility()).slice(0,5).map(e=>({text:e.textContent.trim().slice(0,50),font:getComputedStyle(e).fontSize})),edges:{left:root.getBoundingClientRect().left,right:root.getBoundingClientRect().right},inputs:[...root.querySelectorAll('input:not([type=checkbox]):not([type=radio]),select,textarea')].filter(e=>e.checkVisibility()).map(e=>({font:getComputedStyle(e).fontSize,height:e.getBoundingClientRect().height})).slice(0,8)}
   }""")

   issues=[]
   for part in ['top','middle','bottom']:
    page.evaluate("part=>scrollTo({top:part==='top'?0:part==='middle'?document.documentElement.scrollHeight/2:document.documentElement.scrollHeight,behavior:'instant'})",part);page.wait_for_timeout(100)
    found=page.evaluate("""()=>{
     const root=document.getElementById('view'),out=[];
     for(const e of root.querySelectorAll('h1,h2,h3,button,a,label,input,select,summary,strong,small,.ico,svg')){
      if(!e.checkVisibility()||e.closest('[hidden],[inert],.sr-only,[aria-hidden=true]')||getComputedStyle(e).clipPath==='inset(50%)')continue;
      const r=e.getBoundingClientRect();if(!r.width||!r.height||r.bottom<56||r.top>innerHeight-56)continue;
      let rail=false;for(let p=e.parentElement;p&&p!==root;p=p.parentElement){const s=getComputedStyle(p);if(['auto','scroll'].includes(s.overflowX)&&p.scrollWidth>p.clientWidth+2){rail=true;break}}
      if(rail)continue;
      if(r.left<7||r.right>innerWidth-7)out.push({type:'edge',tag:e.tagName,cls:e.className?.baseVal??e.className,text:e.textContent.trim().slice(0,60),left:Math.round(r.left),right:Math.round(r.right)});
      if(['BUTTON','INPUT','SELECT'].includes(e.tagName)&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).textOverflow!=='ellipsis')out.push({type:'control-content',tag:e.tagName,cls:e.className,text:e.textContent.trim().slice(0,60),extra:e.scrollWidth-e.clientWidth});
     }return out;
    }""")
    issues.extend(found)
    page.screenshot(path=str(OUT/f'{width}-{mode}-{route}-{part}.png'))
   def verify(name,ok):
    interactions.append({'theme':mode,'route':route,'name':name,'pass':bool(ok)});(OUT/'interactions.json').write_text(json.dumps(interactions,indent=2));assert ok,name;print('PASS '+name,flush=True)
   if route=='home':
    verify('Home only shows fresh next-move advice',page.locator('.home-daily-focus').evaluate("e=>e.hidden||e.querySelector('[data-daily-action=true]')!==null"))
    result=page.evaluate("""async()=>{const {homeDailyDeskMarkup,updateHomeDailyDesk}=await import('/js/home-daily-desk.js');const host=document.createElement('div');document.body.append(host);host.innerHTML=homeDailyDeskMarkup();const empty=host.firstElementChild.hidden;const advice={briefing:{actionKind:'lineup',action:'Start Bench WR',actionUrl:'https://sleeper.com/'}};updateHomeDailyDesk(host,advice);const link=host.querySelector('a');link.focus();updateHomeDailyDesk(host,advice);const fresh=!host.firstElementChild.hidden&&link===document.activeElement&&link===host.querySelector('a');updateHomeDailyDesk(host,{briefing:{actionKind:'refresh'}});const stale=host.firstElementChild.hidden;host.remove();return empty&&fresh&&stale}""")
    verify('Advice arrival, focused refresh and stale removal work',result)
   if route=='clubhouse':
    box=page.locator('.clubhouse-matchup-card:not([hidden]) .clubhouse-matchup-breakdown').first
    verify('Clubhouse keeps starting players visible and breakdown folded',page.locator('.gd-lineup-pairs').first.is_visible() and not box.evaluate('e=>e.open'))
    box.locator(':scope>summary').focus();page.keyboard.press('Enter');page.wait_for_timeout(350)
    verify('Breakdown opens by keyboard with stats and records preserved',box.evaluate("e=>e.open&&!!e.querySelector('[data-clubhouse-team-stats] table')&&!!e.querySelector('[data-clubhouse-records]')"))
    box.locator(':scope>summary').click();page.wait_for_timeout(350);verify('Breakdown closes without moving player content',not box.evaluate('e=>e.open') and page.locator('.gd-lineup-pairs').first.is_visible())
   if route=='sportsbook':
    old_view=page.locator('#view').element_handle();page.locator('#tabbar a[data-route=sportsbook]').click();page.wait_for_function('(e)=>!e.isConnected',arg=old_view);page.wait_for_selector('#view[data-route=sportsbook]:not(.is-route-loading)');page.wait_for_selector('.sb-book-reference');page.wait_for_timeout(350)
    verify('Selecting Book starts a fresh default view',page.locator('#view').get_attribute('data-route-returning')=='false')
    ref=page.locator('.sb-book-reference');verify('Book keeps reference reports out of the slate',not ref.evaluate('e=>e.open'))
    ref.locator(':scope>summary').click();page.wait_for_timeout(350);verify('Book still exposes bankroll leaderboard and receipts',ref.evaluate("e=>e.open&&!!e.querySelector('[data-book-ledger]')&&e.textContent.includes('SIN leaderboard')"))
    page.locator('#tabbar a[data-route=home]').click();page.wait_for_selector('#view[data-route=home]:not(.is-route-loading)');page.go_back();page.wait_for_selector('#view[data-route=sportsbook]:not(.is-route-loading)');page.wait_for_selector('.sb-book-reference');page.wait_for_timeout(350)
    verify('Back restores the open Book reference section',page.locator('.sb-book-reference').evaluate('e=>e.open'))
    page.locator('.sb-book-reference>summary').click();page.wait_for_timeout(350)
    page.locator('#sb-tab-pickem').click();page.wait_for_timeout(300)
    if page.locator('.sb-pickem-results').count():
     result=page.locator('.sb-pickem-results');verify('Pickem keeps results in one named section',not result.evaluate('e=>e.open'));result.locator(':scope>summary').click();page.wait_for_timeout(350);verify('Both Pickem standings remain available',result.locator('.sb-pickem-standings').count()==2);result.locator(':scope>summary').click();page.wait_for_timeout(350)
   if route=='analyzer':
    verify('Analyzer has four clear report entry points',page.locator('.analyzer-report-index>details').count()==4)
    page.locator('.scout-summary [data-ta-jump=units]').click();page.wait_for_timeout(250);verify('Full report still opens the actual position grades',page.locator('#units').evaluate('e=>e.open') and page.locator('#units .ta-position-table').is_visible())
    parent=page.locator('[data-page-detail=analyzer-season-summary]')
    if not parent.evaluate('e=>e.open'):parent.locator(':scope>summary').click();page.wait_for_timeout(350)
    verify('Expanded report adds findings without duplicate identity or grade',parent.locator('.ta-team-identity,.ta-brief-verdict').count()==0 and parent.locator('.ta-report-verdict').count()==1 and parent.locator('#outlook .so-head h3').inner_text()=='Season forecast')
    parent.screenshot(path=str(OUT/f'{width}-{mode}-analyzer-expanded.png'))
    page.locator('.ta-jump [data-ta-jump=compare]').click();page.wait_for_timeout(350)
    verify('Evidence links open both levels of comparison',page.locator('[data-page-detail=analyzer-compare-tools]').evaluate('e=>e.open') and page.locator('#compare').evaluate('e=>e.open') and page.locator('[data-ta-compare]').is_visible())
   
   row={'theme':mode,'width':width,'route':route,'loaded':ready,**metrics,'spacingIssues':issues};checks.append(row);print(json.dumps(row),flush=True);(OUT/'checks.json').write_text(json.dumps({'routes':checks,'errors':errors},indent=2))
   page.evaluate('scrollTo({top:0,behavior:"instant"})')
  page.locator('#more-btn').click();page.wait_for_timeout(250);page.screenshot(path=str(OUT/f'{width}-{mode}-more.png'));page.locator('#more-close').focus()
  reached=[]
  for _ in range(18):
   page.keyboard.press('Tab');reached.append(page.evaluate("({tag:document.activeElement.tagName,text:document.activeElement.textContent.trim(),href:document.activeElement.getAttribute('href')})"))
  (OUT/f'{width}-{mode}-focus.json').write_text(json.dumps(reached,indent=2))
  assert all(any(x['tag']=='SUMMARY' and x['text']==name for x in reached) for name in ['League tools','Your account','Golf, polls & Wall']),'More folded groups are in the focus loop'
  assert not any(x['href']=='#/rules' for x in reached),'Closed group links stay outside the focus loop'
  fold=page.locator('#more .quicknav-fold').first;fold.locator(':scope>summary').focus();page.keyboard.press('Enter');page.wait_for_timeout(100)
  assert fold.locator('a[href="#/rules"]').is_visible(),'Rules remains reachable'
  page.screenshot(path=str(OUT/f'{width}-{mode}-more-tools.png'))
  fold.locator(':scope>summary').click();page.wait_for_timeout(100)
  page.keyboard.press('Escape');page.wait_for_timeout(350)
  assert page.locator('#more-btn').evaluate('e=>e===document.activeElement'),'Escape restores More button focus'
  print('PASS More keyboard groups, Rules and Escape focus',flush=True)
 print('PAGE ERRORS',errors,flush=True);b.close()
if server:server.shutdown()
