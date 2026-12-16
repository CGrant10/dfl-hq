// Frame coordinates select different drawings. The viewport never moves,
// stretches or rotates, and no animation state is written into league data.
const atlas=name=>`assets/arcade-motion-${name}-1649.webp`;
const broadcast=(sheet,row,sequence=[0,1,2,3],period=180)=>({src:atlas(sheet),columns:4,rows:3,row,sequence,period});
const stories={
 'arcade-quarterback.webp':broadcast('players',0,[0,1,2,3,0,0],160),
 'arcade-runner.webp':broadcast('players',1,[0,1,2,3],150),
 'arcade-defender.webp':broadcast('players',2,[0,1,2,3,2],180),
 'arcade-champion.webp':broadcast('awards',0,[0,1,2,2,1,3],220),
 'arcade-chip.webp':broadcast('awards',1,[0,1,2,3],150),
 'arcade-rivalry.webp':broadcast('awards',2,[0,1,2,3,0],200),
 'arcade-record.webp':broadcast('stories',0,[0,1,2,3],200),
 'arcade-press.webp':broadcast('stories',1,[0,1,2,3],160),
 'arcade-ring.webp':broadcast('stories',2,[0,1,2,3],200),
};
export function broadcastSprite(source){return stories[String(source||'').split('/').at(-1)]||null;}
export function sidelineSprite(kind){
 const row={quarterback:0,runner:1,pennant:2,coin:3}[kind];
 return row===undefined?null:{src:atlas('sideline'),columns:6,rows:4,row,sequence:[0,1,2,3,4,5],period:kind==='runner'?120:kind==='coin'?140:160};
}
export function spriteFrameRect(spec,index,width,height){
 const frame=spec.sequence[((Math.trunc(Number(index))||0)%spec.sequence.length+spec.sequence.length)%spec.sequence.length],w=width/spec.columns,h=height/spec.rows;
 return {frame,x:frame*w,y:spec.row*h,width:w,height:h};
}
const images=new Map();
function sharedImage(src){let image=images.get(src);if(!image){image=new Image();image.decoding='async';image.src=src;images.set(src,image);}return image;}
export function createSpriteCanvas(spec,{source=null,className=''}={}){
 const image=sharedImage(spec.src),node=document.createElement('canvas');node.className=`arcade-sprite-canvas ${className}`.trim();node.setAttribute('aria-hidden','true');node.hidden=true;
 const original=source?.style.visibility,ctx=node.getContext('2d');let stopped=false;
 const ready=()=>!stopped&&!!ctx&&image.complete&&image.naturalWidth>0;
 const paint=index=>{
  if(!ready())return;
  const r=spriteFrameRect(spec,index,image.naturalWidth,image.naturalHeight);
  if(node.width!==r.width||node.height!==r.height){node.width=r.width;node.height=r.height;}
  ctx.clearRect(0,0,node.width,node.height);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,r.x,r.y,r.width,r.height,0,0,node.width,node.height);
  node.dataset.spriteFrame=String(r.frame);node.hidden=false;
  if(source)source.style.visibility='hidden';
 };
 const loaded=()=>paint(0);
 if(ready())paint(0);else image.addEventListener('load',loaded,{once:true});
 return {node,image,frames:spec.sequence.length,period:spec.period,ready,paint,stop(){if(stopped)return;stopped=true;image.removeEventListener('load',loaded);node.remove();if(source)source.style.visibility=original;}};
}
