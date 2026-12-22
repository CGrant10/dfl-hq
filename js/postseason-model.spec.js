import {describe,it,expect} from 'vitest';
import {fantasySeasonPhase} from './fantasy-season-phase.js';
import {buildPostseason,postseasonBroadcast} from './postseason-model.js';
import {homePostseasonCard,postseasonMarkup} from './postseason-ui.js';
import {dailyBroadcast} from './daily-broadcast.js';

const teams=Array.from({length:12},(_,i)=>({id:String(i+1),rosterId:String(i+1),sleeperUserId:'u'+(i+1),name:'Team '+(i+1)}));
const fixture=()=>({week:15,teams,winners:[
 ...Array.from({length:4},(_,i)=>({m:i+1,r:1,t1:i*2+1,t2:i*2+2})),
 {m:5,r:2,t1_from:{w:1},t2_from:{w:2}},{m:6,r:2,t1_from:{w:3},t2_from:{w:4}},
 {m:7,r:2,t1_from:{l:1},t2_from:{l:2}},
 {m:9,r:3,p:1,t1_from:{w:5},t2_from:{w:6}},
 {m:10,r:3,p:3,t1_from:{l:5},t2_from:{l:6}},
 ],losers:[{m:1,r:1,t1:9,t2:10},{m:2,r:1,t1:11,t2:12},{m:3,r:2,p:1,t1_from:{w:1},t2_from:{w:2}}]});
