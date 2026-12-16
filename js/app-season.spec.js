import {describe,it,expect} from 'vitest';
import {appSeason,seasonFocus,leagueCalendarDate,keeperSeasonChoices} from './app-season.js';
const league={season:2026,sleeper_league_id:'dfl',status:'in_season'};
const context=(season_type,week,extra={})=>appSeason({nfl:{season:2026,season_type,week},league,now:new Date('2026-08-01T12:00:00Z'),...extra});
describe('the DFL season calendar',()=>{
 it.each([[1,'regular'],[10,'regular'],[11,'playoff-push'],[14,'playoff-push'],[15,'playoffs'],[16,'semifinals'],[17,'championship']])('regular NFL week %i is %s',(week,key)=>{
  const c=context('regular',week);expect(c).toMatchObject({key,currentWeek:week,competitionActive:true,decisionSeason:2026});expect(seasonFocus(c)).toBeNull();
 });
 it.each(['pre','off','post'])('%s week 1 is never fantasy Week 1',type=>{
  const c=context(type,1);expect(c.currentWeek).toBe(0);expect(c.competitionActive).toBe(false);expect(c.key).not.toBe('regular');
 });
 it('keeps the fantasy championship in Week 17; NFL Week 18 is results',()=>{
  expect(context('regular',18)).toMatchObject({key:'results',currentWeek:18,competitionActive:false,resultSeason:2026,resultsWeek:18,decisionSeason:2027});
 });
 it('keeps January NFL playoff week numbers out of fantasy advice',()=>{
  expect(context('post',3,{now:new Date('2027-01-25T12:00:00Z')})).toMatchObject({key:'results',currentWeek:0,resultSeason:2026,decisionSeason:2027});
 });
 it('carries last season’s results into the offseason without calling it live',()=>{
  const c=context('off',0,{nfl:{season:2027,season_type:'off',week:0}});
  expect(c).toMatchObject({key:'offseason',decisionSeason:2027,resultSeason:2026,competitionActive:false});expect(seasonFocus(c).href).toBe('#/keepers');
 });
 it('follows a pending draft, then live/paused draft, then preseason',()=>{
  const draft={season:2026,league_id:'dfl',status:'pre_draft',start_time_ms:Date.parse('2026-08-20T23:00:00Z')};
  expect(context('pre',1,{draft})).toMatchObject({key:'draft-prep',draftAt:'2026-08-20T23:00:00.000Z'});
  expect(context('pre',1,{draft:{...draft,status:'drafting'}}).key).toBe('draft-live');
  const paused=context('pre',1,{draft:{...draft,status:'paused'}});expect(paused.label).toBe('Draft paused');expect(seasonFocus(paused).title).toBe('The clock is paused');
  expect(context('pre',1,{draft:{...draft,status:'complete'}}).key).toBe('preseason');
 });
 it('never invents a draft date or lets last year’s draft override a stage',()=>{
  expect(context('off',0,{draft:{season:2025,status:'drafting'}})).toMatchObject({key:'offseason',draftAt:null});
  expect(context('pre',1,{draft:{season:2026,status:'pre_draft'}})).toMatchObject({key:'draft-prep',draftAt:null});
  expect(context('regular',15,{draft:{season:2026,status:'drafting'}}).key).toBe('playoffs');
  expect(context('pre',1,{draft:{season:2026,league_id:'other',status:'drafting'}}).key).toBe('preseason');
 });
 it('does not fabricate Week 1 when the NFL state is unavailable',()=>{
  expect(appSeason()).toMatchObject({key:'unknown',currentWeek:0,competitionActive:false,season:null});
  for(const week of [null,0,-1,19,'bad',1.5])expect(context('regular',week).competitionActive).toBe(false);
 });
 it('does not revive last year’s league during the new NFL season',()=>{
  expect(context('regular',1,{league:{...league,season:2025}})).toMatchObject({competitionActive:false,currentWeek:0,resultSeason:2025});
 });
 it('uses the league season through New Year, including a renewed league',()=>{
  const c=context('post',1,{league:{...league,season:2027,status:'pre_draft'},draft:{season:2027,status:'pre_draft'},now:new Date('2027-01-10T12:00:00Z')});
  expect(c.decisionSeason).toBe(2027);expect(c.key).toBe('draft-prep');
 });
 it('uses the Chicago calendar day on either side of midnight',()=>{
  expect(leagueCalendarDate(new Date('2027-01-01T05:59:00Z'))).toBe('2026-12-31');expect(leagueCalendarDate(new Date('2027-01-01T06:01:00Z'))).toBe('2027-01-01');
 });
});

it('offers an archive instead of a self-linking results action when the league is not verified',()=>{
 const c=appSeason({nfl:{season:2026,season_type:'post',week:1}});expect(seasonFocus(c).href).toBe('#/facts?archive=weekly');
});

it('opens next season’s empty keeper board while retaining earlier boards and explicit Back choices',()=>{
 const rows=[{year:2025},{year:2026}],context={decisionSeason:2027};
 expect(keeperSeasonChoices(rows,context)).toEqual({years:[2027,2026,2025],selected:2027});
 expect(keeperSeasonChoices(rows,context,2025).selected).toBe(2025);
 expect(keeperSeasonChoices(rows,{decisionSeason:2026}).selected).toBe(2026);
});
