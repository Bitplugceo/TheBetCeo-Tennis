# TheBetCeo Tennis 🎾

<!-- FILES START: written by node tools/audit.mjs --write -->

## 📂 The code, in small files

Every subject stands alone in its own folder. Tap a folder to open it, or tap a file below.

| | Subject | Folder | Files |
|---|---|---|---|
| 01 | **Start of the page: first safety, addresses, storage, buttons** | [`parts/01-start`](parts/01-start) | 5 |
| 03 | **Leagues and teams** | [`parts/03-leagues-and-teams`](parts/03-leagues-and-teams) | 1 |
| 04 | **Where games, results and statistics come from** | [`parts/04-data-sources`](parts/04-data-sources) | 6 |
| 05 | **Games of the day and betting lines** | [`parts/05-games-and-lines`](parts/05-games-and-lines) | 4 |
| 06 | **Last matches (form) and head to head** | [`parts/06-form-and-meetings`](parts/06-form-and-meetings) | 3 |
| 08 | **The engine: the numbers behind a prediction** | [`parts/08-engine`](parts/08-engine) | 18 |
| 09 | **Predict page: from the numbers to the pick** | [`parts/09-predict`](parts/09-predict) | 9 |
| 10 | **Tracked Picks page** | [`parts/10-tracked-picks`](parts/10-tracked-picks) | 11 |
| 11 | **Settling picks: win, loss, push** | [`parts/11-settle-picks`](parts/11-settle-picks) | 3 |
| 12 | **Learner** | [`parts/12-learner`](parts/12-learner) | 5 |
| 14 | **Auto Parlay** | [`parts/14-auto-parlay`](parts/14-auto-parlay) | 24 |
| 15 | **Results by match and reports** | [`parts/15-results-and-reports`](parts/15-results-and-reports) | 5 |
| 16 | **Debug** | [`parts/16-debug`](parts/16-debug) | 7 |
| 17 | **Phone app: messages, storage, refresh, cloud copy** | [`parts/17-phone-app`](parts/17-phone-app) | 6 |
| 18 | **Look: colours, sizes, places** | [`parts/18-look`](parts/18-look) | 33 |
| 19 | **Server** | [`parts/19-server`](parts/19-server) | 13 |
| 20 | **Files that all six engines share** | [`engine`](engine), [`shared`](shared) | 23 |
| 21 | **Server: its other files** | [`worker`](worker) | 61 |
| 22 | **App: service worker and small pages** | front folder | 2 |
| 23 | **Jobs and tools that run on GitHub** | [`tools`](tools) | 50 |
| 24 | **Timers on GitHub** | [`.github/workflows`](.github/workflows) | 8 |

### Every file

<details>
<summary><b>01. Start of the page: first safety, addresses, storage, buttons</b> (5)</summary>

- [parts/ORDER-index.html](parts/ORDER-index.html)
- [parts/01-start/01-addresses.js](parts/01-start/01-addresses.js)
- [parts/01-start/02-boot-errors-02.js](parts/01-start/02-boot-errors-02.js)
- [parts/01-start/02-boot-errors.js](parts/01-start/02-boot-errors.js)
- [parts/01-start/03-boot.js](parts/01-start/03-boot.js)

</details>

<details>
<summary><b>03. Leagues and teams</b> (1)</summary>

- [parts/03-leagues-and-teams/01-league-picker.js](parts/03-leagues-and-teams/01-league-picker.js)

</details>

<details>
<summary><b>04. Where games, results and statistics come from</b> (6)</summary>

- [parts/04-data-sources/01-fetch-json.js](parts/04-data-sources/01-fetch-json.js)
- [parts/04-data-sources/02-gismo-competition-meta-02.js](parts/04-data-sources/02-gismo-competition-meta-02.js)
- [parts/04-data-sources/02-gismo-competition-meta.js](parts/04-data-sources/02-gismo-competition-meta.js)
- [parts/04-data-sources/03-load-player-history-02.js](parts/04-data-sources/03-load-player-history-02.js)
- [parts/04-data-sources/03-load-player-history.js](parts/04-data-sources/03-load-player-history.js)
- [parts/04-data-sources/04-fetch-stats.js](parts/04-data-sources/04-fetch-stats.js)

