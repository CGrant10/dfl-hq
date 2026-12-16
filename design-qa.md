# Actual football sprite actions · 1.649.0

The prior broadcast idle owner translated, rotated and scaled most illustrations.
Those whole-image poses are replaced by four redrawn poses per illustration,
played in four-to-six-step cycles. Quarterbacks throw, runners pump their free
arm, defenders throw guarded punches, champions lift the trophy, Chip Eater
flames change silhouette, rivals fist bump, record pages turn, microphones pulse
and the championship ring catches moving glints. The original static art remains
available while the matching pose atlas loads or if it cannot load.

Small page sprites use six-frame quarterback throws, full-body running legs,
cloth flag ripples and a drawn coin spin. The old two-cell sideline/bench controller
was replaced with the existing shared idle scheduler for ordinary page headers.
Trades stays free of the removed referee/mascot figure; no Clubhouse VS decoration
returns. Canvases are decorative, non-interactive and keep their viewport fixed.
Only source atlas cells change; no scale, rotate, translate or text layout is
animated by these idle owners. Saved uniforms and race results are untouched.

The scheduler starts once artwork is ready without a deliberate idle delay. It
pauses for interactions, offscreen/hidden surfaces, More, dialogs, reduced motion
and Motion Off, and releases late-load listeners and canvases on teardown. One
small page actor and the active broadcast illustration have independent owners;
frames run at 120–220ms intervals. Four versioned transparent WebP atlases total
2,040,730 bytes, are shared/cached and add no API requests. Production bundle
remains 97 modules, startup 3 / Home 4.

Validation: full suite 348 files / 2,959 tests, focused final sprite/stage tests,
build, name/type/theme/version checks. Production-controller captures exercise
Light/Dark at 320/390/430px and 200% text; pixel hashes verify distinct drawings,
text/viewport rectangles stay fixed, swipe cancellation/revisit, pause, More,
reduced motion and cleanup work. Initial movement is measured from artwork
readiness, separating asset download/decode from an idle timer. All nine broadcast
illustration mappings and the personalized Arena idle renderer are covered.
Read-only compiled current-data Home, Clubhouse, Trades, Book, Keepers and Profile
checks pass in both themes without overflow or browser errors. Evidence and logs:
`/workspace/dfl-sprite-motion-1649/`. Asset generation used the existing DFL art as
references; the generated originals are retained in `/workspace/generated_images/`.

Hosted CI initially exposed a pre-existing review-fixture error before screen
rendering: the extracted Home renderer was not passed `fantasySeasonPhase`.
The fixture dependency is now supplied and `node tools/render-home-review.mjs`
generates successfully. Hosted database jobs separately failed while pulling
Postgres containers; database schemas and migrations are outside this change.
Local full-suite, fixture and compiled-app evidence above passed. Hosted review
checks are not being represented as fully green.

---

# Season calendar · 1.648.0

DFL uses one shared, cached season context across the dashboard, broadcast,
Clubhouse, Book, roster/weekly advice, trade filters, player cards, archive and
keeper decisions. NFL `season_type` separates fantasy weeks from preseason and
NFL postseason week-number resets. Week 11–14 emphasizes the playoff push;
15/16/17 remains first round/semifinals/championship; Week 18 and January use
verified final results. Unknown source data never creates fantasy Week 1.

Home swaps inactive matchup/weekly advice for a compact season desk, changes its
edition/tab/tool emphasis and daily league banter. Draft status comes from the
current Sleeper draft; no date or winner is invented. Clubhouse opens an archived
completed week outside competition. Trade settings retain their options while
weekly horizons wait for active football. Weekly lineup/quiz requests do not run
against Week 0/1 in the offseason. Player cards label inactive periods explicitly.
Keeper advice and new boards use the upcoming decision year, retain older boards,
and restore explicit Back choices. The anniversary count follows the football
season through January. Saved trade packages, accepted lines, settlement rules,
official-result verification, NFL live and year-round tools are preserved.

Calendar requests share in-flight/cache work, retain verified facts on transient
failure, recheck on route entry/visible return and use a five-minute visible-tab
check. Hidden/offline tabs do no calendar polling. There are no migrations,
league data writes, notification sends or external-service costs.

