import {animateUi,cancelUiMotion} from './ui-motion.js';

// One raster burst per surface. Only transform/opacity move, and every exit
// path releases the image and listeners; no timers, particles or render loop.
export function createInkImpact({motion=()=>true}={}){
 const running=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');let stopped=false;
 const allowed=()=>!stopped&&motion()&&!reduced.matches&&document.documentElement.dataset.uiMotion!=='off'&&!document.hidden;
 const cancel=host=>{const entry=running.get(host);if(!entry)return;running.delete(host);cancelUiMotion(entry.image);entry.image.remove();if(entry.added)host.classList.remove('football-ink-surface');if(entry.position!==null)host.style.position=entry.position};
 const clear=()=>{for(const host of [...running.keys()])cancel(host)};
 const preference=()=>{if(!allowed())clear()};
 const burst=(host,{anchor=host,size=110,strength=.5,kind='impact'}={})=>{
  if(!host?.isConnected||!anchor?.isConnected||!allowed()||host.closest('[hidden],[data-motion="off"]'))return;
  const box=host.getBoundingClientRect(),a=anchor.getBoundingClientRect();
  if(!box.width||!a.width||box.bottom<44||box.top>innerHeight-48)return;
  cancel(host);while(running.size>=4)cancel(running.keys().next().value);
  const added=!host.classList.contains('football-ink-surface'),position=getComputedStyle(host).position==='static'?host.style.position:null;
  host.classList.add('football-ink-surface');if(position!==null)host.style.position='relative';
  const image=document.createElement('img');image.className='football-ink-impact';image.alt='';image.setAttribute('aria-hidden','true');image.draggable=false;image.dataset.inkKind=kind;image.decoding='async';image.src='assets/football-ink-impact.webp';
  Object.assign(image.style,{width:size+'px',height:size+'px',left:(a.left-box.left+a.width/2-size/2)+'px',top:(a.top-box.top+a.height/2-size/2)+'px'});
  host.append(image);const entry={image,added,position};running.set(host,entry);
  const finish=()=>{if(running.get(host)===entry)cancel(host)};
  image.style.opacity='0';
  const play=()=>{
   if(running.get(host)!==entry||!host.isConnected||!allowed()){finish();return;}
   const animation=animateUi(image,[{opacity:0,transform:'scale(.66) rotate(-6deg)'},{opacity:strength,transform:'scale(1) rotate(0deg)',offset:.24},{opacity:0,transform:'scale(1.1) rotate(2deg)'}],{duration:520,easing:'cubic-bezier(.16,1,.3,1)'});
   if(animation)animation.finished.then(finish,finish);else finish();
  };
  if(image.decode)image.decode().then(play,finish);else if(image.complete)play();else{image.onload=play;image.onerror=finish;}
 };
 document.addEventListener('visibilitychange',preference);window.addEventListener('dfl:ui-motion-change',preference);window.addEventListener('pagehide',clear);window.addEventListener('resize',clear);reduced.addEventListener('change',preference);
 return {burst,clear,stop(){if(stopped)return;stopped=true;clear();document.removeEventListener('visibilitychange',preference);window.removeEventListener('dfl:ui-motion-change',preference);window.removeEventListener('pagehide',clear);window.removeEventListener('resize',clear);reduced.removeEventListener('change',preference)}};
}
