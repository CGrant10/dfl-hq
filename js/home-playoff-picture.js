import {esc} from './ui.js';
import {homePostseasonPicture} from './postseason-ui.js';
import {postseasonWeek,loadPostseasonSnapshot} from './postseason-snapshot.js';
import {loadLeagueState} from './league-state.js';
import {mountLiveScoreRefresh} from './live-score-refresh.js';
import {updateStableContent} from './stable-content.js';

export function mountHomePlayoffPicture(root,{league,members=[],owner,active=()=>true,onChange=(_ready,_race)=>{}}={}){
 let stopped=false,race=null,state=null;
 const alive=()=>!stopped&&active()&&root?.isConnected;
 const home=root?.closest('#home-wrap');
 const publish=ready=>{if(home)home.dataset.playoffLead=ready?'ready':'pending';onChange(ready,race)};
 const draw=html=>updateStableContent(root,()=>{const open=root.querySelector('details')?.open,focused=root.contains(document.activeElement)?document.activeElement:null,key=focused?.getAttribute('href'),summary=focused?.matches('summary');root.innerHTML=html;const detail=root.querySelector('details');if(detail&&open)detail.open=true;root.hidden=false;if(key)[...root.querySelectorAll('a')].find(a=>a.getAttribute('href')===key)?.focus({preventScroll:true});else if(summary)detail?.querySelector('summary')?.focus({preventScroll:true})});
 const fallback=message=>`<section class="home-playoff-picture" aria-label="Playoff picture"><header><div><small>DFL POSTSEASON</small><h2>Playoff picture</h2></div><span class="home-playoff-week">W${postseasonWeek(state)}</span></header><p class="home-playoff-note" role="status">${esc(message)}</p><footer><a href="#/stakes">Open the bracket <span aria-hidden="true">→</span></a><button type="button" data-home-playoff-refresh>Retry</button></footer></section>`;
 const refresh=async force=>{
  state=await loadLeagueState({force});if(!alive())return;
  if(!postseasonWeek(state)){race=null;root.hidden=true;publish(false);return;}
  if(!race)draw(fallback('Checking the current round…'));
  try{
   const next=await loadPostseasonSnapshot({state,league,members,force});if(!alive())return;
   race=next;draw(homePostseasonPicture(race,owner));publish(!!race?.postseason?.titleAvailable);
  }catch(error){
   if(!alive())return;
   if(race){const note=root.querySelector('[data-home-playoff-check]');if(note)note.textContent='Refresh unavailable · last checked bracket';}
   else{draw(fallback('Bracket unavailable right now.'));publish(false);}
   throw error;
  }
 };
 const live=mountLiveScoreRefresh({active:alive,interval:()=>postseasonWeek(state)?30000:300000,refresh,onOffline:()=>{const note=root?.querySelector('[data-home-playoff-check]');if(note)note.textContent='Offline · last checked bracket'}});
 const retry=event=>{if(event.target.closest('[data-home-playoff-refresh]'))void live.request(true)};
 const seasonChanged=()=>{if(alive())void live.request()};
 root?.addEventListener('click',retry);window.addEventListener('dfl:season-changed',seasonChanged);live.start();
 return {stop(){stopped=true;live.stop();root?.removeEventListener('click',retry);window.removeEventListener('dfl:season-changed',seasonChanged)}};
}
