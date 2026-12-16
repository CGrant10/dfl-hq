import {beforeEach,expect,it,vi} from 'vitest';
const api=vi.hoisted(()=>({league:vi.fn(),rosters:vi.fn(),winnersBracket:vi.fn(),losersBracket:vi.fn()}));
const scores=vi.hoisted(()=>vi.fn());
vi.mock('./sleeper.js',()=>({sleeper:api}));
vi.mock('./weekly-clubhouse-data.js',()=>({loadWeeklyRosters:scores}));
import {loadPlayoffRace,clearPlayoffRaceCache} from './playoff-race-data.js';
const analysis=()=>({league:{sleeper_league_id:'league-2026'},projectionSeason:2026,liveWeek:15,teams:[1,2].map(n=>({id:String(n),roster_id:n,team_name:'Current name '+n,sleeper_user_id:'u'+n}))});
beforeEach(()=>{
 clearPlayoffRaceCache();vi.clearAllMocks();
 api.league.mockResolvedValue({season:'2026',settings:{playoff_teams:2,playoff_week_start:15,last_scored_leg:14}});
 api.rosters.mockResolvedValue([1,2].map(n=>({roster_id:n,owner_id:'u'+n,settings:{wins:7,losses:7,fpts:1400}})));
 api.winnersBracket.mockResolvedValue([{r:3,m:1,p:1,t1:1,t2:2}]);api.losersBracket.mockResolvedValue([]);
 scores.mockImplementation(async(_league,week)=>[1,2].map(n=>({roster_id:n,matchup_id:1,points:week===15?0:n*10})));
});
it('loads official brackets during playoffs without launching regular-season simulations',async()=>{
 const race=await loadPlayoffRace(analysis());expect(race.week).toBe(15);expect(race.postseason.phase.round).toBe(1);expect(race.rows[0].name).toBe('Current name 1');expect(api.winnersBracket).toHaveBeenCalledTimes(1);expect(scores).toHaveBeenCalledWith('league-2026',15,{maxAgeMs:15000});
});
it('changes cached modes at rollover even if weekly projections are still on the old week',async()=>{
 const a=analysis(),first=await loadPlayoffRace(a,{weekly:{season:2026,week:15,teams:[]}});a.liveWeek=16;
 const next=await loadPlayoffRace(a,{weekly:{season:2026,week:15,teams:[]}});
 expect(first.week).toBe(15);expect(next.week).toBe(16);expect(next.postseason.phase.roundLabel).toBe('Semifinals');expect(api.winnersBracket).toHaveBeenCalledTimes(2);expect(scores).toHaveBeenCalledWith('league-2026',16,{maxAgeMs:15000});
});
it('keeps a failed bracket pending while retaining verified roster identity',async()=>{
 api.winnersBracket.mockRejectedValue(new Error('offline'));const race=await loadPlayoffRace(analysis());
 expect(race.postseason.titleAvailable).toBe(false);expect(race.rows.every(r=>r.postseasonStatus==='pending')).toBe(true);expect(race.rows[0].name).toBe('Current name 1');
});
it('refreshes live scores and the official decision with a force read',async()=>{
 const a=analysis();a.liveWeek=17;await loadPlayoffRace(a);
 api.winnersBracket.mockResolvedValue([{r:3,m:1,p:1,t1:1,t2:2,w:2,l:1}]);const next=await loadPlayoffRace(a,{force:true});
 expect(next.postseason.champion).toBe('2');expect(next.postseason.phase.label).toBe('Championship Week');expect(scores).toHaveBeenCalledWith('league-2026',17,{maxAgeMs:0});
});
it('shows final results after Week 17 without treating Week 18 as another championship',async()=>{
 const a=analysis();a.liveWeek=18;const next=await loadPlayoffRace(a);
 expect(next.postseason.phase.key).toBe('complete');expect(scores.mock.calls.map(c=>c[1])).toEqual([15,16,17]);
});

it('keeps January NFL playoff week numbers out of the fantasy bracket',async()=>{
 const a={...analysis(),liveWeek:0,seasonContext:{key:'results',competitionActive:false,resultSeason:2026}};
 const race=await loadPlayoffRace(a,{weekly:{week:1,teams:[]}});expect(race.week).toBe(18);expect(race.postseason.phase.key).toBe('complete');expect(scores.mock.calls.map(c=>c[1])).toEqual([15,16,17]);
});
it('does not simulate an upcoming season as a fresh regular-season playoff race',async()=>{
 await expect(loadPlayoffRace({...analysis(),liveWeek:0,seasonContext:{key:'preseason',competitionActive:false,resultSeason:null}})).rejects.toThrow('opens with the regular season');expect(api.league).not.toHaveBeenCalled();
});
