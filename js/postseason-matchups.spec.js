import {expect,it} from 'vitest';
import {reconcilePostseasonMatchups} from './postseason-matchups.js';
const rosters=[1,2,3,4].map(n=>({roster_id:n,owner_id:'owner'+n}));
const data={season:2026,week:15,games:[{matchup_id:1,roster1:1,roster2:2,user1:'owner1',user2:'owner2'},{matchup_id:2,roster1:3,roster2:4}],threads:[{matchup_id:1,post_id:11},{matchup_id:2,post_id:22}]};
it('replaces stale regular-season pairings with the live playoff pairs and owners',()=>{
 const rows=[{roster_id:1,matchup_id:1,points:0},{roster_id:3,matchup_id:1,points:20},{roster_id:2,matchup_id:2,points:30},{roster_id:4,matchup_id:2,points:40}];
 const result=reconcilePostseasonMatchups(data,rows,rosters);expect(result.games[0]).toMatchObject({roster1:1,roster2:3,user1:'owner1',user2:'owner3',score1:0,score2:20});expect(result.threads).toEqual([]);expect(data.games[0].roster2).toBe(2);
});
it('preserves discussion threads only when the game id and roster pair still agree',()=>{
 const rows=[{roster_id:2,matchup_id:1,points:0},{roster_id:1,matchup_id:1,points:0},{roster_id:3,matchup_id:2,points:0},{roster_id:4,matchup_id:2,points:0}];
 expect(reconcilePostseasonMatchups(data,rows,rosters).threads).toEqual(data.threads);
});
it('retains score overrides including zero and does not manufacture a game for a bye',()=>{
 const rows=[{roster_id:1,matchup_id:1,points:10,custom_points:0},{roster_id:2,matchup_id:1,points:-2},{roster_id:3,matchup_id:null},{roster_id:4,matchup_id:null}];
 const next=reconcilePostseasonMatchups(data,rows,rosters);expect(next.games).toHaveLength(1);expect(next.games[0]).toMatchObject({score1:0,score2:-2});
});
it.each([[],[{roster_id:1,matchup_id:1}],[{roster_id:1,matchup_id:1},{roster_id:1,matchup_id:1}],[{roster_id:1,matchup_id:1},{roster_id:99,matchup_id:1}]])('holds an unavailable or incomplete slate instead of showing stale opponents',rows=>{
 expect(()=>reconcilePostseasonMatchups(data,rows,rosters)).toThrow();
});
