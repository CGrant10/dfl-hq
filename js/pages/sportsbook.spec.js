import { it, expect, vi } from 'vitest';
const { markets, outcomes, bets, perms, trends, recap, ticketWrite, seasonClock } = vi.hoisted(() => ({
  /* Flipped by the commissioner test below. */
  ticketWrite: {pending:null},
  seasonClock:{current:{season:2026,currentWeek:4,seasonContext:{key:'regular',label:'Regular season',competitionActive:true,decisionSeason:2026}}},
  perms: { sportsbook: false },
  markets: [
    {id:1,category:'Fantasy',status:'open',title:'Team <A> vs B',auto_key:'matchup:2026:3:1'},
    {id:2,category:'Fantasy',status:'open',title:'C vs D',auto_key:'matchup:2026:3:2'}
  ],
  outcomes: [
    {id:2,market_id:1,label:'Team <A>',odds_american:-150},
    {id:3,market_id:1,label:'B',odds_american:130},
    {id:4,market_id:2,label:'C',odds_american:110}
  ],
  /* Mutated by the entry test below; empty for the first one. */
  bets: [],
  recap: {available:false},
  trends: [
    {outcome_id:2,market_id:1,outcome_label:'Team <A>',market_title:'Team <A> vs B',ticket_count:3,bettor_count:2,pick_share:60},
    {outcome_id:4,market_id:2,outcome_label:'C',market_title:'C vs D',ticket_count:2,bettor_count:2,pick_share:40}
  ]
}));
vi.mock('../supabase.js', () => ({hasPermission:name=>!!perms[name], privilegedFunctionHeaders:()=>({}), edge:()=>({functions:{invoke:async()=>({data:{monthlyEventObjects:0},error:null})}}), db:()=>({
  rpc:async name=>name==='sportsbook_dismiss_bet'&&ticketWrite.pending?await ticketWrite.pending:({data:name==='sportsbook_touch_wallet'?[{balance:2400,claimable:0,claimable_days:0}]:name==='sportsbook_my_live_account'?{member_id:1,balance:2400,bets,ledger:[]}:name==='sportsbook_my_bets'?bets:name==='sportsbook_trending_picks'?trends:name==='sportsbook_weekly_recap'?recap:[],error:null}),
  from:table=>{const query={select:()=>query,order:()=>query,limit:()=>query,range:()=>query,in:()=>query,eq:()=>query,neq:()=>query,then:resolve=>resolve({data:table==='sportsbook_markets'?markets:outcomes,error:null})};return query;}
})}));
vi.mock('../members.js',()=>({
  currentMember:()=>({id:1,display_name:'Preview'}),
  loadMemberDirectory:async()=>[{id:1,display_name:'Owner A',team_name:'Team <A>',profile_image:'https://example.com/team-a.jpg',accent_color:'#22C7A9'}]
}));
vi.mock('../sleeper.js',()=>({loadNflState:async()=>({data:{season:'2026',week:4}}),loadPlayers:async()=>({})}));
vi.mock('../league-state.js',()=>({loadLeagueState:async()=>seasonClock.current}));
vi.mock('../sportsbook-ticket.js',()=>({shareTicket:vi.fn()}));
import { render,leave } from './sportsbook.js';

const fakeView=()=>({dataset:{},innerHTML:'',querySelectorAll:()=>[],querySelector:()=>null,append(){},addEventListener(){}});

it('renders the real markets and wallet with separate accessible ticket panel', async()=>{
  const view=fakeView();
  await render(view);
  expect(view.innerHTML).toContain('2,400');
  expect(view.innerHTML).toContain('Team &lt;A&gt;');
  expect(view.innerHTML).toContain('https://example.com/team-a.jpg');
  expect(view.innerHTML).toContain('--team-accent:#22C7A9');
  expect(view.innerHTML).toContain('data-bet-outcome="2"');
  expect(view.innerHTML).toContain('id="sb-tickets" role="region" aria-label="My bets" hidden');
  expect(view.innerHTML).toContain('No tickets yet');
  expect(view.innerHTML).toContain('Trending picks');
  expect(view.innerHTML).toContain('3 tickets');
  expect(view.innerHTML).toContain('2 bettors &middot; 60% of picks');
  expect(view.innerHTML).toContain('data-book-projection');
});

