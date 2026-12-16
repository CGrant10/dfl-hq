import {loadLeagueState} from './league-state.js';
import {mountLiveScoreRefresh} from './live-score-refresh.js';

/** Small, shared calendar check. Hidden/offline tabs do no background polling.
 * Route entry and returning to the app also check the same cached source. */
export function mountSeasonCalendar({win=window,doc=document,load=loadLeagueState}={}){
 let revision='',stopped=false;
 const refresh=async()=>{
  const state=await load();if(stopped)return;
  const context=state?.seasonContext;if(!context)return;
  const next=JSON.stringify([context.key,context.season,context.currentWeek,context.decisionSeason,context.resultSeason,context.draftAt,context.draftStatus]);
  if(next!==revision){revision=next;win.dispatchEvent(new CustomEvent('dfl:season-changed',{detail:state}));}
 };
 const loop=mountLiveScoreRefresh({win,doc,active:()=>!stopped,interval:300000,refresh});
 const changed=()=>loop.wake();win.addEventListener('hashchange',changed);win.addEventListener('dfl:quick-sync-complete',changed);loop.start();
 return()=>{stopped=true;loop.stop();win.removeEventListener('hashchange',changed);win.removeEventListener('dfl:quick-sync-complete',changed)};
}
