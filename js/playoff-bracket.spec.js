import {describe,it,expect} from 'vitest';
import {buildPlayoffRace,simulatePlayoffOutcomes,conditionedScores} from './playoff-race-model.js';
import {forecastLeague,bracketSeeds} from './playoff-bracket.js';
const fixture=()=>({season:2026,completed:13,week:14,complete:true,rules:{berths:2,weeks:14,roundType:0},teams:Array.from({length:4},(_,i)=>({id:String(i),name:'Team '+i,wins:i<2?7:6,losses:i<2?6:7,ties:0,points:1200-i*10,mean:110-i*3})),games:[{id:'ac',week:14,a:0,b:2,meanA:110,meanB:104},{id:'bd',week:14,a:1,b:3,meanA:107,meanB:101}]});
describe('whole-league scenario and bracket',()=>{
 it('keeps the exact baseline probabilities and spends exactly the available berths',()=>{
  const race=buildPlayoffRace(fixture(),{runs:800}),forecast=forecastLeague(race);
  expect(forecast.ready).toBe(true);expect(forecast.rows.map(r=>r.playoffOdds)).toEqual(race.rows.map(r=>r.playoffOdds));
  expect(forecast.rows.reduce((s,r)=>s+r.playoffOdds,0)).toBeCloseTo(2,8);
  for(let run=0;run<race.simulation.runs;run++)expect(new Set(race.simulation.orders.slice(run*4,run*4+4)).size).toBe(4);
 });
 it('updates all teams from forced wins, preserves live statuses and restores baseline on reset',()=>{
  const race=buildPlayoffRace(fixture(),{runs:800}),original=JSON.stringify(race.rows),picks={0:1,1:1};
  const samples=simulatePlayoffOutcomes(race,{runs:800,picks}).simulation,forecast=forecastLeague(race,picks,samples);
  expect(forecast.samples).toBe(800);expect(forecast.rows[0].projectedWins).toBe(7);expect(forecast.rows[2].projectedWins).toBe(7);
  expect(forecast.rows.map(r=>r.playoffOdds)).not.toEqual(race.rows.map(r=>r.playoffOdds));
  expect(forecast.rows.reduce((s,r)=>s+r.playoffOdds,0)).toBeCloseTo(2,8);
  expect(JSON.stringify(race.rows)).toBe(original);expect(picks).toEqual({0:1,1:1});expect(forecastLeague(race).rows.map(r=>r.playoffOdds)).toEqual(race.rows.map(r=>r.playoffOdds));
 });
 it('simulates selected ties directly instead of waiting for rare baseline ties',()=>{
  const input=fixture(),race=buildPlayoffRace(input,{runs:800}),picks={0:2,1:2},samples=simulatePlayoffOutcomes(input,{runs:800,picks}).simulation;
  const result=forecastLeague(race,picks,samples);expect(result.ready).toBe(true);expect(result.samples).toBe(800);
  expect(result.rows.map(r=>r.projectedTies)).toEqual([1,1,1,1]);expect(result.rows[0].status).toBe('clinched');expect(result.rows[2].status).toBe('eliminated');
  for(const code of samples.codes)expect(code).toBe(8);
 });
 it('uses coherent nonduplicate bracket entrants and conditional opponent chances',()=>{
  const race=buildPlayoffRace(fixture(),{runs:1200}),forecast=forecastLeague(race),entrants=forecast.pairs.flat().filter(s=>s.row);
  expect(new Set(entrants.map(s=>s.row.id)).size).toBe(2);expect(entrants.map(s=>s.seed)).toEqual([1,2]);
  for(const opponents of forecast.opponents){expect(opponents.teams.reduce((s,o)=>s+o.chance,opponents.bye||0)).toBeCloseTo(1,8)}
  expect(bracketSeeds(8)).toEqual([1,8,4,5,2,7,3,6]);expect(bracketSeeds(6)).toEqual([1,8,4,5,2,7,3,6]);
 });
 it('handles first round byes without inventing opponents',()=>{
  const input=fixture();input.rules.berths=3;const race=buildPlayoffRace(input,{runs:900}),forecast=forecastLeague(race);
  expect(forecast.pairs.flat().filter(s=>s.row)).toHaveLength(3);expect(forecast.pairs.flat().filter(s=>!s.row)).toHaveLength(1);
  expect(forecast.opponents.some(o=>o.bye>0)).toBe(true);
 });
 it('rejects invalid or stale forced worlds and does not invent odds from too few samples',()=>{
  const race=buildPlayoffRace(fixture(),{runs:100});expect(forecastLeague(race,{9:1}).ready).toBe(false);
  expect(()=>simulatePlayoffOutcomes(race,{picks:{0:9}})).toThrow();
  const samples=simulatePlayoffOutcomes(race,{runs:100,picks:{0:0}}).simulation;
  expect(forecastLeague(race,{0:1},samples).ready).toBe(false);expect(forecastLeague(race,{},samples).ready).toBe(false);
  expect(forecastLeague(race,{0:2,1:2}).ready).toBe(false);
 });
 it('keeps certainty independent of sample odds and supplies exact conditional seed bounds',()=>{
  const race=buildPlayoffRace(fixture(),{runs:800}),picks={0:0},samples=simulatePlayoffOutcomes(race,{runs:800,picks}).simulation,result=forecastLeague(race,picks,samples);
  expect(result.rows[0].status).toBe('clinched');expect(result.rows[0].bestSeed).toBe(1);expect(result.rows[0].worstSeed).toBe(2);
  expect(result.rows[2].status).toBe('eliminated');
  for(const row of result.rows)for(let seed=0;seed<row.seeds.length;seed++)if(row.seeds[seed]>0){expect(seed+1).toBeGreaterThanOrEqual(row.bestSeed);expect(seed+1).toBeLessThanOrEqual(row.worstSeed)}
 });
 it('withholds unresolved final ties and never assigns a winner based on input order',()=>{
  const input=fixture();input.games=[];input.completed=14;input.week=15;input.teams.forEach(t=>{t.wins=7;t.losses=7;t.points=1200});
  const result=forecastLeague(buildPlayoffRace(input,{runs:100}));expect(result.unresolved).toBe(true);expect(result.pairs).toEqual([]);expect(result.rows.every(r=>r.playoffOdds===null)).toBe(true);
 });
 it('does not invent brackets for incomplete schedules',()=>{const input=fixture();input.complete=false;expect(forecastLeague(buildPlayoffRace(input,{runs:100})).ready).toBe(false)});
});
describe('forced score draws',()=>{
 it('honors wins and ties with finite nonnegative scores even for extreme mismatches',()=>{
  for(const [a,b] of [[100,100],[1,900],[900,1]])for(const result of [0,1,2])for(const u of [.000001,.5,.999999]){
   const [left,right]=conditionedScores(()=>u,a,b,result);expect(Number.isFinite(left)&&Number.isFinite(right)).toBe(true);expect(Math.min(left,right)).toBeGreaterThanOrEqual(0);
   expect(left>right?0:right>left?1:2).toBe(result);
  }
 });
});
