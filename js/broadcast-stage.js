import {createArcadeBroadcast} from './arcade-motion.js';
import {broadcastEditionKey} from './broadcast-edition.js';
import {patchGameDay} from './game-day-dom.js';
import {updateStableContent} from './stable-content.js';
import {renderBroadcastBrief,broadcastRecordHeading} from './broadcast-brief.js';
import {DAILY_INK_ART} from './football-ink-model.js';
/* =====================================================================
   broadcast-stage.js - the big screen
   ---------------------------------------------------------------------
   Turns the items broadcast-deck.js ranked into markup, and (from step 4)
   moves between them.

   FIVE TREATMENTS AND NO MORE, because a broadcast package with ten looks
   like a template gallery:

     scoreboard    two sides and their figures. Golf, fantasy, your matchup
     champion      one name, at size, once per season
     stat          one figure and one word
     announcement  a headline, some copy, maybe a picture
     event         a date and how far away it is
     hero          the identity floor

   The scoreboard is NOT reimplemented here. It calls marquee() - the same
   function the live golf match card uses - so a score on the front page and
   a score on the match screen are the same object drawn the same way. If
   they ever diverge it will be because somebody changed marquee(), which is
   the correct blast radius.

   NO DOMAIN LOGIC. This file receives finished items. It does not know what
   a battle is, cannot compute a score, and never asks whether something is
   live - it reads item.temporal and draws the chip. It does not decide what
   is drama and what is a label either: the generators hand over moodText and
   whereText, because only they know which they produced.
   ===================================================================== */

import { esc } from "./ui.js";
import { injurySlideMarkup } from "./injury-report-ui.js";
import { marquee } from "./marquee.js";
import { artworkStyle } from "./broadcast-artwork.js";
import { teamPortrait } from "./team-presentation.js";
import { playerPortrait } from "./player-presentation.js";
import {broadcastArtworkOffset,broadcastSettleDuration} from './broadcast-gesture-motion.js';
import { mountHorizontalSwipe } from './horizontal-swipe.js';
import { animateUi, cancelUiMotion } from './ui-motion.js';
import { scrollChromeBottom } from './scroll-chrome.js';


/* The chip that keeps the stage honest. Every item that makes a temporal
   claim shows one, so nothing on this screen is undated by accident. */
const TEMPORAL = {
  live:       { label: "Live",       cls: "is-live" },
  upcoming:   { label: "Upcoming",   cls: "is-upcoming" },
  recent:     { label: "Recent",     cls: "is-recent" },
  final:      { label: "Final",      cls: "is-final" },
  historical: { label: "From the archive", cls: "is-historical" },
  none:       null,
};

function chip(item) {
  const t = TEMPORAL[item.temporal];
  if (!t) return "";
  return `<span class="bx-when ${t.cls}">${esc(t.label)}</span>`;
}

// ------------------------------------------------------------- treatments

function scoreboard(item) {
  /* marquee() owns this shape, and the billing bar carries the kicker - for a
     fantasy item that is "2025 · Week 17", so the year is never dropped.

     NO TEMPORAL CHIP HERE. marquee() already carries LIVE and FINAL in its
     billing bar, and the first cut printed both - "FINAL" twice on one
     slide. The billing bar is the canonical place for a scoreboard's state.

     The generators hand over moodText and whereText rather than the stage
     guessing which of headline/subtitle/body is the drama. "Your matchup" is
     a label and belongs in the billing; "ABSOLUTE BEATDOWN" is drama and
     belongs in the mood slot. Only the generator knows which it produced. */
  return marquee({
    billing: [item.kicker, item.headline, ...(item.tags || [])].filter(Boolean),
    live: item.temporal === "live",
    final: item.temporal === "final" || item.temporal === "recent",
    sides: (item.sides || []).map((s, index) => ({
      name: s.name, score: s.score, scoreLabel: item.scoreLabel || "", colour: s.colour || "",
      identity: s.identity || null,
      up: !!s.up, down: !!s.down,
      liveKey: item.temporal === "live" || item.temporal === "final" || item.temporal === "recent"
        ? `scoreboard:${item.id || item.generator || `${item.headline || "matchup"}:${item.kicker || ""}`}:${s.id || index}` : "",
      liveState: item.temporal === "live" ? "playing" : item.temporal === "final" || item.temporal === "recent" ? "final" : "projected",
    })),
    mood: item.moodText || "",
    tone: item.temporal === "live" ? "hot" : "done",
    where: item.whereText || item.subtitle || "",
    liveMatchup: item.temporal === "live" || item.temporal === "final" || item.temporal === "recent"
      ? `scoreboard:${item.id || item.generator || `${item.headline || "matchup"}:${item.kicker || ""}`}` : "",
  });
}

/*
  THE WHOLE WEEK ON ONE CARD.

  Every other treatment is about a single thing - one game, one champion, one
  number. This one is a list, because the question it answers is "what is
  everybody else doing" and six fixtures is the answer.

  The reader's own game is marked rather than moved: keeping the slate in
  league order means the card reads the same every week, and a row that jumps
  to the top is a row nobody can find twice. It carries no .bx-head, so
  fitHeadlines() has nothing to shrink here - the rows are sized by CSS and
  clamp their own names.
*/
function slate(item, { editorial = false } = {}) {
  if (editorial && item.fixtures?.length) {
    const fixture = item.fixtures[0];
    return `<div class="bx-featured-slate">
      <span class="bx-kicker">${esc((item.kicker || "League matchups").replace(/^\d{4} · /, "") + " matchups")}</span>
      <div class="bx-featured-matchup" data-live-matchup="${esc(fixture.key || "matchup")}">
        ${[fixture.a, fixture.b].map((side, index) => `${index ? '<span class="bx-featured-vs" aria-hidden="true">vs</span>' : ''}<div class="bx-featured-team${side.up ? ' is-up' : ''}">
          ${teamPortrait({ team_name: side.name, identity: side.identity }, { className: "bx-team-mark" })}
          <strong>${esc(side.name)}</strong>
          <b data-live-key="slate:${esc(fixture.key || "matchup")}:${esc(side.id || (index ? "b" : "a"))}" data-live-score="${esc(side.score)}" data-live-state="${esc(side.mode || "projected")}">${esc(side.score)}</b>
          <small>${esc(side.status || "Projected")}</small>
        </div>`).join('')}
      </div>
      <span class="bx-featured-all">All matchups <svg class="ico-sm" aria-hidden="true"><use href="#i-chev-right"></use></svg></span>
    </div>`;
  }
  const rows = (item.fixtures || []).map((fixture) => `
    <li class="bx-slate-row${fixture.mine ? " is-mine" : ""}" data-live-matchup="${esc(fixture.key || "matchup")}">
      <span class="bx-slate-side${fixture.a.up ? " is-up" : ""}">
        <span class="bx-slate-club">${teamPortrait({ team_name: fixture.a.name, identity: fixture.a.identity }, { className: "bx-team-mark" })}<b title="${esc(fixture.a.name)}">${esc(fixture.a.name)}</b></span><span class="bx-slate-score is-${esc(fixture.a.mode || "projected")}"><i data-live-key="slate:${esc(fixture.key || "matchup")}:${esc(fixture.a.id || "a")}" data-live-score="${esc(fixture.a.score)}" data-live-state="${esc(fixture.a.mode || "projected")}">${esc(fixture.a.score)}</i><small>${esc(fixture.a.status || "YET TO PLAY")}</small></span>
      </span>
      <span class="bx-slate-v" aria-hidden="true">v</span>
      <span class="bx-slate-side${fixture.b.up ? " is-up" : ""}">
        <span class="bx-slate-club">${teamPortrait({ team_name: fixture.b.name, identity: fixture.b.identity }, { className: "bx-team-mark" })}<b title="${esc(fixture.b.name)}">${esc(fixture.b.name)}</b></span><span class="bx-slate-score is-${esc(fixture.b.mode || "projected")}"><i data-live-key="slate:${esc(fixture.key || "matchup")}:${esc(fixture.b.id || "b")}" data-live-score="${esc(fixture.b.score)}" data-live-state="${esc(fixture.b.mode || "projected")}">${esc(fixture.b.score)}</i><small>${esc(fixture.b.status || "YET TO PLAY")}</small></span>
      </span>
    </li>`).join("");
  return `
    <div class="bx-slate">
      ${item.kicker ? `<span class="bx-kicker">${esc(item.kicker)}</span>` : ""}
      ${item.subtitle ? `<span class="bx-slate-note">${esc(item.subtitle)}</span>` : ""}
      <ul class="bx-slate-list">${rows}</ul>
    </div>`;
}

function champion(item) {
  /* One layout, two meanings. The Chip Eater borrows the champion's
     composition - big name, centred, kicker above - and passes a variant so
     the CSS can drop the ceremony. See chipEaterItem() in broadcast-deck.js. */
  const v = item.variant ? ` is-${esc(item.variant)}` : "";
  return `
    <div class="bx-champ${v}">
      <span class="bx-kicker">
        <svg class="ico-sm" aria-hidden="true"><use href="#${esc(item.icon || "i-trophy")}"></use></svg>
        ${esc(item.kicker)}
      </span>
      <strong class="bx-name">${esc(item.headline)}</strong>
      ${item.subtitle ? `<span class="bx-sub">${esc(item.subtitle)}</span>` : ""}
      ${chip(item)}
    </div>`;
}

function stat(item) {
  return `
    <div class="bx-stat">
      ${item.kicker ? `<span class="bx-kicker">${esc(item.kicker)}</span>` : ""}
      ${item.figure != null ? `<strong class="bx-figure">${esc(item.figure)}</strong>` : ""}
      <strong class="bx-statword">${esc(item.headline)}</strong>
      ${item.subtitle ? `<span class="bx-sub">${esc(item.subtitle)}</span>` : ""}
      ${chip(item)}
    </div>`;
}

