import {mountPlayerWeekDetails} from './player-week-details.js';
import {mountLiveFootball} from './live-football.js';
import {buildRecordArchive} from './record-chases-model.js';
import {syncLeadMarkers} from './game-day-moment-effects.js';
import {homeLeagueRace} from './home-week-flow.js';
import {syncHomePrimaryAction} from './home-primary-action.js';
import {matchupChirpHtml} from './matchup-chirp-ui.js';
import {loadLeagueState} from './league-state.js';
import {loadLatestLeagueResults,reconcileLeagueResults} from './league-results.js';
import {loadClubhouseIndex,loadClubhouseWeek,loadWeeklyRosters} from './weekly-clubhouse-data.js';
import {loadPlayers,sleeper} from './sleeper.js';
import {loadLore} from './lore.js';
import {matchupBanter} from './matchup-banter.js';
import {accentOf} from './identity-rules.js';
import {mountPlayerSpotlight} from './player-spotlight.js';
import {animateScoreChanges,scoreChange} from './game-day-score-motion.js';
import {matchupReceiptData,shareMatchupReceipt} from './game-day-matchup-share.js';
import {mountScoreVfx} from './score-vfx.js';
import {loadNflGameDay} from './nfl-game-day.js';
import {matchupTargetsHtml} from './matchup-targets.js';
import {buildGameDay,gameDayHighlights,kickoffCountdown} from './game-day-model.js';
import {playerRows} from './game-day-player-rows.js';
import {mountGameDayWatch} from './game-day-watch.js';
import {esc,toast} from './ui.js';
import {patchGameDay} from './game-day-dom.js';
import {loadGameDayMoments} from './game-day-moments.js';
import {readPageChoice,savePageChoice,wirePageDisclosures} from './page-disclosure.js';
import {homeThermalBoard,homeGameDayMatchup,homeGameDayPhase} from './home-presentation.js';
import {gameDayOpeningWeek,mountGameDayDisclosure} from './game-day-disclosure.js';
import {mountLiveScoreRefresh} from './live-score-refresh.js';
import {mountScoreFreshness} from './score-freshness.js';
import {lineupCheckHtml} from './game-day-readiness.js';
const score=v=>v==null?'—':Number(v).toFixed(2);
const mineSides=model=>model.games.find(game=>game.isMine)?.sides||[];
export function mountGameDay(root,{members,member,active,standings=[],weekly=null,detailsRoot=null,onModel=null}){
 let stopped=false,busy=false,model=null,previous=null,moments=[],tab=readPageChoice('gameday-tab',['mine','opponent','leaders'],'mine'),motion=readPageChoice('gameday-motion',['on','off'],'on')==='on',lastKey='',leagueId='',leaguePromise=null,lorePromise=null,banter=[],history=[];
 let forecast=null;
 const query=selector=>root.querySelector(selector)||detailsRoot?.querySelector(selector);
 const owner=root.closest('.home-personal-desk')||root,bindings=new AbortController();
 const listen=(type,handler)=>[owner,...(detailsRoot?[detailsRoot]:[])].forEach(node=>node.addEventListener(type,handler,{signal:bindings.signal}));
 const current=()=>!stopped&&root.isConnected&&active();
 root.innerHTML=`<section class="gameday-card" data-gameday-card><header><div><small class="sr-only">Your matchup</small><h2 data-gameday-week>Checking your matchup</h2></div><div class="gameday-controls"><span class="home-game-phase" data-home-game-phase></span></div></header><div data-gameday-content><p role="status">Checking the league’s game-day stats…</p><div class="gameday-loading home-matchup-loading" aria-hidden="true"><span></span><span></span></div></div><div data-gameday-chirp></div><div data-gameday-lineup-check></div><p class="live-score-freshness" data-gameday-freshness role="status"></p><p class="home-matchup-recovery" data-gameday-recovery role="status" hidden><span data-gameday-recovery-message></span><button type="button" class="linkbtn" data-gameday-retry>Retry</button></p><span class="sr-only" data-gameday-announcement role="status"></span><details class="home-live-details" data-page-detail="gameday-live"><summary>Game day &amp; player leaders</summary><div data-gameday-extra-content></div><details class="home-score-tools"><summary>Score controls</summary><div><button type="button" class="linkbtn" data-gameday-motion aria-pressed="${motion}">Motion ${motion?'on':'off'}</button><button type="button" class="btn ghost small" data-gameday-refresh>Refresh</button></div></details></details></section>`;
 if(detailsRoot){detailsRoot.classList.add('gameday-card','home-live-desk');detailsRoot.append(root.querySelector('.home-live-details'));}
 const liveDisclosure=mountGameDayDisclosure(query('.home-live-details'));
 const card=query('[data-gameday-card]'),content=query('[data-gameday-content]'),extra=query('[data-gameday-extra-content]'),freshness=query('[data-gameday-freshness]'),button=query('[data-gameday-refresh]'),recovery=query('[data-gameday-recovery]'),retry=query('[data-gameday-retry]');
 const spotlight=mountPlayerSpotlight(detailsRoot||root,{getModel:()=>model,getMotion:()=>motion});
 const football=mountLiveFootball(detailsRoot||root,{getModel:()=>model,getHost:()=>query('[data-gameday-extra-content]'),getMotion:()=>motion,active:current,ownOnly:true,compact:true});
 const effectsRoot=detailsRoot||card;
 const playerDetails=mountPlayerWeekDetails(effectsRoot,{getModel:()=>model,active:current});
 effectsRoot.dataset.motion=motion?'on':'off';
 const vfx=mountScoreVfx(effectsRoot);
 let timeline={items:[],busy:false,more:false,cursor:null,error:null},timelineKey='',timelineRequest=0,timelineChecked=0,playerMeta={};
 const refreshTimeline=async(earlier=false,force=false)=>{
  if(!model||timeline.busy||!earlier&&!force&&Date.now()-timelineChecked<60000)return;const key=`${model.leagueId}:${model.season}:${model.week}`,token=++timelineRequest;timeline.busy=true;timeline.error=null;watch.redraw();
  try{const data=await loadGameDayMoments(model,playerMeta,{before:earlier?timeline.cursor:null});if(!current()||token!==timelineRequest||key!==timelineKey)return;const existing=earlier||timeline.items.length?timeline.items:[],all=new Map([...existing,...data.items].map(m=>[m.key,m])),gap=!earlier&&existing.length&&Number(data.cursor)>Math.max(...existing.map(m=>Number(m.key)));timelineChecked=Date.now();timeline={items:[...all.values()].sort((a,b)=>b.at-a.at||Number(b.key)-Number(a.key)),busy:false,error:null,cursor:earlier||!existing.length||gap?data.cursor:timeline.cursor,more:earlier||!existing.length||gap?data.more:timeline.more};}
  catch{if(token===timelineRequest)timeline.error=true}
  finally{if(token===timelineRequest){timeline.busy=false;watch.redraw()}}
 };
 query('.home-score-tools > div').prepend(freshness);
 const freshnessView=mountScoreFreshness(freshness,{onChange:values=>{if(model){Object.assign(model,{scoreStatus:values.state,checkedAt:values.checkedAt,nflAvailable:values.nflAvailable,playersAvailable:values.playersAvailable});watch.updateFreshness()}}});
 const watch=mountGameDayWatch(root,{getModel:()=>model,getHistory:()=>history,getMotion:()=>motion,members,getTimeline:()=>timeline,onMoreMoments:()=>refreshTimeline(true),onRetryMoments:()=>refreshTimeline(false,true),onMoments:()=>refreshTimeline(),onRefresh:()=>refresh(true),onMotion:()=>query('[data-gameday-motion]').click()});
 listen('click',event=>{const trigger=event.target.closest('[data-gameday-watch]');if(!trigger||!model?.games.some(game=>game.isMine))return;event.preventDefault();watch.open({gameId:model.games.find(game=>game.isMine).id,source:content.querySelector('.gameday-matchup')});});
 let stopScoreMotion=()=>{};
 Promise.resolve(weekly).then(value=>{if(current()){forecast=value;paint()}}).catch(()=>{});
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)'),onReducedMotion=()=>{if(reducedMotion.matches)stopScoreMotion()};reducedMotion.addEventListener('change',onReducedMotion);
 const paint=()=>{
  stopScoreMotion();
  if(!model)return;const focusedPlayer=document.activeElement?.closest('[data-gameday-player]'),focusId=focusedPlayer?.dataset.gamedayPlayer,focusRoster=focusedPlayer?.dataset.playerRoster,focusPreview=!!focusedPlayer?.closest('.home-thermal-leaders');const focusDetail=document.activeElement?.closest('summary')?.parentElement?.dataset?.pageDetail;const focusTab=document.activeElement?.dataset?.gamedayTab;card.dataset.motion=effectsRoot.dataset.motion=motion?'on':'off';
  const mine=model.games.find(g=>g.isMine),opponent=mine?.sides.find(t=>String(t.memberId)!==String(member?.id)),lineup=tab==='mine'?model.mine:tab==='opponent'?opponent?.lineup||[]:model.leaders.slice(0,4),bench=tab==='mine'?model.bench:tab==='opponent'?opponent?.bench||[]:[],featured=lineup,football=[...model.events].sort((a,b)=>(b.state==='live')-(a.state==='live')||(a.state==='upcoming'?0:1)-(b.state==='upcoming'?0:1)||a.kickoff-b.kickoff).slice(0,3);
  query('[data-gameday-week]').textContent=`Week ${model.week}`;const phase=homeGameDayPhase(model),phaseLabel=query('[data-home-game-phase]');phaseLabel.textContent=phase.label;phaseLabel.dataset.phase=card.dataset.phase=phase.key;
  card.style.setProperty('--gameday-left',accentOf(mine?.sides[0]?.identity));card.style.setProperty('--gameday-right',accentOf(mine?.sides[1]?.identity));if(mine)owner.dataset.clubhouseHref=`#/clubhouse?season=${model.season}&week=${model.week}&tab=matchups&matchup=${encodeURIComponent(mine.id)}`;syncHomePrimaryAction(owner,phase.key);
  patchGameDay(content,(homeGameDayMatchup(model,forecast)||'<p class="home-matchup-empty">Choose your league profile to see your matchup. <a href="#/profile">Open profile</a></p>')+matchupTargetsHtml(mine,{completed:model.completed,memberId:member?.id??null}));
  syncLeadMarkers(card,model);
  patchGameDay(query('[data-gameday-lineup-check]'),lineupCheckHtml(mine?.sides.filter(team=>String(team.memberId)===String(member?.id))||[],{completed:model.completed,leagueId:model.leagueId}));
  patchGameDay(query('[data-gameday-chirp]'),matchupChirpHtml(['live','ongoing','final'].includes(phase.key)?banter[0]:null,{compact:true,href:`#/clubhouse?season=${model.season}&week=${model.week}&tab=matchups`}));
  patchGameDay(extra,`<div data-football-panel></div>${mine&&matchupReceiptData(model)?'<div class="gameday-final-action"><button type="button" class="btn ghost small" data-gameday-share-final>Share final</button></div>':''}${homeLeagueRace(model)}${homeThermalBoard(model)}<details class="gameday-home-detail" data-page-detail="gameday-trackers"><summary>Player trackers &amp; score controls</summary><div class="gameday-status"><span class="gameday-beacon" aria-hidden="true"></span><strong>${model.live?'NFL games live':model.completed?'Final whistle':'GameDay watch'}</strong><span>${model.season} · Week ${model.week}</span></div>${model.nextKickoff?`<p class="gameday-countdown">${esc(kickoffCountdown(model.nextKickoff))} · ${esc(new Date(model.nextKickoff).toLocaleString(undefined,{weekday:'short',hour:'numeric',minute:'2-digit'}))}</p>`:''}<div class="gameday-tabs" role="tablist" aria-label="Player trackers">${[['mine','My team'],['opponent','Opponent'],['leaders','Leaders']].map(([key,label])=>`<button type="button" role="tab" id="gameday-tab-${key}" aria-controls="gameday-player-panel" aria-selected="${key===tab}" tabindex="${key===tab?0:-1}" data-gameday-tab="${key}">${label}</button>`).join('')}</div><div role="tabpanel" id="gameday-player-panel" aria-labelledby="gameday-tab-${tab}">${tab==='leaders'?'<div class="gameday-board-actions"><button type="button" class="linkbtn" data-gameday-board="all">View all</button><button type="button" class="linkbtn" data-gameday-board="hot">Hot</button><button type="button" class="linkbtn" data-gameday-board="cold">Cold</button></div>':''}<ul class="gameday-players">${featured.length?playerRows(featured):`<li class="gameday-empty">${tab==='leaders'?'No starter has recorded positive points yet.':tab==='opponent'?'No opponent lineup available.':'Choose your league profile or set your starters to follow your team.'}</li>`}</ul>${bench.length?`<details class="gameday-bench" data-page-detail="gameday-bench"><summary>Bench · ${bench.length} players</summary><ul class="gameday-players">${playerRows(bench)}</ul></details>`:''}</div><section class="gameday-moments" aria-label="League highlights"><small>LEAGUE HIGHLIGHTS · ALL TEAMS</small>${moments.length?`<ul>${moments.slice(0,3).map(m=>`<li class="is-${esc(m.kind)}"><time datetime="${esc(new Date(m.at||Date.now()).toISOString())}">${esc(new Date(m.at||Date.now()).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}))}</time> <span>${esc(m.text)}</span></li>`).join('')}</ul>`:'<p>No highlights yet.</p>'}</section>${banter.length>1?`<section class="gameday-banter" aria-label="Weekly matchup banter"><small>WEEK ${model.week} · MATCHUP BANTER</small>${banter.length>1?`<details data-page-detail="gameday-banter"><summary>Around the league · ${banter.length-1} more matchups</summary><ul>${banter.slice(1).map(b=>`<li><strong>${esc(b.title)}</strong><p>${esc(b.text)}</p></li>`).join('')}</ul></details>`:''}</section>`:''}${football.length?`<div class="gameday-nfl" aria-label="NFL scoreboard">${football.map(g=>`<div><strong>${g.teams.map(t=>esc(t.name)+(g.state==='upcoming'?'':` ${score(t.score).replace('.00','')}`)).join(' · ')}</strong><span>${g.state==='upcoming'?esc(new Date(g.kickoff).toLocaleString(undefined,{weekday:'short',hour:'numeric',minute:'2-digit'})):esc(g.label)}</span></div>`).join('')}</div>`:''}</details>`);
  void playerDetails.update();wirePageDisclosures(extra);if(focusId)extra.querySelector(focusPreview?'.home-thermal-leaders':'.gameday-home-detail')?.querySelector(`[data-gameday-player="${CSS.escape(focusId)}"][data-player-roster="${CSS.escape(focusRoster)}"]`)?.focus({preventScroll:true});if(focusDetail)extra.querySelector(`[data-page-detail="${focusDetail}"] > summary`)?.focus({preventScroll:true});if(focusTab)extra.querySelector(`[data-gameday-tab="${focusTab}"]`)?.focus({preventScroll:true});
 };
 const refresh=async(force=false)=>{
  if(busy||!current())return;const restoreRetryFocus=document.activeElement===retry;busy=true;button.disabled=retry.disabled=true;button.setAttribute('aria-busy','true');if(force||!model)freshnessView.update({state:'checking'});if(force){button.textContent='Refreshing…';retry.textContent='Retrying…';}
  try{
   const index=await loadClubhouseIndex({force});if(!index[0])throw Error('No synced week');const storedWeek=await loadClubhouseWeek(index[0].season,index[0].week,{force});const state=await loadLeagueState({force}).catch(()=>null);const advanced=Number(state?.season)===Number(storedWeek.season)&&storedWeek.week<state.currentWeek;const week={...storedWeek,completed:storedWeek.completed||advanced};
   const openingWeek=gameDayOpeningWeek(week,state);
   if(leagueId!==week.leagueId){leagueId=week.leagueId;leaguePromise=sleeper.league(leagueId)}
   if(force)lorePromise=loadLore({force:true});
   lorePromise ||= loadLore();
   const results=await Promise.allSettled([loadWeeklyRosters(week.leagueId,week.week,{maxAgeMs:force?0:model?.live?15000:60000}),loadPlayers({maxAgeMs:300000}),loadNflGameDay(week.season,week.week,{force}),leaguePromise,lorePromise,advanced?loadLatestLeagueResults(week.leagueId,week.season,state.currentWeek,{force}).catch(()=>null):null,openingWeek!==Number(week.week)?loadNflGameDay(week.season,openingWeek,{force}):null,week.completed?Promise.resolve([]):(week.liveRosters||sleeper.rosters(week.leagueId))]);if(!current())return;
   const openingResult=results[openingWeek===Number(week.week)?2:6];
   liveDisclosure.update({leagueId:week.leagueId,season:week.season,week:openingWeek,nfl:openingResult.status==='fulfilled'?openingResult.value:null,completed:openingWeek===Number(week.week)&&week.completed});
   if(results[0].status!=='fulfilled'||!results[0].value.length)throw Error('Scores unavailable');
   const nfl=results[2].status==='fulfilled'?results[2].value:null,players=results[1].status==='fulfilled'?results[1].value:playerMeta;
   const next=buildGameDay({week,rows:results[0].value,rosters:results[7].status==='fulfilled'?results[7].value:[],players,nfl,members,memberId:member?.id,...(results[3].status==='fulfilled'&&Array.isArray(results[3].value?.roster_positions)?{rosterPositions:results[3].value.roster_positions}:{})});
   next.standings=reconcileLeagueResults({season:week.season,teams:next.games.flatMap(g=>g.sides.map(t=>({...t,roster_id:t.roster,sleeper_user_id:t.uid}))),standings,snapshot:results[5].status==='fulfilled'?results[5].value:null}).standings;next.checkedAt=Date.now();next.scoreStatus='ready';next.nflAvailable=!!nfl;next.playersAvailable=results[1].status==='fulfilled';next.recordArchive=results[4].status==='fulfilled'?buildRecordArchive(results[4].value,{season:next.season,week:next.week}):null;next.snapshot.checkedAt=next.checkedAt;playerMeta=players;const tk=`${next.leagueId}:${next.season}:${next.week}`;if(tk!==timelineKey){timelineRequest++;timelineKey=tk;timelineChecked=0;timeline={items:[],busy:false,more:false,cursor:null,error:null}}history=results[4].status==='fulfilled'?results[4].value.matchups||[]:[];banter=matchupBanter(next,history);
   const key=`dfl.gameday.v1.${member?.id||'guest'}.${week.season}.${week.week}`;const sameWeek=key===lastKey;if(key!==lastKey){lastKey=key;moments=[];try{previous=JSON.parse(sessionStorage.getItem(key)||'null')}catch{previous=null}}
   const updates=gameDayHighlights(next,previous).map(m=>({...m,at:Date.now()}));moments=[...updates,...moments.filter(m=>!updates.some(n=>n.key===m.key))].slice(0,3);const animate=!!model&&sameWeek;model=next;paint();onModel?.({model,history,leagueState:state,openingWeek,openingNfl:openingResult.status==='fulfilled'?openingResult.value:null});if(animate){const stops=[animateScoreChanges(card,{previous,model,motion,feedback:true}),...(detailsRoot?[animateScoreChanges(detailsRoot,{previous,model,motion})]:[])];stopScoreMotion=()=>stops.forEach(stop=>stop())}spotlight.update();void playerDetails.update({force});watch.update(animate?previous:null);void football.update();if(watch.wantsMoments())void refreshTimeline(false,force);
   if(updates.length&&previous)query('[data-gameday-announcement]').textContent=`${updates.length} new league highlights. ${updates[0].text}`;
   const scoreUpdates=animate?next.starters.filter(p=>scoreChange(previous?.points?.[`${p.roster}:${p.id}`],p.points)):[];
   if(!updates.length&&scoreUpdates.length)query('[data-gameday-announcement]').textContent=`Scores updated. ${scoreUpdates.slice(0,2).map(p=>`${p.name}: ${score(p.points)} points`).join('. ')}.`;
   const totalUpdates=animate?mineSides(next).filter(team=>scoreChange(previous?.totals?.[team.roster],team.score)):[];
   if(!updates.length&&!scoreUpdates.length&&totalUpdates.length)query('[data-gameday-announcement]').textContent=`Matchup scores updated. ${totalUpdates.map(team=>`${team.name}: ${score(team.score)} points`).join('. ')}.`;
   previous=next.snapshot;try{sessionStorage.setItem(key,JSON.stringify(previous))}catch{}
   recovery.hidden=true;content.removeAttribute('aria-busy');if(restoreRetryFocus)content.querySelector('a')?.focus({preventScroll:true});
   freshnessView.update({state:navigator.onLine===false?'offline':'ready',checkedAt:next.checkedAt,nflAvailable:!!nfl,playersAvailable:results[1].status==='fulfilled',completed:week.completed});
   return true;
  }catch{if(current()){freshnessView.update({state:navigator.onLine===false?'offline':'error'});recovery.hidden=false;query('[data-gameday-recovery-message]').textContent=model?'Refresh unavailable. Showing the last checked scores.':'Your matchup couldn’t load. Try again.';content.removeAttribute('aria-busy');if(!model)content.innerHTML=''}return false}
  finally{busy=false;if(current()){button.disabled=retry.disabled=false;button.removeAttribute('aria-busy');button.textContent='Refresh';retry.textContent='Retry';}}
 };
 listen('click',async event=>{const board=event.target.closest('[data-gameday-board]');if(board){watch.open({tab:'league',filter:board.dataset.gamedayBoard});return}if(event.target.closest('[data-gameday-share-final]')){try{await shareMatchupReceipt(matchupReceiptData(model))}catch{toast('Could not share this final. Try again.',true)}return}const target=event.target.closest('[data-gameday-tab]');if(target){tab=target.dataset.gamedayTab;savePageChoice('gameday-tab',tab);paint();query(`[data-gameday-tab="${tab}"]`)?.focus()}});
 listen('keydown',event=>{if(!event.target.closest('[data-gameday-tab]')||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const tabs=['mine','opponent','leaders'],index=tabs.indexOf(tab);tab=event.key==='Home'?'mine':event.key==='End'?'leaders':tabs[(index+(event.key==='ArrowRight'?1:2))%tabs.length];savePageChoice('gameday-tab',tab);paint();query(`[data-gameday-tab="${tab}"]`)?.focus()});
 query('[data-gameday-motion]').addEventListener('click',event=>{motion=!motion;stopScoreMotion();savePageChoice('gameday-motion',motion?'on':'off');event.currentTarget.setAttribute('aria-pressed',String(motion));event.currentTarget.textContent=`Motion ${motion?'on':'off'}`;card.dataset.motion=effectsRoot.dataset.motion=motion?'on':'off';spotlight.setMotion(motion);watch.setMotion();football.motionChanged()});
 const refreshLoop=mountLiveScoreRefresh({refresh,active:current,interval:()=>model?.live?20000:60000,onOffline:()=>{freshnessView.update({state:'offline'});recovery.hidden=false;query('[data-gameday-recovery-message]').textContent=model?'Offline. Showing the last checked scores.':'Offline. Reconnect to load your matchup.';if(!model){content.removeAttribute('aria-busy');content.innerHTML=''}}});
 button.addEventListener('click',()=>void refreshLoop.request(true));retry.addEventListener('click',()=>void refreshLoop.request(true));content.setAttribute('aria-busy','true');
 refreshLoop.start();return()=>{stopped=true;bindings.abort();refreshLoop.stop();freshnessView.stop();reducedMotion.removeEventListener('change',onReducedMotion);stopScoreMotion();liveDisclosure.stop();playerDetails.stop();vfx.stop();spotlight.stop();watch.stop();football.stop()};
}
