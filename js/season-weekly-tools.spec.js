import {it,expect,vi} from 'vitest';
const rpc=vi.hoisted(()=>vi.fn());
vi.mock('./supabase.js',()=>({db:()=>({rpc,from:vi.fn()})}));
vi.mock('./members.js',()=>({currentMember:()=>null}));
vi.mock('./fact-share.js',()=>({shareFact:vi.fn()}));
import {mountTrivia} from './league-trivia.js';
it('does not query or open a live fantasy quiz during preseason or the NFL playoffs',async()=>{
 for(const key of ['preseason','offseason','results']){const host={innerHTML:'',isConnected:true};await mountTrivia(host,{season:2026,currentWeek:0,seasonContext:{key,competitionActive:false}},[]);expect(host.innerHTML).toContain('No active weekly quiz');}
 expect(rpc).not.toHaveBeenCalled();
});
