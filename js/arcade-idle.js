import {arcadeMotionScope} from './arcade-motion-scope.js';

// A single, low-frame-rate owner per page. Scroll only pauses the owner; it
// never measures or drives art. Offscreen, hidden and disabled pages do no work.
export function mountIdleActors(root,{scan,delay=0,pauseAfterInput=120,visibility=.98,turn=10000,motion=()=>true}={}){
 const scope=arcadeMotionScope({motion}),bindings=new AbortController(),actors=new Map();
 let stopped=false,timer=0,layout=0,current=null,next=0,lastActivity=-Infinity,started=0,frame=0;
 const blocked=()=>!scope.allowed()||!root.isConnected||[...document.querySelectorAll('dialog[open],[role="dialog"][aria-modal="true"]')].some(n=>!n.closest('[hidden],.hidden')&&n.checkVisibility())||document.getElementById('more-btn')?.getAttribute('aria-expanded')==='true'||document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
 const allowed=a=>a.inView&&!a.node.hidden&&!a.node.closest('[hidden],[inert]')&&a.ready()&&(!a.allowed||a.allowed());
 function pause(){clearTimeout(timer);timer=0;if(current){delete current.node.dataset.idlePlaying;current.paint(0);current=null;}frame=0;}
 function schedule(ms=delay){clearTimeout(timer);timer=0;if(!stopped&&!blocked()&&[...actors.values()].some(allowed))timer=setTimeout(tick,ms);}
 function tick(){
  timer=0;if(stopped||blocked()){pause();return;}
  const remaining=pauseAfterInput-(performance.now()-lastActivity);if(remaining>0){schedule(remaining);return;}
  if(!current||!allowed(current)||performance.now()-started>=turn){
   pause();const visible=[...actors.values()].filter(allowed);if(!visible.length)return;
   current=visible[next++%visible.length];current.node.dataset.idlePlaying='';started=performance.now();
  }
  frame=(frame+1)%current.frames;current.paint(frame);timer=setTimeout(tick,current.period||420);
 }
 const intersection=new IntersectionObserver(entries=>{
  for(const e of entries){const a=actors.get(e.target);if(a)a.inView=e.isIntersecting&&e.intersectionRatio>=visibility;}
  if(current&&!allowed(current))pause();if(!current)schedule(Math.max(delay,pauseAfterInput-(performance.now()-lastActivity)));
 },{threshold:[0,visibility,1],rootMargin:'-64px 0px -64px 0px'});
 function refresh(){
  layout=0;if(stopped)return;
  for(const [node,a]of actors)if(!node.isConnected){if(current===a)pause();intersection.unobserve(node);a.stop?.();actors.delete(node);}
  for(const a of scan?.()||[]){if(actors.has(a.node))continue;actors.set(a.node,a);a.paint(0);intersection.observe(a.node);for(const image of [a.image,a.readyImage].filter(Boolean))image.addEventListener('load',()=>{if(!current)schedule(Math.max(delay,pauseAfterInput-(performance.now()-lastActivity)));},{once:true,signal:bindings.signal});}
  if(current&&!allowed(current))pause();if(!current)schedule(Math.max(delay,pauseAfterInput-(performance.now()-lastActivity)));
 }
 const queue=()=>{if(!stopped&&!layout)layout=requestAnimationFrame(refresh);};
 // High-frequency input only cancels/restarts one timer; no layout reads.
 const activity=()=>{lastActivity=performance.now();pause();if(!stopped)timer=setTimeout(tick,pauseAfterInput);};
 const preference=()=>{pause();schedule();};
 const release=scope.own(pause);
 const changes=new MutationObserver(records=>{if(records.every(r=>r.type==='attributes'&&r.oldValue===r.target.getAttribute(r.attributeName)||r.target.closest?.('[data-idle-actor]')||r.type==='childList'&&[...r.addedNodes,...r.removedNodes].every(n=>n.nodeType!==1||n.matches?.('[data-idle-actor]'))))return;queue();});
 changes.observe(root,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['hidden','open','data-race-state','data-bx-visible']});
 const dialogs=new MutationObserver(preference);dialogs.observe(document.body,{childList:true});
 const more=new MutationObserver(preference),moreButton=document.getElementById('more-btn');if(moreButton)more.observe(moreButton,{attributes:true,attributeFilter:['aria-expanded']});
 const size=new ResizeObserver(queue);size.observe(root);
 for(const event of ['pointerdown','wheel','keydown','focusin'])root.addEventListener(event,activity,{capture:true,passive:true,signal:bindings.signal});
 root.addEventListener('focusout',()=>queueMicrotask(activity),{signal:bindings.signal});
 document.addEventListener('scroll',activity,{capture:true,passive:true,signal:bindings.signal});
 // Visibility resumes after the shared scope's cancellation listener. Capture
 // is needed only for non-bubbling disclosure/dialog events.
 for(const event of ['visibilitychange','toggle','close'])document.addEventListener(event,preference,{capture:event!=='visibilitychange',signal:bindings.signal});
 for(const event of ['dfl:ui-motion-change','dfl:race-motion-change','pageshow'])window.addEventListener(event,preference,{signal:bindings.signal});
 window.addEventListener('pagehide',pause,{signal:bindings.signal});
 window.addEventListener('resize',()=>{activity();queue();},{signal:bindings.signal});
 const media=matchMedia('(prefers-reduced-motion:reduce)');media.addEventListener('change',preference);
 refresh();document.fonts?.ready.then(queue);
 return()=>{if(stopped)return;stopped=true;pause();release();scope.stop();bindings.abort();media.removeEventListener('change',preference);intersection.disconnect();changes.disconnect();dialogs.disconnect();more.disconnect();size.disconnect();cancelAnimationFrame(layout);for(const a of actors.values())a.stop?.();actors.clear();};
}

