# Readability correction · 1.630.0

**Findings**

All actionable readability/layout issues in this correction are resolved. The
user's request for clear, high-quality text supersedes the initial pixel UI type.
Arcade artwork and icons remain; functional text now uses local variable Inter.

Source visual truth: production1.629.0, captured during this review at
`/workspace/dfl-readability-1630/before/home-dark.png` and `home-light.png`.
Implementation: `/workspace/dfl-readability-1630/after/home-dark.png` and
`home-light.png`. Same390×844 CSS viewport, deviceScaleFactor1, screenshots390×844
physicalpx; no device/OS chrome or density normalization is required.
State: selected member's Home / Your week / champion broadcast treatment.
Live scores and the curated championship year refreshed between captures; values
are not fabricated for the comparison and no data/model logic changed.

Full comparison, source and result together:
`/workspace/dfl-readability-1630/readability-comparison.png`.
Focused broadcast comparison:
`/workspace/dfl-readability-1630/broadcast-comparison.png`.
Actual record/trade/injury layouts at320/390 are in `wide`; main pages are in
`real` and `narrow`. Screenshots were opened and inspected at native size.

## Required fidelity surfaces

- **Typography:** Inter replaces Pixelify in functional headings, controls, tabs,
  navigation and scores; the wordmark and supplied pixel graphics keep the arcade
  identity. Body/name text stays Inter. Display hierarchy uses weight and size,
  with normal letter spacing and sentence-case Daily headlines. Main captions
  are14px/1.45, category labels14–18px, key context/status12px and actions13px.
  Main story headlines stay18–20px, Daily20–22px. Native inputs remain16px.
  Values use actual digits/units. Existing name fitting and enlarged-text reflow
  remain, including long captions and three-team packages. Font loading and
  computed Inter families are checked on actual Home controls and slides.
- **Layout/spacing:** existing mobile edges,44px controls, stable carousel height,
  separate illustration/copy columns and complete player artwork remain. Increased
  captions expose a pre-existing absolute-grid arrow placement problem on record/
  history cards; the arrow now anchors to the header with its own gutter, visible
  SVG and accessible text label. No caption or control extends below the slide.
- **Colors/tokens:** Medicine Wheel Dark/Light and aliases are preserved. Night
  broadcast surfaces retain ivory/gold text and crimson year badges. Stadium
  opacity is capped at24% in both themes; opaque caption surfaces support text
  against the crowd. Contrast and selected/focus/touch states pass in browser
  fixtures. NFL/member colors remain meaningful.
- **Image quality:** existing16-bit artwork and pixel icons remain unchanged at
  their original dimensions and full opacity. No player/profile substitution,
  image filter, new shadow, generated replacement or costly animation was added.
  Background reduction applies only to the stadium, preserving vivid foreground
  athletes and their complete arms. Real portraits and clip thumbnails remain.
- **Copy/content:** live names, stats, record units, injuries, trade destinations,
  dates and64 adult Daily sayings are unchanged. Sentence case makes the Daily
  copy easier to scan. The action label is separately wrapped so the record/
  history arrow can remain visible while its full label stays accessible.

## Fix history

1. [P1] Small pixel glyphs obscured controls, headings and numbers throughout the
   app. Replaced functional type with Inter, retaining the wordmark/artwork.
   Evidence: before/after whole-screen comparison, actual Clubhouse/Trade/Book
   captures and computed-font checks. Closed.
2. [P2] Stadium detail competed with copy despite black text backgrounds. Reduced
   stadium opacity from90% to24%, preserved opaque caption surfaces, increased
   key labels/captions and removed all-caps from the Daily headline. Closed.
3. [P2] Variant-specific CSS retained tiny10–12px labels despite shared changes.
   Corrected trade balance, package direction, injury name/status and metric/body
   typography; confirmed final record/injury/trade screenshots. Closed.
4. [P2] Larger record captions exposed an arrow positioned relative to an implicit
   grid footer row. Reset grid placement, added header gutter/padding and separated
   the label from its SVG.96 normal/60 enlarged layouts now pass bounds, copy/art
   separation and touch-target checks. Closed.

## Browser and regression evidence

- 95 ordered sheets still share one stylesheet request;96 application modules,
 three startup modules. Build, release, themes, typecheck and names pass.
- 75 focused theme and broadcast-render tests pass.
- 96 normal/60 enlarged story layouts: bounds, loaded/contained images, readable
 headings, text separation, contrast, exact routes and44px transport targets pass.
- 64 Daily sayings × two widths × two themes × normal/200% text pass. One-pass
 playback, manual replay, swipe and reduced motion pass; zero browser errors.
- 24 interface/six enlarged layouts pass with explicit Inter expectations.
- Real app Dark/Light review: Home/all available slides, Clubhouse, Trade, Book,
 Analyzer, Profile, History, Rules and More at390; core pages at320. No horizontal
 overflow, page errors or broken navigation were observed.
- Actual updater with old/new workers: modern/legacy, retry and200% text pass;
 no stale frames; minimum measured text contrast5.88.

**Limits**

Real-data captures block external writes and use a fixture wallet. This review
covers typography, contrast and layout, not a new audit of live-event timing,
trade valuations or race simulation. Previously documented legacy all-in-one
browser-harness / Arena-result limitations remain outside this correction.

**Implementation checklist**

- [x] Fresh baseline and current browser screenshots captured and inspected.
- [x] Small pixel type replaced; arcade graphics retained.
- [x] All broadcast treatments checked, including dense trade/injury/record cards.
- [x] Dark/Light,320/390, enlarged text, contrast and navigation verified.
- [x] Full and focused comparisons reviewed; no actionable P0/P1/P2 remains.

final result: passed