</details>

<details>
<summary><b>05. Games of the day and betting lines</b> (4)</summary>

- [parts/05-games-and-lines/01-load-fixtures-02.js](parts/05-games-and-lines/01-load-fixtures-02.js)
- [parts/05-games-and-lines/01-load-fixtures.js](parts/05-games-and-lines/01-load-fixtures.js)
- [parts/05-games-and-lines/02-v2-fetch-lines.js](parts/05-games-and-lines/02-v2-fetch-lines.js)
- [parts/05-games-and-lines/03-lines-now.js](parts/05-games-and-lines/03-lines-now.js)

</details>

<details>
<summary><b>06. Last matches (form) and head to head</b> (3)</summary>

- [parts/06-form-and-meetings/01-v2-ledger-record.js](parts/06-form-and-meetings/01-v2-ledger-record.js)
- [parts/06-form-and-meetings/02-v2-ledger-sync.js](parts/06-form-and-meetings/02-v2-ledger-sync.js)
- [parts/06-form-and-meetings/03-last5-ui.js](parts/06-form-and-meetings/03-last5-ui.js)

</details>

<details>
<summary><b>08. The engine: the numbers behind a prediction</b> (18)</summary>

- [parts/08-engine/01-form-02.js](parts/08-engine/01-form-02.js)
- [parts/08-engine/01-form.js](parts/08-engine/01-form.js)
- [parts/08-engine/02-v2-evaluate-02.js](parts/08-engine/02-v2-evaluate-02.js)
- [parts/08-engine/02-v2-evaluate-03.js](parts/08-engine/02-v2-evaluate-03.js)
- [parts/08-engine/02-v2-evaluate.js](parts/08-engine/02-v2-evaluate.js)
- [parts/08-engine/03-saved-rows.js](parts/08-engine/03-saved-rows.js)
- [parts/08-engine/04-min-edge-html.js](parts/08-engine/04-min-edge-html.js)
- [parts/08-engine/05-v2-bind-inputs.js](parts/08-engine/05-v2-bind-inputs.js)
- [parts/08-engine/06-v2-calibration.js](parts/08-engine/06-v2-calibration.js)
- [parts/08-engine/07-tn-v2-learn-css.js](parts/08-engine/07-tn-v2-learn-css.js)
- [parts/08-engine/08-shadow-core-02.js](parts/08-engine/08-shadow-core-02.js)
- [parts/08-engine/08-shadow-core.js](parts/08-engine/08-shadow-core.js)
- [parts/08-engine/09-shadow-context-02.js](parts/08-engine/09-shadow-context-02.js)
- [parts/08-engine/09-shadow-context.js](parts/08-engine/09-shadow-context.js)
- [parts/08-engine/10-live-learn-02.js](parts/08-engine/10-live-learn-02.js)
- [parts/08-engine/10-live-learn-03.js](parts/08-engine/10-live-learn-03.js)
- [parts/08-engine/10-live-learn.js](parts/08-engine/10-live-learn.js)
- [parts/08-engine/11-sportybet-first.js](parts/08-engine/11-sportybet-first.js)

</details>

<details>
<summary><b>09. Predict page: from the numbers to the pick</b> (9)</summary>

