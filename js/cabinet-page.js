import {mountArcadePage,mountIdleActors} from './arcade-idle.js';
import {sidelineSprite,createSpriteCanvas} from './arcade-sprite-frames.js';

const roles={home:'runner',clubhouse:'pennant',trade:'quarterback',sportsbook:'coin',analyzer:'quarterback',history:'pennant',stakes:'pennant',rules:'pennant',profile:'runner',notifications:'pennant',facts:'quarterback',finances:'coin',calendar:'pennant',polls:'quarterback',wall:'runner',keepers:'quarterback',proposals:'quarterback'};
const excluded='.bx-stage,.home-broadcast,.nfl-game-center,.home-reel-player,[data-nfl-game-center],dialog,.state.is-error';
const panels='.home-daily-focus,.tb-offer,.td-alert-receipt,.sb-ticket,.sb-pickem-game,.clubhouse-duel,.ta-team-summary,.race-hero';
const headings='h1,.home-reel-feature>header h2,.power-edition>header h2,#home-injury-title,.gd-lineup-heading h3,.tb-offers-head h2,.tb-settings-heading h2,.sb-line-columns>span:first-child,.sb-board-head h2,.section-title';
const mounts=new WeakMap();

// One visible, low-frame-rate sprite owner. Shared cancellation handles
// gestures, dialogs, background tabs and motion preferences on every page.
export function mountCabinetPage(root,options={}){
 mounts.get(root)?.();if(!root||!(root.dataset.route in roles))return()=>{};
 const modern=['home','clubhouse','sportsbook','trade'].includes(root.dataset.route),slots=new Map();let stopped=false;
 root.dataset.cabinetSystem='1';
 const decorate=()=>{for(const host of root.querySelectorAll(panels))if(!host.closest(excluded)&&!host.closest('[data-cabinet-panel]'))host.dataset.cabinetPanel='';};
 function measureText(host){
  const walk=document.createTreeWalker(host,NodeFilter.SHOW_TEXT),rects=[];
  while(walk.nextNode()){const n=walk.currentNode;if(!n.textContent.trim()||n.parentElement.closest('.cabinet-idle,[aria-hidden=true]'))continue;const range=document.createRange();range.selectNodeContents(n);const r=range.getBoundingClientRect();if(r.width&&r.height)rects.push(r);}
  return rects.length?{right:Math.max(...rects.map(r=>r.right)),height:Math.max(...rects.map(r=>r.bottom))-Math.min(...rects.map(r=>r.top))}:{right:host.getBoundingClientRect().left,height:0};
 }
 function position(slot){
  const {host,node,size}=slot;node.hidden=true;
  if(!host.isConnected||!host.checkVisibility())return;
  const box=host.getBoundingClientRect(),text=measureText(host);if(box.height<14||box.width<20||text.height>48)return;
  const zone=host.closest('header')||host.closest('.page-head,.page-identity,.utility-head,.notification-head,.tb-head-row')||host.parentElement;
  const x=text.right+5,y=box.top+Math.max(-5,(Math.min(box.height,40)-size)/2),limit=Math.min(innerWidth-16,zone.getBoundingClientRect().right);
  const controls='button,a,input,select,summary,[role=button],[role=tab]',labels=[...zone.children].filter(n=>!n.matches(controls)&&!n.querySelector(controls));
  const obstacles=new Set([...zone.querySelectorAll(controls),...labels]);
  const overlaps=[...obstacles].some(n=>{if(host.contains(n)||n.contains(host)||n.closest(excluded)||!n.checkVisibility())return false;const r=n.getBoundingClientRect();return r.width&&r.left<x+size+4&&r.right>x-4&&r.top<y+size&&r.bottom>y});
  if(x<16||x+size>limit||overlaps)return;
  node.style.left=`${x-box.left}px`;node.style.top=`${y-box.top}px`;node.hidden=false;
 }
 function scan(){
  decorate();
  for(const [host,slot]of slots)if(!host.isConnected){slot.stop();slots.delete(host);}
  for(const slot of slots.values())position(slot);
  if(!slots.size)for(const host of root.querySelectorAll(headings)){
   if(host.closest(excluded)||host.matches('.sr-only')||!host.textContent.trim()||host.closest('.gameday-player,.tb-offer,.power-row-main'))continue;
   const size=innerWidth<=360?32:40,originalPosition=host.style.position,node=document.createElement('span');
   node.className='cabinet-idle';node.dataset.idleActor=roles[root.dataset.route];node.setAttribute('aria-hidden','true');node.style.setProperty('--idle-size',`${size}px`);
   const sprite=createSpriteCanvas(sidelineSprite(roles[root.dataset.route]));node.append(sprite.node);
   if(getComputedStyle(host).position==='static')host.style.position='relative';host.append(node);
   const slot={host,node,size,readyImage:sprite.image,frames:sprite.frames,period:sprite.period,ready:sprite.ready,paint:sprite.paint,stop:()=>{sprite.stop();node.remove();host.style.position=originalPosition;}};
   position(slot);if(node.hidden){slot.stop();continue;}slots.set(host,slot);break;
  }
  return [...slots.values()];
 }
 const stopOwner=modern?mountArcadePage(root,options):mountIdleActors(root,{...options,scan});
 const changes=new MutationObserver(()=>{if(!stopped)decorate();});changes.observe(root,{childList:true,subtree:true});decorate();
 const stop=()=>{if(stopped)return;stopped=true;stopOwner();changes.disconnect();for(const s of slots.values())s.stop();slots.clear();if(mounts.get(root)===stop)mounts.delete(root);};
 mounts.set(root,stop);return stop;
}
