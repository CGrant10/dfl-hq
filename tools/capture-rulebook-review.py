"""Production Rule Book renderer with read-only, isolated previous-rule fixtures."""
import hashlib,json,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('DFL_RULEBOOK_REVIEW_DIR',ROOT.parent/'dfl-rulebook-review'));OUT.mkdir(parents=True,exist_ok=True)
head=(ROOT/'index.html').read_text().split('<head>',1)[1].split('</head>',1)[0]
HTML='''<!doctype html><html><head><base href="/">'''+head+'''<link rel="stylesheet" href="css/rulebook.css"><style>.topbar{height:56px}#view{padding-top:16px}.tabbar{min-height:56px}</style></head><body><header class="topbar">DFL HQ</header><main id="view" class="view" data-route="rules" data-page-system data-route-visit-id="review-one" data-route-returning="false"></main><nav id="tabbar" class="tabbar">Rule Book · isolated review</nav><div id="toast" class="hidden"></div><script type="module">import{render,leave}from '/js/pages/rules.js';import{startUiMotion,mountPageMotion}from '/js/ui-motion.js';window.f={reads:[],fail:false,admin:false};window.show=()=>render(document.querySelector('#view'));window.leave=leave;startUiMotion();show();window.stopMotion=mountPageMotion(document.querySelector('#view'));window.ready=true;</script></body></html>'''
STUBS={
 '/js/supabase.js':"export const db=()=>({from:table=>{f.reads.push(table);const q={select:()=>q,order:()=>q,then:resolve=>resolve({data:table==='rule_categories'?[{key:'keepers',label:'Keepers'},{key:'golden',label:'The Golden Rule'}]:[{id:10,category:'keepers',content:'A kept player costs the round they were drafted in, minus one round.',sort_order:1},{id:9,category:'golden',content:'Manage your team and keep the league competitive.',sort_order:1}],error:f.fail?{message:'Fixture unavailable'}:null})};return q}});",
 '/js/inline.js':"export const canEdit=()=>f.admin;export const visible=(_t,rows)=>rows;export const hiddenClass=()=>'';export const addControl=(_t,label)=>'<button data-fixture-add>'+label+'</button>';export const editControls=()=>f.admin?'<button data-fixture-edit>Edit</button>':'';export const wireInline=()=>{};",
 '/js/members.js':"export const getMemberId=()=> 'rulebook-review';export const currentMember=()=>null;"
}
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  path=self.path.split('?',1)[0];body=HTML if path=='/rulebook-review/' else STUBS.get(path)
  if body is not None:self.send_response(200);self.send_header('Content-Type','text/html' if path.endswith('/') else 'text/javascript');self.end_headers();self.wfile.write(body.encode());return
  super().do_GET()
 def translate_path(self,path):return str(ROOT/path.split('?',1)[0].lstrip('/'))
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();checks=[]
def check(name,ok):
 checks.append({'name':name,'pass':bool(ok)});(OUT/'checks.json').write_text(json.dumps(checks,indent=2));assert ok,name;print('PASS '+name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('DFL_REVIEW_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 for width in [320,390,768]:
  for theme in ['light','dark']:
   c=b.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,service_workers='block');pg=c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(f'http://127.0.0.1:{server.server_port}/rulebook-review/#/rules');pg.wait_for_function('window.ready');pg.evaluate('document.fonts.ready');pg.evaluate('async mode=>(await import("/js/theme.js")).saveMode(mode)',theme);tag=f'{width}/{theme}'
   check(tag+' constitution opens without a database request',pg.locator('#rulebook-constitution').is_visible() and pg.evaluate('f.reads.length===0'))
   check(tag+' all articles and clauses are fully rendered',pg.locator('.constitution-article').count()==9 and pg.locator('.constitution-section').count()==21)
   check(tag+' version and original effective date are clear','Version 1.3' in pg.locator('.constitution-edition').inner_text() and 'August 08, 2025' in pg.locator('.constitution-edition').inner_text())
   check(tag+' official masthead uses the round DFL seal',pg.locator('.constitution-seal').evaluate('e=>e.complete&&e.naturalWidth>0&&getComputedStyle(e).borderRadius==="50%"') and 'shield' not in pg.locator('.constitution-seal').get_attribute('src'))
   check(tag+' articles and clauses keep complete accessible source labels',pg.locator('.constitution-article h3').evaluate_all('es=>es.length===9&&es.every(e=>/^Article [IVX]+ – /.test(e.getAttribute("aria-label")))') and pg.locator('.constitution-section h4').evaluate_all('es=>es.length===21&&es.every(e=>/^Section [0-9]+[.][0-9]+ – /.test(e.getAttribute("aria-label")))'))
   check(tag+' original document action keeps a 44px touch target',pg.locator('.rulebook-download').evaluate('e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44}'))
   check(tag+' full document fits the phone width',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
   pg.screenshot(path=str(OUT/f'opening-{width}-{theme}.png'))
   pg.locator('.rulebook-contents>summary').click();pg.locator('.rulebook-contents').screenshot(path=str(OUT/f'contents-{width}-{theme}.png'));check(tag+' contents fit above bottom navigation',pg.locator('.rulebook-contents').evaluate('e=>e.getBoundingClientRect().bottom<=document.querySelector("#tabbar").getBoundingClientRect().top+1'));check(tag+' contents links keep 44px touch targets',pg.locator('[data-rule-jump]').evaluate_all('es=>es.length===30&&es.every(e=>e.getBoundingClientRect().height>=44&&e.getBoundingClientRect().left>=0&&e.getBoundingClientRect().right<=innerWidth+1)'))
   pg.emulate_media(reduced_motion='reduce');pg.locator('[data-rule-jump="section-2-5"]').scroll_into_view_if_needed();pg.locator('[data-rule-jump="section-2-5"]').click();pg.wait_for_timeout(150)
   check(tag+' contents close and focus the exact clause below the header',pg.locator('.rulebook-contents').get_attribute('open') is None and pg.locator('#section-2-5').evaluate('e=>e===document.activeElement&&e.getBoundingClientRect().top>=document.querySelector(".topbar").getBoundingClientRect().bottom') and pg.evaluate('location.hash==="#/rules?section=2.5"'))
   pg.screenshot(path=str(OUT/f'keeper-deadline-{width}-{theme}.png'))
   pg.evaluate('scrollTo(0,0)');pg.locator('[data-rulebook-tab=previous]').click();pg.wait_for_selector('#rule-body .rule');check(tag+' previous notes stay separate with a current keeper-policy link',pg.locator('#rulebook-constitution').is_hidden() and pg.locator('[data-rulebook-current]').is_visible() and 'minus one round' in pg.locator('#rule-body').inner_text())
   pg.locator('[data-rulebook-current]').click();check(tag+' legacy keeper link opens the current constitution',pg.locator('#rulebook-constitution').is_visible() and pg.locator('#article-ii').evaluate('e=>e===document.activeElement'))
   pg.evaluate('scrollTo(0,0)');pg.locator('#rulebook-tab-constitution').focus();pg.keyboard.press('ArrowRight');check(tag+' keyboard arrows select the next document tab',pg.locator('#rulebook-tab-previous').get_attribute('aria-selected')=='true' and pg.locator('#rulebook-tab-previous').evaluate('e=>e===document.activeElement'))
   pg.evaluate('f.admin=true;show()');pg.wait_for_selector('[data-fixture-add]');check(tag+' existing admin controls remain available',pg.locator('[data-fixture-edit]').count()==1 and pg.locator('[data-fixture-add]').is_visible())
   pg.evaluate('f.fail=true;show()');pg.wait_for_selector('[data-rulebook-retry]');check(tag+' previous-rule read failures cannot hide the constitution',pg.locator('[data-rulebook-tab=constitution]').is_enabled());pg.locator('[data-rulebook-tab=constitution]').click();check(tag+' constitution stays available during a backend outage',pg.locator('.constitution-article').count()==9 and pg.locator('#rulebook-constitution').is_visible())
   pg.locator('[data-rulebook-tab=previous]').click();pg.evaluate('f.fail=false');pg.locator('[data-rulebook-retry]').click();pg.wait_for_selector('#rule-body .rule');check(tag+' previous-rule reads can retry in place',pg.locator('#rule-body .rule').count()==1)
   pg.locator('[data-rulebook-tab=constitution]').click();pg.evaluate('document.documentElement.style.fontSize="32px"');pg.wait_for_timeout(100);pg.screenshot(path=str(OUT/f'large-text-{width}-{theme}.png'));(OUT/f'large-bounds-{width}-{theme}.json').write_text(json.dumps(pg.evaluate('()=>({page:[document.documentElement.scrollWidth,innerWidth],overflow:[...document.querySelectorAll("#view *")].filter(e=>e.checkVisibility()&&e.scrollWidth>e.clientWidth+1).map(e=>({tag:e.tagName,class:e.className,text:e.textContent.slice(0,100),width:e.clientWidth,scroll:e.scrollWidth,box:e.getBoundingClientRect().toJSON()}))})'),indent=2));check(tag+' 200% text preserves complete paragraph and heading width',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and pg.locator('.constitution-document p,.constitution-document h3,.constitution-document h4').evaluate_all('es=>es.every(e=>e.scrollWidth<=e.clientWidth+1)'));pg.screenshot(path=str(OUT/f'large-text-{width}-{theme}.png'))
   pg.evaluate('document.documentElement.style.fontSize="16px";scrollTo(0,0)')
   pg.locator('.rulebook-contents>summary').click();pg.locator('[data-rule-jump="section-2-2"]').scroll_into_view_if_needed();pg.locator('[data-rule-jump="section-2-2"]').click()
   check(tag+' all five rank costs read in aligned rows',pg.locator('.constitution-rank').count()==5 and pg.locator('.constitution-rank strong').all_inner_texts()==['Round 1 cost','Round 2 cost','Round 3 cost','Round 4 cost','Round 5 cost'])
   pg.screenshot(path=str(OUT/f'keeper-costs-{width}-{theme}.png'))

   with pg.expect_download() as dl:pg.locator('.rulebook-download').click()
   file=dl.value;target=OUT/f'source-{width}-{theme}.docx';file.save_as(target);check(tag+' original Word download is byte-for-byte unchanged',target.read_bytes()==(ROOT/'documents/dfl-league-constitution-v1.3.docx').read_bytes())
   check(tag+' no browser errors',not errors);c.close()
 b.close()
server.shutdown();print(json.dumps({'checks':len(checks),'passed':True}))
