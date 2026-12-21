import {mountHomePlayoffPicture} from '../home-playoff-picture.js';
import {homeStudioTabs,mountHomeStudio} from '../home-studio.js';
import {fantasySeasonPhase} from '../fantasy-season-phase.js';
import {postseasonBroadcast} from '../postseason-model.js';
import {replaceStableContent,updateStableContent} from '../stable-content.js';
import {placeBreakingTradeCoverage} from '../breaking-trade.js';
import {mountHomeRhythm} from '../home-rhythm.js';
import {createHomeMomentEdition} from '../home-moment-stories.js';
import {homeDailyDeskMarkup,updateHomeDailyDesk} from '../home-daily-desk.js';
import {mountHomeHighlights} from '../home-highlights.js';
import {powerRankingsMarkup,powerRankingsLoading,mountPowerRankings} from '../league-power-ui.js';
import {seasonFocusMarkup} from '../season-surface.js';
import {homeWeekPlan,homeWeekReceipt,mountHomeWeekFlow} from '../home-week-flow.js';
import {startSitContent,startSitSummary} from '../start-sit-ui.js';
import {syncHomePrimaryAction} from '../home-primary-action.js';
import {loadRosterCoach} from '../roster-coach-data.js';
import {mountLiveScoreRefresh} from '../live-score-refresh.js';
import {mountHomeMatchupPreview} from "../home-matchup-preview.js";
import {disclosure,wirePageDisclosures} from "../page-disclosure.js";
import {loadClubhouseWeek,loadWeeklyRosters} from "../weekly-clubhouse-data.js";
// =====================================================================
// Home - the league's front page.
// ---------------------------------------------------------------------
// This was a crest, a nav strip and three lists of database rows. It now
// leads with whatever is actually happening, because that is the only
// question a front page has to answer:
//
//   THE STAGE     the DFL Broadcast billboard. Curated commissioner slides,
//                 genuinely important live competition, and league lore.
//                 Routine utility belongs to the league desk and its pages.
//   THE SNAPSHOT  three visible figures - your record, the leader and dues -
//                 each a link to where it came from.
//   THE CREED     DRAFT * GOLF * SIN * FOLD, still the navigation.
//   NEWS          announcements as news cards rather than table rows.
//
// The stage is deliberately the only place on this page allowed a big
// number, and the crest sits in an identity block at the bottom: the splash
// carries the brand on launch, so repeating it at full size above the fold
// made the page an About screen.
// =====================================================================
import { db, configured } from "../supabase.js";
import { activityLine, ACTIVITY_RPC, ACTIVITY_MISSING } from "../activity.js";
import { esc, fmtDate, fmtWhen, fmtShort, money, errorBox, toast } from "../ui.js";
import { APP_VERSION, LEAGUE_FOUNDED } from "../config.js";
import { checkForUpdate } from "../update.js";
import { promptInstall, isInstalled } from "../install.js";
import { currentMember, loadMemberDirectory } from "../members.js";
import { addControl, editControls, wireInline, canEdit, visible, hiddenClass } from "../inline.js";
import { loadSettings, saveSetting, KEY_LOGO, broadcastOff } from "../settings.js";
import { loadLore } from "../lore.js";
import { broadcastContext, buildDeck, loadGolfDay, loadBroadcastItems, loadBroadcastOverrides } from "../broadcast-deck.js";
import {homeBroadcastDeck,homeLeagueFile,homeLeagueTools,homeNewspaperMasthead,homeSectionLinks,wireHomeNewspaperSections} from "../home-presentation.js";
import { renderStage, startStage } from "../broadcast-stage.js";
import { presenceHtml, presenceNow, onPresence } from "../presence.js";
import { loadWall, updateWall, wireWall } from "../member-wall.js";
import {mountWallLive} from '../wall-live.js';
import { draftView, draftCard } from "../draft-order.js";
import { loadDraftOrder } from "../draft-order-data.js";
import { powerPulseView } from "../power-pulse.js";
import { factOfTheDay, funFacts } from "../funfacts.js";
import { buildClubhouseWeekly, homeRivalryStory } from "../home-clubhouse.js";
import { buildHomeWeekOutlook, HOME_OUTLOOK_POSITIONS } from "../home-week-outlook.js";
import { buildNextMove } from "../next-move.js";
import { teamPortrait } from "../team-presentation.js";
import { currentMatchupWeek, nextMoveSlide, tradeAlertSlide } from "../home-slides.js";

import { buildLeagueStakes } from "../league-stakes.js";
import { loadTradeAlerts, tradeAlertViewModel } from "../trade-alerts.js";
import { playerIdentity } from "../player-presentation.js";
import { playerLiveState } from "../live-score.js";
import { loadLeagueState } from "../league-state.js";
import { buildWeeklyBriefing,applyWeeklyBriefing } from "../weekly-briefing.js";
import { buildAftermath } from "../aftermath-share.js";
import { weeklySignalChanges } from "../weekly-signal-changes.js";
import {loadNflInjuries} from "../injury-report-data.js";
import {buildInjuryReport} from "../injury-report-model.js";
import {mountInjuryReport} from "../injury-report-ui.js";
import {homeInjuryPanelMarkup,mountHomeInjuryPanel} from '../home-injury-panel.js';
import { loadPickemBoard, homePickemMarkup } from "../sportsbook-pickem.js";
import { finishLoadingContent, loadingRows } from "../loading-presentation.js";

let stage = null;
let generation = 0;
let dropPresence = null;
let deferredStops = [];

async function loadHomeBootstrap(today) {
  const [bundled, bootstrapMembers, bootstrapDues] = await Promise.all([
    db().rpc("home_bootstrap", { home_today: today }),
    loadMemberDirectory().then(data => ({ data, error: null })),
    db().from("finance_payments").select("season,amount_due,amount_paid"),
  ]);
  if (!bundled.error && bundled.data) {
    if (bootstrapMembers.error || bootstrapDues.error) throw bootstrapMembers.error || bootstrapDues.error;
    return { ...bundled.data, members: bootstrapMembers.data || [], dues: bootstrapDues.data || [] };
  }
  /* Backward-compatible during rollout: the app remains usable between the
     code deployment and the database migration. */
  const [events, announcements, polls, leagues, members, golf, dues, standings, golfDone] = await Promise.all([
    db().from("events").select("*").gte("event_date", today).order("event_date", { ascending: true }).limit(3),
    db().from("announcements").select("*").order("created_at", { ascending: false }).limit(3),
    db().from("polls").select("*").eq("active", true).order("created_at", { ascending: false }).limit(3),
    db().from("sleeper_leagues").select("season,status,champion_user_id").order("season", { ascending: false }),
    Promise.resolve(bootstrapMembers),
    db().from("golf_outings").select("id,name,course,event_date,event_time,status").neq("status", "final").order("event_date", { ascending: true }).limit(1),
    Promise.resolve(bootstrapDues),
    db().from("sleeper_standings").select("season,sleeper_user_id,wins,losses,ties,rank,points_for"),
    db().from("golf_outings").select("id,name,finalized_at").not("finalized_at", "is", null).order("finalized_at", { ascending: false }).limit(5),
  ]);
  const error = events.error || announcements.error || polls.error || leagues.error || members.error || golf.error || dues.error || standings.error || golfDone.error;
  if (error) throw error;
  return { events: events.data || [], announcements: announcements.data || [], polls: polls.data || [], leagues: leagues.data || [],
    members: members.data || [], golf: golf.data || [], dues: dues.data || [], standings: standings.data || [], golf_done: golfDone.data || [] };
}

function rankMove(value) {
  const move = Number(value) || 0;
  if (!move) return `<span class="is-even">—</span>`;
  return `<span class="${move > 0 ? "is-up" : "is-down"}"><svg class="ico-sm" aria-hidden="true"><use href="#i-chev-right"></use></svg>${Math.abs(move)}</span>`;
}

/*
  A FACE, OR THE NEXT BEST THING.

  This used to fall back to the DFL mark, which meant that until somebody
  uploaded a photo every row on the board carried the identical crest - an
  avatar column that told the reader nothing and cost twelve image requests
  to say it. Initials at least distinguish one row from the next, and they
  are what the profile chooser and the wall already draw for a member with
  no picture.

  Uploaded photos are public by design: members carries a `public read`
  policy, so one member's picture shows on everybody's board, and only the
  member themselves can set it (dfl_update_profile resolves the row from the
  request, not from an argument).
*/
function memberAvatar(team, members, cls) {
  const member = (members || []).find(row => String(row.sleeper_user_id) === String(team?.sleeper_user_id));
  return teamPortrait({ ...team, identity: team?.identity || member || null }, { className: `${cls} home-rank-initials` });
}


/** Weekly performance editions stay separate from the league standings. */
export function homeRankingsCard(view,members=[]){return powerRankingsMarkup(view,members);}
function wireHomeRankings(root,view=null,members=[]){return mountPowerRankings(root,view,members);}

