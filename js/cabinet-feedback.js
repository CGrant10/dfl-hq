import {animateUi,cancelUiMotion} from './ui-motion.js';
import {icon} from './icons.js';
import {arcadeMotionScope} from './arcade-motion.js';
let owner=null;

// Call only after the corresponding write succeeds. This layer never awards
// SIN, saves a pick, or changes a target; it confirms the result already saved.
export function confirmCabinetAction(anchor,{kind='saved',amount=null}={}) {
 if(!anchor?.isConnected||anchor.closest('[data-motion="off"],[inert],[hidden]'))return false;
 const coin=kind==='sin';if(coin&&(!Number.isFinite(Number(amount))||Number(amount)<=0))return false;
 owner?.();
 const scope=arcadeMotionScope();if(!scope.allowed()){scope.stop();return false}
 const rect=anchor.getBoundingClientRect();if(!rect.width||!rect.height||rect.bottom<56||rect.top>innerHeight-48){scope.stop();return false}
 const node=document.createElement('span');node.className=`cabinet-confirm is-${coin?'coin':'saved'}`;node.setAttribute('aria-hidden','true');node.setAttribute('popover','manual');
 if(coin){const image=new Image();image.src='assets/arcade-sin-coin.webp';image.alt='';image.draggable=false;image.className='cabinet-confirm-coin';node.append(image)}
 else node.innerHTML=icon('check',{size:18});
 node.style.left=`${Math.max(8,Math.min(innerWidth-40,rect.right-32))}px`;node.style.top=`${Math.max(58,rect.top-12)}px`;
 document.body.append(node);node.showPopover?.();let stopped=false;
 const finish=()=>{if(stopped)return;stopped=true;cancelUiMotion(node);for(const image of node.querySelectorAll('img'))cancelUiMotion(image);node.remove();scope.stop();window.removeEventListener('hashchange',finish);if(owner===finish)owner=null};
 owner=finish;scope.own(()=>{if(!stopped)finish()});window.addEventListener('hashchange',finish,{once:true});
 const run=()=>{
  if(stopped||!scope.allowed()){finish();return}
  const animation=animateUi(node,[{opacity:0,transform:'translateY(5px) scale(.8)'},{opacity:1,transform:'translateY(-8px) scale(1)',offset:.3},{opacity:1,transform:'translateY(-12px) scale(1)',offset:.7},{opacity:0,transform:'translateY(-16px) scale(.9)'}],{duration:coin?780:520,easing:'cubic-bezier(.2,.75,.25,1)'});
  if(coin)animateUi(node.querySelector('img'),[{transform:'translateX(0)',easing:'steps(1,end)'},{transform:'translateX(-50%)',offset:.5,easing:'steps(1,end)'},{transform:'translateX(0)'}],{duration:260,iterations:3,easing:'linear'});
  if(animation)animation.finished.then(finish,finish);else finish();
 };
 const image=node.querySelector('img');if(image)image.decode().then(run,finish);else run();return true;
}
export function clearCabinetFeedback(){owner?.()}
