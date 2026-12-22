import {mountProfileRouteMotion,renderWithProfileMotion} from './profile-route-motion.js';
import {clearCabinetFeedback} from './cabinet-feedback.js';
import {mountMatchupRouteMotion,renderWithMatchupMotion} from './matchup-route-motion.js';
import {mountArchiveRouteMotion,renderWithArchiveMotion} from './archive-route-motion.js';
import {mountTradeReceiptMotion,renderWithTradeReceiptMotion} from './trade-receipt-motion.js';
// =====================================================================
// router.js - hash based routing (#/home, #/rules, ...)
// Hash routing is used because GitHub Pages cannot rewrite URLs.
// =====================================================================

import { loading } from "./ui.js";
import { mountConnectionRecovery } from "./connection-recovery.js";
import { ensureSportsbookNav } from "./sportsbook-nav.js";
import { startMemberLock } from "./member-lock.js";
import { dflSeasonCount, loadGolfFeatures } from "./config.js";
import { canEdit } from "./inline.js";
import { db } from "./supabase.js";
import { ensureStylesheet } from "./lazy-css.js";
import { captureView, restoreView, readViewMemory, writeViewMemory } from './view-memory.js';
import { getMemberId } from './members.js';
import { mountRouteWarmup } from './performance-policy.js';
import { mountPageMotion } from './ui-motion.js';
import {mountCabinetPage} from './cabinet-page.js';
import { syncTabIndicator, mountNavHighlight } from './nav-highlight.js';
import { routePlaceholder } from './route-placeholder.js';
import { beginRouteGlide } from './route-motion.js';
import {createRouteHistory} from './route-history.js';
let routeHistory,mountedVisit;

const importFailures = new Map();
async function importPage(name, first) {
  const attempt=importFailures.get(name)||0;
  try {
    // Browsers retain failed module fetches. A fresh entry URL lets Retry
    // recover an interrupted page download without restarting the document.
    const page=attempt?await import(/* @vite-ignore */ `./pages/${name}.js?recovery=${attempt}`):await first();
    importFailures.delete(name);return page;
  } catch(error) { importFailures.set(name,attempt+1);throw error; }
}
// Pages are loaded on demand, so the first paint stays fast.
const routes = {
  home:     () => importPage("home", () => import("./pages/home.js")),
  rules:    () => importPage("rules", () => import("./pages/rules.js")),
  keepers:  () => importPage("keepers", () => import("./pages/keepers.js")),
  analyzer: async () => {
    const [page, outlook] = await Promise.all([importPage("analyzer", () => import("./pages/analyzer.js")), import("./weekly-outlook-panel.js")]);
    outlook.mountWeeklyOutlook();
    return page;
  },
  polls:    () => importPage("polls", () => import("./pages/polls.js")),
  proposals:() => importPage("proposals", () => import("./pages/proposals.js")),
  arena:    () => importPage("arena", () => import("./pages/arena-stadium.js")),
  "arena-beta":() => importPage("arena-beta", () => import("./pages/arena-beta.js")),
  "arena-results":() => importPage("arena-results", () => import("./pages/arena-viewer.js")),
  golf:     async () => {
    const [page] = await Promise.all([importPage("golf", () => import("./pages/golf.js")), loadGolfFeatures()]);
    return page;
  },
  sportsbook:() => importPage("sportsbook", () => import("./pages/sportsbook.js")),
  /* The Safari scenery helper installs global resize/hash listeners. Only a
     Broadcast viewer needs it, so keep it out of every ordinary launch. */
  broadcast:() => importPage("broadcast", () => import("./pages/arena-viewer.js")),
  calendar: () => importPage("calendar", () => import("./pages/calendar.js")),
  history:  () => importPage("history", () => import("./pages/history.js")),
  facts:    () => importPage("facts", () => import("./pages/facts.js")),
  trade:    () => importPage("trade", () => import("./pages/trade.js")),
  finances: () => importPage("finances", () => import("./pages/finances.js")),
  profile:  () => importPage("profile-locked", () => import("./pages/profile-locked.js")),
  notifications: () => importPage("notifications", () => import("./pages/notifications.js")),
  wall:     () => importPage("wall", () => import("./pages/wall.js")),
  clubhouse:() => importPage("clubhouse", () => import("./pages/clubhouse.js")),
  stakes:   () => importPage("stakes", () => import("./pages/stakes.js")),
  admin:    () => importPage("admin", () => import("./pages/admin.js")),
};

