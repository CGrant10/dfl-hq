"""Actual trade handlers with a worker failure after an automatic data refresh.
Generate DFL_TRADE_REVIEW_DIR with tools/render-trade-review.mjs first.
All external requests and league writes are blocked.
"""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];FIXTURE=Path(os.environ['DFL_TRADE_REVIEW_DIR']);OUT=Path(os.environ['DFL_TRADE_RECOVERY_DIR']);OUT.mkdir(parents=True,exist_ok=True)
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
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for mode in ['light','dark']:
  context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block')
  context.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
  context.add_init_script('''const NativeWorker=Worker;window.Worker=class extends NativeWorker{postMessage(message,...args){if(message.type==='search'&&window.failOfferWorker){setTimeout(()=>this.onmessage?.({data:{id:message.id,error:'Isolated search failure'}}),250);return;}return super.postMessage(message,...args)}}''')
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{server.server_port}/trade-review/index.html#/trade');page.wait_for_function('window.reviewReady');page.wait_for_selector('.tb-offer');page.evaluate('async mode=>(await import("/js/theme.js")).pinMode(mode)',mode)
  check(mode+' lineup and depth impact are visible without opening details',page.locator('.tb-offer').first.locator('.tb-offer-impact').is_visible() and not page.locator('.tb-offer-preview').first.evaluate('e=>e.open'))
  page.evaluate('''()=>{window.retainedOffer=document.querySelector('.tb-offer');window.retainedPortrait=retainedOffer.querySelector('.dfl-player-portrait');window.failOfferWorker=true;window.reviewFreshData={...reviewData,pool:new Map([...reviewData.pool].map(([id,p],i)=>[id,i?{...p}:{...p,tradeValue:p.tradeValue+1}]))};document.activeElement?.blur();dispatchEvent(new Event('dfl:quick-sync-complete'))}''')
  page.wait_for_selector('[data-ti-search-status] [data-tb-retry]',timeout=15000)
  check(mode+' worker failure retains the exact offer and portrait',page.evaluate('retainedOffer===document.querySelector(".tb-offer")&&retainedPortrait===retainedOffer.querySelector(".dfl-player-portrait")'))
  check(mode+' previous results are labeled and cannot submit stale offers',page.locator('[data-ti-search-status]').inner_text().startswith('Couldn’t update. Previous offers shown.') and page.locator('.tb-offer [data-td-load-offer]').evaluate_all('es=>es.length>0&&es.every(e=>e.disabled)'))
  page.locator('.tb-offer').first.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})');page.screenshot(path=str(OUT/f'{mode}-failed.png'))
  page.evaluate('window.failOfferWorker=false');page.locator('[data-ti-search-status] [data-tb-retry]').click();page.wait_for_function('!document.querySelector("[data-ti-search-status]")&&!!document.querySelector(".tb-offer [data-td-load-offer]:not(:disabled)")',timeout=15000)
  check(mode+' Retry restores fresh actionable offers',page.locator('.tb-offer [data-td-load-offer]:not(:disabled)').count()>0)
  check(mode+' recovery has no script errors or horizontal overflow',not errors and page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  page.evaluate('reviewLeave()');context.close()
 browser.close()
server.shutdown();print(json.dumps({'checks':len(checks),'passed':True}))
