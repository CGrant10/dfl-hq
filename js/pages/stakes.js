import {mountHorizontalSwipe} from '../horizontal-swipe.js';
import {animateUi} from '../ui-motion.js';
import {loadPostseasonSnapshot,postseasonWeek} from '../postseason-snapshot.js';
import {seasonFocusMarkup} from '../season-surface.js';
import {updateStableContent} from '../stable-content.js';
import {mountDisclosureMotion} from '../disclosure-motion.js';
import {readPageChoice} from '../page-disclosure.js';
import {esc,errorBox} from '../ui.js';
import {currentMember,loadMemberDirectory} from '../members.js';
import {loadAnalyzerData} from '../team-analyzer-data.js';
import {loadLeagueState} from '../league-state.js';
import {loadWeeklyProjections,loadWeeklyStats} from '../sleeper.js';
import {buildClubhouseWeekly} from '../home-clubhouse.js';
import {forecastLeague} from '../playoff-bracket.js';
import {leagueForecastMarkup,raceBracketMarkup} from '../playoff-simulator-ui.js';
import {runRaceWorker,loadPlayoffRace} from '../playoff-race-data.js';
import {playoffRaceMarkup,raceWhatIf,racePercent,raceConditionalChance} from '../playoff-race-ui.js';
import {mountLiveScoreRefresh} from '../live-score-refresh.js';
import {pageEntry,visitMemoryName,readViewMemory,writeViewMemory} from '../view-memory.js';