/* Large, page-specific styles used to block every first paint. Load them with
   the route that owns them instead; the shared shell and Home remain in the
   document so the default screen still paints without a style flash. */
const routeStyles = {
  home: [{href:"css/home-studio.css",anchor:'link[rel="stylesheet"][href*="css/update-gate.css"]'},{href:"css/playoff-race.css",anchor:'link[rel="stylesheet"][href*="css/update-gate.css"]'}],
  rules: [{ href: "css/rulebook.css", anchor: 'link[rel="stylesheet"][href*="css/update-gate.css"]' }],
  golf: [{ href: "css/golf.css", anchor: 'link[rel="stylesheet"][href*="css/ui.css"]' }],
  sportsbook: [{ href: "css/sportsbook.css", anchor: 'link[rel="stylesheet"][href*="css/marquee.css"]' }],
  analyzer: [{ href: "css/team-analyzer.css", anchor: 'link[rel="stylesheet"][href*="css/update-gate.css"]' }],
  trade: [{ href: "css/team-analyzer.css", anchor: 'link[rel="stylesheet"][href*="css/update-gate.css"]' }],
  stakes: [{ href: "css/stakes.css", anchor: 'link[rel="stylesheet"][href*="css/update-gate.css"]' }],
  admin: [{ href: "css/admin.css", anchor: 'link[rel="stylesheet"][href*="css/ui.css"]' }],
};
const routeModules = new Map();
function loadRouteStyles(name) {
  return Promise.all((routeStyles[name] || []).map(({ href, anchor }) => ensureStylesheet(href, { anchor })));
}
function loadRoute(name) {
  if (!routeModules.has(name)) {
    const request = Promise.all([routes[name](), loadRouteStyles(name)])
      .then(([module]) => module)
      .catch(error => { routeModules.delete(name); throw error; });
    routeModules.set(name, request);
  }
  return routeModules.get(name);
}
export function prefetchRoute(name) {
  if (!routes[name] || name === "golf" || name === "broadcast" || name.startsWith("arena")) return;
  void loadRoute(name).catch(() => {});
}

/** Every page module name. Used by the updater to refresh unvisited pages. */
export function routeNames() { return Object.keys(routes); }
export function currentRoute() {
  const name = (location.hash || "#/home").replace("#/", "").split("?")[0];
  return routes[name] ? name : "home";
}
export function go(name) { const hash='#/'+name;if(location.hash===hash)void renderRoute({fresh:true});else location.hash=hash; }

let leaving = null;
const listeners = new Set();
export function onRoute(fn) { listeners.add(fn); return () => listeners.delete(fn); }


/*
  THE TAB BAR MUST NAVIGATE BEFORE IT ANIMATES.

  The old pointerdown listener moved the indicator before the browser had
  committed the anchor navigation. On touch screens a cancelled click could
  therefore leave the green rail on Home while the previous page stayed
  mounted. Own the click here instead. A same-hash tap also repairs the rare
  case where the URL says Home but an interrupted render left another route in
  #view; normal taps on the already-open page return to the top.
*/
function handleTabNavigation(event, bar) {
  const target = event.target?.closest?.("a[data-route]");
  if (!target || !bar.contains(target)) return;
  const name = target.dataset.route;
  if (!routes[name]) return;
  const href = target.getAttribute("href") || `#/${name}`;
  const nextHash = href.startsWith("#/") ? href : `#/${name}`;
  event.preventDefault();
  if (location.hash !== nextHash) {
    location.hash = nextHash;
    return;
  }
  const view = document.getElementById("view");
  if (view?.dataset.route !== name && !view?.classList.contains("is-route-loading")) {
    void renderRoute({fresh:true});
    return;
  }
  void renderRoute({fresh:true});
}