const finished=()=>{const f=fixture();for(const g of f.winners.filter(g=>g.r===1)){g.w=g.t1;g.l=g.t2;}return f;};
describe('DFL playoff calendar',()=>{
 it.each([0,19,null,undefined,'bad',15.5])('does not invent a playoff round for %s',week=>expect(fantasySeasonPhase(week).playoffs).toBe(false));
 it('switches at Weeks 15 and 17 and keeps Week 18 as final results',()=>{
  expect(fantasySeasonPhase(14)).toMatchObject({key:'regular',playoffs:false});
  expect(fantasySeasonPhase(15)).toMatchObject({playoffs:true,round:1,roundLabel:'Round 1'});
  expect(fantasySeasonPhase(16)).toMatchObject({playoffs:true,round:2,roundLabel:'Semifinals'});
  expect(fantasySeasonPhase(17)).toMatchObject({championship:true,round:3,label:'Championship Week'});
  expect(fantasySeasonPhase(18)).toMatchObject({playoffs:false,key:'complete',round:3});
 });
 it('keeps the daily edition league-wide and changes its playoff/championship copy',()=>{
  const now=new Date('2026-12-17T12:00:00Z'),regular=dailyBroadcast(now,{week:14}),playoff=dailyBroadcast(now,{week:15}),title=dailyBroadcast(now,{week:17});
  expect(playoff.kicker).toBe('DFL PLAYOFFS · W15');expect(title.kicker).toBe('CHAMPIONSHIP WEEK · W17');expect(playoff.headline).not.toBe(regular.headline);expect(title.headline).not.toBe(playoff.headline);expect(title).toEqual(dailyBroadcast(now,{week:17}));
 });
});
describe('official playoff paths',()=>{
 it('separates eight title contenders, placements and the four-team bowl',()=>{
  const input=fixture(),before=JSON.stringify(input),post=buildPostseason(input);
  expect(post.remaining).toBe(8);expect(post.games.filter(g=>g.title).map(g=>g.match)).toEqual([1,2,3,4,5,6,9]);
  expect(post.rows.filter(r=>r.postseasonStatus==='bowl')).toHaveLength(4);expect(post.champion).toBeNull();expect(JSON.stringify(input)).toBe(before);
 });
 it('never advances a team from a live lead, including a 0-point opponent',()=>{
  const f=fixture();f.slates=[{week:15,rows:[{roster_id:1,matchup_id:1,points:180},{roster_id:2,matchup_id:1,points:0}]}];
  const p=buildPostseason(f);expect(p.games[0].sides.map(s=>s.points)).toEqual([180,0]);expect(p.rows[0].postseasonStatus).toBe('contender');expect(p.games[4].sides.every(s=>s.rosterId===null)).toBe(true);
 });
 it('uses winner and loser references without keeping quarterfinal losers in the title race',()=>{
  const f=finished();f.week=16;const p=buildPostseason(f);
  expect(p.remaining).toBe(4);expect(p.games.find(g=>g.match===5).sides.map(s=>s.rosterId)).toEqual(['1','3']);
  expect(p.games.find(g=>g.match===7).sides.map(s=>s.rosterId)).toEqual(['2','4']);expect(p.rows[1].postseasonStatus).toBe('eliminated');
 });
 it('uses official decisions even when final scores tie',()=>{
  const f=finished();f.slates=[{week:15,rows:[{roster_id:1,matchup_id:1,points:100},{roster_id:2,matchup_id:1,points:100}]}];
  expect(buildPostseason(f).rows[0].postseasonStatus).toBe('advanced');
 });
 it('rejects a winner outside the matchup and mismatched score pairs',()=>{
  const f=fixture();Object.assign(f.winners[0],{w:12,l:2});f.slates=[{week:15,rows:[{roster_id:1,matchup_id:1,points:140},{roster_id:2,matchup_id:2,points:90}]}];
  const g=buildPostseason(f).games[0];expect(g.decided).toBe(false);expect(g.sides.map(s=>s.points)).toEqual([null,null]);
 });
 it('crowns the title winner and the bowl’s p:1 winner independently',()=>{
  const f=finished();f.week=17;Object.assign(f.winners.find(g=>g.m===5),{w:1,l:3});Object.assign(f.winners.find(g=>g.m===6),{w:5,l:7});Object.assign(f.winners.find(g=>g.m===9),{w:1,l:5});
  Object.assign(f.losers[0],{w:9,l:10});Object.assign(f.losers[1],{w:11,l:12});Object.assign(f.losers[2],{w:11,l:9});
  const p=buildPostseason(f);expect(p.champion).toBe('1');expect(p.chipEater).toBe('11');expect(p.rows.find(r=>r.rosterId==='11').postseasonStatus).not.toBe('champion');
  expect(p.rows[0].postseasonStatus).toBe('champion');expect(p.remaining).toBe(0);
 });
 it('handles explicit first-round byes without asking those teams to win a nonexistent matchup',()=>{
  const f=fixture();f.winners=[{r:1,m:1,t1:3,t2:4},{r:1,m:2,t1:5,t2:6},{r:2,m:3,t1:1,t2_from:{w:1}},{r:2,m:4,t1:2,t2_from:{w:2}},{r:3,m:5,p:1,t1_from:{w:3},t2_from:{w:4}}];
  expect(buildPostseason(f).rows[0].postseasonStatus).toBe('bye');expect(buildPostseason(f).remaining).toBe(6);
 });
 it('keeps unavailable brackets pending instead of showing fake odds or elimination',()=>{
  const p=buildPostseason({week:15,teams});expect(p.titleAvailable).toBe(false);expect(p.rows.every(r=>r.postseasonStatus==='pending')).toBe(true);
  const race={season:2026,week:15,postseason:p};expect(homePostseasonCard(race,'u1')).toContain('Bracket unavailable');expect(homePostseasonCard(race,'u1')).not.toContain('%');expect(postseasonMarkup(race)).toContain('Refresh to retry');
 });
 it('renders actual rounds, owner context and persistent details without qualification scenarios',()=>{
  const race={season:2026,week:17,postseason:buildPostseason({...finished(),week:17})};
  const html=postseasonMarkup(race,{owner:'u2',expanded:['post:bowl']});expect(html).toContain('Championship Week');expect(html).toContain('data-postseason-detail="bowl" open');expect(html).not.toContain('If you win');expect(html).not.toContain('playoff chance');
  const story=postseasonBroadcast(race);expect(story.generator).toBe('postseason');expect(story.figureLabel).toBe('Title contenders');expect(story.href).toBe('#/stakes');
 });
});

describe('Championship bracket and standings',()=>{
 it('distinguishes a possible path from an official advance',()=>{
  const post=buildPostseason(fixture());
  const html=postseasonMarkup({season:2026,postseason:post,rows:post.rows},{owner:'u1',round:2});
  expect(html).not.toContain('<small>Advanced</small>');
  expect(html.match(/data-title-game=/g)).toHaveLength(7);
  expect(html.match(/ data-path /g)).toHaveLength(3);
  expect(html).toContain('Winner of game 1');
  expect(html).toContain('Regular season standings');
 });
 it('stops highlighting after an official loss and keeps bowl teams out of the title path',()=>{
  const post=buildPostseason({...finished(),week:16});
  const race={season:2026,postseason:post,rows:post.rows};
  expect(postseasonMarkup(race,{owner:'u2'}).match(/ data-path /g)).toHaveLength(1);
  expect(postseasonMarkup(race,{owner:'u9'})).not.toContain(' data-path ');
 });
});
