import {beforeEach,it,expect,vi} from 'vitest';
const api=vi.hoisted(()=>Object.fromEntries(['league','rosters','users','winnersBracket','losersBracket'].map(k=>[k,vi.fn()])));
const scores=vi.hoisted(()=>vi.fn());
const read=vi.hoisted(()=>vi.fn());
vi.mock('./sleeper.js',()=>({sleeper:api}));vi.mock('./weekly-clubhouse-data.js',()=>({loadWeeklyRosters:scores}));
vi.mock('./supabase.js',()=>({db:()=>({from:()=>({select:()=>({order:()=>({limit:read})})})})}));
import {loadPostseasonSnapshot,clearPostseasonSnapshot,postseasonWeek} from './postseason-snapshot.js';
import {homePostseasonPicture} from './postseason-ui.js';
const state=(week=15)=>({season:2026,currentWeek:week,seasonContext:{competitionActive:true,leagueSeason:2026}});
const stored={sleeper_league_id:'dfl',season:2026};
beforeEach(()=>{
 clearPostseasonSnapshot();vi.clearAllMocks();
 api.league.mockResolvedValue({league_id:'dfl',season:'2026',settings:{playoff_week_start:15,playoff_teams:2}});
 api.rosters.mockResolvedValue([1,2].map(n=>({roster_id:n,owner_id:'u'+n,settings:{wins:7,losses:7}})));
 api.users.mockResolvedValue([1,2].map(n=>({user_id:'u'+n,display_name:'Owner '+n,metadata:{team_name:'Current team '+n},avatar:'abcdefghijk'+n})));
 api.winnersBracket.mockResolvedValue([{r:1,m:1,t1:1,t2:2},{r:3,m:3,p:1,t1_from:{w:1},t2:3}]);
 api.losersBracket.mockResolvedValue([]);scores.mockResolvedValue([{roster_id:1,matchup_id:4,points:150},{roster_id:2,matchup_id:4,points:0}]);
 read.mockResolvedValue({data:[stored],error:null});
});
it('loads all profiles without a player analyzer, using live names and actual zero scores',async()=>{
 const race=await loadPostseasonSnapshot({state:state(),league:stored});
 expect(race.rows.map(r=>r.name)).toEqual(['Current team 1','Current team 2']);
 expect(race.postseason.games[0].sides.map(s=>s.points)).toEqual([150,0]);expect(race.postseason.champion).toBeNull();
 const html=homePostseasonPicture(race,'not-a-member');expect(html).toContain('Playoff picture');expect(html).toContain('Current team 2');expect(html).toContain('Every team’s status');expect(html).toContain('matchup=4');
});
it('caches shared source reads but decorates each member photo choice separately',async()=>{
 const opts={state:state(),league:stored},first=await loadPostseasonSnapshot({...opts,members:[{sleeper_user_id:'u1',profile_photo_source:'dfl',profile_image:'https://example.com/photo.png'}]});
 const next=await loadPostseasonSnapshot({...opts,members:[{sleeper_user_id:'u1',profile_photo_source:'sleeper'}]});
 expect(api.rosters).toHaveBeenCalledTimes(1);expect(first.rows[0].identity.profile_photo_source).toBe('dfl');expect(next.rows[0].identity.profile_photo_source).toBe('sleeper');
});
it('deduplicates parallel Home/bracket reads',async()=>{
 await Promise.all([loadPostseasonSnapshot({state:state()}),loadPostseasonSnapshot({state:state()})]);expect(api.winnersBracket).toHaveBeenCalledTimes(1);
});
it('changes rounds independently of cached player projections',async()=>{
 await loadPostseasonSnapshot({state:state(),league:stored});const next=await loadPostseasonSnapshot({state:state(17),league:stored});
 expect(next.postseason.phase.championship).toBe(true);expect(api.winnersBracket).toHaveBeenCalledTimes(2);expect(scores.mock.calls.map(c=>c[1])).toEqual([15,15,16,17]);
});
it('requires official decisions, never inferring an advance from a live lead',async()=>{
 const race=await loadPostseasonSnapshot({state:state(),league:stored});expect(race.rows[0].postseasonStatus).toBe('contender');
 api.winnersBracket.mockResolvedValue([{r:3,m:1,p:1,t1:1,t2:2,w:2,l:1}]);const final=await loadPostseasonSnapshot({state:state(17),league:stored,force:true});expect(final.postseason.champion).toBe('2');expect(scores).toHaveBeenCalledWith('dfl',17,{maxAgeMs:0});
});
it('retains league identities and pending state if the bracket fails',async()=>{
 api.winnersBracket.mockRejectedValue(Error('offline'));const race=await loadPostseasonSnapshot({state:state(),league:stored});expect(race.postseason.titleAvailable).toBe(false);expect(homePostseasonPicture(race)).toContain('Open the bracket to retry');expect(race.rows).toHaveLength(2);
});
it('refuses wrong-season or wrong-league source data',async()=>{
 api.league.mockResolvedValue({league_id:'other',season:2026});await expect(loadPostseasonSnapshot({state:state(),league:stored})).rejects.toThrow('verify');
 await expect(loadPostseasonSnapshot({state:state(),league:{...stored,season:2025}})).rejects.toThrow('Current-season');
});
it.each([0,1,14])('does not fetch a tournament in week %s',async week=>{
 expect(await loadPostseasonSnapshot({state:state(week),league:stored})).toBeNull();expect(api.league).not.toHaveBeenCalled();
});
it('keeps offseason/preseason out and uses final results in January only for the finished league',()=>{
 expect(postseasonWeek({currentWeek:1,seasonContext:{key:'results',competitionActive:false,leagueSeason:2026,resultSeason:2026}})).toBe(18);
 expect(postseasonWeek({seasonContext:{key:'results',competitionActive:false,leagueSeason:null,resultSeason:null}})).toBeNull();
 expect(postseasonWeek({currentWeek:15,seasonContext:{key:'preseason',competitionActive:false,leagueSeason:2027,resultSeason:2026}})).toBeNull();
});
it('shows the selected team first while keeping every title game and team accessible',async()=>{
 const race=await loadPostseasonSnapshot({state:state(),league:stored});const html=homePostseasonPicture(race,'u2');
 expect(html).toContain('is-mine');expect(html).toContain('owner=u2');expect(html).toContain('aria-current="step"');expect(html).not.toContain('NaN');
});

it('resolves the league id when Home bootstrap only includes season/status',async()=>{
 const race=await loadPostseasonSnapshot({state:state(),league:{season:2026,status:'in_season'}});expect(race.leagueId).toBe('dfl');expect(read).toHaveBeenCalledTimes(1);
});
