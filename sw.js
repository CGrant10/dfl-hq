// DFL HQ service worker
const CACHE_NAME = "dfl-hq-v1.652.0";
const APP_CACHE_PREFIX = "dfl-hq-v";
const IMAGE_CACHE_NAME = `${CACHE_NAME}-images`;
const IMAGE_RECHECK_MS = 60 * 1000;
const IMAGE_CACHE_LIMIT = 192;
const imageChecks = new Map(), imageLoads = new Map();
let imageWrites = 0, imageMaintenance = Promise.resolve();
const CDN_HOSTS = new Set(["cdn.jsdelivr.net","fonts.googleapis.com","fonts.gstatic.com","a.espncdn.com"]);
const APP_SHELL = [
  "./js/arcade-sprite-frames.js","./assets/arcade-motion-players-1649.webp","./assets/arcade-motion-awards-1649.webp","./assets/arcade-motion-stories-1649.webp","./assets/arcade-motion-sideline-1649.webp",
  "./js/app-season.js","./js/season-surface.js","./js/season-calendar.js","./css/season-focus.css",
  "./css/playoff-frontpage.css","./js/postseason-snapshot.js","./js/home-playoff-picture.js","./css/postseason.css","./js/fantasy-season-phase.js","./js/postseason-model.js","./js/postseason-matchups.js","./js/postseason-ui.js",
  "./css/arcade-idle.css","./js/arcade-idle.js","./js/arcade-motion-scope.js","./js/broadcast-arcade-idle.js","./js/arena/racer-idle.js","./assets/arcade-idle-quarterback.webp","./assets/arcade-idle-pennant.webp",
  "./css/daily-details.css","./css/sportsbook-odds-board.css","./css/core-experience.css","./js/trade-offer-impact.js","./assets/book-slip-paper.webp","./assets/book-odds-light.webp",
  "./css/app-clarity.css",
  "./css/trade-reading-system.css",
  "./css/spacing-polish.css",
  "./css/cabinet-actions.css","./js/cabinet-feedback.js","./js/profile-route-motion.js","./assets/arcade-sin-coin.webp","./assets/arcade-bench-idle.webp","./assets/arcade-sideline-base.webp",
  "./css/cabinet-finish.css","./js/cabinet-page.js","./assets/arcade-sideline-idle.webp",
  "./css/cabinet-arcade.css","./js/arcade-motion.js","./js/arcade-nav.js","./fonts/bungee-latin.woff2","./fonts/chakra-petch-latin-400.woff2","./fonts/chakra-petch-latin-500.woff2","./fonts/chakra-petch-latin-600.woff2","./fonts/chakra-petch-latin-700.woff2","./assets/arcade-champion-salute.webp","./assets/arcade-touchdown-run.webp","./assets/arcade-nav-football.webp",
  "./css/endzone-arcade.css","./fonts/pixelify-sans-variable.woff2",
  "./assets/arcade-champion.webp","./assets/arcade-chip.webp","./assets/arcade-defender.webp","./assets/arcade-press.webp","./assets/arcade-quarterback.webp","./assets/arcade-record.webp","./assets/arcade-ring.webp","./assets/arcade-rivalry.webp","./assets/arcade-runner.webp","./assets/arcade-stadium.webp",
  "./js/league-constitution.js","./js/constitution-revisions.js","./assets/rulebook-paper.webp","./js/rulebook-reader.js","./css/rulebook.css","./documents/dfl-league-constitution-v1.3.docx",
  "./js/trade-search-options.js",
  "./js/roster-retention.js",
  "./data/backfield-roles.json","./js/backfield-roles-data.js","./js/backfield-roles-model.js","./js/trade-roster-context.js","./js/trade-roster-ui.js","./js/trade-counter-options.js",
  "./js/trade-protected-players.js","./js/trade-protected-ui.js","./css/trade-search-controls.css",
  "./js/trade-counter-plan.js","./js/trade-offer-import.js","./js/trade-offer-import-ui.js","./css/trade-offer-review.css",
  "./js/player-card-score.js","./js/score-roll.js","./css/player-card-finish.css","./css/score-thermal-finish.css",
  "./js/trade-offer-board.js","./js/trade-offer-menus.js","./js/trade-offer-board-model.js","./css/trade-offer-board.css",
  "./js/viewed-player-points.js","./css/clubhouse-finish.css",
  "./css/replay-viewing.css",
  "./assets/icons/phosphor/caret-left.svg","./assets/icons/phosphor/caret-right.svg","./assets/icons/phosphor/arrow-clockwise.svg",
  "./css/daily-desk.css",
  "./assets/clubhouse-stadium-light.webp","./js/clubhouse-duel.js","./css/clubhouse-stadium.css",
  "./js/stable-content.js",
  "./js/matchup-timeline.js","./js/banter-memory.js","./js/banter-memory-ui.js","./js/multigame-model.js","./js/multigame.js","./js/trade-opportunities.js","./js/trade-opportunities-ui.js","./js/network-mark.js","./css/dfl-network.css",
  "./js/journey-memory.js","./js/player-journey.js","./js/trade-offer-actions.js","./js/replay-dock.js","./js/personal-postgame.js","./js/personal-postgame-ui.js","./js/personal-postgame-model.js","./css/connected-viewing.css",
  "./js/player-directory-model.js","./js/player-directory-data.js",
  "./js/football-moments.js","./js/moment-summary-ui.js","./js/football-moment-share.js","./js/matchup-story.js","./js/matchup-highlights.js","./css/matchup-highlights.css",
  "./js/trade-intentions-model.js","./js/trade-intentions-ui.js","./js/trade-intentions-data.js","./css/trade-intentions.css",
  "./js/matchup-view-context.js","./js/trade-routing-board.js","./js/matchup-momentum.js","./js/matchup-momentum-ui.js","./js/matchup-momentum-data.js","./css/matchup-momentum.css",
  "./js/matchup-route-motion.js","./js/trade-receipt-motion.js",
  "./css/home-premium.css",
  "./js/daily-broadcast.js","./js/player-compare.js","./js/player-compare-data.js","./js/player-compare-model.js","./js/player-compare-summary.js","./css/player-compare-reading.css","./css/broadcast-premium.css","./css/player-compare.css",
  "./js/record-chases-model.js","./js/record-chases.js","./css/record-chases.css","./css/player-game-explorer.css",
  "./js/reading-preferences.js","./js/moment-recap.js","./css/decision-polish.css","./css/readability.css",
  "./js/route-history.js","./js/start-sit-ui.js","./css/start-sit.css",
  "./js/trade-alert-dock.js","./js/scroll-chrome.js",
  "./js/arena/stadium-orientation.js","./js/arena/stadium-motion.js","./js/arena/stadium-racer-labels.js","./js/arena/stadium-racer-roster.js","./js/arena/racer-kit-model.js","./js/arena/finish-model.js","./js/arena/finish-presentation.js","./js/arena/racer-character.js","./js/arena/racer-character-art.js","./js/arena/racer-kit-editor.js",
  "./js/pages/arena-stadium.js","./js/pages/arena-viewer.js","./js/arena/stadium-data.js","./js/arena/stadium-model.js","./js/arena/stadium-renderer.js","./js/arena/stadium-director.js","./js/arena/stadium-scene.js","./js/arena/stadium-crowd-model.js","./js/arena/stadium-crowd.js","./js/arena/stadium-feedback.js","./css/stadium-arena.css",
  "./js/home-daily-desk.js","./js/trade-watchlist.js","./css/everyday-desk.css",
  "./css/onair-motion.css",
  "./css/broadcast-nfl.css",
  "./css/league-finish.css","./css/app-shared.css?v=1.652.0","./js/trade-receive-controls.js","./js/trade-offer-search.js","./js/trade-offer-catalog.js","./js/trade-offer-preview.js","./css/trade-book-reading.css","./js/workers/trade-offers.js","./js/tab-scroll-cues.js",
  "./js/player-watchlist-data.js","./js/player-watchlist-model.js","./js/watchlist-alerts.js","./js/player-watchlist-ui.js",
  "./js/loading-presentation.js","./js/home-primary-action.js","./js/home-rhythm.js","./js/home-moment-stories.js","./js/connected-artwork.js","./js/archive-route-motion.js","./js/broadcast-gesture-motion.js",
  "./js/player-form.js","./js/player-game-model.js","./js/player-game-explorer.js",

  "./js/analyzer-scouting.js",
  "./js/nav-highlight.js",
  "./js/dialog-viewport.js","./js/mobile-sheet.js","./js/confirm-sheet.js","./js/activity-center-model.js","./js/activity-center-data.js","./js/activity-center-ui.js","./js/sportsbook-ticket-route.js",
  "./js/ui-motion.js","./js/motion-tokens.js","./js/disclosure-motion.js","./css/clubhouse-reading.css","./js/sheet-drag.js","./js/route-placeholder.js","./js/route-motion.js","./js/swipe-tabs.js","./js/horizontal-swipe.js","./js/home-injury-panel.js","./js/connected-portrait.js","./js/player-card-motion.js",
  "./js/clubhouse-polish.js",

  "./js/trade-routing.js","./js/trade-receipt-ui.js","./js/trade-workspace.js","./js/trade-connected-motion.js","./js/trade-workspace-ui.js","./js/sleeper-links.js","./js/trade-negotiation-model.js","./js/trade-negotiation-data.js","./js/trade-negotiation-ui.js",


  "./assets/home-broadcast-stadium.webp","./assets/dfl-daily-hero.webp","./assets/dfl-daily-splatter.webp","./assets/dfl-daily-champion.webp","./assets/dfl-daily-chip-eater.webp","./assets/dfl-daily-archive.webp","./assets/dfl-daily-rivalry.webp","./assets/dfl-daily-paper.webp","./assets/dfl-daily-wordmark.webp","./assets/dfl-daily-wordmark-medicine.webp","./assets/dfl-daily-ten.webp","./assets/dfl-daily-headline.webp","./js/home-presentation.js","./js/home-lead-story.js",
  "./assets/anniversary-ten.webp","./assets/trade-alert-siren.webp","./css/home-sports-desk.css",
  "./js/league-results.js","./js/game-day-league.js","./js/game-day-dom.js","./js/game-day-panels.js","./js/game-day-moments.js","./js/game-day-moments-model.js",
  "./js/player-quick-actions.js","./js/player-quick-menu.js","./css/premium-actions.css","./js/arena/replay-share-model.js","./js/arena/replay-share.js","./js/player-card-actions.js","./js/player-card.js","./js/player-card-model.js","./js/player-card-summary.js","./css/player-card-reading.css","./js/player-card-data.js","./js/view-memory.js","./js/trade-draft.js","./js/trade-package-limits.js","./js/trade-offer-recheck.js","./js/league-health.js","./js/rivalry-story.js","./js/rivalry-story-model.js","./js/performance-policy.js",
  "./js/share-editorial.js","./js/share-book-slip.js","./fonts/ibm-plex-mono-regular.woff2","./js/share-book-slip-model.js","./js/share-slip-icons.js","./images/share/book-ticket-paper-v1.webp","./js/share-night-game.js","./js/share-night-model.js","./images/share/night-game-stadium-v1.webp","./js/share-layouts.js","./js/share-layout-model.js","./js/share-export-model.js","./fonts/anton-regular.woff2","./fonts/inter-latin-variable.woff2","./fonts/barlow-condensed-800-italic.woff2","./images/share/editorial-paper.webp",
  "./js/game-day-watch.js","./js/game-day-experience-model.js","./js/game-day-player-rows.js","./js/game-day-lineup-comparison.js",
  "./js/game-day-disclosure.js","./js/nfl-game-day.js","./js/live-football-model.js","./js/live-football.js","./js/live-football-data.js","./css/live-football.css","./js/game-day-model.js","./js/game-day.js","./js/game-day-score-motion.js","./js/game-day-moment-effects.js","./js/game-day-matchup-share.js", "./js/matchup-banter.js","./js/matchup-chirp-ui.js", "./js/player-spotlight.js", "./js/player-spotlight-model.js", "./js/player-week-detail-model.js", "./js/player-week-detail-data.js", "./js/player-week-details.js", "./js/nfl-field-model.js","./js/nfl-field-ui.js","./js/nfl-game-center-model.js","./js/nfl-game-center-data.js","./js/nfl-game-center.js","./js/nfl-game-desk-ui.js","./js/nfl-stats-model.js","./js/nfl-scores-fantasy.js","./js/nfl-scores-ui.js", "./js/nfl-scores-icons.js","./css/nfl-scores-mobile.css","./css/premium-finish.css","./js/nfl-stats-ui.js","./css/nfl-gamecast.css","./js/nfl-stadium-ui.js","./js/nfl-game-swipe.js","./js/nfl-fantasy-ui.js","./js/nfl-play-presentation.js","./js/clubhouse-nfl.js","./js/highlight-play-link.js","./js/home-highlight-model.js", "./js/home-highlight-data.js", "./js/home-highlight-ui.js", "./js/home-highlights.js","./js/replay-layout.js","./js/replay-games.js","./js/archive-weeks.js","./js/archive-week-model.js","./css/archive-week-desk.css","./js/replay-window.js","./js/replay-icons.js","./js/replay-media.js","./js/replay-context.js","./js/highlight-browse-model.js","./js/home-matchup-preview.js","./js/clubhouse-team-highlights.js","./js/team-highlight-model.js", "./js/score-temperature.js", "./js/score-vfx.js", "./js/score-vfx-shaders.js",
  "./js/clubhouse-center.js","./js/clubhouse-center-model.js","./js/clubhouse-center-ui.js","./js/clubhouse-matchup-model.js","./js/clubhouse-matchup-cards.js","./js/clubhouse-matchup-live.js",
  "./js/page-disclosure.js", "./js/injury-report-model.js", "./js/injury-report-data.js", "./js/injury-report-ui.js",
  "./js/pages/facts.js","./js/fact-share.js","./js/funfacts.js","./js/clubhouse-play.js","./js/league-trivia.js","./js/league-play-model.js","./js/lineup-lab.js","./js/lineup-lab-ui.js",
  // Complete static dependency graph for startup and the core clubhouse routes.
  "./js/activity.js",
  "./js/aftermath-share.js",
  "./js/arena-duration-ui.js",
  "./js/arena/dfl-sprites.js",
  "./js/arena/landscape-lock.js",
  "./js/arena/sprite-themes.js",
  "./js/brand-ink.js",
  "./js/broadcast-artwork.js",
  "./js/broadcast-deck.js",
  "./js/broadcast-order.js",
  "./js/broadcast-stage.js","./js/broadcast-brief.js","./js/broadcast-edition.js",
  "./js/chip-eaters.js",
  "./js/collapse.js",
  "./js/dfl-scoring.js",
  "./js/draft-order-data.js",
  "./js/draft-order.js",
  "./js/engagement-home.js",
  "./js/experience.js",
  "./js/focus-trap.js",
  "./js/form-layout.js",
  "./js/form-value.js",
  "./js/form.js",
  "./js/funfacts.js",
  "./js/golf-guest.js",
  "./js/golf-join.js",
  "./js/home-slides.js",
  "./js/story-destinations.js",
  "./js/home-week-outlook.js","./js/home-week-flow.js",
  "./js/icons.js",
  "./js/identity-rules.js",
  "./js/image-field.js",
  "./js/image-shrink.js",
  "./js/inline.js",
  "./js/install.js",
  "./js/lazy-css.js",
  "./js/league-photo-feature.js",
  "./js/live-score.js",
  "./js/lore.js",
  "./js/marquee.js",
  "./js/member-theme-scope.js",
  "./js/nfl-teams.js",
  "./js/pages/sportsbook.js",
  "./js/player-presentation.js","./js/trade-player-picker.js","./js/wall-composer.js","./js/wall-photo-viewer.js",
  "./js/power-pulse.js",
  "./js/league-power-model.js","./js/league-power-roster.js","./js/league-power-ui.js",
  "./js/presence.js",
  "./js/profile-identity.js",
  "./js/quick-sleeper-sync.js",

  "./js/sections.js",
  "./js/settings.js",
  "./js/share.js",
  "./js/share-card-style.js",
  "./js/sleeper-bracket.js",
  "./js/sleeper-sync-scope.js",
  "./js/sleeper.js",
  "./js/sportsbook-nav.js",
  "./js/sportsbook-props.js",
  "./js/sportsbook-core-props.js","./js/sportsbook-featured-props.js",
  "./js/sportsbook-fantasy-weeks.js",
  "./js/sportsbook-ticket.js",
  "./js/sync.js",
  "./js/team-analyzer-data.js","./js/analyzer-player-form.js","./js/analyzer-live-refresh.js",
  "./js/analyzer-league-context.js",
  "./js/current-team-names.js", "./js/expert-rankings-model.js", "./js/expert-rankings-data.js", "./js/trade-confidence.js", "./data/expert-ros-ppr.json",
  "./js/team-analyzer.js","./js/player-availability.js","./js/player-value-context.js",
  "./js/trade-player-evidence.js",
  "./js/team-presentation.js", "./js/member-photo.js",
  "./js/team-theme.js",
  "./js/theme.js",
  "./js/ticker-lines.js",
  "./js/trade-alerts.js","./js/trade-receipt-model.js","./js/trade-alert-capture.js","./js/trade-verdict.js","./js/trade-assessment.js","./js/trade-suggestion-quality.js","./js/trade-auto-balance.js","./js/trade-refine-offers.js","./js/trade-package-edits.js","./js/trade-week-forecast.js","./js/trade-target-search.js","./js/trade-decision-ui.js","./js/trade-weekly-outlook.js",
  "./js/update.js",
  "./js/whatsnew.js",
  "https://cdn.jsdelivr.net/npm/@supabase/auth-js@2.112.3/+esm",
  "https://cdn.jsdelivr.net/npm/@supabase/functions-js@2.112.3/+esm",
  "https://cdn.jsdelivr.net/npm/@supabase/phoenix@0.4.5/+esm",
  "https://cdn.jsdelivr.net/npm/@supabase/postgrest-js@2.112.3/+esm",
  "https://cdn.jsdelivr.net/npm/@supabase/realtime-js@2.112.3/+esm",
  "https://cdn.jsdelivr.net/npm/@supabase/storage-js@2.112.3/+esm",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.112.3/+esm",
  "https://cdn.jsdelivr.net/npm/iceberg-js@0.8.1/+esm",
  "https://cdn.jsdelivr.net/npm/tslib@2.8.1/+esm",

  "./js/league-search.js","./js/player-search-index.js","./js/wall-conversations.js","./js/wall-drafts.js","./js/weekly-clubhouse-model.js","./js/weekly-clubhouse-data.js","./js/weekly-clubhouse-ui.js","./js/weekly-clubhouse-share.js","./js/pages/clubhouse.js","./js/wall-reactions.js","./js/sportsbook-loading.js","./js/sportsbook-view-state.js","./js/member-wall.js","./js/pages/wall.js",
  "./js/golf-quick-save-core.js",
  "./js/league-history-week.js",
  "./js/golf-quick-save-state.js",
  "./js/weekly-signal-changes.js",
  "./js/trade-accountability.js",
  "./js/trade-model-health.js",
  "./js/notification-device-state.js",
  "./js/service-worker.js","./js/pickem-state.js","./js/golf-event-status.js","./js/pages/calendar.js",
  "./","./index.html","./manifest.json","./css/stakes.css",
  "./css/tokens.css","./css/style.css","./css/ui.css","./css/screens.css","./css/sportsbook.css","./js/sportsbook-slip.js","./js/sportsbook-pickem.js","./js/pickem-game-context.js","./js/sleeper-prop-import.js","./js/sleeper-prop-import-ui.js","./css/golf.css","./css/home.css","./css/breaking-trade.css","./css/update-gate.css",
  "./js/wall-continuity.js","./js/wall-live.js","./js/sportsbook-fantasy-results.js","./js/sportsbook-live-ticket.js","./js/sportsbook-fantasy-data.js","./js/sportsbook-fantasy-projections.js","./js/sportsbook-live.js","./js/sportsbook-settlement.js","./js/sportsbook-account-motion.js","./js/live-score-refresh.js","./js/score-freshness.js","./js/game-day-readiness.js","./js/matchup-finish.js","./js/matchup-finish-model.js","./css/matchup-finish.css","./js/lineup-alert-model.js","./js/waiver-coach.js","./js/advice-receipts.js","./js/advice-receipts-data.js","./js/advice-receipts-ui.js","./css/advice-receipts.css?v=1.652.0","./js/waiver-history-data.js","./js/waiver-intelligence.js","./js/waiver-intelligence-ui.js","./js/roster-coach-data.js","./js/roster-coach-ui.js","./js/matchup-targets.js","./js/weekly-roasts.js",
  "./js/config.js","./js/app.js","./js/season-nav.js","./js/router.js","./js/connection-recovery.js","./js/ui.js","./js/store.js","./js/supabase.js","./js/members.js","./js/member-preview.js","./js/member-lock.js",
  "./js/app-diagnostics.js","./js/performance.js","./js/performance-findings.js","./js/pages/admin_performance.js","./js/pages/admin_operations.js","./js/breaking-trade.js","./js/custom-alerts.js","./js/league-state.js","./js/league-stakes.js","./js/playoff-race-model.js","./js/playoff-race-data.js","./js/playoff-race-ui.js","./js/playoff-league-scenarios.js","./js/playoff-bracket.js","./js/playoff-simulator-ui.js","./js/playoff-race-moves.js","./js/trade-playoff-link.js","./css/playoff-race.css","./css/home-studio.css","./css/studio-system.css","./css/studio-broadcast.css","./js/home-studio.js","./assets/studio-hero-player.webp","./css/broadcast-photo-edition.css","./css/broadcast-ink-edition.css","./css/football-ink-system.css","./css/football-ink-reactions.css","./css/reading-rhythm.css","./js/football-ink-model.js","./js/football-ink-motion.js","./assets/football-ink-impact.webp","./assets/broadcast-runner-ink.webp","./assets/broadcast-defender-ink.webp","./assets/broadcast-champion-ink.webp","./assets/broadcast-chip-ink.webp","./assets/broadcast-rivalry-ink.webp","./assets/broadcast-ring-ink.webp","./assets/broadcast-record-ink.webp","./assets/broadcast-press-ink.webp","./assets/studio-hero-ink.webp","./assets/football-ink-edge.webp","./assets/broadcast-champion-photo.webp","./assets/broadcast-chip-photo.webp","./assets/broadcast-rivalry-photo.webp","./assets/broadcast-ring-photo.webp","./assets/broadcast-record-photo.webp","./assets/broadcast-press-photo.webp","./assets/studio-stadium-lights.webp","./assets/studio-playoff-ring.webp","./js/workers/playoff-race.js","./js/weekly-briefing.js","./js/roster-next-action.js","./js/pages/stakes.js","./js/sleeper-sync-schedule.js",
  "./js/notifications.js","./js/notification-core.js","./js/notify-nudge.js","./js/profile-notifications.js","./js/weekly-outlook.js","./js/trade-desk.js",
  "./js/trade-editor.js","./js/pages/trade.js","./js/player-history.js","./js/season-outlook.js","./js/league-trajectory.js","./js/trend-panel.js","./js/weekly-outlook-panel.js","./css/weekly-outlook.css","./js/pages/notifications.js","./js/pages/admin_notifications.js","./css/notifications.css","./icons/badge-96.png",
  "./js/pages/home.js","./js/home-clubhouse.js","./js/next-move.js","./js/pages/golf.js","./js/golf-theme.js","./js/golf-event-modes.js","./js/golf-gps-course-map.js","./js/golf-gps-distance.js","./js/golf-gps-beta.js","./js/golf-gps-red-trail-beta.js","./js/golf-gps-rolla-beta.js","./js/golf-gps-imported.js","./js/nav-neutral.js",
  "./js/golf-tournament-beta.js","./js/golf-tournament-beta-format.js","./js/golf-tournament-beta-rules.js","./js/golf-score-result.js","./js/golf-club-recommendation.js","./js/golf-offline.js","./js/golf-battle.js","./js/golf-board.js",
  /* The rendering marks, not the launcher icons. app-512.png was 232KB of
     precache for an image the page never draws - only the OS reads it, at
     install time, when there is by definition a network. The splash mark and
     brand mark ARE drawn on first paint and were not cached at all. */
  /* The soft opening/update halo now belongs to the offline shell. */
  "./icons/dfl-logo-512.webp","./icons/dfl-logo-64.webp","./assets/loading-soft-halo.webp",
  "./icons/app-192.png","./icons/app-192-1410.png","./icons/dfl-logo-tile-256.webp","./icons/apple-touch-icon-1410.png","./icons/favicon-64-1410.png"
];
// The worker imports the manifest into its own installed script resources.
// A missing or mismatched bundle cannot activate under the new release label.
if(typeof importScripts==='function'){
  importScripts('./js/bundle/1.652.0/precache.js');
  if(self.DFL_BUNDLE_RELEASE!==CACHE_NAME.slice(APP_CACHE_PREFIX.length)||!Array.isArray(self.DFL_BUNDLE_SHELL)||!self.DFL_BUNDLE_SHELL.length)throw Error('Application bundle release mismatch');
}
const BUNDLED_STYLES=new Set(self.DFL_BUNDLE_STYLES||[]);
const PRECACHE = self.DFL_BUNDLE_SHELL
  ? [...APP_SHELL.filter(path=>!path.startsWith('./js/')&&!BUNDLED_STYLES.has(path)), ...self.DFL_BUNDLE_SHELL, './js/workers/trade-offers.js','./js/workers/playoff-race.js']
  : APP_SHELL;
