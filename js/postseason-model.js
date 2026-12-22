import {fantasySeasonPhase} from './fantasy-season-phase.js';

const id=value=>value!=null&&/^\d+$/.test(String(value))&&Number(value)>0?String(value):null;
const score=value=>value!=null&&value!==''&&Number.isFinite(Number(value))?Number(value):null;
function officialResult(rows,game,side,seen=new Set()){
 if(!game||seen.has(game))return null;const chain=new Set([...seen,game]);
 const slots=['t1','t2'].map(key=>{
  if(id(game[key]))return id(game[key]);const ref=game[key+'_from'],which=ref?.w!=null?'w':ref?.l!=null?'l':null;
  return which?officialResult(rows,rows.find(g=>Number(g.m)===Number(ref[which])),which,chain):null;
 });
 const w=id(game.w),l=id(game.l);
 return slots.every(Boolean)&&w&&l&&w!==l&&slots.includes(w)&&slots.includes(l)?id(game[side]):null;
}

// Placement games share the winners endpoint. Only ancestors of the p:1 final
// belong to the title path; losing a quarterfinal cannot keep a team alive.
function titlePath(rows){
 const final=rows.find(g=>Number(g.p)===1),set=new Set();
 if(!final)return set;
 function visit(g){if(!g||set.has(Number(g.m)))return;set.add(Number(g.m));for(const side of ['t1','t2']){const source=g[side+'_from'];if(source?.w!=null)visit(rows.find(r=>Number(r.m)===Number(source.w)));}}
 visit(final);return set;
}
export function buildPostseason({week,teams=[],winners=null,losers=null,slates=[]}={}){
 const phase=fantasySeasonPhase(week),byRoster=new Map(teams.map(t=>[String(t.rosterId),t]));
 const titleRows=Array.isArray(winners)?winners:[],bowlRows=Array.isArray(losers)?losers:[],path=titlePath(titleRows);
 const make=(rows,bracket)=>rows.filter(g=>Number.isInteger(Number(g.r))&&Number(g.r)>0&&id(g.m)).map(g=>{
  const slot=side=>{
   let roster=id(g[side]);const ref=g[side+'_from'];
   const source=ref?.w!=null?'w':ref?.l!=null?'l':null;
   if(!roster&&source){const previous=rows.find(r=>Number(r.m)===Number(ref[source]));roster=officialResult(rows,previous,source);}
   return {fromWinner:source==='w'?Number(ref.w):null,rosterId:roster,team:byRoster.get(roster)||null,placeholder:source?`${source==='w'?'Winner':'Loser'} of game ${ref[source]}`:'Awaiting Sleeper'};
  };
  const sides=[slot('t1'),slot('t2')],round=Number(g.r),gameWeek=14+round,raw=slates.find(s=>Number(s.week)===gameWeek)?.rows||[];
  const scoreRows=sides.map(s=>raw.find(r=>String(r.roster_id)===s.rosterId));
  const paired=scoreRows.every(Boolean)&&scoreRows[0].matchup_id!=null&&String(scoreRows[0].matchup_id)===String(scoreRows[1].matchup_id);
  sides.forEach((s,i)=>s.points=paired?score(scoreRows[i].custom_points??scoreRows[i].points):null);
  const winner=id(g.w),loser=id(g.l),validResult=winner&&loser&&winner!==loser&&sides.every(s=>s.rosterId)&&sides.some(s=>s.rosterId===winner)&&sides.some(s=>s.rosterId===loser);
  return {id:`${bracket}:${g.m}`,match:Number(g.m),matchupId:paired?String(scoreRows[0].matchup_id):null,round,week:gameWeek,bracket,title:bracket==='title'&&path.has(Number(g.m)),place:Number(g.p)||null,sides,winner:validResult?winner:null,loser:validResult?loser:null,decided:!!validResult};
 });
 const games=[...make(titleRows,'title'),...make(bowlRows,'bowl')],titleGames=games.filter(g=>g.title),contenders=new Set(titleGames.flatMap(g=>g.sides.map(s=>s.rosterId)).filter(Boolean));
 const final=titleGames.find(g=>g.place===1),bowlFinal=games.find(g=>g.bracket==='bowl'&&g.place===1);
 const champion=final?.decided&&final.week<=week?final.winner:null,chipEater=bowlFinal?.decided&&bowlFinal.week<=week?bowlFinal.winner:null;
 const rows=teams.map(team=>{
  const roster=String(team.rosterId),lost=titleGames.find(g=>g.week<=week&&g.loser===roster),advanced=titleGames.filter(g=>g.week<=week&&g.winner===roster).sort((a,b)=>b.round-a.round)[0];
  const current=games.find(g=>g.week===week&&g.sides.some(s=>s.rosterId===roster)),inBowl=games.some(g=>g.bracket==='bowl'&&g.sides.some(s=>s.rosterId===roster));
  const bye=phase.round===1&&contenders.has(roster)&&!current&&titleGames.some(g=>g.week>week&&g.sides.some(s=>s.rosterId===roster));
  const status=champion===roster?'champion':lost?'eliminated':bye?'bye':contenders.has(roster)?advanced?.week===week?'advanced':'contender':inBowl?'bowl':'pending';
  return {...team,postseasonStatus:status,currentGame:current||null,lastAdvance:advanced||null,chipEater:chipEater===roster};
 });
 return {phase,games,rows,champion,chipEater,titleAvailable:Array.isArray(winners)&&titleGames.length>0,bowlAvailable:Array.isArray(losers),remaining:rows.filter(r=>['contender','advanced','bye'].includes(r.postseasonStatus)).length};
}
export function postseasonBroadcast(race){
 const post=race?.postseason;if(!post)return null;const phase=post.phase,champion=post.rows.find(r=>String(r.rosterId)===post.champion);
 return {id:`postseason:${race.season}:${race.week}`,source:'auto',pinned:true,generator:'postseason',fantasyWeek:race.week,kind:'playoffs',treatment:champion?'champion':'stat',temporal:champion?'final':'upcoming',priority:900,dwell:3500,kicker:`${race.season} · ${phase.label.toUpperCase()}`,headline:champion?champion.name:phase.roundLabel,figure:champion?null:post.titleAvailable?post.remaining:null,figureLabel:'Title contenders',subtitle:champion?'League champion':post.titleAvailable?phase.championship?'One win. The whole fucking league.':'The bracket is live. Earn the next round.':'Sleeper bracket pending',href:'#/stakes'};
}
