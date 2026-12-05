import {animateUi,cancelUiMotion} from './ui-motion.js';
import {arcadeMotionScope} from './arcade-motion.js';
const mounts=new WeakMap();
export function mountArcadeNav(bar) {
 if(!bar)return()=>{};mounts.get(bar)?.();
 const scope=arcadeMotionScope(),bindings=new AbortController();let ball=null,finishCurrent=null;
 function click(event) {
  if(!scope.allowed()||!event.detail||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const target=event.target.closest('a,.tabmore');if(!target||!bar.contains(target))return;
  const more=bar.querySelector('.tabmore'),prior=more?.getAttribute('aria-expanded')==='true'?more:bar.querySelector('a.on');
  if(!prior||prior===target)return;
  const bounds=bar.getBoundingClientRect();if(!bounds.height||bounds.height>120||bounds.top<innerHeight/2)return;
  const from=ball?.getBoundingClientRect()||prior.querySelector('svg')?.getBoundingClientRect()||prior.getBoundingClientRect(),to=target.querySelector('svg')?.getBoundingClientRect()||target.getBoundingClientRect();
  const x0=from.left+from.width/2-16,x1=to.left+to.width/2-16,y0=ball?from.top:bounds.top+8,y1=bounds.top+8,sign=x1<x0?-1:1;
  finishCurrent?.();
  const node=new Image();node.src='assets/arcade-nav-football.webp';node.className='arcade-nav-football';node.alt='';node.setAttribute('aria-hidden','true');node.draggable=false;node.style.zIndex=String((parseInt(getComputedStyle(bar).zIndex)||70)+1);document.body.append(node);ball=node;
  let release=()=>{},removed=false;
  const finish=()=>{if(removed)return;removed=true;cancelUiMotion(node);node.remove();release();if(ball===node){ball=null;finishCurrent=null}};
  finishCurrent=finish;release=scope.own(finish);
  const transform=(x,y,angle)=>`translate3d(${x}px,${y}px,0) rotate(${angle}deg) scaleX(${sign})`;
  const animation=animateUi(node,[{opacity:0,transform:transform(x0,y0,-12*sign)},{opacity:1,offset:.18,transform:transform(x0+(x1-x0)*.18,bounds.top+2,-4*sign)},{opacity:1,offset:.55,transform:transform((x0+x1)/2,bounds.top+1,8*sign)},{opacity:0,transform:transform(x1,y1,16*sign)}],{duration:450,easing:'cubic-bezier(.2,.75,.25,1)'});
  if(animation)animation.finished.then(finish,finish);else finish();
 }
 bar.addEventListener('click',click,{capture:true,signal:bindings.signal});
 const stop=()=>{bindings.abort();scope.stop();if(mounts.get(bar)===stop)mounts.delete(bar)};mounts.set(bar,stop);return stop;
}