it('keeps the NFL clock distinct from the week attached to fantasy markets', async()=>{
  const view=fakeView();
  await render(view);
  expect(view.innerHTML).toContain('data-fantasy-week="3"');
  expect(view.innerHTML).toContain('data-book-clock-week="4"');expect(view.innerHTML).toContain('data-book-clock-season="2026"');
  expect(view.innerHTML).not.toContain('WEEK 1');
});

it('offers no slip bar until something is picked', async()=>{
  const view=fakeView();
  await render(view);
  expect(view.innerHTML).not.toContain('sb-slipbar');
  /* Every price is a toggle, so every row has to say whether it is on. */
  expect(view.innerHTML).toContain('aria-pressed="false"');
});

it('shows live ticket progress against the accepted line', async()=>{
  bets.push({id:31,stake:25,odds_american:-110,potential_payout:47,status:'open',pick_count:1,legs:[{
    outcome_id:2,market_id:1,label:'Over 14.5',market:'Player receiving yards',odds_american:-110,status:'open',
    accepted_line:14.5,provider_line:15.5,provider_score:17,provider_side:'over',market_status:'locked',category:'Player Props'
  }]});
  const view=fakeView();await render(view);
  expect(view.innerHTML).toContain('17 / 14.5');expect(view.innerHTML).toContain('Winning');expect(view.innerHTML).toContain('role="progressbar"');
  expect(view.innerHTML).not.toContain('Automatic grading follows the final stat');
  bets.length=0;
});

it('keeps NFL props out of new betting without removing ticket support', async()=>{
  markets.push({id:22,category:'Player Props',source:'provider',status:'open',title:'Player One · Rushing yards',provider_event_id:'game-1',lore_note:'AAA @ BBB · Book consensus 54.5',closes_at:'2099-01-01'});
  outcomes.push({id:44,market_id:22,label:'Over 54.5',odds_american:-110,provider_side:'over'},{id:45,market_id:22,label:'Under 54.5',odds_american:-110,provider_side:'under'});
  const view=fakeView();await render(view);
  expect(view.innerHTML).not.toContain('id="sb-prop-search"');
  expect(view.innerHTML).not.toContain('AAA @ BBB');
  expect(view.innerHTML).not.toContain('data-prop-game');
  markets.pop();outcomes.splice(-2);
});

it('renders the shareable weekly sportsbook aftermath when tickets were graded', async()=>{
  Object.assign(recap,{available:true,tickets:8,sinRisked:500,startsAt:'2026-09-22T05:00:00Z',endsAt:'2026-09-29T05:00:00Z',biggestWinner:{team_name:'Chaos Club',net:420,pick_count:4},worstBeat:{team_name:'Bad Beats',potential_payout:900,pick_count:5},mostProfitable:{team_name:'Chaos Club',net:420},funniestFailure:{team_name:'Bad Beats',pick_count:5,stake:50,potential_payout:900}});
  const view=fakeView();await render(view);
  expect(view.innerHTML).toContain('Sportsbook aftermath');
  expect(view.innerHTML).toContain('Chaos Club');
  expect(view.innerHTML).toContain('HOUSE VICTIM');
  Object.keys(recap).forEach(key=>delete recap[key]);recap.available=false;
});

