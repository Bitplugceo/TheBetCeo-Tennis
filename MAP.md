# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

200 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `worker/backend.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 279 | #time-limit-v1, #engine-one-rule-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #look-css, #look-js, #tn-critical-lock and 22 more | 64, 67, 96, 99, 104, 105, 109, 115, 116, 158 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 102, 158 | open |
| 3 | `parts/01-start/02-boot-errors.js` | 117 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 33, 64, 105, 115 | open |
| 4 | `parts/01-start/03-boot.js` | 84 | reportText, trackerText, copyText, copySaid, boot, __tnMatchGen, __tnRenderLimit, __tnOpenTracker and 4 more | 8, 10, 28, 33, 34, 39, 41, 64, 68, 115 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 5 | `parts/03-leagues-and-teams/01-league-picker.js` | 67 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 6, 10, 102, 104, 105, 113 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 6 | `parts/04-data-sources/01-fetch-json.js` 🔒 | 71 | renderLeagueOptions, refreshLeagues, fetchJson, tnSbSnapshot, g_leagueDay, _cache, gismo, sportyTN and 7 more | 4, 5, 7, 8, 9, 10, 11, 12, 29, 64 | open |
| 7 | `parts/04-data-sources/02-gismo-competition-meta.js` 🔒 | 143 | tnLinesRenewed, tnSbUnpackLine, tnSbEvent, tnSbLines, tnSbLeagueName, tnBookOf, tnSbPlayable, tnSbDay and 14 more | 6, 8, 10, 11, 18, 35, 51, 58, 64, 67 | open |
| 8 | `parts/04-data-sources/03-load-player-history.js` 🔒 | 111 | tnGismoEnrich, fromGismo, tnSameMatch, fromSporty, tnCountSets, partialScore, normName, tnNameKey and 16 more | 4, 7, 9, 10, 11, 18, 28, 29, 41, 64 | open |
| 9 | `parts/04-data-sources/04-fetch-stats.js` 🔒 | 84 | tnRenderFetchNotes, fetchStats, tnServeFetch, tnNextOf, tnPlayedSince, TN_FAST_MAX_AGE | 4, 6, 8, 10, 18, 29, 64, 100, 104, 116 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 10 | `parts/05-games-and-lines/01-load-fixtures.js` 🔒 | 127 | onLeagueChange, tnOnLeagueChangeBody, watDayBounds, loadFixtures, tnStartedNow, tnConfirmStart, onFixtureSelect, tnTrackLoad and 13 more | 4, 6, 7, 8, 9, 28, 29, 30, 51, 64 | open |
| 11 | `parts/05-games-and-lines/02-v2-fetch-lines.js` 🔒 | 54 | tnV2FetchLines, tnShowLines, __bbSportyRaw | 6, 7, 8, 12, 16, 17, 20, 25, 29, 64 | open |
| 12 | `parts/05-games-and-lines/03-lines-now.js` 🔒 | 25 | tnWithLive, tnLinesNow, TN_LINES_OLD_MS, g_tnLive, __tnSbSnap | 6, 7, 10, 11, 64, 102 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 13 | `parts/06-form-and-meetings/01-v2-ledger-record.js` | 94 | tnV2LedgerLoad, tnV2LedgerKeep, tnV2Round, tnV2LedgerSave, tnV2LedgerRecord, tnV2LedgerSettle, tnV2SettleRound, tnV2LedgerReport and 8 more | 14, 16, 21, 22, 25, 30, 45, 47, 48, 64 | open |
| 14 | `parts/06-form-and-meetings/02-v2-ledger-sync.js` | 69 | tnResultText, tnV2SrcFilterHtml, tnSyncState, tnV2LedgerSync, g_tnV2LedgerSyncBusy, __tnTrkSrc, __tnV2LedgerSync | 13, 18, 38, 39, 47, 48, 61, 64, 66, 115 | open |
| 15 | `parts/06-form-and-meetings/03-last5-ui.js` | 27 | parseCount, badCount, updateLabels, updateAll, tnUpdateSampleCountLabels | 105 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 16 | `parts/08-engine/01-form.js` | 117 | tnV2Num, tnV2CatGender, tnV2Pool, tnV2Category, take, pull, of, tnV2ReadInputs and 13 more | 11, 13, 17, 18, 20, 21, 30, 47, 64, 116 | open |
| 17 | `parts/08-engine/02-v2-evaluate.js` | 209 | tnV2Evaluate, tnV2LineText, tnHalfLine, tnMainLadder, tnHonestRows, tnReceipt, tnLineVerified, tnPriceRows and 11 more | 11, 16, 18, 19, 30, 64, 95, 102, 113, 116 | open |
| 18 | `parts/08-engine/03-saved-rows.js` | 98 | tnPullSaved, tnSavedOf, tnDqOf, tnSavedRows, tnH2HRequired, tnH2HFinal, tnH2HQualify, tnFormCheck and 7 more | 7, 8, 9, 16, 17, 19, 35, 44, 52, 64 | open |
| 19 | `parts/08-engine/04-min-edge-html.js` | 46 | tnTakeMinEdge, tnLoadMinEdge, tnLiveEdges, tnMinEdgeFor, tnEdgePts, tnEdgeBelow, tnMinEdgeHtml, tnV2ApplyRules and 5 more | 17, 18, 22, 30, 35, 44, 47, 64, 66, 108 | open |
| 20 | `parts/08-engine/05-v2-bind-inputs.js` | 42 | tnTypedLine, tnV2SetSrc, tnV2BindInputs, tnV2Actual, tnV2Grade | 4, 7, 8, 10, 11, 13, 16, 18, 28, 36 | open |
| 21 | `parts/08-engine/06-v2-calibration.js` | 79 | tnV2BlendWeights, tnV2FitPlatt, tnV2Calibration, tnV2UnderdogLean, tnV2Paired, TN_COIN_LL | 13, 16, 22, 30, 45, 47, 48, 95, 116 | open |
| 22 | `parts/08-engine/07-tn-v2-learn-css.js` | 51 | tnV2PickWindow, tnV2WinRow, tnV2WinTable, tnV2Group, tnV2Calib, tnV2ReportCards, TN_V2_LABEL, tnV2Esc and 5 more | 13, 16, 19, 21, 30, 46, 47, 48, 61, 115 | open |
| 23 | `parts/08-engine/08-shadow-core.js` | 103 | tnServeCoreAgg, tnShadowServeCore, tnShadowBridgeRating, tnShadowCandidates, TN_SHADOW, __tnContext | 8, 9, 10, 13, 16, 24, 29, 30, 95, 116 | open |
| 24 | `parts/08-engine/09-shadow-context.js` | 148 | tnVenueFor, tnLeagueGroup, tnLiveFlags, tnCellDemoted, tnLiveSelect, tnWeatherFor, tnContextTerms, tnContextCandidates and 4 more | 23, 25, 30, 64, 104 | open |
| 25 | `parts/08-engine/10-live-learn.js` | 210 | tnPowerDevig, tnMarketPrior, tnFitLogistic3, tnHierCalibration, tnApplyCalibCell, tnApplyLiveCalibration, tnEvMargins, tnEvMarginFor and 7 more | 8, 11, 13, 16, 17, 24, 30, 54, 99, 104 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 26 | `parts/09-predict/01-page-league-section.html` | 131 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 58 more | 115 | open |
| 27 | `parts/09-predict/02-page-b-xt-section.html` | 143 | #bGWon, #bGLost, #bSWonAway, #bSLostAway, #bXtSection, #bXtTbLabel, #bXtTb, #bXtTot and 28 more | 104, 108 | open |
| 28 | `parts/09-predict/03-clear-inputs.js` | 62 | makeSectionsCollapsible, openSection, closeSection, accordionOpen, tnFreshCapture, tnFreshRestore, clearInputs, g_tnFresh and 2 more | 4, 8, 9, 10, 16, 20, 29, 64, 104, 115 | open |
| 29 | `parts/09-predict/04-fast-apply.js` 🔒 | 51 | tnGamesUsed, tnShowGames, tnFastIds, tnFastCapture, tnFastRows, tnFastUsable, tnFastApply, fetchLines and 2 more | 4, 6, 7, 8, 9, 10, 11, 23, 28, 64 | open |
| 30 | `parts/09-predict/05-v2-run-engine.js` | 163 | tnV2RunEngine, tnLockHistory, tnLockOldChoose, tnLockRankChoose, tnV2RenderRows, tnV2Explain, TN_V2_SHORT, __tnGroup and 2 more | 10, 16, 17, 23, 24, 33, 64, 95, 115, 116 | open |
| 31 | `parts/09-predict/06-boxes-are-read-only.js` | 5 | go | 105 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 32 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 87 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText and 16 more | 105, 158 | open |
| 33 | `parts/10-tracked-picks/02-restore-picks.js` | 122 | runEngine, tnBookSel, tnFinalPicks, tnPublishPicks, leanFix, tnTombSave, tnTombOut, tnSendDeleted and 31 more | 4, 30, 34, 35, 36, 38, 39, 64, 66, 67 | open |
| 34 | `parts/10-tracked-picks/03-tracker-save.js` | 67 | tnScheduleRetry, tnOpenIdb, tnIdbWriteNow, tnIdbSave, tnIdbFlush, tnIdbHydrate, trackerLoad, tnPruneOldPicks and 6 more | 4, 10, 33, 35, 36, 37, 38, 50, 64, 99 | open |
| 35 | `parts/10-tracked-picks/04-one-pick.js` | 62 | trackPicks, tnOnePick, g_tnPushBusy | 7, 8, 18, 30, 33, 36, 38, 64, 99, 102 | open |
| 36 | `parts/10-tracked-picks/05-sync-picks-to-worker.js` | 58 | syncPicksToWorker, actualOf, tnScoreOf, gradeActual, tnApplyWorkerRow, settlePick, gamesLeft, tnScoreOk and 1 more | 4, 16, 20, 33, 35, 38, 41, 43, 64, 65 | open |
| 37 | `parts/10-tracked-picks/06-poll-live-game-clocks-impl.js` | 30 | _pollLiveGameClocksImpl | 6, 33, 34, 39, 41, 64, 65 | open |
| 38 | `parts/10-tracked-picks/07-pull-worker-picks.js` | 35 | pullWorkerPicks | 4, 14, 16, 33, 34, 35, 36, 39, 41, 64 | open |
| 39 | `parts/10-tracked-picks/08-render-tracker.js` | 88 | configPageHtml, tnFindPick, tnPickLive, tnListGroup, tnStartMs, tnSortTracked, tnPickVisible, tnRowHtml and 9 more | 4, 14, 33, 35, 41, 47, 64, 68, 69, 115 | open |
| 40 | `parts/10-tracked-picks/09-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 104, 105, 158 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 41 | `parts/11-settle-picks/01-auto-settle.js` | 101 | settleRetired, srFinal, applyFinal, tnFinalVoid, autoSettle, tnLiveClockText, _tickLiveClocks, startLiveClockTicker and 12 more | 4, 6, 7, 8, 36, 37, 39, 64, 65, 66 | open |
| 42 | `parts/11-settle-picks/02-manual-score-actual.js` | 39 | tnGamesCan, tnManualScoreActual | 43 | open |
| 43 | `parts/11-settle-picks/03-open-manual-settle.js` | 53 | tnValidateManualSettlement, openManualSettle | 4, 8, 33, 34, 36, 39, 42, 64, 102, 113 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 44 | `parts/12-learner/01-league-trust-html.js` | 61 | tnLoadLeagueTrust, tnTrustReady, tnHoldOver, tnTrustCame, tnLeaguePausedWhy, tnLeaguePauseRows, configLabHtml, tnLeagueTrustHtml and 1 more | 8, 18, 19, 22, 23, 33, 35, 47, 50, 64 | open |
| 45 | `parts/12-learner/02-learn-note.js` | 31 | tnLearnState, tnLearnLogLoad, tnMore, tnLearnNote, TN_LEARN_SNAP_KEY | 13, 21, 22, 30, 47, 64 | open |
| 46 | `parts/12-learner/03-past-rows.js` | 30 | tnV2ModelNames, tnV2LearnInfo, tnV2LearnInfoClose, tnPastRows, TN_V2_LEARN_INFO, g_tnInfoBack | 13, 16, 22, 47, 99, 102, 116 | open |
| 47 | `parts/12-learner/04-v2-learning-html.js` | 72 | tnV2LearningHtml | 13, 14, 16, 18, 19, 22, 45, 46, 48, 99 | open |
| 48 | `parts/12-learner/05-v2-upgrades-html.js` | 38 | tnV2UpgradesHtml, tnV2Names, tnV2LearningPageText, tnV2ExportLedger, tnV2LedgerHealth, tnV2SyncText | 4, 13, 14, 16, 21, 22, 47, 64, 67, 69 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 49 | `parts/14-auto-parlay/01-page-ap-modal.html` | 90 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more |  | open |
| 50 | `parts/14-auto-parlay/02-load.js` | 139 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 19 more | 34, 51, 52, 53, 54, 55, 56, 57, 58, 59 | open |
| 51 | `parts/14-auto-parlay/03-predict-one-now.js` 🔒 | 172 | bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, sameSelection, fmtPct and 12 more | 7, 10, 50, 52, 53, 54, 55, 58, 59, 62 | open |
| 52 | `parts/14-auto-parlay/04-tracked-picks-for.js` 🔒 | 137 | finishGame, savedResultFor, trackedPicksFor, savedAtOf, apMoved, fillReady, fillSoon, pendingFor and 6 more | 7, 18, 33, 35, 50, 51, 53, 54, 58, 59 | open |
| 53 | `parts/14-auto-parlay/05-render.js` | 134 | sigOfEvent, sigChanged, recheckSaved, runLoop, pauseRun, counts, render, markSeg and 1 more | 6, 7, 18, 50, 51, 52, 54, 59, 102, 104 | open |
| 54 | `parts/14-auto-parlay/06-render-all-games.js` | 166 | renderAllGames, _moved, candidates, addCandidate, apHasBook, liveStatusRows, isLocked, row and 4 more | 25, 50, 51, 52, 53, 55, 56, 57, 59, 115 | open |
| 55 | `parts/14-auto-parlay/07-validate-legs.js` | 120 | slipStats, parlayText, tnBookName, tnValidateLiveSelection, tnNameWarn, bookBaseUrl, legName, usedAlready and 14 more | 6, 8, 17, 50, 51, 56, 57, 58, 59, 113 | open |
| 56 | `parts/14-auto-parlay/08-book-slip-now.js` | 139 | postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkClean and 11 more | 50, 51, 52, 54, 55, 57, 58, 59, 102, 113 | open |
| 57 | `parts/14-auto-parlay/09-run-split.js` | 116 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 12 more | 50, 54, 55, 56, 58, 59, 102, 113, 115 | open |
| 58 | `parts/14-auto-parlay/10-run-random.js` | 159 | runRandom, bindMulti, copyText, fallback, availableMap, leagueGameCount, probeAvailableLeagues, setLeague and 5 more | 6, 7, 18, 50, 51, 52, 55, 56, 57, 59 | open |
| 59 | `parts/14-auto-parlay/11-bind.js` | 144 | clearAll, forgetAll, openPanel, closePanel, bind, setLegs, setDay, seg and 6 more | 35, 50, 51, 52, 53, 54, 55, 56, 57, 58 | open |
| 60 | `parts/14-auto-parlay/12-lock-rank.js` | 146 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 8 more | 16, 18, 30, 55, 69, 88, 99, 100, 104, 107 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 61 | `parts/15-results-and-reports/01-report-html.js` | 42 | reportHtml, _sevClass | 14, 22, 33, 39, 63, 64, 68, 69, 100, 115 | open |
| 62 | `parts/15-results-and-reports/02-results-by-match-1.js` | 160 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 11 more | 4, 50, 51, 52, 63, 104, 109, 115 | open |
| 63 | `parts/15-results-and-reports/03-results-by-match-2.js` | 43 | actualText, winPct, rows | 33, 35, 39, 41, 51, 61, 62, 68, 69, 115 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 64 | `parts/16-debug/01-tn-data.js` | 95 | isFiniteVal, tnUsageFmt, tnUsageBadgeHtml, tnUsageRefresh, trackerDebug, engineDebug, withErrorBoundary, reportSoftFailure and 31 more | 4, 6, 7, 8, 9, 10, 33, 34, 67, 69 | open |
| 65 | `parts/16-debug/02-count-now.js` | 47 | finalizeEarly, tnCountNow, tnSettleLiveDecided | 16, 36, 37, 38, 41, 64, 98, 102, 115 | open |
| 66 | `parts/16-debug/03-trigger-tracker-military-raid.js` | 43 | tnLiveBlockHtml, raidLog, tnReconcileBuckets, tnPurgeZombieKeys, triggerTrackerMilitaryRaid | 13, 14, 18, 19, 33, 34, 36, 39, 41, 64 | open |
| 67 | `parts/16-debug/04-debug-panel.js` | 150 | log, clear, toggleFilter, copy, _render, open, close, runTestFetch and 2 more | 1, 7, 8, 16, 33, 36, 41, 48, 64, 116 | open |
| 68 | `parts/16-debug/05-update-tracker-insights-button.js` | 31 | syncTrackerModalView, updateTrackerInsightsButton, setTrackerModalView, _rec, _groupRows, _table, _card, g_trackerView and 10 more | 4, 22, 39, 61, 63, 64, 67, 104, 115 | open |
| 69 | `parts/16-debug/06-health-html.js` | 28 | debugHtml, healthHtml | 8, 33, 34, 39, 48, 60, 61, 63, 64, 99 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 70 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 105, 108, 115 | open |
| 71 | `parts/17-phone-app/02-app-notify.js` | 131 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 14 more | 33, 50, 51, 67, 99, 102, 104, 111, 113, 115 | open |
| 72 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 105 | open |
| 73 | `parts/17-phone-app/04-refresh-on-open.js` | 115 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 50, 59, 102, 104, 108, 158 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 74 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 315 |  | 115 | open |
| 75 | `parts/18-look/02-engine-2-dark-mode-section-toggle.css` | 310 |  | 105, 115 | open |
| 76 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 315 |  | 105, 113, 115, 158 | open |
| 77 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card.css` | 310 |  | 105, 113, 115, 158 | open |
| 78 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 310 |  | 113, 115 | open |
| 79 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 295 |  | 113, 115 | open |
| 80 | `parts/18-look/07-theme.js` | 10 |  | 104, 115 | open |
| 81 | `parts/18-look/08-league-picker.css` | 18 |  | 113 | open |
| 82 | `parts/18-look/09-auto-parlay.css` | 258 |  | 113, 115 | open |
| 83 | `parts/18-look/10-copy-confirm.js` | 12 |  |  | open |
| 84 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 115 | open |
| 85 | `parts/18-look/12-touch-area.css` | 27 |  | 104 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 86 | `parts/ORDER-worker-backend.js` | 8 |  | 93, 105 | open |
| 87 | `parts/19-server/01-sporty-route.js` | 116 | writeAllowed, snapEvents, groupTournaments, rowToSporty, sportyRoute, gismoRoute, GISMO, DAY and 6 more | 36, 64, 88, 89, 90, 91, 92, 93, 95, 102 | open |
| 88 | `parts/19-server/02-picks-route.js` | 94 | stripLedgerRow, purgeRemovedMarkets, migrateStores, dedupeSameBet, picksRoute, sameBet, PK, LG and 11 more | 60, 87, 89, 90, 92, 93, 99, 102, 108, 109 | open |
| 89 | `parts/19-server/03-store-rows.js` | 115 | fastValid, fastPrune, fastRoute, ledgerRoute, predictionsRoute, storeRows, loadDays, FAST_MAX_AGE and 6 more | 64, 87, 88, 90, 91, 93, 94, 102, 108, 113 | open |
| 90 | `parts/19-server/04-settle-stored.js` | 90 | settleTurn, settleStored, prunePlayers, oldFinalsKeys, finalFromResult, playedLine, trustRowsOfLedger, labRows and 10 more | 36, 87, 88, 89, 91, 92, 93, 104, 105, 108 | open |
| 91 | `parts/19-server/05-rebuild-derived.js` | 102 | sameFormula, edgeRowsOfLedger, edgeLearnPass, edgeLearnGet, leagueTrustGet, rebuildDerived, snapshotDue, slotOf and 9 more | 36, 64, 87, 89, 90, 92, 93, 95, 104, 108 | open |
| 92 | `parts/19-server/06-pool-route.js` | 83 | serveStep, cronPass, onePass, poolRoute, POOL_MAX_BYTES | 87, 88, 90, 91, 93, 94, 105, 115 | open |
| 93 | `parts/19-server/07-backend-route.js` | 94 | cleanFatigue, derived, cappedBody, backendRoute, BODY_MAX_BYTES | 86, 87, 88, 89, 90, 91, 92, 94, 102, 113 | open |
| 94 | `parts/19-server/08-evidence-pass.js` | 137 | recordPredictionEvidence, registryStep, closingStep, evidencePass, evidenceReportRoute, weatherRoute, EVIDENCE_DAY | 89, 92, 93, 99, 102, 113 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 95 | `engine/tn-engine.js` | 363 | wide, bisect, getFormat, holdProb, holdFrom, pointFromHold, tbServerIsFirst, tiebreakProb and 29 more | 13, 23, 30, 116, 126, 131, 139, 149, 172, 192 | open |
| 96 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 47, 101, 102 | open |
| 97 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 18, 39, 50, 54, 99, 100 | open |
| 98 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 41, 65, 113 | open |
| 99 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 1, 6, 17, 22, 25, 34, 35, 47, 102, 104 | open |
| 100 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 8, 9, 16, 29, 51, 60, 61, 67, 97, 116 | open |
| 101 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 47, 96, 115, 116 | open |
| 102 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 2, 16, 17, 30, 35, 39, 52, 99, 108, 113 | open |
| 103 | `shared/look.css` | 87 |  | 113, 115 | open |
| 104 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 4, 9, 10, 25, 30, 51, 60, 62, 99 | open |
| 105 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 3, 4, 5, 8, 9, 10, 13, 104, 115 | open |
| 106 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 39, 54, 59, 102, 104 | open |
| 107 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 16, 18, 35, 47, 50, 51, 52, 58, 60, 179 | open |
| 108 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 13, 16, 18, 19, 27, 35, 39, 47, 54, 102 | open |
| 109 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 8, 17, 35, 39, 62, 66, 88, 93, 102 | open |
| 110 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 7, 17, 18, 50, 55, 60, 93 | open |
| 111 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 71, 102, 104 | open |
| 112 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 41, 66, 115 | open |
| 113 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 5, 17, 22, 36, 43, 55, 56, 93, 102, 115 | open |
| 114 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 25, 50, 53, 54, 59, 99, 102, 104 | open |
| 115 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 1, 4, 14, 22, 28, 30, 39, 54, 62, 68 | open |
| 116 | `shared/tn-formula.js` | 225 | surfaceKey, category, calibrate, format, par, share, strength, serveSide and 32 more | 16, 95, 149, 150, 171, 174, 177, 178, 179, 180 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 117 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 137, 141, 166 | open |
| 118 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 119, 120, 133 | open |
| 119 | `worker/books-sport.js` | 16 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 118, 120, 163 | open |
| 120 | `worker/books.js` | 221 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, round and 29 more | 118, 119, 133, 144, 164, 165, 171 | open |
| 121 | `worker/closing.js` | 79 | slotFor, closingRowsFor, closeOf, closingCounts, CLOSING_SLOTS, KEYS, price, missedRow | 131, 135, 137, 139 | open |
| 122 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName |  | open |
| 123 | `worker/context.js` | 325 | venueFor, courtSpeedUpdate, metRequest, parseMetForecast, metCacheDecision, weatherTerm, histStats, haversineKm and 15 more | 135 | open |
| 124 | `worker/edge-learn.js` | 106 | edgeRowsOfRecord, scoreAt, erfc, pairedGain, edgeGrid, tuneEdge, tuneAll, edgePublic and 7 more | 136 | open |
| 125 | `worker/engine-lock.js` | 119 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, createEngineLock, key and 7 more | 132 | open |
| 126 | `worker/evidence.js` | 209 | fieldInventory, serveValueIds, coverageCounters, mergeCounters, validateReceipt, predictionEvidenceRow, writeEvidenceRows, replayEvidence and 7 more | 95, 133, 135, 140 | open |
| 127 | `worker/gate.js` 🔒 | 168 | limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate, sbJson, GAP_MS and 14 more | 141, 144 | open |
| 128 | `worker/league-trust.js` | 72 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 |  | open |
| 129 | `worker/lines-sport.js` | 16 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 130, 162, 164, 165, 171, 180, 186 | open |
| 130 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 129, 144 | open |
| 131 | `worker/live-learn.js` | 399 | powerDevig, fitLogistic3, curveOf, fitHierCalibration, applyCalibration, calibrationDemotions, learnEvMargins, evMarginFor and 18 more | 95, 121, 139 | open |
| 132 | `worker/lock-instance.js` | 3 | lockDO, TN_LOCK | 125, 144 | open |
| 133 | `worker/match-list.js` | 80 | snapshotAgeMs, rowOf, matchOf, servedList, matchNow, SERVED_KEY, KEYS, num and 6 more | 118, 120, 126, 137 | open |
| 134 | `worker/push.js` | 194 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 22 more | 144 | open |
| 135 | `worker/registry.js` | 128 | hashOf, buildIdentityRegistry, identityCounts, edition, buildTournamentRegistry, tournamentCounts, EVIDENCE_FLAGS, EVIDENCE_RETENTION_DAYS and 5 more | 121, 123, 126, 136 | open |
| 136 | `worker/results.js` | 214 | normName, nameKey, genderOf, compactEvent, finalOf, actualOf, scoreOf, gradeOf and 23 more | 124, 135, 142, 149, 170, 172, 186 | open |
| 137 | `worker/sb-lines.js` 🔒 | 189 | lineSane, leagueBlockReason, parseSpec, outcomeOf, sideOf, mapMarket, pickMain, compactSbEvent and 29 more | 117, 121, 133, 141, 172, 186 | open |
| 138 | `worker/serve.js` 🔒 | 84 | wonOf, parseDetails, fetchDetails, groundOfInfo, fetchGround, serveStats, GISMO, SERVE_FIELDS and 3 more | 143 | open |
| 139 | `worker/shadow-core.js` | 282 | leagueGroup, serveSideCore, serveCore, bridgePrior, asPlayer, repairedRating, priorsLoader, calibrationFit and 13 more | 95, 121, 131 | open |
| 140 | `worker/shards.js` | 69 | dayKeys, readRange, writeRows, migrateLegacy, pruneShards, purgeRows, DAY, dayOf and 3 more | 126, 143 | open |
| 141 | `worker/sporty.js` 🔒 | 117 | refreshSnapshot, loadSnapshotText, loadSnapshot, cleanSelections, bookReason, bookSelections, edgeGetText, edgePutText and 6 more | 117, 127, 137, 143 | open |
| 142 | `worker/sr.js` 🔒 | 60 | srMatch, srSets, srRowOf, srLiveEvent, GISMO, CACHE, told, ENDED and 3 more | 136 | open |
| 143 | `worker/store.js` | 48 | hasStore, getJson, putJson, update, list, remove, PREFIX | 138, 140, 141, 166 | open |
| 144 | `worker/tennis-worker.js` | 84 | json, ownPagesOnly, appMirrorRoute, BUILD, CORS, OWN_PAGE, engine, APP_MIRROR_ORIGIN and 1 more | 120, 127, 130, 132, 134, 145 | open |
| 145 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 144 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 146 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |
| 147 | `sw.js` | 4 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 148 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 154 | open |
| 149 | `tools/backtest-core.mjs` | 78 | plain, start, walk, replay, lines, MARKETS, surf, knownAt and 7 more | 95, 116, 136, 150, 151, 174, 175, 176, 177, 178 | open |
| 150 | `tools/backtest-job.mjs` | 35 | shuffled, work, beats, run, r4, ALL | 116, 149, 173, 174, 183, 186, 193 | open |
| 151 | `tools/body-core.mjs` | 27 | bodies, fit, judge, through, FACTS, dot, stepOf | 149, 152 | open |
| 152 | `tools/body-job.mjs` | 11 | run, KEY, numbers | 151, 173, 174, 186, 193 | open |
| 153 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 173, 194, 196 | open |
| 154 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 148, 193, 194, 196, 197, 198, 199, 200 | open |
| 155 | `tools/cf-usage.py` | 99 |  | 195, 199 | open |
| 156 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 157 | open |
| 157 | `tools/clock.mjs` | 23 | late, main | 156, 196, 199 | open |
| 158 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 22, 32, 40, 47, 73, 102, 104, 115 | open |
| 159 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 171 | open |
| 160 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 199 | open |
| 161 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 171 | open |
| 162 | `tools/kinds-job.mjs` | 16 | tally, kindOf | 129, 164, 173, 193 | open |
| 163 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 119, 193 | open |
| 164 | `tools/lines-core.mjs` | 158 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 20 more | 120, 129, 162, 165, 179 | open |
| 165 | `tools/lines-job.mjs` | 52 | trouble, readScores, main, HOUR, scoreDays | 120, 129, 164, 166, 173, 193, 196 | open |
| 166 | `tools/lines-names.mjs` | 8 | sportyHealth | 117, 143, 165 | open |
| 167 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 168 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 169 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 171 | open |
| 170 | `tools/own-core.mjs` | 26 | finalFor, firstWon, betsOf, tally, AB, numberOf, onLine, free and 1 more | 136, 171, 179, 180, 186, 192 | open |
| 171 | `tools/own-job.mjs` | 32 | honestBets, runOwn, F, MARKET, group | 116, 120, 129, 159, 161, 169, 170, 173, 174, 186 | open |
| 172 | `tools/pool-fit.mjs` | 79 | poolRowOf, mergePool, fitPool, surfaceOf, gamesOf, loadOf, fitFatigue, POOL_KEEP_DAYS and 4 more | 95, 136, 137 | open |
| 173 | `tools/r2-store.mjs` | 26 | openStore | 150, 152, 153, 162, 165, 171, 175, 176, 177, 178 | open |
| 174 | `tools/ratings-core.mjs` | 44 | expected, follow, handOut, through, RATING, kind, prepare | 116, 149, 150, 152, 171, 175, 176, 177, 178, 179 | open |
| 175 | `tools/ratings-duel.mjs` | 31 | losses, duel, FROM, GROUPS | 149, 173, 174, 186, 192, 193 | open |
| 176 | `tools/ratings-fit.mjs` | 29 | score, FROM | 149, 173, 174, 186, 192, 193 | open |
| 177 | `tools/ratings-job.mjs` | 24 | runRate, FORM, pastOf, realOf, beside | 116, 149, 173, 174, 183, 186, 193 | open |
| 178 | `tools/ratings-look.mjs` | 34 | wide, solve, look, FROM, low, WAYS, keep | 116, 149, 173, 174, 186, 192, 193 | open |
| 179 | `tools/real-core.mjs` | 54 | linesOf, meetings, formOf, replayLines, verdict, follows, winners, money and 9 more | 107, 116, 149, 164, 170, 174, 180, 192 | open |
| 180 | `tools/real-job.mjs` | 27 | shuffled, newerOf, runReal, F, stepOf, seenOf | 116, 129, 149, 170, 173, 174, 179, 186, 193 | open |
| 181 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 173, 193 | open |
| 182 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 190 | open |
| 183 | `tools/scoreboard.mjs` | 48 | addCells, scoreboard, readCells, call, bendOf, z, newCells, STEPS and 4 more | 149, 150, 177 | open |
| 184 | `tools/season-check.mjs` | 38 | samePerson, firstFits, espnMatches, hold, run, plainName, initialsOf, fits and 3 more | 173, 186, 193 | open |
| 185 | `tools/season-fill.mjs` | 43 | daysToAsk, playersToRead, runFill, maxOf, minutesOf, arg, FIRST_DAYS | 173, 186, 193 | open |
| 186 | `tools/season-store.mjs` | 86 | source, surfaceOf, packTour, packMatch, readPlayer, readDay, openSeasons, TS_PREFIX and 5 more | 129, 136, 137, 149, 150, 152, 170, 171, 175, 176 | open |
| 187 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 189 | open |
| 188 | `tools/settings-job.mjs` | 16 | bring, PARTS, three, had, plan | 149, 174, 186, 189, 192, 193 | open |
| 189 | `tools/settings-run.mjs` | 24 | thread, main | 173, 187, 188 | open |
| 190 | `tools/shadow-run.js` | 138 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 6 more | 182, 199 | open |
| 191 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 199 | open |
| 192 | `tools/tn-fast.mjs` | 50 | cell, put, table, mean, over, curve, setAt, setGames and 14 more | 95, 149, 170, 171, 174, 175, 176, 178, 179, 188 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 193 | `.github/workflows/backtest.yml` | 117 |  | 150, 152, 154, 162, 163, 165, 171, 175, 176, 177 | open |
| 194 | `.github/workflows/brain.yml` | 38 |  | 153, 154 | open |
| 195 | `.github/workflows/cf-usage.yml` | 24 |  | 155 | open |
| 196 | `.github/workflows/clock.yml` | 77 |  | 153, 154, 157, 165 | open |
| 197 | `.github/workflows/deploy-tennis-worker.yml` | 159 |  | 154 | open |
| 198 | `.github/workflows/locked-inputs.yml` | 19 |  | 154 | open |
| 199 | `.github/workflows/shadow-run.yml` | 95 |  | 154, 155, 157, 160, 190, 191 | open |
| 200 | `.github/workflows/tests.yml` | 162 |  | 154 | open |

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