Validation: 347 test files / 2,942 tests passed, with subsequent focused keeper,
calendar and Book boundary tests passing. Typecheck, names, themes, version
consistency and production build pass. Bundle: 97 modules; startup 3 / Home 4.
`tools/capture-season-calendar.py` exercised 832 assertions using production Home
controllers, model, broadcast and CSS at 320/390/430px, Light/Dark and 100/200%
text, including every phase and return to active competition. Screenshots were
visually reviewed. Read-only compiled current-data checks covered Home,
Clubhouse, Trade, Book, Playoffs and Keepers in both themes without overflow or
browser errors. Separate compiled preseason and January NFL-state fixtures cover
inactive advice, archive defaults, disabled weekly trade horizons, Book archives,
keeper-year defaults and archive trivia. These fixtures do not simulate live
future league results. Evidence: `/workspace/dfl-season-lifecycle-1648/`.

---

# Trade workspace reading and spacing · 1.638.0

The user requested a cleaner, consistent trade analyzer with better spacing and
readability. This pass keeps every option, search tier, protection, editor and
routing function. Valuation, offer generation, counteroffers and league data
calculations are unchanged.

## Changes

- Standardized the search flow around teams, player targets, Filters and offers.
  You send is on the left and You get on the right throughout the search and
  offer cards. Existing native selectors and player pickers remain in place.
- Filters have one quiet warm surface and a regular field grid: goal/timeframe,
  send/get counts, then package capacity/protected players. DOM and keyboard
  order follow the visual order. All settings stay visible; only the existing
  multi-team section starts folded. Exclusions and reset remain directly usable.
- Fields become one column for enlarged text. Position choices reflow to two
  columns and their preset buttons leave the absolute overlay, avoiding overlap.
- Offers have consistent spacing, equal-width player packages, readable labels,
  real full-name titles, explicit ellipses for long names and a predictable
  Analyze / Compare / Save / More row. Details remain native and lazy-rendered.
  Desktop can show two cards across; enlarged-text packages stack when needed.
- Removed duplicated receiving-column and manual-analyzer insets. Both sides
  now get the same reading width. Manual team names stay on one line with the
  full name in their title. Existing score, status and semantic colors remain.
- Preserved the existing `offer-finish` container name alongside the new reading
  container, keeping its enlarged-text header rules intact. No motion loops or
  scroll effects were introduced.

## Evidence

`/workspace/dfl-trade-reading-1638/` contains before and after captures, logs and
read-only review data. Screenshots were opened and inspected for normal Light
filters, enlarged Dark filters, compact offers, manual analysis in both themes,
and the actual compiled Dark setup / Light generated offers.

- Before: existing control/protection review passed 116 checks. The fields used
  different widths and player-target order differed from the generated cards.
- Full test suite: 339 files / 2,854 tests passed. Final related trade suite:
  50 files / 416 tests passed after the markup changes.
- Final filter/protection review: 116 checks passed, including all visible
  options, native focus preservation, exclusions per roster, all three offer
  tiers, package sizes, two-way position filters, reset, schedule retry,
  multi-team destinations, enlarged text and route cleanup.
- Offer reading review: 112 checks passed at 320/390/768px, both themes; native
  disclosure motion, reversal, keyboard, lazy lineups, retained cards, Back to
  the exact offer, motion off, reduced motion and enlarged text.
- Manual analysis/editing: 100 checks passed at 320/390px in Light/Dark. Names
  now have real reading space; equal columns and aligned totals, contrast,
  replacement/Cancel, Undo, enlarged text, three-team destinations and leaving
  during a swap all passed. This also fixes the old narrow-name browser check.
- Final offer board: 152 checks passed, including Compare, Save, edited-offer
  analysis, player cards, reset, three-team replacements, 200% header reflow,
  stacked packages and reduced-motion behavior. A regression check caught the
  replaced container name; retaining both names restored the expected rules.
- Actual compiled Trade page: Light/Dark at 320/390px, top/middle/bottom: four
  route/theme/width cases with no detected edge or control-content violations
  and no browser exceptions. Data reads used guarded connections; fixture
  account/league writes were blocked.
- Theme, release, type and name checks passed; production build remains
  96 modules with 3 startup / 4 Home modules. Authored-source whitespace check
  passed. Generated vendor/template literals are not rewritten after hashing.

The review fixture now imports the existing successful-action helper used by
production; this changes the test boundary, not account or league behavior.

## Limits

Mobile reviews use Chromium viewport emulation, not physical Safari/Android.
Intentional long-name ellipsis preserves the user's one-line preference; full
names remain in accessible labels/titles and player cards. No expert values,
injury assumptions, counteroffer math or notification behavior changed here.


