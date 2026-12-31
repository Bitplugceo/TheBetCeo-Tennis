# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

196 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `worker/backend.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 277 | #time-limit-v1, #engine-one-rule-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #look-css, #look-js, #tn-critical-lock and 22 more | 62, 65, 94, 97, 102, 103, 107, 113, 114, 154 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 100, 154 | open |
| 3 | `parts/01-start/02-boot-errors.js` | 117 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 31, 62, 103, 113 | open |
| 4 | `parts/01-start/03-boot.js` | 84 | reportText, trackerText, copyText, copySaid, boot, __tnMatchGen, __tnRenderLimit, __tnOpenTracker and 4 more | 8, 10, 26, 31, 32, 37, 39, 62, 66, 113 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 5 | `parts/03-leagues-and-teams/01-league-picker.js` | 67 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 6, 10, 100, 102, 103, 111 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 6 | `parts/04-data-sources/01-fetch-json.js` 🔒 | 71 | renderLeagueOptions, refreshLeagues, fetchJson, tnSbSnapshot, g_leagueDay, _cache, gismo, sportyTN and 7 more | 4, 5, 7, 8, 9, 10, 11, 12, 27, 62 | open |
| 7 | `parts/04-data-sources/02-gismo-competition-meta.js` 🔒 | 143 | tnLinesRenewed, tnSbUnpackLine, tnSbEvent, tnSbLines, tnSbLeagueName, tnBookOf, tnSbPlayable, tnSbDay and 14 more | 6, 8, 10, 11, 18, 33, 49, 56, 62, 65 | open |
| 8 | `parts/04-data-sources/03-load-player-history.js` 🔒 | 111 | tnGismoEnrich, fromGismo, tnSameMatch, fromSporty, tnCountSets, partialScore, normName, tnNameKey and 16 more | 4, 7, 9, 10, 11, 18, 26, 27, 39, 62 | open |
| 9 | `parts/04-data-sources/04-fetch-stats.js` 🔒 | 84 | tnRenderFetchNotes, fetchStats, tnServeFetch, tnNextOf, tnPlayedSince, TN_FAST_MAX_AGE | 4, 6, 8, 10, 18, 27, 62, 98, 102, 114 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 10 | `parts/05-games-and-lines/01-load-fixtures.js` 🔒 | 127 | onLeagueChange, tnOnLeagueChangeBody, watDayBounds, loadFixtures, tnStartedNow, tnConfirmStart, onFixtureSelect, tnTrackLoad and 13 more | 4, 6, 7, 8, 9, 26, 27, 28, 49, 62 | open |
| 11 | `parts/05-games-and-lines/02-v2-fetch-lines.js` 🔒 | 54 | tnV2FetchLines, tnShowLines, __bbSportyRaw | 6, 7, 8, 12, 16, 17, 20, 27, 62, 102 | open |
| 12 | `parts/05-games-and-lines/03-lines-now.js` 🔒 | 25 | tnWithLive, tnLinesNow, TN_LINES_OLD_MS, g_tnLive, __tnSbSnap | 6, 7, 10, 11, 62, 100 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 13 | `parts/06-form-and-meetings/01-v2-ledger-record.js` | 93 | tnV2LedgerLoad, tnV2LedgerKeep, tnV2Round, tnV2LedgerSave, tnV2LedgerRecord, tnV2LedgerSettle, tnV2SettleRound, tnV2LedgerReport and 8 more | 14, 16, 21, 22, 28, 43, 45, 46, 62, 93 | open |
| 14 | `parts/06-form-and-meetings/02-v2-ledger-sync.js` | 69 | tnResultText, tnV2SrcFilterHtml, tnSyncState, tnV2LedgerSync, g_tnV2LedgerSyncBusy, __tnTrkSrc, __tnV2LedgerSync | 13, 18, 36, 37, 45, 46, 59, 62, 64, 113 | open |
| 15 | `parts/06-form-and-meetings/03-last5-ui.js` | 27 | parseCount, badCount, updateLabels, updateAll, tnUpdateSampleCountLabels | 103 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 16 | `parts/08-engine/01-form.js` | 117 | tnV2Num, tnV2CatGender, tnV2Pool, tnV2Category, take, pull, of, tnV2ReadInputs and 13 more | 11, 13, 17, 18, 20, 21, 28, 45, 62, 114 | open |
| 17 | `parts/08-engine/02-v2-evaluate.js` | 202 | tnV2Evaluate, tnV2LineText, tnHalfLine, tnMainLadder, tnHonestRows, tnReceipt, tnLineVerified, tnPriceRows and 11 more | 11, 16, 18, 19, 28, 62, 93, 100, 111, 114 | open |
| 18 | `parts/08-engine/03-saved-rows.js` | 98 | tnPullSaved, tnSavedOf, tnDqOf, tnSavedRows, tnH2HRequired, tnH2HFinal, tnH2HQualify, tnFormCheck and 7 more | 7, 8, 9, 16, 17, 19, 33, 42, 50, 62 | open |
| 19 | `parts/08-engine/04-min-edge-html.js` | 46 | tnTakeMinEdge, tnLoadMinEdge, tnLiveEdges, tnMinEdgeFor, tnEdgePts, tnEdgeBelow, tnMinEdgeHtml, tnV2ApplyRules and 5 more | 17, 18, 22, 28, 33, 42, 45, 62, 64, 106 | open |
| 20 | `parts/08-engine/05-v2-bind-inputs.js` | 42 | tnTypedLine, tnV2SetSrc, tnV2BindInputs, tnV2Actual, tnV2Grade | 4, 7, 8, 10, 11, 13, 16, 18, 26, 34 | open |
| 21 | `parts/08-engine/06-v2-calibration.js` | 79 | tnV2BlendWeights, tnV2FitPlatt, tnV2Calibration, tnV2UnderdogLean, tnV2Paired, TN_COIN_LL | 13, 16, 22, 28, 43, 45, 46, 93, 114 | open |
| 22 | `parts/08-engine/07-tn-v2-learn-css.js` | 51 | tnV2PickWindow, tnV2WinRow, tnV2WinTable, tnV2Group, tnV2Calib, tnV2ReportCards, TN_V2_LABEL, tnV2Esc and 5 more | 13, 16, 19, 21, 28, 44, 45, 46, 59, 113 | open |
| 23 | `parts/08-engine/08-shadow-core.js` | 101 | tnServeCoreAgg, tnShadowServeCore, tnShadowBridgeRating, tnShadowCandidates, TN_SHADOW | 8, 9, 10, 13, 16, 27, 28, 33, 93, 114 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 24 | `parts/09-predict/01-page-league-section.html` | 131 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 58 more | 113 | open |
| 25 | `parts/09-predict/02-page-b-xt-section.html` | 143 | #bGWon, #bGLost, #bSWonAway, #bSLostAway, #bXtSection, #bXtTbLabel, #bXtTb, #bXtTot and 28 more | 102, 106 | open |
| 26 | `parts/09-predict/03-clear-inputs.js` | 62 | makeSectionsCollapsible, openSection, closeSection, accordionOpen, tnFreshCapture, tnFreshRestore, clearInputs, g_tnFresh and 2 more | 4, 8, 9, 10, 16, 20, 27, 62, 102, 113 | open |
| 27 | `parts/09-predict/04-fast-apply.js` 🔒 | 51 | tnGamesUsed, tnShowGames, tnFastIds, tnFastCapture, tnFastRows, tnFastUsable, tnFastApply, fetchLines and 2 more | 4, 6, 7, 8, 9, 10, 11, 23, 26, 62 | open |
| 28 | `parts/09-predict/05-v2-run-engine.js` | 156 | tnV2RunEngine, tnLockHistory, tnLockOldChoose, tnLockRankChoose, tnV2RenderRows, tnV2Explain, TN_V2_SHORT, __tnLastModel and 1 more | 8, 10, 13, 16, 17, 31, 62, 93, 113, 114 | open |
| 29 | `parts/09-predict/06-boxes-are-read-only.js` | 5 | go | 103 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 30 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 87 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText and 16 more | 103, 154 | open |
| 31 | `parts/10-tracked-picks/02-restore-picks.js` | 122 | runEngine, tnBookSel, tnFinalPicks, tnPublishPicks, leanFix, tnTombSave, tnTombOut, tnSendDeleted and 31 more | 4, 28, 32, 33, 34, 36, 37, 62, 64, 65 | open |
| 32 | `parts/10-tracked-picks/03-tracker-save.js` | 67 | tnScheduleRetry, tnOpenIdb, tnIdbWriteNow, tnIdbSave, tnIdbFlush, tnIdbHydrate, trackerLoad, tnPruneOldPicks and 6 more | 4, 10, 31, 33, 34, 35, 36, 48, 62, 97 | open |
| 33 | `parts/10-tracked-picks/04-one-pick.js` | 62 | trackPicks, tnOnePick, g_tnPushBusy | 7, 8, 18, 28, 31, 34, 36, 62, 97, 100 | open |
| 34 | `parts/10-tracked-picks/05-sync-picks-to-worker.js` | 58 | syncPicksToWorker, actualOf, tnScoreOf, gradeActual, tnApplyWorkerRow, settlePick, gamesLeft, tnScoreOk and 1 more | 4, 16, 20, 31, 33, 36, 39, 41, 62, 63 | open |
| 35 | `parts/10-tracked-picks/06-poll-live-game-clocks-impl.js` | 30 | _pollLiveGameClocksImpl | 6, 31, 32, 37, 39, 62, 63 | open |
| 36 | `parts/10-tracked-picks/07-pull-worker-picks.js` | 35 | pullWorkerPicks | 4, 14, 16, 31, 32, 33, 34, 37, 39, 62 | open |
| 37 | `parts/10-tracked-picks/08-render-tracker.js` | 88 | configPageHtml, tnFindPick, tnPickLive, tnListGroup, tnStartMs, tnSortTracked, tnPickVisible, tnRowHtml and 9 more | 4, 14, 31, 33, 39, 45, 62, 66, 67, 113 | open |
| 38 | `parts/10-tracked-picks/09-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 102, 103, 154 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 39 | `parts/11-settle-picks/01-auto-settle.js` | 101 | settleRetired, srFinal, applyFinal, tnFinalVoid, autoSettle, tnLiveClockText, _tickLiveClocks, startLiveClockTicker and 12 more | 4, 6, 7, 8, 34, 35, 37, 62, 63, 64 | open |
| 40 | `parts/11-settle-picks/02-manual-score-actual.js` | 39 | tnGamesCan, tnManualScoreActual | 41 | open |
| 41 | `parts/11-settle-picks/03-open-manual-settle.js` | 53 | tnValidateManualSettlement, openManualSettle | 4, 8, 31, 32, 34, 37, 40, 62, 100, 111 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 42 | `parts/12-learner/01-league-trust-html.js` | 61 | tnLoadLeagueTrust, tnTrustReady, tnHoldOver, tnTrustCame, tnLeaguePausedWhy, tnLeaguePauseRows, configLabHtml, tnLeagueTrustHtml and 1 more | 8, 18, 19, 22, 23, 31, 33, 45, 48, 62 | open |
| 43 | `parts/12-learner/02-learn-note.js` | 31 | tnLearnState, tnLearnLogLoad, tnMore, tnLearnNote, TN_LEARN_SNAP_KEY | 13, 21, 22, 28, 45, 62 | open |
| 44 | `parts/12-learner/03-past-rows.js` | 30 | tnV2ModelNames, tnV2LearnInfo, tnV2LearnInfoClose, tnPastRows, TN_V2_LEARN_INFO, g_tnInfoBack | 13, 16, 22, 45, 97, 100, 114 | open |
| 45 | `parts/12-learner/04-v2-learning-html.js` | 72 | tnV2LearningHtml | 13, 14, 16, 18, 19, 22, 43, 44, 46, 97 | open |
| 46 | `parts/12-learner/05-v2-upgrades-html.js` | 38 | tnV2UpgradesHtml, tnV2Names, tnV2LearningPageText, tnV2ExportLedger, tnV2LedgerHealth, tnV2SyncText | 4, 13, 14, 16, 21, 22, 45, 62, 65, 67 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 47 | `parts/14-auto-parlay/01-page-ap-modal.html` | 90 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more |  | open |
| 48 | `parts/14-auto-parlay/02-load.js` | 138 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 19 more | 32, 49, 50, 51, 52, 53, 54, 55, 56, 57 | open |
| 49 | `parts/14-auto-parlay/03-predict-one-now.js` 🔒 | 172 | bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, sameSelection, fmtPct and 12 more | 7, 10, 48, 50, 51, 52, 53, 56, 57, 60 | open |
| 50 | `parts/14-auto-parlay/04-tracked-picks-for.js` 🔒 | 137 | finishGame, savedResultFor, trackedPicksFor, savedAtOf, apMoved, fillReady, fillSoon, pendingFor and 6 more | 7, 18, 31, 33, 48, 49, 51, 52, 56, 57 | open |
| 51 | `parts/14-auto-parlay/05-render.js` | 134 | sigOfEvent, sigChanged, recheckSaved, runLoop, pauseRun, counts, render, markSeg and 1 more | 6, 7, 18, 48, 49, 50, 52, 57, 100, 102 | open |
| 52 | `parts/14-auto-parlay/06-render-all-games.js` | 165 | renderAllGames, _moved, candidates, addCandidate, apHasBook, liveStatusRows, isLocked, row and 4 more | 48, 49, 50, 51, 53, 54, 55, 57, 95, 113 | open |
| 53 | `parts/14-auto-parlay/07-validate-legs.js` | 120 | slipStats, parlayText, tnBookName, tnValidateLiveSelection, tnNameWarn, bookBaseUrl, legName, usedAlready and 14 more | 6, 8, 17, 48, 49, 54, 55, 56, 57, 111 | open |
| 54 | `parts/14-auto-parlay/08-book-slip-now.js` | 139 | postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkClean and 11 more | 48, 49, 50, 52, 53, 55, 56, 57, 100, 111 | open |
| 55 | `parts/14-auto-parlay/09-run-split.js` | 116 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 12 more | 48, 52, 53, 54, 56, 57, 100, 111, 113 | open |
| 56 | `parts/14-auto-parlay/10-run-random.js` | 159 | runRandom, bindMulti, copyText, fallback, availableMap, leagueGameCount, probeAvailableLeagues, setLeague and 5 more | 6, 7, 18, 48, 49, 50, 53, 54, 55, 57 | open |
| 57 | `parts/14-auto-parlay/11-bind.js` | 144 | clearAll, forgetAll, openPanel, closePanel, bind, setLegs, setDay, seg and 6 more | 33, 48, 49, 50, 51, 52, 53, 54, 55, 56 | open |
| 58 | `parts/14-auto-parlay/12-lock-rank.js` | 146 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 8 more | 16, 18, 28, 53, 67, 86, 97, 98, 102, 105 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 59 | `parts/15-results-and-reports/01-report-html.js` | 42 | reportHtml, _sevClass | 14, 22, 31, 37, 61, 62, 66, 67, 98, 113 | open |
| 60 | `parts/15-results-and-reports/02-results-by-match-1.js` | 160 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 11 more | 4, 48, 49, 50, 61, 102, 107, 113 | open |
| 61 | `parts/15-results-and-reports/03-results-by-match-2.js` | 43 | actualText, winPct, rows | 31, 33, 37, 39, 49, 59, 60, 66, 67, 113 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 62 | `parts/16-debug/01-tn-data.js` | 95 | isFiniteVal, tnUsageFmt, tnUsageBadgeHtml, tnUsageRefresh, trackerDebug, engineDebug, withErrorBoundary, reportSoftFailure and 31 more | 4, 6, 7, 8, 9, 10, 31, 32, 65, 67 | open |
| 63 | `parts/16-debug/02-count-now.js` | 47 | finalizeEarly, tnCountNow, tnSettleLiveDecided | 16, 34, 35, 36, 39, 62, 96, 100, 113 | open |
| 64 | `parts/16-debug/03-trigger-tracker-military-raid.js` | 43 | tnLiveBlockHtml, raidLog, tnReconcileBuckets, tnPurgeZombieKeys, triggerTrackerMilitaryRaid | 13, 14, 18, 19, 31, 32, 34, 37, 39, 62 | open |
| 65 | `parts/16-debug/04-debug-panel.js` | 150 | log, clear, toggleFilter, copy, _render, open, close, runTestFetch and 2 more | 1, 7, 8, 16, 31, 34, 39, 46, 62, 114 | open |
| 66 | `parts/16-debug/05-update-tracker-insights-button.js` | 31 | syncTrackerModalView, updateTrackerInsightsButton, setTrackerModalView, _rec, _groupRows, _table, _card, g_trackerView and 10 more | 4, 22, 37, 59, 61, 62, 65, 102, 113 | open |
| 67 | `parts/16-debug/06-health-html.js` | 28 | debugHtml, healthHtml | 8, 31, 32, 37, 46, 58, 59, 61, 62, 97 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 68 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 103, 106, 113 | open |
| 69 | `parts/17-phone-app/02-app-notify.js` | 131 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 14 more | 31, 48, 49, 65, 97, 100, 102, 109, 111, 113 | open |
| 70 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 103 | open |
| 71 | `parts/17-phone-app/04-refresh-on-open.js` | 115 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 48, 57, 100, 102, 106, 154 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 72 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 315 |  | 113 | open |
| 73 | `parts/18-look/02-engine-2-dark-mode-section-toggle.css` | 310 |  | 103, 113 | open |
| 74 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 315 |  | 103, 111, 113, 154 | open |
| 75 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card.css` | 310 |  | 103, 111, 113, 154 | open |
| 76 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 310 |  | 111, 113 | open |
| 77 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 295 |  | 111, 113 | open |
| 78 | `parts/18-look/07-theme.js` | 10 |  | 102, 113 | open |
| 79 | `parts/18-look/08-league-picker.css` | 18 |  | 111 | open |
| 80 | `parts/18-look/09-auto-parlay.css` | 258 |  | 111, 113 | open |
| 81 | `parts/18-look/10-copy-confirm.js` | 12 |  |  | open |
| 82 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 113 | open |
| 83 | `parts/18-look/12-touch-area.css` | 27 |  | 102 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 84 | `parts/ORDER-worker-backend.js` | 8 |  | 91, 103 | open |
| 85 | `parts/19-server/01-sporty-route.js` | 116 | writeAllowed, snapEvents, groupTournaments, rowToSporty, sportyRoute, gismoRoute, GISMO, DAY and 6 more | 34, 62, 86, 87, 88, 89, 90, 91, 93, 100 | open |
| 86 | `parts/19-server/02-picks-route.js` | 94 | stripLedgerRow, purgeRemovedMarkets, migrateStores, dedupeSameBet, picksRoute, sameBet, PK, LG and 11 more | 58, 85, 87, 88, 90, 91, 97, 100, 106, 107 | open |
| 87 | `parts/19-server/03-store-rows.js` | 115 | fastValid, fastPrune, fastRoute, ledgerRoute, predictionsRoute, storeRows, loadDays, FAST_MAX_AGE and 6 more | 62, 85, 86, 88, 89, 91, 92, 100, 106, 111 | open |
| 88 | `parts/19-server/04-settle-stored.js` | 90 | settleTurn, settleStored, prunePlayers, oldFinalsKeys, finalFromResult, playedLine, trustRowsOfLedger, labRows and 10 more | 34, 85, 86, 87, 89, 90, 91, 102, 103, 106 | open |
| 89 | `parts/19-server/05-rebuild-derived.js` | 102 | sameFormula, edgeRowsOfLedger, edgeLearnPass, edgeLearnGet, leagueTrustGet, rebuildDerived, snapshotDue, slotOf and 9 more | 34, 62, 85, 87, 88, 90, 91, 93, 102, 106 | open |
| 90 | `parts/19-server/06-pool-route.js` | 83 | serveStep, cronPass, onePass, poolRoute, POOL_MAX_BYTES | 85, 86, 88, 89, 91, 92, 103, 113 | open |
| 91 | `parts/19-server/07-backend-route.js` | 93 | cleanFatigue, derived, cappedBody, backendRoute, BODY_MAX_BYTES | 84, 85, 86, 87, 88, 89, 90, 92, 100, 111 | open |
| 92 | `parts/19-server/08-evidence-pass.js` | 107 | recordPredictionEvidence, registryStep, closingStep, evidencePass, evidenceReportRoute, EVIDENCE_DAY | 87, 90, 91, 100, 111 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 93 | `engine/tn-engine.js` | 363 | wide, bisect, getFormat, holdProb, holdFrom, pointFromHold, tbServerIsFirst, tiebreakProb and 29 more | 13, 17, 23, 28, 114, 123, 135, 145, 168, 188 | open |
| 94 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 45, 99, 100 | open |
| 95 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 18, 37, 48, 52, 97, 98 | open |
| 96 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 39, 63, 111 | open |
| 97 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 1, 6, 22, 31, 32, 33, 44, 45, 100, 102 | open |
| 98 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 8, 9, 16, 27, 49, 58, 59, 65, 95, 114 | open |
| 99 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 45, 94, 113, 114 | open |
| 100 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 2, 16, 17, 28, 33, 37, 50, 97, 106, 111 | open |
| 101 | `shared/look.css` | 87 |  | 111, 113 | open |
| 102 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 4, 9, 10, 28, 49, 58, 60, 71, 97 | open |
| 103 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 3, 4, 5, 8, 9, 10, 13, 102, 113 | open |
| 104 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 37, 52, 57, 100, 102 | open |
| 105 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 16, 18, 33, 45, 48, 49, 50, 56, 58, 175 | open |
| 106 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 13, 16, 18, 19, 25, 33, 37, 45, 52, 100 | open |
| 107 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 8, 17, 33, 37, 60, 64, 86, 91, 100 | open |
| 108 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 7, 17, 18, 48, 53, 58, 91 | open |
| 109 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 69, 100, 102 | open |
| 110 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 39, 64, 113 | open |
| 111 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 5, 17, 22, 34, 41, 53, 54, 91, 100, 113 | open |
| 112 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 48, 51, 52, 57, 97, 100, 102 | open |
| 113 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 1, 4, 14, 22, 26, 28, 37, 52, 60, 66 | open |
| 114 | `shared/tn-formula.js` | 225 | surfaceKey, category, calibrate, format, par, share, strength, serveSide and 32 more | 16, 93, 145, 146, 167, 170, 173, 174, 175, 176 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 115 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 133, 137, 162 | open |
| 116 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 117, 118, 129 | open |
| 117 | `worker/books-sport.js` | 16 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 116, 118, 159 | open |
| 118 | `worker/books.js` | 221 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, round and 29 more | 116, 117, 129, 140, 160, 161, 167 | open |
| 119 | `worker/closing.js` | 79 | slotFor, closingRowsFor, closeOf, closingCounts, CLOSING_SLOTS, KEYS, price, missedRow | 131, 133, 135 | open |
| 120 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName |  | open |
| 121 | `worker/edge-learn.js` | 106 | edgeRowsOfRecord, scoreAt, erfc, pairedGain, edgeGrid, tuneEdge, tuneAll, edgePublic and 7 more | 132 | open |
| 122 | `worker/engine-lock.js` | 119 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, createEngineLock, key and 7 more | 128 | open |
| 123 | `worker/evidence.js` | 205 | fieldInventory, serveValueIds, coverageCounters, mergeCounters, validateReceipt, predictionEvidenceRow, writeEvidenceRows, replayEvidence and 7 more | 93, 129, 131, 136 | open |
| 124 | `worker/gate.js` 🔒 | 168 | limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate, sbJson, GAP_MS and 14 more | 137, 140 | open |
| 125 | `worker/league-trust.js` | 72 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 |  | open |
| 126 | `worker/lines-sport.js` | 16 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 127, 158, 160, 161, 167, 176, 182 | open |
| 127 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 126, 140 | open |
| 128 | `worker/lock-instance.js` | 3 | lockDO, TN_LOCK | 122, 140 | open |
| 129 | `worker/match-list.js` | 80 | snapshotAgeMs, rowOf, matchOf, servedList, matchNow, SERVED_KEY, KEYS, num and 6 more | 116, 118, 123, 133 | open |
| 130 | `worker/push.js` | 194 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 22 more | 140 | open |
| 131 | `worker/registry.js` | 118 | hashOf, buildIdentityRegistry, identityCounts, edition, buildTournamentRegistry, tournamentCounts, EVIDENCE_FLAGS, EVIDENCE_RETENTION_DAYS and 5 more | 119, 123, 132 | open |
| 132 | `worker/results.js` | 214 | normName, nameKey, genderOf, compactEvent, finalOf, actualOf, scoreOf, gradeOf and 23 more | 121, 131, 138, 145, 166, 168, 182 | open |
| 133 | `worker/sb-lines.js` 🔒 | 189 | lineSane, leagueBlockReason, parseSpec, outcomeOf, sideOf, mapMarket, pickMain, compactSbEvent and 29 more | 115, 119, 129, 137, 168, 182 | open |
| 134 | `worker/serve.js` 🔒 | 84 | wonOf, parseDetails, fetchDetails, groundOfInfo, fetchGround, serveStats, GISMO, SERVE_FIELDS and 3 more | 139 | open |
| 135 | `worker/shadow-core.js` | 276 | leagueGroup, serveSideCore, serveCore, bridgePrior, asPlayer, repairedRating, priorsLoader, calibrationFit and 12 more | 93, 119 | open |
| 136 | `worker/shards.js` | 69 | dayKeys, readRange, writeRows, migrateLegacy, pruneShards, purgeRows, DAY, dayOf and 3 more | 123, 139 | open |
| 137 | `worker/sporty.js` 🔒 | 117 | refreshSnapshot, loadSnapshotText, loadSnapshot, cleanSelections, bookReason, bookSelections, edgeGetText, edgePutText and 6 more | 115, 124, 133, 139 | open |
| 138 | `worker/sr.js` 🔒 | 60 | srMatch, srSets, srRowOf, srLiveEvent, GISMO, CACHE, told, ENDED and 3 more | 132 | open |
| 139 | `worker/store.js` | 48 | hasStore, getJson, putJson, update, list, remove, PREFIX | 134, 136, 137, 162 | open |
| 140 | `worker/tennis-worker.js` | 84 | json, ownPagesOnly, appMirrorRoute, BUILD, CORS, OWN_PAGE, engine, APP_MIRROR_ORIGIN and 1 more | 118, 124, 127, 128, 130, 141 | open |
| 141 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 140 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 142 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |
| 143 | `sw.js` | 4 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 144 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 150 | open |
| 145 | `tools/backtest-core.mjs` | 78 | plain, start, walk, replay, lines, MARKETS, surf, knownAt and 7 more | 93, 114, 132, 146, 147, 170, 171, 172, 173, 174 | open |
| 146 | `tools/backtest-job.mjs` | 35 | shuffled, work, beats, run, r4, ALL | 114, 145, 169, 170, 179, 182, 189 | open |
| 147 | `tools/body-core.mjs` | 27 | bodies, fit, judge, through, FACTS, dot, stepOf | 145, 148 | open |
| 148 | `tools/body-job.mjs` | 11 | run, KEY, numbers | 147, 169, 170, 182, 189 | open |
| 149 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 169, 190, 192 | open |
| 150 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 144, 189, 190, 192, 193, 194, 195, 196 | open |
| 151 | `tools/cf-usage.py` | 99 |  | 191, 195 | open |
| 152 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 153 | open |
| 153 | `tools/clock.mjs` | 23 | late, main | 152, 192, 195 | open |
| 154 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 22, 30, 38, 45, 71, 100, 102, 113 | open |
| 155 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 167 | open |
| 156 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 195 | open |
| 157 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 167 | open |
| 158 | `tools/kinds-job.mjs` | 16 | tally, kindOf | 126, 160, 169, 189 | open |
| 159 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 117, 189 | open |
| 160 | `tools/lines-core.mjs` | 158 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 20 more | 118, 126, 158, 161, 175 | open |
| 161 | `tools/lines-job.mjs` | 52 | trouble, readScores, main, HOUR, scoreDays | 118, 126, 160, 162, 169, 189, 192 | open |
| 162 | `tools/lines-names.mjs` | 8 | sportyHealth | 115, 139, 161 | open |
| 163 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 164 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 165 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 167 | open |
| 166 | `tools/own-core.mjs` | 26 | finalFor, firstWon, betsOf, tally, AB, numberOf, onLine, free and 1 more | 132, 167, 175, 176, 182, 188 | open |
| 167 | `tools/own-job.mjs` | 32 | honestBets, runOwn, F, MARKET, group | 114, 118, 126, 155, 157, 165, 166, 169, 170, 182 | open |
| 168 | `tools/pool-fit.mjs` | 79 | poolRowOf, mergePool, fitPool, surfaceOf, gamesOf, loadOf, fitFatigue, POOL_KEEP_DAYS and 4 more | 93, 132, 133 | open |
| 169 | `tools/r2-store.mjs` | 26 | openStore | 146, 148, 149, 158, 161, 167, 171, 172, 173, 174 | open |
| 170 | `tools/ratings-core.mjs` | 44 | expected, follow, handOut, through, RATING, kind, prepare | 114, 145, 146, 148, 167, 171, 172, 173, 174, 175 | open |
| 171 | `tools/ratings-duel.mjs` | 31 | losses, duel, FROM, GROUPS | 145, 169, 170, 182, 188, 189 | open |
| 172 | `tools/ratings-fit.mjs` | 29 | score, FROM | 145, 169, 170, 182, 188, 189 | open |
| 173 | `tools/ratings-job.mjs` | 24 | runRate, FORM, pastOf, realOf, beside | 114, 145, 169, 170, 179, 182, 189 | open |
| 174 | `tools/ratings-look.mjs` | 34 | wide, solve, look, FROM, low, WAYS, keep | 114, 145, 169, 170, 182, 188, 189 | open |
| 175 | `tools/real-core.mjs` | 54 | linesOf, meetings, formOf, replayLines, verdict, follows, winners, money and 9 more | 105, 114, 145, 160, 166, 170, 176, 188 | open |
| 176 | `tools/real-job.mjs` | 27 | shuffled, newerOf, runReal, F, stepOf, seenOf | 114, 126, 145, 166, 169, 170, 175, 182, 189 | open |
| 177 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 169, 189 | open |
| 178 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 186 | open |
| 179 | `tools/scoreboard.mjs` | 48 | addCells, scoreboard, readCells, call, bendOf, z, newCells, STEPS and 4 more | 145, 146, 173 | open |
| 180 | `tools/season-check.mjs` | 38 | samePerson, firstFits, espnMatches, hold, run, plainName, initialsOf, fits and 3 more | 169, 182, 189 | open |
| 181 | `tools/season-fill.mjs` | 43 | daysToAsk, playersToRead, runFill, maxOf, minutesOf, arg, FIRST_DAYS | 169, 182, 189 | open |
| 182 | `tools/season-store.mjs` | 86 | source, surfaceOf, packTour, packMatch, readPlayer, readDay, openSeasons, TS_PREFIX and 5 more | 126, 132, 133, 145, 146, 148, 166, 167, 171, 172 | open |
| 183 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 185 | open |
| 184 | `tools/settings-job.mjs` | 16 | bring, PARTS, three, had, plan | 145, 170, 182, 185, 188, 189 | open |
| 185 | `tools/settings-run.mjs` | 24 | thread, main | 169, 183, 184 | open |
| 186 | `tools/shadow-run.js` | 138 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 6 more | 178, 195 | open |
| 187 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 195 | open |
| 188 | `tools/tn-fast.mjs` | 50 | cell, put, table, mean, over, curve, setAt, setGames and 14 more | 93, 145, 166, 167, 170, 171, 172, 174, 175, 184 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 189 | `.github/workflows/backtest.yml` | 117 |  | 146, 148, 150, 158, 159, 161, 167, 171, 172, 173 | open |
| 190 | `.github/workflows/brain.yml` | 38 |  | 149, 150 | open |
| 191 | `.github/workflows/cf-usage.yml` | 24 |  | 151 | open |
| 192 | `.github/workflows/clock.yml` | 77 |  | 149, 150, 153, 161 | open |
| 193 | `.github/workflows/deploy-tennis-worker.yml` | 159 |  | 150 | open |
| 194 | `.github/workflows/locked-inputs.yml` | 19 |  | 150 | open |
| 195 | `.github/workflows/shadow-run.yml` | 95 |  | 150, 151, 153, 156, 186, 187 | open |
| 196 | `.github/workflows/tests.yml` | 150 |  | 150 | open |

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