/*
  DFL predates the Sleeper archive by two seasons. The synced rows remain the
  authority for records, points, averages and standings; only labels that mean
  "how many DFL seasons" get the legacy tenure added. Keeping this at the
  presentation boundary means a Sleeper sync can never erase those two years.
*/
function decorateDflSeasonCounts(view, route) {
  const apply = () => {
    if (route === "profile") {
      for (const stat of view.querySelectorAll(".statgrid .stat")) {
        const label = stat.querySelector(".stat-l");
        const value = stat.querySelector(".stat-v");
        if (!label || !value || label.textContent.trim().toLowerCase() !== "seasons") continue;
        if (value.dataset.dflTenure === "1") continue;
        const synced = Number(value.textContent.replace(/[^0-9.-]/g, ""));
        if (!Number.isFinite(synced)) continue;
        value.textContent = String(dflSeasonCount(synced));
        value.dataset.dflTenure = "1";
      }
    }
    if (route === "history") {
      for (const meta of view.querySelectorAll(".card-meta")) {
        if (meta.dataset.dflTenure === "1") continue;
        const m = /^\s*(\d+)\s+seasons?\s+of\s+history\b/i.exec(meta.textContent || "");
        if (!m) continue;
        meta.textContent = meta.textContent.replace(m[1], String(dflSeasonCount(Number(m[1]))));
        meta.dataset.dflTenure = "1";
      }
    }
  };
  apply();
  if (route === "history" && !view._dflSeasonObserver) {
    const observer = new MutationObserver(apply);
    observer.observe(view, { childList: true, subtree: true });
    view._dflSeasonObserver = observer;
  }
}

/*
  SPECTATORS NEED A WAY OUT OF A FINISHED RACE.

  arena.js auto-enters Broadcast for live events. Older code also treated
  `finished` as live, which meant a regular member could press Exit, land on
  #/arena?id=..., and get thrown straight back into Broadcast before the saved
  result ever became readable. Do the finished-state decision here, before the
  Arena event page gets a chance to redirect. Commissioners still use the full
  event/control page; regular members get the read-only result.
*/
async function redirectFinishedArenaSpectator(name, expectedHash) {
  if (name !== "arena" || canEdit()) return false;
  const id = new URLSearchParams((location.hash.split("?")[1] || "")).get("id");
  if (!id) return false;
  try {
    const { data, error } = await db().from("arena_events")
      .select("status,bc_state,race_engine").eq("id", id).maybeSingle();
    if (error || !data || data.race_engine === "stadium-v1") return false;
    if (data.status !== "complete" && data.bc_state !== "finished") return false;
    if (location.hash !== expectedHash) return false;
    location.hash = `#/arena-results?id=${id}`;
    return true;
  } catch {
    return false;
  }
}

function spectatorArenaLinks(view, name) {
  if (canEdit()) return;

  /* Finished cards go to the readable result instead of the auto-entering
     event controller. Live/open cards keep their existing behaviour. */
  if (name === "arena" && !new URLSearchParams((location.hash.split("?")[1] || "")).get("id")) {
    view.querySelectorAll(".arena-card .arena-link").forEach((link) => {
      if (!link.querySelector(".pill.grey")) return;
      const id = new URLSearchParams((link.getAttribute("href") || "").split("?")[1] || "").get("id");
      if (id) link.setAttribute("href", `#/arena-results?id=${id}`);
    });
  }

  /* Broadcast hides the normal app navigation. For spectators its Exit must
     land somewhere that cannot bounce them straight back into Broadcast. */
  if (name === "broadcast") {
    const id = new URLSearchParams((location.hash.split("?")[1] || "")).get("id");
    const exit = view.querySelector('#bc-bar a.bc-btn[href^="#/arena"]');
    if (id && exit) exit.setAttribute("href", `#/arena-results?id=${id}`);
  }
}

let renderEpoch = 0;
let stopPageMotion = () => {};
let stopCabinetPage = () => {};
let stopRecovery = () => {};
let mountedHash = '', mountedMember = null, stopRestore = () => {};
let announcedReady = false;
function announceReady() {
  if (announcedReady) return;
  announcedReady = true;
  requestAnimationFrame(() => window.dispatchEvent(new Event("dfl:app-ready")));
}