## 1.639.0 · App clarity review

Five reviewed paths: Home's daily view; Clubhouse matchups; trade search;
Sportsbook/Pick’em; Team Analyzer plus More. Current-run before/after evidence
and numbered findings: `/workspace/dfl-app-clarity-1639/review.md`.

- Home hides the generic next-action placeholder until actual advice exists.
  Fresh advice updates preserve a focused link.
- Clubhouse keeps starters, weekly stats and scoring targets visible; breakdown
  and rivalry/conversation are named native sections. Duplicate destination
  links were removed, with their destinations still in primary navigation/More.
- Trades retain positions, goal and protection in view. Size & timeframe shows
  selected counts, maximum and horizon, and opens all exact sizing controls.
  Protected picks, exclusions on both sides and multi-team routes are intact.
- Analyzer has four report entry points. Evidence links open all necessary
  ancestors; no report data or valuation logic was removed.
- Sportsbook retains all current matchups and collapsed early lines. Optional
  reference reports and Pick’em standings are grouped; commissioner rulings
  stay outside the reference section.
- More prioritizes five direct league routes and groups occasional tools,
  preserves every destination and keeps Wall last. Native summaries now belong
  to the focus trap; closed links remain outside it. New report IDs allow Back
  restoration. Deliberately saved disclosure choices remain preferences.

Validation: 2,854 unit tests; 128 trade-control browser checks; 56 compiled
core-flow assertions plus More keyboard loops; 40 router/Back checks; isolated Sportsbook pick, slip, claim/retry and reduced-motion checks
with 12 mobile layouts. Captured sixteen routes in both themes at 390px and
core routes at 320/390px and 200% text. Theme, release, type, name, source
whitespace and production bundle checks pass. Bundle stays at 96 modules,
3 startup / 4 Home. Review scripts block remote mutations.

Limits: Chromium viewport emulation, not physical mobile or assistive technology.
Secondary-route samples do not verify every action or live-game situation.
Real wager/trade/account writes were not exercised. Values, notifications,
league settings and broadcast layouts are unchanged by this release.


## 1.640.0 · Image freshness and retired-cache cleanup

Images previously shared the shell's cached-first response path. A background
refresh could update storage while the rendered card kept old pixels. Images
now have a separate release-scoped cache and validate the browser HTTP entry
before the first display. Recently checked images are reused for 60 seconds
when requested again; there is no polling interval. Explicit reload/no-cache/
no-store requests bypass that reuse. Identical in-flight requests are shared.

Old DFL release caches are retired on activation and again before optional
warming, which catches caches recreated by a retired worker. Image fallback
uses only the current release's caches and exact URL, including its query.
Sleeper JSON/data caches and browser preferences are preserved. Signed URLs
and credentials are unchanged; no timestamp query is added to media URLs.

The image cache targets 192 variants with batched eviction. Storage failure
still permits network display. Transient upstream errors/HTML retain the
current valid offline copy; 404/410 removals clear it. Trusted opaque avatar
responses can work offline without being returned to CORS fetches. Unknown
opaque/private/no-store responses are not persisted by the image cache.

Validation: 2,872 unit tests, 63 targeted worker/update/offline tests, actual old/new worker browser
upgrade with a deliberately fresh-but-outdated HTTP image entry, current-image
offline use, retired external-cache rejection, and preservation of seeded
Sleeper data/preferences. The real updater handoff passes Light/Dark and 200%
text checks with zero stale UI frames. Current compiled Home/Trades/Book
screens were inspected in both themes to ground the follow-up UI suggestions.

Evidence: `/workspace/dfl-image-freshness-1640/`. Browser tests use isolated
local data and Chromium. Physical installed Safari/Android remain unverified.
No front-end layout, artwork, theme palette, trade valuation or league data
was changed by this release.


## 1.641.0 · Compact trade setup and clearer score/report states

Trading as and Trade with share a row when space permits, with full-tile native
selects and real profile images. Multi-team and saved Targets share a utility
row. All essential filters, both-sided position controls, protected players,
package limits and multi-team destinations remain available. Target search,
adding/removing, saved counts and keyboard focus are preserved. The market link
uses an SVG arrow so the arcade font does not leave a missing-glyph box.

