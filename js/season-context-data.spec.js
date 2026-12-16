import {describe,it,expect,vi,beforeEach,afterEach} from 'vitest';
const f=vi.hoisted(()=>({nfl:vi.fn(),draft:vi.fn(),from:vi.fn(),rows:{}}));
vi.mock('./supabase.js',()=>({db:()=>({from:f.from})}));
vi.mock('./sleeper.js',()=>({loadNflState:f.nfl,sleeper:{draft:f.draft}}));
let mod;
beforeEach(async()=>{
 vi.resetModules();vi.clearAllMocks();f.rows={sleeper_leagues:[{season:2026,sleeper_league_id:'dfl',status:'in_season'}],sleeper_drafts:[]};
 f.from.mockImplementation(table=>{const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>Promise.resolve({data:f.rows[table]||[]}),maybeSingle:()=>Promise.resolve({data:{}})};return q});
 f.nfl.mockResolvedValue({data:{season:2026,season_type:'regular',week:15}});mod=await import('./league-state.js');
});
afterEach(()=>vi.useRealTimers());
describe('shared season facts',()=>{
 it('shares in-flight and warm-cache work; invalidation rechecks the calendar',async()=>{
  const [a,b]=await Promise.all([mod.loadLeagueState(),mod.loadLeagueState({force:true})]);expect(a).toBe(b);expect(f.nfl).toHaveBeenCalledTimes(1);
  expect(a.seasonContext.key).toBe('playoffs');await mod.loadLeagueState();expect(f.nfl).toHaveBeenCalledTimes(1);
  mod.clearLeagueStateCache();f.nfl.mockResolvedValue({data:{season:2026,season_type:'regular',week:17}});expect((await mod.loadLeagueState()).seasonContext.key).toBe('championship');
 });
 it('keeps a verified calendar on a temporary NFL failure',async()=>{
  await mod.loadLeagueState();f.nfl.mockRejectedValue(Error('offline'));const state=await mod.loadLeagueState({force:true});expect(state).toMatchObject({currentWeek:15,calendarStale:true});
 });
 it('shows unknown on a cold failure instead of a fake Week 1',async()=>{
  f.nfl.mockRejectedValue(Error('offline'));expect(await mod.loadLeagueState()).toMatchObject({currentWeek:0,phase:'inactive',seasonContext:{key:'unknown'}});
 });
 it('verifies a current draft’s status directly without fetching players or picks',async()=>{
  f.nfl.mockResolvedValue({data:{season:2026,season_type:'pre',week:1}});f.rows.sleeper_drafts=[{season:2026,draft_id:'draft',status:'pre_draft'}];
  f.draft.mockResolvedValue({season:'2026',draft_id:'draft',league_id:'dfl',status:'drafting',start_time:0});
  const state=await mod.loadLeagueState();expect(state).toMatchObject({currentWeek:0,reportWeek:0,seasonContext:{key:'draft-live'}});expect(f.draft).toHaveBeenCalledWith('draft');
 });
 it('keeps January fantasy results on the right season and keeper decision year',()=>{
  expect(mod.deriveLeagueState({nfl:{season:2026,season_type:'post',week:1},league:f.rows.sleeper_leagues[0],now:new Date('2027-01-20T12:00:00Z')})).toMatchObject({season:2026,currentWeek:0,reportWeek:17,phase:'inactive',seasonContext:{resultSeason:2026,decisionSeason:2027}});
 });
});