/*
  THE POWER PULSE LANGUAGE, WITHOUT TURNING EVERY SCREEN INTO POWER PULSE.

  Shared primitives already give the routes one visual system. This small
  presentation pass adds sequencing information to the top-level pieces so
  CSS can reveal a page like a broadcast package instead of making every
  card animate at the same instant. It never watches scroll and never keeps a
  timer alive: one compositor-only entrance per navigation, then it is done.

  Broadcast and Arena Beta own full-screen motion systems of their own. Mixing
  this layer into either would make both weaker, so they deliberately opt out.
*/
/* Golf keeps its own visual language until its dedicated redesign. It must
   opt out here, not merely in a few CSS selectors, otherwise newly added
   shared components can silently restyle it later. */
const pulseOptOutRoutes = new Set(["broadcast", "arena", "arena-beta", "golf"]);
const standardPageRoutes = new Set([
  "trade", "sportsbook", "analyzer", "profile", "wall", "history", "facts",
  "rules", "calendar", "keepers", "finances", "polls", "proposals", "notifications", "stakes"
]);
function decoratePulseSystem(view, name) {
  view.dataset.route = name;
  if (pulseOptOutRoutes.has(name)) return;
  view.dataset.pulseSystem = "1";
  const bareTitle = view.querySelector(":scope > h1:first-of-type");
  bareTitle?.classList.add("dfl-page-title");
  const candidates = [...view.querySelectorAll(".page-head,.notification-head,.dfl-page-title,.tabs,.section-title,.tblwrap,.ta-table-wrap,.table-wrap,.card,.ta-report-section,.so-panel,.wo-panel,.factcard,.fleece-card,.profile-settings,.notification-item,.ta-toolbar,.bag-card,.gd-card")]
    .filter(node => !node.closest(".pp-card") && (node.matches(".card")
      ? !node.parentElement?.closest(".card")
      : !node.closest(".card")));
  [...new Set(candidates)].slice(0, 18).forEach((node, index) => {
    node.classList.add("dfl-pulse-surface");
    node.style.setProperty("--pulse-order", String(Math.min(index, 7)));
  });
}
const setRouteCanvas = color => {
  document.documentElement.style.background = color;
  if (document.body) document.body.style.background = color;
};

