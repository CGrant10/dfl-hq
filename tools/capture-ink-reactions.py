"""Finite ink-impact lifecycle, fixed data geometry and motion preferences."""
import json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parents[1];O=Path(os.environ.get('DFL_INK_REVIEW_DIR',R.parent/'dfl-ink-review'));O.mkdir(parents=True,exist_ok=True)
head=(R/'index.html').read_text().split('</head>')[0]+'</head>'
html=head+'''<body><main id="view" class="view" data-route="clubhouse" style="padding:24px;min-height:1600px"><h1>Ink impact check</h1><section id="surface" style="height:160px;margin-top:60px;border:1px solid var(--line)"><img id="portrait" src="/tools/fixtures/player-portrait.png" style="width:64px;height:76px;margin:35px 80px;object-fit:cover"><strong>24.60</strong></section></main><script type="module">import {createInkImpact} from '/js/football-ink-motion.js';import {pinMode} from '/js/theme.js';window.mode=pinMode;window.make=()=>createInkImpact();window.fx=make();window.hit=()=>fx.burst(document.querySelector('#surface'),{anchor:document.querySelector('#portrait'),size:130,strength:.6});document.documentElement.dataset.uiMotion='on';window.ready=true;</script></body></html>'''
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(R),**kw)
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/':self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(html.encode())
  else:super().do_GET()
s=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();results=[]
def check(name,condition):
 assert condition,name
 results.append(name);print('PASS',name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for theme in ['light','dark']:
  page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{s.server_port}/');page.wait_for_function('ready');page.evaluate('mode',theme)
  before=page.locator('#surface').bounding_box();page.evaluate('hit()');page.wait_for_function('document.querySelector(".football-ink-impact")?.getAnimations().length===1');page.wait_for_timeout(100);page.screenshot(path=str(O/f'{theme}-impact.png'))
  check(theme+' score and layout stay fixed',before==page.locator('#surface').bounding_box() and page.locator('#surface strong').inner_text()=='24.60')
  page.evaluate('for(let i=0;i<20;i++)hit()');check(theme+' rapid impacts coalesce',page.locator('.football-ink-impact').count()==1)
  page.wait_for_function('document.querySelector(".football-ink-impact")?.getAnimations().length===1');page.evaluate('document.querySelector(".football-ink-impact").getAnimations()[0].pause()');top=page.locator('.football-ink-impact').bounding_box()['y'];page.evaluate('scrollBy(0,60)');page.wait_for_timeout(80)
  check(theme+' effect follows scrolling without a ghost',abs(page.locator('.football-ink-impact').bounding_box()['y']-(top-60))<1.5)
  page.evaluate('document.documentElement.dataset.uiMotion="off";dispatchEvent(new Event("dfl:ui-motion-change"))');check(theme+' turning off clears the effect',page.locator('.football-ink-impact').count()==0)
  page.evaluate('document.documentElement.dataset.uiMotion="on"');page.emulate_media(reduced_motion='reduce');page.evaluate('hit()');check(theme+' reduced motion has no burst',page.locator('.football-ink-impact').count()==0);page.emulate_media(reduced_motion='no-preference')
  page.evaluate('()=>{const nativeDecode=HTMLImageElement.prototype.decode;HTMLImageElement.prototype.decode=function(){return new Promise(resolve=>window.releaseDecode=resolve)};hit();fx.stop();releaseDecode();HTMLImageElement.prototype.decode=nativeDecode;}');page.wait_for_timeout(80)
  check(theme+' a late decode cannot revive a stopped effect',page.locator('.football-ink-impact').count()==0 and page.locator('#surface').evaluate('e=>e.style.position===""&&!e.classList.contains("football-ink-surface")'))
  page.evaluate('fx=make();hit()');page.wait_for_timeout(750);check(theme+' effect cleans itself up',page.locator('.football-ink-impact').count()==0)
  page.evaluate('fx.stop()');check(theme+' no overflow or errors',page.evaluate('document.documentElement.scrollWidth<=innerWidth') and not errors);page.close()
 b.close()
(O/'checks.json').write_text(json.dumps(results,indent=2));s.shutdown()