// Cache the one opening image with the shell; defer other decorative artwork.
const LEGACY_INSTALL=PRECACHE.filter(path=>path==='./assets/loading-soft-halo.webp'||!/^\.\/(assets|images)\//.test(path));
const STARTUP_FILES=self.DFL_BUNDLE_STARTUP&&self.DFL_BOOT_ASSETS?[...self.DFL_BOOT_ASSETS,...self.DFL_BUNDLE_STARTUP]:LEGACY_INSTALL;
let installedFiles=new Set(STARTUP_FILES);
// Only compiled modules are used in production; the pinned SDK is bundled locally.
const EXTRA_CACHE=PRECACHE.filter(path=>!installedFiles.has(path)&&(!self.DFL_BUNDLE_STARTUP||!/^https?:/.test(path)));
async function installFiles(){
  const files=new Set(STARTUP_FILES);
  if(self.DFL_BUNDLE_ROUTES){
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of clients){
      if(!client.url.startsWith(self.registration.scope))continue;
      const route=new URL(client.url).hash.replace(/^#\//,'').split('?')[0]||'home';
      for(const file of [...(self.DFL_BUNDLE_ROUTES[route]||[]),...(self.DFL_ROUTE_ASSETS?.[route]||[])])files.add(file);
    }
  }
  installedFiles=files;
  return [...files];
}
const BUNDLE_URLS=new Set((self.DFL_BUNDLE_SHELL||[]).map(path=>new URL(path,self.registration.scope).href));
const SHELL_URLS = new Set(PRECACHE.map(path => new URL(path, self.registration.scope).href.split('?')[0]));
let warming=null,warmAllowed=false;
self.addEventListener('message',event=>{
  if(event.data?.type==='DFL_APP_RELEASE')event.ports?.[0]?.postMessage({release:CACHE_NAME.slice(APP_CACHE_PREFIX.length)});
  if(!event.source?.url?.startsWith(self.registration.scope))return;
  if(event.data?.type==='DFL_CACHE_PAUSE')warmAllowed=false;
  if(event.data?.type==='DFL_CACHE_EXTRAS'){
    warmAllowed=true;
    warming||=retireReleaseCaches().then(()=>cacheAssets(EXTRA_CACHE,2,true)).finally(()=>warming=null);
    event.waitUntil(warming);
  }
});
async function cacheAssets(urls,limit=6,optional=false){
  const c=await caches.open(CACHE_NAME);let index=0;
  const missing=[];
  // A new worker must revalidate even a still-fresh browser HTTP entry;
  // otherwise its new app-cache name can contain the previous release's code.
  await Promise.all(Array.from({length:Math.min(limit,urls.length)},async()=>{while(index<urls.length){
    if(optional&&!warmAllowed)return;
    const url=urls[index++];
    if(optional&&installedFiles.has(url))continue;
    const signal=typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(optional?8000:12000):undefined;
    const request=revalidating(new Request(new URL(url,self.registration.scope),{priority:optional?'low':'high',signal}));
    if(optional&&await c.match(request))continue;
    try{
      if(BUNDLE_URLS.has(request.url)){
        const response=await fetch(request);
        if(!response.ok||!/javascript|ecmascript/.test(response.headers.get('content-type')||''))throw Error(`Application module unavailable: ${url}`);
        await c.put(request,response);
      }else await c.add(request);
    }catch(error){
      if(!optional&&(self.DFL_BUNDLE_STARTUP||BUNDLE_URLS.has(request.url)))throw error;
      missing.push(url);
    }
  }}));
  if(missing.length)console.warn("[sw] not precached:",missing);
}
self.addEventListener("install",e=>e.waitUntil(installFiles().then(files=>cacheAssets(files)).then(()=>self.skipWaiting())));
function retireReleaseCaches(){return caches.keys().then(keys=>Promise.all(keys
  /* Retire old app shells only. Sleeper data caches have their own expiry
     rules and must survive a DFL release. */
  .filter(k=>k.startsWith(APP_CACHE_PREFIX)&&k!==CACHE_NAME&&k!==IMAGE_CACHE_NAME)
  .map(k=>caches.delete(k))))}
self.addEventListener("activate",e=>e.waitUntil(retireReleaseCaches().then(()=>self.clients.claim())));
function revalidating(request){try{return new Request(request,{cache:request.cache==="no-store"?"no-store":"no-cache"});}catch{return request;}}
async function refreshCached(request){
  try{
    const response=await fetch(revalidating(request));
    if(response.ok){const copy=response.clone();await caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}
    return response;
  }catch{return null;}
}
function usableCached(response,request){
  if(!response)return false;
  const type=response.headers.get("content-type")||"";
  if(request.destination==="style")return type.includes("text/css");
  if(request.destination==="script")return /javascript|ecmascript/.test(type);
  if(request.mode==="navigate")return type.includes("text/html");
  return true;
}
function imageRequest(request,url){
  return request.destination==="image"||/\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/i.test(url.pathname)
    ||url.hostname==="sleepercdn.com"&&/^\/(?:avatars|content\/nfl\/players)\//.test(url.pathname);
}
function usableImage(response,request){
  // Cross-origin <img> responses are opaque; their bytes cannot be inspected.
  return !!response&&(response.type==="opaque"?request.mode==="no-cors":response.ok&&/^image\//i.test(response.headers.get("content-type")||""));
}
async function freshImage(request){
  let cache=null,appCache=null,saved=null;
  try{cache=await caches.open(IMAGE_CACHE_NAME);appCache=await caches.open(CACHE_NAME);saved=await cache.match(request)||await appCache.match(request);}catch{}
  const fallback=usableImage(saved,request)?saved:null;
  const checked=imageChecks.get(request.url),age=Date.now()-checked;
  const explicit=["reload","no-cache","no-store"].includes(request.cache);
  if(fallback&&(self.navigator?.onLine===false||!explicit&&checked!=null&&age>=0&&age<IMAGE_RECHECK_MS))return fallback;
  const controller=typeof AbortController!=="undefined"?new AbortController():null;
  const timeout=controller?setTimeout(()=>controller.abort(),fallback?2500:12000):null;
  try{
    // Keep the exact URL, credentials and signed query. Revalidate the browser
    // HTTP cache too, before giving this request its first displayed pixels.
    const reload=revalidating(request);
    const response=await fetch(controller?new Request(reload,{signal:controller.signal}):reload);
    if(usableImage(response,request)){
      const host=new URL(request.url).hostname;
      const publicOpaque=response.type!=="opaque"||CDN_HOSTS.has(host)||host==="sleepercdn.com"||host.endsWith(".supabase.co");
      if(cache&&publicOpaque&&request.cache!=="no-store"&&!/\b(?:no-store|private)\b/i.test(response.headers.get("cache-control")||"")){
        try{
          await cache.put(request,response.clone());
          imageChecks.delete(request.url);imageChecks.set(request.url,Date.now());
          while(imageChecks.size>IMAGE_CACHE_LIMIT)imageChecks.delete(imageChecks.keys().next().value);
          // Bound accumulated photos without an interval or a scan on every hit.
          if(++imageWrites%16===0){
            imageMaintenance=imageMaintenance.catch(()=>{}).then(async()=>{
              const keys=await cache.keys();
              await Promise.all(keys.slice(0,Math.max(0,keys.length-IMAGE_CACHE_LIMIT)).map(key=>cache.delete(key)));
            });
            await imageMaintenance.catch(()=>{});
          }
        }catch{/* An image must still display when device storage is full. */}
      }else{imageChecks.delete(request.url);await cache?.delete(request).catch(()=>{});await appCache?.delete(request).catch(()=>{});}
      return response;
    }
    // An explicit removal should use the page's image fallback, not resurrect
    // an older portrait on the next offline visit.
    if(response.status===404||response.status===410){await cache?.delete(request).catch(()=>{});await appCache?.delete(request).catch(()=>{});imageChecks.delete(request.url);return response;}
    return fallback||Response.error();
  }catch{return fallback||Response.error();}
  finally{if(timeout!==null)clearTimeout(timeout);}
}
function loadImage(request){
  const key=[request.url,request.cache,request.mode,request.credentials].join('|');
  let pending=imageLoads.get(key);
  if(!pending){pending=freshImage(request).finally(()=>imageLoads.delete(key));imageLoads.set(key,pending);}
  return pending.then(response=>response.clone());
}
self.addEventListener("fetch",event=>{
  const{request}=event;if(request.method!=="GET")return;const url=new URL(request.url);
  // Images have their own release-scoped cache. Supabase photo requests are
  // included here; league/API requests below keep their existing data policy.
  if(imageRequest(request,url)){
    if(request.headers?.has('authorization')||request.headers?.has('range')){event.respondWith(fetch(revalidating(request)));return;}
    const image=loadImage(request);event.respondWith(image);event.waitUntil(image.then(()=>{},()=>{}));return;
  }
  if(url.hostname.endsWith("supabase.co")||url.hostname.endsWith("sleeper.app")||url.pathname.endsWith("/version.txt"))return;
  // Only the app entry points use the cached app document. Standalone pages
  // and directly opened images must receive their own network responses.
  const scopePath=new URL(self.registration.scope).pathname;
  const appNavigation=request.mode==="navigate"&&(url.pathname===scopePath||url.pathname===`${scopePath}index.html`);
  const shellRequest=url.origin===location.origin&&(appNavigation||SHELL_URLS.has(url.href.split("?")[0]));
  if(shellRequest){
    // Release-scoped bundles are immutable. A normal cached import does not
    // need another background download; explicit reload/retry still revalidates.
    if(BUNDLE_URLS.has(url.href.split('?')[0])&&!["reload","no-cache","no-store"].includes(request.cache)){
      event.respondWith((async()=>{
        const cache=await caches.open(CACHE_NAME),candidate=await cache.match(request,{ignoreSearch:true});
        if(usableCached(candidate,request))return candidate;
        const fresh=await refreshCached(request);return usableCached(fresh,request)?fresh:Response.error();
      })());return;
    }
    const refreshRequest=appNavigation?new Request(new URL("./index.html",self.registration.scope),{credentials:"same-origin"}):request;
    const refresh=refreshCached(refreshRequest);
    event.waitUntil(refresh.then(()=>{}));
    /* Update navigation and explicit asset refetches must wait for the network,
       otherwise a fresh version label can still boot cached, older modules. */
    if((appNavigation&&url.searchParams.has("u"))||["reload","no-cache","no-store"].includes(request.cache)){
      event.respondWith((async()=>{
        const fresh=await refresh;
        if(usableCached(fresh,request))return fresh;
        const cache=await caches.open(CACHE_NAME);
        const fallback=await cache.match(refreshRequest,{ignoreSearch:true});
        return usableCached(fallback,request)?fallback:Response.error();
      })());
      return;
    }
    event.respondWith((async()=>{
      // A retired worker's late refresh can recreate its cache after activation.
      // Never borrow those older modules for the current release.
      const cache=await caches.open(CACHE_NAME);
      const candidate=appNavigation
        ?await cache.match(refreshRequest,{ignoreSearch:true})||await cache.match(request,{ignoreSearch:true})
        :await cache.match(request,{ignoreSearch:true});
      const cached=usableCached(candidate,request)?candidate:null;
      if(cached)return cached;
      return await refresh||Response.error();
    })());
    return;
  }
  event.respondWith(fetch(revalidating(request)).then(response=>{
    if(response.ok&&(url.origin===location.origin||CDN_HOSTS.has(url.hostname))){const copy=response.clone();caches.open(CACHE_NAME).then(c=>c.put(request,copy));}
    return response;
  }).catch(async()=>{
    const cache=await caches.open(CACHE_NAME);
    return await cache.match(request)||(url.origin!==location.origin?await caches.match(request):null)||Response.error();
  }));
});

/* Web Push arrives here even while the installed app is closed. Payloads are
   deliberately small and every destination is an internal hash route. */
self.addEventListener("push", event => {
  let data = {};
  try { data = event.data?.json() || {}; } catch { data = { body: event.data?.text() || "" }; }
  // A delayed injury alert is useless once its starter has kicked off.
  if(data.expiresAt&&(!Number.isFinite(Date.parse(data.expiresAt))||Date.parse(data.expiresAt)<=Date.now()))return;
  const url = /^#\/[a-z0-9-]+(?:\?[^\s]*)?$/i.test(data.url || "") ? data.url : "#/notifications";
  /*
    THE BADGE IS NOT THE APP ICON, AND USING THE APP ICON FOR IT IS WHY THE
    STATUS BAR SHOWED A WHITE BOX.

    Android throws away the badge's colour and keeps ONLY its alpha channel, so
    every opaque pixel becomes solid white. app-192.png is a full-bleed seal
    with no transparency, which is a perfect white square by the time Android
    is done with it. badge-96.png is the shape drawn in transparency instead.

    Fixed here rather than taken from the payload, so a sender cannot put a
    colour icon back in this slot - and so the fix lands with the service
    worker, without waiting on an Edge Function deploy.

    renotify needs a tag, which is always set below. Without it a second
    notification silently replaces the first: no sound, no buzz, no banner.
  */
  const refreshClients=Promise.resolve(self.clients?.matchAll({type:'window',includeUncontrolled:true})).then(clients=>{
    for(const client of clients||[])if(client.visibilityState==='visible'&&client.url.startsWith(self.registration.scope))client.postMessage({type:'DFL_NOTIFICATION_AVAILABLE',messageId:data.messageId||null});
  }).catch(()=>{});
  event.waitUntil(Promise.all([refreshClients,self.registration.showNotification(data.title || "DFL HQ", {
    body: data.body || "You have a new league update.",
    icon: data.icon || "icons/app-192-1410.png",
    badge: "icons/badge-96.png",
    tag: data.messageId ? `dfl-notification-${data.messageId}` : "dfl-notification",
    renotify: data.category !== "wall" && data.category !== "matchup_moments",
    vibrate: [90, 60, 90],
    data: { url, messageId: data.messageId || null },
  })]));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const route=event.notification.data?.url;
  const target = new URL(/^#\/[a-z0-9-]+(?:\?[^\s]*)?$/i.test(route||'')?route:'#/notifications', self.registration.scope).href;
  event.waitUntil((async()=>{
    let clients=[];try{clients=await self.clients.matchAll({type:'window',includeUncontrolled:true})}catch{/* Open a fresh DFL window below. */}
    // A shared origin can host several unrelated apps. Only reuse this scope.
    const existing=clients.filter(client=>client.url.startsWith(self.registration.scope)).sort((a,b)=>Number(b.visibilityState==='visible')-Number(a.visibilityState==='visible'));
    for(const client of existing)try{const navigated=await client.navigate(target);if(navigated){await navigated.focus();return}}catch{/* A closing tab must not swallow the notification tap. */}
    return self.clients.openWindow(target);
  })());
});