function announcement(item) {
  return `
    <div class="bx-note">
      ${item.kicker ? `<span class="bx-kicker">${esc(item.kicker)}</span>` : ""}
      <strong class="bx-head">${esc(item.headline)}</strong>
      ${item.subtitle ? `<span class="bx-sub">${esc(item.subtitle)}</span>` : ""}
      ${item.body ? `<p class="bx-body">${esc(item.body)}</p>` : ""}
      ${/* NO <img> HERE. There is exactly one image system and it is
            backdrop(): an image is composed as the background of the slide,
            with a scrim, not stacked under the text at natural size. The
            tag that used to be here rendered a 512px-wide crest inside a
            420px stage the moment the old .bx-image rule was dropped. */""}
      ${chip(item)}
    </div>`;
}

function event(item) {
  return `
    <div class="bx-event">
      ${item.kicker ? `<span class="bx-kicker">${esc(item.kicker)}</span>` : ""}
      <strong class="bx-head">${esc(item.headline)}</strong>
      ${item.subtitle ? `<span class="bx-sub">${esc(item.subtitle)}</span>` : ""}
      ${item.body ? `<span class="bx-when-text">${esc(item.body)}</span>` : ""}
      ${chip(item)}
    </div>`;
}

function hero(item) {
  return `
    <div class="bx-hero">
      <span class="bx-kicker">${esc(item.kicker)}</span>
      <strong class="bx-name">${esc(item.headline)}</strong>
      ${item.subtitle ? `<span class="bx-sub">${esc(item.subtitle)}</span>` : ""}
    </div>`;
}

const TREATMENTS = { scoreboard, champion, stat, announcement, event, hero, slate, injuries: injurySlideMarkup };

/*
  THE PLATE A SLIDE SITS ON.

  Five backgrounds, and which decorations each one gets is decided HERE,
  once, rather than by five nearly-identical CSS blocks. Texture stays behind
  the story; decorative league logos never compete with the copy.
*/
function backdrop(item) {
  const bg = item.background || "default";
  const art = bg === "image" && item.image;
  const chipStamp = item.treatment === 'champion' && item.variant === 'chip';
  return `
    ${art ? `<img class="bx-art${Number(item.imageZoom) > 1 ? " is-framed" : ""}" src="${esc(item.image)}" alt="" draggable="false" decoding="async" style="${artworkStyle(item)}">
             <span class="bx-scrim"></span>` : ""}
    <span class="bx-fx bx-corners" aria-hidden="true">
      <span class="bx-weave"></span>
      ${chipStamp ? '<span class="bx-crest is-chip"></span>' : ''}
      <span class="bx-vignette"></span>
      <span class="bx-sweep"></span>
    </span>`;
}

/*
  A TEAM NAME GETS ONE LINE.

  "KLUTCH SPORTS GROUP" is nineteen characters against a 14ch headline, so it
  wrapped to three lines and read as three separate words stacked up. Wrapping
  is the wrong answer for a name: a name is one thing.

  The type shrinks instead. This cannot be done in CSS - clamp() scales with the
  VIEWPORT, and the thing that overflows here is the string, which CSS cannot
  measure. Two reflows, no loop: one pass computes the exact ratio, a second
  confirms it, because a smaller font-size can change which glyphs are used and
  the ratio is not perfectly linear.

  The floor matters as much as the fit. Below FIT_FLOOR a name has stopped being
  a headline, so wrapping comes BACK rather than being shrunk into a caption -
  a three-word team name on a narrow phone is a real case and unreadably small
  type would be a worse bug than the one being fixed.
*/
/*
  The slide's own headline, and nothing else. The scoreboard's side names are
  deliberately out: they sit in a flex column with no definite width, so there
  is no box to measure them against - see the note on avail below.
*/
const FIT_SELECTOR = ".bx-name, .bx-head";
const FIT_FLOOR = 17;      // px. Below this it is no longer a headline.
const FIT_SAFETY = 0.985;  // a hair under, so a rounding error cannot re-wrap.

/**
 * The font-size that makes `natural` fit `avail`, or null to stop trying.
 *
 * Pure, so the decision is testable without a layout engine: the DOM half
 * below only measures and writes.
 *
 * @param {number} current px, the size it is set at now
 * @param {number} natural px, how wide the text wants to be at that size
 * @param {number} avail   px, how wide it may be
 * @param {number} floor   px, the smallest headline worth having
 * @returns {number|null} a size to apply, or null for "let it wrap"
 */
export function fitSize(current, natural, avail, floor = FIT_FLOOR) {
  if (!(current > 0) || !(natural > 0) || !(avail > 0)) return null;
  if (natural <= avail) return null;               // already fits; nothing to do
  const wanted = current * (avail / natural) * FIT_SAFETY;
  return wanted < floor ? null : wanted;
}

/*
  Set INLINE, not with a class, and that is the whole reason the first attempt
  did not work. .bx-champ .bx-name caps the width at 14ch with two classes of
  specificity, so a one-class .bx-fit rule lost - the name kept wrapping AND
  measured as 14ch wide, which made it look like it already fitted. An inline
  style beats every selector in the file and cannot be out-specified later.
*/
const FIT_ON = { whiteSpace: "nowrap", maxWidth: "none" };
/*
  AND NOT text-wrap. Setting text-wrap:auto here looked like the tidy way to
  cancel the stylesheet's text-wrap:balance, and it silently undid the nowrap
  on the line above: text-wrap is a shorthand over text-wrap-mode, white-space
  is a shorthand over the same longhand, so the second declaration won and the
  element serialised back to `white-space: normal`. balance has nothing to
  balance on a single line, so there was never anything to cancel.
*/

/** Shrink every headline in `slide` until it sits on one line. */
function fitHeadlines(slide) {
  slide.querySelectorAll(FIT_SELECTOR).forEach((el) => {
    const off = () => {
      ["font-size", "white-space", "max-width"].forEach((k) => el.style.removeProperty(k));
    };
    off();
    // Home reserves space for the tallest slide. Keep its display scale and
    // wrap names instead of squeezing them into a single caption-sized line.
    if (slide.closest('[data-presentation="editorial"]')) return;
    Object.assign(el.style, FIT_ON);
    /* Two passes. The first gets it close from one measurement; the second
       exists because shrinking can change the width by a pixel or two. */
    for (let pass = 0; pass < 2; pass += 1) {
      /*
        Measure against a definite width: the slide, or its editorial column.

        .bx-champ is a content-sized grid. Setting nowrap on its child makes the
        child's max-content width the container's width too, so the container
        grows to fit whatever it was asked to hold - and reading clientWidth off
        it returns the inflated number. The first version did exactly that, and
        so believed a 366px name fitted a 267px box: it was comparing the string
        against itself.

        The slide is inset inside a fixed-size stage; an editorial copy column
        has an explicit percentage of that width. Neither can be pushed around
        by its contents. Its padding is
        the margin the design reserves, which is the whole point of measuring
        here - a name that overflows into the padding is the bug too, not just
        one that wraps.
      */
      const box = el.closest(".bx-editorial-copy, .bx-slide") || el.parentElement;
      const pad = getComputedStyle(box);
      const avail = box.clientWidth
        - (parseFloat(pad.paddingLeft) || 0)
        - (parseFloat(pad.paddingRight) || 0);
      /* With nowrap and no max-width the element's box IS its content width,
         so this is the real "how wide the string wants to be". */
      const natural = el.getBoundingClientRect().width;
      const current = parseFloat(getComputedStyle(el).fontSize) || 0;
      const next = fitSize(current, natural, avail);
      if (next == null) {
        /* Either it fits, or it never will above the floor. Too wide at this
           point means the floor was hit: hand wrapping back, because two
           readable lines beat one unreadable one. */
        if (natural > avail) off();
        return;
      }
      el.style.fontSize = `${next}px`;
    }
  });
}

