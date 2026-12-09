import {animateUi,cancelUiMotion} from './ui-motion.js';
import {arcadeMotionScope} from './arcade-motion.js';
import {mountArcadePage} from './arcade-idle.js';

const roles={home:0,clubhouse:1,trade:2,sportsbook:3,analyzer:2,history:3,stakes:1,rules:3,profile:0,notifications:3,facts:2,finances:2,calendar:3,polls:2,wall:0,keepers:2,proposals:2};
const excluded='.bx-stage,.home-broadcast,.nfl-game-center,.home-reel-player,[data-nfl-game-center],dialog,.state.is-error';
const panels='.home-daily-focus,.tb-offer,.td-alert-receipt,.sb-ticket,.sb-pickem-game,.clubhouse-duel,.ta-team-summary,.race-hero';
const emptyPlaces='.trade-watch-empty,.sb-trending-empty';
const headings='h1,.home-reel-feature>header h2,.power-edition>header h2,#home-injury-title,.gd-lineup-heading h3,.tb-offers-head h2,.tb-settings-heading h2,.sb-line-columns>span:first-child,.sb-board-head h2,.section-title';
const mounts=new WeakMap();

// One small two-frame sideline action at a time. Nothing is driven by scroll:
// intersection only gates work, while an idle timer starts a finite sequence.
export function mountCabinetPage(root,{delay=3200,interval=10000}={}) {
 mounts.get(root)?.();
 if(!root||!(root.dataset.route in roles))return()=>{};
 const stopIdle=mountArcadePage(root,{delay});
 const modern=['home','clubhouse','sportsbook','trade'].includes(root.dataset.route);
 const scope=arcadeMotionScope(),bindings=new AbortController(),slots=new Map();
 let stopped=false,timer=0,layoutFrame=0,running=null,next=0,generation=0,lastActivity=performance.now();
 root.dataset.cabinetSystem='1';
 const visible=node=>{if(!node?.isConnected||node.closest('[inert],[hidden]')||node.closest(excluded))return false;const r=node.getBoundingClientRect(),nav=document.querySelector('#tabbar')?.getBoundingClientRect();return r.width>=24&&r.height>=14&&r.top>50&&r.bottom<Math.min(innerHeight,nav?.height&&nav.height<120&&nav.top>innerHeight/2?nav.top:innerHeight)&&getComputedStyle(node).visibility!=='hidden'&&getComputedStyle(node).clipPath!=='inset(50%)'};
 const clearRunning=()=>{generation++;if(running){cancelUiMotion(running.image);delete running.node.dataset.arcadePlaying;running=null}};
 const clearTimer=()=>{clearTimeout(timer);timer=0};
 const releaseRunning=scope.own(clearRunning);
 const eligible=()=>!stopped&&root.isConnected&&scope.allowed()&&!document.querySelector('dialog[open],#more:not(.hidden)')&&!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
 function schedule(ms=interval){clearTimer();if(eligible()&&[...slots.values()].some(s=>s.inView))timer=setTimeout(play,ms)}
 function play(){
  timer=0;if(!eligible())return;
  const remaining=delay-(performance.now()-lastActivity);if(remaining>0){schedule(remaining);return}

  const candidates=[...slots.values()].filter(s=>s.inView&&visible(s.node)&&s.image.complete&&s.image.naturalWidth);
  if(!candidates.length){schedule();return}
  clearRunning();const slot=candidates[next++%candidates.length],row=slot.role,size=slot.size;
  slot.node.dataset.arcadePlaying='';running=slot;const token=generation;
  const a=`translate3d(0,${-row*size}px,0)`,b=`translate3d(${-size}px,${-row*size}px,0)`;
  const animation=animateUi(slot.image,[{transform:a,easing:'steps(1,end)'},{transform:b,offset:.5,easing:'steps(1,end)'},{transform:a}],{duration:520,iterations:3,easing:'linear'});
  const done=()=>{if(running!==slot||generation!==token)return;clearRunning();schedule()};if(animation)animation.finished.then(done,done);else done();
 }
 const navBox=document.querySelector('#tabbar')?.getBoundingClientRect(),bottomReserve=navBox?.height&&navBox.height<120&&navBox.top>innerHeight/2?Math.ceil(innerHeight-navBox.top):0;
 const intersection=new IntersectionObserver(entries=>{for(const e of entries){const slot=[...slots.values()].find(s=>s.node===e.target);if(slot)slot.inView=e.isIntersecting&&e.intersectionRatio>=.7}if(running&&!visible(running.node))clearRunning();if([...slots.values()].some(s=>s.inView))schedule(Math.max(300,delay-(performance.now()-lastActivity)));else clearTimer()},{threshold:[0,.7,1],rootMargin:`-56px 0px -${bottomReserve}px 0px`});
 function measureText(host){
  const walk=document.createTreeWalker(host,NodeFilter.SHOW_TEXT),rects=[];
  while(walk.nextNode()){const n=walk.currentNode;if(!n.textContent.trim()||n.parentElement.closest('.cabinet-idle,[aria-hidden=true]'))continue;const range=document.createRange();range.selectNodeContents(n);const r=range.getBoundingClientRect();if(r.width&&r.height)rects.push(r);range.detach()}
  if(!rects.length)return {right:host.getBoundingClientRect().left,height:0};
  return {right:Math.max(...rects.map(r=>r.right)),height:Math.max(...rects.map(r=>r.bottom))-Math.min(...rects.map(r=>r.top))};
 }
 function position(slot){
  const host=slot.host,node=slot.node;node.hidden=true;
  if(slot.bench){node.hidden=!host.isConnected;return}
  if(!host.isConnected||host.checkVisibility&&!host.checkVisibility()){slot.inView=false;return}
  const box=host.getBoundingClientRect(),text=measureText(host),size=slot.size;
  if(box.height<14||box.width<20||text.height>48){slot.inView=false;return}
  const zone=host.closest('header')||host.closest('.page-head,.page-identity,.utility-head,.notification-head,.tb-head-row')||host.parentElement;
  const x=text.right+5,y=box.top+Math.max(-5,(Math.min(box.height,40)-size)/2),limit=Math.min(innerWidth-16,zone.getBoundingClientRect().right);
  const controls='button,a,input,select,summary,[role=button],[role=tab]';
  const labels=[...zone.children].filter(n=>!n.matches(controls)&&!n.querySelector(controls));
  const obstacles=new Set([...zone.querySelectorAll(controls),...labels]);
  const overlaps=[...obstacles].some(n=>{if(host.contains(n)||n.contains(host)||n.closest(excluded)||n.checkVisibility&&!n.checkVisibility())return false;const r=n.getBoundingClientRect();return r.width&&r.left<x+size+4&&r.right>x-4&&r.top<y+size&&r.bottom>y});
  if(x+size>limit||overlaps){slot.inView=false;return}
  node.style.left=`${x-box.left}px`;node.style.top=`${y-box.top}px`;node.hidden=false;
 }
 function scan(){
  layoutFrame=0;if(stopped||!root.isConnected)return;
  for(const host of root.querySelectorAll(panels))if(!host.closest(excluded)&&!host.closest('[data-cabinet-panel]'))host.dataset.cabinetPanel='';
  for(const [host,slot]of slots)if(!host.isConnected){intersection.unobserve(slot.node);cancelUiMotion(slot.image);slot.node.remove();slots.delete(host)}
  for(const [host,slot]of slots){
   const role=slot.bench?0:host.id==='home-injury-title'||host.closest('.home-week-receipt')?3:root.dataset.route==='home'&&host.closest('.power-edition')?2:root.dataset.route==='clubhouse'&&root.querySelector('.clubhouse-duel[data-matchup-state="final"]')?3:roles[root.dataset.route];
   if(role!==slot.role){if(running===slot)clearRunning();slot.role=role;slot.image.style.transform=`translate3d(0,${-role*slot.size}px,0)`}
   position(slot);if(slot.node.hidden){intersection.unobserve(slot.node);slot.node.remove();host.style.position=slot.originalPosition;slots.delete(host)}
  }
  // Only genuine empty collections receive the bench, never API errors or
  // unavailable data. The reserved row exists before scroll restoration.
  for(const host of modern?[]:root.querySelectorAll(emptyPlaces)){
   if(slots.has(host)||host.closest(excluded)||[...slots.values()].some(s=>s.bench))continue;
   const size=64,originalPosition=host.style.position;
   const node=document.createElement('span');node.className='cabinet-idle cabinet-bench';node.setAttribute('aria-hidden','true');node.style.setProperty('--idle-size',`${size}px`);
   const image=new Image();image.src='assets/arcade-bench-idle.webp';image.alt='';image.decoding='async';image.loading='lazy';image.draggable=false;node.append(image);host.classList.add('cabinet-empty');host.append(node);
   slots.set(host,{host,node,image,size,role:0,originalPosition,inView:false,bench:true});intersection.observe(node);
   image.onload=()=>{if(!stopped&&!running)schedule(Math.max(250,delay-(performance.now()-lastActivity)))};
   image.onerror=()=>{node.hidden=true;host.classList.remove('cabinet-empty')};
  }
  // Trades never mounts an atlas figure, including during its loading state.
  // Dedicated idle art owns Home, Clubhouse and Book; panel feedback remains.
  const candidates=modern?[]:[...root.querySelectorAll(headings)].filter(n=>!n.closest(excluded)&&!n.matches('.sr-only')&&n.textContent.trim()&&!n.closest('.gameday-player,.tb-offer,.power-row-main'));
  for(const host of candidates){
   if([...slots.values()].filter(s=>!s.bench).length>=(root.dataset.route==='home'?3:1))break;if(slots.has(host))continue;const hostBox=host.getBoundingClientRect();if(hostBox.height<14||hostBox.width<20)continue;
   const size=innerWidth<=360||root.dataset.route==='trade'?32:40,role=host.id==='home-injury-title'||host.closest('.home-week-receipt')?3:root.dataset.route==='home'&&host.closest('.power-edition')?2:root.dataset.route==='clubhouse'&&root.querySelector('.clubhouse-duel[data-matchup-state="final"]')?3:roles[root.dataset.route];
   const originalPosition=host.style.position;if(getComputedStyle(host).position==='static')host.style.position='relative';
   const node=document.createElement('span');node.className='cabinet-idle';node.setAttribute('aria-hidden','true');node.style.setProperty('--idle-size',`${size}px`);
   const image=new Image();image.src='assets/arcade-sideline-idle.webp';image.alt='';image.decoding='async';image.loading='lazy';image.draggable=false;image.style.transform=`translate3d(0,${-role*size}px,0)`;node.append(image);host.append(node);
   const slot={host,node,image,size,role,originalPosition,inView:false};position(slot);if(node.hidden){node.remove();host.style.position=originalPosition;continue}slots.set(host,slot);intersection.observe(node);
   image.onload=()=>{if(!stopped&&!running)schedule(Math.max(250,delay-(performance.now()-lastActivity)))};
   image.onerror=()=>{node.hidden=true;slot.inView=false};
  }

 }
 const queueScan=()=>{if(!stopped&&!layoutFrame)layoutFrame=requestAnimationFrame(scan)};
 const changes=new MutationObserver(records=>{if(records.every(r=>r.target.closest?.('.cabinet-idle')||r.type==='childList'&&[...r.addedNodes,...r.removedNodes].every(n=>n.nodeType!==1||n.matches?.('.cabinet-idle'))))return;queueScan()});
 changes.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden','data-matchup-state']});
 const sizeObserver=new ResizeObserver(queueScan);sizeObserver.observe(root);
 const activity=()=>{lastActivity=performance.now();clearRunning();schedule(delay)};
 for(const event of ['pointerdown','wheel','keydown'])root.addEventListener(event,activity,{capture:true,passive:true,signal:bindings.signal});
 const preference=()=>{clearTimer();clearRunning();if(eligible())schedule(delay)};
 document.addEventListener('visibilitychange',preference,{signal:bindings.signal});
 document.addEventListener('toggle',preference,{capture:true,signal:bindings.signal});
 document.addEventListener('close',preference,{capture:true,signal:bindings.signal});
 const dialogs=new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.matches?.('dialog,[role=dialog]')||n.querySelector?.('dialog'))))preference()});dialogs.observe(document.body,{childList:true});window.addEventListener('dfl:ui-motion-change',preference,{signal:bindings.signal});
 const more=document.getElementById('more-btn');const moreObserver=new MutationObserver(preference);if(more)moreObserver.observe(more,{attributes:true,attributeFilter:['aria-expanded']});
 const media=matchMedia('(prefers-reduced-motion:reduce)');media.addEventListener('change',preference);
 window.addEventListener('resize',()=>{clearRunning();queueScan();schedule(delay)},{signal:bindings.signal});
 const stop=()=>{if(stopped)return;stopped=true;stopIdle();clearTimer();clearRunning();releaseRunning();scope.stop();bindings.abort();media.removeEventListener('change',preference);intersection.disconnect();dialogs.disconnect();moreObserver.disconnect();sizeObserver.disconnect();changes.disconnect();cancelAnimationFrame(layoutFrame);for(const s of slots.values()){s.image.onload=null;s.image.onerror=null;cancelUiMotion(s.image);s.node.remove();if(s.bench)s.host.classList.remove('cabinet-empty');s.host.style.position=s.originalPosition}slots.clear();if(mounts.get(root)===stop)mounts.delete(root)};
 mounts.set(root,stop);scan();document.fonts?.ready.then(queueScan);return stop;
}