- [parts/09-predict/01-page-league-section-02.html](parts/09-predict/01-page-league-section-02.html)
- [parts/09-predict/01-page-league-section.html](parts/09-predict/01-page-league-section.html)
- [parts/09-predict/02-page-b-xt-section-02.html](parts/09-predict/02-page-b-xt-section-02.html)
- [parts/09-predict/02-page-b-xt-section.html](parts/09-predict/02-page-b-xt-section.html)
- [parts/09-predict/03-clear-inputs.js](parts/09-predict/03-clear-inputs.js)
- [parts/09-predict/04-fast-apply.js](parts/09-predict/04-fast-apply.js)
- [parts/09-predict/05-v2-run-engine-02.js](parts/09-predict/05-v2-run-engine-02.js)
- [parts/09-predict/05-v2-run-engine.js](parts/09-predict/05-v2-run-engine.js)
- [parts/09-predict/06-boxes-are-read-only.js](parts/09-predict/06-boxes-are-read-only.js)

</details>

<details>
<summary><b>10. Tracked Picks page</b> (11)</summary>

- [parts/10-tracked-picks/01-page-tracker-analytics-panel.html](parts/10-tracked-picks/01-page-tracker-analytics-panel.html)
- [parts/10-tracked-picks/02-restore-picks-02.js](parts/10-tracked-picks/02-restore-picks-02.js)
- [parts/10-tracked-picks/02-restore-picks.js](parts/10-tracked-picks/02-restore-picks.js)
- [parts/10-tracked-picks/03-tracker-save.js](parts/10-tracked-picks/03-tracker-save.js)
- [parts/10-tracked-picks/04-one-pick.js](parts/10-tracked-picks/04-one-pick.js)
- [parts/10-tracked-picks/05-sync-picks-to-worker.js](parts/10-tracked-picks/05-sync-picks-to-worker.js)
- [parts/10-tracked-picks/06-poll-live-game-clocks-impl.js](parts/10-tracked-picks/06-poll-live-game-clocks-impl.js)
- [parts/10-tracked-picks/07-pull-worker-picks.js](parts/10-tracked-picks/07-pull-worker-picks.js)
- [parts/10-tracked-picks/08-render-tracker.js](parts/10-tracked-picks/08-render-tracker.js)
- [parts/10-tracked-picks/09-tracker-fullscreen-02.js](parts/10-tracked-picks/09-tracker-fullscreen-02.js)
- [parts/10-tracked-picks/09-tracker-fullscreen.js](parts/10-tracked-picks/09-tracker-fullscreen.js)

</details>

<details>
<summary><b>11. Settling picks: win, loss, push</b> (3)</summary>

- [parts/11-settle-picks/01-auto-settle.js](parts/11-settle-picks/01-auto-settle.js)
- [parts/11-settle-picks/02-manual-score-actual.js](parts/11-settle-picks/02-manual-score-actual.js)
- [parts/11-settle-picks/03-open-manual-settle.js](parts/11-settle-picks/03-open-manual-settle.js)

</details>

<details>
<summary><b>12. Learner</b> (5)</summary>

- [parts/12-learner/01-league-trust-html.js](parts/12-learner/01-league-trust-html.js)
- [parts/12-learner/02-learn-note.js](parts/12-learner/02-learn-note.js)
- [parts/12-learner/03-past-rows.js](parts/12-learner/03-past-rows.js)
- [parts/12-learner/04-v2-learning-html.js](parts/12-learner/04-v2-learning-html.js)
- [parts/12-learner/05-v2-upgrades-html.js](parts/12-learner/05-v2-upgrades-html.js)

</details>

<details>
<summary><b>14. Auto Parlay</b> (24)</summary>