it('draws a multi-pick entry as one ticket with its legs, and offers a pull', async()=>{
  bets.push({
    id:9,stake:100,odds_american:2200,potential_payout:2300,status:'open',pick_count:2,
    legs:[
      {outcome_id:2,market_id:1,label:'Team <A>',market:'Team <A> vs B',odds_american:-150,status:'open'},
      {outcome_id:4,market_id:2,label:'C',market:'C vs D',odds_american:110,status:'open'}
    ]
  });
  const view=fakeView();
  await render(view);

  // One ticket, not two, and it counts its picks.
  expect(view.innerHTML).toContain('2-pick entry');
  expect((view.innerHTML.match(/class="card sb-ticket/g)||[]).length).toBe(1);
  // Both legs are drawn, and the escaping still holds inside them.
  expect(view.innerHTML).toContain('sb-leg-pick">Team &lt;A&gt;');
  expect(view.innerHTML).toContain('sb-leg-pick">C<');
  // Every market on it is open, so it can still be pulled back.
  expect(view.innerHTML).toContain('data-cancel-bet="9"');
  expect(view.innerHTML).not.toContain('data-dismiss-bet="9"');
  // And the board marks the legs the member is already holding.
  expect(view.innerHTML).toContain('sb-held');
});

it('offers dismiss instead of pull once an entry is graded', async()=>{
  bets.length=0;
  bets.push({
    id:11,stake:100,odds_american:-150,potential_payout:166,status:'lost',pick_count:1,
    settled_at:'2026-09-01T00:00:00Z',
    legs:[{outcome_id:2,market_id:1,label:'Team <A>',market:'Team <A> vs B',odds_american:-150,status:'lost'}]
  });
  const view=fakeView();
  await render(view);
  expect(view.innerHTML).toContain('data-dismiss-bet="11"');
  expect(view.innerHTML).not.toContain('data-cancel-bet="11"');
  bets.length=0;
});

/*
  THE GOLF STRANDING.

  9119470 removed the golf sportsbook by filtering golf off the board, and
  gave the ruling queue the same filter - so a golf market that had already
  taken bets could not be settled, voided, pulled or dismissed, and the
  stake sat out of the bankroll for good. These two tests are that bug.
*/
const golfMarket = {id:9,category:'Golf',status:'open',title:'DFL Golf 2026 — Moneyline',auto_key:'golf:4:match:2:moneyline',closes_at:'2026-08-01T00:00:00Z'};
const golfBet = {
  id:21,stake:150,odds_american:-120,potential_payout:275,status:'open',pick_count:1,
  legs:[{outcome_id:90,market_id:9,label:'DaGrapeApe',market:'DFL Golf 2026 — Moneyline',odds_american:-120,status:'open'}]
};

it('tells the owner why a golf ticket has no buttons instead of offering nothing', async()=>{
  markets.push(golfMarket);
  bets.length=0; bets.push(golfBet);
  const view=fakeView();
  await render(view);

  // The board still does not offer golf, and the ticket still cannot be
  // pulled (its line has closed) or dismissed (it is open) - but it says so.
  expect(view.innerHTML).not.toContain('data-cancel-bet="21"');
  expect(view.innerHTML).not.toContain('data-dismiss-bet="21"');
  expect(view.innerHTML).toContain('sb-ticket-stuck');
  expect(view.innerHTML).toContain('retired line');
  bets.length=0;
});

it('puts an off-board market in the ruling queue so the house can release the stake', async()=>{
  perms.sportsbook=true;
  const view=fakeView();
  await render(view);

  // The queue reaches it, labels why, and offers both the single void and
  // the bulk one - none of which existed for golf before.
  expect(view.innerHTML).toContain('Needs a ruling');
  expect(view.innerHTML).toContain('Golf · off the board');
  expect(view.innerHTML).toContain('data-void-market="9"');
  expect(view.innerHTML).toContain('data-void-retired="9"');

  perms.sportsbook=false;
  markets.pop();
});

it('keeps locked fantasy winner picks visible and disabled',async()=>{
 markets.push({id:99,category:'Fantasy',status:'open',title:'Locked A vs Locked B',auto_key:'matchup:2026:4:1',closes_at:'2026-01-01'});
 outcomes.push({id:991,market_id:99,label:'Locked A',odds_american:-110});
 const view=fakeView();await render(view);
 expect(view.innerHTML).toContain('data-fantasy-week="4"');
 expect(view.innerHTML).toContain('LOCKED');
 expect(view.innerHTML).toContain('data-market-state="locked"');
 expect(view.innerHTML).toMatch(/data-bet-outcome="991"[^>]*disabled/);
 expect(view.innerHTML).toMatch(/data-bet-outcome="2"[^>]*aria-pressed="false"/);
 markets.pop();outcomes.pop();
});

it('keeps every fantasy matchup in the same grid and highlights the member even after locking',async()=>{
 const view=fakeView();await render(view);
 expect(view.innerHTML).not.toContain('sb-featured-line');expect(view.innerHTML).not.toContain('sb-fantasy-games');
 expect((view.innerHTML.match(/<article class="card sb-market/g)||[])).toHaveLength(2);
 expect((view.innerHTML.match(/data-your-matchup/g)||[])).toHaveLength(1);
 expect(view.innerHTML).toContain('Your matchup');
 const status=markets[0].status;markets[0].status='locked';
 try{await render(view);expect(view.innerHTML).toContain('data-your-matchup');expect(view.innerHTML).toContain('LOCKED');}
 finally{markets[0].status=status;}
});


it('does not reopen the Book when a ticket action finishes after leaving',async()=>{
  bets.push({id:91,status:'won',stake:25,odds_american:-110,potential_payout:47,legs:[]});
  const view=fakeView();let handler;view.addEventListener=(_type,fn)=>handler=fn;view.contains=()=>true;
  await render(view);view.isConnected=true;
  let resolve;ticketWrite.pending=new Promise(done=>resolve=done);
  const button={dataset:{dismissBet:'91'},hasAttribute:name=>name==='data-dismiss-bet',isConnected:false};
  const action=handler({target:{closest:()=>button}});leave();view.innerHTML='Other page';resolve({data:true,error:null});await action;
  expect(view.innerHTML).toBe('Other page');expect(view._bookTicketBusy).toBe(false);
  ticketWrite.pending=null;bets.length=0;
});

it('keeps the locked current week ahead of collapsed open early lines',async()=>{
 markets.push({id:301,category:'Fantasy',status:'locked',title:'Current A vs Current B',auto_key:'matchup:2026:4:1'},
  {id:302,category:'Fantasy',status:'open',title:'Early A vs Early B',auto_key:'matchup:2026:5:1'});
 outcomes.push({id:3011,market_id:301,label:'Current A',odds_american:120},{id:3021,market_id:302,label:'Early A',odds_american:120});
 try{const v=fakeView();await render(v);expect(v.innerHTML.indexOf('data-fantasy-week="4"')).toBeLessThan(v.innerHTML.indexOf('data-fantasy-week="5"'));expect(v.innerHTML).toMatch(/<details[^>]*sb-early-lines[^>]*data-fantasy-week="5"[^>]*><summary>/);expect(v.innerHTML).not.toMatch(/<details[^>]*sb-early-lines[^>]* open/);}
 finally{markets.splice(-2);outcomes.splice(-2)}
});
it('keeps settled current results on the board while next-week lines are open',async()=>{
 markets.push({id:303,category:'Fantasy',status:'settled',title:'Final A vs Final B',auto_key:'matchup:2026:4:1'});
 outcomes.push({id:3031,market_id:303,label:'Final A',odds_american:120,is_winner:true});
 try{const v=fakeView();await render(v);expect(v.innerHTML).toContain('Final A');expect(v.innerHTML).toContain('data-fantasy-period="current"');expect(v.innerHTML).toMatch(/data-bet-outcome="3031"[^>]*disabled/);}
 finally{markets.pop();outcomes.pop()}
});

it('deduplicates selected outcomes when their markets are already loaded',async()=>{
 bets.push({id:101,status:'open',stake:25,odds_american:-150,potential_payout:41,legs:[{outcome_id:2,market_id:1,label:'Team <A>',status:'open',odds_american:-150}]});
 try{const view=fakeView();await render(view);expect((view.innerHTML.match(/data-bet-outcome="2"/g)||[])).toHaveLength(1);expect((view.innerHTML.match(/data-bet-outcome="3"/g)||[])).toHaveLength(1);}finally{bets.length=0;}
});

it('does not call NFL postseason Week 1 a new fantasy slate or hide existing tickets',async()=>{
 const original=seasonClock.current;seasonClock.current={season:2026,currentWeek:0,seasonContext:{key:'results',label:'Season results',competitionActive:false,decisionSeason:2027,resultSeason:2026}};
 try{const view=fakeView();await render(view);expect(view.innerHTML).toContain('data-book-clock-week=""');expect(view.innerHTML).not.toContain('data-fantasy-period="current"');expect(view.innerHTML).toContain('data-fantasy-period="previous"');expect(view.innerHTML).toContain('Season results');expect(view.innerHTML).toContain('id="sb-tickets"');}finally{seasonClock.current=original;leave();}
});
