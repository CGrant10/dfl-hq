import {expect,it} from 'vitest';
import {playerGameHeadline,playerSeasonAverage,playerAverageMarkup,playerAvailabilityMarkup,playerRecentAverage} from './player-card-summary.js';
it('shows the selected game line with genuine zeroes and combined receiving/rushing TDs',()=>{
 expect(playerGameHeadline({rawStats:{rec:0,rec_yd:0,rec_td:0}},'WR')).toBe('0 rec · 0 yd');
 expect(playerGameHeadline({rawStats:{rec:8,rec_yd:120,rec_td:1,rush_td:1}},'WR')).toBe('8 rec · 120 yd · 2 TD');
 expect(playerGameHeadline({rawStats:{pass_yd:300,pass_td:2,pass_int:0,rush_yd:15}},'QB')).toBe('300 pass yd · 2 pass TD · 0 INT · 15 rush yd');
 expect(playerGameHeadline({state:'Yet to play',rawStats:{rec:0}},'WR')).toBe('');
 expect(playerGameHeadline({rawStats:{}},'WR')).toBe('');
});
it('uses actual season PPR totals and appearances without treating missing data as zero',()=>{
 expect(playerSeasonAverage({data:{a:{gp:4,pts_ppr:50}}},'a')).toEqual({value:12.5,games:4,stale:false});
 expect(playerSeasonAverage({data:{a:{gp:1,pts_ppr:0}},stale:true},'a')).toEqual({value:0,games:1,stale:true});
 for(const row of [{gp:0,pts_ppr:0},{gp:3},{gp:false,pts_ppr:3},{gp:2,pts_ppr:''}])expect(playerSeasonAverage({data:{a:row}},'a')).toBeNull();
 expect(playerSeasonAverage(null,'a')).toBeNull();expect(playerAverageMarkup(null)).toContain(' hidden');
});

it('omits redundant healthy/no-tag rows without claiming unknown availability',()=>{
 for(const tag of ['Healthy','No tag','Available',''])expect(playerAvailabilityMarkup({tag,availability:tag==='No tag'?'No injury tag in Sleeper':'Available'})).toBe('');
 expect(playerAvailabilityMarkup({tag:'Questionable',availability:'Latest Sleeper tag'})).toContain('Questionable');
 expect(playerAvailabilityMarkup({tag:'IR',availability:'Out',body:'Knee'})).toContain('data-availability="out"');
});
it('keeps actual availability details and escapes provider text',()=>{
 const html=playerAvailabilityMarkup({tag:'Q',availability:'Game-time decision',body:'Knee <report>'});
 expect(html).toContain('Game-time decision</span>');expect(html).toContain('<summary>Injury report</summary><p>Knee &lt;report&gt;');expect(html).toContain('data-availability="questionable"');expect(html).not.toContain('<report>');
});
it('uses completed appearances for recent form, retaining actual zeroes and excluding bye/DNP/live weeks',()=>{
 const model={week:7,state:'live',recent:[{week:2,points:40,rawStats:{gp:1}},{week:3,points:10,rawStats:{gp:1}},{week:4,points:0,rawStats:{gp:1}},{week:5,points:0,rawStats:{gp:0}},{week:6,points:20,rawStats:{gp:1}},{week:7,points:35,rawStats:{gp:1}}]};
 expect(playerRecentAverage(model)).toEqual({value:10,games:3,stale:false});
 expect(playerRecentAverage({...model,state:'final'}).value).toBeCloseTo(55/3);
 expect(playerRecentAverage({week:7,recent:[{week:6,points:15,rawStats:{}}]})).toBeNull();
});

it('labels inactive player cards without fabricating Week 0 or Week 1',async()=>{
 const {playerPeriodLabel}=await import('./player-card-summary.js');
 expect(playerPeriodLabel({season:2027,week:0,seasonContext:{label:'Preseason'}})).toBe('2027 · Preseason');
 expect(playerPeriodLabel({season:2026,week:17,state:'final'})).toBe('Final · Week 17');
});