Home labels the score pair once: Projected, Live, In progress or Final. Missing
pregame projections use a placeholder; verified live/final zero scores remain
0.00. Forecasts must match the week, season and both owners with set lineups.
Earned points take precedence over stale pregame status. Failed refreshes retain
verified scores, and successful Retry returns focus to the matchup. At larger
text sizes, teams align and Open Clubhouse becomes a separate touch row. Home
section links wrap rather than squeeze their labels.

The expanded Analyzer report removes duplicate team identity/overall-grade
blocks, report headings and nested frames. Findings, evidence links, forecast
inputs, all odds and favourite teams remain. Start/Sit names stay on one line;
long favourite names truncate accessibly while percentages remain visible.

Validation: 2,875 unit tests; 68 focused follow-up tests; 144 trade-control
browser assertions; 28 actual Home-controller score-state browser assertions.
Compiled Home/Trades/Analyzer flows were reviewed in Light/Dark at 320/390px
and at 200% text, including disclosure/evidence links, Targets keyboard search,
position filters, exclusions, package/reset and multi-team destination controls.
Theme/release/type/name/source-whitespace and production bundle checks pass.
Bundle remains 96 modules, 3 startup / 4 Home. Broadcast source, styling, artwork,
trade valuation and notifications are unchanged.

Evidence: `/workspace/dfl-daily-details-1641/`. Browser tests use Chromium mobile
emulation and block remote mutations; physical devices and assistive technology
are unverified. Current-data screens are samples, not coverage of every live
league situation.


## 1.642.0 · Sportsbook referee removal

Sportsbook no longer mounts the small idle sideline/referee sprite beside
headings. Panel feedback and other pages retain their existing behavior; the
shared sprite asset remains available for those pages. No betting, valuation,
settlement, notification, layout, palette or broadcast changes.

Validation: production build and release/theme/type/name/whitespace checks pass.
Current-data compiled Sportsbook checked in Light/Dark at 390px with no page
errors or detected edge/control overflow. Confirmed the cabinet system remains
mounted with zero heading sprites, Book reference disclosure and browser Back
restoration, Pick'em standings, and More keyboard/focus behavior. Remote writes
blocked. Evidence: `/workspace/dfl-sportsbook-directions-1642/`. Chromium
emulation only; physical devices and assistive technology unverified.

Sportsbook redesign images are proposals for selection, not implemented in this
release.


## 1.643.0 · Classic sportsbook odds board and paper slip

Source visual truth: `/workspace/generated_images/exec-d5ba4632-d6f2-4e3a-8bf1-e25b309d1157.png`
(selected first displayed result from the paper-slip variation set).
Implementation: `/workspace/dfl-sportsbook-odds-board-1643/release390/390-dark-sportsbook-selected.png`.
Viewport 390 × 844 CSS px, deviceScaleFactor 1. Source 852 × 1846 raster pixels,
normalized to 390 × 844 for comparison. State: Fantasy, Week 14, Deadly selected,
paper slip visible. Live values/avatars are used rather than frozen mock data.

Full-view comparison: `/workspace/dfl-sportsbook-odds-board-1643/comparison-release.png`.
Focused comparisons: `comparison-release-prices.png` and
`comparison-release-paper.png` in the same evidence directory, both containing
source and implementation together. Also reviewed Light/Dark at 320/390px,
200% text, and isolated 320/390/430px interaction captures.

**Findings and comparison history**

- [P2, resolved] At 320px / 200% text, the title's min-content width pushed the
  claim/account past the edge. Bounded container-aware title sizing and a stacked
  account keep the controls readable and tappable. Evidence: first failure
  `flows/light-320-claim-failure.png`; post-fix `flows-final/` claim-large captures
  and twelve passing claim geometry/hit-target checks.
- [P2, resolved] Older global border removal erased fixture grouping from the
  chosen odds-board composition. Restored one muted theme baseline per pair,
  without adding per-team lines. Compare `comparison-first.png` with
  `comparison-release.png` and the focused prices comparison.
- No actionable P0/P1/P2 findings remain in the reviewed states.

**Required fidelity surfaces**

- Fonts/typography: local Bungee headings and paper label; Chakra Petch names,
  controls and tabular prices. Single-line accessible names retain full titles.
  Compact 13px board names follow the app's reading scale; enlarged text reflows.
- Spacing/layout: numbered fixture groups, aligned forecast/odds columns, quiet
  paired separators, left-aligned week and adjacent arrow controls. Actual price
  targets remain at least 44px tall, making rows roomier than the generated mock.
