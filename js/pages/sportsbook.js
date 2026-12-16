import {confirmCabinetAction} from '../cabinet-feedback.js';
import {revealSportsbookTicket} from '../sportsbook-ticket-route.js';
import {ticketAftermath} from '../football-ink-model.js';
import {fantasyMarketKey,fantasyOutcomeResult,withFantasyLegResult,bookLegResult,bookEntryResult,pendingBookReturn} from '../sportsbook-fantasy-results.js';
import {mountSheetDrag,enterSheet,exitSheet} from '../sheet-drag.js';
import { fitDialogToViewport } from '../dialog-viewport.js';
import {currentSportsbookNames} from '../current-team-names.js';
import { cancelUiMotion, cancelUiExit, exitUi } from '../ui-motion.js';
import {disclosure,wirePageDisclosures,readPageChoice,savePageChoice} from "../page-disclosure.js";
import { loadLeagueState } from "../league-state.js";
import { sportsbookWeekCaption, fantasyWeekGroups } from "../sportsbook-fantasy-weeks.js";
import {fantasySeasonPhase} from '../fantasy-season-phase.js';
import { selectFeaturedProps, groupPropPlayers } from "../sportsbook-featured-props.js";
import { propLine } from "../sportsbook-core-props.js";
import { loadPropIndex, loadPropGame, loadMarketOutcomes } from "../sportsbook-loading.js";
import { enterBookVisit, saveBookVisit, readBookState, writeBookState } from "../sportsbook-view-state.js";
import {mountSportsbookLive} from '../sportsbook-live.js';
import {createSettlementTracker,loadBookAccount,loadBookWallet} from '../sportsbook-settlement.js';
import {animateBankroll,revealTicketResult,updateBookQuote} from '../sportsbook-account-motion.js';
import {patchGameDay} from '../game-day-dom.js';
// =====================================================================
// DFL Sportsbook - fake SIN, real DFL consequences.
// =====================================================================
import { db, edge, hasPermission, privilegedFunctionHeaders } from "../supabase.js";
import { currentMember } from "../members.js";
import { esc, toast } from "../ui.js";
import { parseStake, entryReturn, combineOdds, MAX_PICKS } from "../sportsbook-slip.js";
import { shareTicket, shareSportsbookRecap } from "../sportsbook-ticket.js";
import { teamPortrait } from "../team-presentation.js";
import {replayIcon} from '../replay-icons.js';
import {slipIcons} from '../share-slip-icons.js';
import {ticketLegView,ticketPreviewIndices} from '../sportsbook-live-ticket.js';
import {nflTeams,team as nflTeam} from '../nfl-teams.js';
import { loadPickemBoard, pickemMarkup, wirePickem, patchPickemGameContext } from "../sportsbook-pickem.js";
import { sleeperPropImporterMarkup, wireSleeperPropImporter } from "../sleeper-prop-import-ui.js";
import { propMarketMeta, propGameNames, propMatches, readPropFavorites, sortPropRows, togglePropFavorite } from "../sportsbook-props.js";

