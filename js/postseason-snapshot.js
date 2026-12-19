// The Home bracket must not wait for player rankings, projections or trade data.
import {db} from './supabase.js';
import {sleeper} from './sleeper.js';
import {fantasySeasonPhase} from './fantasy-season-phase.js';
import {currentAnalyzerRoster} from './analyzer-league-context.js';
import {normalizeRace} from './playoff-race-model.js';
import {buildPostseason} from './postseason-model.js';
import {loadWeeklyRosters} from './weekly-clubhouse-data.js';
let cached=null,pending=null,epoch=0;
export function postseasonWeek(state){
 const context=state?.seasonContext;
 if(context&&!context.competitionActive)return context.key==='results'&&Number(context.resultSeason)>0&&Number(context.resultSeason)===Number(context.leagueSeason)?18:null;
 const phase=fantasySeasonPhase(state?.currentWeek);
 return phase.playoffs||phase.key==='complete'?phase.week:null;
}
export async function loadPostseasonSnapshot({state,league:stored=null,members=[],force=false}={}){
 const week=postseasonWeek(state);if(!week)return null;
 if(!stored?.sleeper_league_id){const result=await db().from('sleeper_leagues').select('sleeper_league_id,season').order('season',{ascending:false}).limit(1);if(result.error)throw result.error;stored=result.data?.[0];}
 const leagueId=String(stored?.sleeper_league_id||''),season=Number(stored?.season),expected=Number(state?.seasonContext?.leagueSeason||state?.season);
 if(!leagueId||season!==expected)throw Error('Current-season playoff league unavailable.');
 const key=`${leagueId}:${season}:${week}`,request=epoch;
 let raw;
 if(!force&&cached?.key===key&&Date.now()-cached.at<30000)raw=cached.raw;
 else if(pending?.key===key)raw=await pending.promise;
 else{
  const promise=(async()=>{
   const [league,rosters,users,reads]=await Promise.all([
    sleeper.league(leagueId),sleeper.rosters(leagueId),sleeper.users(leagueId).catch(()=>[]),
    Promise.allSettled([sleeper.winnersBracket(leagueId),sleeper.losersBracket(leagueId),...Array.from({length:Math.min(3,week-14)},(_,i)=>15+i).map(w=>loadWeeklyRosters(leagueId,w,{maxAgeMs:force||w===week?0:600000}).then(rows=>({week:w,rows})))])
   ]);
   if(!league||String(league.league_id)!==leagueId||Number(league.season)!==season||!Array.isArray(rosters)||!rosters.length)throw Error('Could not verify current-season playoff rosters.');
   const result={league,rosters,users:Array.isArray(users)?users:[],winners:reads[0].status==='fulfilled'?reads[0].value:null,losers:reads[1].status==='fulfilled'?reads[1].value:null,slates:reads.slice(2).filter(r=>r.status==='fulfilled').map(r=>r.value),checkedAt:Date.now()};
   if(request===epoch)cached={key,raw:result,at:Date.now()};return result;
  })();pending={key,promise};try{raw=await promise}finally{if(pending?.promise===promise)pending=null}
 }
 // Decorate each caller's member preference instead of caching their identity.
 const teams=raw.rosters.map(r=>currentAnalyzerRoster({...r,id:String(r.roster_id),sleeper_user_id:r.owner_id},members.find(m=>String(m.sleeper_user_id)===String(r.owner_id)),raw.users));
 const input=normalizeRace({teams,league:raw.league,rosters:raw.rosters}),order=[...input.teams].sort((a,b)=>(2*b.wins+b.ties)-(2*a.wins+a.ties)||b.points-a.points||a.rosterId.localeCompare(b.rosterId));
 const seeded=input.teams.map(t=>({...t,currentSeed:order.findIndex(r=>r.id===t.id)+1}));
 const postseason=buildPostseason({week,teams:seeded,winners:raw.winners,losers:raw.losers,slates:raw.slates});
 return {...input,week,rows:postseason.rows,postseason,berths:input.rules.berths,firstGames:[],checkedAt:raw.checkedAt,leagueId};
}
export function clearPostseasonSnapshot(){epoch++;cached=pending=null;}
for(const name of ['dfl:quick-sync-complete','dfl:trade-complete'])globalThis.addEventListener?.(name,clearPostseasonSnapshot);
