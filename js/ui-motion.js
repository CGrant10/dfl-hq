import { readPageChoice } from './page-disclosure.js';
import {mountTabScrollCues} from './tab-scroll-cues.js';
import {mountSwipeTabs} from './swipe-tabs.js';
import {mountDisclosureMotion} from './disclosure-motion.js';

import {uiMotion} from './motion-tokens.js';
const easing = uiMotion.easing;
const running = new Set();
const exits = new Map();
let started = false;

export function motionAllowed({ preference = 'on', reduced = false, hidden = false, explicit = true } = {}) {
  return preference !== 'off' && !reduced && !hidden && explicit;
}
function canPlay(node, explicit = true) {
  return node?.isConnected && motionAllowed({
    preference: readPageChoice('gameday-motion', ['on', 'off'], 'on'),
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    hidden: document.visibilityState !== 'visible',
    explicit: explicit && !node.closest('[data-motion="off"]'),
  });
}
export function cancelUiMotion(node) {
  for (const animation of running) {
    if (!node || animation.effect?.target === node || node.contains(animation.effect?.target)) {
      animation.onfinish = null;
      animation.cancel();
      running.delete(animation);
    }
  }
}
export function animateUi(node, frames, { motion = true, ...options } = {}) {
  if (!node?.animate || !canPlay(node, motion)) return;
  cancelUiMotion(node);
  const animation = node.animate(frames, { duration: uiMotion.enter, easing, ...options });
  running.add(animation);
  animation.onfinish = () => { running.delete(animation); animation.cancel(); };
  return animation;
}
export function cancelUiExit(node) {
  if (!exits.has(node)) return;
  exits.delete(node);
  delete node.dataset.uiClosing;
  cancelUiMotion(node);
}
// A dismissal completes once, even if Escape repeats or motion is switched
// off mid-flight. Reopening cancels the old completion, not the new surface.
export function exitUi(node, complete, { immediate = false, surface = node, transform: exitTransform = 'translateY(8px)', duration = uiMotion.exit, fade = true } = {}) {
  const existing = exits.get(node);
  if (existing) { if (immediate) existing(); return; }
  if (immediate || !canPlay(node)) { complete(); return; }
  const finish = () => {
    if (exits.get(node) !== finish) return;
    exits.delete(node);
    delete node.dataset.uiClosing;
    cancelUiMotion(node);
    complete();
  };
  exits.set(node, finish);
  const opacity = getComputedStyle(node).opacity;
  const transform = getComputedStyle(surface).transform;
  node.dataset.uiClosing = '1';
  const current = animateUi(node, surface === node
    ? [{ opacity, transform }, { opacity:fade?0:opacity, transform:exitTransform }]
    : [{ opacity }, { opacity:fade?0:opacity }], { duration, fill:'forwards' });
  if (surface !== node) animateUi(surface, [{ transform }, { transform:exitTransform }], { duration, fill:'forwards' });
  if (current) current.finished.then(finish, finish);
  else finish();
}
// Touch :active can arrive only after release in mobile browsers. Track the
// visual press immediately without replacing native clicks or scrolling.
export function mountPressFeedback(doc=document,win=window) {
  let press=null;
  const release=()=>{if(press)delete press.node.dataset.uiPressed;press=null;};
  const action=target=>{
    const node=target?.closest?.('button,a.btn,a.linkbtn,a.home-lineup-primary,summary');
    return node?.closest('.view,dialog,#more,.replay-dock')&&!node.matches(':disabled,[aria-disabled="true"],[role="tab"],[data-no-press]')&&!node.closest('[data-ui-rail],[inert]')&&canPlay(node)?node:null;
  };
  const down=event=>{
    if(event.isPrimary===false||event.button!==0){release();return;}
    release();const node=action(event.target);if(!node)return;
    press={node,id:event.pointerId,x:event.clientX,y:event.clientY};node.dataset.uiPressed='true';
  };
  const move=event=>{if(press?.id===event.pointerId&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>10)release();};
  const up=event=>{if(press?.id===event.pointerId)release();};
  const keydown=event=>{
    if(event.key==='Escape'){release();return;}
    if(!['Enter',' '].includes(event.key)||event.repeat)return;
    release();const node=action(event.target);if(!node)return;
    press={node,key:event.key};node.dataset.uiPressed='true';
  };
  const keyup=event=>{if(press?.key===event.key)release();};
  const options={capture:true,passive:true};
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['keydown',keydown],['keyup',keyup],['scroll',release],['visibilitychange',release]];
  for(const [type,handler]of listeners)doc.addEventListener(type,handler,options);
  win.addEventListener('blur',release);win.addEventListener('pagehide',release);win.addEventListener('resize',release);win.addEventListener('dfl:ui-motion-change',release);
  return ()=>{release();for(const [type,handler]of listeners)doc.removeEventListener(type,handler,options);win.removeEventListener('blur',release);win.removeEventListener('pagehide',release);win.removeEventListener('resize',release);win.removeEventListener('dfl:ui-motion-change',release);};
}
export function startUiMotion() {
  if (started) return;
  started = true;
  mountPressFeedback();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sync = () => {
    const enabled = motionAllowed({ preference: readPageChoice('gameday-motion', ['on', 'off'], 'on'), reduced: reduced.matches });
    const value = enabled ? 'on' : 'off';
    const changed = document.documentElement.dataset.uiMotion !== value;
    document.documentElement.dataset.uiMotion = value;
    if (!enabled) cancelUiMotion();
    if (changed) window.dispatchEvent(new Event('dfl:ui-motion-change'));
  };
  reduced.addEventListener('change', sync);
  window.addEventListener('storage', sync);
  window.addEventListener('dfl:route-performance', sync);
  document.addEventListener('click', event => {
    if (event.target.closest?.('[data-gameday-motion],[data-clubhouse-motion]')) queueMicrotask(sync);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelUiMotion(); });
  sync();
}

