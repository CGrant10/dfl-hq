const strips='#hist-tabs,#year-picker,.ta-jump,.tabs.tabscroll,.home-week-tabs,.home-position-tabs,.sb-tabs,.sb-product-tabs,.td-entry-actions,.page-activity-tabs';
export function mountTabScrollCues(root) {
  let frame=0,stopped=false;
  const settling=new WeakSet(),states=new Map(),originalPosition=root.style.position;
  if(getComputedStyle(root).position==='static')root.style.position='relative';
  const schedule=()=>{if(!stopped&&!frame)frame=requestAnimationFrame(sync);};
  const resize=new ResizeObserver(schedule);resize.observe(root);
  function sync(){
    frame=0;if(stopped||!root.isConnected)return;
    const bars=new Set(root.querySelectorAll(strips));
    for(const [bar,state]of states)if(!bars.has(bar)){resize.unobserve(bar);bar.removeAttribute('data-tab-cue-rail');state.start.remove();state.end.remove();states.delete(bar);}
    for(const bar of bars){
      // A finite page entrance can move a rail without resizing it. Re-measure
      // once it settles; arrows live outside the animated rail itself.
      for(const animation of bar.getAnimations?.()||[]){
        if(settling.has(animation)||animation.effect?.getTiming().iterations===Infinity)continue;
        settling.add(animation);animation.finished.then(schedule,schedule);
      }
      let state=states.get(bar);
      if(!state){
        state={};
        for(const side of ['start','end']){
          const cue=document.createElement('span');cue.className='dfl-scroll-cue';cue.dataset.side=side;cue.setAttribute('aria-hidden','true');cue.textContent=side==='start'?'‹':'›';cue.hidden=true;root.append(cue);state[side]=cue;
        }
        states.set(bar,state);resize.observe(bar);
      }
    }
    // Reserve a real gutter for arrows rather than painting over tab labels.
    // Apply all rail changes before measuring, then reveal the current tab only
    // on first reservation; manual browsing must not snap back to selection.
    const reserved=[];
    for(const bar of bars){
      const needs=bar.getClientRects().length>0&&bar.scrollWidth-bar.clientWidth-(bar.hasAttribute('data-tab-cue-rail')?36:0)>2&&['auto','scroll'].includes(getComputedStyle(bar).overflowX);
      if(needs&&!bar.hasAttribute('data-tab-cue-rail')){bar.setAttribute('data-tab-cue-rail','');reserved.push(bar)}
      else if(!needs)bar.removeAttribute('data-tab-cue-rail');
    }
    for(const bar of reserved){
      const selected=bar.querySelector('[aria-selected="true"],[aria-pressed="true"],.on');if(!selected)continue;
      const b=bar.getBoundingClientRect(),r=selected.getBoundingClientRect();
      if(r.right>b.right)bar.scrollLeft+=r.right-b.right;else if(r.left<b.left)bar.scrollLeft+=r.left-b.left;
    }
    // Measure every strip before revealing or positioning any cue. A cue in
    // one strip must not invalidate the next strip's geometry read.
    const bounds=root.getBoundingClientRect(),scrollLeft=root.scrollLeft,scrollTop=root.scrollTop,clientLeft=root.clientLeft,clientTop=root.clientTop;
    const measured=[...bars].map(bar=>{
      const rect=bar.getBoundingClientRect(),overflow=bar.scrollWidth-bar.clientWidth;
      return {bar,rect,overflow,offset:bar.scrollLeft,width:bar.clientWidth,height:bar.clientHeight,
        visible:bar.getClientRects().length&&overflow>2&&['auto','scroll'].includes(getComputedStyle(bar).overflowX)};
    });
    for(const {bar,rect,overflow,offset,width,height,visible} of measured){
      const state=states.get(bar);
      for(const side of ['start','end']){
        const cue=state[side],show=visible&&(side==='start'?offset>2:offset<overflow-2);
        if(cue.hidden===Boolean(show))cue.hidden=!show;
        if(!show)continue;
        const left=`${rect.left-bounds.left+scrollLeft-clientLeft+(side==='end'?width+4:-18)}px`;
        const top=`${rect.top-bounds.top+scrollTop-clientTop}px`;
        const size=`${height}px`;
        for(const [key,value] of [['left',left],['top',top],['height',size]])if(cue.style[key]!==value)cue.style[key]=value;
      }
    }
  }
  const observer=new MutationObserver(records=>{
    if(records.some(r=>!r.target.closest?.('.dfl-scroll-cue')&&(r.type!=='childList'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType!==1||!n.matches('.dfl-scroll-cue')))))schedule();
  });
  observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','aria-selected','aria-pressed']});
  const focus=event=>{
    const button=event.target.closest?.('button'),bar=button?.closest(strips);if(!bar)return;
    const b=bar.getBoundingClientRect(),r=button.getBoundingClientRect();
    const left=r.left<b.left?r.left-b.left-22:r.right>b.right?r.right-b.right+22:0;
    if(left)bar.scrollBy({left,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.uiMotion==='off'?'auto':'smooth'});
  };
  root.addEventListener('scroll',schedule,true);root.addEventListener('focusin',focus);
  document.fonts?.addEventListener('loadingdone',schedule);window.addEventListener('resize',schedule);
  sync();
  return ({preserveLayout=false}={})=>{
    stopped=true;cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();
    root.removeEventListener('scroll',schedule,true);root.removeEventListener('focusin',focus);
    document.fonts?.removeEventListener('loadingdone',schedule);window.removeEventListener('resize',schedule);
    for(const [bar,state]of states){if(!preserveLayout)bar.removeAttribute('data-tab-cue-rail');state.start.remove();state.end.remove();}states.clear();root.style.position=originalPosition;
  };
}
