import {animateUi,cancelUiMotion} from './ui-motion.js';
import {readPageChoice} from './page-disclosure.js';

// Finite, decorative effects. Every owner cancels when hidden, disabled or
// resized; none of these effects polls, listens to scrolling, or changes scores.
export function arcadeMotionScope({motion=()=>true}={}) {
 const bindings=new AbortController(),media=matchMedia('(prefers-reduced-motion: reduce)'),running=new Set();
 let stopped=false;
 const allowed=()=>!stopped&&motion()&&!media.matches&&!document.hidden&&document.documentElement.dataset.uiMotion!=='off'&&readPageChoice('gameday-motion',['on','off'],'on')!=='off';
 const clear=()=>{for(const cleanup of [...running])cleanup()};
 const changed=()=>{if(!allowed())clear()};
 for(const [target,event,handler]of [[document,'visibilitychange',clear],[window,'pagehide',clear],[window,'resize',clear],[window,'dfl:ui-motion-change',changed]])target.addEventListener(event,handler,{signal:bindings.signal});
 media.addEventListener('change',changed);
 return {allowed,clear,own(cleanup){running.add(cleanup);return()=>running.delete(cleanup)},stop(){stopped=true;clear();bindings.abort();media.removeEventListener('change',changed)}};
}

export function createArcadePlays(options={}) {
 const scope=arcadeMotionScope(options),active=new Map();
 function dash(row) {
  if(!scope.allowed()||!row?.isConnected||row.closest('[inert],[hidden]'))return false;
  const box=row.getBoundingClientRect();
  if(box.width<60||!box.height||box.bottom<0||box.top>innerHeight)return false;
  active.get(row)?.();
  // This corridor is reserved in the static layout; the effect never moves a
  // name, portrait, stat line, points figure or tap target.
  const lane=document.createElement('span');lane.className='arcade-td-lane';lane.setAttribute('aria-hidden','true');
  const pair=row.closest('.gd-compare-row');if(pair){lane.style.top=`${pair.getBoundingClientRect().bottom-box.top-32}px`;lane.style.bottom='auto'}
  const runner=document.createElement('span');runner.className='arcade-td-runner';
  const image=new Image();image.src='assets/arcade-touchdown-run.webp';image.alt='';image.draggable=false;image.decoding='async';runner.append(image);lane.append(runner);row.append(lane);
  let removed=false,release=()=>{};
  const finish=()=>{if(removed)return;removed=true;cancelUiMotion(runner);cancelUiMotion(image);lane.remove();if(active.get(row)===finish)active.delete(row);release()};
  active.set(row,finish);release=scope.own(finish);
  if(active.size>4)active.values().next().value();
  image.decode().then(()=>{
   if(removed||!scope.allowed()||!row.isConnected){finish();return}
   const travel=Math.max(0,lane.clientWidth-32);
   animateUi(image,[{transform:'translateX(0)'},{transform:'translateX(-100%)'}],{duration:240,iterations:4,easing:'steps(4,end)'});
   const animation=animateUi(runner,[{opacity:0,transform:'translateX(0)'},{opacity:1,offset:.08,transform:`translateX(${travel*.08}px)`},{opacity:1,offset:.88,transform:`translateX(${travel*.88}px)`},{opacity:0,transform:`translateX(${travel}px)`}],{duration:960,easing:'linear'});
   if(animation)animation.finished.then(finish,finish);else finish();
  }).catch(finish);
  return true;
 }
 return {dash,clear:scope.clear,stop:scope.stop};
}

export function createArcadeBroadcast(root) {
 const scope=arcadeMotionScope(),seen=new Set();let current=null;
 function show(slide,key) {
  if(!scope.allowed()||!root.hasAttribute('data-bx-visible')||!slide?.isConnected||slide.matches('.bx-preview,.bx-leaving,.bx-enter,.bx-dragging')||!slide.querySelector('.bx-brief-art>img[src="assets/arcade-champion.webp"]')||seen.has(key))return;
  clear();seen.add(key);
  const art=slide.querySelector('.bx-brief-art'),rest=art.querySelector('img'),peak=new Image();
  peak.className='arcade-champion-peak';peak.src='assets/arcade-champion-salute.webp';peak.alt='';peak.decoding='async';peak.setAttribute('aria-hidden','true');art.append(peak);
  let release=()=>{},removed=false,timer=0;
  const finish=()=>{if(removed)return;removed=true;clearTimeout(timer);cancelUiMotion(rest);cancelUiMotion(peak);peak.remove();release();if(current===finish)current=null};
  current=finish;release=scope.own(finish);
  peak.decode().then(()=>{if(removed)return;timer=setTimeout(()=>{
   if(removed||!scope.allowed()||!root.hasAttribute('data-bx-visible')||!slide.isConnected||slide.matches('.bx-leaving,.bx-preview,.bx-dragging')){finish();return}
   animateUi(rest,[{opacity:1,easing:'steps(1,end)'},{opacity:0,offset:.4,easing:'steps(1,end)'},{opacity:0,offset:.8,easing:'steps(1,end)'},{opacity:1}],{duration:1100,easing:'linear'});
   const animation=animateUi(peak,[{opacity:0,easing:'steps(1,end)'},{opacity:1,offset:.4,easing:'steps(1,end)'},{opacity:1,offset:.8,easing:'steps(1,end)'},{opacity:0}],{duration:1100,easing:'linear'});
   if(animation)animation.finished.then(finish,finish);else finish();
  },450)}).catch(finish);
 }
 function clear(){current?.()}
 return {show,clear,stop(){scope.stop();clear()}};
}
