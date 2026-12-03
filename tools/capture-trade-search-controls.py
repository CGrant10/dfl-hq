"""Current Trade filter sheet and protected senders. No league writes."""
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
   page.goto(f'http://127.0.0.1:{server.server_port}/trade-review/index.html#/trade');page.wait_for_function('reviewReady');page.wait_for_selector('.tb-offer');page.evaluate("async m=>(await import('/js/theme.js')).pinMode(m)",mode);tag=f'{width}/{mode}'
   def settled():
    page.wait_for_function('!document.querySelector(".tb-search-placeholder")&&!document.querySelector("[data-tb-offers][aria-busy=true]")')
   def filters():
    page.locator('[data-tb-options]').click();sheet=page.locator('.trade-options-sheet[open]');sheet.wait_for();page.wait_for_function('!document.querySelector(".trade-options-sheet[open]").getAnimations().some(a=>a.playState==="running")');return sheet
   def roster(sheet):
    if not sheet.locator('.trade-options-protected').evaluate('e=>e.open'):sheet.locator('.trade-options-protected>summary').click()
   def apply(sheet):
    sheet.locator('[type=submit]').click();page.wait_for_function('!document.querySelector(".trade-options-sheet[open]")');settled()
   def kept():return page.locator('[data-tb-remove-filter^="protect:"]').count()
   check(tag+' default is All teams with routing folded',page.locator('[data-ta-shop-partner]').input_value()=='all' and not page.locator('.tb-refine').evaluate('e=>e.open') and not page.locator('[data-td-team]').is_visible())
   check(tag+' Offer and Want stay directly available',page.locator('[data-trade-picker="send"]').is_visible() and page.locator('[data-trade-picker="league"]').is_visible())
   check(tag+' controls have no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
   page.screenshot(path=str(OUT/f'controls-{width}-{mode}.png'))
   page.locator('[data-trade-picker="send"]').click();page.locator('[data-picker-player="1-4"]').click();page.wait_for_function('!document.querySelector(".trade-player-picker")?.open');settled()
   sheet=filters();check(tag+' package settings start folded',not sheet.locator('.trade-options-advanced').evaluate('e=>e.open'));roster(sheet)
   check(tag+' complete offensive roster available',sheet.locator('[data-options-protect]').count()==11)
   sheet.locator('[data-options-protect="1-4"]').check();page.keyboard.press('Escape');page.wait_for_function('!document.querySelector(".trade-options-sheet[open]")')
   check(tag+' cancel leaves protection and send anchor untouched',kept()==0 and page.locator('[data-tb-send-targets] [data-tb-remove-anchor]').count()==1)
   sheet=filters();roster(sheet);sheet.locator('[data-options-protect="1-4"]').check();sheet.locator('input[type=search]').fill('Hockenson');sheet.locator('[data-options-protect="1-10"]').check();sheet.locator('input[type=search]').fill('')
   check(tag+' filtered selection retains previous choices',sheet.locator('[data-options-protect="1-4"]').is_checked() and sheet.locator('[data-options-protect="1-10"]').is_checked())
   check(tag+' roster names and touch rows fit',sheet.locator('.trade-protected-player').evaluate_all("es=>es.every(e=>e.getBoundingClientRect().height>=44&&getComputedStyle(e.querySelector('.dfl-player-copy>strong')).whiteSpace==='nowrap')"))
   check(tag+' FantasyCalc opens actual database with format guidance',sheet.locator('.trade-options-market').get_attribute('href')=='https://fantasycalc.com/database' and 'full PPR' in sheet.locator('.trade-options-market').get_attribute('aria-label'))
   page.screenshot(path=str(OUT/f'protected-{width}-{mode}.png'));apply(sheet)
   check(tag+' protecting selected sender removes its anchor',kept()==2 and not page.locator('[data-tb-send-targets] [data-tb-remove-anchor]').count() and page.locator('[data-tb-add-anchor="send"] option[value="1-4"]').count()==0)
   for tier in ['fair','aggressive','steal']:
    page.locator(f'[data-tb-intent="{tier}"]').first.click();settled()
    check(tag+' '+tier+' never displays protected sender',not page.locator('.tb-offer [data-trade-player="1-4"],.tb-offer [data-trade-player="1-10"]').count())
   page.reload();page.wait_for_function('reviewReady');settled()
   check(tag+' new visit keeps exclusions and defaults to All teams',kept()==2 and page.locator('[data-ta-shop-partner]').input_value()=='all')
   page.locator('.tb-refine>summary').click();page.locator('[data-td-team]').select_option('2');settled()
   check(tag+' another roster has separate exclusions',kept()==0)
   page.locator('[data-td-team]').select_option('1');settled()
   check(tag+' original roster restores exclusions',kept()==2)
   sheet=filters();sheet.locator('[data-options-reset]').click();apply(sheet)
   check(tag+' Reset restores sender choices',kept()==0 and page.locator('[data-tb-add-anchor="send"] option[value="1-4"]').count()==1)
   page.evaluate("document.documentElement.style.fontSize='32px'");page.locator('.tb-setup').scroll_into_view_if_needed();check(tag+' 200% controls stay in bounds',page.evaluate('document.documentElement.scrollWidth<=innerWidth'));page.screenshot(path=str(OUT/f'large-{width}-{mode}.png'))
   sheet=filters();check(tag+' enlarged sheet keeps footer inside screen',sheet.locator('footer').evaluate('e=>e.getBoundingClientRect().bottom<=innerHeight+1'));page.screenshot(path=str(OUT/f'protected-large-{width}-{mode}.png'));page.keyboard.press('Escape');page.wait_for_function('!document.querySelector(".trade-options-sheet[open]")')
   page.evaluate("async()=>{document.documentElement.style.fontSize='';const {savePageChoice}=await import('/js/page-disclosure.js');savePageChoice('gameday-motion','off')}");sheet=filters();page.wait_for_timeout(50)
   check(tag+' motion-off respects saved setting',sheet.evaluate('e=>!e.getAnimations().some(a=>a.playState==="running")'))
   page.evaluate('reviewLeave()');check(tag+' route cleanup removes sheet without errors',not page.locator('.trade-options-sheet').count() and not errors);c.close()
 browser.close()
server.shutdown();print(json.dumps({'checks':len(checks)}))
