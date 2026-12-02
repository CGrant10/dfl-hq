// Probabilities use scored schedule simulations. Certainty uses a separate,
// exhaustive record tree, including ties and unfavorable future PF tiebreaks.
const n=v=>Number.isFinite(Number(v))?Number(v):0;
const id=v=>String(v??'');
export function raceRules(league={}){
 const s=league.settings||{},start=n(s.playoff_week_start);
 return {berths:n(s.playoff_teams)||n(league.playoff_teams)||8,weeks:start>1?start-1:14,
  verified:start>1&&Number.isInteger(start)&&n(s.playoff_teams)>0,divisions:n(s.divisions),median:!!n(s.league_average_match),seedType:n(s.playoff_seed_type),roundType:n(s.playoff_round_type),
  tradesOpen:!n(s.disable_trades)&&(n(s.trade_deadline)===0||n(s.trade_deadline)>=n(s.leg||1)),
  noTradeDeadline:n(s.trade_deadline)===0||n(s.trade_deadline)>=99};
}
export function normalizeRace({teams=[],rosters=[],league={},slates=[],weekly=[]}={}){
 const rules=raceRules(league),completed=Math.min(rules.weeks,n(league.settings?.last_scored_leg));
 const rows=teams.map(team=>{
  const roster=rosters.find(r=>id(r.roster_id)===id(team.roster_id??team.id)),s=roster?.settings||{};
  return {id:id(team.id),rosterId:id(team.roster_id??team.id),sleeperUserId:id(roster?.owner_id||team.sleeper_user_id),name:team.team_name||team.ownerName||'Unnamed team',identity:team.identity||null,sleeper_team_image:team.sleeper_team_image||null,sleeper_profile_image:team.sleeper_profile_image||null,
   wins:n(s.wins),losses:n(s.losses),ties:n(s.ties),points:n(s.fpts)+n(s.fpts_decimal)/100,
   mean:Math.max(1,n(team.lineup?.weeklyPoints)||n(s.fpts)/Math.max(1,n(s.wins)+n(s.losses)+n(s.ties))||110)};
 });
 const byRoster=new Map(rows.map((r,i)=>[r.rosterId,i]));let complete=rows.length>=2&&rosters.length===rows.length;
 complete &&=rules.verified&&rows.every(r=>r.wins+r.losses+r.ties===completed)&&!rules.median&&!rules.divisions&&rules.seedType===0;
 const games=[];
 for(let week=completed+1;week<=rules.weeks;week++){
  const slate=slates.find(s=>s.week===week),groups=new Map(),seen=new Set();
  for(const row of slate?.rows||[]){if(row.matchup_id==null)continue;const k=id(row.matchup_id);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(row)}
  for(const pair of groups.values()){
   if(pair.length!==2){complete=false;continue}const [a,b]=pair.map(r=>byRoster.get(id(r.roster_id)));
   if(a==null||b==null||a===b||seen.has(a)||seen.has(b)){complete=false;continue}seen.add(a);seen.add(b);
   const mean=i=>week===completed+1?n(weekly.find(t=>id(t.sleeper_user_id)===rows[i].sleeperUserId)?.projection)||rows[i].mean:rows[i].mean;
   games.push({id:`${week}:${[rows[a].id,rows[b].id].sort().join(':')}`,week,a,b,meanA:mean(a),meanB:mean(b)});
  }
  if(seen.size!==rows.length)complete=false;
 }
 // Input order is preserved so game indices remain stable.
 return {teams:rows,games,rules,completed,season:n(league.season),complete,week:Math.min(rules.weeks+1,completed+1)};
}
function randomFor(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function hash(value){let h=2166136261;for(const c of JSON.stringify(value)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
const sample=(random,mean)=>Math.max(0,mean+22.9*Math.sqrt(-2*Math.log(Math.max(random(),1e-9)))*Math.cos(2*Math.PI*random()));
const units=t=>2*t.wins+t.ties;
function rankRanges(scores){return scores.map((score,i)=>({best:1+scores.filter((x,j)=>j!==i&&x>score).length,worst:1+scores.filter((x,j)=>j!==i&&x>=score).length}))}
const base3=(code,k)=>Math.floor(code/3**k)%3;
export function scenarioCertificates(truth,games,teamIndex,{limit=3}={}){
 if(!truth.length||truth.every(Boolean)||!truth.some(Boolean))return [];
 const found=[],patterns=[];
 const visit=(i,terms)=>{if(i===games.length){if(terms.length)patterns.push(terms);return}visit(i+1,terms);for(let result=0;result<3;result++)visit(i+1,[...terms,{game:i,result}])};
 visit(0,[]);patterns.sort((a,b)=>a.length-b.length||Number(!a.some(t=>games[t.game].a===teamIndex||games[t.game].b===teamIndex))-Number(!b.some(t=>games[t.game].a===teamIndex||games[t.game].b===teamIndex)));
 for(const terms of patterns){
  if(found.some(old=>old.every(t=>terms.some(x=>x.game===t.game&&x.result===t.result))))continue;
  let ok=true;for(let code=0;code<truth.length;code++){if(terms.every(t=>base3(code,t.game)===t.result)&&!truth[code]){ok=false;break}}
  if(ok){found.push(terms);if(found.length===limit)break}
 }
 return found;
}
// Score draws retain a coherent points-for tiebreak when a result is forced.
// Equal-variance normal scores have independent mean and difference terms.
function normal(random){return Math.sqrt(-2*Math.log(Math.max(random(),1e-12)))*Math.cos(2*Math.PI*random())}
function cdf(x){const a=Math.abs(x),t=1/(1+.2316419*a),p=Math.exp(-a*a/2)/Math.sqrt(2*Math.PI)*t*(.319381530+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x<0?p:1-p}
function inverseNormal(p){
 // Bisection is used only for selected outcomes, in the background worker.
 let low=-9,high=9;for(let i=0;i<42;i++){const mid=(low+high)/2;if(cdf(mid)<p)low=mid;else high=mid}return (low+high)/2;
}
export function conditionedScores(random,meanA,meanB,result){
 const mean=(meanA+meanB)/2+22.9/Math.SQRT2*normal(random);
 if(result===2){const score=Math.round(Math.max(0,mean)*100)/100;return [score,score]}
 const delta=meanA-meanB,sd=22.9*Math.SQRT2,cut=cdf(-delta/sd),u=random();
 const p=result===0?cut+(1-cut)*u:cut*u;
 const d=delta+sd*inverseNormal(Math.min(1-1e-12,Math.max(1e-12,p)));
 let a=Math.round(Math.max(0,mean+d/2)*100)/100,b=Math.round(Math.max(0,mean-d/2)*100)/100;
 if(result===0&&a<=b)a=b+.01;if(result===1&&b<=a)b=a+.01;
 return [a,b];
}
export function validRacePicks(input,picks={}){
 const count=(input.firstGames||input.games.filter(g=>g.week===input.week)).length;
 return Object.entries(picks).every(([game,result])=>Number.isInteger(Number(game))&&Number(game)>=0&&Number(game)<count&&Number.isInteger(Number(result))&&Number(result)>=0&&Number(result)<=2);
}
export function simulatePlayoffOutcomes(input,{runs=6000,picks={}}={}){
 if(!validRacePicks(input,picks))throw Error('Invalid scenario results');
 if(!Number.isInteger(runs)||runs<1||runs>50000)throw Error('Invalid simulation count');
 const {teams,games,rules,complete}=input,count=teams.length,berths=Math.min(rules.berths,count),firstGames=games.filter(g=>g.week===input.week),prefixCount=3**firstGames.length,base=teams.map(units);
 const random=randomFor(hash({teams:teams.map(t=>({id:t.id,wins:t.wins,losses:t.losses,ties:t.ties,points:t.points,mean:t.mean})),games,rules:{berths,weeks:rules.weeks}}));
 const stats=teams.map(()=>({make:0,seed:0,wins:0,seeds:Array(count).fill(0),winN:0,winMake:0,loseN:0,loseMake:0,paths:[]}));
 const prefixes=Array.from({length:prefixCount},()=>({n:0,make:Array(count).fill(0)}));
 const simulation={count,runs:complete?runs:0,picks:{...picks},orders:new Uint16Array(complete?runs*count:0),codes:new Uint32Array(complete?runs:0),wins:new Uint8Array(complete?runs*count:0),ties:new Uint8Array(complete?runs*count:0)};
 if(complete)for(let run=0;run<runs;run++){
  const scores=base.slice(),points=teams.map(t=>t.points),addWins=Array(count).fill(0),addTies=Array(count).fill(0);let code=0;const currentResult=Array(count).fill(null);
  for(const game of games){const k=firstGames.indexOf(game),forced=k>=0?picks[k]:undefined;
   const [a,b]=forced==null?[Math.round(sample(random,game.meanA)*100)/100,Math.round(sample(random,game.meanB)*100)/100]:conditionedScores(random,game.meanA,game.meanB,Number(forced)),result=a>b?0:b>a?1:2;
   points[game.a]+=a;points[game.b]+=b;scores[game.a]+=result===0?2:result===2?1:0;scores[game.b]+=result===1?2:result===2?1:0;
   if(result!==2)addWins[result===0?game.a:game.b]++;else{addTies[game.a]++;addTies[game.b]++}
   if(k>=0){code+=result*3**k;currentResult[game.a]=result===0?'win':result===1?'loss':'tie';currentResult[game.b]=result===1?'win':result===0?'loss':'tie'}
  }
  const order=teams.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]||points[b]-points[a]||a-b),prefix=prefixes[code];prefix.n++;simulation.codes[run]=code;
  order.forEach((i,seed)=>{const offset=run*count;simulation.orders[offset+seed]=i;simulation.wins[offset+i]=addWins[i];simulation.ties[offset+i]=addTies[i]});
  order.forEach((i,seed)=>{const s=stats[i],make=seed<berths;s.make+=+make;s.seed+=seed+1;s.wins+=addWins[i];s.seeds[seed]++;prefix.make[i]+=+make;if(currentResult[i]==='win'){s.winN++;s.winMake+=+make}if(currentResult[i]==='loss'){s.loseN++;s.loseMake+=+make}
   const bin=s.paths[addWins[i]]||={n:0,make:0};bin.n++;bin.make+=+make;
  });
 }
 return {stats,prefixes,simulation};
}
export function buildPlayoffRace(input,{runs=6000,exactLimit=12}={}){
 const {teams,games,rules,complete}=input,count=teams.length,berths=Math.min(rules.berths,count);
 const firstGames=games.filter(g=>g.week===input.week),prefixCount=3**firstGames.length;
 const base=teams.map(units);
 const {stats,prefixes,simulation}=simulatePlayoffOutcomes(input,{runs});
 const exact=complete&&games.length<=exactLimit;
 const proofs=teams.map(()=>({possible:false,miss:false,best:count,worst:1,clinch:Array(prefixCount).fill(true),out:Array(prefixCount).fill(true),seedBest:Array(prefixCount).fill(count+1),seedWorst:Array(prefixCount).fill(0),paths:[]}));
 if(exact){
  const scores=base.slice(),wins=Array(count).fill(0),draws=Array(count).fill(0);
  const walk=(g,code)=>{
   if(g===games.length){
    rankRanges(scores).forEach((rank,i)=>{
     const p=proofs[i],qualify=rank.best<=berths,miss=rank.worst>berths;p.possible ||=qualify;p.miss ||=miss;p.best=Math.min(p.best,rank.best);p.worst=Math.max(p.worst,rank.worst);p.clinch[code]&&=!miss;p.out[code]&&=!qualify;p.seedBest[code]=Math.min(p.seedBest[code],rank.best);p.seedWorst[code]=Math.max(p.seedWorst[code],rank.worst);
     if(!draws[i]){const bin=p.paths[wins[i]]||={possible:false,miss:false,best:count,worst:1};bin.possible ||=qualify;bin.miss ||=miss;bin.best=Math.min(bin.best,rank.best);bin.worst=Math.max(bin.worst,rank.worst)}
    });return;
   }
   const game=games[g],k=firstGames.indexOf(game),power=k<0?0:3**k;
   for(let result=0;result<3;result++){
    const a=result===0?2:result===1?0:1,b=2-a;scores[game.a]+=a;scores[game.b]+=b;
    if(result===2){draws[game.a]++;draws[game.b]++}else wins[result===0?game.a:game.b]++;
    walk(g+1,code+result*power);
    scores[game.a]-=a;scores[game.b]-=b;if(result===2){draws[game.a]--;draws[game.b]--}else wins[result===0?game.a:game.b]--;
   }
  };walk(0,0);
 }else{
  const remaining=Math.max(0,rules.weeks-input.completed);
  proofs.forEach((p,i)=>{p.possible=base.filter((x,j)=>j!==i&&x>base[i]+2*remaining).length<berths;p.miss=base.filter((x,j)=>j!==i&&x+2*remaining>=base[i]).length>=berths;p.clinch=[];p.out=[]});
 }
 const ranked=teams.map((t,i)=>i).sort((a,b)=>base[b]-base[a]||teams[b].points-teams[a].points||a-b);
 const rows=teams.map((team,i)=>{
  const s=stats[i],p=proofs[i],status=!complete?'unverified':!p.miss?'clinched':!p.possible?'eliminated':'alive';
  const remaining=Math.max(0,rules.weeks-input.completed),currentSeed=ranked.indexOf(i)+1;
  return {...team,index:i,currentSeed,remaining,berths,status,playoffOdds:!complete?null:status==='clinched'?1:status==='eliminated'?0:s.make/runs,averageSeed:complete?s.seed/runs:null,
   winOdds:complete&&s.winN>=30?s.winMake/s.winN:null,lossOdds:complete&&s.loseN>=30?s.loseMake/s.loseN:null,
   projectedWins:complete?team.wins+s.wins/runs:null,seeds:s.seeds.map(n=>n/runs),bestSeed:exact?p.best:null,worstSeed:exact?p.worst:null,
   paths:Array.from({length:remaining+1},(_,wins)=>({wins,odds:s.paths[wins]?.n>=30?s.paths[wins].make/s.paths[wins].n:null,possible:exact?p.paths[wins]?.possible??false:null,guaranteed:exact&&p.paths[wins]?!p.paths[wins].miss:null})),
   clinch:exact&&status==='alive'?scenarioCertificates(p.clinch,firstGames,i):[],elimination:exact&&status==='alive'?scenarioCertificates(p.out,firstGames,i):[],
   canClinchThisWeek:exact&&p.clinch.some(Boolean),canEliminateThisWeek:exact&&p.out.some(Boolean)};
 });
 // With no games left the known final PF order decides all non-identical ties.
 if(complete&&!games.length)for(const row of rows){
  const better=teams.filter(t=>units(t)>units(row)||units(t)===units(row)&&t.points>row.points).length;
  const equal=teams.filter(t=>units(t)===units(row)&&t.points===row.points).length;
  row.bestSeed=better+1;row.worstSeed=better+equal;row.averageSeed=(row.bestSeed+row.worstSeed)/2;
  row.status=row.worstSeed<=berths?'clinched':row.bestSeed>berths?'eliminated':'alive';
  row.playoffOdds=row.status==='clinched'?1:row.status==='eliminated'?0:null;
 }
 return {...input,rows,firstGames,exact,prefixes,proofs:exact?proofs.map(p=>({clinch:p.clinch,out:p.out,seedBest:p.seedBest,seedWorst:p.seedWorst})):null,simulation,runs,berths};
}
export function conditionedRace(race,index,picks={}){
 const valid=Object.entries(picks).every(([game,result])=>Number.isInteger(Number(game))&&Number(game)>=0&&Number(game)<race.firstGames.length&&Number.isInteger(Number(result))&&Number(result)>=0&&Number(result)<=2);
 if(!valid)return {odds:null,samples:0,clinched:false,eliminated:false};
 const matching=race.prefixes.map((p,code)=>({p,code})).filter(({code})=>Object.entries(picks).every(([game,result])=>base3(code,Number(game))===Number(result)));
 const n=matching.reduce((s,{p})=>s+p.n,0),make=matching.reduce((s,{p})=>s+p.make[index],0),proof=race.proofs?.[index];
 return {odds:n>=30?make/n:null,samples:n,clinched:matching.length>0&&!!proof&&matching.every(({code})=>proof.clinch[code]),eliminated:matching.length>0&&!!proof&&matching.every(({code})=>proof.out[code])};
}

export function playoffRootingGuide(race,index){
 if(!race.complete||race.rows[index]?.status!=='alive')return [];
 return race.firstGames.map((game,i)=>{
  if(game.a===index||game.b===index)return null;
  const a=conditionedRace(race,index,{[i]:0}),b=conditionedRace(race,index,{[i]:1});if(a.odds==null||b.odds==null||Math.abs(a.odds-b.odds)<.003)return null;
  return {game:i,result:a.odds>b.odds?0:1,forTeam:a.odds>b.odds?game.a:game.b,againstTeam:a.odds>b.odds?game.b:game.a,good:Math.max(a.odds,b.odds),bad:Math.min(a.odds,b.odds),swing:Math.abs(a.odds-b.odds)};
 }).filter(Boolean).sort((a,b)=>b.swing-a.swing).slice(0,3);
}