- [parts/14-auto-parlay/01-page-ap-modal.html](parts/14-auto-parlay/01-page-ap-modal.html)
- [parts/14-auto-parlay/02-load-02.js](parts/14-auto-parlay/02-load-02.js)
- [parts/14-auto-parlay/02-load.js](parts/14-auto-parlay/02-load.js)
- [parts/14-auto-parlay/03-predict-one-now-02.js](parts/14-auto-parlay/03-predict-one-now-02.js)
- [parts/14-auto-parlay/03-predict-one-now-03.js](parts/14-auto-parlay/03-predict-one-now-03.js)
- [parts/14-auto-parlay/03-predict-one-now.js](parts/14-auto-parlay/03-predict-one-now.js)
- [parts/14-auto-parlay/04-tracked-picks-for-02.js](parts/14-auto-parlay/04-tracked-picks-for-02.js)
- [parts/14-auto-parlay/04-tracked-picks-for.js](parts/14-auto-parlay/04-tracked-picks-for.js)
- [parts/14-auto-parlay/05-render-02.js](parts/14-auto-parlay/05-render-02.js)
- [parts/14-auto-parlay/05-render.js](parts/14-auto-parlay/05-render.js)
- [parts/14-auto-parlay/06-render-all-games-02.js](parts/14-auto-parlay/06-render-all-games-02.js)
- [parts/14-auto-parlay/06-render-all-games.js](parts/14-auto-parlay/06-render-all-games.js)
- [parts/14-auto-parlay/07-validate-legs-02.js](parts/14-auto-parlay/07-validate-legs-02.js)
- [parts/14-auto-parlay/07-validate-legs.js](parts/14-auto-parlay/07-validate-legs.js)
- [parts/14-auto-parlay/08-book-slip-now-02.js](parts/14-auto-parlay/08-book-slip-now-02.js)
- [parts/14-auto-parlay/08-book-slip-now.js](parts/14-auto-parlay/08-book-slip-now.js)
- [parts/14-auto-parlay/09-run-split-02.js](parts/14-auto-parlay/09-run-split-02.js)
- [parts/14-auto-parlay/09-run-split.js](parts/14-auto-parlay/09-run-split.js)
- [parts/14-auto-parlay/10-run-random-02.js](parts/14-auto-parlay/10-run-random-02.js)
- [parts/14-auto-parlay/10-run-random.js](parts/14-auto-parlay/10-run-random.js)
- [parts/14-auto-parlay/11-bind-02.js](parts/14-auto-parlay/11-bind-02.js)
- [parts/14-auto-parlay/11-bind.js](parts/14-auto-parlay/11-bind.js)
- [parts/14-auto-parlay/12-lock-rank-02.js](parts/14-auto-parlay/12-lock-rank-02.js)
- [parts/14-auto-parlay/12-lock-rank.js](parts/14-auto-parlay/12-lock-rank.js)

</details>

<details>
<summary><b>15. Results by match and reports</b> (5)</summary>

- [parts/15-results-and-reports/01-report-html.js](parts/15-results-and-reports/01-report-html.js)
- [parts/15-results-and-reports/02-results-by-match-1-02.js](parts/15-results-and-reports/02-results-by-match-1-02.js)
- [parts/15-results-and-reports/02-results-by-match-1-03.js](parts/15-results-and-reports/02-results-by-match-1-03.js)
- [parts/15-results-and-reports/02-results-by-match-1.js](parts/15-results-and-reports/02-results-by-match-1.js)
- [parts/15-results-and-reports/03-results-by-match-2.js](parts/15-results-and-reports/03-results-by-match-2.js)

</details>

<details>
<summary><b>16. Debug</b> (7)</summary>

- [parts/16-debug/01-tn-data.js](parts/16-debug/01-tn-data.js)
- [parts/16-debug/02-count-now.js](parts/16-debug/02-count-now.js)
- [parts/16-debug/03-trigger-tracker-military-raid.js](parts/16-debug/03-trigger-tracker-military-raid.js)
- [parts/16-debug/04-debug-panel-02.js](parts/16-debug/04-debug-panel-02.js)
- [parts/16-debug/04-debug-panel.js](parts/16-debug/04-debug-panel.js)
- [parts/16-debug/05-update-tracker-insights-button.js](parts/16-debug/05-update-tracker-insights-button.js)
- [parts/16-debug/06-health-html.js](parts/16-debug/06-health-html.js)

</details>

<details>
<summary><b>17. Phone app: messages, storage, refresh, cloud copy</b> (6)</summary>

