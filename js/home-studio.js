import {pageEntry,visitMemoryName,readViewMemory,writeViewMemory} from './view-memory.js';
import {homeNewspaperMasthead} from './home-presentation.js';
import {seasonFocusMarkup} from './season-surface.js';
import {fantasySeasonPhase,applyFantasySeasonPhase} from './fantasy-season-phase.js';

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
 return {update(model){
  const context=model?.seasonContext,phase=fantasySeasonPhase(model?.week),label=root.querySelector('[data-home-edition-week]');
  applyFantasySeasonPhase({currentWeek:model?.week,seasonContext:context});root.dataset.fantasyPhase=phase.key;
  if(context){root.dataset.seasonStage=context.key;
   const stamp=root.querySelector('[data-home-season-founded]'),seasonYear=context.key==='results'?context.resultSeason:context.competitionActive?context.season:context.decisionSeason;
   if(stamp&&seasonYear&&stamp.dataset.seasonYear!==String(seasonYear)){const template=document.createElement('template');template.innerHTML=homeNewspaperMasthead({seasonYear,founded:Number(stamp.dataset.homeSeasonFounded)});const next=template.content.querySelector('[data-home-season-founded]');next.dataset.seasonYear=String(seasonYear);stamp.replaceWith(next);}
  }
  const weekly=root.querySelector('[data-home-studio-tab="week"]');if(weekly)weekly.textContent=context?.tabLabel||(phase.playoffs?'Your playoffs':'Your week');
  if(label){label.textContent=context&&!context.competitionActive?`${(context.key==='results'?context.resultSeason:context.decisionSeason)||''} · ${context.label}`.replace(/^ · /,''):phase.playoffs?`${phase.championship?'Championship':'Playoffs'} · W${phase.week}`:phase.key==='complete'?'Season complete':phase.week?'Week '+phase.week:'';label.hidden=!label.textContent}
  if(context){
   const inactive=!context.competitionActive,focus=root.querySelector('[data-home-focus-slot]');
   if(inactive&&focus){const markup=seasonFocusMarkup(context,{compact:true});if(focus._seasonMarkup!==markup){focus.innerHTML=markup;focus._seasonMarkup=markup;}}else if(focus)focus._seasonMarkup=null;
   const book=root.querySelector('.home-tool-card[href="#/sportsbook"],.home-tool-card[data-season-tool]');
   if(book){book.dataset.seasonTool='';book.href=inactive?(context.key==='results'?'#/facts?archive=weekly':'#/keepers'):'#/sportsbook';book.querySelector('small').textContent=inactive?'LEAGUE TOOLS':'DFL SPORTSBOOK';book.querySelector('strong').textContent=inactive?(context.key==='results'?'Season archive':'Keepers'):'The Book';book.querySelector('b').firstChild.textContent=inactive?'Open tool ':'Open the book ';}
   for(const selector of ['[data-home-week-part="plan"]','[data-home-pickem-slot]']){const node=root.querySelector(selector);if(node)node.hidden=inactive;}
   const scores=root.querySelector('[data-home-jump="scores"]');if(scores){scores.hidden=inactive;}
   const jump=root.querySelector('[data-home-jump="week"]');if(jump)jump.textContent=context.tabLabel||'Your week';
  }
 },stop(){controller.abort()}};
}
