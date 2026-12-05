"""Production UI stays static during page scroll; no backend reads or writes."""
import json, os, subprocess, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('DFL_SCROLL_REVIEW_DIR',ROOT.parent/'dfl-scroll-review'));OUT.mkdir(parents=True,exist_ok=True)
THEMES=json.loads(subprocess.check_output(['node','--input-type=module','--eval',r"""
import{readFileSync}from 'node:fs';import{MEDICINE_GROUND}from './js/team-theme.js';
const source=readFileSync('js/theme.js','utf8'),modes=Function('MEDICINE_GROUND',`return (${source.match(/const MODES = (\{[\s\S]*?\n\});/)[1]})`)(MEDICINE_GROUND),fields=[...source.matchAll(/s\.setProperty\("([^"]+)", m\.([a-zA-Z0-9]+)\);/g)];
console.log(JSON.stringify(Object.fromEntries(['dark','light'].map(key=>[key,{...Object.fromEntries(fields.map(([,css,field])=>[css,modes[key][field]])),'--accent-fill':modes[key].fill,'--accent-2-fill':modes[key].fill2}]))));
"""],cwd=ROOT,text=True))
HTML='''<!doctype html><html data-ui-motion="on"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="css/tokens.css"><link rel="stylesheet" href="css/style.css"><link rel="stylesheet" href="css/ui.css"><link rel="stylesheet" href="css/app-shared.css"><style>
body{margin:0}.topbar{position:fixed;top:0;height:44px;width:100%;background:var(--bg);z-index:120}#view{padding:60px 16px 100px;min-height:3400px}.page-head{min-height:120px}section.story{height:350px;padding-top:20px}h2{font-size:20px}
</style></head><body><header class="topbar">DFL scroll review</header><main id="view" class="view" data-page-system></main><script type="module">
import{mountPageMotion}from './js/ui-motion.js';
const themes=__THEMES__;window.setTheme=theme=>{document.documentElement.dataset.mode=theme;for(const[k,v]of Object.entries(themes[theme]))if(v!=null)document.documentElement.style.setProperty(k,v)};
const root=document.querySelector('#view');let stop;
window.fixture=route=>{stop?.();scrollTo(0,0);root.dataset.route=route;root.innerHTML=`<header class="page-head"><h1>${route}</h1></header><nav class="home-week-tabs" data-ui-tabs role="tablist" aria-label="Review views"><button role="tab" aria-selected="true">This week</button><button role="tab" aria-selected="false">Last week</button></nav><div data-home-gameday-slot><a class="gameday-matchup" href="#matchup"><span>Bayou Bombers 104.25</span><span>Klutch Sports Group 98.50</span></a></div>${Array.from({length:8},(_,i)=>`<section class="story" data-assemble><h2>Section ${i+1}</h2><p>League information stays readable while scrolling.</p></section>`).join('')}`;root.querySelectorAll('[role=tab]').forEach(button=>button.onclick=()=>root.querySelectorAll('[role=tab]').forEach(n=>n.setAttribute('aria-selected',String(n===button))));stop=mountPageMotion(root)};
window.ready=true;
</script></body></html>'''
HTML=HTML.replace('__THEMES__',json.dumps(THEMES))
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path.startswith('/scroll-review.html'):
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(HTML.encode());return
  super().do_GET()
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();checks=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('DFL_REVIEW_CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.route('https://**/*',lambda r:r.abort());page.goto(f'http://127.0.0.1:{server.server_port}/scroll-review.html');page.wait_for_function('window.ready');page.evaluate('document.fonts.ready')
 for width in [320,390]:
  page.set_viewport_size({'width':width,'height':844})
  for theme in ['light','dark']:
   page.evaluate('mode=>setTheme(mode)',theme)
   for route in ['home','clubhouse','trade','sportsbook','analyzer','history','profile','wall','facts']:
    page.evaluate('route=>fixture(route)',route);page.wait_for_timeout(360)
    baseline=page.locator('.story').first.evaluate('e=>e.getBoundingClientRect().top+scrollY')
    for y in [160,700,1400,0]:
     page.evaluate('y=>scrollTo({top:y,behavior:"instant"})',y);page.wait_for_timeout(90)
     result=page.evaluate('''()=>({overlays:document.querySelectorAll('.dfl-scroll-context,.home-score-dock,.home-score-moving').length,hidden:document.querySelectorAll('[data-scroll-title],.has-scroll-fade').length,opacity:[...document.querySelectorAll('.story,.story h2')].every(n=>getComputedStyle(n).opacity==='1'),motion:[...document.querySelectorAll('.story,.story h2')].some(n=>n.getAnimations().some(a=>a.playState==='running')),top:document.querySelector('.story').getBoundingClientRect().top+scrollY,overflow:document.documentElement.scrollWidth>innerWidth+1})''')
     assert result['overlays']==0 and result['hidden']==0 and result['opacity'] and not result['motion'] and abs(result['top']-baseline)<1 and not result['overflow'],(width,theme,route,y,result)
    # Scroll is static; deliberate tab selection still moves the selected rail.
    page.locator('[role=tab]').nth(1).click();page.wait_for_timeout(300)
    assert page.locator('[role=tab]').nth(1).get_attribute('aria-selected')=='true'
    marker=page.locator('.dfl-selection-rail');assert marker.count()==1
    assert marker.evaluate('e=>getComputedStyle(e,"::after").content')=='""'
    checks.append({'width':width,'theme':theme,'route':route,'staticScroll':True,'tabs':True})
   page.screenshot(path=str(OUT/f'{width}-{theme}-static.png'))
 assert not errors,errors
 browser.close()
server.shutdown();(OUT/'checks.json').write_text(json.dumps({'checks':checks,'errors':errors},indent=2));print(json.dumps({'cases':len(checks),'errors':errors}))