/** One item as markup. An unknown treatment degrades to an announcement. */
function renderStoryItem(item, { editorial = false } = {}) {
  if (!item) return "";
  if (editorial && item.homeFeature) {
    const tag=item.href?'a':'section';
    return `<${tag} class="bx-slide bx-home-feature is-announcement"${item.href?` href="${esc(item.href)}"`:''}>
      <img class="bx-home-lights" src="assets/arcade-stadium.webp" width="1600" height="700" alt="" aria-hidden="true" decoding="async">
      <img class="bx-home-art" src="${DAILY_INK_ART.includes(item.art)?item.art:DAILY_INK_ART[0]}" width="1000" height="1000" alt="" fetchpriority="high">
      <span class="bx-home-shade" aria-hidden="true"></span>
      <span class="bx-home-week">${esc(item.kicker)}</span>
      <h2 class="bx-home-title">${esc(item.headline)}<span>${esc(item.subtitle)}</span></h2>
      ${item.body?`<p class="bx-sub">${esc(item.body)}</p>`:''}
      ${item.actionLabel?`<span class="bx-home-action">${esc(item.actionLabel)}<svg class="ico" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></span>`:''}
    </${tag}>`;
  }
  if(editorial&&item.treatment==='injuries')return `<section class="bx-slide bx-health-story is-injuries">${injurySlideMarkup(item)}</section>`;
  if(editorial&&item.treatment==='champion'){
    const chipEater=item.variant==='chip',art=chipEater?'assets/arcade-chip.webp':'assets/arcade-champion.webp';
    return `<a class="bx-slide bx-award-story bx-award-${chipEater?'chip':'champion'} is-champion" href="${esc(item.href||'#/history')}"><span class="bx-kicker"><svg class="ico-sm" aria-hidden="true"><use href="#${chipEater?'i-fire':'i-trophy'}"></use></svg>${esc(item.kicker)}</span><h2 class="bx-name bx-award-heading">${esc(item.headline)}</h2><div class="bx-award-copy">${item.subtitle?`<span class="bx-sub">${esc(item.subtitle)}</span>`:''}<strong class="bx-award-call">${chipEater?'Eat your fucking words.':'Talk your shit.'}</strong>${chip(item)}</div><span class="bx-editorial-illustration" aria-hidden="true"><span class="bx-editorial-subject"><img class="bx-editorial-portrait" src="${esc(art)}" alt="" decoding="async"></span></span><span class="bx-story-action">${chipEater?'The wall of shame':'The title ledger'} <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></span></a>`;
  }
  if(editorial&&item.kind==='season')return `<a class="bx-slide bx-season-story is-stat" href="${esc(item.href||'#/history')}"><span class="bx-kicker">${Number(item.figure)%10===0?'ANNIVERSARY SEASON':esc(item.kicker)}</span><div class="bx-season-lockup"><strong class="bx-season-number">${esc(item.figure)}</strong><h2 class="bx-head">${esc(item.headline)}</h2></div><div class="bx-season-years"><span>${esc(item.subtitle)}</span><i aria-hidden="true">${Array.from({length:Math.min(20,Math.max(1,Number(item.figure)||1))},()=>'<b></b>').join('')}</i></div><span class="bx-story-action">The league archive <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></span></a>`;
  if(editorial&&item.treatment==='stat'&&!['fact','record','trade'].includes(item.kind)){
    const percent=/^\d+(?:\.\d+)?%$/.test(String(item.figure)),value=percent?Math.max(0,Math.min(100,parseFloat(item.figure))):0;
    const metric=`<div class="bx-stat-metric${percent?' is-dial':''}">${percent?`<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53"/><circle cx="60" cy="60" r="53" pathLength="100" stroke-dasharray="${value} 100"/></svg>`:''}<strong class="bx-figure">${esc(item.figure??'—')}</strong>${item.figureLabel?`<small>${esc(item.figureLabel)}</small>`:''}</div>`;
    const results=item.kind==='league-story'&&item.sides?.length===2;
    const details=results?`<div class="bx-result-scores">${item.sides.map(side=>`<div${side.subject?' data-story-subject':''}><strong>${side.subject?`<span>${esc(side.name)}</span><small>${esc(side.subjectLabel)}</small>`:esc(side.name)}</strong><b>${esc(side.score)}</b></div>`).join('')}</div>`:item.subtitle?`<p class="bx-body">${esc(item.subtitle)}</p>`:'';
    const inner=`<span class="bx-kicker">${esc(item.kicker)}</span><div class="bx-stat-story-main">${metric}<h2 class="bx-head">${esc(item.headline)}</h2></div>${details}${results?'<span class="bx-story-action">View matchup <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></span>':chip(item)}`;
    const classes=`bx-slide bx-number-story is-stat${results?' bx-league-result':''}`;
    return item.href?`<a class="${classes}" href="${esc(item.href)}">${inner}</a>`:`<div class="${classes}">${inner}</div>`;
  }
  if (editorial && item.generator === 'nextMove' && item.scoutPlayer) {
    const player = item.scoutPlayer;
    return `<a class="bx-slide bx-scout-story is-announcement" href="${esc(item.href || '#/analyzer')}">
      <span class="bx-kicker">${esc(item.kicker)}</span>
      <h2 class="bx-head">${esc(item.headline)}</h2>
      <div class="bx-scout-target">${playerPortrait(player)}<div><small>${esc(item.subtitle)}</small><strong>${esc(player.name)}</strong><span>${esc([player.position, player.nflTeam || player.team].filter(Boolean).join(' · '))}</span></div></div>
      <p class="bx-body">${esc(item.body)}</p>
      <span class="bx-story-action">Review roster move <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></span>
    </a>`;
  }
  if (editorial && item.kind === 'trade' && item.tradeStory?.packages?.length) {
    const story = item.tradeStory, outcome = story.outcome;
    const headline = outcome?.displayGrade || outcome?.grade || (item.figure == null ? 'Not rated' : 'The trade receipt');
    return `<a class="bx-slide bx-trade-story is-stat" href="${esc(item.href || '#/trade')}">
      <span class="bx-kicker">${esc(item.kicker)}</span>
      <div class="bx-trade-heading"><h2 class="bx-head">${esc(headline)}</h2>${item.figure != null ? `<span class="bx-trade-balance">${esc(item.figure)}<small>${esc(story.balanceLabel||'value balance')}</small></span>` : ''}</div>
      <div class="bx-trade-sides" data-party-count="${story.packages.length}">${story.packages.map(pkg => `<div class="bx-trade-side">
        ${pkg.players?.[0] ? playerPortrait(pkg.players[0]) : ''}
        <div class="bx-trade-package-copy"><small>${esc(pkg.teamName)} sends</small><strong>${esc(pkg.players?.map(p => p.name).filter(Boolean).join(' + ') || 'Package details in receipt')}</strong></div>
      </div>`).join('')}</div>
      <span class="bx-story-action">Open trade receipt <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></span>
    </a>`;
  }
  if (editorial && ['fact', 'record'].includes(item.kind) && ['stat', 'announcement'].includes(item.treatment)) {
    const rivalry = item.storyKind === 'rivalry';
    const headline = broadcastRecordHeading(item);
    const value = item.figure == null ? '' : Number.isFinite(Number(item.figure)) ? Number(item.figure).toFixed(Number.isInteger(Number(item.figure)) ? 0 : 2) : String(item.figure);
    return `<a class="bx-slide bx-archive-story${rivalry ? ' bx-rivalry-story' : ''} is-${esc(item.treatment)}" href="${esc(item.href || '#/history')}">
      <div class="bx-story-copy"><span class="bx-kicker">${esc(item.kicker)}</span>
        <div class="bx-record-heading">${value ? `<strong class="bx-figure">${esc(value)}</strong>` : ''}<h2 class="bx-head">${esc(headline)}${rivalry && value ? '<small>meetings</small>' : ''}</h2></div>
        ${rivalry&&item.storyNames?.length===2?`<div class="bx-rivalry-pair"><strong>${esc(item.storyNames[0])}</strong><span>vs</span><strong>${esc(item.storyNames[1])}</strong></div>`:`<p class="bx-body">${esc(item.treatment === 'stat' ? item.subtitle : item.headline)}</p>`}
        ${rivalry && item.storySeries ? `<p class="bx-body">Series: ${esc(item.storySeries)}</p>` : ''}
        ${chip(item)}</div>
      <img class="bx-story-image" src="${esc(item.image || `assets/dfl-daily-${rivalry ? 'rivalry' : 'archive'}.webp`)}" alt="" decoding="async"${item.image ? ` style="${artworkStyle(item)}"` : ''}>
    </a>`;
  }
  if(editorial&&item.treatment==='event'){
    return `<a class="bx-slide bx-calendar-story is-event" href="${esc(item.href||'#/calendar')}"><div class="bx-story-copy">${event(item)}</div><img class="bx-story-image" src="assets/dfl-daily-archive.webp" alt="" decoding="async"><span class="bx-story-action">League calendar <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></span></a>`;
  }
  if (editorial && item.treatment === 'announcement' && !item.image) {
    const content = `<div class="bx-story-copy">${announcement(item)}</div><img class="bx-story-image" src="assets/dfl-daily-headline.webp" alt="" decoding="async">`;
    return item.href ? `<a class="bx-slide bx-news-story is-announcement" href="${esc(item.href)}">${content}</a>` : `<div class="bx-slide bx-news-story is-announcement">${content}</div>`;
  }
  const draw = TREATMENTS[item.treatment] || announcement;
  const illustratedChampion = editorial && item.treatment === "champion";
  const media = editorial
    ? !illustratedChampion && item.background === "image" && item.image
      ? `<img class="bx-editorial-art" src="${esc(item.image)}" alt="" decoding="async" style="${artworkStyle(item)}">`
      : ""
    : backdrop(item);
  const copy = draw(item, { editorial });
  const illustrated = illustratedChampion;
  const artKind = item.variant === "chip" ? "chip" : "champion";
  const art = artKind === "chip" ? "assets/arcade-chip.webp" : item.image || "assets/arcade-champion.webp";
  const inner = illustrated
    ? `<span class="bx-editorial-illustration" aria-hidden="true"><span class="bx-editorial-subject"><img class="bx-editorial-portrait" src="${esc(art)}" alt="" decoding="async"></span></span><div class="bx-editorial-copy">${copy}</div>`
    : media + copy;
  const cls = `bx-slide${illustrated ? ` bx-with-crest bx-art-${artKind}` : ""} is-${esc(item.treatment)} bx-bg-${esc(item.background || "default")} bx-logo-${esc(item.logo || "default")}`;
  /* The whole slide is the link when the item has somewhere to go, so it
     works on a tap, a click, a keyboard and a screen reader without any
     gesture handling. The swipe handler cancels the click when the tap
     turned out to be a drag - see startStage(). */
  return item.href
    ? `<a class="${cls}" href="${esc(editorial && item.treatment === "slate" ? "#/clubhouse?tab=matchups" : item.href)}">${inner}</a>`
    : `<div class="${cls}">${inner}</div>`;
}

export function renderItem(item, options = {}) {
 if(options.wide&&!item?.homeFeature)return renderBroadcastBrief(item);
 const html=renderStoryItem(item,options);
 return options.editorial&&!item?.homeFeature?html.replace('class="bx-slide','class="bx-slide bx-story-edition'):html;
}

