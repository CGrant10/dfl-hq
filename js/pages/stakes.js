import {esc,errorBox} from '../ui.js';
import {currentMember,loadMemberDirectory} from '../members.js';
import {loadAnalyzerData} from '../team-analyzer-data.js';
import {loadLeagueState} from '../league-state.js';
import {loadWeeklyProjections,loadWeeklyStats} from '../sleeper.js';
import {buildClubhouseWeekly} from '../home-clubhouse.js';
import {loadPlayoffRace} from '../playoff-race-data.js';
import {playoffRaceMarkup,raceWhatIf} from '../playoff-race-ui.js';
import {mountLiveScoreRefresh} from '../live-score-refresh.js';
import {pageEntry,visitMemoryName,readViewMemory,writeViewMemory} from '../view-memory.js';

let generation=0,cleanup=()=>{};
export function leave(){generation++;cleanup();cleanup=()=>{}}
export async function render(view){
 leave();const token=generation,active=()=>token===generation&&view.isConnected,controller=new AbortController();
 const me=currentMember(),memoryKey=visitMemoryName(view,'playoff-race'),entry=pageEntry(view,'playoff-race'),saved=entry==='fresh'?null:readViewMemory(me?.id,memoryKey),params=new URLSearchParams(location.hash.split('?')[1]||'');
 let owner=params.get('owner')||saved?.owner||'',tab=['path','scenarios','moves','field'].includes(saved?.tab)?saved.tab:'path',picks=saved?.picks||{},scenarioWeek=saved?.scenarioWeek||null,race=null,analysis=null,analysisLoadedAt=0,currentWeekly=null,moves=null,stopRefresh=()=>{},moveSequence=0;
 const remember=()=>writeViewMemory(me?.id,memoryKey,{owner,tab,picks,scenarioWeek:race?.week||scenarioWeek});
 cleanup=()=>{controller.abort();stopRefresh();moves?.stop();moveSequence++};
 view.innerHTML='<div class="stakes-page"><header class="page-head"><h1>Playoff Race</h1></header><p class="race-empty" role="status">Checking the field, remaining schedule and paths…</p></div>';
 const draw=()=>{if(!active())return;const host=view.querySelector('.stakes-page');host.innerHTML=playoffRaceMarkup(race,{owner,tab,picks});remember()};
 const row=()=>race?.rows.find(r=>r.sleeperUserId===String(owner))||race?.rows[0];
 const showMoves=async()=>{
  const host=view.querySelector('[data-race-moves]'),current=row();if(!host||!current)return;
  const request=++moveSequence;host.innerHTML='<p role="status">Checking fair offers, protected players and starter impact…</p>';
  try{
   // An offer must be based on current ownership, not the page's previous snapshot.
   const fresh=await loadAnalyzerData({liveRefresh:true});if(!active()||request!==moveSequence)return;
   if(fresh.state!=='ready')throw Error('Current roster data unavailable');
   moves?.stop();const {createPlayoffMoves}=await import('../playoff-race-moves.js');moves=createPlayoffMoves(fresh,{memberId:me?.id,season:race.season,weekly:currentWeekly});
   const html=await moves.find(current.id,race);if(!active()||request!==moveSequence)return;host.innerHTML=html;
  }catch(error){if(active()&&request===moveSequence)host.innerHTML='<p>Couldn’t verify current offers.</p><button type="button" class="btn" data-race-find-moves>Try again</button>'}
 };
 const refresh=async(force=false)=>{
  if(!active())return;
  const busy=view.querySelector('[data-race-refresh]');if(busy){busy.disabled=true;busy.textContent='Checking…'}
  try{
   if(force||!analysis||Date.now()-analysisLoadedAt>55000){analysis=await loadAnalyzerData({liveRefresh:true});analysisLoadedAt=Date.now()}
   if(analysis?.state!=='ready')throw Error('Current-season rosters are not available.');
   const state=await loadLeagueState({force}),season=analysis.projectionSeason,week=Number(state?.season)===Number(season)?Number(state.currentWeek):analysis.liveWeek;
   const [projected,actual,members]=await Promise.all([loadWeeklyProjections(season,week),loadWeeklyStats(season,week),loadMemberDirectory()]);
   const weekly=buildClubhouseWeekly({analysis,rows:projected?.data||[],actualRows:actual?.data||[],season,week});
   currentWeekly=weekly;const next=await loadPlayoffRace(analysis,{weekly,force});if(!active())return;
   const changed=race&&(race.week!==next.week||race.complete!==next.complete||JSON.stringify(race.rules)!==JSON.stringify(next.rules)||JSON.stringify(race.rows.map(r=>[r.id,r.wins,r.losses,r.ties,r.points]))!==JSON.stringify(next.rows.map(r=>[r.id,r.wins,r.losses,r.ties,r.points])));race=next;
   if(!race.rows.some(r=>r.sleeperUserId===String(owner)))owner=String(members.find(m=>String(m.id)===String(me?.id))?.sleeper_user_id||race.rows[0]?.sleeperUserId||'');
   if(changed||scenarioWeek!==race.week)picks={};scenarioWeek=race.week;
   // Preserve an open simulator or offer while idle refreshes update the hero.
   if(view.querySelector('.race-hero')&&!changed){const template=document.createElement('template');template.innerHTML=playoffRaceMarkup(race,{owner,tab,picks});view.querySelector('.race-hero').replaceWith(template.content.querySelector('.race-hero'));for(const key of ['path','field']){const body=view.querySelector('#race-panel-'+key);body.innerHTML=template.content.querySelector('#race-panel-'+key).innerHTML}const result=view.querySelector('.race-whatif-result');if(result){const fragment=document.createElement('template');fragment.innerHTML=raceWhatIf(race,row(),picks);result.replaceWith(fragment.content.querySelector('.race-whatif-result'))}const stale=view.querySelector('[data-race-stale]');stale?.remove();const button=view.querySelector('[data-race-refresh]');if(button){button.disabled=false;button.textContent='Refresh'}}else draw();
  }catch(error){if(!active())return;if(!race){view.querySelector('.stakes-page').innerHTML='<header class="page-head"><h1>Playoff Race</h1></header>'+errorBox(error)+'<button type="button" class="btn" data-race-refresh>Try again</button>'}else{const host=view.querySelector('.stakes-page');let note=host.querySelector('[data-race-stale]');if(!note){note=document.createElement('p');note.dataset.raceStale='';note.className='race-empty';host.prepend(note)}note.textContent='Refresh unavailable · showing the last checked race.'}}
  finally{const button=view.querySelector('[data-race-refresh]');if(button){button.disabled=false;button.textContent='Refresh'}}
 };
 view.addEventListener('click',event=>{
  const team=event.target.closest('[data-race-owner]');if(team&&race){moveSequence++;moves?.stop();owner=team.dataset.raceOwner;picks={};const fromField=!!team.closest('.race-field');if(fromField)tab='path';draw();view.querySelector('.race-team-picker [aria-pressed="true"]')?.focus({preventScroll:true});if(fromField)view.querySelector('.race-hero')?.scrollIntoView({block:'start',behavior:'instant'});try{history.replaceState(history.state,'','#/stakes?owner='+encodeURIComponent(owner))}catch{}return}
  const nav=event.target.closest('[data-race-tab]');if(nav){tab=nav.dataset.raceTab;for(const b of view.querySelectorAll('[data-race-tab]')){const on=b.dataset.raceTab===tab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;view.querySelector('#'+b.getAttribute('aria-controls')).hidden=!on}remember();return}
  const rootFor=event.target.closest('[data-race-root-game]');if(rootFor){picks={[rootFor.dataset.raceRootGame]:Number(rootFor.dataset.result)};tab='scenarios';draw();view.querySelector('.race-whatif-result')?.scrollIntoView({block:'center',behavior:'instant'});return}
  const result=event.target.closest('[data-race-pick]');if(result){const key=result.dataset.racePick,value=Number(result.dataset.result);if(picks[key]===value)delete picks[key];else picks[key]=value;const host=view.querySelector('[data-race-whatif]');host.innerHTML=raceWhatIf(race,row(),picks);host.querySelector(`[data-race-pick="${key}"][data-result="${value}"]`)?.focus({preventScroll:true});remember();return}
  if(event.target.closest('[data-race-reset]')){picks={};view.querySelector('[data-race-whatif]').innerHTML=raceWhatIf(race,row(),picks);const result=view.querySelector('.race-whatif-result');result.tabIndex=-1;result.focus({preventScroll:true});remember();return}
  if(event.target.closest('[data-race-refresh]'))void refresh(true);
  if(event.target.closest('[data-race-find-moves]'))void showMoves();
 },{signal:controller.signal});
 view.addEventListener('keydown',event=>{const button=event.target.closest('[data-race-tab]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const tabs=[...view.querySelectorAll('[data-race-tab]')],i=tabs.indexOf(button),next=tabs[event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];next.click();next.focus({preventScroll:true})},{signal:controller.signal});
 await refresh();if(!active())return;
 let initialWake=true;const live=mountLiveScoreRefresh({active,refresh:force=>{if(initialWake){initialWake=false;return Promise.resolve()}return refresh(force)},interval:60000});stopRefresh=()=>live.stop();live.start();
}