- [parts/17-phone-app/01-refresh-fab.js](parts/17-phone-app/01-refresh-fab.js)
- [parts/17-phone-app/02-app-notify-02.js](parts/17-phone-app/02-app-notify-02.js)
- [parts/17-phone-app/02-app-notify.js](parts/17-phone-app/02-app-notify.js)
- [parts/17-phone-app/03-app-fullbleed.js](parts/17-phone-app/03-app-fullbleed.js)
- [parts/17-phone-app/04-refresh-on-open-02.js](parts/17-phone-app/04-refresh-on-open-02.js)
- [parts/17-phone-app/04-refresh-on-open.js](parts/17-phone-app/04-refresh-on-open.js)

</details>

<details>
<summary><b>18. Look: colours, sizes, places</b> (33)</summary>

- [parts/18-look/01-engine-1-ffffff-dark-mode-02.css](parts/18-look/01-engine-1-ffffff-dark-mode-02.css)
- [parts/18-look/01-engine-1-ffffff-dark-mode-03.css](parts/18-look/01-engine-1-ffffff-dark-mode-03.css)
- [parts/18-look/01-engine-1-ffffff-dark-mode-04.css](parts/18-look/01-engine-1-ffffff-dark-mode-04.css)
- [parts/18-look/01-engine-1-ffffff-dark-mode.css](parts/18-look/01-engine-1-ffffff-dark-mode.css)
- [parts/18-look/02-engine-2-dark-mode-section-toggle-02.css](parts/18-look/02-engine-2-dark-mode-section-toggle-02.css)
- [parts/18-look/02-engine-2-dark-mode-section-toggle-03.css](parts/18-look/02-engine-2-dark-mode-section-toggle-03.css)
- [parts/18-look/02-engine-2-dark-mode-section-toggle-04.css](parts/18-look/02-engine-2-dark-mode-section-toggle-04.css)
- [parts/18-look/02-engine-2-dark-mode-section-toggle.css](parts/18-look/02-engine-2-dark-mode-section-toggle.css)
- [parts/18-look/03-engine-3-edge-lab-tracked-picks-table-02.css](parts/18-look/03-engine-3-edge-lab-tracked-picks-table-02.css)
- [parts/18-look/03-engine-3-edge-lab-tracked-picks-table-03.css](parts/18-look/03-engine-3-edge-lab-tracked-picks-table-03.css)
- [parts/18-look/03-engine-3-edge-lab-tracked-picks-table-04.css](parts/18-look/03-engine-3-edge-lab-tracked-picks-table-04.css)
- [parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css](parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css)
- [parts/18-look/04-engine-4-engine-alert-manual-settle-card-02.css](parts/18-look/04-engine-4-engine-alert-manual-settle-card-02.css)
- [parts/18-look/04-engine-4-engine-alert-manual-settle-card-03.css](parts/18-look/04-engine-4-engine-alert-manual-settle-card-03.css)
- [parts/18-look/04-engine-4-engine-alert-manual-settle-card-04.css](parts/18-look/04-engine-4-engine-alert-manual-settle-card-04.css)
- [parts/18-look/04-engine-4-engine-alert-manual-settle-card-05.css](parts/18-look/04-engine-4-engine-alert-manual-settle-card-05.css)
- [parts/18-look/04-engine-4-engine-alert-manual-settle-card.css](parts/18-look/04-engine-4-engine-alert-manual-settle-card.css)
- [parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-02.css](parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-02.css)
- [parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-03.css](parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-03.css)
- [parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-04.css](parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-04.css)
- [parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css](parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css)
- [parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-02.css](parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-02.css)
- [parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-03.css](parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-03.css)
- [parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-04.css](parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-04.css)
- [parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css](parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css)
- [parts/18-look/07-theme.js](parts/18-look/07-theme.js)
- [parts/18-look/08-league-picker.css](parts/18-look/08-league-picker.css)
- [parts/18-look/09-auto-parlay-02.css](parts/18-look/09-auto-parlay-02.css)
- [parts/18-look/09-auto-parlay-03.css](parts/18-look/09-auto-parlay-03.css)
- [parts/18-look/09-auto-parlay.css](parts/18-look/09-auto-parlay.css)
- [parts/18-look/10-copy-confirm.js](parts/18-look/10-copy-confirm.js)
- [parts/18-look/11-tracker-fullscreen.css](parts/18-look/11-tracker-fullscreen.css)
- [parts/18-look/12-touch-area.css](parts/18-look/12-touch-area.css)

