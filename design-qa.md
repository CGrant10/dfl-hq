# Clean Cabinet type and arcade motion · 1.631.0

The user selected displayed Font 2 (Clean Cabinet) and all three animation
storyboards. The initial “Don’t 2” was read as “Font 2” in the user-facing
implementation update. The selected arcade typography remains; the previous
Inter-only reading correction is superseded.

## Visual comparison

Source: `/workspace/dfl-cabinet-1631/references/font-selection.png` (852×1846).
It represents 390×844 logical pixels; normalized to that size for comparison.
Actual production Home: `/workspace/dfl-cabinet-1631/after/home-dark.png` and
`home-light.png`, captured at 390×844, deviceScaleFactor 1. No recreated device
chrome is involved. Both source and result show Home / Your week / champion.
The source and actual screenshots were opened and visually inspected.

Full comparison: `/workspace/dfl-cabinet-1631/font-comparison.png`.
Focused, same-scale broadcast comparison:
`/workspace/dfl-cabinet-1631/broadcast-comparison.png`.

Bungee reproduces the selected heavy, compact cabinet lettering. Chakra Petch
keeps names, supporting copy, dense stats, forms and navigation readable. Both
families are local, with OFL licenses. A thinner pixel display trial was rejected
after this comparison. Main matchup numbers, section headings, all broadcast
categories and the update heading share the selected direction. Broadcast team
names retain the reading face; long award identities retain their existing full
text reflow. Other identity names keep the one-line treatment. Existing live data,
CTA wording and accessible carousel transport remain functional app content.

## Motion and layout

The selected salute, touchdown-runner and navigation-hop storyboards are in
`/workspace/dfl-cabinet-1631/references/`. Their generated raster artwork is
installed in `assets/`. The champion switches registered rest/lift frames with
one trophy glint; it starts after slide entrance and returns to rest after
1.1 seconds. Stepped pose changes avoid crossfade ghosting. Both arms and trophy
remain inside the art box. Captions, identities and controls stay still.

The four-frame 32px runner stays in a reserved lower corridor, away from names,
scores and stat lines. It lasts 960ms. Existing verified touchdown data is the
only trigger: no initial-feed replay, no inferred six-point touchdown, no
invented PPR points. Existing score growth and “since viewed” deltas remain
owned by score sync. Duplicate events remain deduplicated across live views.

The 450ms football hop follows a deliberate navigation tap. Rapid taps restart
from the painted position with one ball. Initial load, selecting the active
route, closing More, keyboard/history navigation and scrolling do not replay it.
Labels stay fixed. Effects are decorative and pointer-transparent. Existing
Motion Off, reduced motion, visibility changes, resize and owner teardown clear
finite animation work; no polling or scroll animation was added.

## Verification

Evidence is under `/workspace/dfl-cabinet-1631/`:

- Full unit suite: 338 files / 2,844 tests passed.
- Build, release consistency, theme-color audit, typecheck, names and diff checks.
- Broadcast: 96 normal and 60 enlarged-type layouts, plus all 64 daily sayings
  at small-phone sizes in both themes. Copy/art separation, readable headlines,
  stable carousel height, working destinations and 44px transport targets.
- Actual live controller: 97 checks including verified touchdown/big-play
  distinction, cached-event baseline, duplicate polls, bench/player ownership,
  static reduced-motion alerts, stable points/rows, finite runner and teardown.
- Interface: 24 normal and six enlarged layouts; Clubhouse: 341 interaction
  checks; Sportsbook: 12 layouts plus claim/retry/single-flight, live slip,
  enlarged type and rapid tabs. These use isolated data and send no notifications.
- Update: modern and legacy worker handoff, enlarged type, contrast and no stale
  app frame. Installation is checked independently of the intentional render
  delay in the test fixture.
- Read-only compiled-app Home in Light and Dark, with actual local font loading,
  readable broadcast/clip captions and no horizontal overflow.

Final typography/motion reruns and the final compiled page sweep are recorded
in `motion-final.log`, `wide.log`, `update.log` and `final-pages.log`.

## Remaining limits

No known P0/P1/P2 findings remain after the current correction. Physical iOS /
Safari frame pacing and measured device battery usage are unverified (P3). The
animation path uses finite compositor transforms/opacity and no new polling.
The mock’s brighter stadium is intentionally kept under the existing quieter
caption treatment for the user’s readability requirement. No scroll reveals,
parallax or floating score-collapse effect was restored.

Final reruns passed: 77 Cabinet motion checks at 320/390 in both themes;
96 normal / 60 enlarged broadcast layouts; modern/legacy update handoff; actual
compiled Home and seven other main pages in both themes with no browser errors
or horizontal page overflow. The 341 Clubhouse functional checks preceded the
last display-font adjustment; the final compiled Clubhouse and production
lineup-renderer motion capture were inspected again with the selected face.

final result: passed
