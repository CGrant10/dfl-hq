import {mountIdleActors} from './arcade-idle.js';
import {broadcastSprite,createSpriteCanvas} from './arcade-sprite-frames.js';

// Redrawn poses belong only to illustration pixels. Keep copy, portraits,
// entrance animations and swipe tracks independent of the sprite viewport.
export function createArcadeBroadcast(root,{motion=()=>true}={}){
 let target=null,stopOwner=null,actor=null;
 const artSelector='.bx-home-art[src^="assets/arcade-"],.bx-brief-art>img[src^="assets/arcade-"]:not(.arcade-champion-peak)';
 function clear(){stopOwner?.();stopOwner=null;actor=null;target=null;}
 function show(slide){
  if(!slide?.isConnected||!root.hasAttribute('data-bx-visible')||slide.matches('.bx-preview,.bx-leaving,.bx-enter,.bx-dragging'))return;
  const source=slide.querySelector(artSelector),currentSpec=source&&broadcastSprite(source.getAttribute('src'));
  if(target===slide&&actor?.source===source&&actor?.spec===currentSpec)return;
  clear();target=slide;
  stopOwner=mountIdleActors(root,{motion,visibility:.15,scan:()=>{
   const rest=slide.isConnected&&slide.querySelector(artSelector),spec=rest&&broadcastSprite(rest.getAttribute('src'));
   if(!spec)return[];
   if(actor?.source===rest)return[actor];
   const sprite=createSpriteCanvas(spec,{source:rest,className:rest.classList.contains('bx-home-art')?'bx-home-art arcade-broadcast-frames':'arcade-broadcast-frames'});
   const node=rest.closest('.bx-brief-art')||sprite.node,original=node.getAttribute('data-idle-actor');
   rest.after(sprite.node);node.dataset.idleActor='broadcast';
   const next={node,source:rest,spec,readyImage:sprite.image,frames:sprite.frames,period:sprite.period,ready:sprite.ready,
    allowed:()=>root.hasAttribute('data-bx-visible')&&slide.isConnected&&!slide.matches('.bx-preview,.bx-leaving,.bx-enter,.bx-dragging'),paint:sprite.paint,
    stop:()=>{sprite.stop();if(original===null)delete node.dataset.idleActor;else node.setAttribute('data-idle-actor',original);if(actor===next)actor=null;}};
   actor=next;return[next];
  }});
 }
 return {show,clear,stop:clear};
}
