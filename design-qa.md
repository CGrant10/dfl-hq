# End Zone ’94 · 1.629.0

**Findings**

No actionable P0/P1/P2 findings remain in the visual rollout. This is the existing
production app extended with the selected arcade direction, preserving actual
league content, existing navigation and complete feature controls.

Source visual truth: displayed option1, **End Zone ’94**,
`/workspace/dfl-endzone-1629/references/selected-endzone94.png`.
Browser-rendered implementation: `/workspace/dfl-endzone-1629/latest-home/home-dark.png`
and `home-light.png`. Browser: headless Chromium in the Cloud runtime; actual
compiled production application, real read-only league data, provider writes
blocked. Viewport390×844 CSSpx, deviceScaleFactor1. Source852×1846px normalized
to390×844 for comparison. No device frame or OS chrome was added.

State: Saturday Dec5, Week13, projected129.2 vs108.0 matchup, Your week selected,
champion story2/8. The mock's2025 graphic is represented by the actual year for
that league record,2023. Real clips and advice replace the mock's invented data.

Full-view comparison (source and implementation together):
`/workspace/dfl-endzone-1629/comparison-full.png`.
Focused broadcast comparison (aligned crops of the same champion state):
`/workspace/dfl-endzone-1629/comparison-broadcast.png`.
Cross-page contact sheet: `/workspace/dfl-endzone-1629/comparison-pages.jpg`.
Dense typography, control states, clips and art were also inspected at native size.

## Required fidelity surfaces

- **Fonts/typography:** locally served, variable Pixelify Sans400–700 matches the
  block/pixel display direction. Compared against Jersey15/20 in
  `/workspace/dfl-endzone-1629/font-comparison.png`. All page headings, main chrome,
  short controls, tabs and update display share it. Inter intentionally carries
  actual identities, detailed stats, advice, small prose and16px native inputs.
  This adapts the reference's all-pixel lettering to real dense data without
  losing the arcade hierarchy. Scores use tabular numbers; names retain existing
  fitting/ellipsis behavior; exceptionally long broadcast names reflow visibly.
  Explicit minimum grid tracks prevent enlarged Daily subtitles widening a card.
- **Spacing/layout:** shared16px mobile edges, compact page rhythm,2px control
  corners, clean underline tabs, original44px targets and stable broadcast height.
  Posters preserve their text column and contain the complete athlete. All story
  types share the package; metric art is restored beside its figure. Two equal
  16:9 clip thumbnails have separate readable captions. Primary navigation stays
  fixed/accessible. Exact mock density is adapted to retain actual live features,
  pause/progress/story controls, complete long names and the playoff feature when
  available. User text scaling reflows vertically instead of clipping.
- **Colors/tokens:** existing Medicine Wheel Dark/Light are unchanged. Dark active
  navigation uses readable gold; Light uses crimson. Broadcast stories deliberately
  share a dark illustrated stadium in both modes, with ivory display text, gold
  accents and crimson live-year badges. Dark caption beds protect contrast over
  the crowd. No blue/retired crest theme colors were introduced. Contrast checks
  cover all broadcast fixtures and update states.
- **Image quality:** ten individual generated16-bit raster assets match the source
  palette and football subjects. Champion has complete arms and trophy; Chip Eater
  has a flaming toilet/helmet, never a member avatar. Rivalry, ring, record, press
  and three Daily athletes each have dedicated graphics. Transparent WebP sprites
  retain their original dimensions/alpha and natural full composition. The stadium
  crowd/field is visibly present in both themes. The production art set is994,292
  bytes, down from4.4MiB lossless exports. Real member/NFL logos and highlight photos
  remain real. Core pixel icons come from MIT Pixelarticons, not custom drawings.
- **Copy/content:** names, seasons, values, units, trade routes and destinations are
  editable live HTML.64 date-based adult Daily sayings remain; the first slide is
  independent of the selected member. No fake coins/XP, invented results, teaser
  timezone suffix or mock clip stats were added. All existing functional labels
  remain descriptive; the official rulebook keeps its contents/revision structure.

## Comparison history / fixes

1. [P1] Initial global reskin lacked uniform broadcast imagery. Replaced all art
   mappings, including the deck and legacy award fallback, added the shared scene,
   and supplied dedicated champion/Chip/rivalry/record/history/news/Daily art.
   Post-fix: `wide-complete/wide-*-*-*.png` and `latest-home`.
