# Mobile spacing polish · 1.635.0

The requested scope is spacing and containment while preserving the selected
Clean Cabinet arcade look, existing layouts and features. No broadcast redesign,
new subtext, scroll effects, account mutations or trade-value changes.

## Findings and changes

The initial compiled app audit found no page-wide overflow across 17 routes on
320/390px phones in Light and Dark. Screenshots did show the shared scrolling-tab
chevrons painted over partial labels, especially History and Activity.

- Overflowing tab rails now reserve two small gutters; arrows sit outside the
  scroll viewport instead of covering text. The selected indicator remains with
  its tab. Initial reservation reveals the selected tab once, while manual
  scrolling stays put. Gutters disappear when the full strip fits after resize.
- Shared page headers allow their actions to reflow when text is enlarged.
  Titles and child groups keep bounded widths instead of pushing controls out.
- Icon buttons share an 8px gap and centered alignment. Legacy icon margins no
  longer stack with that gap, and SVGs retain their intended width.
- Standard pages retain a 16px screen inset and respect landscape safe areas.
  Full-bleed Home/Clubhouse, Arena and broadcast surfaces keep their own gutters.

## Validation

Evidence: `/workspace/dfl-spacing-1635/`.

- Before: compiled 17-route audit at 320/390px in both themes; screenshots opened
  for Profile, Activity, Analyzer, Calendar, Proposals, Fees, History, Trades,
  Sportsbook and More. Header and body content remained within the screen.
- After: all 68 compiled route/theme/width cases passed at 320/390px, with
  zero detected control/edge violations or browser exceptions. Top/middle/bottom
  captures and DOM edge/control-content checks. Screenshots opened for History,
  Analyzer and enlarged dark controls to verify actual reflow and arrow spacing.
- Shared controller/CSS review: 67 browser checks passed across 320/390/430px,
  Light/Dark, normal/200% text. Includes separate arrow gutters, full keyboard
  reveal of the last tab, manual-position preservation, resize removal/restore,
  finite teardown, preserved rail geometry for Back snapshots and no browser exceptions. The fixture stops its original
  page-motion owner before installing the controller under review.
- Sportsbook: 12 phone layouts, normal/enlarged claim targets, tabs, reduced
  motion, slip open/close, and failed/held/successful mocked persistence passed.
- Related UI motion/theme/scroll/swipe suite: 8 files / 62 tests passed.
- Theme/release/type/name checks and production build passed. Bundle remains
  96 modules with 3 startup / 4 Home modules. Authored-source whitespace check
  passed; existing generated vendor/template literals are preserved after hash.

No live league data was written during review. Account actions in Sportsbook
browser checks use isolated mocked RPCs.

## Limits

Automated mobile viewport reviews use Chromium, not physical Safari/Android.
Physical landscape cutout insets and battery/frame-rate measurements were not
available. Intentional horizontally scrolling rails can show part of the next
label; their arrows now have separate space and do not paint over that label.
Long team/player names retain the requested single-line ellipsis behavior.

## 1.636.0 · Tab-arrow alignment after page entrance

The live resize/navigation check caught a History rail entering with a finite
CSS transform after its arrow coordinates were first measured. The controller
now remeasures once each finite rail animation completes or cancels. No animation
loop or scroll-driven effect was added. Browser coverage includes a 440ms rail
entrance and requires the arrow to settle within 1px of its row.

Final related suite: 8 files / 62 tests passed. The extended mobile control
review passes 73 checks in both themes across 320/390/430px, including entrance
settling, 200% text, resize and preserved Back geometry. Release/theme/type/name
checks and production bundle pass, retaining 3 startup / 4 Home modules.

## 1.637.0 · Playoff-percentage ring breathing room

The Home playoff badge was 48px wide while its narrow-screen grid column was
only 44px; a later shared rule also enlarged the ordinary percentage to 22px.
The ring now uses a shared 3.5rem dimension (56px at default text size) for both
its circle and its grid column. Percentage type is 1rem, with the existing
smaller four-character treatment retained. Both circle and type scale with
larger text. No odds, scenarios, navigation targets or artwork changed.

Reviewed the actual Home card renderer with all eight labels (unknown, 0%, <1%,
9%, 50%, 99%, >99%, 100%) at 320/390px in Light/Dark with normal/200% text: 64
rendered badges, no number/ring crowding, label collision or page overflow.
Screenshots opened and inspected; evidence `/workspace/dfl-ring-1637/`.
Theme/release/type/name checks and production build passed; 96 modules, with
unchanged 3 startup / 4 Home modules. This narrow CSS correction does not change
animation or data behavior. Physical-device testing remains unverified.
