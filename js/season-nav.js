import {fantasySeasonPhase} from './fantasy-season-phase.js';
// The regular-season navigation. Draft and golf remain available, but the
// fixed bar belongs to the things the league checks every week now.
export const PRIMARY_SEASON_ROUTES = [
  { route: "home", label: "Home", icon: "home" },
  { route: "clubhouse", label: "Clubhouse", icon: "record" },
  /* The trade desk earned the slot Rules had. Rules is a reference you read
     once a season; a trade is a decision with a clock on it, and it was two
     taps deep inside another page. Rules keeps its place in More. */
  { route: "trade", label: "Trades", icon: "trade" },
  { route: "sportsbook", label: "Book", icon: "versus" },
];

export const SECONDARY_SEASON_ROUTES = [
  { route: "analyzer", label: "Team Analyzer", icon: "analyzer" },
  { route: "wall", label: "Wall", icon: "polls" },
  { route: "facts", label: "DFL Lore", icon: "record" },
  { route: "finances", label: "Fees", icon: "finances" },
  { route: "rules", label: "Rules", icon: "rules" },
  { route: "notifications", label: "Notifications", icon: "bell" },
  { route: "profile", label: "Profile", icon: "profile" },
  { route: "calendar", label: "Calendar", icon: "calendar" },
  { route: "history", label: "History", icon: "history" },
  { route: "keepers", label: "Keepers", icon: "keepers" },
  { route: "golf", label: "Golf", icon: "golf" },
  { route: "polls", label: "Polls", icon: "polls" },
  { route: "arena", label: "Arena", icon: "arena" },
  { route: "proposals", label: "Proposals", icon: "rules" },
  { route: "stakes", label: "Playoff Race", icon: "record" },
  { route: "admin", label: "Admin", icon: "admin" },
];

export const SECONDARY_SEASON_GROUPS = [
  { label: "League", routes: ["analyzer", "stakes", "history", "facts", "arena"] },
  { label: "League tools", folded:true, routes: ["calendar", "finances", "rules", "keepers", "proposals"] },
  { label: "Your account", folded:true, routes: ["notifications", "profile", "admin"] },
  { label: "Golf, polls & Wall", folded:true, routes: ["golf", "polls", "wall"] },
];
const navLabel=label=>label;
const primaryIcons = { home: 'house', clubhouse: 'users-round', sportsbook: 'book-open', trade: 'arrow-left-right', analyzer: 'chart-no-axes-column-increasing' };
let navSizeObserver;
const link = ({ route, label, icon, lead = false }) =>
  `<a href="#/${route}" data-route="${route}"${route === "sportsbook" ? ' aria-label="Sportsbook"' : ""}${lead ? ' class="season-lead-tab"' : ""}><svg class="ico" aria-hidden="true"><use href="#dfl-nav-${primaryIcons[route]}"></use></svg><span>${navLabel(label)}</span></a>`;

const quickLink = ({ route, label, icon }) =>
  `<a href="#/${route}"><svg class="ico" aria-hidden="true"><use href="#i-${icon}-line"></use></svg><span class="qn-label">${route==='stakes'&&globalThis.document?.documentElement?.dataset.seasonStage==='results'?'Season results':route==='stakes'&&fantasySeasonPhase(globalThis.document?.documentElement?.dataset.fantasyWeek).playoffs?'Playoffs':route==='stakes'&&fantasySeasonPhase(globalThis.document?.documentElement?.dataset.fantasyWeek).key==='complete'?'Season results':label}</span></a>`;

export function primarySeasonNavMarkup() {
  return `${PRIMARY_SEASON_ROUTES.map(link).join("")}<button type="button" id="more-btn" class="tabmore" aria-expanded="false" aria-controls="more"><svg class="ico" aria-hidden="true"><use href="#dfl-nav-ellipsis"></use></svg><span>More</span></button>`;
}

export function secondarySeasonNavMarkup() {
  return SECONDARY_SEASON_GROUPS.map((group, index) => {
    const title=`<h2 id="quicknav-group-${index}">${group.label.replace('&', '&amp;')}</h2>`,links=`<div>${group.routes.map(route => quickLink(SECONDARY_SEASON_ROUTES.find(item => item.route === route))).join("")}</div>`;
    return group.folded?`<details class="quicknav-group quicknav-fold"><summary><span class="quicknav-fold-label">${group.label.replace('&', '&amp;')}</span></summary>${links}</details>`:`<section class="quicknav-group" aria-labelledby="quicknav-group-${index}">${title}${links}</section>`;
  }).join("");
}

export function mountSeasonNavigation(root = document) {
  const bar = root.getElementById?.("tabbar");
  const more = root.querySelector?.("#more .quicknav");
  if (!bar || !more) return false;
  bar.classList.add("is-in-season");
  bar.innerHTML = primarySeasonNavMarkup();
  more.innerHTML = secondarySeasonNavMarkup();
  const syncSize = () => {
    // Fractional text metrics and safe-area padding are part of the bar's
    // rendered height. Keep that exact value so page spacing clears its edge.
    root.documentElement?.style.setProperty("--season-nav-height", `${bar.getBoundingClientRect().height}px`);
    const active = bar.querySelector(".on");
    if (active) bar.style.setProperty("--tab-y", `${active.offsetTop}px`);
  };
  if (typeof bar.getBoundingClientRect === "function") {
    syncSize();
    navSizeObserver?.disconnect();
    if (globalThis.ResizeObserver) {
      navSizeObserver = new ResizeObserver(syncSize);
      // Safe-area changes can alter padding without resizing the content box.
      navSizeObserver.observe(bar, { box: "border-box" });
    }
  }
  return true;
}

