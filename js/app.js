import {memberPhotoCandidates} from './member-photo.js';
import {teamPortrait} from './team-presentation.js';
import {mountConnectionRecovery} from './connection-recovery.js';
import {startAppDiagnostics} from './app-diagnostics.js';
import { syncTabIndicator } from './nav-highlight.js';
import { mountLeagueSearch } from "./league-search.js";
import { mountPlayerCards } from './player-card-actions.js';
import {mountSheetDrag} from './sheet-drag.js';
import {uiMotion} from './motion-tokens.js';
import { startUiMotion, animateUi, cancelUiMotion, cancelUiExit, exitUi } from './ui-motion.js';
// =====================================================================
// app.js - start-up: theme, "Who are you?", admin restore, router, SW
// =====================================================================
import { registerAppWorker } from "./service-worker.js";
import { APP_VERSION } from "./config.js";
import { getUsername } from "./store.js";
import { restoreAdmin, registerUser, configured } from "./supabase.js";
import { loadMembers, restoreMember, selectMember, currentMember, getMemberId } from "./members.js";
import { startPresence } from "./presence.js";
import { initTheme, syncThemeFromMember } from "./theme.js";
import { adoptSelectedMemberTheme } from "./member-theme-scope.js";
import { loadSettings } from "./settings.js";
import { startRouter, renderRoute, go, currentRoute, onRoute, prefetchRoute } from "./router.js";
import { setupInstall } from "./install.js";
import { setupUpdates } from "./update.js";
import { esc, toast, loading } from "./ui.js";
import { golfPass, clearGolfPass, onGolfPassChange } from "./golf-guest.js";
import { mountJoin } from "./golf-join.js";
import { trapFocus } from "./focus-trap.js";
import { forgetVerifiedPin } from "./member-lock.js";
import { mountSeasonNavigation } from "./season-nav.js";
import { mountQuickSleeperSync, refreshQuickSleeperSync } from "./quick-sleeper-sync.js";
import { startExperience, syncExperience } from "./experience.js";

/* Draft and golf are complete. Rebuild the shell before any navigation
   handlers bind, so the fixed bar reflects what the league uses each week. */
mountSeasonNavigation();
startUiMotion();
mountLeagueSearch();
mountPlayerCards();
document.addEventListener("click", event => {
  if (booted && event.target.closest?.("[data-retry-page]")) void renderRoute({retry:true});
  if (event.target.closest?.("[data-open-profile]")) void openPicker({cancellable:true});
});
/* welcomeForm and welcomeInput used to be looked up here and have never
   existed in index.html - leftovers from the free-text name box that the
   member picker replaced. Every branch that touched them was dead. */
const welcome=document.getElementById("welcome"),welcomeCancel=document.getElementById("welcome-cancel"),
      welcomeJoin=document.getElementById("welcome-join"),welcomeGolf=document.getElementById("welcome-golf"),
      welcomeCard=welcome?.querySelector(".overlay-card"),
      memberList=document.getElementById("member-list"),whoamiName=document.getElementById("whoami-name");
welcomeCard?.classList.add("access-card","welcome-card");
if(welcomeCard){welcomeCard.querySelector("h2").textContent="Welcome to DFL HQ";welcomeCard.querySelector("h2 + p")?.replaceChildren("Choose your profile to continue.")}
/* A golf guest is somebody, and the chip should say so. They have no member
   row and no username, so without this the top right read "Who are you?" at
   a person who had just told the app exactly who they were. */
function paintName(){
  const m=currentMember(),g=golfPass();
  if(!whoamiName)return;
  whoamiName.textContent=m?m.display_name:(g?g.name:(getUsername()||"Who are you?"));
  const button=document.getElementById("whoami");
  if(button){button.title=whoamiName.textContent;button.setAttribute("aria-label",`Profile for ${whoamiName.textContent}`)}
  let photo=button?.querySelector(".whoami-photo");
  if(button&&!photo){photo=document.createElement("img");photo.className="whoami-photo";photo.alt="";photo.hidden=true;button.insertBefore(photo,whoamiName)}
  const photos=memberPhotoCandidates(m),source=photos.shift();
  if(photo){photo.hidden=!source;photo.onerror=()=>{const next=photos.shift();if(next)photo.src=next;else{photo.hidden=true;photo.removeAttribute("src")}};if(source)photo.src=source;else photo.removeAttribute("src")}
}
/*
  FOCUS, FOR THE TWO THINGS THAT COVER THE PAGE.

  Both overlays already behaved by mouse and by thumb. By keyboard neither
  did: opening one left focus on the button BEHIND it, so the first Tab walked
  into a page that aria-modal has told a screen reader to ignore, and closing
  dropped focus back to the top of the document.

  One release function per surface, held here because there is exactly one of
  each on the page. releaseX() is idempotent (see focus-trap.js), so calling
  it on a close path that has already run costs nothing.

  The picker and the golf-join card are SIBLING overlay cards and the hidden
  one keeps its buttons in the DOM - which is why moving between them has to
  release one trap and take another, and why focus-trap.js filters on
  visibility rather than on markup alone.
*/
let releasePicker = null;
let releaseJoin = null;
let releaseMore = null;