- Colors/tokens: Medicine Wheel Light/Dark and legacy aliases retained. Gold
  prices in Dark and deep red in Light; selected prices use the appropriate
  theme contrast pair. The paper surface has fixed dark readable ink and a red
  review action. Existing shared header/navigation stay consistent across pages.
- Image quality: real DFL/member identities reused. Generated alpha paper and
  warm-light assets are raster WebP, not CSS approximations of artwork. Nine-slice
  paper edges retain their notches/perforation when the ticket grows. Original
  image assets remain in `/workspace/generated_images/`. New deployed artwork
  totals about 158KB and loads with Sportsbook; no new font request.
- Copy/content: no concept names, taglines or explanatory filler added. Actual
  bankroll, outcomes, live prices, refreshed forecasts and open/locked states
  remain authoritative. Every league fixture remains visible by default; Early
  lines stay collapsed. Clear and freshness controls are preserved.

**Interactions and verification**

2,875 unit tests passed; 115 focused Sportsbook/page/theme tests also passed.
Compiled current-data workflows exercise paper review, stake updates, close/focus
restoration, clearing, measured slip space, Book reference/Back, Pick'em standings
and More keyboard focus. Isolated actual-page tests cover twelve mobile board/
Pick'em layouts, claim retry/single-flight/late-route protection, reduced motion,
rapid tab switching, 200% text and no remote writes. No detected page errors,
horizontal overflow or control-content edge violations in the final samples.
Quote patches target the numeric span, preserving the selected check icon. The
slip reserve uses a cleaned-up ResizeObserver with graceful unavailability fallback.
Build: 96 modules, 3 startup / 4 Home. Theme/release/type/name/source-whitespace
checks pass. Broadcast, trade valuation, market calculations and settlements
were not changed.

**Follow-up polish / limits**

Physical installed Safari/Android and assistive technology are unverified.
Current-data captures are samples, not every league/feed state. Venue ambience
is intentionally restricted to this page; shared navigation was not restyled.

Final 320px compact-ticket refinement verified in `compact320/`: both themes retain a single-row paper dock with no detected overflow; enlarged-text reflow is unchanged.

final result: passed


## 1.644.0 · Core decision and player-card refinement

Trade offers keep complete You send/You get packages and expose profile-team
lineup and depth impact directly in their native disclosure summary. Balance
is explicitly labeled; neutral zero impact stays neutral and missing estimates
remain a dash. Selected-window lineup impact is retained, with multi-team views
using the first team's perspective. No valuation, eligibility, package search,
position filters, protection rules or routing mathematics changed.

Automatic data refreshes keep the existing offer/portrait nodes while a new
search runs. A failed worker leaves labeled previous results visible with stale
trade actions disabled; Retry restores fresh actionable offers. Filter/profile
changes continue to clear mismatched results. Retained tier listeners are
idempotent. A production-handler browser test injects worker failure only after
an automatic source-data refresh and verifies retention, safety and recovery.

Player cards add a recent PPR reference using up to three available completed
appearances with known positive GP. Byes/DNPs and live/current incomplete weeks
are excluded; actual zero scores count. Corrections update the displayed
reference, while historical game selection remains intact. Injury status and
availability stay visible; the full report uses the existing finite disclosure
controller. The photo still arrives first; the panel reveal now uses the shared
240ms sheet timing. Default scroll/week/tool state and return focus remain.

Failed warm refreshes now re-enable player actions instead of leaving them inert.
Cold failures preserve known player identity and remove loading decorations.
Shared top-level empty/error surfaces use the readable app font and touch targets.
Clubhouse kickoff/status and average rows use stable mirrored tracks, including
larger-text reflow, without removing thermal effects or the touchdown sprite lane.
Extra Clubhouse chirps require a meaningful verified live lead/bench mistake;
final receipts retain the settled roast without a second duplicate underneath.
Pregame history remains accessible through the existing rivalry report.

Visual findings resolved: an older player-card display:contents grid placed the
new reference beside the wrong row; explicit stat/average tracks fix it. A legacy
five-rem verdict limit clipped Balance on real riskier offers; the final header
uses separate verdict/value rows and an unconstrained value caption. See
`player-final/` versus `player-refined/`, and `final390/390-light-trade-middle.png`
versus `trade-final-real/390-light-trade-middle.png` under the evidence directory.
Final actual-player capture: `final390/390-dark-actual-player-card.png`.