function outlookPlayerRow(player, index) {
  const matchup = player.matchup ? ` · ${player.matchup.tone} vs ${player.matchup.opponent}`
    : player.opponent ? ` · vs ${player.opponent}` : "";
  const state = playerLiveState(player);
  const source = player.scoreSource === "actual" ? "Actual pts" : "Projected pts";
  return `<li data-ui-player-row${index===0?' class="home-week-featured-player"':''}><b>${index + 1}</b><div class="home-outlook-player-main">${playerIdentity(player, { interactive: true, detail: `${player.nflTeam || "FA"} · ${player.ownerName}${matchup}` })}<em data-ui-player-score class="is-${player.scoreSource} is-${state.key}"><strong data-live-key="player:${esc(player.id)}" data-live-score="${Number(player.points).toFixed(1)}" data-live-state="${state.key}">${Number(player.points).toFixed(1)}</strong><small><span>${source}</span><span>${state.label}</span></small></em></div></li>`;
}

function playerScoreLine(player) {
  const state = playerLiveState(player);
  const matchup = player.matchup ? `${player.matchup.tone} vs ${player.matchup.opponent}` : `vs ${player.opponent || "TBD"}`;
  return `<span class="home-lineup-score"><b>${Number(player.points).toFixed(1)}</b> ${player.scoreSource === "actual" ? "Actual pts" : "Projected pts"}<small>${esc(state.label)}</small></span><span class="home-lineup-context">${esc([player.position, player.nflTeam, matchup].filter(Boolean).join(' · '))}</span>`;
}

/** A living current-week forecast: games, player leaders, and your lineup. */
export function homeWeeklyDigest(outlook, briefing = null, report = null, changes = [], { loading = false } = {}) {
  if (!outlook) return `<section class="home-weekly-digest is-loading"><p${loading ? ' role="status"' : ''}>${loading ? "Loading your week…" : "Weekly forecast unavailable."}</p>${loading ? '' : '<a class="linkbtn home-text-action" href="#/analyzer"><span>Open Analyzer</span><svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></a>'}</section>`;
  const swaps=outlook.startSit?.swaps||[];
  const alarms=(outlook.startSit?.alarms||[]).filter(alarm=>!swaps.some(swap=>(swap.out||swap.sit)?.id===alarm.player.id));
  const gameRow = (game,index) => `<article class="home-week-prediction${game.isMine?' is-mine':''}${index===0?' is-lead':''}" data-assemble><header><small>${esc(game.story || game.confidence)}</small>${game.isMine?'<span>Your matchup</span>':''}</header><div class="home-prediction-teams">${[game.winner,game.loser].map(side=>`<div><strong>${esc(side.name)}</strong><b>${Number(side.projection).toFixed(1)}</b></div>`).join('<span aria-hidden="true">vs</span>')}</div><footer><span>Projected</span><b>${game.margin.toFixed(1)} pt edge</b></footer></article>`;
  const predictions = outlook.predictions || [];
  const firstGames = predictions.slice(0, 3);
  const moreGames = predictions.slice(3);
  return `<section class="home-weekly-digest" data-home-outlook-week="${esc(outlook.week)}">
    <nav class="home-week-tabs" data-ui-tabs role="tablist" aria-label="Week Ahead views">
      <button id="home-week-tab-brief" type="button" role="tab" aria-controls="home-week-panel-brief" aria-selected="true" tabindex="0" data-week-tab="brief">Briefing</button>
      <button id="home-week-tab-picks" type="button" role="tab" aria-controls="home-week-panel-picks" aria-selected="false" tabindex="-1" data-week-tab="picks">Predictions</button>
      <button id="home-week-tab-players" type="button" role="tab" aria-controls="home-week-panel-players" aria-selected="false" tabindex="-1" data-week-tab="players">Top Players</button>
      <button id="home-week-tab-startsit" type="button" role="tab" aria-controls="home-week-panel-startsit" aria-selected="false" tabindex="-1" data-week-tab="startsit">Start / Sit${alarms.length || swaps.length ? `<b>${alarms.length + swaps.length}</b>` : ""}</button>
    </nav>
    <div class="home-week-panels">
      <section id="home-week-panel-brief" class="home-outlook-block home-week-brief" role="tabpanel" aria-labelledby="home-week-tab-brief" data-week-panel="brief">
        <strong class="home-brief-headline">${esc(briefing?.headline || "Your week is taking shape")}</strong>
        <div class="home-brief-grid">
          <article><small>LINEUP CALL</small><span data-brief-lineup>${esc(briefing?.lineup || "Checking your starters")}</span></article>
          <article data-brief-next-move data-daily-owned${briefing?.actionUrl&&briefing.actionUrl!=='#/analyzer'?'':' hidden'}><small data-brief-action-kind>${esc(briefing?.actionLabel||'NEXT MOVE')}</small><a href="${esc(briefing?.actionUrl||'#/analyzer')}"${briefing?.actionUrl?.startsWith('https://')?' target="_blank" rel="noopener noreferrer"':''} data-brief-action>${esc(briefing?.action || "Keep the roster ready")}</a><small data-brief-checked></small></article>
        </div>
        <a class="home-text-action" href="#/stakes"><span>${fantasySeasonPhase(outlook?.week).playoffs?'Playoffs':'Playoff race'}</span><svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></a>
        ${report ? `<aside class="home-tuesday-receipt"><div><small>LAST WEEK · FINAL</small><strong>${esc(report.title)}</strong><span>${esc(report.highlights?.[0]?.title || "League receipts ready")} · ${esc(report.highlights?.[0]?.detail || "")}</span></div><a class="btn small" href="#/clubhouse?season=${report.season}&amp;week=${report.week}">Open &amp; share recap</a></aside>` : ""}
        ${changes.length ? `<aside class="home-signal-changes"><small>LATEST UPDATES</small>${changes.slice(0, 3).map(change => `<span class="is-${change.impact}"><strong>${esc(change.name)}</strong><em>${esc(change.detail)}</em></span>`).join("")}</aside>` : ""}
      </section>
      <section id="home-week-panel-picks" class="home-outlook-block home-outlook-games" role="tabpanel" aria-labelledby="home-week-tab-picks" data-week-panel="picks" hidden>
        <div>${firstGames.map(gameRow).join("") || `<p class="home-outlook-empty">Matchups will appear when Sleeper publishes the slate.</p>`}</div>
        ${moreGames.length ? `<details class="home-outlook-more"><summary>All ${predictions.length} matchups</summary><div>${moreGames.map(game=>gameRow(game,-1)).join("")}</div></details>` : ""}
      </section>
      <section id="home-week-panel-players" class="home-outlook-block home-outlook-players" role="tabpanel" aria-labelledby="home-week-tab-players" data-week-panel="players" hidden>
        <nav class="home-position-tabs" data-ui-tabs aria-label="Player position">${HOME_OUTLOOK_POSITIONS.map((position, index) => `<button type="button" data-position-tab="${position}" aria-pressed="${index === 0}">${position}</button>`).join("")}</nav>
        <div>${HOME_OUTLOOK_POSITIONS.map((position, index) => `<section data-position-panel="${position}" ${index === 0 ? "" : "hidden"}><ol>${(outlook.leaders[position] || []).map(outlookPlayerRow).join("") || `<li class="is-empty">No projection</li>`}</ol></section>`).join("")}</div>
      </section>
      <section id="home-week-panel-startsit" class="home-outlook-block home-outlook-startsit" role="tabpanel" aria-labelledby="home-week-tab-startsit" data-week-panel="startsit" hidden>${swaps.length||alarms.length?`<div class="home-outlook-title"><h3>${esc(startSitSummary(outlook.startSit||{}))}</h3></div>`:''}
        ${startSitContent(outlook.startSit||{},{leagueId:outlook.leagueId})}
        <footer><a class="home-text-action" href="#/analyzer"><span>Review lineup in Analyzer</span><svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></a></footer>
      </section>
    </div>
  </section>`;
}

export function homeWeeklyFocus(outlook,briefing=null,{edition={}}={}){
 return homeDailyDeskMarkup({outlook,briefing,edition});
}