function dropPickerFocus(){releasePicker?.();releasePicker=null;releaseJoin?.();releaseJoin=null}
/* Every path that hides #welcome goes through here, so there is one place
   where the overlay closing and the focus going back are the same event. */
function closeWelcome(){welcome?.classList.add("hidden");dropPickerFocus()}

async function openPicker({cancellable=false}={}){
  if(!welcome||!memberList)return;
  releaseJoin?.();releaseJoin=null;
  welcomeJoin?.classList.add("hidden");
  welcomeCard?.classList.remove("hidden");
  /* Dismissable when there is somewhere to go back to. This is what the
     button in index.html now makes possible; before, cancellable was a
     parameter that toggled a class on null. */
  welcomeCancel?.classList.toggle("hidden",!cancellable);
  welcome.classList.remove("hidden");
  /*
    Trapped BEFORE the list arrives, so a slow members read cannot leave a
    keyboard stranded on the page behind an open modal. The heading is the
    landing point rather than the first member button: it is what a screen
    reader should announce, and it stops Enter from instantly choosing
    whoever happens to be first.
  */
  releasePicker?.();
  /* The list does not exist yet, so the landing point is a FUNCTION - see
     focus-trap.js. Whoever is already chosen, else the first member: the
     dialog exists to pick a name, so a keyboard should arrive on the names
     rather than on the golf escape hatch beside them. */
  releasePicker=trapFocus(welcomeCard||welcome,{initial:()=>
    memberList.querySelector(".memberbtn.on")||memberList.querySelector(".memberbtn")});
  memberList.innerHTML=`<div class="muted tiny">Loading members…</div>`;
  let members=[];
  try{members=await loadMembers({force:true})}catch{}
  if(!members.length){
    memberList.innerHTML=`<div class="muted tiny">No members yet. An admin can add them in Admin → Members.</div>`;
    return;
  }
  const mine=getMemberId();
  memberList.innerHTML=members.map(m=>`<button type="button" class="memberbtn ${String(m.id)===mine?"on":""}" data-member="${m.id}">${teamPortrait(m,{className:"avatar sm"})}<span class="memberbtn-text"><strong>${esc(m.display_name)}</strong>${m.team_name?`<span class="muted tiny">${esc(m.team_name)}</span>`:""}</span></button>`).join("");
}

/*
  THE GUEST DOOR.

  Mounted over the picker rather than beside it, and it never touches member
  identity: no selectMember, no setUsername, no registerUser. A guest who
  finishes this has an event pass and nothing else, which is exactly the
  amount of standing they should have.
*/
function openGolfJoin(){
  if(!welcome||!welcomeJoin)return;
  welcome.classList.remove("hidden");
  /* The picker is hidden but its buttons are still in the DOM one element
     away, so its trap has to go before this one arrives or Tab would walk
     into a member list nobody can see. */
  releasePicker?.();releasePicker=null;
  welcomeCard?.classList.add("hidden");
  welcomeJoin.classList.remove("hidden");
  mountJoin(welcomeJoin,{
    onDone:(pass)=>{
      closeWelcome();
      paintName();
      location.hash=`#/golf?id=${pass.outing}`;
      renderRoute();
    },
    /* Back to the picker, because somebody who opened this by mistake still
       has to get in somehow. */
    onCancel:()=>openPicker({cancellable:!!(currentMember()||getUsername()||golfPass())}),
  });
  /* mountJoin() has just built the form, so its first field exists to be
     focused. Taken after mounting for that reason. */
  releaseJoin?.();
  releaseJoin=trapFocus(welcomeJoin);
}

/*
  The More sheet. Weekly football tools live in the fixed bar; completed-season
  and occasional tools live here. The routes are unchanged, so
  a link inside it just changes the hash and the sheet closes itself.
*/
const moreSheet=document.getElementById("more"),moreBtn=document.getElementById("more-btn");
/* The button says whether the sheet is open, because "More" on its own tells
   a screen reader nothing about what tapping it just did. */
