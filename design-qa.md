# Cabinet actions, sideline homes and connected profiles · 1.633.0

The approved five-part arcade polish continues the selected Bungee/Chakra Clean
Cabinet direction. Existing broadcast layouts/content, scroll behavior, avatars,
trade values, bets and account calculations remain unchanged.

## Delivered

- Measured header actors have a small raster turf base. True empty trade-target
  and trending-pick collections get an original two-pose bench scene. Error and
  unavailable-data states retain their existing recovery actions. All actors
  share the existing finite idle controller: one plays at a time, then rests.
- The compact hierarchy and warm panel surface extend to scoreboard loading
  placeholders. Placeholder geometry never invents a score or progress count.
- Positive confirmed SIN claims flip an original football coin. Successfully
  persisted Pick'em cards and locally saved trade targets get a short check
  stamp. Failed, pending, duplicate, zero-credit and rejected operations do not
  trigger a success effect. Existing actual-result toasts remain authoritative.
- Profile navigation connects the selected real team portrait with its profile
  portrait. Back can reverse that connection without changing scroll handling.
  Unsupported, reduced-motion, disabled-motion and offscreen cases navigate
  normally. Rapid navigation, resize and preference changes release snapshots.
  Only the portrait participates; the navigation bar does not cross-fade.
- Printed bet-slip sharing opens more promptly from its existing origin and
  reveals the first prepared canvas once. Existing close, retry, export, focus
  restoration and route cancellation remain in place.

## Validation

Evidence: `/workspace/dfl-cabinet-actions-1633/`.

- `pnpm themes`, `pnpm release:check`, `pnpm typecheck`, `pnpm names`,
  authored-source `git diff --check`: passed (generated bundle excluded).
  The generated Supabase Realtime worker literal retains upstream trailing
  spaces; it is not rewritten after hashing.
- Full Vitest suite: 339 files / 2,852 tests passed. After the final profile
  snapshot cleanup change, 21 related profile/matchup/archive tests passed.
- Production build: 96 application modules; startup remains 3, Home remains 4.
- Shared action/bench/loading/profile browser review: 61 checks passed, Light
  and Dark, 320/390px, enlarged empty-state type, finite cleanup, single active
  confirmation, zero/invalid claim rejection, motion preferences, real portrait
  connection and settled scroll position. A check caught a parent animation
  canceling the coin's frame animation; ordering was corrected and rechecked.
- Existing shared idle/press/native receipt review: 77 checks passed. No actor
  appears in broadcast content; score/name geometry remains unchanged.
- Actual Sportsbook fixture: 12 Light/Dark phone layouts, enlarged type, failed
  and held claim, single flight, actual credited balance, late-route response,
  failed/successful Pick'em persistence, modal/tab/Back behavior passed. All
  account mutations were isolated local mocks, never league writes.
- Share preview/export review: 83 checks passed, including ten-pick slip, pending
  result, missing portrait, retry, native-share gesture and 44px settled targets.
- Broadcast regression: 96 normal and 60 enlarged layouts passed, along with
  one-pass/replay and reduced-motion behavior. Broadcast code was not changed.
- Actual compiled app: Home, Clubhouse, Trade, Sportsbook and Profile, both
  themes at 390px: no horizontal/metric overflow or browser exceptions. Back,
  fresh entry, rapid tab reversal and Sportsbook refresh state passed.
- Update handoff: Light current updater / Dark legacy updater passed; actual
  install portions were 2.04s / 1.37s on this machine, excluding deliberate
  fixture render delay. No stale frames; contrast minimum 5.88:1.

Inspected screenshots include actual compiled Light Trade/Dark Clubhouse,
Light/Dark bench and scoreboard loading, coin frame, and Sportsbook successful
claim. Bench/coin sources are original generated transparent raster art;
registered equal atlas cells and a turf crop were packaged as small WebP assets.

## Limits

Browser checks use Chromium emulating mobile CSS viewports, not physical Safari
or Android hardware. Battery use and physical frame rates remain unmeasured.
Connected portraits require native View Transitions and visible source/target
art; ordinary navigation is the intentional fallback. Tight headers may omit
optional decorative sprites rather than overlap controls. Existing NFL/provider
latency, trade valuations and known unrelated Arena issues are outside this pass.

## 1.634.0 · Final interrupted-render cleanup

A resize during a slow profile render now prevents assigning the destination
snapshot name after cleanup has already run. A delayed-render regression test
checks both portraits and the root marker. This is a narrow follow-up to the
validated 1.633.0 visual pass; no layout, artwork or action behavior changed.

The final related motion suite passes 23 tests. Release/theme/type/name checks
and the 1.634.0 production build passed (96 modules, 3 startup / 4 Home).

Entering another profile without connected motion also clears the previous
return connection, preventing a different team portrait from pairing on Back.
