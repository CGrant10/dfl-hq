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
