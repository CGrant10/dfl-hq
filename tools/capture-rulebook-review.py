"""Production Rule Book renderer with read-only, isolated previous-rule fixtures."""
import hashlib,json,os,re,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('DFL_RULEBOOK_REVIEW_DIR',ROOT.parent/'dfl-rulebook-review'));OUT.mkdir(parents=True,exist_ok=True)
index=(ROOT/'index.html').read_text();head=index.split('<head>',1)[1].split('</head>',1)[0]
sprites=''.join(svg for svg in re.findall(r'<svg\b[\s\S]*?</svg>',index) if '<symbol' in svg or '<defs' in svg)
HTML='''<!doctype html><html><head><base href="/">'''+head+'''<link rel="stylesheet" href="css/rulebook.css"><style>.topbar{height:56px}#view{padding-top:16px}.tabbar{min-height:56px}</style></head><body>'''+sprites+'''<header class="topbar">DFL HQ</header><main id="view" class="view" data-route="rules" data-page-system data-route-visit-id="review-one" data-route-returning="false"></main><nav id="tabbar" class="tabbar">Rule Book · isolated review</nav><div id="toast" class="hidden"></div><script type="module">import{render,leave}from '/js/pages/rules.js';import{startUiMotion,mountPageMotion}from '/js/ui-motion.js';window.f={reads:[],fail:false,admin:false};window.show=()=>render(document.querySelector('#view'));window.leave=leave;startUiMotion();show();window.stopMotion=mountPageMotion(document.querySelector('#view'));window.ready=true;</script></body></html>'''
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
   c=b.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,service_workers='block');pg=c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(f'http://127.0.0.1:{server.server_port}/rulebook-review/#/rules');pg.wait_for_function('window.ready');pg.evaluate('document.fonts.ready');pg.evaluate('async mode=>(await import("/js/theme.js")).saveMode(mode)',theme);pg.wait_for_timeout(220);tag=f'{width}/{theme}'
   check(tag+' fresh visit opens the book cover without a database request',pg.locator('.book-cover-view').is_visible() and pg.locator('.book-reader').is_hidden() and pg.evaluate('f.reads.length===0'))
   check(tag+' the authentic source edition appears on the cover','version 1.3' in pg.locator('.book-cover-edition').inner_text().lower() and 'August 08, 2025' in pg.locator('.book-cover-edition').inner_text())
   check(tag+' supplied round seal loads sharply without the shield',pg.locator('.book-cover-seal').evaluate('e=>e.complete&&e.naturalWidth>=100&&getComputedStyle(e).borderRadius==="50%"') and 'shield' not in pg.locator('.book-cover-seal').get_attribute('src'))
   check(tag+' cover controls have 44px targets',pg.locator('.book-cover-view button').evaluate_all('es=>es.every(e=>e.getBoundingClientRect().height>=44)'))
   check(tag+' cover stays within the viewport width',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
   pg.screenshot(path=str(OUT/f'cover-{width}-{theme}.png'))
   pg.locator('[data-book-open]').click();pg.wait_for_timeout(230)
   check(tag+' opening reveals the first chapter and keeps all original clauses mounted',pg.locator('.constitution-article:visible').count()==1 and pg.locator('#article-i').is_visible() and pg.locator('.constitution-article').count()==9 and pg.locator('.constitution-section').count()==21)
   check(tag+' chapter rail has nine 44px targets and one selected article',pg.locator('[data-book-chapter]').evaluate_all('es=>es.length===9&&es.every(e=>e.getBoundingClientRect().height>=44&&e.getBoundingClientRect().width>=44)') and pg.locator('[data-book-chapter][aria-current]').count()==1)
   check(tag+' original accessible article and clause labels are preserved',pg.locator('.constitution-article h3').evaluate_all('es=>es.every(e=>/^Article [IVX]+ – /.test(e.getAttribute("aria-label")))') and pg.locator('.constitution-section h4').evaluate_all('es=>es.every(e=>/^Section [0-9]+[.][0-9]+ – /.test(e.getAttribute("aria-label")))'))
   check(tag+' selected chapter has a visible theme accent',pg.locator('[data-book-chapter][aria-current]').evaluate('e=>{const c=getComputedStyle(e);return c.backgroundColor!=="rgba(0, 0, 0, 0)"&&c.backgroundColor!==c.color}'))
   pg.screenshot(path=str(OUT/f'reading-{width}-{theme}.png'))
   pg.locator('.rulebook-contents>summary').click();pg.locator('.rulebook-contents nav').screenshot(path=str(OUT/f'contents-{width}-{theme}.png'))
   check(tag+' linked contents fit above bottom navigation',pg.locator('.rulebook-contents nav').evaluate('e=>e.getBoundingClientRect().bottom<=document.querySelector("#tabbar").getBoundingClientRect().top+1'))
   check(tag+' all 30 article and clause links have 44px targets',pg.locator('.rulebook-contents [data-rule-jump]').evaluate_all('es=>es.length===30&&es.every(e=>e.getBoundingClientRect().height>=44&&e.getBoundingClientRect().right<=innerWidth+1)'))
   pg.emulate_media(reduced_motion='reduce');pg.locator('[data-rule-jump="section-2-5"]').scroll_into_view_if_needed();pg.locator('[data-rule-jump="section-2-5"]').click()
   check(tag+' a contents jump opens and focuses the exact chapter clause',pg.locator('.rulebook-contents').get_attribute('open') is None and pg.locator('#section-2-5').evaluate('e=>e===document.activeElement&&e.getBoundingClientRect().top>=document.querySelector(".topbar").getBoundingClientRect().bottom') and pg.evaluate('location.hash==="#/rules?section=2.5"') and pg.locator('.constitution-article:visible').count()==1)
   pg.screenshot(path=str(OUT/f'keeper-deadline-{width}-{theme}.png'))
   for article in ['article-iii','article-iv','article-ii']:
    pg.locator('[data-book-chapter="'+article+'"]').click()
   check(tag+' repeated chapter switching keeps selection and focus stable',pg.locator('[data-book-chapter="article-ii"]').get_attribute('aria-current')=='page' and pg.locator('#article-ii').evaluate('e=>e===document.activeElement') and pg.locator('.constitution-article:visible').count()==1)
   pg.locator('[data-book-next]').click();check(tag+' next article updates folio',pg.locator('#article-iii').is_visible() and pg.locator('[data-book-folio]').inner_text()=='03 / 09')
   pg.locator('[data-book-prev]').click();check(tag+' previous article updates folio',pg.locator('#article-ii').is_visible() and pg.locator('[data-book-folio]').inner_text()=='02 / 09')
   pg.locator('[data-book-chapter="article-ix"]').click();check(tag+' last article has no next page',pg.locator('[data-book-next]').is_disabled())
   pg.locator('[data-book-chapter="article-i"]').click();check(tag+' first article has no previous page',pg.locator('[data-book-prev]').is_disabled())
   pg.locator('.book-section-history>summary').first.click();check(tag+' section history shows the source edition without fabricated dates','No recorded amendments.' in pg.locator('.book-section-history').first.inner_text() and 'Aug 8, 2025' in pg.locator('.book-section-history').first.inner_text() and 'Dec 1, 2026' not in pg.locator('.constitution-document').inner_text())
   pg.evaluate('scrollTo(0,0)');pg.locator('.book-amendments>summary').click();check(tag+' amendment register contains original attribution and source','No recorded amendments.' in pg.locator('.book-amendments-body').inner_text() and 'Commissioner of the DFL League' in pg.locator('.book-amendments-body').inner_text())
   pg.locator('.book-amendments-body').screenshot(path=str(OUT/f'amendments-{width}-{theme}.png'))
   with pg.expect_download() as dl:pg.locator('.book-amendments .rulebook-download').click()
   target=OUT/f'source-{width}-{theme}.docx';dl.value.save_as(target);check(tag+' original Word download remains byte-for-byte identical',target.read_bytes()==(ROOT/'documents/dfl-league-constitution-v1.3.docx').read_bytes())
   pg.locator('.rulebook-contents>summary').click();check(tag+' only one index can cover the page',pg.locator('.book-amendments').get_attribute('open') is None)
   pg.locator('[data-book-read-all]').click();check(tag+' continuous reading reveals all nine articles',pg.locator('.constitution-article:visible').count()==9 and pg.locator('.book-chapter-tabs').is_hidden() and pg.locator('[data-book-folio]').inner_text()=='I–IX')
   pg.evaluate('document.documentElement.style.fontSize="32px"');pg.wait_for_timeout(80);check(tag+' 200 percent text keeps full reading width',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));pg.screenshot(path=str(OUT/f'large-text-{width}-{theme}.png'));pg.evaluate('document.documentElement.style.fontSize="16px"')
   pg.locator('[data-book-cover]').first.click();check(tag+' closing returns to the cover',pg.locator('.book-cover-view').is_visible() and pg.evaluate('location.hash==="#/rules"'))
   pg.locator('[data-book-contents]').click();pg.locator('[data-rule-jump="section-2-2"]').scroll_into_view_if_needed();pg.locator('[data-rule-jump="section-2-2"]').click();check(tag+' keeper rank costs remain complete',pg.locator('.constitution-rank strong').all_inner_texts()==['Round 1 cost','Round 2 cost','Round 3 cost','Round 4 cost','Round 5 cost']);pg.screenshot(path=str(OUT/f'keeper-costs-{width}-{theme}.png'))
   pg.evaluate('scrollTo(0,300)');y=pg.evaluate('scrollY');pg.evaluate('show()');check(tag+' background rendering preserves the active chapter and scroll',pg.locator('#article-ii').is_visible() and not pg.locator('.book-cover-view').is_visible() and abs(pg.evaluate('scrollY')-y)<2)
   pg.locator('[data-rulebook-tab=previous]').click();pg.wait_for_selector('#rule-body .rule');check(tag+' previous notes remain editable and separate',pg.locator('[data-rulebook-current]').is_visible() and 'minus one round' in pg.locator('#rule-body').inner_text())
   pg.locator('[data-rulebook-current]').click();check(tag+' previous keeper link opens the real current chapter',pg.locator('#article-ii').is_visible() and pg.locator('#article-ii').evaluate('e=>e===document.activeElement'))
   pg.locator('#rulebook-tab-constitution').focus();pg.keyboard.press('ArrowRight');check(tag+' keyboard document tabs still work',pg.locator('#rulebook-tab-previous').get_attribute('aria-selected')=='true')
   pg.evaluate('f.admin=true;show()');pg.wait_for_selector('[data-fixture-add]');check(tag+' previous-note admin controls remain',pg.locator('[data-fixture-edit]').count()==1)
   pg.evaluate('f.fail=true;show()');pg.wait_for_selector('[data-rulebook-retry]');pg.locator('[data-rulebook-tab=constitution]').click();check(tag+' a database outage cannot block the book',pg.locator('.book-reader').is_visible())
   pg.locator('[data-rulebook-tab=previous]').click();pg.evaluate('f.fail=false');pg.locator('[data-rulebook-retry]').click();pg.wait_for_selector('#rule-body .rule');check(tag+' old notes can retry after failure',pg.locator('#rule-body .rule').count()==1)
   pg.locator('[data-rulebook-tab=constitution]').click()
   pg.evaluate("""()=>{leave();const old=document.querySelector('#view'),next=old.cloneNode(false);next.dataset.routeVisitId='review-two';next.dataset.routeReturning='false';old.replaceWith(next);history.replaceState(history.state,'','#/rules');show()}""")
   check(tag+' a new page visit resets to the cover',pg.locator('.book-cover-view').is_visible())
   pg.evaluate("""()=>{leave();const old=document.querySelector('#view'),next=old.cloneNode(false);next.dataset.routeVisitId='review-one';next.dataset.routeReturning='true';old.replaceWith(next);show()}""")
   check(tag+' returning to the old visit restores its chapter',pg.locator('.book-reader').is_visible() and pg.locator('#article-ii').is_visible())
   pg.evaluate("""()=>{leave();const old=document.querySelector('#view'),next=old.cloneNode(false);next.dataset.routeVisitId='deep-link';next.dataset.routeReturning='false';old.replaceWith(next);history.replaceState(history.state,'','#/rules?section=6.2');show()}""")
   check(tag+' direct clause links bypass the cover',pg.locator('#section-6-2').is_visible() and pg.locator('#section-6-2').evaluate('e=>e===document.activeElement') and '$1,650 + DFL Championship Belt' in pg.locator('#section-6-2').evaluate('e=>e.parentElement.innerText'))
   pg.evaluate('document.documentElement.dataset.uiMotion="off"');pg.locator('[data-book-chapter="article-i"]').click();check(tag+' motion off leaves no page animation running',pg.locator('.constitution-articles').evaluate('e=>e.getAnimations().length===0'))
   pg.locator('[data-book-cover]').first.click();pg.evaluate('document.documentElement.style.fontSize="32px"');check(tag+' enlarged cover text stays inside the viewport',pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));pg.screenshot(path=str(OUT/f'large-cover-{width}-{theme}.png'))
   check(tag+' no browser errors',not errors);c.close()
 # A test-only amendment exercises the real future-history UI. No league data is written.
 source=(ROOT/'js/constitution-revisions.js').read_text();baseline=json.loads((ROOT/'documents/constitution-v1.3-baseline.json').read_text());group=baseline['articles'][0]['sections'][0];snapshot={key:group[key] for key in ['title','heading','blocks']}
 row={'id':'browser-fixture','targetId':group['id'],'version':'1.4','revisedOn':'2026-12-01','effectiveOn':'2026-12-08','summary':'Test-only amendment <img src=x onerror=alert(1)>','previous':snapshot,'next':snapshot}
 fixture=source.replace('export const CONSTITUTION_AMENDMENTS = [];','export const CONSTITUTION_AMENDMENTS = '+json.dumps([row])+';')
 c=b.new_context(viewport={'width':390,'height':844},service_workers='block');c.route('**/js/constitution-revisions.js',lambda route:route.fulfill(status=200,content_type='text/javascript',body=fixture));pg=c.new_page();pg.goto(f'http://127.0.0.1:{server.server_port}/rulebook-review/#/rules?section=1.1');pg.wait_for_function('window.ready');pg.locator('.book-section-history>summary').first.click()
 check('amendment fixture shows the actual revised and separate effective dates','Revised Dec 1, 2026' in pg.locator('.book-section-history').first.inner_text() and 'Effective Dec 8, 2026' in pg.locator('.book-section-history').first.inner_text())
 pg.locator('.book-previous-wording>summary').click();check('amendment fixture preserves previous wording and escapes summaries',group['blocks'][0]['text'] in pg.locator('.book-previous-wording').inner_text() and pg.locator('.book-section-history img').count()==0 and '<img src=x' in pg.locator('.book-section-history').first.inner_text())
 pg.evaluate('scrollTo(0,0)');pg.locator('.book-amendments>summary').click();pg.locator('.book-amendments [data-rule-jump]').click();check('amendment register links to its exact revised clause',pg.locator('#section-1-1').evaluate('e=>e===document.activeElement') and pg.locator('.book-amendments').get_attribute('open') is None);c.close()
 b.close()
server.shutdown();print(json.dumps({'checks':len(checks),'passed':True}))
