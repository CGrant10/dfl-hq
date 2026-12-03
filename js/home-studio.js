import {pageEntry,visitMemoryName,readViewMemory,writeViewMemory} from './view-memory.js';

export const homeStudioTabs=()=>`<nav class="home-studio-tabs" data-ui-tabs role="tablist" aria-label="Dashboard views"><button type="button" id="home-studio-tab-week" role="tab" aria-selected="true" aria-controls="home-studio-panel-week" data-home-studio-tab="week">Your week</button><button type="button" id="home-studio-tab-league" role="tab" aria-selected="false" aria-controls="home-studio-panel-league" tabindex="-1" data-home-studio-tab="league">League</button></nav>`;

// Visit-scoped view choice; live score refreshes never replace either panel.
export function mountHomeStudio(view,{memberId}={}){
 const root=view.querySelector('[data-home-studio]'),controller=new AbortController();
 const key=visitMemoryName(view,'home-studio'),entry=pageEntry(view,'home-studio');
 let tab=entry==='fresh'?'week':readViewMemory(memberId,key)?.tab==='league'?'league':'week';
 const select=next=>{
  tab=next==='league'?'league':'week';
  for(const button of root.querySelectorAll('[data-home-studio-tab]')){const on=button.dataset.homeStudioTab===tab;button.setAttribute('aria-selected',String(on));button.tabIndex=on?0:-1}
  for(const panel of root.querySelectorAll('[data-home-studio-panel]')){panel.hidden=panel.dataset.homeStudioPanel!==tab;}
  writeViewMemory(memberId,key,{tab});
 };
 root.addEventListener('click',event=>{const button=event.target.closest('[data-home-studio-tab]');if(button)select(button.dataset.homeStudioTab)},{signal:controller.signal});
 root.addEventListener('keydown',event=>{const button=event.target.closest('[data-home-studio-tab]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?'week':event.key==='End'?'league':tab==='week'?'league':'week';select(next);root.querySelector('[data-home-studio-tab="'+next+'"]')?.focus({preventScroll:true})},{signal:controller.signal});
 select(tab);
 return {update(model){const label=root.querySelector('[data-home-edition-week]');if(label&&Number.isInteger(Number(model?.week))&&Number(model.week)>0){label.textContent='Week '+model.week;label.hidden=false}},stop(){controller.abort()}};
}
