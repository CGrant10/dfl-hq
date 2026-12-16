import {sleeper} from './sleeper.js';
import {normalizeRace,raceRules} from './playoff-race-model.js';
import {fantasySeasonPhase} from './fantasy-season-phase.js';
import {buildPostseason} from './postseason-model.js';
import {loadWeeklyRosters} from './weekly-clubhouse-data.js';
let cache=null,pending=null,epoch=0;
export function runRaceWorker(input,{signal,options,type}={}){
 return new Promise((resolve,reject)=>{
  let worker,timer;const stop=()=>{clearTimeout(timer);worker?.terminate();signal?.removeEventListener('abort',abort)};
  const abort=()=>{stop();reject(new DOMException('Race closed','AbortError'))};
  if(signal?.aborted){abort();return}
  try{worker=new Worker(new URL('./workers/playoff-race.js',import.meta.url));timer=setTimeout(()=>{stop();reject(Error('Playoff calculation timed out. Try again.'))},30000);signal?.addEventListener('abort',abort,{once:true});worker.onmessage=({data})=>{stop();data.error?reject(Error(data.error)):resolve(data.race)};worker.onerror=()=>{stop();reject(Error('Playoff model unavailable. Try again.'))};worker.postMessage({id:1,input,options,type})}catch(error){stop();reject(error)}
 });
}
export async function loadPlayoffRace(analysis,{weekly=null,force=false,signal}={}){
 const leagueId=analysis?.league?.sleeper_league_id;if(!leagueId)throw Error('The current Sleeper league is unavailable.');
 const context=analysis.seasonContext;
 if(context&&!context.competitionActive&&Number(context.resultSeason)!==Number(analysis.projectionSeason))throw Error('The playoff race opens with the regular season.');
 const requestedWeek=context&&!context.competitionActive?18:Number(analysis.liveWeek)||Number(weekly?.week),phase=fantasySeasonPhase(requestedWeek);
 const key=String(leagueId)+':'+analysis.projectionSeason+':'+requestedWeek+':'+JSON.stringify((weekly?.teams||[]).map(t=>[t.sleeper_user_id,t.projection]));
 if(!force&&cache?.key===key&&Date.now()-cache.at<60000)return cache.value;
 if(!force&&pending?.key===key)return pending.promise;
 const request=++epoch;
 const promise=(async()=>{
  const [league,rosters]=await Promise.all([sleeper.league(leagueId),sleeper.rosters(leagueId)]);
  if(!league||!Array.isArray(rosters)||Number(league.season)!==Number(analysis.projectionSeason))throw Error('Could not verify current-season Sleeper standings.');
  const rules=raceRules(league),completed=Math.min(rules.weeks,Number(league.settings?.last_scored_leg)||0),slates=[];
  if(phase.playoffs||phase.key==='complete'){
   const reads=await Promise.allSettled([sleeper.winnersBracket(leagueId),sleeper.losersBracket(leagueId),...Array.from({length:phase.round},(_,i)=>15+i).map(w=>loadWeeklyRosters(leagueId,w,{maxAgeMs:w===requestedWeek?(force?0:15000):600000}).then(rows=>({week:w,rows})))]);
   if(request!==epoch)throw new DOMException('Race replaced','AbortError');
   const input=normalizeRace({teams:analysis.teams,league,rosters}),order=[...input.teams].sort((a,b)=>(2*b.wins+b.ties)-(2*a.wins+a.ties)||b.points-a.points||a.rosterId.localeCompare(b.rosterId));
   const teams=input.teams.map(t=>({...t,currentSeed:order.findIndex(r=>r.id===t.id)+1}));
   const postseason=buildPostseason({week:requestedWeek,teams,winners:reads[0].status==='fulfilled'?reads[0].value:null,losers:reads[1].status==='fulfilled'?reads[1].value:null,slates:reads.slice(2).filter(r=>r.status==='fulfilled').map(r=>r.value)});
   const race={...input,week:requestedWeek,rows:postseason.rows,berths:rules.berths,postseason,firstGames:[],checkedAt:Date.now(),leagueId:String(leagueId)};
   cache={key,at:Date.now(),value:race};return race;
  }
  // Bound request concurrency during early-season use; all reads are public.
  for(let week=completed+1;week<=rules.weeks;week+=4){const batch=await Promise.all(Array.from({length:Math.min(4,rules.weeks-week+1)},(_,i)=>week+i).map(async w=>({week:w,rows:await sleeper.matchups(leagueId,w).catch(()=>[])})));slates.push(...batch)}
  const input=normalizeRace({teams:analysis.teams,league,rosters,slates,weekly:Number(weekly?.week)===completed+1?weekly.teams:[]});
  if(request!==epoch)throw new DOMException('Race replaced','AbortError');
  const fingerprint=JSON.stringify({teams:input.teams.map(({identity,...t})=>t),games:input.games,rules:input.rules,completed:input.completed});
  const decorate=race=>({...race,rows:race.rows.map(row=>{const team=input.teams.find(t=>t.id===row.id);return {...row,identity:team?.identity||null,sleeper_team_image:team?.sleeper_team_image||null,sleeper_profile_image:team?.sleeper_profile_image||null}})});
  if(cache?.fingerprint===fingerprint){const race=decorate({...cache.value,checkedAt:Date.now()});cache={...cache,key,at:Date.now(),value:race};return race}
  const computation={...input,teams:input.teams.map(({identity,...team})=>team)};
  const computed=await runRaceWorker(computation);if(request!==epoch)throw new DOMException('Race replaced','AbortError');
  const race=decorate(computed);race.checkedAt=Date.now();race.leagueId=String(leagueId);cache={key,fingerprint,at:Date.now(),value:race};return race;
 })();pending={key,promise};try{return await promise}finally{if(pending?.promise===promise)pending=null}
}
export function clearPlayoffRaceCache(){cache=null;pending=null;epoch++}
for(const name of ['dfl:quick-sync-complete','dfl:trade-complete'])globalThis.addEventListener?.(name,clearPlayoffRaceCache);

export function playoffStakes(race,analysis,buildLeagueStakes,fixtures=[]){
 const projections=new Map(race.rows.map(row=>[row.id,{playoffOdds:row.playoffOdds,seed:row.averageSeed,wins:Math.round(row.projectedWins??row.wins),losses:Math.max(0,race.rules.weeks-Math.round(row.projectedWins??row.wins)-row.ties),ties:row.ties}]));
 const standings=race.rows.map(r=>({season:race.season,sleeper_user_id:r.sleeperUserId,wins:r.wins,losses:r.losses,ties:r.ties,points_for:r.points,rank:r.currentSeed}));
 const stakes=buildLeagueStakes({teams:analysis.teams,standings,projections,fixtures,season:race.season,week:race.week,playoffTeams:race.berths});
 for(const row of stakes.rows){const current=race.rows.find(r=>r.id===row.id);Object.assign(row,{status:current.status,remaining:current.remaining,playoffOdds:current.playoffOdds,winsNeeded:current.paths.find(p=>p.guaranteed)?.wins??current.paths.find(p=>p.possible)?.wins??null,racePath:{guaranteed:current.paths.find(p=>p.guaranteed)?.wins??null,possible:current.paths.find(p=>p.possible)?.wins??null,currentSeed:current.currentSeed}})}
 stakes.cutline=stakes.rows.find(r=>r.rank===race.berths)||null;return {stakes,projections};
}
