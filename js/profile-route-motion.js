import {readPageChoice} from './page-disclosure.js';
let installed=false,intent=null,connection=null,active=null,sequence=0;
const allowed=()=>readPageChoice('gameday-motion',['on','off'],'on')!=='off'&&!document.hidden&&document.documentElement.dataset.uiMotion!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
const visible=node=>{const r=node?.getBoundingClientRect();return !!r&&r.width>0&&r.height>0&&r.top>=56&&r.bottom<=innerHeight-48};
const markFor=link=>link?.querySelector('.dfl-team-mark')||link?.closest('.clubhouse-game-side,.gameday-faceoff-team,.power-row-main,.dfl-team')?.querySelector('.dfl-team-mark');
function cancel(){active?.transition?.skipTransition();active?.cleanup();active=null}
export function mountProfileRouteMotion(){
 if(installed)return;installed=true;
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest?.('a[href^="#/profile?id="]'),mark=markFor(link);if(!link||!visible(mark))return;
  intent={hash:link.getAttribute('href'),from:location.hash,at:performance.now(),mark};
 },true);
 window.addEventListener('resize',cancel);window.addEventListener('pagehide',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});window.addEventListener('dfl:ui-motion-change',()=>{if(!allowed())cancel()});matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{if(!allowed())cancel()});
}
export async function renderWithProfileMotion(render,previous,nextHash,{back=false}={}){
 const interrupted=!!active,token=++sequence;cancel();const selected=intent;intent=null;
 const entering=selected&&selected.hash===nextHash&&performance.now()-selected.at<1500;
 const returning=back&&connection&&previous?.dataset.route==='profile'&&nextHash===connection.from;
 if(!returning&&nextHash.split('?')[0]==='#/profile')connection=null;
 const source=entering?selected.mark:returning?previous.querySelector('.ph-team-mark'):null;
 if(!entering&&!returning||interrupted||!allowed()||!document.startViewTransition||!visible(source))return render();
 if(entering)connection={hash:selected.hash,from:selected.from};
 const styles=[];let cleaned=false,invoked=false,transition;document.documentElement.dataset.profileTransition=String(token);
 const mark=node=>{styles.push([node,node.style.viewTransitionName]);node.style.viewTransitionName='dfl-profile-mark'};
 const cleanup=()=>{if(cleaned)return;cleaned=true;for(const[n,value]of styles)n.style.viewTransitionName=value;if(document.documentElement.dataset.profileTransition===String(token))delete document.documentElement.dataset.profileTransition;if(active?.cleanup===cleanup)active=null};mark(source);
 try{
  transition=document.startViewTransition(async()=>{
   invoked=true;if(token!==sequence||location.hash!==nextHash){transition?.skipTransition();return}await render();if(cleaned||token!==sequence||location.hash!==nextHash)return;
   const root=document.getElementById('view'),target=entering?root?.querySelector('.ph-team-mark'):markFor([...root?.querySelectorAll('a[href]')||[]].find(a=>a.getAttribute('href')===connection.hash));
   if(!visible(target)){transition?.skipTransition();return}mark(target);target.getBoundingClientRect();
  });active={transition,cleanup};transition.ready.catch(()=>{});await transition.updateCallbackDone;
 }catch{if(!invoked)await render()}
 finally{if(transition)transition.finished.then(cleanup,cleanup);else cleanup()}
}
