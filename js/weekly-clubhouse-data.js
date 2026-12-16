import {db} from './supabase.js';
import {sleeper,loadPlayers} from './sleeper.js';
import {loadMemberDirectory} from './members.js';
import {buildWeeklyClubhouse} from './weekly-clubhouse-model.js';
import {fantasySeasonPhase} from './fantasy-season-phase.js';
import {reconcilePostseasonMatchups} from './postseason-matchups.js';
const cache=new Map();
export async function loadWeeklyRosters(leagueId,week,{maxAgeMs=600000}={}){
 if(!leagueId)return[];const key=`${leagueId}:${week}`,hit=cache.get(key);if(hit&&(hit.pending||Date.now()-hit.at<maxAgeMs))return hit.value;
 const entry={at:0,pending:true,value:null};
 entry.value=Promise.resolve().then(()=>sleeper.matchups(leagueId,week)).then(rows=>{if(!Array.isArray(rows)||!rows.length)throw Error('Weekly roster data unavailable');entry.at=Date.now();return rows}).catch(error=>{if(cache.get(key)===entry)cache.delete(key);throw error}).finally(()=>{entry.pending=false});cache.set(key,entry);return entry.value;
}
const briefCache=new Map();let briefEpoch=0;
function loadBrief(key,read,{force=false}={}){
 const hit=briefCache.get(key);if(hit&&(hit.pending||!force&&Date.now()-hit.at<30000))return hit.value;
 const epoch=briefEpoch,entry={at:Date.now(),pending:true,value:null};
 entry.value=Promise.resolve().then(read).catch(error=>{if(briefCache.get(key)===entry)briefCache.delete(key);throw error}).finally(()=>{entry.pending=false;if(epoch!==briefEpoch&&briefCache.get(key)===entry)briefCache.delete(key)});
 briefCache.set(key,entry);return entry.value;
}
export function clearClubhouseBriefCache(){briefEpoch++;briefCache.clear()}
globalThis.addEventListener?.('dfl:quick-sync-complete',clearClubhouseBriefCache);
export function loadClubhouseIndex(options={}){return loadBrief('index',async()=>{const{data,error}=await db().rpc('clubhouse_week_index');if(error)throw error;return data||[]},options)}
export function loadClubhouseWeek(season,week,options={}){return loadBrief(`week:${season}:${week}`,async()=>{const{data,error}=await db().rpc('clubhouse_week_data',{p_season:season,p_week:week});if(error)throw error;if(!data?.games?.length)throw Error('This week has not been synced yet.');if(fantasySeasonPhase(week).playoffs){const[rows,rosters]=await Promise.all([loadWeeklyRosters(data.leagueId,week,{maxAgeMs:options.force?0:15000}),sleeper.rosters(data.leagueId)]);return reconcilePostseasonMatchups(data,rows,rosters);}return data},options).then(data=>({...data,voteClosed:Date.now()>=Date.parse(data.voteClosesAt)}))}
export async function enrichClubhouseWeek(data,members){
 const results=await Promise.allSettled([loadWeeklyRosters(data.leagueId,data.week),loadPlayers()]);
 const raw=results[0].status==='fulfilled'?results[0].value:[],players=results[1].status==='fulfilled'?results[1].value:{};
 return{...buildWeeklyClubhouse(data,members,raw,players),rawRosters:raw,playerDirectory:players};
}
export async function loadMemberWeeklyAwards(season,memberId){
 const[{data,error},members,players]=await Promise.all([db().rpc('clubhouse_award_archive',{p_season:season}),loadMemberDirectory(),loadPlayers().catch(()=>({}))]);if(error)throw error;
 const weeks=[...new Set((data.games||[]).map(g=>g.week))].sort((a,b)=>b-a),results=new Map();let cursor=0;
 await Promise.all(Array.from({length:Math.min(3,weeks.length)},async()=>{while(cursor<weeks.length){const week=weeks[cursor++];try{results.set(week,await loadWeeklyRosters(data.leagueId,week))}catch{results.set(week,[])}}}));
 const awards=[];for(const week of weeks){const model=buildWeeklyClubhouse({season,week,completed:true,voteOpen:!(data.closedWeeks||[]).includes(week),games:data.games.filter(g=>g.week===week),votes:data.votes.filter(v=>v.week===week)},members,results.get(week),players);for(const award of model.awards){const mine=award.winners.filter(w=>String(w.memberId)===String(memberId));if(mine.length)awards.push({...award,week,winners:mine})}}
 return{awards,unavailable:weeks.filter(w=>!results.get(w)?.length).length};
}
