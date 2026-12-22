import {mountDisclosureMotion} from './disclosure-motion.js';
import {createInkImpact} from './football-ink-motion.js';
// Finite presentation effects; never animate score geometry or delay selection.
export function mountClubhousePolish(root,{getHero=card=>card?.querySelector('.clubhouse-game-teams'),getMotion=()=>true,active=()=>root.isConnected}={}) {
 const tabs=root.querySelector('.clubhouse-tabs'),animations=new Set();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let stopped=false,frame=null,waiting=null,waitTimer=null,selection=null;
 const current=()=>!stopped&&root.isConnected&&active();
 const disclosures=mountDisclosureMotion(root,{selector:'.clubhouse-matchup-breakdown,.clubhouse-matchup-conversation,.matchup-timeline,.banter-memory,.clubhouse-position-stats,.gd-compare-bench,.clubhouse-profile-awards,.weekly-roast-receipts details',getMotion,active:current});
 const canPlay=()=>current()&&getMotion()&&!reduced.matches&&document.documentElement.dataset.uiMotion!=='off'&&document.visibilityState==='visible';
 const impact=createInkImpact({motion:canPlay});
 const visible=node=>{
  if(!node||node.closest('[hidden]')||!node.getClientRects().length)return false;
  const box=node.getBoundingClientRect();
  return box.bottom>44&&box.top<innerHeight-48&&box.right>0&&box.left<innerWidth;
 };
 const play=(node,frames,options={})=>{
  if(!node?.animate||!canPlay())return;
  const animation=node.animate(frames,{duration:240,easing:'cubic-bezier(.2,.75,.25,1)',...options});
  animations.add(animation);
  animation.onfinish=()=>{animations.delete(animation);animation.cancel()};
 };
 const stopWaiting=()=>{waiting?.disconnect();waiting=null;clearTimeout(waitTimer);waitTimer=null};
 const stopTransient=()=>{
  stopWaiting();impact.clear();for(const animation of animations){animation.onfinish=null;animation.cancel()}animations.clear();
 };
 const indicator=tabs?document.createElement('span'):null;
 if(indicator){indicator.className='clubhouse-tab-indicator';indicator.setAttribute('aria-hidden','true');tabs.append(indicator);tabs.dataset.clubhousePolished='1'}
 const textMeasure=document.createElement('canvas').getContext('2d');
 const fitTabs=()=>{
  if(!tabs?.clientWidth||!textMeasure)return;
  const widths=[...tabs.querySelectorAll('[data-clubhouse-tab]')].map(item=>{
   const style=getComputedStyle(item);
   textMeasure.font=style.font;
   const text=textMeasure.measureText(item.textContent.trim()).width;
   return Math.max(44,Math.ceil(text+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight))+4);
  });
  // A short tab can give its spare width to a longer label before wrapping.
  const fits=widths.reduce((sum,w)=>sum+w,0)<=tabs.clientWidth;
  const columns=[3,2,1].find(n=>tabs.clientWidth/n>=Math.max(...widths))||1;
  const tracks=fits?widths.map(w=>`minmax(${w}px, 1fr)`).join(' '):`repeat(${columns}, minmax(0px, 1fr))`;
  if(tabs.style.gridTemplateColumns!==tracks)tabs.style.gridTemplateColumns=tracks;
 };
 const syncTabs=(animate=false)=>{
  if(!current()||!indicator)return;
  fitTabs();
  const button=tabs.querySelector('[aria-selected="true"]');if(!button)return;
  const before=indicator.getBoundingClientRect(),bar=tabs.getBoundingClientRect(),after=button.getBoundingClientRect();
  if(!after.width){indicator.hidden=true;return}
  const previous=selection;selection=button.dataset.clubhouseTab;
  // FLIP only the decorative marker. Native tab focus and panels change immediately.
  for(const animation of animations)if(animation.effect?.target===indicator){animation.onfinish=null;animation.cancel();animations.delete(animation)}
  const surface=getComputedStyle(tabs).getPropertyValue('--clubhouse-marker-surface').trim()==='1';
  const targetTop=surface?after.top:after.bottom-2;
  const top=targetTop-bar.top+tabs.scrollTop;
  indicator.hidden=false;indicator.style.width=`${after.width}px`;indicator.style.left=`${after.left-bar.left+tabs.scrollLeft}px`;
  if(surface)indicator.style.height=`${after.height}px`;else indicator.style.removeProperty('height');
  indicator.style.bottom='auto';indicator.style.top=`${top}px`;
  if(animate&&previous&&previous!==selection){
   play(indicator,[{transform:`translate(${before.left-after.left}px,${before.top-targetTop}px) scaleX(${before.width/after.width})`},{transform:'translate(0,0) scaleX(1)'}],{duration:280});
   const panel=root.querySelector('#'+button.getAttribute('aria-controls'));
   const heading=panel?.querySelector('.clubhouse-pulse-heading,.clubhouse-heading');
   if(visible(heading))play(heading,[{opacity:.45},{opacity:1}],{duration:220});
  }
 };
 const scheduleTabs=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=null;syncTabs(false)})};
 const tabObserver=new MutationObserver(()=>syncTabs(true));
 if(tabs)tabObserver.observe(tabs,{subtree:true,attributes:true,attributeFilter:['aria-selected']});
 const resize=new ResizeObserver(scheduleTabs);if(tabs)resize.observe(tabs);
 const enter=(card,{direction=0}={})=>{
  stopTransient();if(!canPlay()||document.documentElement.dataset.matchupTransition)return;
  const faceoff=getHero(card);if(!faceoff)return;
  const reveal=()=>{
   stopWaiting();if(!canPlay()||card.closest('[hidden]')||!visible(faceoff))return;
   // Slide once on a switch. Keep the opposing entrances for the initial reveal.
   if(direction){
    play(faceoff,[{opacity:.82,transform:`translateX(${direction*12}px)`},{opacity:1,transform:'translateX(0)'}],{duration:210});
    return;
   }
   // Match GameDay's opposing entrances without moving the live score surfaces.
   for(const [index,side] of [...faceoff.querySelectorAll('.clubhouse-game-side')].entries()){
    for(const identity of side.querySelectorAll(':scope > .clubhouse-team-mark,:scope > .clubhouse-matchup-name')){
     play(identity,[{opacity:0,transform:`translateX(${index?24:-24}px) scale(.98)`},{opacity:1,transform:'translateX(0) scale(1)'}],{duration:360,delay:index*35,fill:'backwards'});
    }
   }
   const light=faceoff.querySelector('.clubhouse-stage-light');
   play(light,[{opacity:0,transform:'translateX(-130%)'},{opacity:.5,offset:.28},{opacity:0,transform:'translateX(130%)'}],{duration:1100,easing:'ease-out'});
   impact.burst(faceoff,{anchor:faceoff.querySelector('.clubhouse-duel-versus')||faceoff,size:100,strength:.25,kind:'faceoff'});
  };
  if(visible(faceoff))reveal();
  else {
   // Let the native scroll reach the matchup before its brief entrance plays.
   waiting=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))reveal()},{threshold:.15});
   waiting.observe(faceoff);waitTimer=setTimeout(stopWaiting,1100);
  }
 };
 const motionChanged=()=>{disclosures.motionChanged();if(!canPlay())stopTransient();syncTabs(false)};
 const land=(card,{direction=1}={})=>{
  if(!canPlay()||card?.closest('[hidden]'))return;
  impact.clear();const faceoff=getHero(card);if(visible(faceoff))impact.burst(faceoff,{anchor:faceoff.querySelector('.clubhouse-duel-versus')||faceoff,size:96,strength:.25,kind:'faceoff'});
  const tile=root.querySelector('.clubhouse-matchup-strip [aria-pressed="true"]');
  const marks=[...(getHero(card)?.querySelectorAll('.clubhouse-team-mark')||[]),...(tile?.querySelectorAll('.dfl-team-mark')||[])];
  marks.filter(visible).forEach((mark,index)=>{
   const sign=(direction||1)*(index%2?-1:1);
   play(mark,[{transform:'translateX(0) rotate(0deg)'},{transform:`translateX(${sign*1.5}px) rotate(${sign*3.5}deg)`,offset:.24},{transform:`translateX(${-sign}px) rotate(${-sign*2.5}deg)`,offset:.52},{transform:`rotate(${sign}deg)`,offset:.76},{transform:'translateX(0) rotate(0deg)'}],{duration:280,delay:index%2*25,easing:'ease-out'});
  });
 };
 const onVisibility=()=>{if(document.visibilityState!=='visible')stopTransient()};
 reduced.addEventListener('change',motionChanged);document.addEventListener('visibilitychange',onVisibility);
 syncTabs(false);scheduleTabs();document.fonts?.ready.then(()=>{if(current())scheduleTabs()});
 return {
  enter,land,stopTransient,motionChanged,
  stop(){if(stopped)return;stopped=true;disclosures.stop();stopTransient();impact.stop();cancelAnimationFrame(frame);tabObserver.disconnect();resize.disconnect();reduced.removeEventListener('change',motionChanged);document.removeEventListener('visibilitychange',onVisibility);indicator?.remove();if(tabs){delete tabs.dataset.clubhousePolished;tabs.style.removeProperty('grid-template-columns')}},
 };
}