</details>

<details>
<summary><b>19. Server</b> (13)</summary>

- [parts/ORDER-worker-backend.js](parts/ORDER-worker-backend.js)
- [parts/19-server/01-sporty-route-02.js](parts/19-server/01-sporty-route-02.js)
- [parts/19-server/01-sporty-route.js](parts/19-server/01-sporty-route.js)
- [parts/19-server/02-picks-route.js](parts/19-server/02-picks-route.js)
- [parts/19-server/03-store-rows-02.js](parts/19-server/03-store-rows-02.js)
- [parts/19-server/03-store-rows.js](parts/19-server/03-store-rows.js)
- [parts/19-server/04-settle-stored.js](parts/19-server/04-settle-stored.js)
- [parts/19-server/05-rebuild-derived-02.js](parts/19-server/05-rebuild-derived-02.js)
- [parts/19-server/05-rebuild-derived.js](parts/19-server/05-rebuild-derived.js)
- [parts/19-server/06-pool-route.js](parts/19-server/06-pool-route.js)
- [parts/19-server/07-backend-route.js](parts/19-server/07-backend-route.js)
- [parts/19-server/08-evidence-pass-02.js](parts/19-server/08-evidence-pass-02.js)
- [parts/19-server/08-evidence-pass.js](parts/19-server/08-evidence-pass.js)

</details>

<details>
<summary><b>20. Files that all six engines share</b> (23)</summary>

- [engine/tn-engine.js](engine/tn-engine.js)
- [shared/brain-watch.js](shared/brain-watch.js)
- [shared/data-quality.js](shared/data-quality.js)
- [shared/decided.js](shared/decided.js)
- [shared/edge-lab.js](shared/edge-lab.js)
- [shared/games-used.js](shared/games-used.js)
- [shared/learner-honest.js](shared/learner-honest.js)
- [shared/line-watch.js](shared/line-watch.js)
- [shared/look.css](shared/look.css)
- [shared/look.js](shared/look.js)
- [shared/match-list.js](shared/match-list.js)
- [shared/match-open.js](shared/match-open.js)
- [shared/one-rule.js](shared/one-rule.js)
- [shared/phone-room.js](shared/phone-room.js)
- [shared/price-receipt.js](shared/price-receipt.js)
- [shared/price-rule.js](shared/price-rule.js)
- [shared/push-all.js](shared/push-all.js)
- [shared/raid.js](shared/raid.js)
- [shared/slip-bangbet.js](shared/slip-bangbet.js)
- [shared/slip-book.js](shared/slip-book.js)
- [shared/slip-mix.js](shared/slip-mix.js)
- [shared/table-view.js](shared/table-view.js)
- [shared/tn-formula.js](shared/tn-formula.js)

</details>

<details>
<summary><b>21. Server: its other files</b> (61)</summary>