2. [P2] Light-mode legacy surface aliases and transport chips washed out white
   text. Scoped the complete night canvas aliases and transport states. Replaced
   the old theme-specific illustration opacity with the same scene in both modes.
   Added dark caption beds where the crowd crosses live text. White-on-crimson
   year text replaces a gold combination that failed small-text contrast.
   Post-fix: `wide-complete` and `latest-home/home-light.png`.
3. [P2] Restored metric art crossed a formerly full-width headline. Reserved its
   own grid track. Long award names needed a full-width category row. Both pass
   containment and no-overlap checks, including three-team trades and0.04 records.
4. [P2] Some long Daily words overflowed at normal/enlarged sizes. Calibrated the
   display size, used a `minmax(0,1fr)` title track and zero minimum subtitle width;
   enlarged text can wrap a long word. All64 editions now pass both phone widths,
   both themes and normal/200% text. Post-fix: `wide-complete/daily-editions.json`.
5. [P2] The old single-feature reel hid individual captions. Restored each tile's
   headline and removed the duplicated standalone first-clip caption. Native-size
   Home captures verify the equal preview grid and visible caption elements.
6. [P2] Normalized source comparison initially showed a weak field/athlete. Enlarged
   the award art area, restored the stadium's intended crowd/field composition,
   used ivory award display, added live year badges and strengthened Home tabs.
   Post-fix: `comparison-broadcast.png` and latest full-view captures.

## Deployed verification

Merged PR#530; public release1.629.0.125 public assets match the committed release.
`/workspace/dfl-endzone-1629/public-home` verifies the actual deployed font, artwork,
equal clip captions and mobile Dark/Light state with zero browser errors.

Automated review expectations were migrated from the old Inter-only display,
three-tile asymmetric reel and retired scroll/collapse controllers. Historical
flight-only scripts remain as references; CI now invokes the production static-
scroll review. Updated interface review passes24 normal/six enlarged layouts;
finish/replay and all four mobile highlight-viewer contexts pass. This follow-up
changes tests and documentation only; app assets/version are unchanged. The older
all-in-one `capture-home-review.py` still stalls when clicking a closed story
picker; this is a legacy harness limitation, not a broken production control.
Actual picker/keyboard/swipe paths pass in the current wide and real-app reviews.

## Interaction and regression evidence

- `pnpm test`:338 files /2,844 tests passed.
- Build:95 ordered shared styles in one request;96 application modules,
  three startup modules; release check, themes, typecheck and names pass.
- Broadcast:96 normal +60 enlarged layouts,64 Daily sayings ×2 sizes ×2 widths
  ×2 themes; exact destinations, image loading/containment, text separation,
  contrast,44px controls, stable rotation, bidirectional swipe, one-pass playback,
  explicit replay, motion-off/reduced-motion and teardown pass; zero console errors.
- Real mobile app: Dark/Light Home, Clubhouse, Trades and Book at320/390; Analyzer,
  Profile, History and Rules at390; Calendar, Fees, Keepers, Polls, Golf, Arena lobby,
  Activity and Lore at320. More inspected. No horizontal overflow or browser errors.
  Evidence: `final-390`, `final-320`, `secondary`, `latest-home` under the task folder.
- Trade controls116 checks; Clubhouse357 checks; Book claims/retry/rapid tabs/slip/
  pick'em/navigation; actual old/new updater workers, error/retry and200% text.
-36 production scroll cases confirm static chrome and no retired scroll overlays.
  Existing tabs, player cards, score effects, clips and route transitions remain.

**Open questions / limits**

No design clarification is pending. Real-data checks block external writes and use
an isolated wallet fixture. This visual rollout does not alter live data timing,
trade valuations or race physics. The pre-existing Arena final-result identity
containment issue at320px documented in prior releases was not changed; lobby
coverage does not claim a fresh full race-simulation audit.

**Implementation checklist**

- [x] Exact selected image resolved; generated assets inspected.
- [x] All pages/chrome and every broadcast treatment use the shared direction.
- [x] Dark/Light, typography, asset quality, copy, spacing and interactions reviewed.
- [x] Normalized full and focused source comparisons inspected.
- [x] P0/P1/P2 rollout issues fixed and browser checks rerun.

**Follow-up polish**

Optional custom varsity-pixel lettering or decorative year-banner ornament can be
explored later. The current licensed pixel face and simple live badge deliberately
prioritize readable, maintainable real league data.

final result: passed