const fmtOdds=n=>n===null||n===undefined||String(n).trim()===''||!Number.isFinite(Number(n))?'—':Number(n)>0?`+${Number(n)}`:String(Number(n));
const fmtTime=v=>v?new Date(v).toLocaleString([],{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"";
const isOpen=m=>m.status==="open"&&(!m.closes_at||new Date(m.closes_at)>new Date());
const isGolf=m=>m.category==="Golf"||String(m.auto_key||"").startsWith("golf:");
const ACTIVE_BOOK_CATEGORIES=new Set(["Fantasy"]);
const isBookCategory=m=>ACTIVE_BOOK_CATEGORIES.has(String(m?.category||""))&&!!fantasyMarketKey(m);
const num=n=>Number(n||0).toLocaleString();

/*
  THE MIGRATION MIGHT NOT BE RUN YET.

  Every SQL file in this repo is applied by hand in the Supabase editor, so the
  app has to survive the window where the code is newer than the database. The
  claim button already set the pattern: say WHICH FILE to run rather than
  printing PostgREST's own "function does not exist" at a league member.
*/
const MIGRATE="Run sportsbook_entries_schema.sql in Supabase";
const needsMigration=err=>/does not exist|schema cache|Could not find the function/i.test(err?.message||"");

// Market keys identify the slate; the masthead uses the actual NFL clock.
const matchupKey=m=>String(m.auto_key||"").match(/^matchup:(\d+):(\d+):/);
function scopeOf(markets){
  const keys=(markets||[]).map(matchupKey).filter(Boolean);
  if(!keys.length)return null;
  const[,season,week]=keys[0];
  return keys.every(k=>k[1]===season&&k[2]===week)?{season:Number(season),week:Number(week)}:null;
}

/*
  THE SLIP LIVES OUTSIDE render().

  render() redraws the whole route from scratch after every claim, every
  placed entry and every pull, so picks held in the view would not survive
  the first thing a member does. It is a module-level array of outcome ids -
  the smallest thing that can be rebuilt into a slip from fresh market rows,
  which matters because a line can move or close while picks are sitting in
  it. Ids, never prices: the price is re-read on every draw and re-checked
  against the database before anything is placed.
*/
let slip=[];
let slipStake=null,slipStakeMember=null,stopSlipDrag=null,stopSlipReserve=()=>{};
const propGameCache=new Map();
let stopLive=null,stopBankroll=()=>{},activeBook=null,renderGeneration=0;

/* The Sportsbook is intentionally allowed to open even when the member
   directory is unavailable: the moneyline still works with initials. In the
   normal app this resolves from members.js' shared cache, so adding faces and
   club colours costs no extra database trip after boot. Keeping the import
   optional also makes old/offline installs degrade cleanly. */
async function loadSportsbookIdentities(){
  try{
    const membersModule=await import("../members.js");
    return typeof membersModule.loadMemberDirectory==="function"
      ? await membersModule.loadMemberDirectory() : [];
  }catch{return []}
}

export async function render(view){
  leave();activeBook=view;const generation=renderGeneration;
  const active=()=>view.isConnected&&generation===renderGeneration&&String(currentMember()?.id)===String(me.id);
  const me=currentMember();
  if(me)enterBookVisit(view,me.id);
  if(!me){view.innerHTML=`<header class="page-head"><h1>Sportsbook</h1></header><section class="card profile-entry"><h2>Open your book</h2><p>Choose your league profile to see your bankroll, picks and tickets.</p><button type="button" class="btn" data-open-profile>Choose your profile</button></section>`;return}
  const canBook=hasPermission("sportsbook");
  const refreshing=!!view.querySelector('#sportsbook-wrap');
  if(refreshing)writeBookState(me.id,{scroll:window.scrollY});
  else view.innerHTML=`<h1>DFL Sportsbook</h1><div class="card"><div class="card-body muted">Opening the book…</div></div>`;
  let wallet,ledger,leaders,markets,outcomes,bets,trends,members,pickem,recap,leagueWeek={},feedStatus={};
  try{
    wallet=await loadBookWallet(db());
    const account=await loadBookAccount(db(),me.id);
    const ticketIds=[...new Set(account.bets.flatMap(b=>{
      let legs=b.legs;if(typeof legs==='string')try{legs=JSON.parse(legs)}catch{legs=[]}
      return [b.market_id,...(Array.isArray(legs)?legs.map(l=>l.market_id):[])].filter(id=>id!=null);
    }))];
    const [mr,propMarkets,fantasyMarkets]=await Promise.all([
      db().from("sportsbook_markets").select("*").neq("source","provider").order("created_at",{ascending:false}).limit(100),
      ticketIds.length?db().from("sportsbook_markets").select("*").in("id",ticketIds):Promise.resolve({data:[],error:null}),
      db().from("sportsbook_markets").select("*").eq("category","Fantasy").order("closes_at",{ascending:false}).limit(36)
    ]);
    const propIndex=[];
    if(mr.error||propMarkets.error||fantasyMarkets.error)throw mr.error||propMarkets.error||fantasyMarkets.error;
    const discovered=new Map([...propIndex,...(mr.data||[]),...(propMarkets.data||[]),...(fantasyMarkets.data||[])].map(market=>[String(market.id),market]));
    // Reload selected picks only, including markets that closed while away.
    let selectedOutcomes=[];
    if(slip.length){const result=await db().from("sportsbook_outcomes").select("*").in("id",slip);if(result.error)throw result.error;selectedOutcomes=result.data||[];
      const ids=[...new Set(selectedOutcomes.map(row=>row.market_id))];
      if(ids.length){const result=await db().from("sportsbook_markets").select("*").in("id",ids);if(result.error)throw result.error;for(const row of result.data||[])discovered.set(String(row.id),row)}
    }
    markets=[...discovered.values()];
    const marketIds=markets.filter(m=>!m._lazy).map(m=>m.id);
    const outcomePages=async()=>({data:[...await loadMarketOutcomes(db(),marketIds),...selectedOutcomes],error:null});
    const[lr,br,or,btr,tr,memberRows,pickemBoard,recapResult,feedResult,nfl]=await Promise.all([
      Promise.resolve({data:account.ledger,error:null}),
      db().rpc("sportsbook_leaderboard"),
      outcomePages(),
      Promise.resolve({data:account.bets,error:null}),
      db().rpc("sportsbook_trending_picks",{row_limit:3}),
      loadSportsbookIdentities(),
      loadPickemBoard().catch(()=>({available:false})),
      db().rpc("sportsbook_weekly_recap",{}),
      canBook?edge().functions.invoke("sync-sportsbook-feed",{body:{action:"status"},headers:privilegedFunctionHeaders()}):Promise.resolve({data:null,error:null}),
      loadLeagueState().catch(()=>null)
    ]);
    const err=lr.error||br.error||or.error||btr.error;if(err)throw err;
    wallet.balance=account.balance;ledger=lr.data||[];leaders=br.data||[];outcomes=[...new Map((or.data||[]).map(row=>[String(row.id),row])).values()];bets=btr.data||[];trends=tr.error?[]:tr.data||[];members=memberRows||[];pickem=pickemBoard;recap=recapResult.error?null:recapResult.data;feedStatus=feedResult?.data||{};leagueWeek={seasonContext:nfl?.seasonContext,season:Number(nfl?.season||pickemBoard?.season),week:nfl?.seasonContext&&!nfl.seasonContext.competitionActive?0:Number(nfl?.currentWeek||pickemBoard?.week)};
  }catch(err){if(generation!==renderGeneration)return;if(refreshing)toast('The book could not refresh. Try again.',true);else{view.innerHTML=`<h1>DFL Sportsbook</h1><section class="state is-error" role="alert"><h2>The book could not load</h2><button class="btn" type="button" data-book-load-retry data-route-retry>Retry</button></section>`;}return}
  if(generation!==renderGeneration)return;

  ({markets,outcomes,bets,trends,recap}=currentSportsbookNames({markets,outcomes,bets,trends,recap},members));
  const byMarket=new Map();
  for(const o of outcomes){const k=String(o.market_id);if(!byMarket.has(k))byMarket.set(k,[]);byMarket.get(k).push(o)}
  const marketMap=new Map(markets.map(m=>[String(m.id),m])),outcomeMap=new Map(outcomes.map(o=>[String(o.id),o]));
  const available=markets.filter(m=>isOpen(m)&&isBookCategory(m)&&!isGolf(m));
  const open=available;
  const lockedFantasy=markets.filter(m=>matchupKey(m)&&["open","locked"].includes(m.status)&&!isOpen(m));
  const lastLocked=lockedFantasy.map(m=>matchupKey(m).slice(1,3).map(Number)).sort((a,b)=>b[0]-a[0]||b[1]-a[1])[0];
  const lockedMatchups=lockedFantasy.filter(m=>{const key=matchupKey(m);return Number(key[1])===lastLocked?.[0]&&Number(key[2])===lastLocked?.[1]});
  const currentMatchups=markets.filter(m=>{const key=fantasyMarketKey(m);return key?.season===leagueWeek.season&&key.week===leagueWeek.week});
  const boardMarkets=markets.filter(m=>isBookCategory(m));
  const onBoard=new Set(open.map(m=>String(m.id)));
  /*
    OFF THE BOARD, AND WHY THAT USED TO TRAP MONEY.

    The board shows Fantasy markets only - the golf sportsbook was removed
    in 9119470 - and the ruling queue was given the SAME filter. So a golf
    market that had already taken bets went to a place with no exit: it
    could not be settled, because no commissioner screen listed it; it
    could not be voided, for the same reason; the owner could not pull
    their ticket, because a pull is refused once a market locks; and they
    could not dismiss it, because dismissing an open ticket is refused on
    purpose. The stake sat out of the bankroll permanently.

    So the queue is now defined by what the BOARD cannot reach rather than
    by category: anything locked, plus anything still open that the board
    does not offer or whose clock has run out. Golf lands in it, and so
    does any category filtered off the board in future.
  */
  const rulings=markets.filter(m=>
    (m.status==="locked"||m.status==="open")
    && !onBoard.has(String(m.id))
    && !(m.source==="provider"&&isBookCategory(m))
    && (m.status==="locked"||isGolf(m)||!isBookCategory(m)||!isOpen(m)));

  /* A pick whose line closed while it sat in the slip is dropped here rather
     than at submit time, so the slip on screen is always placeable. */
  const before=slip.length;
  slip=slip.filter(id=>{const o=outcomeMap.get(String(id));const m=o&&marketMap.get(String(o.market_id));return !!m&&isOpen(m)});
  if(slip.length<before)toast(`${before-slip.length} pick${before-slip.length===1?"":"s"} dropped: the line closed`,true);

  view.innerHTML=`<div id="sportsbook-wrap" data-book-clock-week="${leagueWeek.week||''}" data-book-clock-season="${leagueWeek.season||''}" class="sb-lineboard${slip.length?' has-slip':''}">
    <header class="sb-masthead page-identity"><div class="sb-brand"><h1>Sportsbook</h1><button type="button" class="linkbtn sb-my-bets" aria-controls="sb-tickets" aria-expanded="false" data-sb-view="tickets" data-sb-tab="tickets">My bets <span>${bets.filter(b=>b.status==="open").length}</span></button></div><div class="sb-account"><div class="sb-wallet" aria-label="Bankroll"><small>BANKROLL</small><strong data-book-balance>${num(wallet?.balance)}</strong><span>SIN</span></div>${bankrollCard(wallet)}</div></header>
    <div class="sb-tabs" role="tablist" aria-label="Sportsbook views"><button type="button" role="tab" aria-selected="true" aria-controls="sb-markets" id="sb-tab-markets" data-sb-view="markets" data-sb-tab="markets" data-sb-product="book">Fantasy</button><button type="button" role="tab" aria-selected="false" aria-controls="sb-pickem-panel" id="sb-tab-pickem" data-sb-view="pickem" data-sb-product="pickem" tabindex="-1">Pick’em</button></div>
    <div id="sb-book-panel">
    <div id="sb-markets" role="tabpanel" aria-labelledby="sb-tab-markets">
    ${leagueWeek.seasonContext&&!leagueWeek.seasonContext.competitionActive?`<p class="season-status sb-season-context">${esc(leagueWeek.seasonContext.label)} · Fantasy archive</p>`:''}
    ${categoryBoard(boardMarkets,byMarket,bets,canBook,outcomeMap,marketMap,members,me.id,leagueWeek)}

    </div>
    <div id="sb-tickets" role="region" aria-label="My bets" hidden>
    ${ticketsMarkup(bets,marketMap,outcomeMap)}
    </div>
    <div class="sb-book-extras"><details id="sb-book-reference" class="sb-secondary sb-book-reference"><summary>Book stats & receipts</summary><div class="clarity-detail-body">${disclosure("sportsbook-trends","Trending picks",`${trends.length} picks`,trendingPicks(trends))}
    ${recap?.available ? `<details class="sb-secondary"><summary>Last week’s sportsbook recap</summary>${weeklyRecapMarkup(recap)}</details>` : ""}

    <details class="sb-secondary"><summary>SIN leaderboard</summary><section class="block"><div class="card"><div class="card-body">${leaders.length?leaders.slice(0,12).map((r,i)=>`<div class="row" style="justify-content:space-between;padding:6px 0"><span><strong>${i+1}.</strong> ${esc(r.display_name)}</span><strong>${num(r.balance)} SIN</strong></div>`).join(""):`<span class="muted">No bankrolls yet.</span>`}</div></div></section></details>
    <details class="card"><summary class="card-title">Receipts</summary><div class="card-body" data-book-ledger>${ledgerMarkup(ledger)}</div></details></div></details>
    ${canBook&&rulings.length?rulingQueue(rulings,byMarket):""}
    ${canBook?`<details class="sb-secondary sb-book-tools"><summary>Book controls</summary>${refreshFeedControl(feedStatus)}</details>`:""}
    </div>
    <div id="sb-pickem-panel" role="tabpanel" aria-labelledby="sb-tab-pickem" hidden>${pickemMarkup(pickem,esc,canBook)}</div>
    ${slipBar(slip,outcomeMap,marketMap)}
    </div>
  </div>`;
  /* The share and pull handlers need the rows behind the buttons they drew. */
  view.__bets=bets;
  const refreshSlip=wireSlipAndPicks(view,outcomeMap,marketMap,wallet);
  rememberView(view,me.id);
  wirePickem(view,pickem,()=>render(view));wireFeedRefresh(view);
  wireMarketActivities(view,{...leagueWeek,games:pickem?.games||[]});wirePageDisclosures(view);wireBookTabs(view,me.id);wireClaim(view,active);wireTicketActions(view,marketMap,outcomeMap,me,()=>view._refreshFantasy?.({paint:false}));wirePropFilters(view,me.id,{byMarket,bets,canBook,outcomeMap,marketMap,members});wireRecapShare(view,recap);revealSportsbookTicket(view);
  if(canBook)wireCommissioner(view);
  const noticeSettlements=createSettlementTracker(bets,globalThis.localStorage,me.id),recentSettled=new Set();
  wallet ||= {balance:0};
  const accountStatus=failed=>{
    let status=view.querySelector('[data-book-account-status]');
    if(!status&&failed){status=document.createElement('p');status.dataset.bookAccountStatus='';status.className='sb-empty';status.setAttribute('role','status');view.querySelector('#sb-tickets')?.before(status);}
    if(status){status.hidden=!failed;status.textContent=failed?'Account refresh unavailable. Showing the last checked tickets and balance.':'';}
  };
  const updateAccount=(account,{forceTickets=false}={})=>{
    accountStatus(false);
    const fresh=currentSportsbookNames({markets:[...marketMap.values()],outcomes:[...outcomeMap.values()],bets:account.bets},members).bets;
    const moments=noticeSettlements(fresh);for(const bet of moments)recentSettled.add(String(bet.id));
    const panel=view.querySelector('#sb-tickets'),focused=document.activeElement;
    const anchor=focused&&panel.contains(focused)?focused:[...panel.querySelectorAll('.sb-ticket')].find(node=>{const box=node.getBoundingClientRect();return box.height>0&&box.bottom>70&&box.top<innerHeight;});
    const top=anchor?.getBoundingClientRect().top,focusedCard=focused?.closest('.sb-ticket')?.id;
    if(forceTickets||JSON.stringify(fresh)!==JSON.stringify(bets)){
      const order=[...panel.querySelectorAll('[data-live-tickets] .sb-ticket')].map(node=>node.dataset.ticketId);
      bets=fresh;view.__bets=bets;
      patchGameDay(panel,ticketsMarkup(bets,marketMap,outcomeMap,recentSettled,order));wirePageDisclosures(panel);
      view.querySelector('[data-sb-tab="tickets"] span').textContent=String(bets.filter(b=>b.status==='open').length);
      const held=heldOutcomes(bets,marketMap,outcomeMap);
      for(const button of view.querySelectorAll('[data-bet-outcome]')){const own=held.has(button.dataset.betOutcome);button.classList.toggle('is-mine',own);const name=button.querySelector('.sb-outcome-name')||button.querySelector(':scope > span');const badge=name?.querySelector('.sb-held');if(!own)badge?.remove();else if(name&&!badge){const label=document.createElement('small');label.className='sb-held';label.textContent='Held';name.append(label);}}
      if(focusedCard&&focused.isConnected&&document.activeElement!==focused)focused.focus({preventScroll:true});
      if(focusedCard&&!focused.isConnected)view.querySelector(`#${CSS.escape(focusedCard)} [data-share-ticket]`)?.focus({preventScroll:true});
      if(anchor?.isConnected){const shift=anchor.getBoundingClientRect().top-top;if(Math.abs(shift)>1)window.scrollBy(0,shift);}
    }
    if(JSON.stringify(account.ledger)!==JSON.stringify(ledger)){ledger=account.ledger;patchGameDay(view.querySelector('[data-book-ledger]'),ledgerMarkup(ledger));}
    if(wallet.balance!==account.balance){const before=Number(wallet.balance);wallet.balance=account.balance;stopBankroll();stopBankroll=animateBankroll(view.querySelector('[data-book-balance]'),before,account.balance);view.querySelector('.sb-slip[open]')?._bookBalanceChanged?.(account.balance);}
    for(const bet of moments){const node=view.querySelector(`#sb-ticket-${CSS.escape(String(bet.id))}`);if(node?.getBoundingClientRect().height)revealTicketResult(node,bet.status);}
    const wins=moments.filter(bet=>bet.status==='won'&&Number(bet.payout)>0);
    if(wins.length)window.dispatchEvent(new CustomEvent('dfl:moment',{detail:{kind:'payout',source:'sportsbook',ids:wins.map(b=>b.id)}}));
  };
  const lineStatus=(failed)=>{
    let status=view.querySelector('[data-book-live-status]');
    if(!status&&failed){status=document.createElement('p');status.dataset.bookLiveStatus='';status.className='sb-empty';status.setAttribute('role','status');view.querySelector('#sb-markets')?.prepend(status);}
    if(status){status.hidden=!failed;status.textContent=failed?'Refresh unavailable. Showing the last checked lines.':'';}
  };
  let fantasyTask=null,fantasyPainted='';
  const refreshFantasy=({paint=true,force=false}={})=>{
    if(!active())return Promise.resolve();
    if(fantasyTask)return fantasyTask;
    fantasyTask=(async()=>{
      let results=new Map(),projectionFailed=false;
      if(!leagueWeek.seasonContext||leagueWeek.seasonContext.competitionActive){try{const {loadFantasyBookProjections}=await import('../sportsbook-fantasy-projections.js');const projected=await loadFantasyBookProjections(db(),[...marketMap.values()],{force});if(active()&&!view.querySelector('.sb-slip[open]')){for(const button of view.querySelectorAll('[data-bet-outcome]')){const outcome=outcomeMap.get(button.dataset.betOutcome),value=projected.get(String(outcome?.market_id))?.get(String(outcome?.sleeper_roster_id));if(Number.isFinite(value)&&!fantasyOutcomeResult(marketMap.get(String(outcome?.market_id)),outcome))updateBookQuote(button.querySelector('[data-book-projection]'),value.toFixed(1));}const status=view.querySelector('[data-book-updated]');if(status)status.textContent=projected.size?'Updated now':'Projections unavailable';}}catch{projectionFailed=true;const status=view.querySelector('[data-book-updated]');if(status)status.textContent='Refresh unavailable';}}else{const status=view.querySelector('[data-book-updated]');if(status)status.textContent='Archived slate';}
      try{const {loadFantasyBookResults}=await import('../sportsbook-fantasy-data.js');results=await loadFantasyBookResults(db(),[...marketMap.values()],{force});}catch{/* An unavailable feed cannot keep a claimed result. */}
      if(!active())return;
      for(const market of marketMap.values()){delete market._fantasyResult;const result=results.get(String(market.id));if(result)market._fantasyResult=result;}
      for(const slate of view.querySelectorAll('.sb-fantasy-slate')){
        const games=[...marketMap.values()].filter(m=>fantasyMarketKey(m)?.week===Number(slate.dataset.fantasyWeek));
        const final=games.length>0&&games.every(m=>['settled','void'].includes(m.status)||m._fantasyResult?.final);
        const label=slate.querySelector('.sb-line-columns>span:nth-child(2)');if(label)label.textContent=final?'Pts':'Proj.';
        if(final&&!slate.hidden&&slate.tagName==='SECTION'){const status=view.querySelector('[data-book-updated]');if(status)status.textContent='Final';}
      }
      const official=[...outcomeMap.values()].filter(outcome=>{const m=marketMap.get(String(outcome.market_id));return fantasyMarketKey(m)&&['settled','void'].includes(m.status)}).map(outcome=>[outcome.id,marketMap.get(String(outcome.market_id)).status,outcome.is_winner]);
      const stamp=JSON.stringify([[...results].map(([id,{final,scores,winner}])=>[id,final,scores,winner]),official]);
      if(paint&&!view._bookTicketBusy&&!view.querySelector('.sb-slip[open]')&&stamp!==fantasyPainted){
        for(const button of view.querySelectorAll('[data-bet-outcome]')){
          const outcome=outcomeMap.get(button.dataset.betOutcome),market=marketMap.get(String(outcome?.market_id));if(!fantasyMarketKey(market))continue;
          const result=fantasyOutcomeResult(market,outcome),name=button.querySelector('.sb-outcome-name');name?.querySelector('[data-fantasy-result]')?.remove();
          const detail=button.querySelector('[data-book-projection],.sb-outcome-label>small');
          if(result){
            const mark=document.createElement('span');mark.dataset.fantasyResult=result.status;mark.className='sb-fantasy-result';mark.setAttribute('aria-label',result.status==='won'?'Hit':result.status==='lost'?'Miss':'Push');mark.textContent=result.status==='won'?'✓':result.status==='lost'?'×':'—';name?.append(mark);
            if(detail){detail.setAttribute('aria-label','Final points');detail.dataset.fantasyBaseText??=detail.textContent;detail.textContent=Number.isFinite(result.score)?`${result.score.toFixed(1)}`:'Final';}
          }else if(detail?.dataset.fantasyBaseText!=null){detail.setAttribute('aria-label','Projected points');detail.textContent=detail.dataset.fantasyBaseText;delete detail.dataset.fantasyBaseText;}
          const state=button.closest('.sb-market')?.querySelector('.sb-market-state');if(state)state.textContent=result?'FINAL':isOpen(market)?'OPEN':'LOCKED';
        }
        updateAccount({balance:wallet.balance,bets,ledger},{forceTickets:true});fantasyPainted=stamp;
      }
      return !projectionFailed;
    })().finally(()=>fantasyTask=null);
    return fantasyTask;
  };
  view._refreshFantasy=refreshFantasy;
  let pickemChecked=Date.now(),pickemTask=null;
  const refreshPickem=force=>{
    if(!active()||!force&&Date.now()-pickemChecked<60000)return Promise.resolve();
    if(pickemTask)return pickemTask;
    pickemTask=loadPickemBoard().then(fresh=>{if(active())patchPickemGameContext(view,fresh,esc);pickemChecked=Date.now()}).catch(()=>{}).finally(()=>pickemTask=null);return pickemTask;
  };
  view._refreshPickemContext=refreshPickem;
  if(view.isConnected)stopLive=mountSportsbookLive(view,{client:db(),memberId:me.id,outcomeMap,active,interval:30000,onRefresh:force=>view.dataset.bookView==='pickem'?refreshPickem(force):refreshFantasy({force}),onAccount:updateAccount,onAccountError:()=>accountStatus(true),onError:()=>lineStatus(true),onUpdate:(fresh,ids)=>{
    lineStatus(false);
    const named=currentSportsbookNames({markets:fresh.markets,outcomes:fresh.outcomes,bets:[],trends:[],recap:null},members);
    const present=new Set(named.markets.map(m=>String(m.id)));
    for(const id of ids)if(!present.has(String(id))){const current=marketMap.get(String(id));if(current)current.status='locked';}
    for(const row of named.markets){const current=marketMap.get(String(row.id));if(current)Object.assign(current,row);}
    for(const row of named.outcomes){const current=outcomeMap.get(String(row.id));if(current)Object.assign(current,row);}
    const presentOutcomes=new Set(named.outcomes.map(row=>String(row.id)));
    for(const button of view.querySelectorAll('[data-bet-outcome]')){
      const quote=outcomeMap.get(button.dataset.betOutcome),market=marketMap.get(String(quote?.market_id));
      if(!quote||!market)continue;
      if(!presentOutcomes.has(String(quote.id)))market.status='locked';
      button.disabled=!present.has(String(market.id))||!isOpen(market);
      const price=button.querySelector('[data-book-price]')||button.querySelector('.sb-price');if(price)updateBookQuote(price,fmtOdds(quote.odds_american));
      const name=button.querySelector('.sb-outcome-name'),label=name?.querySelector('[data-sb-outcome-name]');if(label){label.textContent=quote.label;label.title=quote.label}else if(name?.firstChild?.nodeType===3)name.firstChild.textContent=quote.label;
      const line=button.closest('.sb-player-line');
      if(line){updateBookQuote(line.querySelector('.sb-player-stat strong'),propLine(market));const meta=propMarketMeta(market,[quote]);button.setAttribute('aria-label',`${meta.player}, ${meta.stat}, ${quote.label}, ${fmtOdds(quote.odds_american)}`);}
      const values=String(market.lore_note||'').match(/projected\s+([\d.]+)[–-]([\d.]+)/i)?.slice(1);const choices=named.outcomes.filter(o=>String(o.market_id)===String(market.id)).sort((a,b)=>a.sort_order-b.sort_order);const projected=values?.[choices.findIndex(o=>String(o.id)===String(quote.id))];if(projected&&!fantasyOutcomeResult(market,quote))updateBookQuote(button.querySelector('[data-book-projection]'),projected);
      const card=button.closest('.sb-market'),state=card?.querySelector('.sb-market-state');
      const heading=card?.querySelector('.card-heading');if(heading)heading.textContent=market.title;
      const locks=card?.querySelector('.sb-locks');if(locks&&market.closes_at)locks.textContent=`${button.disabled?'Locked':'Locks'} ${fmtTime(market.closes_at)}`;
      if(state){state.textContent=fantasyOutcomeResult(market,quote)?'FINAL':button.disabled?'LOCKED':'OPEN';state.classList.toggle('is-open',!button.disabled);state.classList.toggle('is-locked',button.disabled);}
    }
    const before=slip.length;slip=slip.filter(id=>isOpen(marketMap.get(String(outcomeMap.get(String(id))?.market_id))||{}));
    if(slip.length<before)toast('A selected line closed and was removed from your slip.',true);
    if(slip.length||before)refreshSlip();
  }});
}

function wireMarketActivities(view,leagueWeek={}){
 const host=view.querySelector('#sb-markets');if(!host)return;
 const slates=[...host.querySelectorAll('.sb-fantasy-slate:not(.sb-early-lines)')];
 const inactive=!!leagueWeek.seasonContext&&!leagueWeek.seasonContext.competitionActive;
 slates.sort((a,b)=>Number(a.dataset.fantasySeason)-Number(b.dataset.fantasySeason)||Number(a.dataset.fantasyWeek)-Number(b.dataset.fantasyWeek));
 const nav=document.createElement('div');nav.className='sb-week-nav';
 nav.innerHTML=`<button type="button" class="linkbtn" data-book-week-step="-1" aria-label="Previous week">${replayIcon('chevron-left')}</button><div><strong data-book-week-title></strong><small data-book-week-dates></small><span data-book-updated role="status">${inactive?'Archived slate':'Checking projections…'}</span></div><button type="button" class="linkbtn" data-book-week-step="1" aria-label="Next week">${replayIcon('chevron-right')}</button>`;
 host.prepend(nav);
 const currentIndex=slates.findIndex(s=>s.dataset.fantasyPeriod==='current');
 let selected=currentIndex>=0?currentIndex:inactive?Math.max(0,slates.length-1):0;
 const activate=index=>{
  selected=Math.max(0,Math.min(slates.length-1,index));
  slates.forEach((slate,i)=>slate.hidden=i!==selected);
  const slate=slates[selected],week=Number(slate?.dataset.fantasyWeek||leagueWeek.week);
  const phase=fantasySeasonPhase(week);nav.querySelector('[data-book-week-title]').textContent=phase.playoffs?phase.roundLabel:week?`Week ${week}`:'Fantasy matchups';
  const market=slate?.querySelector('[data-fantasy-market] .sb-locks');
  const times=week>0&&week===Number(leagueWeek.week)?(leagueWeek.games||[]).map(g=>Date.parse(g.starts_at)).filter(Number.isFinite):[];
  const dates=times.length?[new Date(Math.min(...times)),new Date(Math.max(...times))]:[];
  nav.querySelector('[data-book-week-dates]').textContent=dates.length?`${dates[0].toLocaleDateString([],{month:'short',day:'numeric'})}–${dates[1].getMonth()===dates[0].getMonth()?dates[1].getDate():dates[1].toLocaleDateString([],{month:'short',day:'numeric'})} · ${leagueWeek.season}`:market?.textContent.replace(/^(?:Locks|Locked) /,'')||String(leagueWeek.season||'');
  for(const button of nav.querySelectorAll('button'))button.disabled=!slates.length||(Number(button.dataset.bookWeekStep)<0?selected<=0:selected>=slates.length-1);
  if(view._refreshFantasy){nav.querySelector('[data-book-updated]').textContent=inactive?'Archived slate':'Checking…';void view._refreshFantasy();}
 };
 for(const button of nav.querySelectorAll('button'))button.addEventListener('click',()=>activate(selected+Number(button.dataset.bookWeekStep)));
 activate(selected);
 for(const [i,section]of [...view.querySelectorAll('.sb-secondary,details.card')].entries())section.dataset.pageDetail=`sportsbook-${section.querySelector('summary')?.textContent.trim().toLowerCase().replace(/[^a-z]+/g,'-')||i}`;
}

function trendingPicks(rows){
  const picks=(rows||[]).slice(0,3);
  return `<section class="sb-trending" aria-labelledby="sb-trending-title">
    <div class="sb-board-head" data-ui-section-head><div><small>Action report</small><h2 id="sb-trending-title">Trending picks</h2></div><span>Top 3</span></div>
    ${picks.length?`<ol class="sb-trend-grid">${picks.map((pick,index)=>`<li class="sb-trend-card">
      <span class="sb-trend-rank">${index+1}</span>
      <span class="sb-trend-copy"><strong>${esc(pick.outcome_label)}</strong><small>${esc(pick.market_title)}</small></span>
      <span class="sb-trend-count"><b>${num(pick.ticket_count)} ticket${Number(pick.ticket_count)===1?"":"s"}</b><small>${num(pick.bettor_count)} bettor${Number(pick.bettor_count)===1?"":"s"} &middot; ${Math.round(Number(pick.pick_share)||0)}% of picks</small></span>
    </li>`).join("")}</ol>`:`<p class="sb-trending-empty">No picks on the board yet.</p>`}
  </section>`;
}

function recapName(item){return item?.team_name||item?.display_name||"Nobody"}
function weeklyRecapMarkup(recap){
  if(!recap?.available)return "";
  const winner=recap.biggestWinner,beat=recap.worstBeat,parlay=recap.longestParlay,profit=recap.mostProfitable,fail=recap.funniestFailure;
  const cards=[
    winner&&{eyebrow:"BIGGEST CASH",name:recapName(winner),value:`+${num(winner.net)} SIN`,copy:`Turned ${winner.pick_count} pick${Number(winner.pick_count)===1?"":"s"} into rent money.`},
    beat&&{eyebrow:"BAD BEAT",name:recapName(beat),value:`${num(beat.potential_payout)} SIN missed`,copy:`The house watched that dream die and kept the receipt.`},
    parlay&&{eyebrow:"PARLAY PSYCHO",name:recapName(parlay),value:`${parlay.pick_count}-leg ${String(parlay.status).toUpperCase()}`,copy:parlay.status==="won"?"The lunatic actually landed it.":"Ambition met a folding chair."},
    profit&&{eyebrow:"WEEK'S SHARPEST",name:recapName(profit),value:`${Number(profit.net)>=0?"+":""}${num(profit.net)} SIN`,copy:"Best net result when the smoke cleared."},
    fail&&{eyebrow:"HOUSE VICTIM",name:recapName(fail),value:`${fail.pick_count}-leg funeral`,copy:`Risked ${num(fail.stake)} to chase ${num(fail.potential_payout)}. Absolutely cooked.`}
  ].filter(Boolean).slice(0,4);
  const start=new Date(recap.startsAt),end=new Date(recap.endsAt);
  const range=`${start.toLocaleDateString([],{month:"short",day:"numeric"})}–${end.toLocaleDateString([],{month:"short",day:"numeric"})}`;
  return `<section class="sb-recap" aria-labelledby="sb-recap-title">
    <div class="sb-board-head" data-ui-section-head><div><small>${esc(range)} &middot; ${num(recap.tickets)} graded tickets</small><h2 id="sb-recap-title">Sportsbook aftermath</h2></div><button type="button" class="linkbtn" data-share-recap>Share</button></div>
    <div class="sb-recap-grid">${cards.map(card=>`<article><small>${card.eyebrow}</small><strong>${esc(card.name)}</strong><b>${esc(card.value)}</b><p>${esc(card.copy)}</p></article>`).join("")}</div>
  </section>`;
}
function wireRecapShare(view,recap){
  view.querySelector("[data-share-recap]")?.addEventListener("click",async()=>{
    try{await shareSportsbookRecap(recap)}catch(error){toast(error?.message||"Could not share that recap",true)}
  });
}

/*
  THE ALLOWANCE IS CLAIMED, AND THE BUTTON IS THE POINT.

  It used to arrive inside sportsbook_touch_wallet() when the page loaded, so
  opening the Sportsbook was indistinguishable from taking part and nobody had
  to notice it happen. A daily allowance that lands by itself is not an
  allowance, it is a balance going up. See sportsbook_claim_schema.sql.

  With nothing to claim the button is REPLACED by the time of the next one
  rather than drawn disabled: a dead button invites a tap and then explains
  itself, which is the wrong order.
*/
function bankrollCard(wallet){
  const claimable=Number(wallet?.claimable||0),days=Number(wallet?.claimable_days||0);
  return `<section class="sb-bankroll">
    <div class="sb-claim-row">
      ${claimable>0
        ? `<button type="button" class="btn sb-claim" id="sb-claim">Claim ${num(claimable)} SIN${days>1?` · ${days} days`:""}</button>`
        : `<span class="muted tiny">Next 50 SIN ${esc(fmtTime(wallet?.next_daily_at))}</span>`}
    </div>
  </section>`;
}

/*
  WHY THE BOARD WAS HARD TO READ, AND WHAT ACTUALLY CHANGED.

  Every group used to print everything at the same weight in one column: a
  dozen markets with two or three outcomes each is fifty-odd interactive
  elements of identical size, and nothing says where to start.

    1. ONE ROW PER OUTCOME, PRICE IN ITS OWN COLUMN. The price is the thing
       being compared, so it is right-aligned and lines up down the whole card.
       Scanning a column of numbers is what a board is for.
    2. A TICKET YOU ALREADY HOLD IS MARKED ON THE BOARD, not only in the
       tickets list, so "have I backed this" is answerable where the decision
       is being made.
    3. A PICK IN THE SLIP IS MARKED THE SAME WAY, because tapping a price no
       longer opens a slip on the spot - it adds a pick, and a member building
       a 4-pick entry needs to see the four.
*/
const identityKey=value=>String(value||"").toLowerCase().replace(/[^a-z0-9]/g,"");
function outcomeButtons(m,outcomes,picked,held,members=[]){
  const mine=held||new Set();
  const identities=new Map();
  for(const member of members){
    for(const value of [member.team_name,member.display_name])if(value)identities.set(identityKey(value),member);
  }
  const projected=String(m.lore_note||"").match(/projected\s+([\d.]+)[–-]([\d.]+)/i)?.slice(1)||[];
  const prop=["Player Props","Team Totals","Game Totals"].includes(m.category);
  const paired=!!fantasyMarketKey(m)&&outcomes.length===2;
  const propSource=String(m.provider_key||"").startsWith("sleeper-import:")?"Sleeper line":"Book consensus";
  return `<div class="sb-outcomes${paired?' sb-desk-outcomes sb-lineboard-outcomes':''}">${outcomes.map((o,i)=>{
    const held=mine.has(String(o.id)),inSlip=picked.has(String(o.id));
    return `
    <button class="sb-outcome${held?" is-mine":""}${inSlip?" is-picked":""}" data-bet-outcome="${o.id}" aria-pressed="${inSlip}"${!isOpen(m)?' disabled':''}>
      ${prop?`<span class="sb-prop-side" aria-hidden="true">${i===0?"O":"U"}</span>`:teamPortrait({team_name:o.label,identity:identities.get(identityKey(o.label))||null},{className:"sb-team-mark"})}
      <span class="sb-outcome-label"><span class="sb-outcome-name" data-ui-row-title><span data-ui-name data-sb-outcome-name title="${esc(o.label)}">${esc(o.label)}</span>${held?`<span class="sb-held">Held</span>`:""}</span>${paired?'':`<small>${prop?propSource:"Moneyline"}</small>`}</span>
      ${paired?`<span class="sb-outcome-projection" data-book-projection aria-label="Projected points">${projected[i]?esc(projected[i]):'—'}</span>`:''}<strong class="sb-price" data-ui-number><span data-book-price>${fmtOdds(o.odds_american)}</span>${paired?`<span class="sb-price-check" aria-hidden="true">${slipIcons['check-lg']}</span>`:''}</strong>
    </button>`}).join("")}</div>`;
}
function houseControls(m,outcomes,canBook){return canBook?`<div class="sb-house">${outcomes.map(o=>`<button type="button" class="linkbtn" data-settle-market="${m.id}" data-settle-outcome="${o.id}">${esc(o.label)}</button>`).join(" · ")} · <button type="button" class="linkbtn" data-void-market="${m.id}">Void</button></div>`:""}
function marketCard(m,outcomes,canBook,picked,held,members,meta=null,favorite=false){
  const key=matchupKey(m);
  const state=m.status==='settled'?'final':m.status==='void'?'void':isOpen(m)?'open':'locked';
  const imported=String(m.provider_key||"").startsWith("sleeper-import:");
  const kicker=key?`Week ${key[2]} &middot; Matchup`:m.category==="Player Props"?`${imported?"SLEEPER":"CONSENSUS"} &middot; ${m.provider_updated_at?esc(fmtTime(m.provider_updated_at)):"REAL LINE"}`:esc(m.category||"DFL");
  const prop=m.category==="Player Props",info=meta||propMarketMeta(m,outcomes);
  const attrs=prop?` data-prop-card data-prop-key="${esc(info.key)}" data-prop-player="${esc(info.player)}" data-prop-stat="${esc(info.stat.toLowerCase())}" data-prop-position="${esc(info.position)}" data-prop-team="${esc(info.team)}" data-prop-game="${esc(info.matchup)}" data-prop-source="${esc(info.source)}" data-prop-updated="${info.updatedAt}" data-prop-price="${info.bestPrice}"`:"";
  return `<article class="card sb-market" data-market-state="${state}"${key?' data-fantasy-market':''}${attrs}><div class="card-title-row"><div><small class="sb-market-kicker">${kicker}</small><h3 class="card-heading">${esc(m.title)}</h3>${prop?`<span class="sb-market-source">${esc(info.sourceLabel)} · <button type="button" class="player-card-trigger" data-player-card="" data-player-name="${esc(info.player)}" data-player-team="${esc(info.team)}">Player card</button></span>`:""}</div><div class="sb-market-status">${prop?`<button type="button" class="sb-prop-favorite${favorite?" is-favorite":""}" data-prop-favorite="${esc(info.key)}" aria-label="${favorite?"Remove from":"Add to"} favorite props" aria-pressed="${favorite}">★</button>`:""}<span class="sb-market-state ${isOpen(m)?"is-open":"is-locked"}">${m.status==='settled'?'FINAL':m.status==='void'?'VOID':isOpen(m)?"OPEN":"LOCKED"}</span>${m.closes_at?`<span class="sb-locks">${isOpen(m)?"Locks":"Locked"} ${esc(fmtTime(m.closes_at))}</span>`:""}</div></div>${outcomeButtons(m,outcomes,picked,held,members)}${houseControls(m,outcomes,canBook)}</article>`;
}

/*
  WHAT YOU ALREADY HOLD, GATHERED FROM THE LEGS.

  This used to read bets.market_id/outcome_id straight off the row, which was
  right for as long as every ticket was a single. On a multi-pick entry those
  columns are null - the entry does not belong to one market - so the board
  quietly stopped marking anything a member held inside a parlay. The legs are
  the only complete answer, and entryLegs() reconstructs a one-leg entry for a
  database that has not been migrated yet, so this works on both.
*/
function heldOutcomes(bets,marketMap,outcomeMap){
  const held=new Set();
  for(const bet of bets||[]){
    if(bet.status!=="open")continue;
    for(const leg of entryLegs(bet,marketMap,outcomeMap))held.add(String(leg.outcome_id));
  }
  return held;
}

function categoryBoard(markets,byMarket,bets,canBook,outcomeMap,marketMap,members=[],memberId=null,leagueWeek={}){
  if(!markets.length)return "";
  propGameCache.clear();
  const picked=new Set(slip.map(String));
  const held=heldOutcomes(bets,marketMap,outcomeMap);
  const groups=new Map();for(const m of markets){const c=m.category||"Other";if(!groups.has(c))groups.set(c,[]);groups.get(c).push(m)}
  const preferred=["Fantasy","Player Props","Game Totals","Team Totals","DFL Life","DFL Disrespect","Marvel","Gaming","Other"];
  const cats=[...groups.keys()].sort((a,b)=>{const ai=preferred.indexOf(a),bi=preferred.indexOf(b);return(ai<0?99:ai)-(bi<0?99:bi)||a.localeCompare(b)});
  return cats.map(cat=>{
    const group=groups.get(cat);
    if(cat==="Fantasy"&&group.every(matchupKey)){
      const slates=fantasyWeekGroups(group,leagueWeek),missing=leagueWeek.season>=2010&&leagueWeek.week>=1&&!slates.some(s=>s.period==='current');
      return (missing?`<section class="block sb-section sb-fantasy-slate" data-fantasy-period="current" data-fantasy-week="${leagueWeek.week}"><div class="sb-board-head"><h2>Week ${leagueWeek.week} lines</h2></div><p class="sb-empty">Current-week lines aren’t available.</p></section>`:'')+slates.map(slate=>fantasySlateHtml(slate,leagueWeek,byMarket,canBook,picked,held,members,memberId)).join('');
    }
    if(cat==="Player Props"){
      const games=new Map(),gameNamesById=propGameNames(markets);group.forEach(market=>{const choices=byMarket.get(String(market.id))||[],meta=propMarketMeta(market,choices,gameNamesById.get(String(market.provider_event_id))),label=meta.matchup,key=String(market.provider_event_id||label),bucket=games.get(key)||{label,rows:[]};bucket.rows.push({market,meta,html:null});games.set(key,bucket)});
      for(const[key,game]of games)propGameCache.set(key,sortPropRows(game.rows,"player"));
      const metas=[...games.values()].flatMap(game=>game.rows.map(row=>row.meta));
      const positionOrder=["QB","RB","WR","TE"];const positions=[...new Set(metas.map(meta=>meta.position).filter(Boolean))].sort((a,b)=>(positionOrder.indexOf(a)<0?99:positionOrder.indexOf(a))-(positionOrder.indexOf(b)<0?99:positionOrder.indexOf(b))||a.localeCompare(b));
      const playerCount=[...games.values()].reduce((count,game)=>count+groupPropPlayers(game.rows).length,0);
      return `<section class="block sb-section sb-props"><div class="sb-board-head" data-ui-section-head><div><small>NFL</small><h2>Player props</h2></div><span data-prop-total>${playerCount} players · ${group.length} lines</span></div>
        <div class="sb-prop-tools"><label class="sb-prop-search"><span>Find a player</span><input type="search" id="sb-prop-search" placeholder="Player or team"></label><button type="button" class="sb-prop-favorites" data-prop-favorites aria-pressed="false">★ Favorites</button><label class="sb-prop-position"><span>Position</span><select id="sb-prop-position"><option value="">All positions</option>${positions.map(value=>`<option>${esc(value)}</option>`).join("")}</select></label></div>
        <div class="sb-prop-games">${[...games].map(([key,game])=>`<details data-prop-game data-prop-key="${esc(key)}"><summary><span>${esc(game.label)}</span><b data-prop-count>${groupPropPlayers(game.rows).length} players · ${game.rows.length} lines</b></summary><div class="sb-market-grid" data-prop-grid></div></details>`).join("")}</div>
        <p class="sb-empty" data-prop-empty hidden>No props match that filter.</p></section>`;
    }
    const cards=group.map(m=>marketCard(m,byMarket.get(String(m.id))||[],canBook,picked,held,members));
    /* A heading is only allowed to say "matchup" if every card under it is
       one; a category that mixes props in gets called what it is. */
    const scope=scopeOf(group),matchups=group.every(matchupKey);
    const eyebrow=scope?`Week ${scope.week} &middot; ${scope.season}`:esc(cat);
    const heading=matchups?"Fantasy matchup winners":`${esc(cat)} lines`;
    const unit=matchups?"games":"lines";
    const count=matchups?`${group.filter(isOpen).length} open &middot; ${group.filter(m=>!isOpen(m)).length} locked`:`${cards.length} ${unit}`;
    return `<section class="block sb-section"><div class="sb-board-head" data-ui-section-head><div><small>${eyebrow}</small><h2>${heading}</h2></div><span>${count}</span></div>${matchups?'<p class="muted tiny">Pick a fantasy team to add its win to your slip. Bets lock at the first NFL kickoff of the week; locked matchups stay visible.</p>':""}<div class="sb-market-grid">${cards.join("")}</div></section>`;
  }).join("");
}

function fantasySlateHtml(slate,clock,byMarket,canBook,picked,held,members,memberId){
 const openCount=slate.markets.filter(isOpen).length,upcoming=slate.period==='upcoming';
 const heading=upcoming?`Week ${slate.week} early lines`:`Week ${slate.week} lines`;
 const member=memberId==null?null:members.find(m=>String(m.id)===String(memberId));
 const ownNames=new Set([member?.team_name,member?.display_name].filter(Boolean).map(identityKey));
 const cards=slate.markets.map((m,index)=>{
  const mine=(byMarket.get(String(m.id))||[]).some(o=>ownNames.has(identityKey(o.label)));
  const card=marketCard(m,byMarket.get(String(m.id))||[],canBook,picked,held,members).replace('<div class="card-title-row">',`<span class="sb-rotation" aria-hidden="true">${String(index+1).padStart(2,'0')}</span><div class="card-title-row">`);
  return mine?card.replace('class="card sb-market"','class="card sb-market sb-your-matchup" data-your-matchup').replace('<small class="sb-market-kicker">','<span class="sb-your-matchup-label">Your matchup</span><small class="sb-market-kicker">'):card;
 });
 const finalCount=slate.markets.filter(m=>m.status==='settled'||m.status==='void').length,lockedCount=slate.markets.length-openCount-finalCount;
 const count=[`${openCount} open`,lockedCount?`${lockedCount} locked`:null,finalCount?`${finalCount} final`:null].filter(Boolean).join(' · ');
 const body=`<div class="sb-market-grid">${cards.join('')}</div>`;
 if(upcoming)return `<details class="block sb-section sb-fantasy-slate sb-early-lines" data-fantasy-season="${slate.season}" data-fantasy-week="${slate.week}" data-fantasy-period="upcoming"><summary><h2>${heading}</h2><span>${openCount} open</span>${replayIcon('chevron-right')}</summary>${body}</details>`;
 return `<section class="block sb-section sb-fantasy-slate" data-fantasy-season="${slate.season}" data-fantasy-week="${slate.week}" data-fantasy-period="${slate.period}"><div class="sb-line-columns"><span>Fantasy matchups</span><span>Proj.</span><span>Moneyline</span></div>${body}</section>`;
}

// Provider identifiers stay intact for routing/filtering; labels use NFL codes.
function propTeamLabel(value){
 const raw=String(value||'').replace(/_NFL$/i,''),key=raw.toUpperCase().replace(/[^A-Z0-9]/g,'');
 return nflTeam(value)?.code||nflTeams().find(t=>t.name.toUpperCase().replace(/[^A-Z0-9]/g,'')===key)?.code||raw.replace(/_/g,' ');
}
function propPlayersMarkup(rows,byMarket,picked,held,favorites){
  return groupPropPlayers(rows).map(player=>`<article class="sb-player-props" data-prop-player="${esc(player.meta.player)}"><header data-ui-player-row><div class="dfl-player-copy"><h3><button type="button" class="player-card-trigger" data-player-card="" data-player-name="${esc(player.meta.player)}" data-player-team="${esc(player.meta.team)}">${esc(player.meta.player)}</button></h3><small>${esc([player.meta.position,propTeamLabel(player.meta.team)].filter(Boolean).join(' · '))}</small></div></header><div class="sb-player-lines">${player.rows.map(({market,meta})=>{
    const choices=byMarket.get(String(market.id))||[],line=propLine(market);
    return `<div class="sb-player-line" data-prop-card data-prop-key="${esc(meta.key)}"><div class="sb-player-stat"><span>${esc(meta.stat)}</span><strong>${esc(line)}</strong></div><div class="sb-player-prices">${choices.map(outcome=>{
      const side=outcome.provider_side || (/^over\b/i.test(outcome.label)?'over':/^under\b/i.test(outcome.label)?'under':'');
      const label=side==='over'?'Over':side==='under'?'Under':outcome.label,active=picked.has(String(outcome.id));
      return `<button type="button" class="sb-outcome${active?' is-picked':''}${held.has(String(outcome.id))?' is-mine':''}" data-bet-outcome="${esc(outcome.id)}" aria-pressed="${active}" aria-label="${esc(`${meta.player}, ${meta.stat}, ${label} ${line}, ${fmtOdds(outcome.odds_american)}`)}"${!isOpen(market)?' disabled':''}><span>${esc(label)}${held.has(String(outcome.id))?'<small class="sb-held">Held</small>':''}</span><strong class="sb-price" data-ui-number>${fmtOdds(outcome.odds_american)}</strong></button>`;
    }).join('')}</div><button type="button" class="sb-prop-favorite${favorites.has(meta.key)?' is-favorite':''}" data-prop-favorite="${esc(meta.key)}" aria-label="${favorites.has(meta.key)?'Remove from':'Add to'} favorite props" aria-pressed="${favorites.has(meta.key)}">★</button></div>`;
  }).join('')}</div></article>`).join('');
}

function wirePropFilters(view,memberId,{byMarket,bets,canBook,outcomeMap,marketMap,members}){
  const search=view.querySelector("#sb-prop-search"),stat=view.querySelector("#sb-prop-stat"),position=view.querySelector("#sb-prop-position"),team=view.querySelector("#sb-prop-team"),gameFilter=view.querySelector("#sb-prop-game"),source=view.querySelector("#sb-prop-source"),sort=view.querySelector("#sb-prop-sort"),favoriteToggle=view.querySelector("[data-prop-favorites]");if(!search)return;
  const saved=readBookState(memberId);
  const requestedPlayer=new URLSearchParams(location.hash.split("?")[1]||"").get("player");
  if(requestedPlayer){saved.filters={search:requestedPlayer};saved.favorites=false;view.dataset.restoreScrollY="0";}
  const controls={search,stat,position,team,game:gameFilter,source,sort};
  for(const [key,control] of Object.entries(controls)){if(!control)continue;const value=saved.filters[key];if(control.tagName!=="SELECT"||[...control.options].some(option=>option.value===value))control.value=value||""}
  let favoriteKeys=readPropFavorites(memberId),favoritesOnly=saved.favorites;
  if(favoriteToggle){favoriteToggle.setAttribute("aria-pressed",String(favoritesOnly));favoriteToggle.classList.toggle("is-active",favoritesOnly)}
  const rememberFilters=()=>writeBookState(memberId,{filters:Object.fromEntries(Object.entries(controls).map(([key,control])=>[key,control?.value||""])),favorites:favoritesOnly});
  const paintFavorites=grid=>grid?.querySelectorAll("[data-prop-favorite]").forEach(button=>{const active=favoriteKeys.has(button.dataset.propFavorite);button.classList.toggle("is-favorite",active);button.setAttribute("aria-pressed",String(active));button.setAttribute("aria-label",`${active?"Remove from":"Add to"} favorite props`)});
  const cache=new Map(propGameCache),pending=new Map(),gameNamesById=propGameNames([...marketMap.values()]);
  const hydrate=async game=>{
    const grid=game.querySelector("[data-prop-grid]"),key=game.dataset.propKey,rows=cache.get(key)||[];
    if(!grid||grid.dataset.ready||pending.has(key))return;
    const ids=rows.filter(row=>row.market._lazy).map(row=>row.market.id);
    if(!ids.length){grid.dataset.ready="true";apply();return}
    pending.set(key,true);grid.setAttribute("aria-busy","true");grid.innerHTML='<p role="status" class="muted">Loading this game’s lines…</p>';
    try{
      const data=await loadPropGame(db(),ids);if(!view.isConnected)return;
      for(const market of data.markets)marketMap.set(String(market.id),market);
      for(const id of ids)byMarket.set(String(id),[]);
      for(const outcome of data.outcomes){outcomeMap.set(String(outcome.id),outcome);byMarket.get(String(outcome.market_id))?.push(outcome)}
      // Missing/closed lines are removed instead of exposing stale prices.
      cache.set(key,rows.flatMap(row=>{
        const market=marketMap.get(String(row.market.id));if(!market||market._lazy||!isOpen(market))return[];
        const choices=byMarket.get(String(market.id))||[],meta=propMarketMeta(market,choices,gameNamesById.get(String(market.provider_event_id)));
        return[{market,meta,html:""}];
      }));grid.dataset.ready="true";
    }catch{if(view.isConnected){grid.innerHTML='<p role="status">These lines could not load.</p><button type="button" class="btn ghost" data-prop-retry>Retry lines</button>';grid.querySelector('[data-prop-retry]').addEventListener('click',()=>void hydrate(game),{once:true})}}
    finally{pending.delete(key);grid.removeAttribute("aria-busy");if(grid.dataset.ready&&view.isConnected)apply()}
  };
  view.querySelectorAll("details[data-prop-game]").forEach(game=>game.addEventListener("toggle",()=>{if(game.open&&!game.hidden)void hydrate(game);writeBookState(memberId,{expanded:[...view.querySelectorAll("details[data-prop-game]")].filter(item=>item.open).map(item=>item.dataset.propKey)})}));
  const apply=()=>{rememberFilters();const filters={query:search.value,stat:"",position:position?.value||"",team:team?.value||"",game:gameFilter?.value||"",source:source?.value||"",favorites:favoritesOnly,favoriteKeys};let total=0,players=0;
    view.querySelectorAll("details[data-prop-game]").forEach(game=>{const grid=game.querySelector("[data-prop-grid]"),rows=sortPropRows(cache.get(game.dataset.propKey)||[],sort?.value||"player"),visibleRows=rows.filter(row=>propMatches(row.meta,filters)),visible=visibleRows.length;game.hidden=!visible;if(grid?.dataset.ready){const order=visibleRows.map(row=>row.market.id).join(",");if(grid.dataset.order!==order){grid.innerHTML=propPlayersMarkup(visibleRows,byMarket,new Set(slip.map(String)),heldOutcomes(bets,marketMap,outcomeMap),favoriteKeys);grid.dataset.order=order}paintFavorites(grid);grid.querySelectorAll("[data-bet-outcome]").forEach(button=>{const active=slip.some(id=>String(id)===button.dataset.betOutcome);button.classList.toggle("is-picked",active);button.setAttribute("aria-pressed",String(active))})}else if(game.open&&visible)void hydrate(game);const count=game.querySelector("[data-prop-count]");if(count)count.textContent=`${groupPropPlayers(visibleRows).length} players · ${visible} lines`;total+=visible;players+=groupPropPlayers(visibleRows).length});
    const summary=view.querySelector("[data-prop-total]");if(summary)summary.textContent=`${players} players · ${total} lines`;
    const empty=view.querySelector("[data-prop-empty]");if(empty)empty.hidden=total>0;
  };
  search.addEventListener("input",apply);[stat,position,team,gameFilter,source,sort].filter(Boolean).forEach(control=>control.addEventListener("change",apply));
  favoriteToggle?.addEventListener("click",()=>{favoritesOnly=!favoritesOnly;favoriteToggle.setAttribute("aria-pressed",String(favoritesOnly));favoriteToggle.classList.toggle("is-active",favoritesOnly);apply()});
  view.querySelector(".sb-props")?.addEventListener("click",event=>{const button=event.target.closest("[data-prop-favorite]");if(!button)return;favoriteKeys=togglePropFavorite(memberId,button.dataset.propFavorite);const active=favoriteKeys.has(button.dataset.propFavorite);button.classList.toggle("is-favorite",active);button.setAttribute("aria-pressed",String(active));button.setAttribute("aria-label",`${active?"Remove from":"Add to"} favorite props`);if(favoritesOnly)apply()});
  view.querySelectorAll("details[data-prop-game]").forEach(game=>{game.open=saved.expanded.includes(game.dataset.propKey);});
  apply();
}

/*
  THE SLIP BAR.

  Tapping a price used to open a modal immediately, which is the correct
  interaction for a book that only sells singles and the wrong one the moment
  an entry can hold six picks - you cannot assemble a parlay inside a dialog
  that closed the board behind it. So the board stays open, taps accumulate,
  and this bar is the running total. It is the only thing on the route that
  floats, and it only exists while there is something in it.
*/
function slipBar(ids,outcomeMap,marketMap){
  if(!ids.length)return "";
  const odds=ids.map(id=>Number(outcomeMap.get(String(id))?.odds_american));
  const combined=combineOdds(odds);
  return `<div class="sb-slipbar" role="region" aria-label="Entry slip">
    <div class="sb-slipbar-body">
      <div class="sb-slipbar-head"><strong>Bet slip</strong><span class="sb-slipbar-count">${ids.length} pick${ids.length===1?"":"s"}</span></div>
      <span class="sb-slipbar-odds" title="${esc(ids.length===1?outcomeMap.get(String(ids[0]))?.label||'':'Combined odds')}">${ids.length===1?esc(outcomeMap.get(String(ids[0]))?.label||'')+' ':''}${combined===null?"—":fmtOdds(combined)}</span>
    </div>
    <button type="button" class="btn sb-slipbar-go" data-slip-open aria-label="Review ${ids.length} selected pick${ids.length===1?'':'s'}">Review slip</button>
    <button type="button" class="linkbtn sb-slipbar-clear" data-slip-clear aria-label="Clear selected picks" title="Clear selected picks">${replayIcon('x-lg')}</button>
  </div>`;
}

/*
  PICKING, AND WHY IT DOES NOT REDRAW THE ROUTE.

  render() re-runs five network calls. Building a 4-pick entry is four taps,
  and routing each one through render() would mean four full reloads of the
  board to change a class on one button - the picks would visibly lag behind
  the thumb. So a tap patches the DOM: the row it hit, and the slip bar. The
  authoritative redraw is kept for the things that actually change the
  database - placing, pulling, claiming.

  ONE MARKET, ONE PICK. Tapping the other side of a game you already picked
  SWAPS it rather than refusing: the database rejects two legs from one market
  (there is a unique index on it), and betting both sides of the same game
  inside one entry is a guaranteed loss, so "no" would be technically right
  and useless. Swapping is what the member meant.
*/
function wireSlipAndPicks(view,outcomeMap,marketMap,wallet){
  const wrap=view.querySelector("#sportsbook-wrap");
  let reservedBar=null;
  const reserveSpace=bar=>{const height=bar?.getBoundingClientRect?.().height;if(height)wrap?.style.setProperty('--book-slip-space',`${Math.ceil(height)}px`)};
  const reserve=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{for(const entry of entries)if(entry.target===reservedBar)reserveSpace(entry.target)}):null;
  stopSlipReserve();stopSlipReserve=()=>reserve?.disconnect();

  const paintRow=button=>{
    const id=String(button.dataset.betOutcome);
    const on=slip.some(x=>String(x)===id);
    button.classList.toggle("is-picked",on);
    button.setAttribute("aria-pressed",String(on));
  };

  const wireBar=()=>{
    const bar=view.querySelector('.sb-slipbar');
    if(bar!==reservedBar){if(reservedBar)reserve?.unobserve(reservedBar);reservedBar=bar;if(bar){reserve?.observe(bar);reserveSpace(bar);}else wrap?.style.removeProperty('--book-slip-space');}
    const clear=view.querySelector('[data-slip-clear]'),open=view.querySelector('[data-slip-open]');
    if(clear&&!clear._bookSlipWired){clear._bookSlipWired=true;clear.addEventListener('click',()=>{slip=[];slipStake=null;refresh()});}
    if(open&&!open._bookSlipWired){open._bookSlipWired=true;open.addEventListener('click',()=>openSlip(view,outcomeMap,marketMap,wallet,refresh));}
  };

  const refresh=()=>{
    view.querySelectorAll("[data-bet-outcome]").forEach(paintRow);
    wrap?.classList.toggle("has-slip",slip.length>0);
    const existing=view.querySelector(".sb-slipbar");
    const html=slipBar(slip,outcomeMap,marketMap);
    if(existing&&html){
      const holder=document.createElement("div");
      holder.innerHTML=html;
      patchGameDay(existing,holder.firstElementChild.innerHTML);
    }else if(existing){
      existing.remove();
    }else if(html&&wrap){
      wrap.insertAdjacentHTML("beforeend",html);
    }
    wireBar();
  };

  wrap?.addEventListener("click",event=>{const button=event.target.closest("[data-bet-outcome]");if(!button)return;
    const id=String(button.dataset.betOutcome);
    const outcome=outcomeMap.get(id);
    const market=marketMap.get(String(outcome?.market_id));
    if(!outcome||!market||!isOpen(market)){toast("This market is closed",true);return}
    if(slip.some(x=>String(x)===id)){slip=slip.filter(x=>String(x)!==id);refresh();return}
    const clash=slip.find(x=>String(outcomeMap.get(String(x))?.market_id)===String(outcome.market_id));
    if(clash!==undefined)slip=slip.filter(x=>x!==clash);
    if(slip.length>=MAX_PICKS){toast(`${MAX_PICKS} picks is the most one entry can hold`,true);return}
    slip=[...slip,id];
    refresh();
  });

  wireBar();
  return refresh;
}

// ---------------------------------------------------------------------
// MY BETS
// ---------------------------------------------------------------------
function ticketBoardHead(bets){
  const open=bets.filter(b=>b.status==="open").length;
  return `<div class="sb-board-head" data-ui-section-head><div><small>Your money</small><h2>Tickets</h2></div><span>${open} open</span></div>`;
}
function ticketsMarkup(bets,marketMap,outcomeMap,recent=new Set(),order=[]){
  const visible=bets.filter(b=>b.status==='open'||recent.has(String(b.id)));
  const rank=new Map(order.map((id,index)=>[id,index]));
  visible.sort((a,b)=>(rank.get(String(a.id))??-1)-(rank.get(String(b.id))??-1));
  const requestedTicket=new URLSearchParams(globalThis.location?.hash?.split('?')[1]||'').get('ticket');
  const older=bets.filter(b=>b.status!=='open'&&!recent.has(String(b.id)));
  return `<section class="block">${ticketBoardHead(bets)}<div data-live-tickets>${visible.map(b=>ticketCard(b,marketMap,outcomeMap)).join('')}</div>${disclosure('sportsbook-settled','Settled tickets','',older.filter((b,i)=>i<12||String(b.id)===requestedTicket).map(b=>ticketCard(b,marketMap,outcomeMap)).join('')||'<p class="muted">No settled tickets yet.</p>')}${!bets.length?'<p class="sb-empty">No tickets yet. Choose a line to start an entry.</p>':''}</section>`;
}
function ledgerMarkup(rows){
  return rows.length?rows.map(r=>`<div id="sb-ledger-${esc(r.id)}" class="row" style="justify-content:space-between;padding:6px 0"><span><strong>${esc(r.note||r.kind)}</strong><br><span class="muted tiny">${esc(fmtTime(r.created_at))}</span></span><strong>${r.amount>0?'+':''}${num(r.amount)} SIN</strong></div>`).join(''):'<span class="muted">No SIN has moved yet.</span>';
}

/*
  A ticket read back from a database that has not been migrated yet has no
  legs, so it is rebuilt as the one-leg entry it always was. This is the only
  reason the market_id/outcome_id columns stay on the entry row.
*/
function entryLegs(b,marketMap,outcomeMap){
  let raw=b.legs;
  if(typeof raw==="string"){try{raw=JSON.parse(raw)}catch{raw=null}}
  if(Array.isArray(raw)&&raw.length)return raw.map(leg=>withFantasyLegResult(leg,marketMap.get(String(leg.market_id)),outcomeMap.get(String(leg.outcome_id))));
  const o=outcomeMap.get(String(b.outcome_id)),m=marketMap.get(String(b.market_id));
  return [withFantasyLegResult({outcome_id:b.outcome_id,market_id:b.market_id,label:o?.label||"Ticket",
           market:m?.title||"DFL Sportsbook",odds_american:b.odds_american,status:b.status,
           provider_side:o?.provider_side,provider_line:m?.provider_line,accepted_line:m?.provider_line,
           provider_score:m?.provider_score,market_status:m?.status,closes_at:m?.closes_at,category:m?.category},m,o)];
}

const STATUS_PILL={won:"green",lost:"grey",void:"warn"};
function legMarketOpen(leg,market){const status=leg.market_status||market?.status,closes=leg.closes_at||market?.closes_at;return status==="open"&&(!closes||new Date(closes)>new Date())}
function legPulse(leg){return ticketLegView(leg)}

function ticketCard(b,marketMap,outcomeMap){
  const legs=entryLegs(b,marketMap,outcomeMap);
  const multi=legs.length>1,entryResult=bookEntryResult(legs),pendingResult=b.status==='open'&&entryResult!=='open';
  const pulled=b.status==="void"&&!!b.cancelled_at;
  const pendingReturn=pendingBookReturn(b,legs),returnLabel=pendingReturn?.label||(b.status==='won'?'Paid':b.status==='lost'?'Returned':b.status==='void'?'Void':'To return');
  const returnValue=pendingReturn?.value??(b.status==='lost'?0:b.status==='void'?'—':b.status==='won'?(b.payout??b.potential_payout):b.potential_payout);
  /* Pullable only while every market on the entry is still open. A locked leg
     makes a cancel a free look at a result, and the RPC refuses it too - this
     just avoids offering a button that is going to say no. */
  const canPull=b.status==="open"&&legs.every(l=>legMarketOpen(l,marketMap.get(String(l.market_id))));
  /*
    AN OPEN TICKET WITH NO ACTIONS HAS TO EXPLAIN ITSELF.

    Pull is refused once a leg locks and dismiss is refused while a ticket
    is open, so a locked ticket correctly offers neither button - and used
    to say nothing at all about why, which reads as the app having lost
    the ticket. Naming the blocking leg also tells the owner which of a
    six-pick is holding the rest of it up.
  */
  const blocking=b.status==="open"&&!canPull
    ? legs.map(l=>({leg:l,market:marketMap.get(String(l.market_id))})).find(({leg,market})=>!legMarketOpen(leg,market))
    : null;
  const stuck=!blocking?"" : (()=>{
    const m=blocking.market;
    const category=m?.category||blocking.leg.category;
    if(pendingResult)return '';
    if(m?.source==="provider"||blocking.leg.provider_side)return '';
    if(fantasyMarketKey(m))return '';
    if(!m)return "This line is gone from the board. The house has to void it to release your stake.";
    if(isGolf(m)||!isBookCategory(m))return `${esc(blocking.leg.label)} is on a retired line. The house has to void it to release your stake.`;
    return `${esc(blocking.leg.label)} has locked. Waiting on a ruling.`;
  })();
  const won=legs.filter(l=>l.status==="won").length;
  const pulses=legs.map(legPulse),live=pulses.some(p=>p.tone==="is-live"||p.tone==="is-ahead"||p.tone==="is-behind"||p.tone==="is-push"),behind=pulses.some(p=>p.tone==="is-behind"),ahead=pulses.length>0&&pulses.every(p=>p.state==='winning'||p.state==='won');
  const label=pendingResult?(entryResult==='won'?'HIT · PENDING':entryResult==='lost'?'MISS · PENDING':'PUSH · PENDING'):pulled?"PULLED":multi&&(b.status==="won"||b.status==="lost")?`${won} OF ${legs.length}`
    :b.status==="won"?"PAID":b.status==="lost"?"LOST":b.status==="void"?"VOID"
      :live?(behind?"BEHIND":ahead?"WINNING":"LIVE"):blocking?"AWAITING RESULT":"OPEN";
  const preview=ticketPreviewIndices(pulses),omitted=Math.max(0,legs.length-preview.length);
  const aftermath=ticketAftermath({status:b.status,pulled,pending:pendingResult,id:b.id});
  return `<article id="sb-ticket-${esc(b.id)}" data-ticket-id="${esc(b.id)}" data-ticket-status="${esc(b.status)}" class="card sb-ticket${multi?" is-entry":""}">
    <div class="card-title-row">
      <div>
        <small class="sb-ticket-kicker">${multi?`${legs.length}-pick entry`:"Single"}</small>
        <strong>${fmtOdds(b.odds_american)}</strong>
      </div>
      <span class="pill ${STATUS_PILL[b.status]||''}${pendingResult?` sb-result-pill is-${entryResult}`:''}${['won','lost'].includes(b.status)?' sb-ticket-result-stamp':''}"${pendingResult?' aria-label="'+label+'; grading pending"':''}>${esc(label)}</span>
    </div>
    <div class="sb-ticket-summary"><span><small>${pulled?'Refunded':'Stake'}</small><b>${num(b.stake)} <em>SIN</em></b></span><span class="sb-ticket-return"><small>${returnLabel}</small><b>${returnValue==='—'?'—':num(returnValue)}${returnValue==='—'?'':' <em>SIN</em>'}</b></span></div>
    <ol class="sb-ticket-legs">${preview.map(i=>{const l=legs[i],pulse=pulses[i],result=bookLegResult(l);return `
      <li id="sb-ticket-${esc(b.id)}-leg-${i}" class="sb-leg is-${result.status}" data-leg-result="${result.status}" data-leg-index="${i}" data-leg-tone="${pulse.state}">
        <span class="sb-leg-mark" aria-hidden="true">${pulse.icon?slipIcons[pulse.icon].replace('<svg ','<svg aria-hidden="true" '):i+1}</span>
        <span class="sb-leg-body"><span class="sb-leg-pick">${esc(l.label)}</span><small>${esc(l.market||'')}</small><span class="sb-leg-observation"><span>${esc(pulse.value)}</span><em class="sb-leg-pulse ${pulse.tone}">${esc(pulse.text)}</em></span>${pulse.ratio!==null?`<span class="sb-stat-track ${pulse.tone}" role="progressbar" aria-label="${esc(l.label)} stat progress" aria-valuemin="0" aria-valuemax="${pulse.line}" aria-valuenow="${Math.max(0,Math.min(pulse.line,pulse.score))}" aria-valuetext="${esc(pulse.value+', '+pulse.text)}"><span style="transform:scaleX(${pulse.ratio})"></span></span>`:''}</span>
        <strong class="sb-leg-odds">${fmtOdds(l.odds_american)}</strong>
      </li>`}).join('')}</ol>
    ${omitted?`<p class="sb-ticket-omitted">+${omitted} more pick${omitted===1?'':'s'} in the slip</p>`:''}
    ${['won','lost'].includes(aftermath.tone)?`<p class="sb-ticket-aftermath" data-ink-ticket="${aftermath.tone}">${esc(aftermath.banter)}</p>`:''}
    <div class="card-meta sb-ticket-foot">
      <span class="sb-ticket-actions">
        ${stuck?`<span class="sb-ticket-stuck">${stuck}</span>`:""}
        ${canPull?`<button type="button" class="linkbtn sb-pull" id="sb-cancel-bet-${esc(b.id)}" data-cancel-bet="${b.id}">Pull ticket</button>`:""}
        ${b.status!=="open"?`<button type="button" class="linkbtn" id="sb-dismiss-bet-${esc(b.id)}" data-dismiss-bet="${b.id}">Dismiss</button>`:""}
        <button type="button" class="linkbtn" id="sb-share-ticket-${esc(b.id)}" data-share-ticket="${b.id}" aria-label="View full ${legs.length}-pick slip">${omitted?`View all ${legs.length}`:'View slip'}</button>
      </span>
    </div>
  </article>`;
}

/*
  The queue is open by default and says what each line is, because a market
  the board no longer offers is not going to be found by browsing. Voiding
  every retired line at once is offered as one button: the golf board was
  removed wholesale, so clearing it one market at a time is busywork that
  leaves other members' stakes stranded for however long it takes.
*/
function rulingQueue(markets,byMarket){
  const retired=markets.filter(m=>isGolf(m)||!isBookCategory(m));
  return `<details class="card sb-rulings" open><summary class="card-title">Needs a ruling · ${markets.length}</summary><div class="card-body">
    ${retired.length?`<div class="sb-ruling-bulk"><p>${retired.length} line${retired.length===1?"":"s"} the board no longer offers${retired.some(isGolf)?", including golf":""}. Voiding refunds every open ticket on them.</p><button type="button" class="btn small" data-void-retired="${esc(retired.map(m=>m.id).join(","))}">Void all ${retired.length} &amp; refund</button></div>`:""}
    ${markets.map(m=>{
      const os=byMarket.get(String(m.id))||[];
      const why=isGolf(m)?"Golf · off the board":!isBookCategory(m)?`${esc(m.category||"Other")} · off the board`:m.status==="locked"?"Locked · awaiting a ruling":"Closed · awaiting a ruling";
      return `<div class="sb-ruling"><small class="sb-ruling-why">${why}</small><strong>${esc(m.title)}</strong><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">${os.map(o=>`<button type="button" class="btn small" data-settle-market="${m.id}" data-settle-outcome="${o.id}">${esc(o.label)} won</button>`).join("")}<button type="button" class="linkbtn" data-void-market="${m.id}">Void + refund</button></div></div>`;
    }).join("")}
  </div></details>`;
}
/*
  OPEN BY DEFAULT FOR THE PERSON WHO OWNS IT.

  This was a collapsed <details> titled "Commissioner window", sitting below the
  leaderboard and the receipts - so the one screen in the app that can open a
  betting line looked like it could not, and the person who asked for the
  feature had it all along. A commissioner is here to book. Nobody else ever
  sees it: canBook gates the whole thing.
*/
function commissionerBook(){return `<details class="card sb-book" open><summary class="card-title">Open a line</summary><form class="card-body" id="sportsbook-market-form"><label for="book-title">Market</label><input id="book-title" maxlength="120" required placeholder="Market title"><label for="book-category">Category</label><select id="book-category"><option>Fantasy</option></select><label for="book-close">Closes</label><input id="book-close" type="datetime-local"><label for="book-note">House note</label><input id="book-note" maxlength="180" placeholder="Optional"><p class="muted tiny">American odds, like -110 or +150. Two outcomes minimum, the third optional.</p><div class="section-head"><h3>Outcomes</h3></div>${outcomeInput(1,"YES","-110")}${outcomeInput(2,"NO","-110")}${outcomeInput(3,"","")}<div class="row-end"><button class="btn" type="submit">Open market</button></div></form></details>`}
function refreshFeedControl(status={}){const objects=Number(status.monthlyEventObjects)||0,last=status.lastSuccessAt?fmtTime(status.lastSuccessAt):"not synced";return `<div class="sb-feed-control"><div><small>NFL FEED</small><span>Pick’em and existing ticket results</span></div><button type="button" class="btn small" id="sb-feed-refresh">Refresh results</button><p id="sb-feed-status" class="muted tiny" aria-live="polite">Last ${esc(last)} · ${objects} API event objects this month${status.lastError?` · ${esc(status.lastError)}`:""}</p></div>`}
function outcomeInput(n,label,odds){return `<div class="row" style="gap:8px"><input data-book-label="${n}" maxlength="60" placeholder="Outcome ${n}" value="${esc(label)}" ${n<3?"required":""}><input data-book-odds="${n}" inputmode="numeric" placeholder="-110" value="${esc(odds)}" style="max-width:100px" ${n<3?"required":""}></div>`}

/*
  THE CLAIM. One button, one RPC, and the page redraws from the wallet the
  database hands back rather than from an optimistic guess - the whole reason
  this moved out of the automatic path is so the number is a record of somebody
  turning up, and a client-side increment would not be that.
*/
function wireClaim(view,active=()=>view.isConnected){
  const btn=view.querySelector("#sb-claim");
  if(!btn)return;
  btn.addEventListener("click",async()=>{
    if(btn.disabled||!active())return;
    const label=btn.textContent;
    btn.disabled=true;btn.setAttribute('aria-busy','true');btn.textContent='Claiming…';
    try{
      const{data,error}=await db().rpc("sportsbook_claim_daily");
      if(!active())return;
      if(error)throw error;
      const row=Array.isArray(data)?data[0]:data;
      if(Number(row?.credited)>0)confirmCabinetAction(btn,{kind:'sin',amount:Number(row.credited)});
      toast(row?.credited?`+${row.credited} SIN claimed`:"Claimed");
      render(view);
    }catch(err){
      if(!active())return;
      btn.disabled=false;btn.removeAttribute('aria-busy');btn.textContent=label;
      /* An un-migrated database has no claim function. Say which file. */
      toast(/claim_daily|schema cache|does not exist/i.test(err.message||"")
        ? "Run sportsbook_claim_schema.sql in Supabase"
        : (err.message||"Could not claim that"),true);
    }
  });
}

/*
  PULL, DISMISS, SHARE - the three things you can do to a ticket you hold.

  PULL refunds the stake and is refused by the database once any leg's market
  has locked. DISMISS only hides a graded ticket from this list; the row and
  every SIN it moved stay in Receipts, which is why it does not ask for
  confirmation and pulling does.
*/
function wireTicketActions(view,marketMap,outcomeMap,me,refreshFantasy=async()=>{}){
  view._bookTicketController?.abort();
  const controller=new AbortController();view._bookTicketController=controller;
  const generation=renderGeneration;
  const current=()=>activeBook===view&&generation===renderGeneration&&view.isConnected&&String(currentMember()?.id)===String(me.id);
  view.addEventListener('click',async event=>{
    const button=event.target.closest('[data-share-ticket],[data-cancel-bet],[data-dismiss-bet]');
    if(!button||!view.contains(button)||view._bookTicketBusy)return;
    const id=button.dataset.shareTicket||button.dataset.cancelBet||button.dataset.dismissBet;
    const bet=(view.__bets||[]).find(row=>String(row.id)===String(id));
    if(!bet){toast('That ticket is no longer on screen',true);return;}
    if(button.hasAttribute('data-cancel-bet')&&!confirm(`Pull this ticket and take the ${num(bet.stake)} SIN back?`))return;
    view._bookTicketBusy=true;button.disabled=true;
    try{
      if(button.hasAttribute('data-share-ticket')){await refreshFantasy();if(current())await shareTicket({bet,legs:entryLegs(bet,marketMap,outcomeMap),member:me,origin:button.closest('.sb-ticket')});}
      else{
        const pull=button.hasAttribute('data-cancel-bet');
        const {data,error}=await db().rpc(pull?'sportsbook_cancel_bet':'sportsbook_dismiss_bet',{target_bet_id:Number(id)});
        if(error)throw error;
        if(current()){toast(pull?`+${num(data??bet.stake)} SIN refunded`:'Cleared. It stays in Receipts.');void render(view);}
      }
    }catch(error){if(current())toast(needsMigration(error)?MIGRATE:(error.message||'Could not finish that ticket action'),true);}
    finally{view._bookTicketBusy=false;if(button.isConnected)button.disabled=false;}
  },{signal:controller.signal});
}

function wireBookTabs(view,memberId) {
  const tabs=[...view.querySelectorAll('[data-sb-view]')];if(!tabs.length)return;
  const select=tab=>{
    const key=tab.dataset.sbView;view.dataset.bookView=key;if(key==='pickem')void view._refreshPickemContext?.(false);
    for(const button of tabs){const on=button===tab;button.setAttribute(button.getAttribute('role')==='tab'?'aria-selected':'aria-expanded',String(on));button.tabIndex=on||button.dataset.sbView==='tickets'||key==='tickets'&&button.dataset.sbView==='markets'?0:-1;view.querySelector('#'+button.getAttribute('aria-controls')).hidden=!on;}
    const extras=view.querySelector('.sb-book-extras');if(extras)extras.hidden=key==='pickem';
    writeBookState(memberId,{product:key==='pickem'?'pickem':'book',tab:key==='tickets'?'tickets':'markets'});
  };
  const requested=new URLSearchParams(location.hash.split('?')[1]||'');
  const saved=readBookState(memberId),key=requested.has('player')?'markets':(requested.get('product')||saved.product)==='pickem'?'pickem':saved.tab==='tickets'?'tickets':'markets';
  select(tabs.find(tab=>tab.dataset.sbView===key)||tabs[0]);
  const keyboardTabs=tabs.filter(tab=>tab.getAttribute('role')==='tab');
  tabs.forEach(tab=>{tab.addEventListener('click',()=>select(tab));tab.addEventListener('keydown',event=>{const index=keyboardTabs.indexOf(tab);if(index<0||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?keyboardTabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+keyboardTabs.length)%keyboardTabs.length;select(keyboardTabs[next]);keyboardTabs[next].focus();});});
}

let stopRemembering=null;
export function leave(){activeBook?._bookTicketController?.abort();activeBook=null;renderGeneration++;stopLive?.();stopLive=null;stopBankroll();stopBankroll=()=>{};stopRemembering?.();stopRemembering=null;stopSlipDrag?.();stopSlipDrag=null;stopSlipReserve();stopSlipReserve=()=>{}}
function rememberView(view,memberId){
  if(!view.isConnected)return;
  stopRemembering?.();stopRemembering=null;
  const saved=readBookState(memberId);
  const requestedPlayer=new URLSearchParams(location.hash.split("?")[1]||"").get("player");
  if(requestedPlayer)writeBookState(memberId,{product:"book",tab:"markets"});
  view.dataset.restoreScrollY=String(saved.scroll);
  let active=view.dataset.route==="sportsbook"&&!view.classList.contains("is-route-loading");
  const save=()=>{if(active&&view.isConnected){writeBookState(memberId,{scroll:window.scrollY});saveBookVisit(view,memberId)}};
  const onReady=event=>{if(event.detail?.route==="sportsbook")active=true};
  window.addEventListener("dfl:route-performance",onReady);
  window.addEventListener("pagehide",save);
  stopRemembering=()=>{save();window.removeEventListener("dfl:route-performance",onReady);window.removeEventListener("pagehide",save)};
}

function wireFeedRefresh(view){
  const button=view.querySelector("#sb-feed-refresh");if(!button)return;
  button.addEventListener("click",async()=>{const status=view.querySelector("#sb-feed-status");button.disabled=true;if(status)status.textContent="Pulling matchups and prop lines…";
    const{data,error}=await edge().functions.invoke("sync-sportsbook-feed",{body:{action:"sync"},headers:privilegedFunctionHeaders()});
    if(error||data?.ok===false){button.disabled=false;if(status)status.textContent=data?.error||error?.message||"Feed unavailable";return}
    toast(`${data.cached?"Cached · ":""}${Number(data.games||0)} games · ${Number(data.props||0)} props · ${Number(data.teamTotals||0)} totals · ${Number(data.billedEventObjects||0)} new API objects`);render(view);
  });
}

// ---------------------------------------------------------------------
// THE SLIP
// ---------------------------------------------------------------------
/*
  THE REVIEW STEP IS NOT DECORATION.

  Submitting the form the first time only re-labels the button; the second
  press places. On a parlay that matters more than it did on a single - the
  combined price of six legs is a number nobody can sanity-check at a glance,
  so there is one deliberate beat between "that looks right" and the SIN
  leaving the wallet.

  And before it leaves, every leg is re-read from the database. A commissioner
  can move a line or close a market while the slip is open, and a member is
  entitled to see the price they are actually getting rather than the one that
  was on screen when they started.
*/
function openSlip(view,outcomeMap,marketMap,wallet,refresh){
  const board=view.querySelector('#sportsbook-wrap'),boardScroll={left:scrollX,top:scrollY};
  const previous=view.querySelector(".sb-slip");
  if(previous){stopSlipDrag?.();cancelUiExit(previous);cancelUiMotion(previous);previous.remove()}
  let picks=slip.map(id=>outcomeMap.get(String(id))).filter(Boolean);
  if(!picks.length){toast("Choose a line first",true);return}

  let available=Number(wallet?.balance||0);
  const memberId=currentMember()?.id;
  if(slipStakeMember!==memberId){slipStake=null;slipStakeMember=memberId;}
  const dialog=document.createElement("dialog");
  dialog.className="sb-slip";
  dialog.addEventListener('close',()=>cancelUiMotion(dialog));
  dialog.setAttribute("aria-labelledby","sb-slip-title");
  dialog.innerHTML=`<form novalidate>
    <div class="sb-slip-head"><span class="dfl-sheet-grip" aria-hidden="true"></span><h2 id="sb-slip-title" tabindex="-1" autofocus>Bet slip</h2><button type="button" class="linkbtn" data-close>Close</button></div>
    <div class="sb-slip-content"><ol class="sb-slip-picks" data-picks></ol>
    <div class="sb-slip-price"><span>Combined price</span><strong data-combined>—</strong></div>
    <div class="sb-slip-fields">
      <label>Stake <span>SIN</span><input name="stake" inputmode="numeric" autocomplete="off" value="${esc(slipStake??(Math.min(50,available)||""))}" aria-describedby="sb-slip-error"></label>
      <div><span>Estimated return</span><output data-return aria-live="polite">—</output></div>
    </div>
    <p class="sb-slip-available"><span data-slip-balance>${num(available)}</span> SIN available &middot; Return includes your stake</p>
    <p id="sb-slip-error" role="status"></p>
    </div><footer class="sb-slip-footer"><div class="sb-slip-totals"><span>Stake<b data-footer-stake>—</b></span><span>Est. return<b data-footer-return>—</b></span></div><button type="submit" class="btn sb-slip-submit">Review bet</button></footer>
  </form>`;
  view.append(dialog);

  const form=dialog.querySelector("form"),input=form.elements.stake;
  const submit=dialog.querySelector('[type="submit"]'),status=dialog.querySelector("#sb-slip-error");
  let reviewed=false,busy=false;

  /* Closing repaints the board rather than reloading it: dropping picks in
     here has to show up out there, and nothing in the database moved. */
  const close=()=>{if(busy)return;slipStake=input.value;exitSheet(dialog,()=>{stopSlipDrag?.();stopSlipDrag=null;dialog.close();dialog.remove();if(view.isConnected&&view.dataset.route==='sportsbook'&&(!board||board.isConnected&&view.contains(board))){refresh();view.querySelector("[data-slip-open]")?.focus({preventScroll:true});window.scrollTo({...boardScroll,behavior:'instant'})}})};
  dialog.querySelector("[data-close]").addEventListener("click",close);
  dialog.addEventListener("cancel",event=>{event.preventDefault();close()});

  const updateAmounts=()=>{
    reviewed=false;
    const combined=combineOdds(picks.map(o=>Number(o.odds_american)));
    dialog.querySelector("[data-combined]").textContent=combined===null?"—":fmtOdds(combined);
    const stake=parseStake(input.value,available);
    const payout=stake===null?null:entryReturn(stake,picks.map(o=>Number(o.odds_american)));
    dialog.querySelector("[data-return]").textContent=payout===null?"—":`${num(payout)} SIN`;
    dialog.querySelector('[data-footer-stake]').textContent=stake===null?'—':`${num(stake)} SIN`;
    dialog.querySelector('[data-footer-return]').textContent=payout===null?'—':`${num(payout)} SIN`;
    submit.textContent=picks.length===1?"Review bet":`Review ${picks.length}-pick entry`;
    status.textContent=picks.length>1?"Every pick has to land.":"";
  };
  const paint=()=>{
    reviewed=false;
    dialog.querySelector("[data-picks]").innerHTML=picks.map((o,i)=>`
      <li class="sb-slip-pick">
        <span class="sb-slip-index" aria-hidden="true">${i+1}</span>
        <span class="sb-slip-pick-body"><strong>${esc(o.label)}</strong><small>${esc(marketMap.get(String(o.market_id))?.title||"")}</small></span>
        <strong class="sb-slip-pick-odds" data-price="${o.id}">${fmtOdds(o.odds_american)}</strong>
        ${picks.length>1?`<button type="button" class="sb-slip-drop" data-drop="${o.id}" aria-label="Remove ${esc(o.label)}">&times;</button>`:""}
      </li>`).join("");
    updateAmounts();
    dialog.querySelectorAll("[data-drop]").forEach(btn=>btn.addEventListener("click",()=>{
      const id=String(btn.dataset.drop);
      picks=picks.filter(o=>String(o.id)!==id);
      slip=slip.filter(x=>String(x)!==id);
      if(!picks.length){close();return}
      paint();
    }));
  };
  dialog._bookBalanceChanged=balance=>{available=balance;dialog.querySelector('[data-slip-balance]').textContent=num(balance);updateAmounts();};
  input.addEventListener("input",()=>{slipStake=input.value;updateAmounts()});
  paint();
  const drag=mountSheetDrag(dialog,{handle:dialog.querySelector(".sb-slip-head"),canDismiss:()=>!busy,dismiss:close});
  stopSlipDrag=()=>drag.stop();
  dialog.showModal();
  enterSheet(dialog,{offset:32});
  fitDialogToViewport(dialog);
  dialog.querySelector("#sb-slip-title").focus({preventScroll:true});

  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(busy||dialog.dataset.uiClosing)return;
    const stake=parseStake(input.value,available);
    if(stake===null){status.textContent="Enter a whole SIN amount within your available balance.";input.focus();return}
    if(!reviewed){
      reviewed=true;
      status.textContent=picks.length>1
        ? `All ${picks.length} picks have to land. Confirm to place it.`
        : "Review your selection and stake, then confirm.";
      submit.textContent=`Confirm ${num(stake)} SIN ${picks.length>1?`${picks.length}-pick entry`:"bet"}`;
      return;
    }
    busy=true;submit.disabled=true;input.disabled=true;
    status.textContent="Checking the latest lines…";
    try{
      const ids=picks.map(o=>o.id);
      const[priceResult,marketResult]=await Promise.all([
        db().from("sportsbook_outcomes").select("*").in("id",ids),
        db().from("sportsbook_markets").select("*").in("id",picks.map(o=>o.market_id))
      ]);
      if(priceResult.error||marketResult.error)throw priceResult.error||marketResult.error;
      const latest=new Map((priceResult.data||[]).map(o=>[String(o.id),o]));
      const live=new Map((marketResult.data||[]).map(m=>[String(m.id),m]));

      const shut=picks.find(o=>{const m=live.get(String(o.market_id));return !m||!isOpen(m)});
      if(shut)throw new Error(`${live.get(String(shut.market_id))?.title||"A market"} has closed. Nothing was placed.`);

      const moved=picks.filter(o=>{
        const now=latest.get(String(o.id));
        return !now||Number(now.odds_american)!==Number(o.odds_american)||now.label!==o.label;
      });
      if(moved.length){
        picks=picks.map(o=>latest.get(String(o.id))||o);
        slip=picks.map(o=>String(o.id));
        busy=false;submit.disabled=false;input.disabled=false;
        paint();
        status.textContent=`${moved.length===1?"A line":`${moved.length} lines`} moved. Review the new price before confirming.`;
        return;
      }

      status.textContent="Placing your entry…";
      const{error}=await db().rpc("sportsbook_place_entry",{entry_outcome_ids:ids.map(Number),sin_stake:stake,quoted_prices:Object.fromEntries(picks.map(o=>[String(o.id),Number(o.odds_american)]))});
      if(error)throw error;
      slip=[];slipStake=null;stopSlipDrag?.();stopSlipDrag=null;
      dialog.close();dialog.remove();
      toast(picks.length>1?`${picks.length}-pick entry confirmed`:"Ticket confirmed");
      await render(view);
    }catch(error){
      /* A database still on the old schema can take a single the old way. It
         cannot take a parlay at all, and saying so beats a silent failure. */
      if(needsMigration(error)){
        if(picks.length===1){
          try{
            const{error:legacy}=await db().rpc("sportsbook_place_bet",{target_outcome_id:Number(picks[0].id),sin_stake:stake});
            if(legacy)throw legacy;
            slip=[];slipStake=null;stopSlipDrag?.();stopSlipDrag=null;
            dialog.close();dialog.remove();
            toast("Ticket confirmed");
            await render(view);
            return;
          }catch(fallback){error=fallback}
        }else{
          error=new Error(`Multi-pick entries need the new tables. ${MIGRATE}`);
        }
      }
      reviewed=false;
      submit.textContent=picks.length===1?"Review bet":`Review ${picks.length}-pick entry`;
      status.textContent=error.message||"Could not confirm. Check My bets before trying again.";
    }finally{
      busy=false;submit.disabled=false;input.disabled=false;
    }
  });
}

function wireCommissioner(view){const form=view.querySelector("#sportsbook-market-form");form?.addEventListener("submit",async e=>{e.preventDefault();const os=[1,2,3].map(n=>({label:form.querySelector(`[data-book-label="${n}"]`)?.value.trim()||"",odds:Number(form.querySelector(`[data-book-odds="${n}"]`)?.value.trim()||0)})).filter(o=>o.label);if(os.length<2||os.some(o=>!(o.odds<=-100||o.odds>=100))){toast("Use American odds like -110 or +150",true);return}const closes=form.querySelector("#book-close").value,btn=form.querySelector('button[type="submit"]');btn.disabled=true;try{const{error}=await db().rpc("sportsbook_create_market",{market_title:form.querySelector("#book-title").value.trim(),market_category:form.querySelector("#book-category").value,market_source:"commissioner",market_closes_at:closes?new Date(closes).toISOString():null,market_lore_note:form.querySelector("#book-note").value.trim(),market_outcomes:os});if(error)throw error;toast("Market open");render(view)}catch(err){toast(err.message||"Could not open that market",true);btn.disabled=false}});view.querySelectorAll("[data-settle-market]").forEach(btn=>btn.addEventListener("click",async()=>{const label=btn.textContent.replace(/ won$/i,"").trim();if(!confirm(`Settle with ${label} as the winner?`))return;btn.disabled=true;try{const{error}=await db().rpc("sportsbook_settle_market",{target_market_id:Number(btn.dataset.settleMarket),winning_outcome_id:Number(btn.dataset.settleOutcome)});if(error)throw error;toast("Market settled");render(view)}catch(err){toast(err.message||"Could not settle that market",true);btn.disabled=false}}));view.querySelectorAll("[data-void-market]").forEach(btn=>btn.addEventListener("click",async()=>{if(!confirm("Void this market and refund open tickets?"))return;btn.disabled=true;try{const{error}=await db().rpc("sportsbook_void_market",{target_market_id:Number(btn.dataset.voidMarket)});if(error)throw error;toast("Market voided");render(view)}catch(err){toast(err.message||"Could not void that market",true);btn.disabled=false}}));
  /*
    CLEARING A RETIRED BOARD, ONE CONFIRMATION.

    Sequential rather than Promise.all: each void writes wallets and the
    ledger for every open ticket on its market, and a failure halfway
    through should stop and report how far it got rather than firing the
    rest anyway. Voids are independent, so the ones that landed stay
    landed and the button can simply be pressed again.
  */
  view.querySelectorAll("[data-void-retired]").forEach(btn=>btn.addEventListener("click",async()=>{
    const ids=String(btn.dataset.voidRetired||"").split(",").filter(Boolean);
    if(!ids.length)return;
    if(!confirm(`Void ${ids.length} retired line${ids.length===1?"":"s"} and refund every open ticket on them?`))return;
    btn.disabled=true;
    let done=0;
    try{
      for(const id of ids){
        const{error}=await db().rpc("sportsbook_void_market",{target_market_id:Number(id)});
        if(error)throw error;
        done+=1;
      }
      toast(`${done} line${done===1?"":"s"} voided and refunded`);
    }catch(err){
      toast(done?`${done} of ${ids.length} voided, then: ${err.message||"failed"}`:(err.message||"Could not void those lines"),true);
    }
    render(view);
  }));}