function textRects(host){
 const walk=document.createTreeWalker(host,NodeFilter.SHOW_TEXT),rects=[];
 while(walk.nextNode()){const text=walk.currentNode;if(!text.textContent.trim()||text.parentElement.closest('[aria-hidden="true"],.sr-only'))continue;const range=document.createRange();range.selectNodeContents(text);rects.push(...range.getClientRects());}
 return rects;
}
const overlap=(a,b)=>a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+3&&a.bottom>b.top-3;

export function mountArcadePage(root,options={}){
 const route=root.dataset.route;if(!['home','clubhouse','sportsbook'].includes(route))return()=>{};
 const slots=new Map();
 const specs=route==='home'?[{selector:'[data-gameday-card] h2,.home-reel-feature>header h2',kind:'quarterback',w:28,h:35}]:route==='sportsbook'?[{selector:'.sb-wallet>small',kind:'coin',w:20,h:20,before:true}]:[
  {selector:'.clubhouse-header h1',kind:'pennant',w:28,h:28},
 ];
 function scan(){
  for(const [host,s]of slots)if(!host.isConnected||!s.node.isConnected){s.stop();slots.delete(host);}
  let homePlaced=false;
  for(const spec of specs)for(const host of root.querySelectorAll(spec.selector)){
   if(host.closest('.bx-stage,.home-broadcast,.nfl-game-center,dialog'))continue;
   const zone=host.closest('header,.page-identity,.gd-lineup-heading,.sb-masthead')||host.parentElement;
   let s=slots.get(host);
   if(!s){
    const node=document.createElement('span');node.className='arcade-idle-actor';node.dataset.idleActor=spec.kind;node.setAttribute('aria-hidden','true');node.hidden=true;node.style.setProperty('--actor-width',`${spec.w}px`);node.style.setProperty('--actor-height',`${spec.h}px`);
    const image=new Image();image.alt='';image.decoding='async';image.draggable=false;node.append(image);
    // Use the surrounding header as the containing block. Heading ellipsis
    // stays intact and cannot clip a neighboring decorative sprite.
    const originalPosition=zone.style.position;if(getComputedStyle(zone).position==='static')zone.style.position='relative';zone.append(node);
    s={node,host,image,frames:2,period:spec.kind==='coin'?650:460,inView:false,ready:()=>image.complete&&image.naturalWidth>0,paint:frame=>{image.style.transform=`translateX(${-frame*spec.w}px)`;},stop:()=>{image.onload=null;image.onerror=null;node.remove();zone.style.position=originalPosition;}};
    image.onerror=()=>{node.hidden=true;};
    image.src=spec.kind==='coin'?'assets/arcade-sin-coin.webp':`assets/arcade-idle-${spec.kind}.webp`;slots.set(host,s);
   }
   s.node.hidden=true;
   if(route==='home'&&homePlaced)continue;
   if(!host.checkVisibility())continue;
   const box=host.getBoundingClientRect(),text=textRects(host);if(!box.width||!box.height||!text.length)continue;
   const area=zone.getBoundingClientRect();let x,y;
   x=spec.before?Math.min(...textRects(host.parentElement).map(r=>r.left))-spec.w-8:Math.max(...text.map(r=>r.right))+8;y=Math.max(area.top,box.top+(Math.min(box.height,40)-spec.h)/2);
   const art={left:x,right:x+spec.w,top:y,bottom:y+spec.h};
   const obstacles=[...textRects(zone),...[...zone.querySelectorAll('button,a,input,select,img,.clubhouse-team-mark')].filter(n=>!host.contains(n)&&!n.closest('[data-idle-actor]')&&n.checkVisibility()).map(n=>n.getBoundingClientRect())];
   if(x<Math.max(16,area.left)||x+spec.w>Math.min(innerWidth-16,area.right)||art.top<area.top-8||art.bottom>area.bottom+8||obstacles.some(r=>r.width&&r.height&&overlap(art,r)))continue;
   s.node.style.left=`${x-area.left}px`;s.node.style.top=`${y-area.top}px`;s.node.hidden=false;if(route==='home')homePlaced=true;
  }
  return [...slots.values()];
 }
 const stop=mountIdleActors(root,{...options,scan});return()=>{stop();for(const s of slots.values())s.stop();slots.clear();};
}