// Explicitly opt in ordinary control strips. Clubhouse and the event stages
// keep their own motion controllers; no live score mutation is an entrance.
const rails = [
  { bar: '.home-studio-tabs' },
  { bar: '.home-week-tabs' }, { bar: '.home-position-tabs', panel: '[data-position-panel]:not([hidden])' },
  { bar: '.home-feed-tabs' }, { bar: '.gd-watch-tabs' },
  { bar: '.sb-product-tabs' }, { bar: '.sb-tabs' }, { bar: '.page-activity-tabs' },
  { bar: '.td-entry-actions', panel: '.tb-custom,[data-tb-offers]' },
  { bar: '#hist-tabs', panel: '#hist-body' }, { bar: '.archive-week-strip' }, { bar: '#year-picker', panel: '#hist-body' },
  { bar: '#rule-tabs', panel: '#rule-body' }, { bar: '#cal-tabs', panel: '#cal-body' },
  { bar: '#year-tabs', panel: '#keeper-body' }, { bar: '#fin-years', panel: '#fin-body' },
];
const barSelector = rails.map(item => item.bar).join(',');
const selectedSelector = ':scope > button[aria-selected="true"],:scope > button[aria-pressed="true"],:scope > button.on,:scope > button.active';
const keyFor = button => button.id || button.dataset.tab || button.dataset.season || button.dataset.year || button.dataset.tdMode || button.textContent.trim();
const visible = node => {
  if (!node || node.closest('[hidden],[inert]') || !node.getClientRects().length) return false;
  const box = node.getBoundingClientRect();
  return box.bottom > 44 && box.top < innerHeight - 48 && box.right > 0 && box.left < innerWidth;
};

// Lazy and rebuilt views share one delegated gesture controller per page.
// An inner position/market group owns its swipe before the enclosing group.
export function mountPageSwipeTabs(root) {
  const specs = [...rails.filter(spec => spec.bar !== '.td-entry-actions'), {bar:'.clubhouse-tabs'}];
  let group = null;
  const selected = button => button.getAttribute('aria-selected') === 'true' || button.getAttribute('aria-pressed') === 'true' || button.classList.contains('on') || button.classList.contains('active');
  const buttons = spec => [...(root.querySelector(spec.bar)?.querySelectorAll(':scope > button:not([disabled]):not([hidden])') || [])];
  const paneFor = (spec, button) => {
    if(!button)return null;
    const id=button.getAttribute('aria-controls');
    if(id)return root.querySelector(`#${CSS.escape(id)}`);
    const panes=spec.panel?[...root.querySelectorAll(spec.panel.replace(':not([hidden])',''))]:[];
    return panes.length>1?panes[buttons(spec).indexOf(button)]:panes[0]||null;
  };
  const pane = spec => paneFor(spec,buttons(spec).find(selected));
  const depth = node => { let count=0; for (;node;node=node.parentElement) count++; return count; };
  return mountSwipeTabs(root,null,{
    exclude:'button:not(.player-card-trigger):not(.gameday-player-tap),input,select,textarea,summary,form,[contenteditable],canvas,[data-no-swipe],[data-home-highlights-slot],[data-nfl-game-center],.table-scroll,.table-wrap,.tabscroll,.gd-watch-reel',
    selected, getButtons:()=>group?buttons(group):[], getPanel:()=>group?pane(group):null, getPanelForButton:button=>group?paneFor(group,button):null,
    accepts(target) {
      group=specs.filter(spec=>buttons(spec).length>1&&(pane(spec)?.contains(target)||pane(spec)?.parentElement===target.parentElement&&target.classList.contains('dfl-tab-grab')))
        .sort((a,b)=>depth(root.querySelector(b.bar))-depth(root.querySelector(a.bar)))[0] || null;
      return Boolean(group);
    },
  });
}

