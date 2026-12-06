# Cabinet finish and two-frame sideline motion · 1.632.0

The user approved shared panel styling, disciplined typography, tactile buttons,
cohesive scoreboards and small useful arcade details. Broadcast redesign (#2)
was explicitly declined. The selected Clean Cabinet Bungee/Chakra direction is
preserved. This release adds short football idle actions while a page is still.

## Current-run evidence and findings

Screens were captured and opened before implementation, then captured and opened
afterward. Evidence: `/workspace/dfl-cabinet-life-1632/`. Actual compiled app,
390×844 CSS viewport, deviceScaleFactor 1; no device chrome recreation or density
normalization. Before: `before/390-light-{home,clubhouse,trade,sportsbook}.png`.
After: `final-390/`, `final-core/`, `final-trade/`, `after-320/`, and `large/`.
Side-by-side comparisons: `home-comparison.png`, `clubhouse-comparison.png`,
`sportsbook-comparison.png`. These are implementation comparisons, not a claim
that live scores and provider data remained identical between captures.

1. Home — passed. The selected readable arcade hierarchy remains. Next move is
   compact with one action beside its headline. Major panels share a restrained
   warm theme surface and a single perimeter treatment. Ordinary rows retain
   spacing instead of extra rules. Broadcast layout, content generation, image
   composition and transport are unchanged.
2. Clubhouse — passed. Matchup numbers share the cabinet display style while
   player names, scores and metadata retain compact readable type. Existing
   responsive wide-score sizing is inherited. The section tabs remain on one
   horizontal rail on narrow phones instead of dropping Recap onto another row.
   Team imagery, swipes, selection motion and player interactions remain intact.
3. Trades — passed. Generated-offer/receipt surfaces and upright arcade verdicts
   use the shared finish. Filters and capabilities remain visible and functional.
   The existing native open-state stamp is upgraded to a finite 320ms animation
   without a retained rotated fill or a competing click controller. A tight
   heading can omit idle artwork when there is insufficient space; controls and
   names take priority. No trade values, routing or verdict calculations changed.
4. Sportsbook — passed. Bankroll and numbers follow the same display/reading
   roles. The referee sprite sits in measured free column-header space. Existing
   claim/retry, fantasy markets, pick'em, slip and navigation remain usable.

## Idle artwork and lifecycle

Original art: `/workspace/generated_images/exec-a9898a90-a846-450e-958c-148a28dbb8ec.png`.
Packaged asset: `assets/arcade-sideline-idle.webp` (56,530 bytes), two columns /
four rows. Each 128px frame preserves the complete figure and registers feet at
baseline 124. Poses: quarterback ball flip, lineman stance shift, coach gesture,
referee whistle. These are decorative sideline characters, not member avatars.

The first action waits for page idle (default 3.2 seconds); three two-frame
cycles take 1.56 seconds, followed by a 10-second rest. One action runs at a time.
Home can reserve up to three distinct section slots; other pages use one. Text,
scores, rows and targets stay fixed. Placement measures actual text and controls,
skips hidden/tight headings, and recalculates on layout/content changes. It does
not introduce parallax, scroll reveals, a floating overlay or animation driven
by scrolling. Intersection visibility excludes fixed top/bottom app chrome.

Pointer, keyboard and wheel interaction pause the action. Focused forms, native
modals, the More sheet, hidden/offscreen pages, reduced motion and Motion Off
hold or clear animation work. Route teardown cancels timers/animations, removes
sprites, disconnects observers and releases event listeners. No game polling or
new provider calls were added. The app bundle remains 96 modules, with three
startup modules and four Home modules. The single sprite atlas is shared/cached.

## Validation

- Full unit suite: 338 files / 2,844 tests passed.
- Build, typecheck, names, theme-color checks, release agreement and diff checks.
- 77 new page-idle/button/receipt checks, 320/390px, Light/Dark: two actual frames,
  finite rest, stable geometry, interaction/modal/offscreen pauses, reduced
  motion, disabled motion, teardown, completed-matchup referee, button feedback
  and an unchanged factual receipt verdict.
- 77 prior Cabinet motion checks pass: champion salute, verified touchdown dash,
  navigation hop, rapid reversal, static/reduced-motion and finite cleanup.
- Broadcast remains independently verified: 96 normal / 60 enlarged layouts,
  all daily sayings, readable bounds, stable height and correct destinations.
  No broadcast contains the new panel markers or page-idle artwork.
- Actual compiled pages in both themes at 320/390: Home, Clubhouse, Trades,
  Sportsbook, Analyzer, Profile, History and Rules. The final 390px sweep checks
  background refresh, exact Back scroll restoration and fresh-page defaults.
  Shared surfaces now settle before restoration; the caught offset shift is fixed.
- Enlarged 200% root text at 320px: Clubhouse, Trades and Sportsbook pass without
  horizontal page overflow or browser exceptions. Sportsbook isolated checks
  cover 12 layouts plus claim/retry/single-flight, slip, large text and rapid tabs.
- Provider writes/notifications were blocked during read-only app reviews.

## Limits and follow-up

No P0/P1/P2 findings remain in this scope. Physical Safari frame pacing and
measured device battery usage remain unverified. Idle art is intentionally
omitted when a header has no safe room (P3 placement follow-up). The previously
documented Arena two-racer result containment/browser-harness limitation remains
outside this change; the race/result renderer is not modified.

final result: passed