- [worker/aim.js](worker/aim.js)
- [worker/book-lines.js](worker/book-lines.js)
- [worker/book-log.js](worker/book-log.js)
- [worker/books-01.js](worker/books-01.js)
- [worker/books-02.js](worker/books-02.js)
- [worker/books-03.js](worker/books-03.js)
- [worker/books-sport.js](worker/books-sport.js)
- [worker/books.js](worker/books.js)
- [worker/closing.js](worker/closing.js)
- [worker/config-lab.js](worker/config-lab.js)
- [worker/context-01.js](worker/context-01.js)
- [worker/context-02.js](worker/context-02.js)
- [worker/context-03.js](worker/context-03.js)
- [worker/context-04.js](worker/context-04.js)
- [worker/context.js](worker/context.js)
- [worker/edge-learn-01.js](worker/edge-learn-01.js)
- [worker/edge-learn-02.js](worker/edge-learn-02.js)
- [worker/edge-learn.js](worker/edge-learn.js)
- [worker/engine-lock-01.js](worker/engine-lock-01.js)
- [worker/engine-lock-02.js](worker/engine-lock-02.js)
- [worker/engine-lock.js](worker/engine-lock.js)
- [worker/evidence-01.js](worker/evidence-01.js)
- [worker/evidence-02.js](worker/evidence-02.js)
- [worker/evidence-03.js](worker/evidence-03.js)
- [worker/evidence.js](worker/evidence.js)
- [worker/gate.js](worker/gate.js)
- [worker/league-trust.js](worker/league-trust.js)
- [worker/lines-sport.js](worker/lines-sport.js)
- [worker/lines.js](worker/lines.js)
- [worker/live-learn-01.js](worker/live-learn-01.js)
- [worker/live-learn-02.js](worker/live-learn-02.js)
- [worker/live-learn-03.js](worker/live-learn-03.js)
- [worker/live-learn-04.js](worker/live-learn-04.js)
- [worker/live-learn-05.js](worker/live-learn-05.js)
- [worker/live-learn.js](worker/live-learn.js)
- [worker/lock-instance.js](worker/lock-instance.js)
- [worker/match-list.js](worker/match-list.js)
- [worker/push-01.js](worker/push-01.js)
- [worker/push-02.js](worker/push-02.js)
- [worker/push-03.js](worker/push-03.js)
- [worker/push.js](worker/push.js)
- [worker/registry-01.js](worker/registry-01.js)
- [worker/registry-02.js](worker/registry-02.js)
- [worker/registry.js](worker/registry.js)
- [worker/results-01.js](worker/results-01.js)
- [worker/results-02.js](worker/results-02.js)
- [worker/results-03.js](worker/results-03.js)
- [worker/results.js](worker/results.js)
- [worker/sb-lines.js](worker/sb-lines.js)
- [worker/serve.js](worker/serve.js)
- [worker/shadow-core-01.js](worker/shadow-core-01.js)
- [worker/shadow-core-02.js](worker/shadow-core-02.js)
- [worker/shadow-core-03.js](worker/shadow-core-03.js)
- [worker/shadow-core-04.js](worker/shadow-core-04.js)
- [worker/shadow-core.js](worker/shadow-core.js)
- [worker/shards.js](worker/shards.js)
- [worker/sporty.js](worker/sporty.js)
- [worker/sr.js](worker/sr.js)
- [worker/store.js](worker/store.js)
- [worker/tennis-worker.js](worker/tennis-worker.js)
- [worker/usage.js](worker/usage.js)

</details>

<details>
<summary><b>22. App: service worker and small pages</b> (2)</summary>

- [sw-app.js](sw-app.js)
- [sw.js](sw.js)

</details>

<details>
<summary><b>23. Jobs and tools that run on GitHub</b> (50)</summary>

