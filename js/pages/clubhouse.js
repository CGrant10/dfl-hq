import {loadLeagueState} from '../league-state.js';
import {mountViewedPlayerPoints} from '../viewed-player-points.js';
import {fantasySeasonPhase} from '../fantasy-season-phase.js';
import {mountPersonalPostgame} from '../personal-postgame.js';
import {mountClubhouseNfl} from '../clubhouse-nfl.js';
import {mountClubhouseTeamHighlights} from '../clubhouse-team-highlights.js';
import {mountClubhouseCenter} from '../clubhouse-center.js';
import {sleeperAction} from '../sleeper-links.js';
import {matchupSummary} from '../clubhouse-matchup-model.js';
import {clubhouseMatchupOrder} from '../clubhouse-center-model.js';
import {clubhouseDuelHtml} from '../clubhouse-duel.js';
import {matchupCardHtml} from "../clubhouse-matchup-cards.js";
import {mountMatchupLive} from "../clubhouse-matchup-live.js";
import {disclosure,wirePageDisclosures,readPageChoice} from "../page-disclosure.js";
import {mountRivalries} from "../clubhouse-play.js";
import {db} from '../supabase.js';
import {currentMember,loadMemberDirectory} from '../members.js';
import {esc,errorBox,toast} from '../ui.js';
import {loadClubhouseIndex,loadClubhouseWeek,enrichClubhouseWeek} from '../weekly-clubhouse-data.js';
import {buildWeeklyClubhouse,weeklyHref} from '../weekly-clubhouse-model.js';
import {mountAdviceReceipts} from '../advice-receipts-ui.js';
import {weeklyAwardsHtml,weeklyReceiptsHtml,weeklyVoteHtml,weeklyVoteResults,wireMatchupThreads,wireClubhouseTabs} from '../weekly-clubhouse-ui.js';
import {shareWeeklyClubhouse} from '../weekly-clubhouse-share.js';
import {pageEntry,visitMemoryName,readViewMemory,writeViewMemory} from '../view-memory.js';
let renderGeneration=0,stopLive=null;
export function leave(){renderGeneration++;stopLive?.();stopLive=null}
export async function render(view){
 stopLive?.();stopLive=null;
 const entry=pageEntry(view,'clubhouse'),choiceKey=visitMemoryName(view,'clubhouse-choice');
 const token=++renderGeneration,active=()=>token===renderGeneration&&view.isConnected&&location.hash.startsWith("#/clubhouse");
 view.innerHTML='<header class="page-head"><h1>Clubhouse</h1></header><p role="status">Loading the league’s receipts…</p><div class="clubhouse-skeleton" aria-hidden="true"><i></i><i></i><i></i></div>';
 try{
  const[index,members,state]=await Promise.all([loadClubhouseIndex(),loadMemberDirectory(),loadLeagueState().catch(()=>null)]);if(!active())return;
  const remembered=entry==='fresh'?null:readViewMemory(currentMember()?.id,choiceKey)||(entry==='restore'?readViewMemory(currentMember()?.id,'clubhouse-choice'):null);
  const params=new URLSearchParams(location.hash.split('?')[1]||''),wanted=index.find(w=>w.season===Number(params.get('season'))&&w.week===Number(params.get('week'))),selected=wanted||(params.has('archive')&&index.find(w=>w.completed))||(state?.seasonContext&&!state.seasonContext.competitionActive?index.find(w=>w.completed&&w.season===state.seasonContext.resultSeason)||index.find(w=>w.completed):null)||index[0];
  if((params.has('season')||params.has('week'))&&!wanted){view.innerHTML='<h1>Weekly clubhouse</h1><p>That week is not available.</p><a class="btn" href="#/clubhouse">Latest completed week</a>';return}
  if(!selected){view.innerHTML='<h1>Weekly clubhouse</h1><p>No matchups available yet.</p>';return}
  const data=await loadClubhouseWeek(selected.season,selected.week);if(!active())return;let model=buildWeeklyClubhouse(data,members);model.games=clubhouseMatchupOrder(model.games,currentMember()?.id);
  const threadIds=new Map(data.threads.map(t=>[String(t.matchup_id),t.post_id])),latest=index[0];
  const tabs=[{key:"matchups",label:"Matchups"},{key:"highlights",label:"Clips"},{key:"nfl",label:"NFL live"},{key:"leaders",label:"Leaders"},{key:"overview",label:"Awards"},{key:"recap",label:"Recap"}];
  const requestedTab=params.get("tab")||(remembered?.season===selected.season&&remembered?.week===selected.week?remembered.tab:null),initialTab=tabs.some(t=>t.key===requestedTab)?requestedTab:model.completed?"overview":"matchups";
  view.innerHTML=`<div class="clubhouse-page clubhouse-command-center" data-clubhouse-design="stadium" data-fantasy-phase="${fantasySeasonPhase(model.week).key}">
   <div class="clubhouse-topline"><header class="page-head clubhouse-header"><div><h1>Clubhouse</h1><div class="clubhouse-edition">${selected===latest?`<time class="clubhouse-edition-date">${esc(new Intl.DateTimeFormat('en-US',{weekday:'long',month:'short',day:'numeric',year:'numeric',timeZone:'America/Chicago'}).format(new Date()))}</time>`:''}<span class="clubhouse-status">${state?.seasonContext&&!state.seasonContext.competitionActive?esc(model.season+' · Archive'):selected.season===latest.season&&fantasySeasonPhase(model.week).playoffs?esc(fantasySeasonPhase(model.week).championship?'Championship Week':'Playoffs · '+fantasySeasonPhase(model.week).roundLabel):model.season+' season'}</span></div></div><button type="button" class="btn" data-clubhouse-share disabled ${model.completed?'':'hidden'}>Share recap</button></header>
   <details class="clubhouse-context"><summary aria-label="Week ${model.week}, ${model.season}, tools and archive"><span>Week ${model.week}</span><svg class="ico-sm" aria-hidden="true"><use href="#i-chev-right"></use></svg></summary><div class="clubhouse-context-body"><div class="clubhouse-matchup-toolbar"><span data-matchup-freshness role="status">Checking current scores…</span><button type="button" class="btn ghost small" data-matchup-refresh>Refresh scores</button><button type="button" class="linkbtn" data-clubhouse-motion aria-pressed="true">Motion on</button></div><div class="clubhouse-week-picker" data-ui-picker><label for="clubhouse-season">Season<select id="clubhouse-season">${[...new Set(index.map(w=>w.season))].map(season=>`<option ${season===selected.season?'selected':''}>${season}</option>`).join('')}</select></label><label for="clubhouse-week">Week<select id="clubhouse-week">${index.filter(w=>w.season===selected.season).map(w=>`<option value="${w.season}:${w.week}" ${w===selected?'selected':''}>Week ${w.week}</option>`).join('')}</select></label><a class="clubhouse-archive-action" href="#/facts?archive=weekly" aria-label="Open week archive">Archive</a></div><div class="clubhouse-context-links">${sleeperAction(model.leagueId,'matchups',{label:'Matchups in Sleeper',className:'linkbtn'})}${latest!==selected?`<a href="${weeklyHref(latest.season,latest.week)}&tab=matchups">Latest · ${latest.season} Week ${latest.week} →</a>`:''}</div><a class="clubhouse-analyzer-action" href="#/analyzer">Team Analyzer <svg class="ico-sm" aria-hidden="true"><use href="#i-chev-right"></use></svg></a><nav class="clubhouse-nfl-shortcuts" aria-label="NFL play-by-play and fantasy stats"><button type="button" data-clubhouse-nfl-open="plays" aria-controls="clubhouse-panel-nfl"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" d="M4 5h16v14H4zM8 9h8M8 13h5M8 17h8"/></svg><span>Play-by-play</span></button><button type="button" data-clubhouse-nfl-open="fantasy" aria-controls="clubhouse-panel-nfl"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" d="M5 19V9m7 10V5m7 14v-7M3 21h18"/></svg><span>Fantasy stats</span></button></nav></div></details></div>
   <div data-clubhouse-scoreboard></div><div class="clubhouse-duel-host" data-clubhouse-duel data-no-swipe>${model.games.map((game,i)=>`<div class="clubhouse-duel-stage" data-clubhouse-duel-game="${game.matchup_id}"${i?' hidden':''}>${clubhouseDuelHtml(game,model)}</div>`).join('')}</div>
   <div data-clubhouse-tabs-anchor aria-hidden="true"></div><div class="clubhouse-tab-shell"><div class="tabs clubhouse-tabs" data-ui-tabs style="--clubhouse-tab-count:${tabs.length}" role="tablist" aria-label="Clubhouse sections">${tabs.map(t=>`<button type="button" role="tab" id="clubhouse-tab-${t.key}" data-clubhouse-tab="${t.key}" aria-controls="clubhouse-panel-${t.key}" aria-selected="${t.key===initialTab}" tabindex="${t.key===initialTab?0:-1}">${t.label}</button>`).join('')}</div></div>
   <div id="clubhouse-panel-overview" role="tabpanel" aria-labelledby="clubhouse-tab-overview" ${initialTab==='overview'?'':'hidden'}><section class="clubhouse-league-pulse" data-clubhouse-pulse aria-label="Around the league"></section><div class="clubhouse-overview-grid">
    <section class="card clubhouse-section"><div class="clubhouse-heading" data-ui-section><div><small>WEEK ${model.week} · ${model.completed?'FINAL RESULTS':'IN PROGRESS'}</small><h2>Weekly awards</h2></div><span class="clubhouse-status">${model.games.length} matchups</span></div><button type="button" class="btn ghost" data-open-matchups>Open matchup conversations</button><div data-clubhouse-awards>${overviewAwardsHtml(model)}</div><p class="clubhouse-footnote" role="status" data-bench-status>${model.completed?'Checking the actual weekly lineups…':'Final awards wait for the NFL slate to finish. Join the matchup talk in the meantime.'}</p></section>
    ${weeklyVoteHtml(model)}
   </div></div>
   <div id="clubhouse-panel-matchups" role="tabpanel" aria-labelledby="clubhouse-tab-matchups" ${initialTab==='matchups'?'':'hidden'}><section class="card clubhouse-section clubhouse-matchup-desk" aria-labelledby="clubhouse-matchups-title"><h2 id="clubhouse-matchups-title" class="sr-only">League matchups</h2><div class="clubhouse-matchup-surface"><p class="clubhouse-stat-status" data-clubhouse-stats-state role="status"></p><div class="clubhouse-matchup-list">${matchupFocusHtml(model,threadIds)}</div></div></section></div>
   <div id="clubhouse-panel-highlights" role="tabpanel" aria-labelledby="clubhouse-tab-highlights" ${initialTab==='highlights'?'':'hidden'}><section class="card clubhouse-section clubhouse-team-reel"><div class="clubhouse-reel-scopes" role="group" aria-label="Whose highlight clips"><button type="button" class="linkbtn" data-team-reel-scope="mine" aria-pressed="true">Your team</button><button type="button" class="linkbtn" data-team-reel-scope="matchup" aria-pressed="false">This matchup</button><button type="button" class="linkbtn" data-team-reel-scope="league" aria-pressed="false">League</button></div><div data-clubhouse-reel-slot data-home-highlights-slot></div></section></div>
   <div id="clubhouse-panel-nfl" role="tabpanel" aria-labelledby="clubhouse-tab-nfl" ${initialTab==='nfl'?'':'hidden'}><section class="card clubhouse-section" aria-labelledby="clubhouse-nfl-title"><h2 class="sr-only" id="clubhouse-nfl-title">NFL live</h2><div data-clubhouse-nfl-center></div></section></div>
   <div id="clubhouse-panel-leaders" role="tabpanel" aria-labelledby="clubhouse-tab-leaders" ${initialTab==='leaders'?'':'hidden'}><section class="card clubhouse-section"><div data-clubhouse-leaders><div data-clubhouse-leader-board><p role="status">Loading player scores…</p></div></div><div data-clubhouse-nfl-scoreboard></div></section></div>
   <div id="clubhouse-panel-recap" role="tabpanel" aria-labelledby="clubhouse-tab-recap" ${initialTab==='recap'?'':'hidden'}><div data-personal-postgame hidden></div><section class="card clubhouse-section"><div class="clubhouse-heading" data-ui-section><div><small>WEEK ${model.week} · ${model.season}</small><h2>Week in review</h2></div><span class="clubhouse-status">${model.completed?'Final receipts':'In progress'}</span></div><div data-clubhouse-recap>${recapHtml(model)}</div></section><div data-recap-advice></div></div>
  </div>`;
  delete view.dataset.pointsChecked;
  const returnPoints=mountViewedPlayerPoints(view,{getScope:()=>`${currentMember()?.id||'guest'}:${model.season}:${model.week}`,active,getMotion:()=>view.querySelector('.clubhouse-page')?.dataset.motion!=='off'});
  const center=mountClubhouseCenter(view,model,{active,autoFinish:!params.has('archive')&&latest?.season===model.season&&latest?.week===model.week});
  const teamReel=mountClubhouseTeamHighlights(view,{getModel:center.getModel,getGame:center.getGame,getDirectory:center.getPlayerDirectory,active});
  const nflCenter=mountClubhouseNfl(view,{getModel:center.getModel,getDirectory:center.getPlayerDirectory,active,onClip:(id,source)=>teamReel.openClip(id,{source,returnToGame:true})});
  const postgame=mountPersonalPostgame(view,{getModel:center.getModel,active});
  stopLive=mountMatchupLive(view,model,threadIds,active,{onUpdate:center.update,onError:center.fail,onStop:()=>{returnPoints.stop();postgame.stop();nflCenter.stop();teamReel.stop();center.stop()}});
  wirePageDisclosures(view);
  wireClubhouseTabs(view,initialTab);
  for(const button of view.querySelectorAll('[data-clubhouse-nfl-open]'))button.addEventListener('click',async event=>{
   const ready=nflCenter.open(button.dataset.clubhouseNflOpen),pending=new AbortController();let interrupted=false;
   for(const type of ['wheel','touchmove','pointerdown','keydown'])document.addEventListener(type,()=>{interrupted=true},{passive:true,signal:pending.signal});
   try{await ready}catch{return}finally{pending.abort()}
   const panel=view.querySelector('#clubhouse-panel-nfl');
   if(!active()||interrupted||!panel||panel.hidden||document.activeElement?.closest('#clubhouse-panel-nfl'))return;
   const smooth=readPageChoice('gameday-motion',['on','off'],'on')==='on'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   const section=panel.querySelector(`[data-nfl-section="${button.dataset.clubhouseNflOpen}"]`)||panel;
   section.scrollIntoView({block:'start',behavior:smooth?'smooth':'instant'});
   if(event.detail===0){section.tabIndex=-1;section.focus({preventScroll:true})}
  });
  if(initialTab==='highlights'&&/^\d{1,24}$/.test(params.get('clip')||'')){void teamReel.openClip(params.get('clip')).then(opened=>{if(!active()||opened)return;const next=new URLSearchParams(location.hash.split('?')[1]||'');next.set('tab','nfl');next.set('clipUnavailable','1');next.delete('clip');location.replace(location.hash.split('?')[0]+'?'+next)})}
  const remember=()=>{const choice={season:selected.season,week:selected.week,tab:activeTab(view)};writeViewMemory(currentMember()?.id,'clubhouse-choice',choice);writeViewMemory(currentMember()?.id,choiceKey,choice)};
  remember();view.addEventListener('click',event=>{if(event.target.closest('[data-clubhouse-tab]'))remember()});view.addEventListener('keydown',event=>{if(event.target.closest('[data-clubhouse-tab]'))queueMicrotask(remember)});
  view.querySelector('[data-open-matchups]')?.addEventListener('click',()=>view.querySelector('#clubhouse-tab-matchups').click());
  void mountRivalries(view,model,active);
  view.querySelector('#clubhouse-season').addEventListener('change',event=>{const season=Number(event.target.value),week=index.find(w=>w.season===season&&w.completed)||index.find(w=>w.season===season);location.hash=weeklyHref(week.season,week.week)+'&tab='+activeTab(view)});
  view.querySelector('#clubhouse-week').addEventListener('change',event=>{const[season,week]=event.target.value.split(':');location.hash=weeklyHref(season,week)+'&tab='+activeTab(view)});
  wireMatchupThreads(view,model.season,model.week);
  view.querySelector('[data-clubhouse-share]').addEventListener('click',()=>{Promise.resolve(shareWeeklyClubhouse(model)).then(result=>{if(result==='saved')toast('Recap image saved');else if(result==='copied')toast('Recap copied');else if(result==='failed')toast('Could not share the recap',true)})});
  const repaintAwards=()=>{view.querySelector('[data-clubhouse-awards]').innerHTML=overviewAwardsHtml(model);view.querySelector('[data-clubhouse-recap]').innerHTML=recapHtml(model);view.querySelector('[data-weekly-vote-results]').innerHTML=weeklyVoteResults(model);wirePageDisclosures(view)};
  const refreshVote=async()=>{const fresh=await loadClubhouseWeek(model.season,model.week,{force:true});if(!active())return;model={...model,...fresh};model=buildWeeklyClubhouse(model,members,raw,players);repaintAwards()};
  let raw=[],players={},busy=false;
  const ballot=view.querySelector('[data-weekly-vote]'),status=view.querySelector('[data-weekly-vote-status]');
  const vote=async withdraw=>{if(busy)return;const actor=currentMember();if(!actor){status.textContent='Choose your profile first.';return}const nominee=Number(ballot?.elements.nominee.value);if(!withdraw&&!nominee){status.textContent='Choose a nominee.';return}busy=true;ballot.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent=withdraw?'Withdrawing vote…':'Saving your vote…';
   try{const q=db().from('clubhouse_award_votes');const{error}=withdraw?await q.delete().eq('season',model.season).eq('week',model.week).eq('voter_id',actor.id):await q.upsert({season:model.season,week:model.week,voter_id:actor.id,nominee_id:nominee},{onConflict:'season,week,voter_id'});if(error)throw error;await refreshVote();ballot.querySelector('[data-withdraw-vote]').hidden=withdraw;ballot.querySelector('[type="submit"]').textContent=withdraw?'Cast vote':'Change vote';if(withdraw)ballot.elements.nominee.value='';status.textContent=withdraw?'Vote withdrawn.':'Vote saved.'}catch{status.textContent='Could not save your vote. Check your connection and whether voting is still open, then retry.'}finally{busy=false;ballot.querySelectorAll('button').forEach(b=>b.disabled=false)}
  };
  ballot?.addEventListener('submit',event=>{event.preventDefault();void vote(false)});ballot?.querySelector('[data-withdraw-vote]').addEventListener('click',()=>void vote(true));
  if(model.completed){
   // Update only the score/award islands; preserve ballot selections and focus.
   const enriched=await enrichClubhouseWeek(data,members);if(!active())return;
   raw=enriched.rawRosters;players=enriched.playerDirectory;
   model=buildWeeklyClubhouse({...enriched,votes:model.votes},members,raw,players);repaintAwards();
   for(const game of model.games){view.querySelector(`[data-score-left="${game.matchup_id}"] [data-matchup-score-value]`).textContent=game.left.score?.toFixed(2)??'—';view.querySelector(`[data-score-right="${game.matchup_id}"] [data-matchup-score-value]`).textContent=game.right.score?.toFixed(2)??'—';view.querySelector(`[data-matchup-summary="${game.matchup_id}"]`).textContent=matchupSummary(game.left,game.right,{completed:true})}
   mountAdviceReceipts(view.querySelector('[data-recap-advice]'),{leagueId:model.leagueId,season:model.season,week:model.week,teamNames:new Map(model.games.flatMap(g=>[[String(g.left.roster),g.left.name],[String(g.right.roster),g.right.name]]))});
   view.querySelector('[data-bench-status]').textContent=model.benchAvailable?'Awards use actual weekly starters and bench scores. Tied awards are shared.':'Weekly lineup data is unavailable. Score awards use synced totals; bench awards are omitted.';
   view.querySelector('[data-clubhouse-share]').disabled=model.games.some(g=>g.left.score===null||g.right.score===null);
  }
 }catch(error){if(active())view.innerHTML='<h1>Weekly clubhouse</h1>'+errorBox(error)}
}
function overviewAwardsHtml(model){
 if(!model.awards.length)return weeklyAwardsHtml(model);
 return weeklyAwardsHtml({...model,awards:model.awards.slice(0,1)})+weeklyReceiptsHtml(model)+disclosure('clubhouse-awards','View all weekly awards',`${model.awards.length} awards · blowouts, close calls and bench regret`,weeklyAwardsHtml({...model,awards:model.awards.slice(1)}));
}
function matchupFocusHtml(model,threadIds){
 const member=currentMember(),focus=model.games.find(g=>[g.left.memberId,g.right.memberId].some(id=>id&&String(id)===String(member?.id)))||model.games[0];
 if(!focus)return '<p>No matchups available.</p>';
 return model.games.map(game=>`<section data-clubhouse-matchup="${game.matchup_id}"${game===focus?'':' hidden'}><div class="clubhouse-matchup-focus">${gameHtml(game,model,threadIds)}</div></section>`).join('');
}
function activeTab(view){return view.querySelector('[data-clubhouse-tab][aria-selected="true"]')?.dataset.clubhouseTab||'overview'}
function gameHtml(game,model,threadIds){return matchupCardHtml(game,model,threadIds,{hero:false})}
function recapHtml(model){
 if(!model.completed)return'<div class="clubhouse-empty"><strong>Receipts are still being written</strong><p>Check the Matchups tab for this week’s scores and conversations.</p></div>';
 const pickem=(model.pickem||[]).filter(row=>Number(row.rank)===1),book=model.sportsbook?.mostProfitable;
 return `<div class="clubhouse-recap-grid">${disclosure("clubhouse-results","View fantasy results",`${model.games.length} final matchups`, `<section class="clubhouse-recap-block"><h3>Fantasy results</h3><div class="clubhouse-result-list">${model.games.map(g=>`<article><div><span>${esc(g.left.name)}</span><b>${g.left.score?.toFixed(2)??'—'}</b></div><div><span>${esc(g.right.name)}</span><b>${g.right.score?.toFixed(2)??'—'}</b></div></article>`).join('')}</div></section>`)}<div class="clubhouse-recap-extras"><section class="clubhouse-recap-block"><h3>Pick’em winner</h3>${pickem.length?pickem.map(row=>`<strong>${esc(model.members.find(m=>String(m.id)===String(row.member_id))?.display_name||'Member')}</strong><p>${Number(row.correct)} correct picks</p>`).join(''):'<p class="muted">No graded Pick’em cards this week.</p>'}</section><section class="clubhouse-recap-block"><h3>Sportsbook standout</h3>${model.sportsbook?.available&&book?`<strong>${esc(book.display_name||book.team_name||'Member')}</strong><p class="clubhouse-recap-net">${Number(book.net)>0?'+':''}${Number(book.net).toLocaleString()} SIN net</p>`:'<p class="muted">No settled tickets in this recap window.</p>'}</section><section class="clubhouse-recap-block"><h3>Best of the Wall</h3><div class="clubhouse-wall-receipts">${(model.wall||[]).map(post=>`<a href="#/wall?post=${post.id}"><span>${esc(post.body||'Photo post')}</span><small>${Number(post.reactions)} reactions · ${Number(post.replies)} replies</small></a>`).join('')||'<p class="muted">No Wall highlights in this recap window.</p>'}</div><a class="clubhouse-text-link" href="#/wall">Go to the Wall →</a></section></div></div>`;
}