function wireHomeWeekHub(root) {
  const plan=root.closest('[data-home-week-part="plan"]')||root.querySelector('[data-home-week-part="plan"]');
  const week=root.querySelector('[data-home-outlook-week]')?.dataset.homeOutlookWeek,label=plan?.querySelector('[data-home-week-label]');
  if(label&&week){label.textContent='Week '+week;label.hidden=false}
  const revealTab=button=>{
    const strip=button.parentElement,b=button.getBoundingClientRect(),s=strip.getBoundingClientRect();
    const inset=strip.scrollWidth>strip.clientWidth?20:0;
    const delta=b.left<s.left+inset?b.left-s.left-inset:b.right>s.right-inset?b.right-s.right+inset:0;
    if(delta)strip.scrollBy({left:delta,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.uiMotion==='off'?'auto':'smooth'});
  };
  const setWeekPanel = name => {
    root.querySelectorAll("[data-week-tab]").forEach(button => {
      const selected = button.dataset.weekTab === name;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    root.querySelectorAll("[data-week-panel]").forEach(panel => { panel.hidden = panel.dataset.weekPanel !== name; });
    const selected=root.querySelector('[data-week-tab="'+name+'"]');if(selected)revealTab(selected);
  };
  root.querySelectorAll("[data-week-tab]").forEach(button => button.addEventListener("click", () => setWeekPanel(button.dataset.weekTab)));
  root.querySelectorAll("[data-week-tab]").forEach(button => button.addEventListener("keydown", event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...root.querySelectorAll('[data-week-tab]')], index = tabs.indexOf(button);
    const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1)
      : tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    setWeekPanel(next.dataset.weekTab);
    next.focus();
  }));
  root.querySelectorAll("[data-position-tab]").forEach(button => button.addEventListener("click", () => {
    const position = button.dataset.positionTab;
    root.querySelectorAll("[data-position-tab]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    root.querySelectorAll("[data-position-panel]").forEach(panel => { panel.hidden = panel.dataset.positionPanel !== position; });
    revealTab(button);
  }));
}

export function leave() {
  try { stage?.stop(); } catch (err) { console.warn(err); }
  stage = null;
  try { dropPresence?.(); } catch { }
  dropPresence = null;
  deferredStops.forEach(stop => { try { stop(); } catch {} });
  deferredStops = [];
}

function whenNear(node, task, rootMargin="700px 0px") {
  if (!node) return () => {};
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    observer?.disconnect();
    Promise.resolve().then(task).catch(error => console.warn("deferred Home section unavailable", error));
  };
  let observer = null;
  if (typeof IntersectionObserver === "function") {
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) run();
    }, { rootMargin });
    observer.observe(node);
  } else {
    queueMicrotask(run);
  }
  return () => { done = true; observer?.disconnect(); };
}

function installHelp(){const ua=navigator.userAgent;if(/iphone|ipad|ipod/i.test(ua))return "In Safari: Share, then Add to Home Screen";if(/android/i.test(ua))return "Chrome menu (⋮), then Install app";return "Chrome menu (⋮) → Cast, save and share → Install page as app"}

const STAGE_UTILITY = new Set(["events", "poll", "news", "dues"]);
function editorialStage(ctx, { custom = [], off = new Set(), overrides = new Map() } = {}) {
  // GameDay owns the personal matchup in every phase of the week.
  const ranked = buildDeck(ctx, { custom, off: new Set([...off, "myMatchup"]), overrides, max: 20 });
  const picked = ranked.filter((it) => {
    if (it.source === "manual" || it.pinned) return true;
    if (STAGE_UTILITY.has(it.generator)) return false;
    if ((it.generator === "golf" || it.generator === "fantasy") && it.temporal === "upcoming") return false;
    return true;
  });
  if (picked.length) return picked;
  return ranked.filter((it) => it.generator === "identity").slice(0, 1);
}

function tradePackageLine(pkg) {
  const players = (pkg.players || []).map(player => player.name).filter(Boolean);
  const shown = players.slice(0, 3);
  const extra = players.length - shown.length;
  return `<span><b>${esc(pkg.teamName)}</b><em>${esc(shown.join(" + ") || "No rated players")}${extra > 0 ? ` +${extra} more` : ""}</em></span>`;
}

/** A persistent record of league deals. Breaking coverage may end; the result
 * belongs on Home until newer trades replace it, just like a real transaction
 * wire rather than a temporary notification. */
export function homeTradeWire(alerts) {
  if (alerts == null) return `<section class="home-trade-wire is-loading"><header><h2>TRADE WIRE</h2><small>DFLYZER VERDICTS</small></header><p>Checking the league wire…</p></section>`;
  const recent = (alerts || []).slice(0, 1);
  const tradeRow = alert => {
    const outcome = alert.outcome || { grade: "Not rated", tone: "review", detail: "A complete player estimate is unavailable." };
    const teams = alert.teams.map(team => team.teamName).filter(Boolean);
    const matchup = teams.length > 1 ? teams.join(teams.length>2?' + ':' ↔ ') : teams[0] || "Completed trade";
    const verdict = outcome.winner ? outcome.loser?`${outcome.winner} beat ${outcome.loser}`:`${outcome.winner} · biggest value gain` : matchup;
    return `<a class="home-trade-item is-${esc(outcome.tone)}" href="${esc(alert.href || "#/trade")}" data-assemble>
      <div class="home-trade-call"><small>${alert.week ? `WEEK ${esc(alert.week)}` : "COMPLETED"}</small><strong>${esc(outcome.displayGrade||outcome.grade)}</strong><em>${outcome.closeness == null ? "UNRATED" : `${esc(outcome.closeness)}% ${esc(alert.balanceLabel||'VALUE BALANCE')}`}</em></div>
      <div class="home-trade-deal"><h3>${esc(verdict)}</h3><div>${alert.packages.slice(0, 2).map(tradePackageLine).join("")}</div><p>${esc(outcome.detail)}</p></div>
      <svg class="ico-sm" aria-hidden="true"><use href="#i-chev-right"></use></svg>
    </a>`;
  };
  return `<section class="home-trade-wire">
    <header><h2>Trade wire</h2><a class="home-text-action" href="#/trade?receipts=1"><span>All receipts</span> <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></a></header>
    ${recent.length ? `<div class="home-trade-list">${recent.map(tradeRow).join("")}</div>` : `<div class="home-trade-empty"><strong>The wire is quiet.</strong><span>Completed Sleeper trades will land here after the next sync.</span></div>`}
  </section>`;
}

/* Sleeper supplies the current league fixtures before the first score sync.
   The weekly model uses these fixtures; GameDay owns
   the personal matchup view. */
async function loadWeekFixtures({ analysis, weekly, meSleeperId }) {
  if (!weekly?.week || !meSleeperId || analysis?.state !== "ready") return null;
  const week = currentMatchupWeek(weekly.week);
  /* The report owns the completed week on Tuesday; this surface owns the new
     week as soon as Sleeper advances it. */
  if (week !== Number(weekly.week)) return null;
  const leagueId = analysis.league?.sleeper_league_id;
  if (!leagueId) return null;
  const weekRows = (analysis.matchups || []).filter(row => Number(row.week) === week);
  // Fixtures feed the weekly outlook and playoff stakes, not a second scoreboard.

  let raw;
  try {
    const { sleeper } = await import("../sleeper.js");
    raw = await sleeper.matchups(leagueId, week);
  } catch (err) { console.warn("matchup preview unavailable", err); return null; }
  if (!Array.isArray(raw) || !raw.length) return null;

  const teamFor = rosterId => analysis.teams.find(team => String(team.roster_id) === String(rosterId));
  const projectionOf = uid => {
    const row = (weekly.teams || []).find(team => String(team.sleeper_user_id) === String(uid));
    return Number.isFinite(Number(row?.projection)) ? Number(row.projection) : null;
  };
  const syncedScoreOf = uid => {
    const row = weekRows.find(item => String(item.user1) === String(uid) || String(item.user2) === String(uid));
    if (!row) return null;
    const value = String(row.user1) === String(uid) ? row.score1 : row.score2;
    return Number.isFinite(Number(value)) ? Number(value) : null;
  };
  const actualOf = uid => {
    const synced = syncedScoreOf(uid);
    if (synced != null) return synced;
    const row = (weekly.teams || []).find(team => String(team.sleeper_user_id) === String(uid));
    return Number.isFinite(Number(row?.actual)) ? Number(row.actual) : null;
  };
  const side = row => {
    const team = teamFor(row.roster_id);
    if (!team) return null;
    const weeklyTeam = (weekly.teams || []).find(item => String(item.sleeper_user_id) === String(team.sleeper_user_id));
    return {
      sleeper_user_id: team.sleeper_user_id,
      name: team.team_name || team.ownerName || "Unnamed",
      ownerName: team.ownerName || "",
      identity: team.identity || null,
      projection: projectionOf(team.sleeper_user_id),
      actual: actualOf(team.sleeper_user_id),
      played: Number(weeklyTeam?.played) || 0,
      remaining: Number(weeklyTeam?.remaining) || 0,
      complete: Boolean(weeklyTeam?.complete),
    };
  };

  /* Sleeper returns one row per ROSTER; a fixture is the two rows sharing a
     matchup_id. Grouping once keeps league fixtures consistent for the slate and weekly model. */
  const fixtures = [];
  const byMatchup = new Map();
  for (const row of raw) {
    if (row?.matchup_id == null) continue;            // bye / unmatched
    const key = String(row.matchup_id);
    if (!byMatchup.has(key)) byMatchup.set(key, []);
    byMatchup.get(key).push(row);
  }
  for (const [, pair] of byMatchup) {
    if (pair.length !== 2) continue;
    const a = side(pair[0]), b = side(pair[1]);
    if (a && b) fixtures.push({ a, b });
  }
  if (!fixtures.length) return null;

  return { fixtures };
}