const syncMore=()=>{moreBtn?.setAttribute("aria-expanded",String(!moreSheet?.classList.contains("hidden")));syncTabIndicator()};
/*
  Closing gives focus back to the More button. That is the right place even
  when the close was a link: the sheet is the app's navigation, so a keyboard
  lands back on the control that opens it rather than at the top of a document
  it has just navigated to.
*/
const moreCard=moreSheet?.querySelector('.sheet-card'),moreHandle=moreCard?.querySelector('.sheet-head');
const moreOpen=()=>!!moreSheet&&!moreSheet.classList.contains('hidden');
const closeMore=(options={})=>{
  if(!moreOpen())return;
  exitUi(moreSheet,()=>{
    moreSheet.classList.add("hidden");
    moreDrag?.reset();
    syncMore();releaseMore?.();releaseMore=null;
  },{...options,fade:false,surface:moreCard||moreSheet});
};
const moreDrag=moreHandle?mountSheetDrag(moreCard,{
  handle:moreHandle,isOpen:moreOpen,canDismiss:()=>!moreSheet.dataset.uiClosing,
  dismiss:()=>closeMore({transform:'translateY(100%)',duration:uiMotion.sheetExit})
}):null;
window.addEventListener('dfl:toast', () => {
  if (!['home', 'clubhouse', 'trade', 'sportsbook'].includes(document.getElementById('view')?.dataset.route)) return;
  animateUi(document.getElementById('toast'), [{ opacity:0, transform:'translate(-50%,6px)' }, { opacity:1, transform:'translate(-50%,0)' }], { duration:180 });
});
const openMore=()=>{
  const card=moreCard;
  const reopening=!!moreSheet?.dataset.uiClosing;
  const transform=reopening&&card?getComputedStyle(card).transform:'translateY(18px)';
  cancelUiExit(moreSheet);
  moreDrag?.reset();
  releaseMore?.();
  releaseMore=null;
  void refreshQuickSleeperSync();
  moreSheet?.classList.remove("hidden");
  if(!reopening&&card)card.scrollTop=0;
  // Keep the navigation cover opaque; only the card moves.
  animateUi(card,[{transform},{transform:'translateY(0)'}],{duration:uiMotion.sheet});
  syncMore();
  /* Close first, not the first nav link: it is the one control in here whose
     job is getting out, and it puts Escape and Tab on the same footing. */
  releaseMore=trapFocus(card||moreSheet,{initial:"#more-close",returnTo:moreBtn,preventScroll:true});
};
moreBtn?.addEventListener("click",()=>{
  if(moreSheet?.classList.contains("hidden")||moreSheet?.dataset.uiClosing)openMore();else closeMore();
});
document.getElementById("more-close")?.addEventListener("click",closeMore);
// Tapping the backdrop closes it; tapping the card must not.
moreSheet?.addEventListener("click",e=>{if(e.target===moreSheet)closeMore()});
moreSheet?.addEventListener("click",e=>{if(e.target.closest("a"))closeMore({immediate:true})});
window.addEventListener("hashchange",()=>closeMore({immediate:true}));
window.addEventListener("dfl:quick-sync-complete",()=>{closeMore({immediate:true});renderRoute();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMore()});
if(memberList)memberList.addEventListener("click",async e=>{const btn=e.target.closest("button[data-member]");if(!btn)return;const members=await loadMembers();const member=members.find(m=>String(m.id)===btn.dataset.member);if(!member)return;const previous=currentMember();if(previous&&String(previous.id)!==String(member.id))forgetVerifiedPin(previous.id);selectMember(member);await adoptSelectedMemberTheme();paintName();closeWelcome();await registerUser(member.display_name);toast(`Welcome, ${member.display_name}`);renderRoute()});
welcomeCancel?.addEventListener("click",closeWelcome);
welcomeGolf?.addEventListener("click",openGolfJoin);
/* Escape closes the picker only when there is a way back in - trapping
   somebody in a modal is the bug this pass exists to fix, and so is letting
   them escape a first run with no identity at all. */
