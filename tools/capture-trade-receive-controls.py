"""Visible whole-trade filters, real workers and page handlers; providers isolated."""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];FIX=Path(os.environ.get('DFL_TRADE_REVIEW_DIR',ROOT.parent/'dfl-trade-review'));OUT=Path(os.environ.get('DFL_TRADE_CONTROLS_DIR',FIX/'receive-controls'));OUT.mkdir(parents=True,exist_ok=True);checks=[]
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  name=self.path.split('?')[0];body="export const db=()=>({});export const edge=()=>{throw Error('Writes blocked')};export const privilegedFunctionHeaders=()=>({});" if name=='/js/supabase.js' else "export const currentMember=()=>null;export const loadMemberDirectory=async()=>[];" if name=='/js/members.js' else None
  if body is not None:self.send_response(200);self.send_header('Content-Type','text/javascript');self.end_headers();self.wfile.write(body.encode());return
  super().do_GET()
 def translate_path(self,path):
  clean=path.split('?')[0];return str(FIX/clean.removeprefix('/trade-review/')) if clean.startswith('/trade-review/') else str(ROOT/clean.lstrip('/'))
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('DFL_REVIEW_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 for width in [320,390]:
  for theme in ['light','dark']:
   c=b.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,service_workers='block');c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort());page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{server.server_port}/trade-review/index.html#/trade');page.wait_for_function('window.reviewReady');page.wait_for_selector('.tb-offer');page.evaluate("async t=>(await import('/js/theme.js')).pinMode(t)",theme);page.wait_for_timeout(400)
   def settled():page.wait_for_function('!document.querySelector(".tb-search-placeholder")&&!document.querySelector("[data-tb-offers][aria-busy=true]")')
   def option(field,value):page.locator(f'[data-tb-option="{field}"]').select_option(value);settled()
   assert page.locator('[data-ta-shop-partner]').input_value()=='all';assert page.locator('[data-td-team]').is_visible()
   assert page.locator('[data-trade-picker="send"]').is_visible();assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
   page.locator('.tb-refine>summary').click();assert page.locator('[data-tb-add-member]').is_visible();page.screenshot(path=str(OUT/f'teams-open-{width}-{theme}.png'));page.locator('.tb-refine>summary').click()
   page.locator('[data-tb-receive-preset="flex-skill"]').click();settled();option('maxPlayers','4');option('sendCount','1')
   page.locator('[data-tb-protected]').click();sheet=page.locator('dialog.trade-protected-sheet[open]');sheet.locator('[data-protected-player="1-3"]').check();sheet.locator('[type=search]').fill('kelce');assert sheet.locator('.trade-protected-player:visible').count()==1;sheet.locator('[type=search]').fill('');page.screenshot(path=str(OUT/f'protected-{width}-{theme}.png'));sheet.locator('[data-protected-save]').click();settled()
   assert page.locator('[data-tb-remove-filter="protect:1-3"]').count()==1
   valid=page.evaluate("()=>{const es=[...document.querySelectorAll('.tb-offer [data-td-load-offer][data-send-a]')];return es.length>0&&es.every(e=>{const a=e.dataset.sendA.split(',').filter(Boolean),b=e.dataset.sendB.split(',').filter(Boolean);return a.length===1&&!a.includes('1-3')&&a.length+b.length<=4&&[...a,...b].every(id=>['RB','WR'].includes(reviewData.pool.get(id).position))})}");assert valid
   contrast=page.locator('.tb-options-bar').evaluate("async e=>{const {reviewTextContrast}=await import('/tools/home-review-contrast.js');return reviewTextContrast(e).failures}");assert not contrast,contrast
   assert page.locator('[data-tb-option="sendCount"]').evaluate('e=>e.getBoundingClientRect().top')==page.locator('[data-tb-option="receiveCount"]').evaluate('e=>e.getBoundingClientRect().top')
   page.locator('[data-tb-protected]').click();sheet=page.locator('dialog.trade-protected-sheet[open]');sheet.locator('[data-protected-clear]').click();page.keyboard.press('Escape');page.wait_for_function('!document.querySelector("dialog.trade-protected-sheet[open]")');assert page.locator('[data-tb-protected]').evaluate('e=>e===document.activeElement');assert page.locator('[data-tb-remove-filter="protect:1-3"]').count()==1
   assert page.locator('[data-tb-option="maxPlayers"]').input_value()=='4'
   page.locator('[data-tb-remove-filter="protect:1-3"]').click();settled();assert not page.locator('[data-tb-remove-filter="protect:1-3"]').count()
   page.evaluate('document.documentElement.style.fontSize="32px"');page.locator('.tb-options-bar').screenshot(path=str(OUT/f'options-large-{width}-{theme}.png'));assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
   page.evaluate('document.documentElement.style.fontSize="";window.reviewSchedules=new Promise(resolve=>window.resolveOptionsSchedule=resolve);void 0');page.locator('[data-tb-option="horizon"]').focus();page.locator('[data-tb-option="horizon"]').select_option('next4');page.locator('.tb-options-status').filter(has_text='Checking schedules').wait_for();assert page.locator('[data-tb-option="horizon"]').evaluate('e=>e===document.activeElement')
   option('horizon','season');page.evaluate('window.resolveOptionsSchedule([{week:12,schedule:new Map()}])');page.wait_for_timeout(350);assert page.locator('[data-tb-option="horizon"]').input_value()=='season';assert not page.locator('.tb-options-status').is_visible()
   page.evaluate('window.reviewSchedules=[]');option('horizon','next4');page.locator('.tb-options-status').filter(has_text='Schedules unavailable').wait_for();assert page.locator('[data-tb-retry-schedules]').is_visible();assert not errors,errors
   checks.append({'width':width,'theme':theme,'bothWaysPositions':True,'protectedPlayer':True,'cancelPreserves':True,'focusRestored':True,'largeText':True,'staleSchedulesIgnored':True,'scheduleRetry':True,'pageErrors':errors});print('PASS',width,theme,flush=True);c.close()
 b.close()
server.shutdown();(OUT/'results.json').write_text(json.dumps(checks,indent=2))
