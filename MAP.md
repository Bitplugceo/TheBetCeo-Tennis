# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

184 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `worker/backend.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 272 | #time-limit-v1, #engine-one-rule-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #look-css, #look-js, #tn-critical-lock and 22 more | 60, 63, 91, 94, 98, 99, 107, 144 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 96, 144 | open |
| 3 | `parts/01-start/02-boot-errors.js` | 117 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 29, 60, 99, 107 | open |
| 4 | `parts/01-start/03-boot.js` | 84 | reportText, trackerText, copyText, copySaid, boot, __tnMatchGen, __tnRenderLimit, __tnOpenTracker and 4 more | 8, 10, 24, 29, 30, 35, 37, 60, 64, 107 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 5 | `parts/03-leagues-and-teams/01-league-picker.js` | 67 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 6, 10, 96, 98, 99 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 6 | `parts/04-data-sources/01-fetch-json.js` 🔒 | 71 | renderLeagueOptions, refreshLeagues, fetchJson, tnSbSnapshot, g_leagueDay, _cache, gismo, sportyTN and 7 more | 4, 5, 7, 8, 9, 10, 47, 48, 54, 60 | open |
| 7 | `parts/04-data-sources/02-gismo-competition-meta.js` 🔒 | 141 | tnLinesRenewed, tnSbUnpackLine, tnSbEvent, tnSbLines, tnSbLeagueName, tnSbPlayable, tnSbDay, tnSbDayLeagues and 13 more | 6, 8, 10, 11, 31, 47, 48, 54, 60, 63 | open |
| 8 | `parts/04-data-sources/03-load-player-history.js` 🔒 | 111 | tnGismoEnrich, fromGismo, tnSameMatch, fromSporty, tnCountSets, partialScore, normName, tnNameKey and 16 more | 4, 7, 9, 10, 11, 17, 24, 25, 37, 60 | open |
| 9 | `parts/04-data-sources/04-fetch-stats.js` 🔒 | 84 | tnRenderFetchNotes, fetchStats, tnServeFetch, tnNextOf, tnPlayedSince, TN_FAST_MAX_AGE | 4, 6, 8, 10, 17, 25, 60, 95, 98, 108 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 10 | `parts/05-games-and-lines/01-load-fixtures.js` 🔒 | 127 | onLeagueChange, tnOnLeagueChangeBody, watDayBounds, loadFixtures, tnStartedNow, tnConfirmStart, onFixtureSelect, tnTrackLoad and 13 more | 4, 6, 7, 8, 9, 24, 25, 26, 47, 60 | open |
| 11 | `parts/05-games-and-lines/02-v2-fetch-lines.js` 🔒 | 43 | tnV2FetchLines, __bbSportyRaw | 6, 7, 8, 15, 16, 19, 25, 60 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 12 | `parts/06-form-and-meetings/01-v2-ledger-record.js` | 92 | tnV2LedgerLoad, tnV2LedgerKeep, tnV2Round, tnV2LedgerSave, tnV2LedgerRecord, tnV2LedgerSettle, tnV2SettleRound, tnV2LedgerReport and 8 more | 13, 15, 20, 21, 26, 41, 43, 44, 60, 90 | open |
| 13 | `parts/06-form-and-meetings/02-v2-ledger-sync.js` | 69 | tnResultText, tnV2SrcFilterHtml, tnSyncState, tnV2LedgerSync, g_tnV2LedgerSyncBusy, __tnTrkSrc, __tnV2LedgerSync | 12, 17, 34, 35, 43, 44, 57, 60, 62, 107 | open |
| 14 | `parts/06-form-and-meetings/03-l10-ui.js` | 27 | parseCount, badCount, updateLabels, updateAll, tnUpdateSampleCountLabels | 99 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 15 | `parts/08-engine/01-form.js` | 116 | tnV2Num, tnV2CatGender, tnV2Pool, tnV2Category, take, pull, of, tnV2ReadInputs and 13 more | 11, 12, 16, 17, 19, 20, 26, 42, 60, 108 | open |
| 16 | `parts/08-engine/02-v2-evaluate.js` | 103 | tnV2Evaluate, tnV2LineText, tnHalfLine, tnMainLadder, tnHonestRows, tnPriceRows, tnV2HalfRows, tnSavedMap and 5 more | 8, 10, 11, 15, 17, 18, 26, 60, 90, 108 | open |
| 17 | `parts/08-engine/03-saved-rows.js` | 91 | tnPullSaved, tnSavedOf, tnDqOf, tnSavedRows, tnH2HRequired, tnH2HFinal, tnH2HQualify, tnFormCheck and 7 more | 8, 9, 15, 16, 18, 19, 31, 40, 48, 60 | open |
| 18 | `parts/08-engine/04-min-edge-html.js` | 46 | tnTakeMinEdge, tnLoadMinEdge, tnLiveEdges, tnMinEdgeFor, tnEdgePts, tnEdgeBelow, tnMinEdgeHtml, tnV2ApplyRules and 5 more | 16, 17, 21, 26, 31, 40, 43, 60, 62, 102 | open |
| 19 | `parts/08-engine/05-v2-bind-inputs.js` | 42 | tnTypedLine, tnV2SetSrc, tnV2BindInputs, tnV2Actual, tnV2Grade | 4, 7, 8, 10, 11, 12, 15, 17, 24, 32 | open |
| 20 | `parts/08-engine/06-v2-calibration.js` | 79 | tnV2BlendWeights, tnV2FitPlatt, tnV2Calibration, tnV2UnderdogLean, tnV2Paired, TN_COIN_LL | 12, 15, 21, 26, 41, 43, 44, 90, 108 | open |
| 21 | `parts/08-engine/07-tn-v2-learn-css.js` | 51 | tnV2PickWindow, tnV2WinRow, tnV2WinTable, tnV2Group, tnV2Calib, tnV2ReportCards, TN_V2_LABEL, tnV2Esc and 5 more | 12, 15, 18, 20, 26, 42, 43, 44, 57, 107 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 22 | `parts/09-predict/01-page-league-section.html` | 131 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 58 more | 107 | open |
| 23 | `parts/09-predict/02-page-b-xt-section.html` | 143 | #bGWon, #bGLost, #bSWonAway, #bSLostAway, #bXtSection, #bXtTbLabel, #bXtTb, #bXtTot and 28 more | 98, 102 | open |
| 24 | `parts/09-predict/03-clear-inputs.js` | 62 | makeSectionsCollapsible, openSection, closeSection, accordionOpen, tnFreshCapture, tnFreshRestore, clearInputs, g_tnFresh and 2 more | 4, 8, 9, 10, 15, 19, 25, 60, 98, 107 | open |
| 25 | `parts/09-predict/04-fast-apply.js` 🔒 | 51 | tnGamesUsed, tnShowGames, tnFastIds, tnFastCapture, tnFastRows, tnFastUsable, tnFastApply, fetchLines and 2 more | 4, 6, 7, 8, 9, 10, 11, 24, 48, 60 | open |
| 26 | `parts/09-predict/05-v2-run-engine.js` | 133 | tnV2RunEngine, tnLockHistory, tnLockOldChoose, tnLockRankChoose, tnV2RenderRows, tnV2Explain, TN_V2_SHORT, __tnLastModel and 1 more | 8, 10, 12, 15, 16, 29, 60, 90, 107, 108 | open |
| 27 | `parts/09-predict/06-boxes-are-read-only.js` | 5 | go | 99 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 28 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 87 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText and 16 more | 99, 144 | open |
| 29 | `parts/10-tracked-picks/02-restore-picks.js` | 122 | runEngine, tnBookSel, tnFinalPicks, tnPublishPicks, leanFix, tnTombSave, tnTombOut, tnSendDeleted and 31 more | 4, 26, 30, 31, 32, 34, 35, 60, 62, 63 | open |
| 30 | `parts/10-tracked-picks/03-tracker-save.js` | 67 | tnScheduleRetry, tnOpenIdb, tnIdbWriteNow, tnIdbSave, tnIdbFlush, tnIdbHydrate, trackerLoad, tnPruneOldPicks and 6 more | 4, 10, 29, 31, 32, 33, 34, 46, 60, 94 | open |
| 31 | `parts/10-tracked-picks/04-one-pick.js` | 62 | trackPicks, tnOnePick, g_tnPushBusy | 7, 8, 17, 26, 29, 32, 34, 60, 94, 96 | open |
| 32 | `parts/10-tracked-picks/05-sync-picks-to-worker.js` | 58 | syncPicksToWorker, actualOf, tnScoreOf, gradeActual, tnApplyWorkerRow, settlePick, gamesLeft, tnScoreOk and 1 more | 4, 15, 19, 29, 31, 34, 37, 39, 60, 61 | open |
| 33 | `parts/10-tracked-picks/06-poll-live-game-clocks-impl.js` | 30 | _pollLiveGameClocksImpl | 6, 29, 30, 35, 37, 60, 61 | open |
| 34 | `parts/10-tracked-picks/07-pull-worker-picks.js` | 35 | pullWorkerPicks | 4, 13, 15, 29, 30, 31, 32, 35, 37, 60 | open |
| 35 | `parts/10-tracked-picks/08-render-tracker.js` | 88 | configPageHtml, tnFindPick, tnPickLive, tnListGroup, tnStartMs, tnSortTracked, tnPickVisible, tnRowHtml and 9 more | 4, 13, 29, 31, 37, 43, 60, 64, 65, 107 | open |
| 36 | `parts/10-tracked-picks/09-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 98, 99, 144 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 37 | `parts/11-settle-picks/01-auto-settle.js` | 101 | settleRetired, srFinal, applyFinal, tnFinalVoid, autoSettle, tnLiveClockText, _tickLiveClocks, startLiveClockTicker and 12 more | 4, 6, 7, 8, 32, 33, 35, 60, 61, 62 | open |
| 38 | `parts/11-settle-picks/02-manual-score-actual.js` | 39 | tnGamesCan, tnManualScoreActual | 39 | open |
| 39 | `parts/11-settle-picks/03-open-manual-settle.js` | 53 | tnValidateManualSettlement, openManualSettle | 4, 8, 29, 30, 32, 35, 38, 60, 96, 102 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 40 | `parts/12-learner/01-league-trust-html.js` | 61 | tnLoadLeagueTrust, tnTrustReady, tnHoldOver, tnTrustCame, tnLeaguePausedWhy, tnLeaguePauseRows, configLabHtml, tnLeagueTrustHtml and 1 more | 8, 17, 18, 21, 29, 31, 43, 46, 47, 60 | open |
| 41 | `parts/12-learner/02-learn-note.js` | 31 | tnLearnState, tnLearnLogLoad, tnMore, tnLearnNote, TN_LEARN_SNAP_KEY | 12, 20, 21, 26, 43, 60 | open |
| 42 | `parts/12-learner/03-past-rows.js` | 30 | tnV2ModelNames, tnV2LearnInfo, tnV2LearnInfoClose, tnPastRows, TN_V2_LEARN_INFO, g_tnInfoBack | 12, 15, 21, 43, 94, 96, 108 | open |
| 43 | `parts/12-learner/04-v2-learning-html.js` | 69 | tnV2LearningHtml | 12, 13, 15, 17, 18, 21, 41, 42, 44, 94 | open |
| 44 | `parts/12-learner/05-v2-upgrades-html.js` | 38 | tnV2UpgradesHtml, tnV2Names, tnV2LearningPageText, tnV2ExportLedger, tnV2LedgerHealth, tnV2SyncText | 4, 12, 13, 15, 20, 21, 43, 60, 63, 65 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 45 | `parts/14-auto-parlay/01-page-ap-modal.html` | 89 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 51 more |  | open |
| 46 | `parts/14-auto-parlay/02-load.js` | 137 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 19 more | 30, 47, 48, 49, 50, 51, 52, 53, 54, 55 | open |
| 47 | `parts/14-auto-parlay/03-predict-one-now.js` 🔒 | 172 | bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, sameSelection, fmtPct and 12 more | 6, 7, 10, 46, 48, 49, 50, 51, 54, 55 | open |
| 48 | `parts/14-auto-parlay/04-tracked-picks-for.js` 🔒 | 137 | finishGame, savedResultFor, trackedPicksFor, savedAtOf, apMoved, fillReady, fillSoon, pendingFor and 6 more | 6, 7, 17, 29, 31, 46, 47, 49, 54, 55 | open |
| 49 | `parts/14-auto-parlay/05-render.js` | 134 | sigOfEvent, sigChanged, recheckSaved, runLoop, pauseRun, counts, render, markSeg and 1 more | 6, 7, 17, 46, 47, 48, 50, 55, 96, 98 | open |
| 50 | `parts/14-auto-parlay/06-render-all-games.js` | 163 | renderAllGames, _moved, candidates, addCandidate, apHasBook, liveStatusRows, isLocked, row and 4 more | 46, 47, 48, 49, 51, 52, 53, 55, 92, 107 | open |
| 51 | `parts/14-auto-parlay/07-validate-legs.js` | 116 | slipStats, parlayText, tnBookName, tnValidateLiveSelection, tnNameWarn, bookBaseUrl, legName, usedAlready and 12 more | 6, 7, 8, 16, 46, 47, 52, 53, 54, 55 | open |
| 52 | `parts/14-auto-parlay/08-book-slip-now.js` | 139 | postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkClean and 11 more | 46, 47, 48, 50, 51, 53, 54, 55, 96, 106 | open |
| 53 | `parts/14-auto-parlay/09-run-split.js` | 116 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 12 more | 46, 50, 51, 52, 54, 55, 96, 106, 107 | open |
| 54 | `parts/14-auto-parlay/10-run-random.js` | 159 | runRandom, bindMulti, copyText, fallback, availableMap, leagueGameCount, probeAvailableLeagues, setLeague and 5 more | 6, 7, 17, 46, 47, 48, 51, 52, 53, 55 | open |
| 55 | `parts/14-auto-parlay/11-bind.js` | 144 | clearAll, forgetAll, openPanel, closePanel, bind, setLegs, setDay, seg and 6 more | 31, 46, 47, 48, 49, 50, 51, 52, 53, 54 | open |
| 56 | `parts/14-auto-parlay/12-lock-rank.js` | 146 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 8 more | 15, 17, 26, 51, 65, 84, 94, 95, 98, 101 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 57 | `parts/15-results-and-reports/01-report-html.js` | 42 | reportHtml, _sevClass | 13, 21, 29, 35, 59, 60, 64, 65, 95, 107 | open |
| 58 | `parts/15-results-and-reports/02-results-by-match-1.js` | 160 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 11 more | 4, 46, 47, 48, 59, 98, 107 | open |
| 59 | `parts/15-results-and-reports/03-results-by-match-2.js` | 43 | actualText, winPct, rows | 29, 31, 35, 37, 47, 57, 58, 64, 65, 107 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 60 | `parts/16-debug/01-tn-data.js` | 88 | isFiniteVal, tnUsageFmt, tnUsageBadgeHtml, tnUsageRefresh, trackerDebug, engineDebug, withErrorBoundary, reportSoftFailure and 30 more | 4, 6, 7, 8, 9, 10, 29, 30, 63, 65 | open |
| 61 | `parts/16-debug/02-count-now.js` | 47 | finalizeEarly, tnCountNow, tnSettleLiveDecided | 15, 32, 33, 34, 37, 60, 93, 96, 107 | open |
| 62 | `parts/16-debug/03-trigger-tracker-military-raid.js` | 43 | tnLiveBlockHtml, raidLog, tnReconcileBuckets, tnPurgeZombieKeys, triggerTrackerMilitaryRaid | 12, 13, 17, 18, 29, 30, 35, 37, 60, 102 | open |
| 63 | `parts/16-debug/04-debug-panel.js` | 150 | log, clear, toggleFilter, copy, _render, open, close, runTestFetch and 2 more | 1, 7, 8, 15, 29, 32, 37, 44, 60, 108 | open |
| 64 | `parts/16-debug/05-update-tracker-insights-button.js` | 31 | syncTrackerModalView, updateTrackerInsightsButton, setTrackerModalView, _rec, _groupRows, _table, _card, g_trackerView and 10 more | 4, 21, 35, 57, 59, 60, 63, 98, 107 | open |
| 65 | `parts/16-debug/06-health-html.js` | 28 | debugHtml, healthHtml | 8, 29, 30, 35, 44, 56, 57, 59, 60, 94 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 66 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 99, 102, 107 | open |
| 67 | `parts/17-phone-app/02-app-notify.js` | 131 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 14 more | 29, 46, 47, 63, 94, 96, 98, 104, 106, 107 | open |
| 68 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 99 | open |
| 69 | `parts/17-phone-app/04-refresh-on-open.js` | 115 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 46, 55, 96, 98, 102, 144 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 70 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 315 |  | 107 | open |
| 71 | `parts/18-look/02-engine-2-dark-mode-section-toggle.css` | 310 |  | 99, 107 | open |
| 72 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 315 |  | 99, 107, 144 | open |
| 73 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card.css` | 310 |  | 99, 107, 144 | open |
| 74 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 310 |  | 107 | open |
| 75 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 295 |  | 107 | open |
| 76 | `parts/18-look/07-theme.js` | 10 |  | 98, 107 | open |
| 77 | `parts/18-look/08-league-picker.css` | 18 |  |  | open |
| 78 | `parts/18-look/09-auto-parlay.css` | 258 |  | 107 | open |
| 79 | `parts/18-look/10-copy-confirm.js` | 12 |  |  | open |
| 80 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 107 | open |
| 81 | `parts/18-look/12-touch-area.css` | 27 |  | 98 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 82 | `parts/ORDER-worker-backend.js` | 7 |  | 89, 99 | open |
| 83 | `parts/19-server/01-sporty-route.js` | 110 | writeAllowed, snapEvents, groupTournaments, rowToSporty, sportyRoute, gismoRoute, GISMO, DAY and 6 more | 32, 54, 60, 84, 85, 86, 87, 88, 89, 90 | open |
| 84 | `parts/19-server/02-picks-route.js` | 94 | stripLedgerRow, purgeRemovedMarkets, migrateStores, dedupeSameBet, picksRoute, sameBet, PK, LG and 11 more | 56, 83, 85, 86, 88, 89, 94, 96, 102 | open |
| 85 | `parts/19-server/03-store-rows.js` | 114 | fastValid, fastPrune, fastRoute, ledgerRoute, predictionsRoute, storeRows, loadDays, FAST_MAX_AGE and 6 more | 60, 83, 84, 86, 87, 89, 96, 102, 106 | open |
| 86 | `parts/19-server/04-settle-stored.js` | 90 | settleTurn, settleStored, prunePlayers, oldFinalsKeys, finalFromResult, playedLine, trustRowsOfLedger, labRows and 10 more | 32, 83, 84, 85, 87, 88, 89, 98, 99, 102 | open |
| 87 | `parts/19-server/05-rebuild-derived.js` | 114 | sameFormula, edgeRowsOfLedger, edgeLearnPass, edgeLearnGet, leagueTrustGet, rebuildDerived, snapshotDue, slotOf and 10 more | 32, 60, 83, 85, 86, 88, 89, 90, 98, 102 | open |
| 88 | `parts/19-server/06-pool-route.js` | 102 | cbFallbackStep, cronPass, onePass, poolRoute, POOL_MAX_BYTES | 83, 84, 86, 87, 89, 99, 107 | open |
| 89 | `parts/19-server/07-backend-route.js` | 91 | cleanFatigue, derived, cappedBody, backendRoute, BODY_MAX_BYTES | 82, 83, 84, 85, 86, 87, 88, 96, 103, 106 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 90 | `engine/tn-engine.js` | 363 | wide, bisect, getFormat, holdProb, holdFrom, pointFromHold, tbServerIsFirst, tiebreakProb and 29 more | 12, 16, 20, 26, 43, 87, 108, 135, 156, 176 | open |
| 91 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 43, 96 | open |
| 92 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 17, 35, 46, 50, 94, 95 | open |
| 93 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 37, 61, 106 | open |
| 94 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 1, 6, 21, 29, 30, 31, 42, 43, 96, 98 | open |
| 95 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 8, 9, 25, 47, 56, 57, 63, 92, 94, 108 | open |
| 96 | `shared/line-watch.js` | 204 | hard, half, noWhole, judge, open, stand, text, firstOf and 28 more | 2, 15, 26, 31, 35, 48, 85, 94, 102, 106 | open |
| 97 | `shared/look.css` | 87 |  | 107 | open |
| 98 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 4, 9, 10, 26, 47, 56, 58, 69, 94 | open |
| 99 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 3, 4, 5, 8, 9, 10, 12, 98, 107 | open |
| 100 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 35, 50, 55, 96, 98 | open |
| 101 | `shared/one-rule.js` | 56 | num, need, count, form, agree, reach, hard, paint and 2 more | 15, 17, 31, 43, 46, 47, 48, 54, 56, 163 | open |
| 102 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 10, 12, 15, 17, 18, 23, 26, 29, 62, 96 | open |
| 103 | `shared/price-rule.js` | 27 | price, shut, keeps, key, list, of, PriceRule | 7, 16, 56, 89 | open |
| 104 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 67, 96, 98 | open |
| 105 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 37, 62, 107 | open |
| 106 | `shared/slip-book.js` | 140 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 9 more | 32, 39, 51, 52, 53, 54, 57, 89, 96, 107 | open |
| 107 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 1, 4, 13, 21, 24, 26, 35, 50, 58, 64 | open |
| 108 | `shared/tn-formula.js` | 224 | surfaceKey, category, calibrate, format, par, share, strength, serveSide and 32 more | 15, 90, 135, 136, 155, 158, 161, 162, 163, 164 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 109 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 124, 127, 150 | open |
| 110 | `worker/books-sport.js` | 9 | OU, PREFIX, MARKETS, FULL, SUPER | 111 | open |
| 111 | `worker/books.js` | 177 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, round and 22 more | 110, 130, 149, 155 | open |
| 112 | `worker/cb-fallback.js` 🔒 | 146 | snapshotAgeMs, srCompactDay, srPair, sbLinesFromCloudbet, buildSupplement, keepMissing, withMissing, servedSnapshot and 8 more | 113, 124, 150 | open |
| 113 | `worker/cloudbet-map.js` 🔒 | 163 | lineSane, parseKv, periodOf, classify, sideOf, mapEvent, orient, pickMain and 8 more | 112, 124, 130, 150 | open |
| 114 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName |  | open |
| 115 | `worker/edge-learn.js` | 106 | edgeRowsOfRecord, scoreAt, erfc, pairedGain, edgeGrid, tuneEdge, tuneAll, edgePublic and 7 more | 123 | open |
| 116 | `worker/engine-lock.js` | 119 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, createEngineLock, key and 7 more | 121 | open |
| 117 | `worker/gate.js` 🔒 | 168 | limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate, sbJson, GAP_MS and 14 more | 127, 130 | open |
| 118 | `worker/league-trust.js` | 72 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 |  | open |
| 119 | `worker/lines-sport.js` | 20 | PREFIX, MAIN, READS, BLOCKED, SPORTY, CLOUD, SIDED, ENDED | 120, 147, 148, 149, 155, 164, 170 | open |
| 120 | `worker/lines.js` | 68 | linesPath, linesNext, cloudbet, linesPage, linesTick, linesRound, HOUR, piece and 1 more | 119, 130 | open |
| 121 | `worker/lock-instance.js` | 3 | lockDO, TN_LOCK | 116, 130 | open |
| 122 | `worker/push.js` | 194 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 22 more | 130 | open |
| 123 | `worker/results.js` | 208 | normName, nameKey, genderOf, compactEvent, finalOf, actualOf, scoreOf, gradeOf and 23 more | 115, 128, 135, 154, 156, 170 | open |
| 124 | `worker/sb-lines.js` 🔒 | 176 | leagueBlockReason, parseSpec, outcomeOf, sideOf, mapMarket, pickMain, compactSbEvent, packLine and 25 more | 109, 112, 113, 127, 156, 170 | open |
| 125 | `worker/serve.js` 🔒 | 84 | wonOf, parseDetails, fetchDetails, groundOfInfo, fetchGround, serveStats, GISMO, SERVE_FIELDS and 3 more | 129 | open |
| 126 | `worker/shards.js` | 69 | dayKeys, readRange, writeRows, migrateLegacy, pruneShards, purgeRows, DAY, dayOf and 3 more | 129 | open |
| 127 | `worker/sporty.js` 🔒 | 117 | refreshSnapshot, loadSnapshotText, loadSnapshot, cleanSelections, bookReason, bookSelections, edgeGetText, edgePutText and 6 more | 109, 117, 124, 129 | open |
| 128 | `worker/sr.js` 🔒 | 60 | srMatch, srSets, srRowOf, srLiveEvent, GISMO, CACHE, told, ENDED and 3 more | 123 | open |
| 129 | `worker/store.js` | 48 | hasStore, getJson, putJson, update, list, remove, PREFIX | 125, 126, 127, 150 | open |
| 130 | `worker/tennis-worker.js` | 206 | json, staleOf, cbGet, fixturesFor, linesPayload, matchRoute, eventRoute, fixturesRoute and 15 more | 111, 113, 117, 120, 121, 122, 131 | open |
| 131 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 130 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 132 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |
| 133 | `sw.js` | 4 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 134 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 140 | open |
| 135 | `tools/backtest-core.mjs` | 79 | plain, start, walk, replay, lines, MARKETS, surf, knownAt and 7 more | 90, 108, 123, 136, 137, 158, 159, 160, 161, 162 | open |
| 136 | `tools/backtest-job.mjs` | 35 | shuffled, work, beats, run, r4, ALL | 108, 135, 157, 158, 167, 170, 177 | open |
| 137 | `tools/body-core.mjs` | 27 | bodies, fit, judge, through, FACTS, dot, stepOf | 135, 138 | open |
| 138 | `tools/body-job.mjs` | 11 | run, KEY, numbers | 137, 157, 158, 170, 177 | open |
| 139 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 157, 178, 180 | open |
| 140 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 134, 177, 178, 180, 181, 182, 183, 184 | open |
| 141 | `tools/cf-usage.py` | 99 |  | 179, 183 | open |
| 142 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 143 | open |
| 143 | `tools/clock.mjs` | 23 | late, main | 142, 180, 183 | open |
| 144 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 21, 28, 36, 43, 69, 96, 98, 107 | open |
| 145 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 183 | open |
| 146 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 155 | open |
| 147 | `tools/kinds-job.mjs` | 16 | tally, kindOf | 119, 148, 157, 177 | open |
| 148 | `tools/lines-core.mjs` | 201 | goOn, sportyRow, sportyMarkets, packSporty, packCloudbet, packScores, fairLine, look and 24 more | 119, 147, 149, 150, 163 | open |
| 149 | `tools/lines-job.mjs` | 53 | trouble, readScores, main, HOUR, scoreDays | 111, 119, 148, 150, 157, 177, 180 | open |
| 150 | `tools/lines-names.mjs` | 18 | findGame, known, sportyHealth, FAR | 109, 112, 113, 129, 148, 149 | open |
| 151 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 152 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 153 | `tools/money-core.mjs` | 44 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, dayOf, paidFor, chanceOf and 2 more | 155 | open |
| 154 | `tools/own-core.mjs` | 26 | finalFor, firstWon, betsOf, tally, AB, numberOf, onLine, free and 1 more | 123, 155, 163, 164, 170, 176 | open |
| 155 | `tools/own-job.mjs` | 32 | honestBets, runOwn, F, MARKET, group | 108, 111, 119, 146, 153, 154, 157, 158, 170, 176 | open |
| 156 | `tools/pool-fit.mjs` | 79 | poolRowOf, mergePool, fitPool, surfaceOf, gamesOf, loadOf, fitFatigue, POOL_KEEP_DAYS and 4 more | 90, 123, 124 | open |
| 157 | `tools/r2-store.mjs` | 26 | openStore | 136, 138, 139, 147, 149, 155, 159, 160, 161, 162 | open |
| 158 | `tools/ratings-core.mjs` | 44 | expected, follow, handOut, through, RATING, kind, prepare | 108, 135, 136, 138, 155, 159, 160, 161, 162, 163 | open |
| 159 | `tools/ratings-duel.mjs` | 31 | losses, duel, FROM, GROUPS | 135, 157, 158, 170, 176, 177 | open |
| 160 | `tools/ratings-fit.mjs` | 29 | score, FROM | 135, 157, 158, 170, 176, 177 | open |
| 161 | `tools/ratings-job.mjs` | 24 | runRate, FORM, pastOf, realOf, beside | 108, 135, 157, 158, 167, 170, 177 | open |
| 162 | `tools/ratings-look.mjs` | 34 | wide, solve, look, FROM, low, WAYS, keep | 108, 135, 157, 158, 170, 176, 177 | open |
| 163 | `tools/real-core.mjs` | 52 | linesOf, meetings, formOf, replayLines, verdict, follows, winners, money and 8 more | 101, 108, 135, 148, 154, 158, 164, 176 | open |
| 164 | `tools/real-job.mjs` | 27 | shuffled, newerOf, runReal, F, stepOf, seenOf | 108, 119, 135, 154, 157, 158, 163, 170, 177 | open |
| 165 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 157, 177 | open |
| 166 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 174 | open |
| 167 | `tools/scoreboard.mjs` | 48 | addCells, scoreboard, readCells, call, bendOf, z, newCells, STEPS and 4 more | 135, 136, 161 | open |
| 168 | `tools/season-check.mjs` | 38 | samePerson, firstFits, espnMatches, hold, run, plainName, initialsOf, fits and 3 more | 157, 170, 177 | open |
| 169 | `tools/season-fill.mjs` | 43 | daysToAsk, playersToRead, runFill, maxOf, minutesOf, arg, FIRST_DAYS | 157, 170, 177 | open |
| 170 | `tools/season-store.mjs` | 86 | source, surfaceOf, packTour, packMatch, readPlayer, readDay, openSeasons, TS_PREFIX and 5 more | 119, 123, 124, 135, 136, 138, 154, 155, 159, 160 | open |
| 171 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 173 | open |
| 172 | `tools/settings-job.mjs` | 16 | bring, PARTS, three, had, plan | 135, 158, 170, 173, 176, 177 | open |
| 173 | `tools/settings-run.mjs` | 24 | thread, main | 157, 171, 172 | open |
| 174 | `tools/shadow-run.js` | 138 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 6 more | 166, 183 | open |
| 175 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 183 | open |
| 176 | `tools/tn-fast.mjs` | 50 | cell, put, table, mean, over, curve, setAt, setGames and 14 more | 90, 135, 154, 155, 158, 159, 160, 162, 163, 172 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 177 | `.github/workflows/backtest.yml` | 112 |  | 136, 138, 140, 147, 149, 155, 159, 160, 161, 162 | open |
| 178 | `.github/workflows/brain.yml` | 38 |  | 139, 140 | open |
| 179 | `.github/workflows/cf-usage.yml` | 24 |  | 141 | open |
| 180 | `.github/workflows/clock.yml` | 77 |  | 139, 140, 143, 149 | open |
| 181 | `.github/workflows/deploy-tennis-worker.yml` | 160 |  | 140 | open |
| 182 | `.github/workflows/locked-inputs.yml` | 19 |  | 140 | open |
| 183 | `.github/workflows/shadow-run.yml` | 95 |  | 140, 141, 143, 145, 174, 175 | open |
| 184 | `.github/workflows/tests.yml` | 140 |  | 140 | open |

## The paths between the files

Checked after all files are finished: follow one real game through every step.

| Path | From where to where | Subjects | Audit |
|---|---|---|---|
| path-1 | Open the page, unlock, change the sport | 01, 17, 20 | open |
| path-2 | League to the games of the day | 03, 04, 05 | open |
| path-3 | Chosen game to form, meetings, injuries and lines | 04, 05, 06, 08 | open |
| path-4 | Numbers to prediction and its reason | 06, 08, 09 | open |
| path-5 | Prediction to tracked pick, to the server and back | 09, 10, 19, 21 | open |
| path-6 | Finished game to settled pick and Results | 04, 10, 11, 15 | open |
| path-7 | Settled picks to the learner to the next prediction | 08, 11, 12 | open |
| path-8 | Background brain to picks and messages | 08, 17, 19, 21 | open |
| path-9 | Auto Parlay to slip to booking | 05, 09, 14, 20 | open |
| path-10 | Phone storage, cloud copy and bringing it back | 01, 10, 17, 19, 21 | open |
| path-11 | Debug says the truth about every step | 04, 08, 11, 16 | open |
| path-12 | Timers, jobs and what they save on the server | 19, 21, 23, 24 | open |