export function mountPageMotion(root) {
  if (['broadcast', 'arena-beta', 'golf'].includes(root.dataset.route) || root.dataset.route?.startsWith('arena')) return () => {};
  const stopScrollCues=mountTabScrollCues(root);
  const stopSwipe=mountPageSwipeTabs(root);
  root.dataset.uiPolished = '1';
  const states = new Map(), pending = new Map(), userDetails = new WeakSet();
  let stopped = false, frame = null, intent = null;
  const current = () => !stopped && root.isConnected;
  const smoothDetails='.tb-size-options,.sb-book-reference,.sb-pickem-results,.analyzer-report-index>.page-disclosure,.td-alert-receipt,.td-receipt-values,.td-receipt-sent,.td-receipt-impact-fold,.td-receipt-notes,.tb-offer-preview,.td-other-impact,.td-lineup-preview,.td-bench-preview,.tb-setup,.trade-watch,.td-proposals,.td-data-context,.clubhouse-context,.sb-early-lines';
  const receipts=mountDisclosureMotion(root,{selector:smoothDetails,getMotion:()=>readPageChoice('gameday-motion',['on','off'],'on')!=='off',active:current});
  const reveal = node => { if (visible(node) && !node.dataset.uiSwipeSettling) animateUi(node, [{ opacity: .45 }, { opacity: 1 }], { duration: 180 }); };
  const drain = () => {
    for (const [selector, expires] of pending) {
      const panel = root.querySelector(selector);
      if (performance.now() > expires) { pending.delete(selector); continue; }
      if (!panel || panel.querySelector('.is-loading') || panel.matches('.is-loading')) continue;
      pending.delete(selector);
      reveal(panel);
    }
  };
  const resize = new ResizeObserver(() => schedule(false));
  function sync(animate = false) {
    if (!current()) return;
    for (const spec of rails) {
      const bar = root.querySelector(spec.bar), button = bar?.querySelector(selectedSelector);
      if (!button || !bar.getClientRects().length) continue;
      let state = states.get(spec.bar);
      if (!state || state.bar !== bar || !state.marker.isConnected) {
        if (state) { cancelUiMotion(state.marker); resize.unobserve(state.bar); for (const tab of state.buttons) resize.unobserve(tab); }
        const marker = document.createElement('span');
        state?.marker?.remove();
        marker.className = 'dfl-selection-rail'; marker.setAttribute('aria-hidden', 'true');
        bar.dataset.uiRail = '1'; bar.append(marker); resize.observe(bar);
        const buttons = [...bar.querySelectorAll(':scope > button')];
        for (const tab of buttons) resize.observe(tab);
        state = { ...state, bar, marker, buttons }; states.set(spec.bar, state);
      }
      const rect = button.getBoundingClientRect(), bounds = bar.getBoundingClientRect();
      const key = keyFor(button), previous = state.rect;
      const changed = state.key && state.key !== key;
      const shouldAnimate = animate && changed && intent?.bar === spec.bar && performance.now() - intent.at < 1500;
      // An interrupted tab glide starts where the line is currently drawn,
      // not at the old selection's destination.
      const origin=shouldAnimate&&previous&&state.marker.getAnimations().length
        ?state.marker.getBoundingClientRect():previous;
      state.marker.style.width = `${rect.width}px`;
      state.marker.style.left = `${rect.left - bounds.left + bar.scrollLeft - bar.clientLeft}px`;
      state.marker.style.top = `${rect.bottom - bounds.top + bar.scrollTop - bar.clientTop - 2}px`;
      if (shouldAnimate && visible(button) && previous) {
        animateUi(state.marker, [
          { transform: `translateX(${origin.left - rect.left}px) scaleX(${origin.width / rect.width})` },
          { transform: 'translateX(0) scaleX(1)' },
        ], { duration: 260 });
        const panel = button.getAttribute('aria-controls');
        const selector = panel ? `#${CSS.escape(panel)}` : spec.panel;
        if (selector) pending.set(selector, performance.now() + 15000);
      } else if (!animate && previous && (Math.abs(previous.left - rect.left) > .5 || Math.abs(previous.width - rect.width) > .5)) cancelUiMotion(state.marker);
      state.key = key; state.rect = rect;
    }
    drain();
  }
  function schedule(animate = true) {
    if (stopped || frame != null) return;
    frame = requestAnimationFrame(() => { frame = null; sync(animate); });
  }
  const observer = new MutationObserver(records => {
    if (records.some(record => record.type === 'childList'
      ? [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1 && !node.matches('.dfl-selection-rail') && (node.matches(barSelector) || node.querySelector(barSelector))) || pending.size > 0
      : record.target.matches('button') && record.target.closest(barSelector))) schedule();
    // Renderers that reconcile a live panel can remove our decorative marker.
    // Reattach it without treating an unchanged selection as another entrance.
    if (records.some(record => record.type === 'childList' && [...record.removedNodes].some(node => node.nodeType === 1 && node.matches('.dfl-selection-rail')))) schedule();
    if (records.some(record => record.attributeName === 'hidden' || record.attributeName === 'open')) schedule(false);
  });
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected', 'aria-pressed', 'class', 'hidden', 'open'] });
  const recordIntent = event => {
    const button = event.target.closest?.('button'), bar = button?.closest(barSelector);
    const spec = bar && rails.find(item => bar.matches(item.bar));
    if (spec) { intent = { bar: spec.bar, at: performance.now() }; schedule(); }
  };
  const keydown = event => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '].includes(event.key)) recordIntent(event);
  };
  const click = event => {
    const button = event.target.closest?.('button');
    recordIntent(event);
    if (button?.matches('[data-tb-view-offers]')) { pending.set('[data-tb-offers]', performance.now() + 15000); schedule(); }
    const summary = event.target.closest?.('summary');
    if (summary?.parentElement.tagName === 'DETAILS'&&!summary.parentElement.matches(smoothDetails)) {
      const details = summary.parentElement;
      userDetails.add(details);
    }
    const fold = event.target.closest?.('.dfl-fold');
    if (fold) requestAnimationFrame(() => {
      if (current() && fold.getAttribute('aria-expanded') === 'true') {
        for (const child of fold.parentElement.children) if (child !== fold) reveal(child);
      }
    });
  };
  const toggle = event => {
    const details = event.target;
    if (!current() || !details.matches?.('details') || !userDetails.has(details)) return;
    userDetails.delete(details);
    if (!details.open || details.closest('.clubhouse-command-center')) return;
    for (const child of details.children) if (child.tagName !== 'SUMMARY') reveal(child);
  };
  const change = event => {
    const selectors = { 'lore-filter': '[data-fact-results]' };
    const selector = event.target.matches('[data-ta-team-select]') ? '[data-ta-body]' : selectors[event.target.id];
    if (selector) { pending.set(selector, performance.now() + 15000); schedule(); }
  };
  const entryEnd = event => {
    // Release the completed effect instead of retaining a whole-page layer.
    // Clearing the class also prevents preference changes replaying the fade.
    if (event.target === root && event.animationName === 'ui-page-in') root.classList.remove('page-in');
  };
  const settle = () => schedule(false);
  document.fonts?.addEventListener('loadingdone', settle);
  const reset = () => { cancelUiMotion(root); root.classList.remove('page-in'); sync(false); };
  root.addEventListener('animationend', entryEnd);
  root.addEventListener('click', click, true);
  root.addEventListener('keydown', keydown, true);
  root.addEventListener('toggle', toggle, true);
  root.addEventListener('change', change, true);
  window.addEventListener('dfl:ui-motion-change', reset);
  sync(false);
  // Only identities move in these page-specific entrances, never statistics.
  if (root.dataset.route === 'profile') {
    const identity = root.querySelector('.profile-head .ph-top');
    if (visible(identity)) animateUi(identity, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 320 });
  }
  if (root.dataset.route === 'stakes') {
    root.querySelectorAll('.stakes-game > div > strong').forEach((node, i) => {
      if (visible(node)) animateUi(node, [{ opacity: 0, transform: `translateX(${i ? 24 : -24}px)` }, { opacity: 1, transform: 'translateX(0)' }], { duration: 700, delay: i * 110, fill: 'backwards' });
    });
  }
  return () => {
    receipts.stop();
    // The router captures scroll memory after teardown; retain rail widths
    // until that snapshot so the browser cannot clamp a saved horizontal offset.
    stopScrollCues({preserveLayout:true});
    stopSwipe();
    stopped = true; cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); cancelUiMotion(root);
    root.removeEventListener('keydown', keydown, true);
    root.removeEventListener('click', click, true); root.removeEventListener('toggle', toggle, true); root.removeEventListener('change', change, true);
    root.removeEventListener('animationend', entryEnd);
    window.removeEventListener('dfl:ui-motion-change', reset);
    document.fonts?.removeEventListener('loadingdone', settle);
    for (const state of states.values()) { cancelUiMotion(state.marker); state.marker.remove(); delete state.bar.dataset.uiRail; }
    pending.clear();
  };
}
