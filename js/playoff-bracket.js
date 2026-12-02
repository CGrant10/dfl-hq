import {conditionedRace,validRacePicks} from './playoff-race-model.js';
const digit=(code,i)=>Math.floor(code/3**i)%3;
export function bracketSeeds(berths){
 if(!Number.isInteger(berths)||berths<2)return [];
 let seeds=[1,2];while(seeds.length<berths){const size=seeds.length*2+1;seeds=seeds.flatMap(seed=>[seed,size-seed])}return seeds;
}
// All teams and first-round opponents come from the same joint season samples.
export function forecastLeague(race,picks={},samples=race.simulation){
 const changed=Object.keys(picks).length>0,count=race.rows.length;
 const empty={rows:[],pairs:[],opponents:[],samples:0,changed,ready:false};
 if(!race.complete||!validRacePicks(race,picks)||!samples?.runs||samples.count!==count)return empty;
 // Never reuse a forced world as the baseline or as a different set of picks.
 if(!Object.entries(samples.picks||{}).every(([game,result])=>Number(picks[game])===Number(result)))return empty;
 const matching=[];for(let run=0;run<samples.runs;run++)if(Object.entries(picks).every(([g,r])=>digit(samples.codes[run],Number(g))===Number(r)))matching.push(run);
 if(matching.length<30)return {...empty,samples:matching.length};
 const totals=race.rows.map(()=>({make:0,seeds:Array(count).fill(0),wins:0,ties:0,opponents:Array(count).fill(0),byes:0})),layout=bracketSeeds(race.berths);
 for(const run of matching){
  const offset=run*count;
  for(let seed=0;seed<count;seed++){const i=samples.orders[offset+seed],t=totals[i];t.seeds[seed]++;t.make+=Number(seed<race.berths);t.wins+=samples.wins[offset+i];t.ties+=samples.ties[offset+i]}
  for(let slot=0;slot<layout.length;slot+=2){const [a,b]=layout.slice(slot,slot+2).map(seed=>seed<=race.berths?samples.orders[offset+seed-1]:null);if(a!=null&&b!=null){totals[a].opponents[b]++;totals[b].opponents[a]++}else if(a!=null)totals[a].byes++;else if(b!=null)totals[b].byes++}
 }
 const rows=race.rows.map((row,i)=>{
  const t=totals[i],proof=conditionedRace(race,i,picks),status=row.status==='clinched'||proof.clinched?'clinched':row.status==='eliminated'||proof.eliminated?'eliminated':'alive';
  const matchingCodes=(race.proofs?.[i]?.seedBest||[]).map((_,code)=>code).filter(code=>Object.entries(picks).every(([g,r])=>digit(code,Number(g))===Number(r)));
  const range=race.proofs?.[i];
  const bestSeed=!row.remaining?row.bestSeed:matchingCodes.length?Math.min(...matchingCodes.map(code=>range.seedBest[code])):null;
  const worstSeed=!row.remaining?row.worstSeed:matchingCodes.length?Math.max(...matchingCodes.map(code=>range.seedWorst[code])):null;
  const odds=!changed?row.playoffOdds:status==='clinched'?1:status==='eliminated'?0:t.make/matching.length;
  const wins=row.wins+t.wins/matching.length,ties=row.ties+t.ties/matching.length;
  return {...row,status,playoffOdds:odds,bestSeed,worstSeed,averageSeed:t.seeds.reduce((sum,n,s)=>sum+n*(s+1),0)/matching.length,projectedWins:wins,projectedLosses:race.rules.weeks-wins-ties,projectedTies:ties,seeds:t.seeds.map(n=>n/matching.length)};
 });
 // Select an observed complete order by joint seed fit; never independently
 // assign each team's most frequent seed (which can duplicate entrants).
 let representative=matching[0],best=-Infinity;
 for(const run of matching){let score=0;for(let seed=0;seed<count;seed++)score+=Math.log(totals[samples.orders[run*count+seed]].seeds[seed]/matching.length);if(score>best){best=score;representative=run}}
 const order=Array.from(samples.orders.slice(representative*count,(representative+1)*count));
 const unresolved=!race.games.length&&race.rows.some(row=>row.bestSeed!==row.worstSeed&&row.bestSeed<=race.berths);
 const pairs=unresolved?[]:Array.from({length:layout.length/2},(_,slot)=>layout.slice(slot*2,slot*2+2).map(seed=>({seed,row:seed<=race.berths?rows[order[seed-1]]:null})));
 const opponents=totals.map(t=>({bye:!unresolved&&t.make>=30?t.byes/t.make:null,teams:!unresolved&&t.make>=30?t.opponents.map((n,i)=>({row:rows[i],chance:n/t.make})).filter(x=>x.chance>0).sort((a,b)=>b.chance-a.chance):[]}));
 return {rows,pairs,opponents,samples:matching.length,changed,ready:true,unresolved};
}
