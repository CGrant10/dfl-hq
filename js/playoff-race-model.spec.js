import {describe,it,expect} from 'vitest';
import {normalizeRace,buildPlayoffRace,conditionedRace,raceRules,scenarioCertificates,playoffRootingGuide} from './playoff-race-model.js';
const fixture=()=>({season:2026,completed:13,week:14,complete:true,rules:{berths:2,weeks:14,tradesOpen:true},teams:[
 {id:'a',name:'A',wins:7,losses:6,ties:0,points:1200,mean:115},
 {id:'b',name:'B',wins:7,losses:6,ties:0,points:1190,mean:110},
 {id:'c',name:'C',wins:6,losses:7,ties:0,points:1180,mean:105},
 {id:'d',name:'D',wins:6,losses:7,ties:0,points:1170,mean:100}],games:[{id:'ac',week:14,a:0,b:2,meanA:115,meanB:105},{id:'bd',week:14,a:1,b:3,meanA:110,meanB:100}]});
describe('schedule-based playoff race',()=>{
 it('allows win/loss/tie outcomes and proves sufficient clinching paths',()=>{
  const race=buildPlayoffRace(fixture(),{runs:500});expect(race.exact).toBe(true);
  expect(race.rows[0].status).toBe('alive');expect(race.rows[0].clinch).toContainEqual([{game:0,result:0}]);
  expect(conditionedRace(race,0,{0:0}).clinched).toBe(true);
  expect(conditionedRace(race,3,{1:0}).eliminated).toBe(true);
  expect(conditionedRace(race,0,{0:2,1:2}).clinched).toBe(true);
 });
 it('never turns a points-for lead or zero sampled misses into a mathematical clinch',()=>{
  const input=fixture();input.teams[0].points=100000;const race=buildPlayoffRace(input,{runs:50});
  expect(race.rows[0].status).toBe('alive');expect(race.rows[0].paths[1].guaranteed).toBe(true);
 });
 it('uses shared opponents to prove paths that independent record bounds cannot',()=>{
  const input=fixture();input.completed=12;input.week=13;input.teams.forEach((t,i)=>{t.wins=[7,6,6,5][i];t.losses=12-t.wins});
  input.games=[{id:'13ad',week:13,a:0,b:3,meanA:115,meanB:100},{id:'13bc',week:13,a:1,b:2,meanA:110,meanB:105},{id:'14ad',week:14,a:0,b:3,meanA:115,meanB:100},{id:'14bc',week:14,a:1,b:2,meanA:110,meanB:105}];
  const race=buildPlayoffRace(input,{runs:200});expect(race.rows[0].paths[1].guaranteed).toBe(true);expect(conditionedRace(race,0,{0:0}).clinched).toBe(true);
 });
 it('does not reroll probabilities when only a team name or photo changes',()=>{
  const before=fixture(),after=fixture();after.teams[0].name='Renamed';after.teams[0].identity={profile_image:'new-image'};after.rules.tradesOpen=false;
  expect(buildPlayoffRace(before,{runs:300}).rows.map(r=>r.playoffOdds)).toEqual(buildPlayoffRace(after,{runs:300}).rows.map(r=>r.playoffOdds));
 });
 it('ranks a rooting guide from actual conditional results',()=>{
  const race=buildPlayoffRace(fixture(),{runs:1000});for(const guide of playoffRootingGuide(race,0)){expect(guide.good).toBeGreaterThan(guide.bad);expect(race.firstGames[guide.game].a).not.toBe(0);expect(race.firstGames[guide.game].b).not.toBe(0)}
 });
 it('does not silently substitute random opponents when any schedule is missing',()=>{
  const input=fixture();input.complete=false;input.games=[];const race=buildPlayoffRace(input,{runs:10});
  expect(race.rows.every(r=>r.status==='unverified'&&r.playoffOdds===null)).toBe(true);
 });
 it('is deterministic and spends the correct number of berths',()=>{
  const a=buildPlayoffRace(fixture(),{runs:600}),b=buildPlayoffRace(fixture(),{runs:600});
  expect(a.rows).toEqual(b.rows);expect(a.rows.reduce((s,r)=>s+r.playoffOdds,0)).toBeCloseTo(2,8);
  for(const row of a.rows){expect(row.seeds.reduce((a,b)=>a+b,0)).toBeCloseTo(1,8);expect(row.projectedWins).toBeGreaterThanOrEqual(row.wins)}
 });
 it('uses known final points to resolve final standings without inventing an exact-tie winner',()=>{
  const input=fixture();input.completed=14;input.week=15;input.games=[];input.teams.forEach(t=>{t.wins=7;t.losses=7});
  const race=buildPlayoffRace(input,{runs:50});expect(race.rows.map(r=>r.status)).toEqual(['clinched','clinched','eliminated','eliminated']);expect(race.rows.map(r=>[r.bestSeed,r.worstSeed])).toEqual([[1,1],[2,2],[3,3],[4,4]]);
  input.teams[1].points=input.teams[2].points;const tied=buildPlayoffRace(input,{runs:50});expect(tied.rows[1].status).toBe('alive');expect(tied.rows[1].playoffOdds).toBeNull();expect(tied.rows[2].playoffOdds).toBeNull();expect([tied.rows[1].bestSeed,tied.rows[1].worstSeed]).toEqual([2,3]);
  input.teams[1].points=input.teams[0].points;const inside=buildPlayoffRace(input,{runs:50});expect(inside.rows[0].status).toBe('clinched');expect(inside.rows[1].status).toBe('clinched');
 });
 it('counts existing ties as half wins, not wins or losses',()=>{
  const input=fixture();input.teams[0]={...input.teams[0],wins:6,losses:6,ties:1};const race=buildPlayoffRace(input,{runs:100});
  expect(race.rows[0].currentSeed).toBe(2);expect(race.rows[0].status).toBe('alive');
 });
 it('preserves conditional picks and never calls an unproved sampled outcome certain',()=>{
  const race=buildPlayoffRace(fixture(),{runs:500}),picks={0:1};const result=conditionedRace(race,0,picks);expect(result.clinched).toBe(false);expect(picks).toEqual({0:1});
  expect(conditionedRace(race,0,{99:1})).toEqual({odds:null,samples:0,clinched:false,eliminated:false});
  expect(result.samples).toBeGreaterThan(30);expect(result.odds).toBeGreaterThanOrEqual(0);expect(result.odds).toBeLessThanOrEqual(1);
 });
 it('does not run the exhaustive tree for long schedules',()=>{
  const input=fixture();input.completed=1;input.games=Array.from({length:13},(_,i)=>({...input.games[i%2],week:i+2,id:String(i)}));const race=buildPlayoffRace(input,{runs:50});
  expect(race.exact).toBe(false);expect(race.rows[0].clinch).toEqual([]);
 });
});
describe('normalizing the current Sleeper league',()=>{
 const raw=()=>({league:{season:'2026',settings:{playoff_teams:2,playoff_week_start:15,last_scored_leg:13,trade_deadline:99,leg:14}},teams:[{id:'1',roster_id:1,lineup:{weeklyPoints:100}},{id:'2',roster_id:2,lineup:{weeklyPoints:110}}],rosters:[{roster_id:1,owner_id:'u1',settings:{wins:7,losses:6,fpts:1234,fpts_decimal:56}},{roster_id:2,owner_id:'u2',settings:{wins:6,losses:7}}],slates:[{week:14,rows:[{roster_id:1,matchup_id:1},{roster_id:2,matchup_id:1}]}]});
 it('uses live settings, completed records and hundredth-point totals',()=>{const input=normalizeRace(raw());expect(input.complete).toBe(true);expect(input.games).toHaveLength(1);expect(input.teams[0].points).toBe(1234.56);expect(input.rules.noTradeDeadline).toBe(true)});
 it('rejects missing/duplicate matchups and unverified custom standings formats',()=>{const r=raw();r.slates[0].rows.pop();expect(normalizeRace(r).complete).toBe(false);const custom=raw();custom.league.settings.divisions=2;expect(normalizeRace(custom).complete).toBe(false)});
 it('will not count a completed week twice while provider updates are inconsistent',()=>{const r=raw();r.rosters[0].settings.wins++;expect(normalizeRace(r).complete).toBe(false)});
 it('uses the configured trade setting instead of assuming trading never closes',()=>{expect(raceRules({settings:{trade_deadline:10,leg:14}}).tradesOpen).toBe(false);expect(raceRules({settings:{trade_deadline:99,leg:14}}).tradesOpen).toBe(true)});
});