/**
 * Draw the stage.
 *
 * Renders deck[0] and the controls. Nothing moves until startStage() is
 * called on the resulting element, so the markup is safe to build on the
 * server-ish path (a template string) and safe to re-render.
 *
 * aria-live="off" IS LOAD-BEARING. #view may be embedded in a live region, so without
 * this every slide change would be read aloud, forever, over whatever the
 * user was actually trying to listen to. A rotating billboard is decorative
 * motion, not an announcement. The dots carry the state for anyone
 * navigating by keyboard, and each slide's link text says where it goes.
 */
export function renderStage(deck, { editorial = false, wide = false } = {}) {
  const items = deck || [];
  const first = items[0];
  /* The station ident. OUTSIDE the layer on purpose: it belongs to the
     stage rather than to a slide, so it does not re-animate on every
     rotation - a logo that flickers back in every six seconds is the
     thing that makes a broadcast package look cheap. */
  return `
    <section class="bx-stage" data-bx-stage data-bx-count="${items.length}"${editorial ? ' data-presentation="editorial"' : ''}${wide?' data-bx-format="wide" data-bx-package="ink"':''}>
      ${editorial ? '<span class="bx-editorial-label">League broadcast</span>'+(!wide?'<span class="bx-page-count" aria-hidden="true">1 of '+items.length+'</span>':'') : '<span class="bx-ident" aria-hidden="true">DFL<i>HQ</i></span>'}
      <div class="bx-layer" data-bx-layer aria-live="off" aria-atomic="true">${renderItem(first, { editorial,wide })}</div>
      ${items.length > 1 ? (wide?'':arrows(editorial)) + controls(items,0,wide) : ""}
    </section>`;
}

/*
  PREVIOUS AND NEXT. Always present and always focusable, because swipe
  must never be the only way to move - a desktop user with no touchscreen
  and a keyboard user both need a control they can actually reach. CSS
  fades them up on hover where hover exists; on touch they simply stay.
*/
function arrows(editorial = false, wide = false) {
  return `
    <button type="button" class="bx-arrow bx-prev" data-bx-step="-1" aria-label="Previous slide">
      <svg class="ico-sm" aria-hidden="true"><use href="${editorial ? '#home-ui-chevron-left' : '#i-chev-left'}"></use></svg>
      ${wide?'<span>Previous</span>':''}
    </button>
    <button type="button" class="bx-arrow bx-next" data-bx-step="1" aria-label="Next slide">
      ${wide?'<span>Next</span>':''}<svg class="ico-sm" aria-hidden="true"><use href="${wide ? '#home-ui-arrow-right' : editorial ? '#home-ui-chevron-right' : '#i-chev-right'}"></use></svg>
    </button>`;
}

function controls(items, current = 0, wide = false) {
  /* One pause button and one segment per slide. The segments are real
     buttons, so the whole thing is reachable with a keyboard and needs no
     gestures. */
  const dots = items.map((it, i) => `
    <button type="button" class="bx-dot${i === current ? " on" : ""}" data-bx-go="${i}"
      aria-label="Show item ${i + 1} of ${items.length}${wide?': '+esc(it.headline||it.kicker||'Story'):''}"${i === current ? ' aria-current="true"' : ""}>${wide?'<span>'+String(i+1)+'</span>':''}</button>`).join("");
  /* The button's accessible name is the ACTION, and there is deliberately no
     aria-pressed. A toggle that changes both its label and its pressed state
     announces itself as "Play, toggle button, pressed", which is a riddle.
     One or the other: this one names what happens if you press it. */
  return `
    <div class="bx-controls" data-bx-controls>
      ${wide?`<span class="bx-edition-progress" aria-hidden="true" style="--bx-progress:${(current+1)/items.length}"><span></span></span>${arrows(true,true)}<details class="bx-story-picker"><summary aria-label="Choose a broadcast story"><span class="bx-page-count">${current+1} / ${items.length}</span></summary><div class="bx-dots">${dots}</div></details>`:''}
      <button type="button" class="bx-pause" data-bx-pause aria-label="Pause the broadcast">
        <svg class="ico-sm bx-i-pause" aria-hidden="true"><use href="#i-pause"></use></svg>
        <svg class="ico-sm bx-i-play" aria-hidden="true"><use href="#i-play"></use></svg>
      </button>
      ${wide?'':`<div class="bx-dots">${dots}</div>`}
    </div>`;
}

/* =====================================================================
   THE ROTATION ENGINE

   setTimeout, not CSS animation and not requestAnimationFrame.

   tokens.css zeroes animation-duration globally under
   prefers-reduced-motion, so a CSS-driven rotation would fire all its
   iterations instantly for exactly the users who asked for less movement.
   The clock therefore lives in JS, where reduced motion is a decision
   rather than an accident. rAF is wrong too: it is a paint clock, it does
   not run in a background tab, and this needs a wall clock.

   WCAG 2.2.2 (Pause, Stop, Hide) applies: this moves by itself, for more
   than five seconds, and it is not essential. So there is a real pause
   button, and it latches - a user who pauses stays paused.

   On top of that the stage pauses itself whenever attention is clearly
   elsewhere or clearly here:

     tab hidden      nobody is looking, and a phone should not burn battery
     pointer over    you are reading it, or about to tap it
     focus inside    you are on it with a keyboard; moving the target is cruel

   Those are SOFT pauses held in a Set of reasons. They resume on their own.
   The button's pause does not, which is the whole difference between the
   two and why they are not the same flag.
   ===================================================================== */

/* The dwell an item without one gets. Written once rather than twice as a bare
   6000 - the two copies had already drifted from the DWELL table in
   broadcast-deck.js, so a change there did not reach a slide that arrived
   without a dwell. */
export const DWELL_FALLBACK = 3000;

/* How long an outgoing slide is kept in the layer before it is dropped, as a
   backstop for a transitionend that never fires. Must outlast the longest
   half of the cross-fade in css/stage.css (transform, 480ms). */
const LEAVE_MS = 600;

/* Backstop for the entrance when requestAnimationFrame is not running (a
   hidden or occluded page). Long enough that the two frames win under normal
   conditions, short enough that a stranded slide is never visible as one. */
const ENTER_MS = 60;

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/*
  THE TWO DECISIONS THE AUTOPLAY BUG LIVED IN, pulled out so they can be tested
  without a browser.

  They were four lines inside startStage()'s closure, which meant the only way to
  check them was to drive a real stage - and a real stage refuses to rotate when
  document.hidden is true, which it is in any headless or backgrounded pane. So
  the bug that killed autoplay for every user was, in practice, unobservable in
  a test. Now it is arithmetic.
*/

/** Selector for the stage's own controls: arrows, dots, pause. */
export const STAGE_CONTROL = "[data-bx-step],[data-bx-go],[data-bx-pause],.bx-story-picker>summary";

/**
 * Should focus on this element pause the rotation?
 *
 * The pause exists so a keyboard user READING a slide is not yanked to the next
 * one. Focus landing on a NAV CONTROL is the opposite - somebody driving - and
 * treating it as reading is what latched the pause forever: clicking an arrow
 * focuses that arrow, focusout only fires when focus leaves the stage, and the
 * button you just pressed is inside the stage.
 */
export function focusShouldPause(el) {
  if (!el) return false;
  return !el.closest?.(STAGE_CONTROL);
}

/**
 * Is the deck allowed to advance on its own right now?
 *
 * One expression, four inputs, no DOM. `softSize` is the number of soft pauses
 * held - hover, focus, hidden, offscreen - and any one stops the clock.
 */
export function shouldRun({ dead = false, userPaused = false, softSize = 0, count = 0 } = {}) {
  return !dead && !userPaused && softSize === 0 && count > 1;
}

/* The active card may survive while the rest of the deck changes. Treat its
   complete rendered data as the identity check so adding another card does
   not replay this card's entrance animation. */
export function sameStageItem(a, b) {
  return Boolean(a && b) && JSON.stringify(a) === JSON.stringify(b);
}

/** Live data goes stale fastest, so a live deck re-checks itself. */
const LIVE_POLL_MS = 15000;

/**
 * Bring a rendered stage to life.
 *
 * @param {Element} root     the [data-bx-stage] element
 * @param {Array}   deck     the deck it was rendered from
 * @param {object}  opts
 * @param {Function} [opts.refresh]  async () => newDeck, called every 15s
 *                                   while the visible deck has a live item
 * @returns {{stop: Function, update: Function}} stop() MUST be called when
 *          the page is left, or the timer outlives the DOM it draws into.
 */