Validation: a clean full run passes 340 files / 2,880 tests. An earlier concurrent
run timed out one expensive availability test; its isolated four-test run and
subsequent full run both pass. Focused browser coverage: 84 player reading/error/
injury/recent-form assertions, 49 optional-data/portrait/return-focus assertions,
37 sequenced motion assertions, 118 current-source offer-reading assertions,
10 worker recovery assertions and 361 actual Clubhouse controller assertions.
Reviewed compiled current-data Home, Clubhouse, Trades and actual player-card
entry in Light/Dark at 390px, core routes at 320px and 200% text. No detected page
errors, horizontal overflow or edge/control-content violations in the samples.
More keyboard/focus, native disclosure reversal, reduced motion, restored Back
position and multi-team player destinations remain functional.

Theme/release/type/name/source-whitespace/build checks pass. Bundle remains 96
modules, 3 startup / 4 Home. No new data request, polling loop, image or font was
introduced. Broadcast source/styling/artwork, sportsbook layout and play-by-play
presentation are unchanged.

Evidence: `/workspace/dfl-core-experience-1644/`. Isolated tests block remote
writes; compiled current-data reviews block league mutations. Chromium viewport
emulation only; physical installed Safari/Android, assistive technology, device
battery and frame-rate profiling are unverified.

## 1.645.0 · Idle football arcade details

Added small, clipped two-frame QB art beside Home's matchup heading (reel
heading fallback), a two-frame SIN coin at Book's bankroll, and a pennant plus
small cheering crowd in Clubhouse. The paper slip and real team/player photos
are unchanged. The Arena lobby and own starting-grid portrait use the member's
saved kit and four cached glove/cleat idle poses. Idle decoration releases its
canvas when the race starts; race timing, seed, positions and outcomes are
unchanged. Late kit loads cannot overwrite an edit, and the lobby waits for its
kit read before revealing the actor.

Trades no longer mounts the old multi-role sideline atlas, even in its empty
state; route-scoped CSS also prevents a stale legacy figure on first paint.
Home/Clubhouse/Book use dedicated assets rather than the old referee sheet.

One idle actor moves per page at roughly 2 fps. Interaction/scroll pauses and
restarts a single idle timer without measuring layout. Intersection gates work;
background, More, dialogs, editing, Motion off, reduced motion, pagehide and
teardown cancel it. No continuously running requestAnimationFrame loop or
additional data polling was added. No-op race-state writes are ignored. Art
never changes text/score/control geometry and yields when names or enlarged
text need the space. Header containing blocks preserve heading ellipsis without
clipping the adjacent QB. Replaced scoreboard children remount exactly one
crowd instead of retaining a detached actor.

Reviewed compiled current-data Home/Clubhouse/Book/Trades in Light and Dark at
320/390px and 320px with 200% text. Final compiled checks wait for actual moving
frames and watch the Trades DOM from route entry for legacy sprite insertion.
254 isolated real-controller assertions pass, covering 320/390/430px, frame differences, one moving
owner, data/control geometry, enlarged text, scoreboard replacement, first-paint
Trades, four personalized poses, saved-kit repaint, input/scroll/More/dialog/
visibility/motion/viewport gating and teardown. Existing full Arena controller
suite passes 337 browser assertions across 2–32 racers, portrait/landscape,
commissioner setup, uniform editing, replay and finish presentation.

The full unit suite passes 340 files / 2,880 tests. Theme/type/name/release/build
and source whitespace checks pass.
Bundle remains 96 modules, 3 startup / 4 Home. New transparent WebP sprites total
43,538 bytes. Broadcast source, styles and art remain unchanged.
Evidence: `/workspace/dfl-arcade-idle-1645/`. Browser checks use isolated fixtures
or block league mutations. Physical installed iOS/Android, assistive technology
and on-device battery/frame profiling remain unverified.

## 1.646.0 · Immediate idle motion and moving broadcast artwork

Removed the crowd from between the Clubhouse teams. The header pennant remains.
Page and Arena idles now begin as soon as their visible art is ready; removed
the 3.2-second inherited page wait and 2.6-second Arena wait. Scroll/input pauses
resume after 120ms of rest. Legacy heading actors also start without an initial
wait. No settings, data, scores or layouts were removed.