let generation=0,cleanup=()=>{};
export function leave(){generation++;cleanup();cleanup=()=>{}}
export async function render(view){
 leave();const token=generation,active=()=>token===generation&&view.isConnected,controller=new AbortController();
 const me=currentMember(),memoryKey=visitMemoryName(view,'playoff-race'),entry=pageEntry(view,'playoff-race'),saved=entry==='fresh'?null:readViewMemory(me?.id,memoryKey),params=new URLSearchParams(location.hash.split('?')[1]||'');
 let owner=params.get('owner')||saved?.owner||'',tab=['path','scenarios','bracket','moves','field'].includes(saved?.tab)?saved.tab:'path',picks=saved?.picks||{},scenarioScope=['team','simulator'].includes(saved?.scenarioScope)?saved.scenarioScope:'league',expanded=new Set(Array.isArray(saved?.expanded)?saved.expanded:[]),scenarioWeek=saved?.scenarioWeek||null,race=null,analysis=null,analysisLoadedAt=0,currentWeekly=null,moves=null,stopRefresh=()=>{},moveSequence=0,forecast=null,scenarioController=null,scenarioTimer=null,scenarioSequence=0,scenarioBusy=false,scenarioError='';
 let postseasonRound=saved?.postseasonRound||null;
 const remember=()=>writeViewMemory(me?.id,memoryKey,{owner,tab,picks,scenarioScope,postseasonRound,expanded:[...expanded],scenarioWeek:race?.week||scenarioWeek});
 const disclosure=mountDisclosureMotion(view,{selector:'.race-league-team,.race-sim-picks,.postseason-secondary',getMotion:()=>readPageChoice('gameday-motion',['on','off'],'on')!=='off',active});
 const roundSwipe=mountHorizontalSwipe(view,{
  accepts:target=>!!target.closest('#postseason-games,.title-map'),exclude:'input,select,textarea,[contenteditable]',flickVelocity:.52,
  onEnd:({valid,dx})=>{
   if(!valid||!active())return;
   const current=view.querySelector('[data-postseason-round][aria-pressed="true"]');
   const next=Number(current?.dataset.postseasonRound)+(dx<0?1:-1);
   view.querySelector(`[data-postseason-round="${next}"]`)?.click();
  }
 });
 cleanup=()=>{roundSwipe.stop();controller.abort();stopRefresh();disclosure.stop();moves?.stop();moveSequence++;clearTimeout(scenarioTimer);scenarioController?.abort();scenarioSequence++};
 view.innerHTML='<div class="stakes-page"><header class="page-head"><h1>Playoff Race</h1></header><p class="race-empty" role="status">Checking the field, remaining schedule and paths…</p></div>';
 const syncScene=()=>{const host=view.querySelector('.stakes-page');if(host)host.dataset.raceLeague=String(tab==='scenarios'&&scenarioScope!=='team');if(host)host.dataset.raceBracketView=String(tab==='bracket');disclosure.motionChanged()};
 const draw=()=>{if(!active())return;const host=view.querySelector('.stakes-page'),paint=()=>{host.innerHTML=playoffRaceMarkup(race,{owner,tab,picks,scenarioScope,expanded:[...expanded],postseasonRound})};if(race.postseason)updateStableContent(host,paint);else paint();syncScene();paintForecast();remember()};
 const row=()=>race?.rows.find(r=>r.sleeperUserId===String(owner))||race?.rows[0];
 const paintForecast=(pending=scenarioBusy,error=scenarioError)=>{
  if(!active()||!race||race.postseason)return;
  const world=forecast?{...forecast,picks}:null;
  for(const host of view.querySelectorAll('[data-race-forecast]'))host.innerHTML=leagueForecastMarkup(race,world,{pending,error});
  const bracket=view.querySelector('[data-race-bracket]');if(bracket)bracket.innerHTML=raceBracketMarkup(race,row(),world,{pending,error});
  const result=view.querySelector('[data-race-whatif] .race-whatif-result');if(result){const fragment=document.createElement('template');fragment.innerHTML=raceWhatIf(race,row(),picks,forecast);result.replaceWith(fragment.content.querySelector('.race-whatif-result'))}
  for(const button of view.querySelectorAll('[data-race-pick]'))button.setAttribute('aria-pressed',String(Number(picks[button.dataset.racePick])===Number(button.dataset.result)));
  for(const button of view.querySelectorAll('[data-race-reset]'))button.disabled=!Object.keys(picks).length;
 };
 const updateForecast=()=>{
  clearTimeout(scenarioTimer);scenarioController?.abort();const request=++scenarioSequence;
  if(race.postseason){forecast=null;scenarioBusy=false;return;}
  forecast=forecastLeague(race,picks);const changed=Object.keys(picks).length>0;
  scenarioBusy=changed&&race.complete;scenarioError='';paintForecast();
  if(!changed||!race.complete)return;
  scenarioController=new AbortController();const signal=scenarioController.signal,source=race,chosen={...picks};
  scenarioTimer=setTimeout(async()=>{
   try{
    const input={teams:source.teams.map(({identity,...team})=>team),games:source.games,rules:source.rules,complete:source.complete,completed:source.completed,week:source.week};
    const samples=await runRaceWorker(input,{type:'scenario',signal,options:{picks:chosen}});
    if(!active()||request!==scenarioSequence||race!==source)return;
    forecast=forecastLeague(source,chosen,samples);scenarioBusy=false;paintForecast();
   }catch(error){if(active()&&request===scenarioSequence&&error.name!=='AbortError'){scenarioBusy=false;scenarioError='Couldn’t finish this scenario. Change a result to retry.';paintForecast()}}
  },80);
 };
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
   const liveState=await loadLeagueState({force});
   if(postseasonWeek(liveState)){
    const members=await loadMemberDirectory(),next=await loadPostseasonSnapshot({state:liveState,members,force});if(!active())return;
    if(race?.week!==next.week)postseasonRound=null;
    race=next;if(!race.rows.some(r=>r.sleeperUserId===String(owner)))owner=String(members.find(m=>String(m.id)===String(me?.id))?.sleeper_user_id||race.rows[0]?.sleeperUserId||'');
    scenarioWeek=race.week;picks={};draw();return;
   }
   if(force||!analysis||Date.now()-analysisLoadedAt>55000){analysis=await loadAnalyzerData({liveRefresh:true});analysisLoadedAt=Date.now()}
   const state=liveState,season=analysis.projectionSeason,context=state?.seasonContext;
   if(context&&!context.competitionActive&&Number(context.resultSeason)!==Number(season)){if(active())view.querySelector('.stakes-page').innerHTML='<header class="page-head"><h1>Playoff Race</h1></header>'+seasonFocusMarkup(context);return;}
   if(analysis?.state!=='ready')throw Error('Current-season rosters are not available.');
   const week=Number(state?.season)===Number(season)?Number(state.currentWeek):analysis.liveWeek;
   const [projected,actual,members]=await Promise.all([context&&!context.competitionActive?null:loadWeeklyProjections(season,week),context&&!context.competitionActive?null:loadWeeklyStats(season,week),loadMemberDirectory()]);
   const weekly=buildClubhouseWeekly({analysis,rows:projected?.data||[],actualRows:actual?.data||[],season,week});
   currentWeekly=weekly;const next=await loadPlayoffRace(analysis,{weekly,force});if(!active())return;
   const changed=race&&(race.week!==next.week||race.complete!==next.complete||JSON.stringify(race.rules)!==JSON.stringify(next.rules)||JSON.stringify(race.rows.map(r=>[r.id,r.wins,r.losses,r.ties,r.points]))!==JSON.stringify(next.rows.map(r=>[r.id,r.wins,r.losses,r.ties,r.points])));race=next;
   if(!race.rows.some(r=>r.sleeperUserId===String(owner)))owner=String(members.find(m=>String(m.id)===String(me?.id))?.sleeper_user_id||race.rows[0]?.sleeperUserId||'');
   if(race.postseason){if(changed||scenarioWeek!==race.week)postseasonRound=null;scenarioWeek=race.week;picks={};draw();return;}
   if(changed||scenarioWeek!==race.week)picks={};scenarioWeek=race.week;updateForecast();
   // Preserve an open simulator or offer while idle refreshes update the hero.
   if(view.querySelector('.race-hero')&&!changed){const template=document.createElement('template');template.innerHTML=playoffRaceMarkup(race,{owner,tab,picks,scenarioScope,expanded:[...expanded]});view.querySelector('.race-hero').replaceWith(template.content.querySelector('.race-hero'));for(const key of ['path','field']){const body=view.querySelector('#race-panel-'+key);body.innerHTML=template.content.querySelector('#race-panel-'+key).innerHTML}for(const details of view.querySelectorAll('[data-race-league-row]')){const team=race.rows.find(r=>r.sleeperUserId===details.dataset.raceLeagueRow);if(!team)continue;details.querySelector('[data-race-league-odds]').textContent=racePercent(team.playoffOdds,team.status);const win=details.querySelector('[data-race-league-win]'),loss=details.querySelector('[data-race-league-loss]');if(win)win.textContent=raceConditionalChance(race,team,true);if(loss)loss.textContent=raceConditionalChance(race,team,false)}const stale=view.querySelector('[data-race-stale]');stale?.remove();const button=view.querySelector('[data-race-refresh]');if(button){button.disabled=false;button.textContent='Refresh'}}else draw();paintForecast();remember();
  }catch(error){if(!active())return;if(!race){view.querySelector('.stakes-page').innerHTML='<header class="page-head"><h1>Playoff Race</h1></header>'+errorBox(error)+'<button type="button" class="btn" data-race-refresh>Try again</button>'}else{const host=view.querySelector('.stakes-page');let note=host.querySelector('[data-race-stale]');if(!note){note=document.createElement('p');note.dataset.raceStale='';note.className='race-empty';host.prepend(note)}note.textContent='Refresh unavailable · showing the last checked race.'}}
  finally{const button=view.querySelector('[data-race-refresh]');if(button){button.disabled=false;button.textContent='Refresh'}}
 };
 view.addEventListener('click',event=>{
  const round=event.target.closest('[data-postseason-round],[data-title-game]');
  if(round&&race?.postseason){
   const previous=postseasonRound||race.postseason.phase.round,game=round.dataset.titleGame;
   postseasonRound=Number(round.dataset.postseasonRound||round.dataset.round);
   draw();
   const target=game?view.querySelector(`#postseason-games [data-game-key="title:${game}"]`):view.querySelector(`[data-postseason-round="${postseasonRound}"]`);
   if(game&&target){target.tabIndex=-1;target.scrollIntoView({block:'nearest'});}
   target?.focus({preventScroll:true});
   const panel=game?target:view.querySelector('#postseason-games');
   if(panel)animateUi(panel,[{opacity:.68,transform:`translateX(${Math.sign(postseasonRound-previous)*12}px)`},{opacity:1,transform:'translateX(0)'}],{duration:180});
   return;
  }
  const openSimulator=event.target.closest('[data-race-open-simulator]');if(openSimulator){tab='scenarios';scenarioScope='simulator';draw();view.querySelector('.race-tabs')?.scrollIntoView({block:'start',behavior:'instant'});return}
  const scope=event.target.closest('[data-race-scope]');if(scope){scenarioScope=['team','simulator'].includes(scope.dataset.raceScope)?scope.dataset.raceScope:'league';for(const button of view.querySelectorAll('[data-race-scope]'))button.setAttribute('aria-pressed',String(button.dataset.raceScope===scenarioScope));for(const key of ['league','team','simulator'])view.querySelector('[data-race-'+key+'-view]').hidden=scenarioScope!==key;syncScene();view.querySelector('.race-tabs')?.scrollIntoView({block:'start',behavior:'instant'});remember();return}
  if(event.target.closest('[data-race-expand-all]')){const details=[...view.querySelectorAll('.race-league-team')],open=!details.every(d=>d.open);for(const d of details){d.open=open;if(open)expanded.add(d.dataset.raceLeagueRow);else expanded.delete(d.dataset.raceLeagueRow)}event.target.closest('button').textContent=open?'Collapse all':'Expand all';remember();return}
  const simulate=event.target.closest('[data-race-simulate-owner]');if(simulate){moveSequence++;moves?.stop();owner=simulate.dataset.raceSimulateOwner;scenarioScope='team';tab=race.rows.find(r=>r.sleeperUserId===owner)?.remaining?'scenarios':'path';draw();try{history.replaceState(history.state,'','#/stakes?owner='+encodeURIComponent(owner))}catch{}const result=view.querySelector('.race-whatif-result');if(tab==='scenarios'&&result){result.tabIndex=-1;result.focus({preventScroll:true});result.scrollIntoView({block:'center',behavior:'instant'})}else view.querySelector('.race-hero')?.scrollIntoView({block:'start',behavior:'instant'});return}
  const team=event.target.closest('[data-race-owner]');if(team&&race){moveSequence++;moves?.stop();owner=team.dataset.raceOwner;const fromField=!!team.closest('.league-table');if(fromField)tab='path';draw();view.querySelector('.race-team-picker [aria-pressed="true"]')?.focus({preventScroll:true});if(fromField)view.querySelector('.race-hero,.postseason-hero')?.scrollIntoView({block:'start',behavior:'instant'});try{history.replaceState(history.state,'','#/stakes?owner='+encodeURIComponent(owner))}catch{}return}
  const nav=event.target.closest('[data-race-tab]');if(nav){tab=nav.dataset.raceTab;for(const b of view.querySelectorAll('[data-race-tab]')){const on=b.dataset.raceTab===tab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;view.querySelector('#'+b.getAttribute('aria-controls')).hidden=!on}syncScene();view.querySelector('.race-tabs')?.scrollIntoView({block:'start',behavior:'instant'});remember();return}
  const rootFor=event.target.closest('[data-race-root-game]');if(rootFor){picks={[rootFor.dataset.raceRootGame]:Number(rootFor.dataset.result)};scenarioScope='team';tab='scenarios';updateForecast();draw();view.querySelector('.race-whatif-result')?.scrollIntoView({block:'center',behavior:'instant'});return}
  const result=event.target.closest('[data-race-pick]');if(result){const key=result.dataset.racePick,value=Number(result.dataset.result);if(Number(picks[key])===value)delete picks[key];else picks[key]=value;updateForecast();remember();return}
  if(event.target.closest('[data-race-reset]')){picks={};updateForecast();remember();return}
  if(event.target.closest('[data-race-refresh]'))void refresh(true);
  if(event.target.closest('[data-race-find-moves]'))void showMoves();
 },{signal:controller.signal});
 view.addEventListener('toggle',event=>{const detail=event.target;if(!active())return;if(detail.matches?.('[data-postseason-detail]')){const key='post:'+detail.dataset.postseasonDetail;if(detail.open)expanded.add(key);else expanded.delete(key);remember();return;}if(!detail.matches?.('.race-league-team'))return;if(detail.open)expanded.add(detail.dataset.raceLeagueRow);else expanded.delete(detail.dataset.raceLeagueRow);const button=view.querySelector('[data-race-expand-all]'),all=[...view.querySelectorAll('.race-league-team')].every(d=>d.open);if(button)button.textContent=all?'Collapse all':'Expand all';remember()},{capture:true,signal:controller.signal});
 view.addEventListener('keydown',event=>{const button=event.target.closest('[data-race-tab]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const tabs=[...view.querySelectorAll('[data-race-tab]')],i=tabs.indexOf(button),next=tabs[event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];next.click();next.focus({preventScroll:true})},{signal:controller.signal});
 await refresh();if(!active())return;
 let initialWake=true;const live=mountLiveScoreRefresh({active,refresh:force=>{if(initialWake){initialWake=false;return Promise.resolve()}return refresh(force)},interval:60000});stopRefresh=()=>live.stop();live.start();
}