- [tools/audit.mjs](tools/audit.mjs)
- [tools/backtest-core.mjs](tools/backtest-core.mjs)
- [tools/backtest-job.mjs](tools/backtest-job.mjs)
- [tools/body-core.mjs](tools/body-core.mjs)
- [tools/body-job.mjs](tools/body-job.mjs)
- [tools/brain-open.mjs](tools/brain-open.mjs)
- [tools/build.mjs](tools/build.mjs)
- [tools/cf-usage.py](tools/cf-usage.py)
- [tools/clock-jobs.mjs](tools/clock-jobs.mjs)
- [tools/clock.mjs](tools/clock.mjs)
- [tools/engine-lock.client.js](tools/engine-lock.client.js)
- [tools/ev-lab.mjs](tools/ev-lab.mjs)
- [tools/every-ten.mjs](tools/every-ten.mjs)
- [tools/honest-core.mjs](tools/honest-core.mjs)
- [tools/kinds-job.mjs](tools/kinds-job.mjs)
- [tools/lines-check.mjs](tools/lines-check.mjs)
- [tools/lines-core-01.mjs](tools/lines-core-01.mjs)
- [tools/lines-core-02.mjs](tools/lines-core-02.mjs)
- [tools/lines-core.mjs](tools/lines-core.mjs)
- [tools/lines-job.mjs](tools/lines-job.mjs)
- [tools/lines-names.mjs](tools/lines-names.mjs)
- [tools/lock-inputs.mjs](tools/lock-inputs.mjs)
- [tools/locked-notes.mjs](tools/locked-notes.mjs)
- [tools/money-core.mjs](tools/money-core.mjs)
- [tools/own-core.mjs](tools/own-core.mjs)
- [tools/own-job.mjs](tools/own-job.mjs)
- [tools/pool-fit.mjs](tools/pool-fit.mjs)
- [tools/r2-store.mjs](tools/r2-store.mjs)
- [tools/ratings-core.mjs](tools/ratings-core.mjs)
- [tools/ratings-duel.mjs](tools/ratings-duel.mjs)
- [tools/ratings-fit.mjs](tools/ratings-fit.mjs)
- [tools/ratings-job.mjs](tools/ratings-job.mjs)
- [tools/ratings-look.mjs](tools/ratings-look.mjs)
- [tools/real-core.mjs](tools/real-core.mjs)
- [tools/real-job.mjs](tools/real-job.mjs)
- [tools/room.mjs](tools/room.mjs)
- [tools/run-end.js](tools/run-end.js)
- [tools/scoreboard.mjs](tools/scoreboard.mjs)
- [tools/season-check.mjs](tools/season-check.mjs)
- [tools/season-fill.mjs](tools/season-fill.mjs)
- [tools/season-store.mjs](tools/season-store.mjs)
- [tools/settings-core-01.mjs](tools/settings-core-01.mjs)
- [tools/settings-core-02.mjs](tools/settings-core-02.mjs)
- [tools/settings-core.mjs](tools/settings-core.mjs)
- [tools/settings-job.mjs](tools/settings-job.mjs)
- [tools/settings-run.mjs](tools/settings-run.mjs)
- [tools/shadow-run.js](tools/shadow-run.js)
- [tools/slate-report.mjs](tools/slate-report.mjs)
- [tools/split-text.mjs](tools/split-text.mjs)
- [tools/tn-fast.mjs](tools/tn-fast.mjs)

</details>

<details>
<summary><b>24. Timers on GitHub</b> (8)</summary>

- [.github/workflows/backtest.yml](.github/workflows/backtest.yml)
- [.github/workflows/brain.yml](.github/workflows/brain.yml)
- [.github/workflows/cf-usage.yml](.github/workflows/cf-usage.yml)
- [.github/workflows/clock.yml](.github/workflows/clock.yml)
- [.github/workflows/deploy-tennis-worker.yml](.github/workflows/deploy-tennis-worker.yml)
- [.github/workflows/locked-inputs.yml](.github/workflows/locked-inputs.yml)
- [.github/workflows/shadow-run.yml](.github/workflows/shadow-run.yml)
- [.github/workflows/tests.yml](.github/workflows/tests.yml)

</details>

`index.html`, `worker/backend.js` do not stand here: they are joined from these small files by `node tools/build.mjs` when the engine is published, because the phone and the server ask for one file.

<!-- FILES END -->

## Notes

- [LOCKED-NOTES.md](LOCKED-NOTES.md): what the owner chose
- [AUDIT-PROMPT.md](AUDIT-PROMPT.md): how an audit goes
- [MAP.md](MAP.md): every file, what stands in it and which files it works with
