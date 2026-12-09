"""Visible trade workbench, all filters and protected senders. No league writes."""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];FIXTURE=Path(os.environ.get('DFL_TRADE_REVIEW_DIR','/tmp/dfl-trade-1506'));OUT=Path(os.environ.get('DFL_TRADE_CONTROLS_DIR',FIXTURE/'controls'));OUT.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  path=self.path.split('?',1)[0]
  body="export const db=()=>({});export const edge=()=>{throw Error('Review writes blocked')};export const privilegedFunctionHeaders=()=>({});" if path=='/js/supabase.js' else "export const currentMember=()=>null;export const loadMemberDirectory=async()=>[];" if path=='/js/members.js' else None
  if body is not None:self.send_response(200);self.send_header('Content-Type','text/javascript');self.end_headers();self.wfile.write(body.encode());return
  super().do_GET()
 def translate_path(self,path):
  clean=path.split('?',1)[0];return str(FIXTURE/clean.removeprefix('/trade-review/')) if clean.startswith('/trade-review/') else str(ROOT/clean.lstrip('/'))
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();checks=[]
def check(name,ok):
 checks.append({'name':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('DFL_REVIEW_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 for width in [320,390]:
  for mode in ['light','dark']:
   c=browser.new_context(viewport={'width':width,'height':844},has_touch=True,is_mobile=True,service_workers='block');c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort());page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{server.server_port}/trade-review/index.html#/trade');page.wait_for_function('window.reviewReady');page.wait_for_selector('.tb-offer');page.evaluate("async m=>(await import('/js/theme.js')).pinMode(m)",mode);tag=f'{width}/{mode}'
   def settled():
    page.wait_for_function('!document.querySelector(".tb-search-placeholder")&&!document.querySelector("[data-tb-offers][aria-busy=true]")')
   def roster():
    page.locator('[data-tb-protected]').click();sheet=page.locator('dialog.trade-protected-sheet[open]');sheet.wait_for();page.wait_for_function('!document.querySelector("dialog.trade-protected-sheet[open]").getAnimations().some(a=>a.playState==="running")');return sheet
   def save(sheet):
    sheet.locator('[data-protected-save]').click();page.wait_for_function('!document.querySelector("dialog.trade-protected-sheet[open]")');settled()
   def kept():return page.locator('[data-tb-remove-filter^="protect:"]').count()
   def option(field,value):
    if field!='goal' and not page.locator('.tb-size-options').evaluate('e=>e.open'):page.locator('.tb-size-options>summary').click()
    control=page.locator(f'[data-tb-option="{field}"]');control.focus();control.select_option(value);settled()
    check(tag+' '+field+' preserves the native control and focus',control.evaluate('e=>e===document.activeElement'))
   check(tag+' default All teams and trading identity are visible',page.locator('[data-ta-shop-partner]').input_value()=='all' and page.locator('[data-td-team]').is_visible())
   check(tag+' team selectors share one compact row',page.locator('.tb-team-choices').evaluate("e=>{const r=[...e.querySelectorAll(':scope>.tb-team-select')].map(e=>e.getBoundingClientRect());return r.length===2&&Math.abs(r[0].top-r[1].top)<1&&r.every(r=>r.height>=44)}"))
   check(tag+' Targets shares the multi-team utility row',page.locator('.tb-filter-toolbar').evaluate("e=>{const a=e.querySelector('.tb-refine>summary').getBoundingClientRect(),b=e.querySelector('.trade-watch>summary').getBoundingClientRect();return Math.abs(a.top-b.top)<1&&a.height>=44&&b.height>=44}"))
   page.locator('.trade-watch>summary').focus();page.keyboard.press('Enter');page.wait_for_function('document.querySelector(".trade-watch").open')
   name=page.evaluate("reviewData.pool.get('2-4').name");page.locator('[data-tw-search]').fill(name);page.locator('.trade-watch [data-tw-add="2-4"]').click()
   check(tag+' targets remain searchable, saved and keyboard focused',page.locator('.trade-watch>summary>b').inner_text()=='1' and page.locator('[data-tw-search]').evaluate('e=>e===document.activeElement'))
   page.locator('[data-tw-remove="2-4"]').click();page.locator('.trade-watch>summary').click();page.wait_for_timeout(350)
   check(tag+' empty Targets is compact after remove and close',not page.locator('.trade-watch').evaluate('e=>e.open') and page.locator('.trade-watch>summary>b').count()==0)
   check(tag+' positions, goal and protected players stay directly available',page.locator('[data-tb-option="goal"]').is_visible() and page.locator('[data-tb-receive-position]').count()==4 and page.locator('[data-tb-protected]').is_visible())
   check(tag+' default size settings are named and compact',not page.locator('.tb-size-options').evaluate('e=>e.open') and 'Max 8' in page.locator('[data-tb-size-summary]').inner_text() and not page.locator('.tb-refine').evaluate('e=>e.open'))
   page.locator('.tb-size-options>summary').focus();page.keyboard.press('Enter');page.wait_for_function('document.querySelector(".tb-size-options").open')
   check(tag+' all secondary filters open with the keyboard',all(page.locator(f'[data-tb-option="{f}"]').is_visible() for f in ['sendCount','receiveCount','maxPlayers','horizon']))
   check(tag+' Offer and Want are directly available',page.locator('[data-trade-picker="send"]').is_visible() and page.locator('[data-trade-picker="league"]').is_visible())
   check(tag+' controls fit the screen',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
   page.locator('.tb-setup').screenshot(path=str(OUT/f'controls-{width}-{mode}.png'))
   page.locator('[data-trade-picker="send"]').click();page.locator('[data-picker-player="1-4"]').click();page.wait_for_function('!document.querySelector(".trade-player-picker")?.open');settled()
   sheet=roster();check(tag+' complete offensive roster available',sheet.locator('[data-protected-player]').count()==11)
   sheet.locator('[data-protected-player="1-4"]').check();page.keyboard.press('Escape');page.wait_for_function('!document.querySelector("dialog.trade-protected-sheet[open]")')
   check(tag+' cancel leaves exclusions and sender untouched',kept()==0 and page.locator('[data-tb-send-targets] [data-tb-remove-anchor]').count()==1)
   sheet=roster();sheet.locator('[data-protected-player="1-4"]').check();sheet.locator('input[type=search]').fill('Hockenson');sheet.locator('[data-protected-player="1-10"]').check();sheet.locator('input[type=search]').fill('')
   check(tag+' search retains prior selections',sheet.locator('[data-protected-player="1-4"]').is_checked() and sheet.locator('[data-protected-player="1-10"]').is_checked())
   check(tag+' roster names and touch rows fit',sheet.locator('.trade-protected-player').evaluate_all("es=>es.every(e=>e.getBoundingClientRect().height>=44&&getComputedStyle(e.querySelector('.dfl-player-copy>strong')).whiteSpace==='nowrap')"))
   page.screenshot(path=str(OUT/f'protected-{width}-{mode}.png'));save(sheet)
   check(tag+' exclusions remove selected sender and update visible count',kept()==2 and page.locator('[data-tb-protected-count]').inner_text()=='2' and not page.locator('[data-tb-send-targets] [data-tb-remove-anchor]').count() and not page.locator('[data-tb-add-anchor="send"] option[value="1-4"]').count())
   for tier in ['fair','aggressive','steal']:
    page.locator(f'[data-tb-intent="{tier}"]').first.click();settled()
    check(tag+' '+tier+' never offers protected players',not page.locator('.tb-offer [data-trade-player="1-4"],.tb-offer [data-trade-player="1-10"]').count())
   page.locator('[data-tb-receive-preset="flex-skill"]').click();settled();option('maxPlayers','4');option('sendCount','1')
   valid=page.evaluate("()=>[...document.querySelectorAll('.tb-offer [data-td-load-offer][data-send-a]')].every(e=>{const a=e.dataset.sendA.split(',').filter(Boolean),b=e.dataset.sendB.split(',').filter(Boolean);return a.length===1&&a.length+b.length<=4&&[...a,...b].every(id=>['RB','WR'].includes(reviewData.pool.get(id).position))})")
   check(tag+' positions and package limits apply to both sides',valid)
   check(tag+' custom size remains visible when folded',page.locator('[data-tb-size-summary]').inner_text()=='Send 1 · Max 4 · Season')
   page.locator('.tb-size-options>summary').click();check(tag+' folded settings retain the active limits',not page.locator('[data-tb-option="maxPlayers"]').is_visible() and 'Max 4' in page.locator('[data-tb-size-summary]').inner_text())
   option('goal','RB');page.locator('[data-tb-receive-position="RB"]').uncheck();settled()
   check(tag+' conflicting goal resets to Best fit',page.locator('[data-tb-option="goal"]').input_value()=='best' and page.locator('[data-tb-option="goal"] option[value=RB]').evaluate('e=>e.disabled'))
   page.reload();page.wait_for_function('window.reviewReady');settled()
   check(tag+' fresh visit retains exclusions and defaults to All teams',kept()==2 and page.locator('[data-ta-shop-partner]').input_value()=='all')
   page.locator('[data-td-team]').select_option('2');settled();check(tag+' another roster has separate exclusions',kept()==0)
   page.locator('[data-td-team]').select_option('1');settled();check(tag+' original roster restores exclusions',kept()==2)
   page.locator('[data-tb-reset-options]').click();settled()
   check(tag+' Reset restores every filter and sender choices',kept()==0 and page.locator('[data-tb-add-anchor="send"] option[value="1-4"]').count()==1 and page.locator('[data-tb-receive-position]:checked').count()==4 and page.locator('[data-tb-option="maxPlayers"]').input_value()=='8')
   check(tag+' real market database and format guidance retained',page.locator('.tb-settings-bottom>a').get_attribute('href')=='https://fantasycalc.com/database' and 'full PPR' in page.locator('.tb-settings-bottom>a').get_attribute('aria-label'))
   page.locator('.tb-refine>summary').click();page.locator('[data-tb-add-member]').click();settled()
   check(tag+' adding a member opens explicit multi-team routing',page.locator('[data-td-member]').count()==2 and page.locator('.td-custom').is_visible())
   page.locator('[data-td-mode="offers"]').click();settled()
   check(tag+' multi-team search retains members and destinations',page.locator('[data-tb-member]').count()==1 and page.locator('.tb-trade-route [data-td-mode="manual"]').is_visible())
   page.locator('[data-tb-remove-member]').click();settled()
   page.evaluate("document.documentElement.style.fontSize='32px'");page.locator('.tb-options-bar').scroll_into_view_if_needed()
   check(tag+' 200% filters remain in bounds',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
   page.locator('.tb-options-bar').screenshot(path=str(OUT/f'large-{width}-{mode}.png'))
   sheet=roster();check(tag+' enlarged roster footer remains reachable',sheet.locator('footer').evaluate('e=>e.getBoundingClientRect().bottom<=innerHeight+1'));page.keyboard.press('Escape');page.wait_for_function('!document.querySelector("dialog.trade-protected-sheet[open]")')
   page.evaluate("async()=>{document.documentElement.style.fontSize='';const {savePageChoice}=await import('/js/page-disclosure.js');savePageChoice('gameday-motion','off')}");sheet=roster()
   check(tag+' motion-off opens without animation',sheet.evaluate('e=>!e.getAnimations().some(a=>a.playState==="running")'))
   page.evaluate('reviewLeave()');check(tag+' route cleanup removes sheet without errors',not page.locator('dialog.trade-protected-sheet').count() and not errors);c.close()
 browser.close()
server.shutdown();print(json.dumps({'checks':len(checks)}))