export async function render(view) {
  leave();
  const mine = ++generation;
  if (!configured) { view.innerHTML = setupNotice(); return; }
  const today = new Date().toISOString().slice(0, 10);
  /* These reads do not depend on the core dashboard rows. Starting them now
     removes an entire network waterfall from Home without changing its data. */
  const injuryPromise = loadNflInjuries().catch(()=>null);
  const manualPromise = loadBroadcastItems();
  const overridesPromise = loadBroadcastOverrides();
  const lorePromise = loadLore();
  const pickemPromise = loadPickemBoard().catch(error => {
    console.warn("pick'em card unavailable", error);
    return { available: false };
  });
  let bootstrap, settings;
  try { [bootstrap, settings] = await Promise.all([loadHomeBootstrap(today), loadSettings()]); }
  catch (error) { view.innerHTML = errorBox(error); return; }
  const events = { data: bootstrap.events || [] }, announcements = { data: bootstrap.announcements || [] };
  const announcementId=new URLSearchParams(location.hash.split('?')[1]||'').get('announcement');
  if(announcementId){
    const article=visible('announcements',announcements.data).find(a=>String(a.id)===announcementId);
    view.innerHTML=`<header class="page-head"><div><h1>League news</h1></div><a class="linkbtn" href="#/home">Home →</a></header>${article?`<article class="home-announcement-story" data-route-focus tabindex="-1"><time>${esc(fmtShort(article.created_at))}</time><h2>${esc(article.title)}</h2><p>${esc(article.content)}</p></article>`:'<p role="status">This announcement is no longer available.</p>'}`;
    return;
  }
  const polls = { data: bootstrap.polls || [] }, leagues = { data: bootstrap.leagues || [] };
  const dues = { data: bootstrap.dues || [] }, standings = { data: bootstrap.standings || [] };
  const memberRows = bootstrap.members || [];
  const golfRow = (bootstrap.golf || [])[0] || null;
  const me = currentMember();
  const myMember = me ? memberRows.find((m) => String(m.id) === String(me.id)) : null;

  const [golfDay, manual, overrides] = await Promise.all([
    golfRow ? loadGolfDay(golfRow.id) : null,
    manualPromise,
    overridesPromise,
  ]);
  const homeData = {
    events: events.data || [], announcements: announcements.data || [],
    polls: polls.data || [], leagues: leagues.data || [], members: memberRows,
    dues: dues.data || [], standings: standings.data || [], golfRow,
  };
  const fallbackDeck = editorialStage(
    broadcastContext({ home: homeData, golfDay, member: me }),
    { custom: manual, off: broadcastOff(), overrides },
  );


  /*
    THE ORDER IS THE EDIT.

    The selected Studio Daily leads with the broadcast, then a tabbed weekly
    desk with matchup, compact playoff race and next move. League holds rankings. Active trade coverage sits above the masthead; highlights and weekly decisions follow.
    This reading order stays fixed for the visit. League news follows.
    The compact injury preview follows Around the league.
    Archive stories come after current information, then the Wall closes.
    Draft, League Feed and the Wall still load as the reader approaches them.
    The Wall closes the newspaper; a compact identity and update footer follows.

    UPCOMING AND OPEN POLLS ARE GONE FROM THE MARKUP. They were rendered
    here and then hidden with a positional `display:none` in
    splash-loading.css - the data was still fetched, the DOM still built,
    and the admin "Add" buttons still wired, all to be painted over. The
    snapshot already carries both facts, and
    Calendar and Polls each have their own add control, so deleting the
    sections loses nothing and takes the CSS hack with it.
  */
  view.innerHTML = `<div id="home-wrap" data-home-layout="wire" data-home-edition="sports-desk" data-home-studio>
    <div class="home-alert-slot" data-home-alert-slot></div>
    ${homeNewspaperMasthead({ founded: LEAGUE_FOUNDED,seasonYear:leagues.data?.[0]?.season })}
    <div data-home-playoff-lead hidden></div>
    <div data-home-gameday-slot data-home-personal-part="matchup"></div>
    <section class="home-broadcast is-loading" data-content-state="loading" aria-busy="true" aria-label="League broadcast">
      <div class="home-broadcast-loading" role="status"><span></span><strong>Loading league broadcast</strong></div>
    </section>
    ${homeStudioTabs()}
    <section id="home-studio-panel-week" role="tabpanel" aria-labelledby="home-studio-tab-week" data-home-studio-panel="week">
    <div class="home-frontpage">
    <div class="home-personal-desk">
    <div data-home-focus-slot data-home-personal-part="decisions">${homeWeeklyFocus(null,null,{loading:true})}</div>
    <div data-home-playoff-slot hidden></div>
    </div>
    </div>
    </section>
    <section id="home-studio-panel-league" role="tabpanel" aria-labelledby="home-studio-tab-league" data-home-studio-panel="league" hidden>
    <div data-home-rankings-slot data-content-state="loading" aria-busy="true">${powerRankingsLoading()}</div>
    </section>
    <div data-home-rhythm-flow>
    <div data-home-highlights-slot data-home-rhythm-part="highlights"></div>
    <section class="home-week-desk" data-home-rhythm-part="week" aria-label="Your week">
    <div data-home-week-flow>
    ${homeWeekPlan(`<div data-home-report-slot data-content-state="loading" aria-busy="true">${homeWeeklyDigest(null,null,null,[],{loading:true})}</div>`)}
    <div data-home-recap-slot data-home-week-part="recap" hidden></div>
    </div>
    <div data-home-pickem-slot></div>
    ${homeLeagueTools()}
    </section>
    </div>
    ${homeSectionLinks()}
    <section class="home-league-desk" aria-label="Around the league">
    ${announcements.data?.[0] ? `<section class="home-weekly-clubhouse card"><div><small>LEAGUE NEWS</small><h2>${esc(announcements.data[0].title)}</h2><p>${esc(String(announcements.data[0].body || announcements.data[0].content || "Catch the latest league news.").slice(0,160))}</p></div><button type="button" class="linkbtn home-text-action" data-open-home-news><span>Read league news</span><svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></button></section>` : ""}
    ${disclosure("home-league","More from the league","News, trades and league updates",`
    ${snapshot({ leagues: leagues.data || [], members: memberRows, myMember, standings: standings.data || [], dues: dues.data || [], polls: polls.data || [] })}
    <div data-home-trade-slot data-content-state="loading" aria-busy="true">${homeTradeWire(null)}</div>
    <div data-draft-slot></div>
    <div data-home-feed-slot data-content-state="loading" aria-busy="true" class="home-deferred-slot">${homeLeagueFeed(announcements.data || [], null)}</div>`)}
    </section>
    ${homeInjuryPanelMarkup()}
    <div data-home-lore-slot>${homeLeagueFile()}</div>
    <section class="home-banter" aria-label="League banter"><div data-wall-slot data-content-state="loading" aria-busy="true" class="home-deferred-slot"><div class="home-wall-loading" role="status" aria-label="Loading league wall"><span class="sr-only">Loading league wall.</span><div aria-hidden="true">${loadingRows(2)}</div></div></div></section>
    ${identity(leagues.data || [], memberRows, settings.get(KEY_LOGO))}
    <p class="dfl-alive" data-alive>${presenceHtml(presenceNow())}</p>
    <p class="version-line">DFL HQ v${esc(APP_VERSION)} · <button class="linkbtn" id="check-update">Check for updates</button>${isInstalled() ? "" : ` · <button class="linkbtn" id="install-app">Install app</button>`}</p>
  </div>`;
  placeBreakingTradeCoverage();
  const studio=mountHomeStudio(view,{memberId:me?.id});deferredStops.push(studio.stop);

  /* Projection data is intentionally second paint. One shared request feeds
     both the cold open and Power Pulse, so making Home livelier does not make
     it fetch the entire Sleeper model twice. */
  let startAnalysis,analysisStarted=false;
  const analysisPromise = new Promise(resolve=>{startAnalysis=()=>{
    if(analysisStarted||mine!==generation||!view.isConnected)return;
    analysisStarted=true;resolve(import("../team-analyzer-data.js").then(({loadAnalyzerData})=>loadAnalyzerData()));
  }});
  for(const selector of ['.home-week-desk','[data-home-rankings-slot]'])deferredStops.push(whenNear(view.querySelector(selector),startAnalysis,'0px'));
  const analysisTimer=setTimeout(startAnalysis,8000);deferredStops.push(()=>clearTimeout(analysisTimer));
  const tradeAlertsPromise = loadTradeAlerts({ limit: 12 }).catch(err => {
    console.warn("trade wire unavailable", err);
    return [];
  });
  const weeklyPromise = analysisPromise.then(async analysis => {
    if (analysis?.state !== "ready") return null;
    const { loadTrendingPlayers, loadWeeklyProjections, loadWeeklyStats } = await import("../sleeper.js");
    const state = await loadLeagueState();
    const season = Number(state?.season) || analysis.projectionSeason;
    const week = Number(state?.currentWeek) || 0;
    if(!state?.seasonContext?.competitionActive||Number(state.season)!==Number(analysis.projectionSeason))return null;
    const [projections, actual, trending] = await Promise.all([
      loadWeeklyProjections(season, week), loadWeeklyStats(season, week), loadTrendingPlayers(),
    ]);
    const built = buildClubhouseWeekly({
      analysis, rows: projections?.data || [], actualRows: actual?.data || [], season, week,stale:!!projections?.stale,
      fetchedAt: Math.max(projections?.fetchedAt || 0, actual?.fetchedAt || 0),
    });
    return built ? { ...built, trending } : null;
  }).catch(err => { console.warn("clubhouse weekly projections unavailable", err); return null; });
  const aftermathWeeklyPromise = analysisPromise.then(async analysis => {
    if (analysis?.state !== "ready") return null;
    const state = await loadLeagueState(),season=Number(state?.season)||analysis.projectionSeason,week=Number(state?.completedWeek)||0;
    if (!week) return null;
    const data=await loadClubhouseWeek(season,week);if(!data.completed)return null;
    const [raw,players]=await Promise.all([loadWeeklyRosters(data.leagueId,week),import("../sleeper.js").then(mod=>mod.loadPlayers())]);
    const owners=new Map(data.games.flatMap(g=>[[String(g.roster1),g.user1],[String(g.roster2),g.user2]]));
    return {season,week,teams:raw.filter(row=>owners.has(String(row.roster_id))).map(row=>{
      const uid=owners.get(String(row.roster_id)),member=memberRows.find(m=>String(m.sleeper_user_id)===String(uid)),starters=new Set((row.starters||[]).map(String));
      const performance=([id,points])=>({name:players[id]?.n||`Player ${id}`,points:Number(points),owner:member?.team_name||member?.display_name||"Team",position:players[id]?.p,nflTeam:players[id]?.t});
      const scores=Object.entries(row.players_points||{}).filter(([,points])=>points!=null&&Number.isFinite(Number(points)));
      return {sleeper_user_id:uid,team_name:member?.team_name||member?.display_name,actual:Number(row.points),complete:row.points!=null&&Number.isFinite(Number(row.points))&&!!row.players_points,starterScores:scores.filter(([id])=>starters.has(id)).map(performance),benchScores:scores.filter(([id])=>!starters.has(id)).map(performance)};
    })};
  }).catch(err => { console.warn("Completed week report unavailable", err); return null; });
  let seasonContext=null,homeEdition = {}, refreshEdition = null, homeCompletedReport = null, homeHighlightReel = null;
  const rhythm=mountHomeRhythm(view.querySelector("#home-wrap"));
  const momentEdition=createHomeMomentEdition({scope:String(leagues.data?.[0]?.sleeper_league_id||"dfl"),visitKey:view.dataset.routeVisitId?`${view.dataset.routeVisitId}:${myMember?.id||'league'}`:null});
  const weekFlow=mountHomeWeekFlow(view.querySelector(".home-week-desk"));
  deferredStops.push(()=>{rhythm.stop();weekFlow.stop()});
  const updateWeekFlow=()=>{
    const slot=view.querySelector("[data-home-recap-slot]");
    const markup=homeWeekReceipt({model:homeEdition.model,report:homeCompletedReport});
    if(slot&&slot.innerHTML!==markup){updateStableContent(slot,()=>{slot.innerHTML=markup;slot.hidden=!markup});}
    const phase=rhythm.update(homeEdition);
    if(phase?.layoutAllowed)weekFlow.update(homeEdition,{phase});
  };
  homeHighlightReel=mountHomeHighlights(view.querySelector('[data-home-highlights-slot]'),{previewLayout:'feature',getContext:()=>({...homeEdition.model,playerDirectory:homeEdition.playerDirectory}),active:()=>mine===generation&&view.isConnected&&location.hash.startsWith('#/home'),getPlayers:()=>homeEdition.model?.games.flatMap(game=>game.sides.flatMap(side=>[...side.lineup,...side.bench]))||[]});deferredStops.push(homeHighlightReel.stop);
  deferredStops.push(mountHomeMatchupPreview(view.querySelector("[data-home-gameday-slot]"),{members:memberRows,member:myMember,standings:standings.data||[],weekly:weeklyPromise,onModel:edition=>{homeEdition=edition;seasonContext=edition.leagueState?.seasonContext||seasonContext;studio.update({...edition.model,seasonContext,week:Number(edition.leagueState?.season)===Number(edition.model?.season)?edition.leagueState.currentWeek:edition.model?.week});homeHighlightReel?.updatePlayers();updateWeekFlow();refreshEdition?.();requestAnimationFrame(()=>requestAnimationFrame(startAnalysis))},active:()=>mine===generation&&view.isConnected&&location.hash.startsWith("#/home")}));
  // Archive stories load independently of the live weekly model.
  lorePromise.then(got => {
    if (mine !== generation || !view.isConnected || got?.error) return;
    const slot = view.querySelector('[data-home-lore-slot]');
    if (slot) slot.innerHTML = homeLeagueFile({
      fact: factOfTheDay(got, new Date()),
      facts: funFacts(got),
      rivalry: homeRivalryStory({ lore: got, uid: myMember?.sleeper_user_id, members: memberRows }),
    });
  }).catch(error => console.warn('League archive unavailable', error));
  wirePageDisclosures(view);
  view.querySelector('[data-open-home-news]')?.addEventListener('click',()=>{const more=view.querySelector('[data-page-detail="home-league"]');more.open=true;const feed=view.querySelector('[data-home-feed-slot]');feed?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
  wireHomeNewspaperSections(view);
  wireInline(view.querySelector("#home-wrap"), () => render(view));
  pickemPromise.then(board => {
    if (mine !== generation || !view.isConnected) return;
    const slot = view.querySelector("[data-home-pickem-slot]");
    if (slot) replaceStableContent(slot,homePickemMarkup(board, esc));
  });

  /* Lower-page social and draft data no longer compete with the broadcast,
     rankings and weekly model. Each starts only as its slot approaches the
     viewport, and redraws only its own slot. */
  let wallRequest=0;
  const redrawWall = async (options={}) => {
    const request=++wallRequest;
    const slot = view.querySelector("[data-wall-slot]");
    if (!slot) return;
    try {
      const posts = await loadWall(3);
      if (mine !== generation || !slot.isConnected||request!==wallRequest) return false;
      updateStableContent(slot,()=>updateWall(slot,posts,{ compact: true,...options }));
      wireWall(slot, redrawWall);
      finishLoadingContent(slot);
      return true;
    } catch (err) {
      console.warn("wall unavailable", err);
      if (mine !== generation || !slot.isConnected) return;
      if(!slot.querySelector('.wall'))slot.innerHTML = "";
      finishLoadingContent(slot);
      return false;
    }
  };
  const wallSlot = view.querySelector("[data-wall-slot]");
  deferredStops.push(whenNear(wallSlot, async()=>{
    await redrawWall();
    if(mine===generation&&wallSlot?.isConnected)deferredStops.push(mountWallLive(wallSlot,redrawWall,{active:()=>mine===generation&&wallSlot.isConnected}));
  }));

  const feedSlot = view.querySelector("[data-home-feed-slot]");
  deferredStops.push(whenNear(feedSlot, async () => {
    let activity = null;
    try {
      const { data, error } = await db().rpc(ACTIVITY_RPC, { row_limit: 6 });
      if (error) throw error;
      activity = data || [];
    } catch (error) {
      if (!ACTIVITY_MISSING.test(error?.message || "")) console.warn("activity feed unavailable", error);
      activity = [];
    }
    if (mine !== generation || !feedSlot?.isConnected) return;
    replaceStableContent(feedSlot,homeLeagueFeed(announcements.data || [], activity));
    wireHomeLeagueFeed(feedSlot);
    finishLoadingContent(feedSlot);
  }));
  wireHomeLeagueFeed(feedSlot);

  const draftSlot = view.querySelector("[data-draft-slot]");
  deferredStops.push(whenNear(draftSlot, async () => {
    const draft = await loadDraftOrder();
    if (mine !== generation || !draftSlot?.isConnected) return;
    const panel = draftCard(draftView({
      draft: draft?.draft || null, slots: draft?.slots || [], picks: draft?.picks || [],
      members: memberRows, meSleeperId: myMember?.sleeper_user_id || null,
      leagueStatus: leagues.data?.[0]?.status || "",
    }));
    replaceStableContent(draftSlot,panel || "");
  }));

  const alive = view.querySelector("[data-alive]");
  if (alive) {
    dropPresence?.();
    dropPresence = onPresence((p) => { alive.innerHTML = presenceHtml(p); });
  }
  wireCrest(view);

  let lore = null;
  let custom = manual;
  /* Slides built from data that only arrives after the first paint - the
     trade alert and the auto-scout. Kept beside `custom` rather than mixed
     into it so a refresh() that reloads the commissioner's hand-written
     items cannot drop them. */
  let liveSlides = [];
  let injuryReport=null,injuryAnalysis=null;
  const injuryPanel=mountHomeInjuryPanel(view.querySelector('.home-injury-panel'),{getReport:()=>injuryReport});
  deferredStops.push(()=>injuryPanel.stop());
  const injuryUi=mountInjuryReport(view,{getReport:()=>injuryReport,onOpen:()=>stage?.suspend('injury-report',true),onClose:()=>stage?.suspend('injury-report',false),refresh:async()=>{const data=await loadNflInjuries({force:true});if(mine!==generation||!view.isConnected)return;injuryReport=buildInjuryReport(data.payload,{analysis:injuryAnalysis,now:data.checkedAt});injuryPanel.update();injuryUi.update()}});
  deferredStops.push(()=>injuryUi.stop());
  void injuryPromise.then(data=>{
    if(mine!==generation||!view.isConnected)return;
    if(data)injuryReport=buildInjuryReport(data.payload,{analysis:injuryAnalysis,now:data.checkedAt});
    injuryPanel.update();
  });
  let golfDayNow = golfDay;
  let homeBroadcastWeek = null,postseasonStory=null;
  const playoffLead=mountHomePlayoffPicture(view.querySelector('[data-home-playoff-lead]'),{league:leagues.data?.[0],members:memberRows,owner:myMember?.sleeper_user_id,active:()=>mine===generation&&view.isConnected,onChange:()=>refreshEdition?.()});deferredStops.push(()=>playoffLead.stop());
  const off = broadcastOff();
  const build = (day) => editorialStage(
    broadcastContext({ home: homeData, lore, golfDay: day, member: me }),
    { custom: [...custom, ...liveSlides].filter(Boolean), off, overrides },
  );
  const coveredTrade=()=>document.querySelector(".breaking-trade:not([hidden])")?.dataset.coveredTrade||"";
  const refresh = async () => {
    const [day, fresh] = await Promise.all([
      golfRow ? loadGolfDay(golfRow.id) : null,
      loadBroadcastItems(),
    ]);
    custom = fresh;
    golfDayNow = day;
    return curateEdition(build(day));
  };

  const updateInjuries=async()=>{
    if(document.visibilityState!=='visible'||mine!==generation)return;
    try{const data=await loadNflInjuries();if(mine!==generation||!view.isConnected)return;injuryReport=buildInjuryReport(data.payload,{analysis:injuryAnalysis,now:data.checkedAt});injuryPanel.update();injuryUi.update()}catch{/* Keep the last checked report and its timestamp. */}
  };
  const injuryTimer=setInterval(()=>void updateInjuries(),5*60*1000);
  document.addEventListener('visibilitychange',updateInjuries);
  deferredStops.push(()=>{clearInterval(injuryTimer);document.removeEventListener('visibilitychange',updateInjuries)});

  const curateEdition=deck=>{
    const moment=momentEdition.update({edition:homeEdition,report:homeCompletedReport,meSleeperId:myMember?.sleeper_user_id});
    const week=homeBroadcastWeek||homeEdition.leagueState?.currentWeek||homeEdition.model?.week,phase=fantasySeasonPhase(week);
    return homeBroadcastDeck([view.querySelector('#home-wrap')?.dataset.playoffLead==='ready'?null:postseasonStory,seasonContext&&!seasonContext.competitionActive?null:moment,...deck.filter(item=>item.generator!=="weeklyHeadline"&&item.generator!=="leagueMoment"&&(!seasonContext||seasonContext.competitionActive||!["nextMove","autoScout","playoffPicture"].includes(item.generator)&&item.kind!=="odds")&&(!phase.round||item.generator!=='playoffPicture'&&item.kind!=='odds'))].filter(Boolean),{week,seasonContext,edition:homeEdition,coveredTrade:coveredTrade()});
  };
  const startHomeStage = deck => {
    if (mine !== generation || !view.isConnected) return;
    const host = view.querySelector(".home-broadcast");
    if (!host) return;
    const ordered = curateEdition(deck);
    const chirp=view.querySelector("[data-gameday-chirp]");
    if(chirp)chirp.hidden=!!ordered[0]?.storyKey?.startsWith("rivalry:");
    if(stage&&host.querySelector('[data-bx-stage]')){stage.update(ordered);return;}
    try { stage?.stop(); } catch {}
    updateStableContent(host,()=>{host.classList.remove("is-loading");host.innerHTML=renderStage(ordered, { editorial: true,wide:true });});
    const root = host.querySelector("[data-bx-stage]");
    if (root) stage = startStage(root, ordered, { refresh });
    finishLoadingContent(host);
  };

  // The opener and league stories are usable before the full player model.
  // Enrich the existing controller once that model is ready; preserve pauses
  // and the currently open story instead of restarting the carousel.
  startHomeStage(fallbackDeck);
  refreshEdition=()=>{if(mine===generation&&view.isConnected)startHomeStage(build(golfDayNow))};
  void loadLeagueState().then(state=>{if(mine!==generation||!view.isConnected)return;homeBroadcastWeek=state.currentWeek;seasonContext=state.seasonContext;studio.update({week:state.currentWeek,seasonContext});refreshEdition?.()}).catch(()=>{});
  const seasonChanged=event=>{const state=event.detail;if(mine!==generation||!view.isConnected||!state?.seasonContext)return;seasonContext=state.seasonContext;homeBroadcastWeek=state.currentWeek;studio.update({week:state.currentWeek,seasonContext});refreshEdition?.()};
  window.addEventListener('dfl:season-changed',seasonChanged);deferredStops.push(()=>window.removeEventListener('dfl:season-changed',seasonChanged));
  const coverageChanged=()=>refreshEdition?.();
  window.addEventListener("dfl:home-coverage",coverageChanged);
  deferredStops.push(()=>{refreshEdition=null;window.removeEventListener("dfl:home-coverage",coverageChanged)});

  // League awards/history do not depend on player analysis or fixture reads.
  // Join the already-mounted stage as soon as that source is ready.
  void lorePromise.then(got=>{
    if(mine!==generation||!view.isConnected||got?.error)return;
    lore=got;startHomeStage(build(golfDayNow));
  }).catch(()=>{});

  Promise.all([analysisPromise, lorePromise, weeklyPromise, aftermathWeeklyPromise, tradeAlertsPromise, injuryPromise]).then(async ([analysis, got, weekly, aftermathWeekly, tradeAlerts, injuries]) => {
    if (mine !== generation) return;
    if (!view.isConnected) return;
    seasonContext=analysis?.seasonContext||seasonContext;homeBroadcastWeek=seasonContext?.currentWeek||analysis?.liveWeek||weekly?.week || null;
    injuryAnalysis=analysis;
    if(injuries)injuryReport=buildInjuryReport(injuries.payload,{analysis,now:injuries.checkedAt});
    injuryPanel.update();
    lore = got?.error ? null : got;
    const aheadData = await loadWeekFixtures({
      analysis, weekly, meSleeperId: myMember?.sleeper_user_id || null,
    }) || { fixtures: [] };
    const pulse = powerPulseView({
      analysis, meSleeperId: myMember?.sleeper_user_id || null,
      standings: analysis?.standings?.length ? analysis.standings : standings.data || [], currentWeek: weekly?.week || analysis?.liveWeek || null,
    });
    let playoffRace=null;
    if(!fantasySeasonPhase(homeBroadcastWeek).round&&seasonContext?.key!=='results')try{
      const [{loadPlayoffRace,playoffStakes},{homePlayoffCard}]=await Promise.all([import('../playoff-race-data.js'),import('../playoff-race-ui.js')]);
      if(seasonContext&&!seasonContext.competitionActive&&seasonContext.key!=='results')throw new Error('No active playoff race');
      playoffRace=await loadPlayoffRace(analysis,{weekly});
      if(mine!==generation||!view.isConnected)return;
      postseasonStory=postseasonBroadcast(playoffRace);refreshEdition?.();
      if(pulse&&!playoffRace.postseason){const next=playoffStakes(playoffRace,analysis,buildLeagueStakes,aheadData.fixtures);pulse.stakes=next.stakes;pulse.projections=next.projections;pulse.record=next.projections.get(String(pulse.focus.id))||null}
      const slot=view.querySelector('[data-home-playoff-slot]');if(slot)updateStableContent(slot,()=>{slot.innerHTML=homePlayoffCard(playoffRace,myMember?.sleeper_user_id);slot.hidden=!slot.innerHTML})
      let firstRaceWake=true;
      const raceRefresh=mountLiveScoreRefresh({active:()=>mine===generation&&view.isConnected,interval:seasonContext?.competitionActive?60000:300000,refresh:async()=>{
        if(firstRaceWake){firstRaceWake=false;return}
        const {loadAnalyzerData}=await import('../team-analyzer-data.js');
        const fresh=await loadAnalyzerData({liveRefresh:true});
        const {loadWeeklyProjections,loadWeeklyStats}=await import('../sleeper.js');
        const w=fresh.liveWeek||weekly?.week;
        const [projected,actual]=w?await Promise.all([loadWeeklyProjections(fresh.projectionSeason,w),loadWeeklyStats(fresh.projectionSeason,w)]):[null,null];
        const freshWeek=buildClubhouseWeekly({analysis:fresh,rows:projected?.data||[],actualRows:actual?.data||[],season:fresh.projectionSeason,week:w});
        const latest=await loadPlayoffRace(fresh,{weekly:freshWeek,force:true});if(mine!==generation||!view.isConnected)return;
        homeBroadcastWeek=latest.week;postseasonStory=postseasonBroadcast(latest);refreshEdition?.();
        if(slot)updateStableContent(slot,()=>{slot.innerHTML=homePlayoffCard(latest,myMember?.sleeper_user_id);slot.hidden=!slot.innerHTML});
      },onError:()=>{if(slot){const note=slot.querySelector('header>small');if(note)note.textContent='Refresh unavailable · last checked race'}}});raceRefresh.start();deferredStops.push(()=>raceRefresh.stop());
    }catch(error){const slot=view.querySelector('[data-home-playoff-slot]');if(slot&&(!seasonContext||seasonContext.competitionActive||seasonContext.key==='results')){slot.hidden=false;slot.innerHTML=`<a class="home-playoff-unavailable" href="#/stakes">${fantasySeasonPhase(homeBroadcastWeek).playoffs?'Playoffs · open the bracket':'Playoff race · check the latest path'}</a>`}}
    const outlook = seasonContext&&!seasonContext.competitionActive?null:buildHomeWeekOutlook({
      analysis, weekly, fixtures: aheadData.fixtures, stakes: pulse?.stakes,
      meSleeperId: myMember?.sleeper_user_id || null,
    });
    const move = buildNextMove({ analysis, weekly, trending: weekly?.trending, meSleeperId: myMember?.sleeper_user_id || null });
    const briefing = buildWeeklyBriefing({ outlook, stakes: pulse?.stakes, move,
      meSleeperId: myMember?.sleeper_user_id || null });
    const completedReport = buildAftermath({ lore: got?.error ? null : got, members: memberRows, weekly: aftermathWeekly });
    homeCompletedReport=completedReport;updateWeekFlow();
    const signalChanges = weeklySignalChanges(weekly);
    const tradeViews = tradeAlerts.map(tradeAlertViewModel).filter(Boolean);
    const seasonTradeViews = tradeViews.filter(alert => !analysis?.projectionSeason
      || Number(alert.season) === Number(analysis.projectionSeason));
    const tradeAlert = tradeViews.find(alert => alert.breakingActive
      && Date.parse(alert.occurredAt || "") >= Date.now() - 30 * 24 * 60 * 60 * 1000) || null;

    /* The two standing sections. POWER RANKINGS and WEEK AHEAD each own
       their own place on the page, which is exactly why the retired
       dashboard's "Power Ranks" and "Report" tabs were removed: they drew
       the same two views from the same two objects, one scroll apart. */
    const focusSlot=view.querySelector("[data-home-focus-slot]");
    if(focusSlot){updateStableContent(focusSlot,()=>{if(seasonContext&&!seasonContext.competitionActive)focusSlot.innerHTML=seasonFocusMarkup(seasonContext,{compact:true});else updateHomeDailyDesk(focusSlot,{outlook,briefing,edition:homeEdition})});const owner=focusSlot.closest('#home-wrap');syncHomePrimaryAction(owner,owner?.dataset.matchupPhase||'unknown');}
    const homeRankingsSlot = view.querySelector("[data-home-rankings-slot]");
    const homeReportSlot = view.querySelector("[data-home-report-slot]");
    const homeTradeSlot = view.querySelector("[data-home-trade-slot]");
    if (homeRankingsSlot) {
      replaceStableContent(homeRankingsSlot,homeRankingsCard(pulse, memberRows));
      deferredStops.push(wireHomeRankings(homeRankingsSlot,pulse,memberRows));
      finishLoadingContent(homeRankingsSlot);
    }
    if (homeReportSlot) {
      replaceStableContent(homeReportSlot,homeWeeklyDigest(outlook, briefing, null, signalChanges));
      wireHomeWeekHub(homeReportSlot);
      finishLoadingContent(homeReportSlot);
      const briefTeam=analysis?.teams?.find(team=>String(team.sleeper_user_id)===String(myMember?.sleeper_user_id));
      if(briefTeam&&outlook?.week){
        const adviceUnavailable=message=>{
          const next={actionKind:'refresh',action:'Refresh your roster advice',actionUrl:'#/analyzer?owner='+encodeURIComponent(myMember.sleeper_user_id),checkedStatus:message};
          applyWeeklyBriefing(homeReportSlot,next);if(focusSlot){updateHomeDailyDesk(focusSlot,{outlook,briefing:next,edition:homeEdition});const owner=focusSlot.closest('#home-wrap');syncHomePrimaryAction(owner,owner?.dataset.matchupPhase||'unknown')};
        };
        const briefRefresh=mountLiveScoreRefresh({active:()=>mine===generation&&view.isConnected,
          refresh:async()=>{
            const coach=await loadRosterCoach({data:analysis,team:briefTeam,season:analysis.projectionSeason,week:outlook.week});
            if(mine!==generation||!view.isConnected)return;
            const next=buildWeeklyBriefing({outlook,stakes:pulse?.stakes,move,coach,meSleeperId:myMember.sleeper_user_id});
            updateStableContent(homeReportSlot,()=>applyWeeklyBriefing(homeReportSlot,next));
            if(focusSlot)updateStableContent(focusSlot,()=>{updateHomeDailyDesk(focusSlot,{outlook,briefing:next,edition:homeEdition});const owner=focusSlot.closest('#home-wrap');syncHomePrimaryAction(owner,owner?.dataset.matchupPhase||'unknown')});
          },onError:()=>adviceUnavailable('Roster refresh unavailable'),
          onOffline:()=>adviceUnavailable('Offline · refresh before making a move'),
        });
        briefRefresh.start();deferredStops.push(()=>briefRefresh.stop());
      }
    }
    if (homeTradeSlot) { replaceStableContent(homeTradeSlot,homeTradeWire(seasonTradeViews)); finishLoadingContent(homeTradeSlot); }

    /* What the dashboard carried that nothing else does: the completed-trade
       verdict and the auto-scout. Both go to the stage as slides. */
    const extras = [tradeAlertSlide(tradeAlert), nextMoveSlide(move)].filter(Boolean);
    if (extras.length) {
      liveSlides = extras;
    }
    /* Enrich the same carousel after all weekly sources have contributed. */
    startHomeStage(build(golfDayNow));
  }).catch((err) => {
    console.warn("clubhouse unavailable", err);
    if (mine === generation && view.isConnected) {
      const focus = view.querySelector("[data-home-focus-slot]");
      const report = view.querySelector("[data-home-report-slot]");
      if (focus){replaceStableContent(focus,seasonContext&&!seasonContext.competitionActive?seasonFocusMarkup(seasonContext,{compact:true}):homeWeeklyFocus(null));const owner=focus.closest('#home-wrap');syncHomePrimaryAction(owner,owner?.dataset.matchupPhase||'unknown');}
      if (report) replaceStableContent(report,homeWeeklyDigest(null));
      const rankingSlot=view.querySelector('[data-home-rankings-slot]');
      if(rankingSlot?.querySelector('.power-edition-loading'))replaceStableContent(rankingSlot,homeRankingsCard(null));
      for (const selector of ['[data-home-report-slot]', '[data-home-rankings-slot]', '[data-home-trade-slot]']) finishLoadingContent(view.querySelector(selector));
    }
    startHomeStage(fallbackDeck);
  });
  view.querySelector("#install-app")?.addEventListener("click", async () => {
    const outcome = await promptInstall();
    if (outcome === "unavailable") toast(installHelp(), true);
  });
  view.querySelector("#check-update").addEventListener("click", async (e) => {
    const btn = e.target; btn.disabled = true; btn.textContent = "Checking…";
    try { const { stale, latest } = await checkForUpdate(true); if (!stale) toast(`Up to date (v${latest})`); }
    catch (err) { toast("Could not check for updates", true); console.warn(err); }
    btn.disabled = false; btn.textContent = "Check for updates";
  });
}

export function anniversary() {
  const number = new Date().getFullYear() - LEAGUE_FOUNDED + 1;
  if (number < 2 || number % 10 !== 0) return "";
  // Keep the approved ten-season artwork together, including its four-color
  // signature. Later milestones retain their accurate, generated heading.
  if (number === 10 && LEAGUE_FOUNDED === 2017) {
    return `<aside class="dfl-anniv dfl-anniv--editorial" role="note" data-assemble>
      <img class="dfl-anniv-art" src="assets/anniversary-ten.webp" width="2172" height="724" alt="10th anniversary season — ${LEAGUE_FOUNDED}–${new Date().getFullYear()}." decoding="async" fetchpriority="high">
    </aside>`;
  }
  return `<aside class="dfl-anniv" role="note" data-assemble>
    <span class="dfl-anniv-copy"><i class="dfl-anniv-branch is-left" aria-hidden="true"></i><span class="dfl-anniv-words"><strong>${esc(ordinal(number))} Anniversary<br>Season</strong><small>${LEAGUE_FOUNDED} — ${new Date().getFullYear()}</small></span><i class="dfl-anniv-branch is-right" aria-hidden="true"></i></span>
    <span class="dfl-anniv-tag">Same guys. Higher stakes. Bigger bragging rights.</span>
  </aside>`;
}

function form(row) {
  const games = (row.wins || 0) + (row.losses || 0) + (row.ties || 0);
  if (!games) return "Your record";
  const pct = ((row.wins || 0) + (row.ties || 0) / 2) / games;
  if (pct >= 0.7) return "Rolling";
  if (pct >= 0.55) return "Playoff bound";
  if (pct >= 0.45) return "On the bubble";
  return "Your record";
}

function snapshot({ leagues, members, myMember, standings, dues, polls }) {
  const season = standings.reduce((a, r) => Math.max(a, Number(r.season) || 0), 0);
  const rows = standings.filter((r) => Number(r.season) === season);
  const nameOf = (uid) => {
    const m = members.find((x) => String(x.sleeper_user_id) === String(uid));
    return m?.team_name || m?.display_name || "—";
  };
  const ranked = [...rows].filter((r) => r.rank != null).sort((a, b) => a.rank - b.rank);
  const leader = ranked[0];
  const meRow = myMember ? rows.find((r) => String(r.sleeper_user_id) === String(myMember.sleeper_user_id)) : null;

  const dueSeason = dues.reduce((a, r) => Math.max(a, Number(r.season) || 0), 0);
  const owed = dues.filter((r) => Number(r.season) === dueSeason)
    .reduce((t, r) => t + Math.max(0, (Number(r.amount_due) || 0) - (Number(r.amount_paid) || 0)), 0);

  const cells = [
    meRow ? { label: form(meRow), value: `${meRow.wins}-${meRow.losses}${meRow.ties ? `-${meRow.ties}` : ""}`, href: "#/profile" }
          : { label: "Owners", value: String(members.length), href: "#/profile" },
    leader ? { label: `${season} leader`, value: nameOf(leader.sleeper_user_id), href: "#/history" }
           : { label: "Titles on record", value: String(leagues.filter((l) => l.champion_user_id).length), href: "#/history" },
    { label: "Owed", value: owed ? money(owed) : "Settled", href: "#/finances" },
    { label: "Polls open", value: String((polls || []).length), href: "#/polls" },
  ];
  return `<section class="home-league-snapshot" aria-labelledby="home-snapshot-title"><h2 id="home-snapshot-title">League at a glance</h2><div class="fp-snap">${cells.map((c) =>
    `<a href="${c.href}"><b>${esc(c.value)}</b><small>${esc(c.label)}</small></a>`).join("")}</div></section>`;
}

function newsList(allRows) {
  const rows = visible("announcements", allRows);
  if (!rows.length) return `<div class="state"><span class="state-title">Nothing yet</span><span>The commissioner has been quiet.</span></div>`;
  return `<div class="fp-news">${rows.map((a) => `<article class="${hiddenClass("announcements", a)}">
    <time>${esc(fmtShort(a.created_at))}</time>
    <h4>${esc(a.title)}</h4>
    <p>${esc(a.content)}</p>
    ${editControls("announcements", a)}</article>`).join("")}</div>`;
}

function homeLeagueFeed(announcements = [], activity = null) {
  const lines = (activity || []).filter(row => row.as_commissioner !== true).map(row => activityLine(row));
  const activityMarkup = activity == null
    ? `<p class="home-feed-state" role="status">Loading activity…</p>`
    : lines.length
      ? `<ul class="act-list">${lines.map(line => `<li class="act-row"><span class="act-who">${line.memberId ? `<a class="plainlink" href="#/profile?id=${esc(line.memberId)}">${esc(line.who)}</a>` : esc(line.who)}</span><span class="act-what">${esc(line.text)}</span><span class="act-when">${esc(line.when)}</span></li>`).join("")}</ul>`
      : `<p class="home-feed-state">No recent member activity.</p>`;
  return `<section class="block home-league-feed">
    <h2 class="section-title">League feed<a class="section-link home-text-action" href="#/calendar"><span>Calendar</span><svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></a></h2>
    <nav class="home-feed-tabs" role="tablist" aria-label="League feed views">
      <button id="home-feed-tab-news" type="button" role="tab" aria-controls="home-feed-panel-news" aria-selected="true" data-feed-tab="news">Commissioner</button>
      <button id="home-feed-tab-activity" type="button" role="tab" aria-controls="home-feed-panel-activity" aria-selected="false" data-feed-tab="activity">Activity</button>
    </nav>
    <div id="home-feed-panel-news" class="home-feed-panel" role="tabpanel" aria-labelledby="home-feed-tab-news" data-feed-panel="news">${newsList(announcements)}${adminRow(addControl("announcements", "Add announcement"))}</div>
    <div id="home-feed-panel-activity" class="home-feed-panel" role="tabpanel" aria-labelledby="home-feed-tab-activity" data-feed-panel="activity" hidden>${activityMarkup}</div>
  </section>`;
}

function wireHomeLeagueFeed(root) {
  root?.querySelectorAll?.("[data-feed-tab]").forEach(button => button.addEventListener("click", () => {
    const name = button.dataset.feedTab;
    root.querySelectorAll("[data-feed-tab]").forEach(item => item.setAttribute("aria-selected", String(item === button)));
    root.querySelectorAll("[data-feed-panel]").forEach(panel => { panel.hidden = panel.dataset.feedPanel !== name; });
  }));
}

function identity(leagues, members, logo) {
  const number = new Date().getFullYear() - LEAGUE_FOUNDED + 1;
  return `<section class="hero">
    <img class="hero-crest ${logo ? "" : "is-crest"}" src="${esc(logo || "icons/dfl-logo-512.webp")}" alt="DFL league crest" ${logo ? "" : `width="512" height="512"`}>
    ${canEdit() ? `<div class="crest-tools"><input type="file" id="logo-file" accept="image/*" class="hidden"><button class="btn ghost small" id="logo-pick">Change crest</button>${logo ? `<button class="btn ghost small" id="logo-reset">Use default</button>` : ""}</div>` : ""}
    <p class="hero-creed">Forged by sinners.<br>Fueled by rivalries.<br>Defined by champions.</p>
    <p class="hero-line">${esc(ordinal(number))} season${members.length ? ` · ${members.length} owners` : ""}</p>
  </section>`;
}

const CREST_SIZE=256,MAX_UPLOAD=12*1024*1024;function wireCrest(view){const pick=view.querySelector("#logo-pick"),file=view.querySelector("#logo-file"),reset=view.querySelector("#logo-reset");if(!pick||!file)return;pick.addEventListener("click",()=>file.click());reset?.addEventListener("click",async()=>{if(!confirm("Go back to the built-in crest?"))return;try{await saveSetting(KEY_LOGO,"");toast("Crest reset");render(view)}catch(err){toast(err.message||"Could not reset the crest",true)}});file.addEventListener("change",async()=>{const chosen=file.files?.[0];if(!chosen)return;if(!chosen.type.startsWith("image/")){toast("That is not an image",true);return}if(chosen.size>MAX_UPLOAD){toast("That image is too large",true);return}pick.disabled=true;pick.textContent="Working…";try{await saveSetting(KEY_LOGO,await toSquarePng(chosen,CREST_SIZE));toast("Crest updated");render(view)}catch(err){toast(err.message||"Could not read that image",true);pick.disabled=false;pick.textContent="Change crest"}})}
async function toSquarePng(fileObj,size){const bitmap=await createImageBitmap(fileObj);try{const side=Math.min(bitmap.width,bitmap.height),canvas=document.createElement("canvas");canvas.width=canvas.height=size;canvas.getContext("2d").drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,size,size);return canvas.toDataURL("image/png")}finally{bitmap.close?.()}}
function ordinal(n){const r=n%100;if(r>=11&&r<=13)return `${n}th`;return n+(["th","st","nd","rd"][n%10]||"th")}

function adminRow(control){return control?`<div class="row-end">${control}</div>`:""}
function setupNotice(){return `<header class="page-head"><h1>Almost there</h1></header><div class="card note"><h3 class="card-heading">Connect Supabase</h3><div class="card-body">Open <strong>js/config.js</strong> and paste in your Supabase project URL and anon key, then run <strong>schema.sql</strong> in the Supabase SQL editor.\n\nThe README walks through both steps.</div></div>`}