Broadcast illustrations now repeat stepped idle motion instead of restricting
motion to a delayed, once-per-visit champion salute. The champion alternates its
actual resting/salute poses; the daily opener, Chip Eater, record, ring, rivalry
and news illustrations use bounded two-state weight shifts. Movement uses
individual translate/rotate/scale properties and never takes over swipe or
entrance transform tracks. Real NFL/member portraits, text, scores and stadium
backgrounds stay fixed. Artwork scales inward during its offset frame to keep
scrollable bounds inside the existing art column.

Explicit Pause stops the broadcast artwork; automatic deck completion/reading
holds do not silently freeze it. Revisited slides move again. Gesture/picker,
More/dialog, background/offscreen, Motion off and reduced-motion gates cancel
work. A canceled swipe resumes the idle after settling back. Timers run at about
2 fps, with no per-frame layout measurement or continuous RAF loop. Shared
permission/cancellation was extracted without changing touchdown/nav APIs.

Validation: full unit suite 340 files / 2,880 tests; mobile broadcast layout
review 96 normal and 60 enlarged-text layouts with no browser errors; current
compiled Home/Clubhouse/Book/Trades reviews in Light/Dark. 342 idle/controller assertions plus 77 final targeted assertions pass. This
coverage checks immediate first movement, removal of the matchup crowd, repeated
broadcast frames and revisits, fixed copy/control geometry, Pause, canceled
swipe, More, reduced motion, background/viewport gating and cleanup. Theme/type/
name/release/build and source whitespace checks pass. Build remains 96 modules,
3 startup / 4 Home, with no new image asset or data polling.

Evidence: `/workspace/dfl-arcade-motion-1646/`. Reviews use isolated fixtures or
block league mutations. Physical iOS/Android, assistive technology and device
battery profiling remain unverified.

## 1.647.0 · DFL playoff mode, Weeks 15–17

Introduced one fantasy-calendar phase: Week 15 Round 1, Week 16 Semifinals,
Week 17 Championship Week. Week 18 retains final results. The active Sleeper
week sets Home's edition/Your playoffs tab, seasonal daily broadcast, bracket
story, More label and fantasy Sportsbook slate label. Clubhouse labels follow
the viewed current-season week; historical-season headers retain their year.
Regular Week 14 and the next season return to the regular view.

Home's playoff card and the Playoff Race route switch from qualification odds/
regular-season simulators to the official bracket. The page keeps all teams,
three rounds, placement games and a separate Chip Eater bowl. Names remain on
one line with full titles, real profile preferences are preserved, and the
selected team leads the picker. Refresh preserves the selected round and open
sections; native disclosure motion, focus and Back memory remain available.

Results come from Sleeper's winners/losers brackets. Only ancestors of the title
final form the championship path; third-place/placement wins cannot restore an
eliminated contender. References resolve only through validated official winner/
loser decisions; a lead, zero score, tie or projection cannot advance a team.
First-round byes are explicit. The title winner and the bowl's p:1 winner remain
separate. Missing bracket data stays pending with Retry/Refresh, rather than
reusing qualification odds. The postseason bypasses the regular-season worker;
cache identity includes season and week so rollover cannot retain the old mode.

Current data exposed a second problem: saved Week 15 regular-season pairs did
not match Sleeper's playoff groups. Postseason week reads now reconcile games
from the live weekly roster groups and owners. Incomplete reads fail instead of
showing stale opponents. Old discussion threads are retained only when both the
matchup id and roster pair still agree. The correction is read-only: no saved
history, thread content, wagers, wallet balances or official results are edited.

Validation: 2,909 tests across 343 files pass, including calendar boundaries,
rollover/cache, byes, unverified results, standings/identity, independent title/
bowl winners and stale-pair/thread reconciliation. Production-model/browser
presentation sweeps pass 386 checks across Light/Dark, 320/390/430px, 100%/200%
text and Weeks 15–18, plus a Week 14 return. Reviewed current compiled Home,
Clubhouse, Book and playoff page in Light/Dark at 320/390px, including corrected
opponents and shorter playoff broadcast wording. No browser errors or sampled
horizontal overflow. Controller checks cover round selection, refreshed open
bowl state and direct bracket-to-Clubhouse destinations.

Theme/type/name/release/build/source whitespace checks pass. Build remains 96
modules, 3 startup / 4 Home; no new image, font or polling loop. Existing minute
refresh owns bracket updates. Evidence: `/workspace/dfl-playoff-mode-1647/`.
Remote writes are blocked in app reviews; isolated fixtures never contact league
services. Physical installed devices and assistive technology are unverified.