/*
  A route renders into the view that existed when that navigation started.
  Replacing #view for every navigation means a slow page can finish safely in
  its now-detached view instead of painting over the page the user selected
  afterward. The epoch also stops stale renders from moving the tab indicator,
  scrolling the new page, or publishing a route-complete notification.
*/
export async function renderRoute(options={}){
 const visit=(routeHistory||=createRouteHistory()).visit({fresh:options.fresh===true,refresh:options.type!=='hashchange'});
 const previous=document.getElementById('view'),hash=location.hash,context={back:visit.kind==='back',visitId:visit.id};
 return renderWithProfileMotion(()=>renderWithMatchupMotion(()=>renderWithArchiveMotion(()=>renderWithTradeReceiptMotion(()=>renderRoutePage({...options,visit}),previous,hash,context),previous,hash,context),previous,hash),previous,hash,context);
}
async function renderRoutePage({ retry = false, visit } = {}) {
  const routeStarted = performance.now();
  const epoch = ++renderEpoch;
  const name = currentRoute();
  const expectedHash = location.hash;
  const previousView = document.getElementById("view");
  if (!previousView) return;
  const routeGlide = beginRouteGlide(previousView.dataset.route, name);
  stopRestore();
  stopPageMotion();
  stopCabinetPage();
  clearCabinetFeedback();
  stopRecovery();
  if (mountedHash && !previousView.dataset.routeFailed && !previousView.classList.contains('is-route-loading')) {
    const snapshot=captureView(previousView);
    writeViewMemory(mountedMember, `route:${mountedHash}`, snapshot);
    if(mountedVisit)writeViewMemory(mountedMember,`visit:${mountedVisit}`,snapshot);
  }
  const routeMemory = readViewMemory(getMemberId(), `route:${expectedHash}`);
  const restoring=retry||['back','refresh','resume'].includes(visit.kind);
  const restoreMemory=restoring?(readViewMemory(getMemberId(),`visit:${visit.id}`)||routeMemory):null;
  const changed = name !== lastAnimated || expectedHash !== mountedHash;
  if (changed) { previousView.classList.remove("page-in"); previousView.classList.add("page-switching"); }
  try { leaving?.(); } catch (err) { console.warn(err); }
  leaving = null;
  if (previousView._dflSeasonObserver) { previousView._dflSeasonObserver.disconnect(); previousView._dflSeasonObserver = null; }

  const view = previousView.cloneNode(false);
  delete view.dataset.restoreScrollY;
  delete view.dataset.connectedEntry;
  delete view.dataset.routeFailed;
  delete view.dataset.uiPolished;
  delete view.dataset.pulseSystem;
  delete view.dataset.routeGliding;
  view.dataset.route = name;
  view.dataset.routeReturning = String(restoring);
  if(visit.id!=null)view.dataset.routeVisitId=String(visit.id);else delete view.dataset.routeVisitId;
  view.classList.remove("page-in");
  view.toggleAttribute("data-page-system", standardPageRoutes.has(name));
  if(["trade","sportsbook"].includes(name))view.dataset.dailyDesk=name;else delete view.dataset.dailyDesk;
  view.classList.add("is-route-loading");
  view.inert = true;
  view.setAttribute('aria-busy', 'true');
  document.body.classList.add("route-loading");
  setRouteCanvas("var(--bg)");
  previousView.replaceWith(view);
  window.scrollTo({top:0,behavior:'instant'});
  document.getElementById('route-placeholder')?.remove();
  const template = document.createElement('template');
  template.innerHTML = routePlaceholder(name);
  const placeholder = template.content.firstElementChild;
  view.before(placeholder);
  routeGlide.start(placeholder);
  const isCurrent = () => epoch === renderEpoch && currentRoute() === name && document.getElementById("view") === view;

  if (await redirectFinishedArenaSpectator(name, expectedHash)) return;
  if (!isCurrent()) return;

  let matched = false;
  document.querySelectorAll("#tabbar a").forEach((a) => {
    const on = a.dataset.route === name;
    if (on) matched = true;
    a.classList.toggle("on", on);
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.querySelectorAll('#more .quicknav a').forEach(link=>{
    if(link.getAttribute('href')==='#/'+name)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  document.getElementById("more-btn")?.classList.toggle("on", !matched);
  syncTabIndicator();

  view.innerHTML = loading();
  try {
    const moduleStarted = performance.now();
    const mod = await loadRoute(name);
    const moduleDuration = performance.now() - moduleStarted;
    if (!isCurrent()) return;
    if (typeof mod.leave === "function") leaving = mod.leave;
    const renderStarted = performance.now();
    await mod.render(view);
    view.dataset.routeRenderMs = String(performance.now() - renderStarted);
    view.dataset.routeModuleMs = String(moduleDuration);
    if (!isCurrent()) return;
    view.classList.remove("is-route-loading");
    view.inert = false;
    view.removeAttribute('aria-busy');
    document.body.classList.remove("route-loading");
    setRouteCanvas("var(--bg)");
    decorateDflSeasonCounts(view, name);
    spectatorArenaLinks(view, name);
    decoratePulseSystem(view, name);
    if (name === "profile") {
      import("./profile-commissioner.js")
        .then((m) => m.decorateCommissionerBadge(view))
        .catch(() => {});
    }
  } catch (err) {
    if (isCurrent()) {
      view.classList.remove("is-route-loading");
      view.inert = false;
      view.removeAttribute('aria-busy');
      document.body.classList.remove("route-loading");
      setRouteCanvas("var(--bg)");
      console.error(err);
      const offline = navigator.onLine === false;
      view.innerHTML = `<section class="state is-error" role="alert"><h1 class="state-title">${offline ? "You’re offline" : "This page could not load"}</h1><p>${offline ? "Reconnect to open this page. Pages already opened may still be available." : "Check your connection and try again."}</p><div class="row"><button type="button" class="btn" data-route-retry>Retry</button><a class="btn ghost" href="#/home">Back to Home</a></div></section>`;
      view.dataset.routeFailed = "true";
    }
  }

  if (!isCurrent()) return;

  // Page renderers can return an error state instead of rejecting. Give those
  // screens the same recovery as a failed route import, without reloading boot.
  const errorState = view.querySelector(':scope > .state.is-error,:scope > h1 + .state.is-error,:scope > .page-head + .state.is-error');
  if (errorState) {
    view.dataset.routeFailed = 'true';
    if (!errorState.querySelector('[data-route-retry],[data-retry-page]')) {
      const button=document.createElement('button');button.type='button';button.className='btn';button.dataset.routeRetry='';button.textContent='Retry';errorState.append(button);
    }
  }
  const renderedMember=getMemberId();
  const recovery=mountConnectionRecovery({root:view,active:()=>isCurrent()&&getMemberId()===renderedMember,
    failed:()=>view.dataset.routeFailed==='true',retry:()=>renderRoute({retry:true})});
  stopRecovery=()=>recovery.stop();
  // Shared surfaces must settle before restoring a Back/refresh scroll offset.
  stopCabinetPage = mountCabinetPage(view);
  const legacyRestore=restoring;
  window.scrollTo({top:restoreMemory?.y??(legacyRestore?Number(view.dataset.restoreScrollY)||0:0),behavior:'instant'});
  const focusPost=view.querySelector("[data-wall-focus],[data-route-focus]");
  if(focusPost&&!restoreMemory){focusPost.scrollIntoView({block:"start"});(focusPost.querySelector("summary")||focusPost).focus({preventScroll:true});}
  else if (!document.documentElement.dataset.archiveReturning) stopRestore = restoreView(view, restoreMemory, { active: isCurrent,restoreScroll:!!restoreMemory&&!document.documentElement.dataset.receiptReturning });
  if (retry && !view.dataset.routeFailed) { const title=view.querySelector('h1,.page-title');if(title){title.tabIndex=-1;title.focus({preventScroll:true})} }
  mountedHash = expectedHash; mountedMember = getMemberId();mountedVisit=visit.id;
  stopPageMotion = mountPageMotion(view);
  lastAnimated = name;
  const gliding = routeGlide.ready(view);
  placeholder.remove();
  if (changed && !gliding && !document.documentElement.dataset.matchupTransition) {
    view.classList.remove("page-switching");
    void view.offsetWidth;
    view.classList.add("page-in");
  }
  if(changed){const title=view.dataset.routeFailed==='true'?'Page unavailable':view.querySelector('h1,.page-title')?.textContent?.trim()||name;document.title=`${title} · DFL HQ`;const announcer=document.getElementById('route-announcer');if(announcer)announcer.textContent=title;}
  for (const fn of listeners) { try { fn(name); } catch (err) { console.warn(err); } }
  window.dispatchEvent(new CustomEvent("dfl:route-performance", { detail: {
    route: name,
    duration: performance.now() - routeStarted,
    moduleDuration: Number(view.dataset.routeModuleMs) || 0,
    renderDuration: Number(view.dataset.routeRenderMs) || 0,
  } }));
  announceReady();
}

let lastAnimated = null;
export function startRouter() {
  mountProfileRouteMotion();
  mountMatchupRouteMotion();
  mountArchiveRouteMotion();
  mountTradeReceiptMotion();
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('pagehide', () => { const view=document.getElementById('view'); if(view&&mountedHash&&!view.dataset.routeFailed&&!view.classList.contains('is-route-loading')){const snapshot=captureView(view);writeViewMemory(mountedMember,`route:${mountedHash}`,snapshot);if(mountedVisit)writeViewMemory(mountedMember,`visit:${mountedVisit}`,snapshot);} });
  ensureSportsbookNav();
  startMemberLock();
  const bar = document.getElementById("tabbar");
  bar?.addEventListener("click", (event) => handleTabNavigation(event, bar));
  const warm = event => {
    const route = event.target?.closest?.("[data-route]")?.dataset?.route;
    if (route) prefetchRoute(route);
  };
  bar?.addEventListener("pointerover", warm, { passive: true });
  bar?.addEventListener("touchstart", warm, { passive: true });
  mountNavHighlight(bar);
  window.addEventListener("hashchange", renderRoute);
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target.closest('a[href^="#/"]');
    if(link?.getAttribute('href')===location.hash){event.preventDefault();void renderRoute({fresh:true});}
  });
  if (!location.hash) location.hash = "#/home";
  else renderRoute();
  const stopWarmup=mountRouteWarmup({warm:loadRoute,ready:()=>{
    const view=document.getElementById('view');
    return !!view&&!view.inert&&!view.dataset.routeFailed&&!view.classList.contains('is-route-loading')
      &&!view.querySelector('[data-home-report-slot][aria-busy="true"]');
  }});
  window.addEventListener('pagehide',stopWarmup,{once:true});
}
