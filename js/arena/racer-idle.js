import {mountIdleActors} from '../arcade-idle.js';
import {drawCharacterRunner} from './racer-character-art.js';

// Uses the same saved uniform and identity as the field renderer. Cosmetic
// poses have no clock, random seed or dependency on the race engine.
export function mountPersonalRacerIdle(root,{canvas,getRacer,motion=()=>true,allowed=()=>true}={}){
 let actor=null;
 const stop=mountIdleActors(root,{motion,scan:()=>{
  const node=canvas(),racer=getRacer();if(!node||!racer)return[];
  if(actor?.node===node)return[actor];
  actor={node,frames:4,period:520,ready:()=>!!getRacer(),allowed,paint:idle=>{
   const r=getRacer();if(!r)return;const ctx=node.getContext('2d');ctx.clearRect(0,0,node.width,node.height);
   drawCharacterRunner(ctx,r.kit,{x:0,y:0,width:node.width,height:node.height,identity:r.id,moving:false,idle});
  }};
  return[actor];
 }});
 return {stop,repaint(){actor?.paint(0);}};
}
