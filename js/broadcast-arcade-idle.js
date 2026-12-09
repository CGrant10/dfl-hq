import {mountIdleActors} from './arcade-idle.js';

// Stepped idle poses belong to illustration pixels, never to the story copy,
// numbers, real player portraits or the swipe/entrance transform tracks.
export function createArcadeBroadcast(root,{motion=()=>true}={}){
 let target=null,stopOwner=null,actor=null;
 const artSelector='.bx-home-art[src^="assets/arcade-"],.bx-brief-art>img[src^="assets/arcade-"]:not(.arcade-champion-peak)';
 function clear(){stopOwner?.();stopOwner=null;actor=null;target=null;}
 function show(slide){
  if(!slide?.isConnected||!root.hasAttribute('data-bx-visible')||slide.matches('.bx-preview,.bx-leaving,.bx-enter,.bx-dragging'))return;
  if(target===slide)return;
  clear();target=slide;
  stopOwner=mountIdleActors(root,{motion,visibility:.15,scan:()=>{
   const rest=slide.isConnected&&slide.querySelector(artSelector);
   if(!rest)return[];
   if(actor?.image===rest)return[actor];
   const node=rest.closest('.bx-brief-art')||rest,champion=rest.getAttribute('src')==='assets/arcade-champion.webp';
   const original={translate:rest.style.translate,rotate:rest.style.rotate,scale:rest.style.scale,opacity:rest.style.opacity,kind:node.getAttribute('data-idle-actor')};
   node.dataset.idleActor='broadcast';
   let peak=null;
   if(champion){peak=new Image();peak.className='arcade-champion-peak';peak.alt='';peak.decoding='async';peak.setAttribute('aria-hidden','true');peak.src='assets/arcade-champion-salute.webp';node.append(peak);}
   const coin=/arcade-ring/.test(rest.getAttribute('src')),chip=/arcade-chip/.test(rest.getAttribute('src'));
   const next={node,image:rest,readyImage:peak,frames:2,period:champion?520:450,ready:()=>rest.complete&&rest.naturalWidth>0&&(!peak||peak.complete&&peak.naturalWidth>0),allowed:()=>root.hasAttribute('data-bx-visible')&&slide.isConnected&&!slide.matches('.bx-preview,.bx-leaving,.bx-enter,.bx-dragging'),paint:frame=>{
    if(peak){rest.style.opacity=frame?'0':original.opacity;peak.style.opacity=frame?'1':'0';}
    else{rest.style.translate=frame?`0 ${chip?'-2px':'-3px'}`:original.translate;rest.style.rotate=frame?(coin?'-2deg':chip?'1deg':'-.7deg'):original.rotate;rest.style.scale=frame?(coin?'.94':'.97'):original.scale;}
   },stop:()=>{
    rest.style.translate=original.translate;rest.style.rotate=original.rotate;rest.style.scale=original.scale;rest.style.opacity=original.opacity;peak?.remove();
    if(original.kind===null)delete node.dataset.idleActor;else node.setAttribute('data-idle-actor',original.kind);
    if(actor===next)actor=null;
   }};
   actor=next;
   return[next];
  }});
 }
 return {show,clear,stop:clear};
}
