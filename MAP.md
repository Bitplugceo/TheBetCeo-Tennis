# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

189 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `worker/backend.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 278 | #time-limit-v1, #engine-one-rule-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #look-css, #look-js, #tn-critical-lock and 22 more | 63, 66, 94, 97, 101, 102, 111, 148 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 99, 148 | open |
| 3 | `parts/01-start/02-boot-errors.js` | 117 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 32, 63, 102, 111 | open |
| 4 | `parts/01-start/03-boot.js` | 84 | reportText, trackerText, copyText, copySaid, boot, __tnMatchGen, __tnRenderLimit, __tnOpenTracker and 4 more | 10, 12, 27, 32, 33, 38, 40, 63, 67, 111 | open |
| 5 | `parts/01-start/04-one-rule-last5.js` | 46 | num, need, count, form, agree, reach, hard, paint and 2 more | 59, 98, 99, 111, 168 | open |
| 6 | `parts/01-start/05-last5-words.js` | 16 |  | 99 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 7 | `parts/03-leagues-and-teams/01-league-picker.js` | 67 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 8, 12, 99, 101, 102 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 8 | `parts/04-data-sources/01-fetch-json.js` 🔒 | 71 | renderLeagueOptions, refreshLeagues, fetchJson, tnSbSnapshot, g_leagueDay, _cache, gismo, sportyTN and 7 more | 4, 7, 9, 10, 11, 12, 13, 14, 28, 63 | open |
| 9 | `parts/04-data-sources/02-gismo-competition-meta.js` 🔒 | 143 | tnLinesRenewed, tnSbUnpackLine, tnSbEvent, tnSbLines, tnSbLeagueName, tnBookOf, tnSbPlayable, tnSbDay and 14 more | 8, 10, 12, 13, 20, 34, 50, 57, 63, 66 | open |
| 10 | `parts/04-data-sources/03-load-player-history.js` 🔒 | 111 | tnGismoEnrich, fromGismo, tnSameMatch, fromSporty, tnCountSets, partialScore, normName, tnNameKey and 16 more | 4, 9, 11, 12, 13, 20, 27, 28, 40, 63 | open |
| 11 | `parts/04-data-sources/04-fetch-stats.js` 🔒 | 84 | tnRenderFetchNotes, fetchStats, tnServeFetch, tnNextOf, tnPlayedSince, TN_FAST_MAX_AGE | 4, 8, 10, 12, 20, 28, 63, 98, 101, 112 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 12 | `parts/05-games-and-lines/01-load-fixtures.js` 🔒 | 127 | onLeagueChange, tnOnLeagueChangeBody, watDayBounds, loadFixtures, tnStartedNow, tnConfirmStart, onFixtureSelect, tnTrackLoad and 13 more | 4, 8, 9, 10, 11, 27, 28, 29, 50, 63 | open |
| 13 | `parts/05-games-and-lines/02-v2-fetch-lines.js` 🔒 | 54 | tnV2FetchLines, tnShowLines, __bbSportyRaw | 8, 9, 10, 14, 18, 19, 22, 28, 63, 101 | open |
| 14 | `parts/05-games-and-lines/03-lines-now.js` 🔒 | 25 | tnWithLive, tnLinesNow, TN_LINES_OLD_MS, g_tnLive, __tnSbSnap | 8, 9, 12, 13, 63, 99 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 15 | `parts/06-form-and-meetings/01-v2-ledger-record.js` | 92 | tnV2LedgerLoad, tnV2LedgerKeep, tnV2Round, tnV2LedgerSave, tnV2LedgerRecord, tnV2LedgerSettle, tnV2SettleRound, tnV2LedgerReport and 8 more | 16, 18, 23, 24, 29, 44, 46, 47, 63, 93 | open |
| 16 | `parts/06-form-and-meetings/02-v2-ledger-sync.js` | 69 | tnResultText, tnV2SrcFilterHtml, tnSyncState, tnV2LedgerSync, g_tnV2LedgerSyncBusy, __tnTrkSrc, __tnV2LedgerSync | 15, 20, 37, 38, 46, 47, 60, 63, 65, 111 | open |
| 17 | `parts/06-form-and-meetings/03-last5-ui.js` | 27 | parseCount, badCount, updateLabels, updateAll, tnUpdateSampleCountLabels | 102 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 18 | `parts/08-engine/01-form.js` | 134 | tnV2Num, tnV2CatGender, tnV2Pool, tnV2Category, take, pull, of, tnV2ReadInputs and 13 more | 13, 15, 19, 20, 22, 23, 29, 45, 63, 112 | open |
| 19 | `parts/08-engine/02-v2-evaluate.js` | 103 | tnV2Evaluate, tnV2LineText, tnHalfLine, tnMainLadder, tnHonestRows, tnPriceRows, tnV2HalfRows, tnSavedMap and 5 more | 10, 12, 13, 18, 20, 21, 29, 63, 93, 112 | open |
| 20 | `parts/08-engine/03-saved-rows.js` | 92 | tnPullSaved, tnSavedOf, tnDqOf, tnSavedRows, tnH2HRequired, tnH2HFinal, tnH2HQualify, tnFormCheck and 7 more | 9, 10, 11, 18, 19, 21, 34, 43, 51, 63 | open |
| 21 | `parts/08-engine/04-min-edge-html.js` | 46 | tnTakeMinEdge, tnLoadMinEdge, tnLiveEdges, tnMinEdgeFor, tnEdgePts, tnEdgeBelow, tnMinEdgeHtml, tnV2ApplyRules and 5 more | 19, 20, 24, 29, 34, 43, 46, 63, 65, 105 | open |
| 22 | `parts/08-engine/05-v2-bind-inputs.js` | 42 | tnTypedLine, tnV2SetSrc, tnV2BindInputs, tnV2Actual, tnV2Grade | 4, 9, 10, 12, 13, 15, 18, 20, 27, 35 | open |
| 23 | `parts/08-engine/06-v2-calibration.js` | 79 | tnV2BlendWeights, tnV2FitPlatt, tnV2Calibration, tnV2UnderdogLean, tnV2Paired, TN_COIN_LL | 15, 18, 24, 29, 44, 46, 47, 93, 112 | open |
| 24 | `parts/08-engine/07-tn-v2-learn-css.js` | 51 | tnV2PickWindow, tnV2WinRow, tnV2WinTable, tnV2Group, tnV2Calib, tnV2ReportCards, TN_V2_LABEL, tnV2Esc and 5 more | 15, 18, 21, 23, 29, 45, 46, 47, 60, 111 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 25 | `parts/09-predict/01-page-league-section.html` | 131 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 58 more | 111 | open |
| 26 | `parts/09-predict/02-page-b-xt-section.html` | 143 | #bGWon, #bGLost, #bSWonAway, #bSLostAway, #bXtSection, #bXtTbLabel, #bXtTb, #bXtTot and 28 more | 101, 105 | open |
| 27 | `parts/09-predict/03-clear-inputs.js` | 62 | makeSectionsCollapsible, openSection, closeSection, accordionOpen, tnFreshCapture, tnFreshRestore, clearInputs, g_tnFresh and 2 more | 4, 10, 11, 12, 18, 22, 28, 63, 101, 111 | open |
| 28 | `parts/09-predict/04-fast-apply.js` 🔒 | 51 | tnGamesUsed, tnShowGames, tnFastIds, tnFastCapture, tnFastRows, tnFastUsable, tnFastApply, fetchLines and 2 more | 4, 8, 9, 10, 11, 12, 13, 27, 51, 63 | open |
| 29 | `parts/09-predict/05-v2-run-engine.js` | 133 | tnV2RunEngine, tnLockHistory, tnLockOldChoose, tnLockRankChoose, tnV2RenderRows, tnV2Explain, TN_V2_SHORT, __tnLastModel and 1 more | 10, 12, 15, 18, 19, 32, 63, 93, 111, 112 | open |
| 30 | `parts/09-predict/06-boxes-are-read-only.js` | 5 | go | 102 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 31 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 87 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText and 16 more | 102, 148 | open |
| 32 | `parts/10-tracked-picks/02-restore-picks.js` | 122 | runEngine, tnBookSel, tnFinalPicks, tnPublishPicks, leanFix, tnTombSave, tnTombOut, tnSendDeleted and 31 more | 4, 29, 33, 34, 35, 37, 38, 63, 65, 66 | open |
| 33 | `parts/10-tracked-picks/03-tracker-save.js` | 67 | tnScheduleRetry, tnOpenIdb, tnIdbWriteNow, tnIdbSave, tnIdbFlush, tnIdbHydrate, trackerLoad, tnPruneOldPicks and 6 more | 4, 12, 32, 34, 35, 36, 37, 49, 63, 97 | open |
| 34 | `parts/10-tracked-picks/04-one-pick.js` | 62 | trackPicks, tnOnePick, g_tnPushBusy | 9, 10, 20, 29, 32, 35, 37, 63, 97, 99 | open |
| 35 | `parts/10-tracked-picks/05-sync-picks-to-worker.js` | 58 | syncPicksToWorker, actualOf, tnScoreOf, gradeActual, tnApplyWorkerRow, settlePick, gamesLeft, tnScoreOk and 1 more | 4, 18, 22, 32, 34, 37, 40, 42, 63, 64 | open |
| 36 | `parts/10-tracked-picks/06-poll-live-game-clocks-impl.js` | 30 | _pollLiveGameClocksImpl | 8, 32, 33, 38, 40, 63, 64 | open |
| 37 | `parts/10-tracked-picks/07-pull-worker-picks.js` | 35 | pullWorkerPicks | 4, 16, 18, 32, 33, 34, 35, 38, 40, 63 | open |
| 38 | `parts/10-tracked-picks/08-render-tracker.js` | 88 | configPageHtml, tnFindPick, tnPickLive, tnListGroup, tnStartMs, tnSortTracked, tnPickVisible, tnRowHtml and 9 more | 4, 16, 32, 34, 40, 46, 63, 67, 68, 111 | open |
| 39 | `parts/10-tracked-picks/09-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 101, 102, 148 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 40 | `parts/11-settle-picks/01-auto-settle.js` | 101 | settleRetired, srFinal, applyFinal, tnFinalVoid, autoSettle, tnLiveClockText, _tickLiveClocks, startLiveClockTicker and 12 more | 4, 8, 9, 10, 35, 36, 38, 63, 64, 65 | open |
| 41 | `parts/11-settle-picks/02-manual-score-actual.js` | 39 | tnGamesCan, tnManualScoreActual | 42 | open |
| 42 | `parts/11-settle-picks/03-open-manual-settle.js` | 53 | tnValidateManualSettlement, openManualSettle | 4, 10, 32, 33, 35, 38, 41, 63, 99, 105 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 43 | `parts/12-learner/01-league-trust-html.js` | 61 | tnLoadLeagueTrust, tnTrustReady, tnHoldOver, tnTrustCame, tnLeaguePausedWhy, tnLeaguePauseRows, configLabHtml, tnLeagueTrustHtml and 1 more | 10, 20, 21, 24, 32, 34, 46, 49, 50, 63 | open |
| 44 | `parts/12-learner/02-learn-note.js` | 31 | tnLearnState, tnLearnLogLoad, tnMore, tnLearnNote, TN_LEARN_SNAP_KEY | 15, 23, 24, 29, 46, 63 | open |
| 45 | `parts/12-learner/03-past-rows.js` | 30 | tnV2ModelNames, tnV2LearnInfo, tnV2LearnInfoClose, tnPastRows, TN_V2_LEARN_INFO, g_tnInfoBack | 15, 18, 24, 46, 97, 99, 112 | open |
| 46 | `parts/12-learner/04-v2-learning-html.js` | 69 | tnV2LearningHtml | 15, 16, 18, 20, 21, 24, 44, 45, 47, 97 | open |
| 47 | `parts/12-learner/05-v2-upgrades-html.js` | 38 | tnV2UpgradesHtml, tnV2Names, tnV2LearningPageText, tnV2ExportLedger, tnV2LedgerHealth, tnV2SyncText | 4, 15, 16, 18, 23, 24, 46, 63, 66, 68 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 48 | `parts/14-auto-parlay/01-page-ap-modal.html` | 99 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 54 more | 99 | open |
| 49 | `parts/14-auto-parlay/02-load.js` | 138 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 19 more | 33, 50, 51, 52, 53, 54, 55, 56, 57, 58 | open |
| 50 | `parts/14-auto-parlay/03-predict-one-now.js` 🔒 | 172 | bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, sameSelection, fmtPct and 12 more | 9, 12, 49, 51, 52, 53, 54, 57, 58, 61 | open |
| 51 | `parts/14-auto-parlay/04-tracked-picks-for.js` 🔒 | 137 | finishGame, savedResultFor, trackedPicksFor, savedAtOf, apMoved, fillReady, fillSoon, pendingFor and 6 more | 9, 20, 32, 34, 49, 50, 52, 53, 57, 58 | open |
| 52 | `parts/14-auto-parlay/05-render.js` | 135 | sigOfEvent, sigChanged, recheckSaved, runLoop, pauseRun, counts, render, markSeg and 1 more | 8, 9, 20, 49, 50, 51, 53, 58, 99, 101 | open |
| 53 | `parts/14-auto-parlay/06-render-all-games.js` | 165 | renderAllGames, _moved, candidates, addCandidate, apHasBook, liveStatusRows, isLocked, row and 4 more | 49, 50, 51, 52, 54, 55, 56, 58, 95, 111 | open |
| 54 | `parts/14-auto-parlay/07-validate-legs.js` | 118 | slipStats, parlayText, tnBookName, tnValidateLiveSelection, tnNameWarn, bookBaseUrl, legName, usedAlready and 13 more | 8, 10, 19, 49, 50, 51, 55, 56, 57, 58 | open |
| 55 | `parts/14-auto-parlay/08-book-slip-now.js` | 139 | postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkClean and 11 more | 49, 50, 51, 53, 54, 56, 57, 58, 99, 109 | open |
| 56 | `parts/14-auto-parlay/09-run-split.js` | 116 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 12 more | 49, 53, 54, 55, 57, 58, 99, 109, 111 | open |
| 57 | `parts/14-auto-parlay/10-run-random.js` | 159 | runRandom, bindMulti, copyText, fallback, availableMap, leagueGameCount, probeAvailableLeagues, setLeague and 5 more | 8, 9, 20, 49, 50, 51, 54, 55, 56, 58 | open |
| 58 | `parts/14-auto-parlay/11-bind.js` | 145 | clearAll, forgetAll, openPanel, closePanel, bind, setLegs, setDay, seg and 6 more | 34, 49, 50, 51, 52, 53, 54, 55, 56, 57 | open |
| 59 | `parts/14-auto-parlay/12-lock-rank.js` | 146 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 8 more | 5, 18, 20, 29, 54, 68, 87, 97, 98, 101 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 60 | `parts/15-results-and-reports/01-report-html.js` | 42 | reportHtml, _sevClass | 16, 24, 32, 38, 62, 63, 67, 68, 98, 111 | open |
| 61 | `parts/15-results-and-reports/02-results-by-match-1.js` | 160 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 11 more | 4, 49, 50, 51, 62, 101, 111 | open |
| 62 | `parts/15-results-and-reports/03-results-by-match-2.js` | 43 | actualText, winPct, rows | 32, 34, 38, 40, 50, 60, 61, 67, 68, 111 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 63 | `parts/16-debug/01-tn-data.js` | 88 | isFiniteVal, tnUsageFmt, tnUsageBadgeHtml, tnUsageRefresh, trackerDebug, engineDebug, withErrorBoundary, reportSoftFailure and 30 more | 4, 8, 9, 10, 11, 12, 32, 33, 66, 68 | open |
| 64 | `parts/16-debug/02-count-now.js` | 47 | finalizeEarly, tnCountNow, tnSettleLiveDecided | 18, 35, 36, 37, 40, 63, 96, 99, 111 | open |
| 65 | `parts/16-debug/03-trigger-tracker-military-raid.js` | 43 | tnLiveBlockHtml, raidLog, tnReconcileBuckets, tnPurgeZombieKeys, triggerTrackerMilitaryRaid | 15, 16, 20, 21, 32, 33, 38, 40, 63, 105 | open |
| 66 | `parts/16-debug/04-debug-panel.js` | 150 | log, clear, toggleFilter, copy, _render, open, close, runTestFetch and 2 more | 1, 9, 10, 18, 32, 35, 40, 47, 63, 112 | open |
| 67 | `parts/16-debug/05-update-tracker-insights-button.js` | 31 | syncTrackerModalView, updateTrackerInsightsButton, setTrackerModalView, _rec, _groupRows, _table, _card, g_trackerView and 10 more | 4, 24, 38, 60, 62, 63, 66, 101, 111 | open |
| 68 | `parts/16-debug/06-health-html.js` | 28 | debugHtml, healthHtml | 10, 32, 33, 38, 47, 59, 60, 62, 63, 97 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 69 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 102, 105, 111 | open |
| 70 | `parts/17-phone-app/02-app-notify.js` | 131 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 14 more | 32, 49, 50, 66, 97, 99, 101, 107, 109, 111 | open |
| 71 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 102 | open |
| 72 | `parts/17-phone-app/04-refresh-on-open.js` | 115 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 49, 58, 99, 101, 105, 148 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 73 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 315 |  | 111 | open |
| 74 | `parts/18-look/02-engine-2-dark-mode-section-toggle.css` | 310 |  | 102, 111 | open |
| 75 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 315 |  | 102, 111, 148 | open |
| 76 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card.css` | 310 |  | 102, 111, 148 | open |
| 77 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 310 |  | 111 | open |
| 78 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 295 |  | 111 | open |
| 79 | `parts/18-look/07-theme.js` | 10 |  | 101, 111 | open |
| 80 | `parts/18-look/08-league-picker.css` | 18 |  |  | open |
| 81 | `parts/18-look/09-auto-parlay.css` | 258 |  | 111 | open |
| 82 | `parts/18-look/10-copy-confirm.js` | 12 |  |  | open |
| 83 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 111 | open |
| 84 | `parts/18-look/12-touch-area.css` | 27 |  | 101 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 85 | `parts/ORDER-worker-backend.js` | 7 |  | 92, 102 | open |
| 86 | `parts/19-server/01-sporty-route.js` | 116 | writeAllowed, snapEvents, groupTournaments, rowToSporty, sportyRoute, gismoRoute, GISMO, DAY and 6 more | 35, 63, 87, 88, 89, 90, 91, 92, 93, 99 | open |
| 87 | `parts/19-server/02-picks-route.js` | 94 | stripLedgerRow, purgeRemovedMarkets, migrateStores, dedupeSameBet, picksRoute, sameBet, PK, LG and 11 more | 59, 86, 88, 89, 91, 92, 97, 99, 105 | open |
| 88 | `parts/19-server/03-store-rows.js` | 114 | fastValid, fastPrune, fastRoute, ledgerRoute, predictionsRoute, storeRows, loadDays, FAST_MAX_AGE and 6 more | 63, 86, 87, 89, 90, 92, 99, 105, 109 | open |
| 89 | `parts/19-server/04-settle-stored.js` | 90 | settleTurn, settleStored, prunePlayers, oldFinalsKeys, finalFromResult, playedLine, trustRowsOfLedger, labRows and 10 more | 35, 86, 87, 88, 90, 91, 92, 101, 102, 105 | open |
| 90 | `parts/19-server/05-rebuild-derived.js` | 102 | sameFormula, edgeRowsOfLedger, edgeLearnPass, edgeLearnGet, leagueTrustGet, rebuildDerived, snapshotDue, slotOf and 9 more | 35, 63, 86, 88, 89, 91, 92, 93, 101, 105 | open |
| 91 | `parts/19-server/06-pool-route.js` | 82 | serveStep, cronPass, onePass, poolRoute, POOL_MAX_BYTES | 86, 87, 89, 90, 92, 102, 111 | open |
| 92 | `parts/19-server/07-backend-route.js` | 92 | cleanFatigue, derived, cappedBody, backendRoute, BODY_MAX_BYTES | 85, 86, 87, 88, 89, 90, 91, 99, 106, 109 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 93 | `engine/tn-engine.js` | 363 | wide, bisect, getFormat, holdProb, holdFrom, pointFromHold, tbServerIsFirst, tiebreakProb and 29 more | 15, 19, 23, 29, 46, 90, 112, 139, 161, 181 | open |
| 94 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 46, 99 | open |
| 95 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 20, 38, 49, 53, 97, 98 | open |
| 96 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 40, 64, 109 | open |
| 97 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 1, 8, 24, 32, 33, 34, 45, 46, 99, 101 | open |
| 98 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 5, 10, 11, 28, 50, 59, 60, 66, 95, 112 | open |
| 99 | `shared/line-watch.js` | 204 | hard, half, noWhole, judge, open, stand, text, firstOf and 28 more | 2, 6, 18, 29, 34, 38, 51, 86, 97, 105 | open |
| 100 | `shared/look.css` | 87 |  | 111 | open |
| 101 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 4, 11, 12, 29, 50, 59, 61, 72, 97 | open |
| 102 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 3, 4, 7, 10, 11, 12, 15, 101, 111 | open |
| 103 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 38, 53, 58, 99, 101 | open |
| 104 | `shared/one-rule.js` | 56 | num, need, count, form, agree, reach, hard, paint and 2 more | 59, 98, 105 | open |
| 105 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 12, 15, 18, 20, 21, 26, 29, 32, 65, 99 | open |
| 106 | `shared/price-rule.js` | 27 | price, shut, keeps, key, list, of, PriceRule | 9, 19, 20, 49, 59, 92 | open |
| 107 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 70, 99, 101 | open |
| 108 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 40, 65, 111 | open |
| 109 | `shared/slip-book.js` | 140 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 9 more | 35, 42, 54, 55, 56, 57, 60, 92, 99, 111 | open |
| 110 | `shared/slip-mix.js` | 47 | num, level, ev, allows, worth, pick, table, take and 2 more | 49, 52, 53, 58, 97, 101 | open |
| 111 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 1, 4, 16, 24, 27, 29, 38, 53, 61, 67 | open |
| 112 | `shared/tn-formula.js` | 224 | surfaceKey, category, calibrate, format, par, share, strength, serveSide and 32 more | 18, 93, 139, 140, 160, 163, 166, 167, 168, 169 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 113 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 128, 131, 155 | open |
| 114 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 115, 116, 125 | open |
| 115 | `worker/books-sport.js` | 16 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 114, 116, 152 | open |
| 116 | `worker/books.js` | 220 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, round and 29 more | 114, 115, 125, 134, 153, 154, 160 | open |
| 117 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName |  | open |
| 118 | `worker/edge-learn.js` | 106 | edgeRowsOfRecord, scoreAt, erfc, pairedGain, edgeGrid, tuneEdge, tuneAll, edgePublic and 7 more | 127 | open |
| 119 | `worker/engine-lock.js` | 119 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, createEngineLock, key and 7 more | 124 | open |
| 120 | `worker/gate.js` 🔒 | 168 | limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate, sbJson, GAP_MS and 14 more | 131, 134 | open |
| 121 | `worker/league-trust.js` | 72 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 |  | open |
| 122 | `worker/lines-sport.js` | 16 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 123, 151, 153, 154, 160, 169, 175 | open |
| 123 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 122, 134 | open |
| 124 | `worker/lock-instance.js` | 3 | lockDO, TN_LOCK | 119, 134 | open |
| 125 | `worker/match-list.js` | 66 | snapshotAgeMs, rowOf, matchOf, servedList, matchNow, SERVED_KEY, KEYS, num and 4 more | 114, 116, 128 | open |
| 126 | `worker/push.js` | 194 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 22 more | 134 | open |
| 127 | `worker/results.js` | 208 | normName, nameKey, genderOf, compactEvent, finalOf, actualOf, scoreOf, gradeOf and 23 more | 118, 132, 139, 159, 161, 175 | open |
| 128 | `worker/sb-lines.js` 🔒 | 181 | lineSane, leagueBlockReason, parseSpec, outcomeOf, sideOf, mapMarket, pickMain, compactSbEvent and 27 more | 113, 125, 131, 161, 175 | open |
| 129 | `worker/serve.js` 🔒 | 84 | wonOf, parseDetails, fetchDetails, groundOfInfo, fetchGround, serveStats, GISMO, SERVE_FIELDS and 3 more | 133 | open |
| 130 | `worker/shards.js` | 69 | dayKeys, readRange, writeRows, migrateLegacy, pruneShards, purgeRows, DAY, dayOf and 3 more | 133 | open |
| 131 | `worker/sporty.js` 🔒 | 117 | refreshSnapshot, loadSnapshotText, loadSnapshot, cleanSelections, bookReason, bookSelections, edgeGetText, edgePutText and 6 more | 113, 120, 128, 133 | open |
| 132 | `worker/sr.js` 🔒 | 60 | srMatch, srSets, srRowOf, srLiveEvent, GISMO, CACHE, told, ENDED and 3 more | 127 | open |
| 133 | `worker/store.js` | 48 | hasStore, getJson, putJson, update, list, remove, PREFIX | 129, 130, 131, 155 | open |
| 134 | `worker/tennis-worker.js` | 84 | json, ownPagesOnly, appMirrorRoute, BUILD, CORS, OWN_PAGE, engine, APP_MIRROR_ORIGIN and 1 more | 116, 120, 123, 124, 126, 135 | open |
| 135 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 134 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 136 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |
| 137 | `sw.js` | 4 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 138 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 144 | open |
| 139 | `tools/backtest-core.mjs` | 78 | plain, start, walk, replay, lines, MARKETS, surf, knownAt and 7 more | 93, 112, 127, 140, 141, 163, 164, 165, 166, 167 | open |
| 140 | `tools/backtest-job.mjs` | 35 | shuffled, work, beats, run, r4, ALL | 112, 139, 162, 163, 172, 175, 182 | open |
| 141 | `tools/body-core.mjs` | 27 | bodies, fit, judge, through, FACTS, dot, stepOf | 139, 142 | open |
| 142 | `tools/body-job.mjs` | 11 | run, KEY, numbers | 141, 162, 163, 175, 182 | open |
| 143 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 162, 183, 185 | open |
| 144 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 138, 182, 183, 185, 186, 187, 188, 189 | open |
| 145 | `tools/cf-usage.py` | 99 |  | 184, 188 | open |
| 146 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 147 | open |
| 147 | `tools/clock.mjs` | 23 | late, main | 146, 185, 188 | open |
| 148 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 24, 31, 39, 46, 72, 99, 101, 111 | open |
| 149 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 188 | open |
| 150 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 160 | open |
| 151 | `tools/kinds-job.mjs` | 16 | tally, kindOf | 122, 153, 162, 182 | open |
| 152 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 115, 182 | open |
| 153 | `tools/lines-core.mjs` | 158 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 20 more | 116, 122, 151, 154, 168 | open |
| 154 | `tools/lines-job.mjs` | 52 | trouble, readScores, main, HOUR, scoreDays | 116, 122, 153, 155, 162, 182, 185 | open |
| 155 | `tools/lines-names.mjs` | 8 | sportyHealth | 113, 133, 154 | open |
| 156 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 157 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 158 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 160 | open |
| 159 | `tools/own-core.mjs` | 26 | finalFor, firstWon, betsOf, tally, AB, numberOf, onLine, free and 1 more | 127, 160, 168, 169, 175, 181 | open |
| 160 | `tools/own-job.mjs` | 32 | honestBets, runOwn, F, MARKET, group | 112, 116, 122, 150, 158, 159, 162, 163, 175, 181 | open |
| 161 | `tools/pool-fit.mjs` | 79 | poolRowOf, mergePool, fitPool, surfaceOf, gamesOf, loadOf, fitFatigue, POOL_KEEP_DAYS and 4 more | 93, 127, 128 | open |
| 162 | `tools/r2-store.mjs` | 26 | openStore | 140, 142, 143, 151, 154, 160, 164, 165, 166, 167 | open |
| 163 | `tools/ratings-core.mjs` | 44 | expected, follow, handOut, through, RATING, kind, prepare | 112, 139, 140, 142, 160, 164, 165, 166, 167, 168 | open |
| 164 | `tools/ratings-duel.mjs` | 31 | losses, duel, FROM, GROUPS | 139, 162, 163, 175, 181, 182 | open |
| 165 | `tools/ratings-fit.mjs` | 29 | score, FROM | 139, 162, 163, 175, 181, 182 | open |
| 166 | `tools/ratings-job.mjs` | 24 | runRate, FORM, pastOf, realOf, beside | 112, 139, 162, 163, 172, 175, 182 | open |
| 167 | `tools/ratings-look.mjs` | 34 | wide, solve, look, FROM, low, WAYS, keep | 112, 139, 162, 163, 175, 181, 182 | open |
| 168 | `tools/real-core.mjs` | 54 | linesOf, meetings, formOf, replayLines, verdict, follows, winners, money and 9 more | 5, 112, 139, 153, 159, 163, 169, 181 | open |
| 169 | `tools/real-job.mjs` | 27 | shuffled, newerOf, runReal, F, stepOf, seenOf | 112, 122, 139, 159, 162, 163, 168, 175, 182 | open |
| 170 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 162, 182 | open |
| 171 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 179 | open |
| 172 | `tools/scoreboard.mjs` | 48 | addCells, scoreboard, readCells, call, bendOf, z, newCells, STEPS and 4 more | 139, 140, 166 | open |
| 173 | `tools/season-check.mjs` | 38 | samePerson, firstFits, espnMatches, hold, run, plainName, initialsOf, fits and 3 more | 162, 175, 182 | open |
| 174 | `tools/season-fill.mjs` | 43 | daysToAsk, playersToRead, runFill, maxOf, minutesOf, arg, FIRST_DAYS | 162, 175, 182 | open |
| 175 | `tools/season-store.mjs` | 86 | source, surfaceOf, packTour, packMatch, readPlayer, readDay, openSeasons, TS_PREFIX and 5 more | 122, 127, 128, 139, 140, 142, 159, 160, 164, 165 | open |
| 176 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 178 | open |
| 177 | `tools/settings-job.mjs` | 16 | bring, PARTS, three, had, plan | 139, 163, 175, 178, 181, 182 | open |
| 178 | `tools/settings-run.mjs` | 24 | thread, main | 162, 176, 177 | open |
| 179 | `tools/shadow-run.js` | 138 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 6 more | 171, 188 | open |
| 180 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 188 | open |
| 181 | `tools/tn-fast.mjs` | 50 | cell, put, table, mean, over, curve, setAt, setGames and 14 more | 93, 139, 159, 160, 163, 164, 165, 167, 168, 177 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 182 | `.github/workflows/backtest.yml` | 117 |  | 140, 142, 144, 151, 152, 154, 160, 164, 165, 166 | open |
| 183 | `.github/workflows/brain.yml` | 38 |  | 143, 144 | open |
| 184 | `.github/workflows/cf-usage.yml` | 24 |  | 145 | open |
| 185 | `.github/workflows/clock.yml` | 77 |  | 143, 144, 147, 154 | open |
| 186 | `.github/workflows/deploy-tennis-worker.yml` | 159 |  | 144 | open |
| 187 | `.github/workflows/locked-inputs.yml` | 19 |  | 144 | open |
| 188 | `.github/workflows/shadow-run.yml` | 95 |  | 144, 145, 147, 149, 179, 180 | open |
| 189 | `.github/workflows/tests.yml` | 145 |  | 144 | open |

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
