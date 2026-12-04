import {animateUi} from './ui-motion.js';
import {readPageChoice} from './page-disclosure.js';

export function animateBankroll(node,from,to){
  let frame=0;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const allowed=()=>!media.matches&&readPageChoice('gameday-motion',['on','off'],'on')==='on'&&document.visibilityState==='visible';
  const finish=()=>{cancelAnimationFrame(frame);frame=0;node.textContent=Number(to).toLocaleString();media.removeEventListener('change',finish);document.removeEventListener('visibilitychange',finish);window.removeEventListener('dfl:ui-motion-change',finish);};
  if(!allowed()||from===to){node.textContent=Number(to).toLocaleString();return()=>{};}
  const start=performance.now(),duration=620;
  const tick=now=>{
    if(!node.isConnected||!allowed()){finish();return;}
    const progress=Math.min(1,(now-start)/duration),eased=1-(1-progress)**3;
    node.textContent=Math.round(from+(to-from)*eased).toLocaleString();
    if(progress<1)frame=requestAnimationFrame(tick);else finish();
  };
  media.addEventListener('change',finish);document.addEventListener('visibilitychange',finish);window.addEventListener('dfl:ui-motion-change',finish);
  frame=requestAnimationFrame(tick);return finish;
}

export function revealTicketResult(node,status){
  const stamp=node.querySelector('.sb-ticket-result-stamp');
  if(!stamp)return;
  return animateUi(stamp,[{opacity:0,transform:'scale(1.16) rotate(-7deg)'},{opacity:1,transform:'scale(.98) rotate(-2deg)',offset:.65},{opacity:1,transform:'scale(1) rotate(-2deg)'}],{duration:380});
}

// Paint the exact new quote immediately; animate its ink without moving the row.
export function updateBookQuote(node,text){
 if(!node)return;
 const value=String(text??'—');if(node.textContent===value)return;
 node.textContent=value;
 const r=node.getBoundingClientRect();
 if(r.width&&r.bottom>44&&r.top<innerHeight-60)animateUi(node,[{opacity:.55,transform:'translateY(2px)'},{opacity:1,transform:'none'}],{duration:180});
}
