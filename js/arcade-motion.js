import {animateUi,cancelUiMotion} from './ui-motion.js';
import {arcadeMotionScope} from './arcade-motion-scope.js';
export {arcadeMotionScope} from './arcade-motion-scope.js';
export {createArcadeBroadcast} from './broadcast-arcade-idle.js';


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