export function startStage(root, deck, { refresh } = {}) {
  let items = (deck || []).slice();
  let i = 0;
  let timer = null;
  let poll = null;
  let userPaused = reduced();   // reduced motion starts still, not broken
  let artPaused = false;        // only an explicit Pause stops the idle poses
  const soft = new Set();
  let dead = false;
  let inViewport = false;
  let visuallyVisible = false;
  let nearViewport = true;
  let visibilityFrame = 0;
  let readingStarted = false;
  let refreshing = false;
  if (!inViewport) soft.add('offscreen');
  if (document.hidden) soft.add('hidden');

  const layer = root.querySelector("[data-bx-layer]");
  const arcade=createArcadeBroadcast(root);
  const salute=()=>{if(artPaused||soft.has('gesture')||soft.has('picker'))arcade.clear();else arcade.show(layer?.querySelector('.bx-slide:not(.bx-leaving):not(.bx-preview)'));};
  const editorial = root.dataset.presentation === "editorial",wide=root.dataset.bxFormat==='wide';
  const finishedKey='dfl.broadcast.finished-edition';let editionFinished=false;
  if(wide){try{editionFinished=sessionStorage.getItem(finishedKey)===broadcastEditionKey(items)}catch{}if(editionFinished)userPaused=true}

  const warmedArtwork=new Set();let artworkTimer=null;
  function warmNextArtwork(){
    clearTimeout(artworkTimer);
    if(!wide||dead||items.length<2||document.hidden||navigator.connection?.saveData)return;
    artworkTimer=setTimeout(()=>{
      if(dead||document.hidden||!nearViewport)return;
      const template=document.createElement('template');template.innerHTML=renderItem(items[(i+1)%items.length],{editorial,wide});
      for(const node of template.content.querySelectorAll('img[src^="assets/broadcast-"]')){
        const src=node.getAttribute('src');if(warmedArtwork.has(src))continue;warmedArtwork.add(src);
        const image=new Image();image.decoding='async';image.src=src;image.decode?.().catch(()=>{});
      }
    },200);
  }

  let layoutFrame = 0;
  let layoutKey = "";
  let deckHeight = 0;
  function contentHeight(slide) {
    const style = getComputedStyle(slide);
    if (slide.classList.contains('bx-award-story')) {
      // The stamp and illustration share one row. Counting both child heights
      // would reserve that row twice and leave a large empty carousel.
      const rows=style.gridTemplateRows.split(' ').map(value=>parseFloat(value)||0);
      return rows.reduce((sum,height)=>sum+height,0)+Math.max(0,rows.length-1)*(parseFloat(style.rowGap)||0)
        +(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0)
        +(parseFloat(style.top)||0)+(parseFloat(style.bottom)||0)+2;
    }
    // Narrow champion layouts flatten the copy into the slide's grid. Measure
    // the actual grid extent, including its illustration, rather than a
    // display:contents wrapper with no box.
    if (slide.matches('.bx-art-champion,.bx-art-chip') && getComputedStyle(slide.querySelector('.bx-editorial-copy')).display === 'contents') {
      const top = slide.getBoundingClientRect().top;
      const bottom = Math.max(top, ...[...slide.querySelectorAll('.bx-champ > *, .bx-editorial-illustration')].map(el => el.getBoundingClientRect().bottom));
      return bottom - top + (parseFloat(style.top) || 0) + (parseFloat(style.bottom) || 0) + 2;
    }
    const children = [...slide.children].filter(el => !['absolute', 'fixed'].includes(getComputedStyle(el).position));
    return children.reduce((height, el) => {
      const childStyle = getComputedStyle(el);
      return height + Math.max(el.offsetHeight, el.scrollHeight) + (parseFloat(childStyle.marginTop) || 0) + (parseFloat(childStyle.marginBottom) || 0);
    }, 0) + Math.max(0, children.length - 1) * (parseFloat(style.rowGap) || 0)
      + (parseFloat(style.top) || 0) + (parseFloat(style.bottom) || 0)
      + (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0) + 2;
  }
  function measureLayout() {
    layoutFrame = 0;
    if (dead || !layer) return;
    const slide = [...layer.children].find(el => !el.classList.contains("bx-leaving"));
    if (!slide) return;
    fitHeadlines(slide);
    if(wide){
      // Enlarged type reflows into more rows; reserve the same room for every
      // story so long award names never clip or move the surrounding Home.
      const scale=Math.max(1,parseFloat(getComputedStyle(document.documentElement).fontSize)/16);
      const preferred=Number(getComputedStyle(root).getPropertyValue('--bx-wide-height'))||Math.min(260,root.clientWidth/2.5+(items.length>1?44:8));
      const base=Math.ceil(Math.max(items.length>1?196:172,preferred)*scale+64*(scale-1));
      root.toggleAttribute('data-bx-large-text',scale>1.05);
      const key=`wide:${root.clientWidth}:${scale}:${preferred}:${JSON.stringify(items)}`;
      if(key!==layoutKey){
        // Reserve exceptional wrapping once for the edition. Rotation must
        // never clip a real team name or move the content below the stage.
        root.style.height=`${base}px`;
        const probe=document.createElement('div');probe.inert=true;probe.setAttribute('aria-hidden','true');
        probe.style.cssText='position:absolute;inset:0;visibility:hidden;pointer-events:none';
        const template=document.createElement('template');template.innerHTML=items.map(item=>renderItem(item,{editorial:true,wide:true})).join('');
        for(const image of template.content.querySelectorAll('img')){image.removeAttribute('src');image.removeAttribute('srcset');}
        probe.append(template.content);root.append(probe);deckHeight=base;
        try{
          for(const candidate of probe.querySelectorAll('.bx-brief,.bx-home-feature')){
            const box=candidate.getBoundingClientRect(),flow=[...candidate.children].filter(node=>!['absolute','fixed'].includes(getComputedStyle(node).position));
            const bottom=Math.max(box.top,...flow.map(node=>node.getBoundingClientRect().bottom));
            // The story's bottom padding is reserved for the transport. A
            // headline can fit the outer box yet still overlap those controls.
            const safeBottom=box.bottom-(parseFloat(getComputedStyle(candidate).paddingBottom)||0);
            deckHeight=Math.max(deckHeight,base+Math.max(0,bottom-safeBottom+2));
          }
        }finally{probe.remove();}
        layoutKey=key;
      }
      const height=Math.ceil(deckHeight);
      if(root.style.height!==`${height}px`)root.style.height=`${height}px`;
      const pickerHeight=`${Math.max(44,height-50)}px`;
      if(root.style.getPropertyValue('--bx-picker-height')!==pickerHeight)root.style.setProperty('--bx-picker-height',pickerHeight);
      const dot=root.querySelector('[aria-current="true"]'),dots=dot?.parentElement;
      // Keep the active segment visible when a large edition needs a rail.
      // Only the rail moves; scrollIntoView would also move the Home page.
      if(dot&&dots&&dots.scrollWidth>dots.clientWidth)dots.scrollLeft=dot.offsetLeft-dots.offsetLeft-dots.clientWidth/2+dot.offsetWidth/2;
      return;
    }
    if (!editorial) return;
    const min = parseFloat(getComputedStyle(root).getPropertyValue("--bx-min-height"));
    if (!min) return;
    const key = `${root.clientWidth}:${min}:${getComputedStyle(document.documentElement).fontSize}:${JSON.stringify(items)}`;
    if (key !== layoutKey) {
      // Reserve the tallest card once per deck/width, so rotation never moves
      // GameDay. Measure real markup at its actual width without exposing a
      // second set of links or announcing hidden content to screen readers.
      const probe = document.createElement("div");
      probe.setAttribute("aria-hidden", "true");
      probe.inert = true;
      probe.style.cssText = "position:absolute;inset:0;visibility:hidden;pointer-events:none";
      root.append(probe);
      deckHeight = min;
      try {
        // Insert every overlaid candidate together so measuring them does not
        // force a fresh page layout after each separate innerHTML replacement.
        const template=document.createElement('template');
        template.innerHTML = items.map(item => renderItem(item, { editorial: true })).join('');
        // Templates are inert. Remove image sources before connecting the
        // measurement cards so hidden slides cannot download their artwork.
        for(const image of template.content.querySelectorAll('img')){
          image.removeAttribute('src');image.removeAttribute('srcset');
        }
        probe.append(template.content);
        for (const candidate of probe.children) {
          fitHeadlines(candidate);
          deckHeight = Math.max(deckHeight, contentHeight(candidate));
        }
      } finally { probe.remove(); }
      layoutKey = key;
    }
    const height = Math.ceil(deckHeight);
    if (root.style.height !== `${height}px`) root.style.height = `${height}px`;
    const dot = root.querySelector('[aria-current="true"]');
    const dots = dot?.parentElement;
    if (dot && dots && dots.scrollWidth > dots.clientWidth) dots.scrollLeft = dot.offsetLeft - dots.clientWidth / 2 + dot.offsetWidth / 2;
  }
  const fitLayout=()=>updateStableContent(root,measureLayout);
  const scheduleLayout = () => { if (!dead && !layoutFrame) layoutFrame = requestAnimationFrame(fitLayout); };
  const resize = typeof ResizeObserver === "function" ? new ResizeObserver(scheduleLayout) : null;
  resize?.observe(root);
  // A text-size change can leave a fixed-height stage's box unchanged. A rem
  // probe observes typography itself, so accessibility reflow gets measured.
  const textSizeProbe=wide?document.createElement('span'):null;
  if(textSizeProbe){textSizeProbe.setAttribute('aria-hidden','true');textSizeProbe.style.cssText='position:absolute;width:1rem;height:1rem;visibility:hidden;pointer-events:none';root.append(textSizeProbe);resize?.observe(textSizeProbe)}
  document.fonts?.ready.then(() => { layoutKey = ""; scheduleLayout(); });
  /* Looked up on demand, never cached: the controls are re-rendered whenever
     the deck length changes, so a captured reference would go stale and the
     button would stop working. Click handling is delegated on root for the
     same reason. */
  const pauseBtn = () => root.querySelector("[data-bx-pause]");
  const running = () => shouldRun({ dead, userPaused, softSize: soft.size, count: items.length });

  function clear() { if (timer) { clearTimeout(timer); timer = null; } }

  function arm() {
    clear();
    if (!running()) return;
    const dwell = items[i]?.dwell || DWELL_FALLBACK;
    timer = setTimeout(() => {if(wide&&i===items.length-1){editionFinished=true;try{sessionStorage.setItem(finishedKey,broadcastEditionKey(items))}catch{}setPaused(true);return}go(i + 1);}, dwell);
  }

  function paint(drag = null) {
    if (!layer) return;
    arcade.clear();
    warmNextArtwork();
    if (!drag) restoreDrag(false);
    /*
      A CROSS-FADE, NOT A REPLACEMENT.

      This used to set layer.innerHTML, which destroyed the outgoing slide in
      the same frame the incoming one appeared: only half a transition, so the
      old content blinked out and the new one faded in over nothing. The
      retired Home dashboard overlapped its panels - the outgoing one travelled
      and faded WHILE the incoming one arrived - and that overlap is the part
      that reads as expensive.

      So the old slide stays in the layer for the length of the transition,
      marked .bx-leaving, and is removed on transitionend. .bx-slide is
      already position:absolute;inset:0, so the two simply stack. Any slide
      still leaving from an earlier swap is dropped immediately rather than
      queued - a fast double-tap on the arrows should land on the newest
      slide, not play a backlog.
    */
    for (const stale of layer.querySelectorAll(".bx-leaving")) stale.remove();
    const outgoing = layer.querySelector('.bx-slide:not(.bx-preview)');
    if (!drag) layer.insertAdjacentHTML("beforeend", renderItem(items[i], { editorial: root.dataset.presentation === "editorial",wide }));
    const slide = drag?.preview || layer.lastElementChild;
    slide?.classList.remove('bx-preview');
    slide?.removeAttribute('inert');
    slide?.removeAttribute('aria-hidden');
    if (outgoing && outgoing !== slide) {
      // A caught entrance stays frozen under the finger until the outgoing
      // card leaves. Removing its animation class here would snap its art.
      if(!drag||!outgoing.matches('.bx-brief'))outgoing.classList.remove('bx-in');
      outgoing.classList.remove('bx-enter');
      outgoing.classList.add("bx-leaving");outgoing.setAttribute("aria-hidden","true");outgoing.setAttribute("inert","");
      /* transitionend is the truth, but it never fires when the tab is
         hidden or the user asked for reduced motion - so a timer backs it
         up and whichever lands first wins. */
      let done = false;
      const drop = () => { if (done) return; done = true; outgoing.remove(); };
      if (!drag) outgoing.addEventListener("transitionend", drop, { once: true });
      setTimeout(drop, LEAVE_MS);
      if (drag) settleSlide(outgoing, drag.offset, -drag.direction * drag.width, drop,drag.velocity);
    }
    if (drag && slide) {
      fitHeadlines(slide); scheduleLayout();
      settleSlide(slide, drag.offset + drag.direction * drag.width, 0,salute,drag.velocity);
    } else if (slide) {
      /* BEFORE bx-enter, so the measurement happens on a slide that is in the
         document but not yet animating - a mid-animation scale() would make
         getBoundingClientRect() report the wrong width. */
      fitHeadlines(slide);
      scheduleLayout();
      if(!wide||!reduced()&&document.documentElement.dataset.uiMotion!=='off')slide.classList.add('bx-enter');
      /* Commit the entrance state before anything can release it. .bx-enter
         carries transition:none, so this reflow makes opacity 0 and the 28px
         offset the element's actual current values rather than a target it is
         still animating towards. */
      void slide.offsetWidth;
      /*
        RELEASED BY WHICHEVER COMES FIRST, two frames or a timer.

        Two frames is the correct signal - the first commits bx-enter's
        opacity and offset, the second releases them, and a bare 20ms
        setTimeout can land inside the same frame on a 120Hz display and skip
        the transition entirely. But rAF does not run at all while the page is
        hidden or the surface is occluded, and a slide left holding bx-enter
        is a slide at opacity 0. So the timer backs it up: rAF wins in the
        normal case, the timer guarantees the slide is never stranded
        invisible.
      */
      let entered = false;
      const enter = () => {
        if (dead || entered || !slide.isConnected || slide.matches('.bx-leaving,.bx-preview')) return;
        entered = true;
        slide.classList.remove("bx-enter");
        if(wide&&slide.matches('.bx-brief.bx-dragging'))return;
        /* bx-in drives the staggered entrance - kicker, then headline,
           then detail. Added AFTER the element is in the document so the
           animations actually run; added as a class rather than left on
           the markup so a repaint of the same slide replays it. */
        if(!wide||!slide.matches('.bx-brief')||!reduced()&&document.documentElement.dataset.uiMotion!=='off')slide.classList.add('bx-in');
        salute();
      };
      requestAnimationFrame(() => requestAnimationFrame(enter));
      setTimeout(enter, ENTER_MS);
    }
    /* The light plate needs light-plate controls, and the controls are not
       inside the slide, so the stage carries the flag. */
    root.classList.toggle("bx-on-light", (items[i]?.background || "") === "light");
    /* The progress fill is CSS, but only this side knows how long the
       current slide gets - dwell is per treatment and per slide. Handing
       it over as a custom property keeps the animation declarative while
       the clock stays here, which is the same split as everywhere else. */
    const ms = items[i]?.dwell || DWELL_FALLBACK;
    const pageCount = root.querySelector('.bx-page-count');
    if (pageCount) pageCount.textContent = `${i + 1}${wide?' / ':' of '}${items.length}`;
    root.querySelector('.bx-edition-progress')?.style.setProperty('--bx-progress',String((i+1)/items.length));
    root.querySelectorAll("[data-bx-go]").forEach((d) => {
      const on = Number(d.dataset.bxGo) === i;
      d.classList.toggle("on", on);
      if (on) { d.style.setProperty("--bx-dwell", `${ms}ms`); d.setAttribute("aria-current", "true"); }
      else { d.style.removeProperty("--bx-dwell"); d.removeAttribute("aria-current"); }
    });
  }

  function go(next, drag = null) {
    if (dead || !items.length) return;
    root.dataset.bxDirection = next < i ? 'back' : 'forward';
    i = ((next % items.length) + items.length) % items.length;
    paint(drag);
    arm();
  }

  // Release completed fills so later live-data patches cannot replay an
  // arrival. Paused offscreen/gesture sequences retain their exact frame.
  const onStoryAnimation=event=>{
    if(!/^bx-(?:onair-|story-)/.test(event.animationName))return;
    const slide=event.target.closest?.('.bx-brief.bx-in');
    if(!wide||!slide||slide.matches('.bx-dragging'))return;
    const unfinished=slide.getAnimations({subtree:true}).some(a=>/^bx-(?:onair-|story-)/.test(a.animationName||'')&&['running','paused','pending'].includes(a.playState));
    if(!unfinished)slide.classList.remove('bx-in');
  };
  layer?.addEventListener('animationend',onStoryAnimation);
  layer?.addEventListener('animationcancel',onStoryAnimation);
  const storyMedia=matchMedia('(prefers-reduced-motion: reduce)');
  const settleStoryMotion=()=>{
    if(!wide||!storyMedia.matches&&document.documentElement.dataset.uiMotion!=='off')return;
    for(const slide of layer?.querySelectorAll('.bx-brief')||[])slide.classList.remove('bx-in','bx-enter');
    if(storyMedia.matches)setPaused(true);
  };
  storyMedia.addEventListener('change',settleStoryMotion);
  window.addEventListener('dfl:ui-motion-change',settleStoryMotion);

  /* Every place that can put a fresh button in the DOM calls this, so the
     glyph and the accessible name can never disagree with the state. The
     first cut set them only in setPaused(), and a rebuild after phase 2 then
     showed a play triangle labelled "Pause the broadcast". */
  function paintButton() {
    const btn = pauseBtn();
    if (!btn) return;
    btn.setAttribute("aria-label", userPaused ? "Play the broadcast" : "Pause the broadcast");
    btn.classList.toggle("is-paused", userPaused);
  }

  /* The progress fill reads this class. It has to reflect BOTH kinds of
     pause: a bar that keeps crawling while the stage is held still under
     the cursor is a progress bar that lies about when the next slide is
     coming. */
  function markStill() {
    root.classList.toggle("is-paused", userPaused || soft.size > 0);
    root.toggleAttribute('data-bx-visible',visuallyVisible&&!document.hidden);
    if(visuallyVisible&&!document.hidden)salute();else arcade.clear();
  }

  function setPaused(on) {
    userPaused = on;
    paintButton();
    markStill();
    if (on) clear(); else arm();
  }

  function softPause(reason, on) {
    if (on) soft.add(reason); else soft.delete(reason);
    markStill();
    if (soft.size) clear(); else arm();
  }

  // ------------------------------------------------------------- listeners

  /*
    MANUAL NAVIGATION DOES NOT STOP THE BROADCAST.

    The first cut latched pause whenever you chose a slide, on the theory
    that the thing you asked for should not slide away. In practice that
    meant one arrow press killed the rotation for the rest of the visit
    and the front page went still without ever saying why. Choosing a
    slide now RESETS the dwell - you get the full 5-7 seconds from the
    moment you arrive - and then the deck carries on. The pause button is
    the thing that stops it, and it is still one tap away.
  */
  const step = (delta) => {
    /*
      Driving the deck is the opposite of reading it, so any pause that only
      meant "somebody is looking at this" comes off. The pause BUTTON is
      untouched - that is a decision, not an inference.

      softPause() rather than soft.delete(): the set is only half the state.
      markStill() paints `is-paused` and arm() restarts the clock, and deleting
      from the set behind their backs left the stage advancing while still
      wearing its paused styling. Never touch `soft` directly.
    */
    softPause("focus", false);
    go(i + delta);                                     // go() re-arms
  };

  const onClick = (e) => {
    if (e.target.closest("[data-bx-pause]")) {const replay=wide&&userPaused&&i===items.length-1;editionFinished=false;artPaused=!userPaused;setPaused(!userPaused);if(replay)go(0);return;}
    const arrow = e.target.closest("[data-bx-step]");
    if (arrow) { step(Number(arrow.dataset.bxStep)); return; }
    const dot = e.target.closest("[data-bx-go]");
    if (!dot) return;
    const picker=dot.closest('.bx-story-picker');
    if(picker){picker.open=false;picker.querySelector('summary').focus({preventScroll:true});}
    go(Number(dot.dataset.bxGo));
  };

  /*
    KEYBOARD. Bound to the stage, not the document, so the arrow keys only
    mean "change slide" while focus is actually inside the broadcast -
    hijacking them page-wide would break scrolling with the keyboard.
  */
  const onKey = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const picker=root.querySelector('.bx-story-picker[open]');
    if(e.key==='Escape'&&picker){e.preventDefault();picker.open=false;picker.querySelector('summary').focus({preventScroll:true});return;}
    if(picker)return;
    if (e.key === "ArrowLeft")  { e.preventDefault(); step(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  };
  const onVis = () => { softPause("hidden", document.hidden); requestVisibility(); armPoll(); };
  // A sliver below the fold is not a read. Start a full dwell only once
  // most of the card (or the usable viewport on short screens) is visible.
  // Fixed navigation and the collapsed score strip do not count as space.
  function checkVisibility() {
    visibilityFrame = 0;
    if (dead) return;
    let top = scrollChromeBottom();
    const dock = document.querySelector('.home-score-dock:not([hidden]):not([inert])');
    if (dock) top = Math.max(top, dock.getBoundingClientRect().bottom);
    const nav = innerWidth < 900 ? document.querySelector('#tabbar')?.getBoundingClientRect() : null;
    const bottom = nav?.height ? Math.min(innerHeight, nav.top) : innerHeight;
    const box = root.getBoundingClientRect();
    const visible = Math.max(0, Math.min(box.bottom, bottom) - Math.max(box.top, top));
    // Entrance visibility is independent of the later first-read dwell gate.
    // A card low in the viewport must not sit at its faded entrance keyframe.
    visuallyVisible = visible > 0 && bottom > top;
    root.toggleAttribute('data-bx-visible',visuallyVisible&&!document.hidden);
    if(visuallyVisible&&!document.hidden)salute();else arcade.clear();
    const enoughVisible = box.height > 0 && bottom > top && visible >= .75 * Math.min(box.height, bottom - top);
    // On Home, leave the opener alone while attention is still on GameDay
    // above it. The first read starts as the card reaches the upper third.
    const readable = enoughVisible && (readingStarted || box.top <= top + .35 * (bottom - top));
    if (readable) readingStarted = true;
    if (readable === inViewport) return;
    inViewport = readable;
    softPause('offscreen', !inViewport);
    armPoll();
  }
  const requestVisibility = () => {
    if (!dead && !visibilityFrame) visibilityFrame = requestAnimationFrame(checkVisibility);
  };
  const scheduleVisibility = () => { if(nearViewport&&!document.hidden)requestVisibility(); };
  const intersection = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(entries=>{nearViewport=entries.some(entry=>entry.isIntersecting);requestVisibility();}, { threshold: [0, .25, .5, .75, 1] }) : null;
  intersection?.observe(root);
  window.addEventListener('scroll', scheduleVisibility, { passive: true });
  window.addEventListener('resize', scheduleVisibility);
  scheduleVisibility();
  /* =====================================================================
     THE TWO LATCHES THAT KILLED AUTOPLAY AFTER ONE ARROW PRESS.

     Both soft pauses were correct in intent and unreleasable in practice, and
     between them "use the arrow once and the deck never moves again" was
     guaranteed on every device.

     1. FOCUS. Clicking an arrow FOCUSES that arrow. focusin fired,
        softPause("focus") went on, and focusout only clears it when focus
        leaves the stage entirely - which it never does, because the button you
        just pressed is inside the stage. So the pause latched for the rest of
        the visit.

        The pause exists so a keyboard user reading a slide is not yanked to the
        next one. Focus landing on a NAV CONTROL is not that: it is somebody
        driving, and the comment above step() already says manual navigation
        must not stop the broadcast. So the controls are excluded and focus
        inside the slide content still pauses.

     2. HOVER, on touch. pointerenter fires on a tap, and pointerleave often
        does not fire until the pointer goes somewhere else - so tapping the
        arrow on a phone latched "hover" with nothing to release it. Hover is a
        mouse idea; it is now a mouse-only pause, and a touch tap that did
        somehow set it is released on pointerup.
  ===================================================================== */
  const onEnter = (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    softPause("hover", true);
  };
  const onLeave = () => softPause("hover", false);
  const onFocusIn = (e) => {
    if (!focusShouldPause(e.target)) return;
    softPause("focus", true);
  };
  const onFocusOut = (e) => {
    if (!root.contains(e.relatedTarget)) {
      softPause("focus", false);
      const picker=root.querySelector('.bx-story-picker[open]');if(picker)picker.open=false;
    }
  };
  const onPickerToggle=e=>{if(e.target.matches('.bx-story-picker')){softPause('picker',e.target.open);if(!e.target.open&&pendingDeck&&!swipe.tracking&&!settling.size){const next=pendingDeck;pendingDeck=null;update(next)}}};

  /* =====================================================================
     SWIPE. Pointer events, no library, about thirty lines.

     THE TRAP THIS AVOIDS: the slide is an <a>. A horizontal drag that
     ends on a link fires a click, so without the guard below every swipe
     would also navigate to whatever the slide pointed at. `swiped` is set
     the moment the gesture passes the threshold and is consumed by a
     capture-phase click listener, which is the only place that can stop
     the click before the anchor sees it.

     THE OTHER TRAP: deciding too early. The direction is not judged until
     the finger has moved 12px, because the first few pixels of a vertical
     scroll are frequently a pixel or two sideways. Below that, nothing
     happens and the page scrolls normally - which is the behaviour that
     matters most, since scrolling past the stage is the common gesture
     and changing slides is the rare one.

     CSS does the rest: touch-action:pan-y on the stage means the browser
     keeps vertical scrolling and hands us horizontal movement, so there
     is no preventDefault() on touchmove and no scroll jank.
  ===================================================================== */
  let pendingDeck = null, dragFrame = 0, dragging = null;
  const settling = new Map();
  const cleanSlide = slide => {
    slide.style.removeProperty('transform'); slide.style.removeProperty('opacity');slide.style.removeProperty('--bx-drag-depth-x');
    slide.classList.remove('bx-dragging');
  };
  const settleSlide = (slide, from, to, done = () => {},velocity=0) => {
    const duration=broadcastSettleDuration(to-from,velocity),art=slide.querySelector('.bx-home-art,.bx-editorial-illustration,.bx-story-image'),depth=parseFloat(slide.style.getPropertyValue('--bx-drag-depth-x'))||0,y=getComputedStyle(root).getPropertyValue('--bx-depth-y')||'0px';
    slide.style.setProperty('--bx-drag-depth-x','0px');
    if(art&&depth)animateUi(art,[{transform:`translate3d(${depth}px,${y},0)`},{transform:`translate3d(0,${y},0)`}],{duration,easing:'cubic-bezier(.2,.8,.2,1)'});
    slide.classList.add('bx-dragging');
    slide.style.opacity = '1'; slide.style.transform = `translate3d(${to}px,0,0)`;
    const animation = animateUi(slide, [{transform:`translate3d(${from}px,0,0)`},{transform:`translate3d(${to}px,0,0)`}], {duration,easing:'cubic-bezier(.2,.8,.2,1)'});
    if (!animation) { cleanSlide(slide); done(); return; }
    settling.set(slide, animation);
    const finish = () => {
      if (settling.get(slide) !== animation) return;
      settling.delete(slide); cleanSlide(slide); done();
      if (!settling.size && pendingDeck && !swipe.tracking) {
        const next=pendingDeck; pendingDeck=null; update(next);
      }
    };
    animation.finished.then(finish,finish);
  };
  const restoreDrag = settle => {
    cancelAnimationFrame(dragFrame); dragFrame=0;
    if (dragging) {
      const drag=dragging; dragging=null;
      if (settle) {
        const transform=getComputedStyle(drag.current).transform;
        drag.offset=transform==='none'?0:new DOMMatrixReadOnly(transform).m41;
        settleSlide(drag.current,drag.offset,0,salute,drag.velocity);
        if(drag.preview)settleSlide(drag.preview,drag.offset+drag.direction*drag.width,drag.direction*drag.width,()=>drag.preview.remove(),drag.velocity);
      } else { cleanSlide(drag.current); drag.preview?.remove(); }
    }
    if (!settle) {
      for(const [slide] of settling) { cancelUiMotion(slide); cleanSlide(slide); if(slide.matches('.bx-leaving,.bx-preview'))slide.remove(); }
      settling.clear();
    }
  };
  const swipe = mountHorizontalSwipe(root, {
    allowMouse:true, min:44, flickVelocity:.45, exclude:'button,input,select,textarea,summary,[contenteditable]',
    onStart() {
      const current=layer?.querySelector('.bx-slide:not(.bx-leaving):not(.bx-preview)');
      const transform=current&&settling.has(current)?getComputedStyle(current).transform:'none';
      const origin=transform==='none'?0:new DOMMatrixReadOnly(transform).m41;
      const art=current?.querySelector('.bx-home-art,.bx-editorial-illustration,.bx-story-image'),artTransform=art&&getComputedStyle(art).transform,originDepth=artTransform&&artTransform!=='none'?new DOMMatrixReadOnly(artTransform).m41:0;
      restoreDrag(false); softPause('gesture',true);
      // Catch an unfinished settle where it is, rather than snapping it home.
      if(current&&Math.abs(origin)>.1) {
        current.classList.add('bx-dragging'); current.style.transform=`translate3d(${origin}px,0,0)`;
        dragging={current,preview:null,direction:0,width:root.clientWidth,offset:origin,origin,originDepth};
      }
    },
    onMove({dx}) {
      if (reduced() || document.documentElement.dataset.uiMotion === 'off' || !layer || items.length<2) return;
      if (!dragging) {
        for(const stale of layer.querySelectorAll('.bx-leaving'))stale.remove();
        const current=layer.querySelector('.bx-slide');
        if(!current)return;
        current.classList.remove('bx-enter');
        if(!wide||!current.matches('.bx-brief'))current.classList.remove('bx-in');
        current.classList.add('bx-dragging');
        dragging={current,preview:null,direction:0,width:root.clientWidth,offset:0,origin:0};
      }
      const direction=dx<0?1:-1;
      if(direction!==dragging.direction) {
        dragging.preview?.remove();
        const index=((i+direction)%items.length+items.length)%items.length;
        layer.insertAdjacentHTML('beforeend',renderItem(items[index],{editorial,wide}));
        dragging.preview=layer.lastElementChild; dragging.direction=direction;
        dragging.preview.classList.add('bx-preview','bx-dragging');
        dragging.preview.setAttribute('inert',''); dragging.preview.setAttribute('aria-hidden','true');
        fitHeadlines(dragging.preview);
      }
      dragging.offset=Math.max(-dragging.width,Math.min(dragging.width,dx+dragging.origin));
      if (!dragFrame) dragFrame=requestAnimationFrame(()=>{
        dragFrame=0;if(!dragging)return;
        dragging.current.style.transform=`translate3d(${dragging.offset}px,0,0)`;
        dragging.current.style.setProperty('--bx-drag-depth-x',`${Math.max(-12,Math.min(12,(dragging.originDepth||0)+broadcastArtworkOffset(dx)))}px`);
        dragging.preview.style.setProperty('--bx-drag-depth-x',`${broadcastArtworkOffset(dragging.offset+dragging.direction*dragging.width)}px`);
        dragging.preview.style.transform=`translate3d(${dragging.offset+dragging.direction*dragging.width}px,0,0)`;
      });
    },
    onEnd({dx,valid,velocity}) {
      if(dragging)dragging.velocity=velocity;
      if (dead) { restoreDrag(false); pendingDeck=null; return; }
      cancelAnimationFrame(dragFrame); dragFrame=0;
      if(valid && dragging) {
        const drag=dragging; dragging=null;
        // Continue from the displayed frame rather than resetting to zero.
        const transform=getComputedStyle(drag.current).transform;
        drag.offset=transform==='none'?0:new DOMMatrixReadOnly(transform).m41;
        go(i+drag.direction,drag);
      } else { restoreDrag(true); if(valid)step(dx<0?1:-1); }
      if (pendingDeck && !settling.size) { const next=pendingDeck; pendingDeck=null; update(next); }
      softPause('gesture',false);
    },
  });
  const onUpAlways = e => { if (e.pointerType && e.pointerType !== 'mouse') softPause('hover',false); };
  root.addEventListener('pointerup',onUpAlways);
  root.addEventListener("keydown", onKey);
  /* Long-press on the stage should not raise the iOS selection sheet or a
     desktop context menu. This is an accident guard, not a security one -
     the page is still copyable everywhere it should be. */
  const onMenu = (e) => e.preventDefault();
  root.addEventListener("contextmenu", onMenu);
  const onDragStart = (e) => e.preventDefault();
  root.addEventListener("dragstart", onDragStart);

  root.addEventListener("click", onClick);
  root.addEventListener("pointerenter", onEnter);
  root.addEventListener("pointerleave", onLeave);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("focusout", onFocusOut);
  root.addEventListener('toggle',onPickerToggle,true);
  document.addEventListener("visibilitychange", onVis);

  // ----------------------------------------------------------- live refresh

  /**
   * Replace the deck without yanking the screen out from under the reader.
   * The current item is looked up by id in the new deck and kept if it is
   * still there, so a poll that changes nothing changes nothing.
   */
  function update(next) {
    if (dead) return;
    if (swipe.tracking || settling.size || root.querySelector('.bx-story-picker[open]')) { pendingDeck = next; return; }
    const fresh = (next || []).slice();
    if (!fresh.length) return;
    const currentItem = items[i];
    const currentId = items[i]?.id??items[i]?.key;
    const same = wide?broadcastEditionKey(fresh)===broadcastEditionKey(items):fresh.length===items.length&&fresh.every((it,n)=>sameStageItem(it,items[n]));
    if(wide&&editionFinished&&!same){editionFinished=false;userPaused=reduced();paintButton()}
    items = fresh;
    scheduleLayout();
    if (same) return;                       // nothing moved; leave the DOM alone
    warmNextArtwork();
    const found = fresh.findIndex((it) => currentId!=null?(it.id??it.key)===currentId:sameStageItem(it,currentItem));
    const currentUnchanged = found >= 0 && sameStageItem(currentItem, fresh[found]);
    i = found >= 0 ? found : wide?Math.min(i,fresh.length-1):0;
    rebuildDots();
    /* Adding or reordering OTHER cards must not replay the active slide's
       entrance. That was the home-page shutter during async startup. */
    if (!currentUnchanged) {
      const slide=layer.querySelector('.bx-slide:not(.bx-leaving):not(.bx-preview)');
      if(wide&&found>=0&&slide){
        // A score or story correction updates the card already being read.
        // Keep its element, focus and images; entrance motion belongs to paging.
        const template=document.createElement('template');template.innerHTML=renderItem(items[i],{editorial,wide});
        const freshSlide=template.content.firstElementChild;
        if(slide.classList.contains('bx-in'))freshSlide.classList.add('bx-in');
        if(slide.classList.contains('bx-enter'))freshSlide.classList.add('bx-enter');
        if(slide.tagName===freshSlide.tagName){
          for(const attr of [...slide.attributes])if(!freshSlide.hasAttribute(attr.name))slide.removeAttribute(attr.name);
          for(const attr of freshSlide.attributes)if(slide.getAttribute(attr.name)!==attr.value)slide.setAttribute(attr.name,attr.value);
          patchGameDay(slide,freshSlide.innerHTML);fitHeadlines(slide);
          root.classList.toggle('bx-on-light',(items[i]?.background||'')==='light');
        }else paint();
      }else paint();
    }
    arm();
  }

  function rebuildDots() {
    root.dataset.bxCount=String(items.length);
    const pageCount = root.querySelector('.bx-page-count');
    if (pageCount) pageCount.textContent = `${i + 1}${wide?' / ':' of '}${items.length}`;
    const wrap = root.querySelector("[data-bx-controls]");
    // A refreshed edition replaces the picker. Its old open state must not
    // leave the new controls permanently paused after live enrichment.
    soft.delete('picker');
    if (items.length < 2) {
      wrap?.remove();
      root.querySelectorAll("[data-bx-step]").forEach((a) => a.remove());
      clear();
      return;
    }
    /* A one-item deck renders no controls, and phase 2 usually turns it into
       an eight-item one, so this has to be able to create them as well as
       replace them - arrows included, or a deck that grew would rotate with
       no way to step through it. */
    if (wrap) {const template=document.createElement('template');template.innerHTML=controls(items,i,wide);patchGameDay(wrap,template.content.firstElementChild.innerHTML);}
    else root.insertAdjacentHTML("beforeend", controls(items, i, wide));
    if (!root.querySelector("[data-bx-step]")) root.insertAdjacentHTML("beforeend", arrows(editorial));
    paintButton();
  }

  function armPoll() {
    if (!refresh) return;
    const live = !dead && inViewport && !document.hidden && items.some((it) => it.temporal === "live");
    if (!live) { if (poll) { clearInterval(poll); poll = null; } return; }
    if (poll) return;
    poll = setInterval(async () => {
      if (dead || !inViewport || document.hidden || refreshing) return;
      refreshing = true;
      try { const next = await refresh(); if (!dead) update(next); }
      catch (err) { if (!dead) console.warn("broadcast: refresh failed", err); }
      finally { refreshing = false; armPoll(); }
    }, LIVE_POLL_MS);
  }

  paint();
  arm();
  armPoll();
  paintButton();          // reduced motion starts paused; say so on the button
  markStill();            // the progress bar also waits for the first real view

  return {
    update(next) { update(next); armPoll(); },
    suspend(reason, on = true) { softPause(reason, on); },
    stop() {
      dead = true;arcade.stop();clearTimeout(artworkTimer);
      swipe.stop(); restoreDrag(false); pendingDeck=null;
      if(wide)for(const slide of layer?.querySelectorAll('.bx-brief')||[]){slide.classList.remove('bx-in','bx-enter');for(const animation of slide.getAnimations({subtree:true}))animation.cancel()}
      layer?.removeEventListener('animationend',onStoryAnimation);
      layer?.removeEventListener('animationcancel',onStoryAnimation);
      storyMedia.removeEventListener('change',settleStoryMotion);
      window.removeEventListener('dfl:ui-motion-change',settleStoryMotion);
      cancelAnimationFrame(layoutFrame);
      resize?.disconnect();textSizeProbe?.remove();
      intersection?.disconnect();
      cancelAnimationFrame(visibilityFrame);
      window.removeEventListener('scroll', scheduleVisibility);
      window.removeEventListener('resize', scheduleVisibility);
      clear();
      if (poll) { clearInterval(poll); poll = null; }
      root.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
      root.removeEventListener("contextmenu", onMenu);
      root.removeEventListener("dragstart", onDragStart);
      root.removeEventListener("pointerup", onUpAlways);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
      root.removeEventListener('toggle',onPickerToggle,true);
      document.removeEventListener("visibilitychange", onVis);
    },
  };
}
