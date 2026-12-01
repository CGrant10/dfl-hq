# DFL Rule Book — selected cover and chapter reader

Source visual truth: the user-approved combined mock in this conversation
(formal ivory cover from displayed option 1, dark reading pages from displayed
option 3). The saved reader source is
`/workspace/generated_images/exec-ff0928b6-0557-490b-87b2-02c5ac974701.png`.
The cover reference is visible in the approved conversation mock; no separate
local copy of that combined image is available. Its seal/title/edition/office
hierarchy was checked against the displayed reference.

Implementation: `/workspace/dfl-rulebook-1616/compiled390-release/` contains
actual compiled-app Light/Dark cover and reader screenshots. Primary viewport:
390 × 844 CSS pixels, deviceScaleFactor 1, screenshots 390 × 844 pixels.
The saved source reader was normalized from 852 × 1846 to 390 × 844 pixels.
Full comparison: `/workspace/dfl-rulebook-1616/reader-comparison.png`.
Focused article/paragraph/tab comparison:
`/workspace/dfl-rulebook-1616/reader-focus.png`.

## Findings and comparison history

- [Resolved P1] Selected chapter had no visible fill because the first draft
  used an undefined accent token. Replaced it with the app's shared `--accent`
  token. Browser assertions now check a nontransparent fill and distinct text
  color in both themes; final screenshots show the selected chapter clearly.
- [Resolved P2] The reader's running header used an oversized button row,
  pushing the first clause below its intended position. The initial full
  comparison (`reader-comparison-before.png`) showed this drift. Made the
  running header a compact static book header, retaining the Close book action
  at the bottom. The final comparison shows the restored reading rhythm.
- [Resolved P1, functional] A shared data attribute on the document matched
  the Read all action selector, interrupting page turns. Gave that action a
  distinct selector. Repeated chapter switches, previous/next and continuous
  reading now pass. Contents and Amendments also close one another immediately.

No remaining actionable P0/P1/P2 findings in the final comparison.

## Required fidelity surfaces

- **Fonts/typography:** local Inter for body/controls and Rajdhani for edition
  and Roman numerals. Body is 14px/1.7 on phones; hierarchy remains compact and
  readable. The cover has an explicit accessible title. At 200% text, headings
  and the full document reflow without horizontal clipping.
- **Spacing/layout:** the double-rule cover, centered seal/title, edition lockup
  and office footer reproduce the selected book anatomy. The reader keeps a
  running head, chapter rail, article/clause hierarchy, ruled folio and page
  controls. Chapter controls have 44px targets. The rail becomes horizontal
  when enlarged text would leave insufficient reading width.
- **Colors/tokens:** ivory cover stock uses a dedicated stable paper/ink pair;
  all surrounding reading surfaces, controls, dividers and selected states use
  shared Medicine Wheel tokens. Light uses its native paper canvas; Dark uses
  the chosen charcoal reading surface. Both preserve readable contrast.
- **Images/assets:** uses the actual supplied round DFL seal, rather than the
  generated mock's invented crest. The new paper-stock asset was generated and
  optimized to a 1 KB WebP. Borders and dividers are ordinary UI styling; no
  rasterized interface or replacement logo was introduced.
- **Copy/content:** every source paragraph, 9 articles, 21 numbered sections,
  monetary amount and keeper example is preserved. Illustrative mock revision
  dates and incomplete mock policy excerpts were excluded. Sections show the
  source edition until a real amendment exists. Amendment fixtures verify
  separate revised/effective dates and complete, escaped previous wording.

## Expected differences from the mock

The actual DFL brand asset and existing shared app chrome remain authoritative.
Real, full article text scrolls naturally; the folio follows the article rather
than covering or truncating it to fit an illustration. There are nine chapter
tabs in a scrollable rail, not just the four shown in the mock. Rectangular tab
edges fit the app's boxy direction. Light mode follows the user's theme instead
of forcing dark colors. These preserve the intended book feel and live usability.

## Verification

231 browser checks cover 320/390/768px in Light/Dark, enlarged text, chapter and
contents navigation, source-byte downloads, existing admin controls, backend
failure/retry, direct clause links, fresh/reset versus returning visits, motion
off, and test-only amendment/history rendering. The compiled app also passed in
both themes with no horizontal overflow or browser console errors. All 333 test
files / 2,801 tests passed, including ledger replay/source fidelity. Focused
reader/history tests passed after the final header-only adjustment. Theme,
type, name, release and production-build checks passed.

Physical-device gestures, native Word-app handoff and print layout remain
unmeasured. Browser verification used headless Chromium/Playwright on the Cloud
computer. No shared-browser preview was opened or claimed.

## Implementation checklist

- [x] Cover, reading pages, chapter tabs, contents, folio and amendment register.
- [x] Preserve all source wording and the original document download.
- [x] Archived baseline and validated append-only amendment workflow.
- [x] Finite/cancelable motion with reduced/off motion support.
- [x] Responsive and accessible checks; compiled-app visual comparison.

final result: passed