/*
  THE FIRST-RUN RULE IS UNCHANGED, and the focus work must not weaken it.
  Escape still only closes the picker for somebody who already has an
  identity; a fresh browser cannot dismiss it, and the trap adds no other way
  out because it never closes anything - it only moves focus.
*/
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape"||welcome?.classList.contains("hidden"))return;
  if(currentMember()||getUsername()||golfPass())closeWelcome();
});
document.getElementById("whoami")?.addEventListener("click",()=>{
  if(currentMember())return go("profile");
  /* A guest's name goes back to the event they joined. Sending them to the
     member picker would be asking a question they have already answered. */
  const g=golfPass();
  if(g)return void(location.hash=`#/golf?id=${g.outing}`);
  openPicker({cancellable:!!getUsername()});
});
window.addEventListener("dfl:pick-member",event=>{if(event.detail?.forgetMemberId)forgetVerifiedPin(event.detail.forgetMemberId);openPicker({cancellable:true})});

const isPublicBroadcast=()=>location.hash.split("?")[0]==="#/broadcast";
let booted=false,bootRequest=null;
void registerAppWorker();initTheme();setupInstall();
async function boot(){console.log(`DFL HQ v${APP_VERSION}`);const initialView=document.getElementById("view");if(initialView&&!initialView.childElementCount)initialView.innerHTML=loading();if(!configured)toast("Add your Supabase keys in js/config.js",true);let startupTimer;
// Download only the requested lightweight route while identity/settings restore.
// Rendering still waits for restoration and the existing member-lock check.
if(['home','clubhouse','sportsbook','trade'].includes(currentRoute()))prefetchRoute(currentRoute());
try{await Promise.race([Promise.all([restoreAdmin(),restoreMember(),loadSettings()]),new Promise((_,reject)=>{startupTimer=setTimeout(()=>reject(new Error("Startup connection timed out")),10000)})]);}
finally{clearTimeout(startupTimer)}
paintName();
  startExperience();
  /* The palette follows the member, not the browser. localStorage has already
     painted the first frame; this reconciles it with what they chose on any
     other device, and is deliberately not awaited so it cannot delay boot. */
  void syncThemeFromMember();
  onRoute((name) => { syncExperience(document.getElementById("view"), name); });
  /* Background conveniences used to compete with Home for the same Supabase
     connection. Let the first route settle, then start presence, updates and notification nudges.
     Worker registration starts independently so a push page cannot deadlock. */
  startAppDiagnostics();
  window.addEventListener("dfl:app-ready", () => {
    void import('./member-preview.js').then(module=>module.mountMemberPreview()).catch(error=>console.warn('Profile controls unavailable',error));
    void import('./notifications.js').then(module=>module.mountNotificationBell()).catch(error=>console.warn('Notification controls unavailable',error));
    mountQuickSleeperSync();
    void import('./season-calendar.js').then(module=>module.mountSeasonCalendar()).catch(error=>console.warn('Season calendar unavailable',error));
    void import('./breaking-trade.js').then(module=>module.mountBreakingTradeCoverage()).catch(error=>console.warn('League coverage unavailable',error));
    const readyAt=performance.now();
    void import("./performance.js").then(module=>module.startPerformanceTracking({readyAt,route:currentRoute()})).catch(()=>{});
    startPresence();
    setupUpdates();
    void import('./notify-nudge.js').then(module=>module.setupNotifyNudge()).catch(error=>console.warn('Notification prompt unavailable',error));

  }, { once: true });
  startRouter();
  /* A broadcast/OBS URL is a public spectator surface. It must render without
   asking the viewer to identify themselves, including in a fresh browser. */
if(!isPublicBroadcast()&&!currentMember()&&!getUsername()&&!golfPass())openPicker();
else if(getUsername())registerUser(getUsername());
}
onGolfPassChange(paintName);
window.addEventListener("dfl:profile-updated",paintName);
function bootFailure(error) {
  if(error)console.error(error);
  const view=document.getElementById('view'),offline=navigator.onLine===false;
  if(view)view.innerHTML=`<section class="state is-error" role="alert"><h1 class="state-title">${offline?'You’re offline':'DFL HQ could not connect'}</h1><button class="btn" type="button" data-retry-page>Retry</button></section>`;
  window.dispatchEvent(new Event('dfl:app-failed'));
}
function retryBoot() {
  if(booted)return renderRoute({retry:true});
  if(bootRequest)return bootRequest;
  if(navigator.onLine===false){bootFailure();return Promise.resolve(false)}
  const button=document.querySelector('#view [data-retry-page]');if(button){button.disabled=true;button.textContent='Retrying…'}
  bootRequest=boot().then(()=>{booted=true;bootRecovery.stop();return true}).catch(error=>{bootFailure(error);return false}).finally(()=>{bootRequest=null});
  return bootRequest;
}
const bootRecovery=mountConnectionRecovery({root:document,failed:()=>!booted,retry:retryBoot});
void retryBoot();
