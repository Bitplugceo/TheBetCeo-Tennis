# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

194 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `worker/backend.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 276 | #time-limit-v1, #engine-one-rule-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #look-css, #look-js, #tn-critical-lock and 22 more | 61, 64, 93, 96, 101, 102, 106, 112, 113, 152 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 99, 152 | open |
| 3 | `parts/01-start/02-boot-errors.js` | 117 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 30, 61, 102, 112 | open |
| 4 | `parts/01-start/03-boot.js` | 84 | reportText, trackerText, copyText, copySaid, boot, __tnMatchGen, __tnRenderLimit, __tnOpenTracker and 4 more | 8, 10, 25, 30, 31, 36, 38, 61, 65, 112 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 5 | `parts/03-leagues-and-teams/01-league-picker.js` | 67 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 6, 10, 99, 101, 102, 110 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 6 | `parts/04-data-sources/01-fetch-json.js` 🔒 | 71 | renderLeagueOptions, refreshLeagues, fetchJson, tnSbSnapshot, g_leagueDay, _cache, gismo, sportyTN and 7 more | 4, 5, 7, 8, 9, 10, 11, 12, 26, 61 | open |
| 7 | `parts/04-data-sources/02-gismo-competition-meta.js` 🔒 | 143 | tnLinesRenewed, tnSbUnpackLine, tnSbEvent, tnSbLines, tnSbLeagueName, tnBookOf, tnSbPlayable, tnSbDay and 14 more | 6, 8, 10, 11, 18, 32, 48, 55, 61, 64 | open |
| 8 | `parts/04-data-sources/03-load-player-history.js` 🔒 | 111 | tnGismoEnrich, fromGismo, tnSameMatch, fromSporty, tnCountSets, partialScore, normName, tnNameKey and 16 more | 4, 7, 9, 10, 11, 18, 25, 26, 38, 61 | open |
| 9 | `parts/04-data-sources/04-fetch-stats.js` 🔒 | 84 | tnRenderFetchNotes, fetchStats, tnServeFetch, tnNextOf, tnPlayedSince, TN_FAST_MAX_AGE | 4, 6, 8, 10, 18, 26, 61, 97, 101, 113 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 10 | `parts/05-games-and-lines/01-load-fixtures.js` 🔒 | 127 | onLeagueChange, tnOnLeagueChangeBody, watDayBounds, loadFixtures, tnStartedNow, tnConfirmStart, onFixtureSelect, tnTrackLoad and 13 more | 4, 6, 7, 8, 9, 25, 26, 27, 48, 61 | open |
| 11 | `parts/05-games-and-lines/02-v2-fetch-lines.js` 🔒 | 54 | tnV2FetchLines, tnShowLines, __bbSportyRaw | 6, 7, 8, 12, 16, 17, 20, 26, 61, 101 | open |
| 12 | `parts/05-games-and-lines/03-lines-now.js` 🔒 | 25 | tnWithLive, tnLinesNow, TN_LINES_OLD_MS, g_tnLive, __tnSbSnap | 6, 7, 10, 11, 61, 99 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 13 | `parts/06-form-and-meetings/01-v2-ledger-record.js` | 92 | tnV2LedgerLoad, tnV2LedgerKeep, tnV2Round, tnV2LedgerSave, tnV2LedgerRecord, tnV2LedgerSettle, tnV2SettleRound, tnV2LedgerReport and 8 more | 14, 16, 21, 22, 27, 42, 44, 45, 61, 92 | open |
| 14 | `parts/06-form-and-meetings/02-v2-ledger-sync.js` | 69 | tnResultText, tnV2SrcFilterHtml, tnSyncState, tnV2LedgerSync, g_tnV2LedgerSyncBusy, __tnTrkSrc, __tnV2LedgerSync | 13, 18, 35, 36, 44, 45, 58, 61, 63, 112 | open |
| 15 | `parts/06-form-and-meetings/03-last5-ui.js` | 27 | parseCount, badCount, updateLabels, updateAll, tnUpdateSampleCountLabels | 102 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 16 | `parts/08-engine/01-form.js` | 117 | tnV2Num, tnV2CatGender, tnV2Pool, tnV2Category, take, pull, of, tnV2ReadInputs and 13 more | 11, 13, 17, 18, 20, 21, 27, 44, 61, 113 | open |
| 17 | `parts/08-engine/02-v2-evaluate.js` | 202 | tnV2Evaluate, tnV2LineText, tnHalfLine, tnMainLadder, tnHonestRows, tnReceipt, tnLineVerified, tnPriceRows and 11 more | 11, 16, 18, 19, 27, 61, 92, 99, 110, 113 | open |
| 18 | `parts/08-engine/03-saved-rows.js` | 98 | tnPullSaved, tnSavedOf, tnDqOf, tnSavedRows, tnH2HRequired, tnH2HFinal, tnH2HQualify, tnFormCheck and 7 more | 7, 8, 9, 16, 17, 19, 32, 41, 49, 61 | open |
| 19 | `parts/08-engine/04-min-edge-html.js` | 46 | tnTakeMinEdge, tnLoadMinEdge, tnLiveEdges, tnMinEdgeFor, tnEdgePts, tnEdgeBelow, tnMinEdgeHtml, tnV2ApplyRules and 5 more | 17, 18, 22, 27, 32, 41, 44, 61, 63, 105 | open |
| 20 | `parts/08-engine/05-v2-bind-inputs.js` | 42 | tnTypedLine, tnV2SetSrc, tnV2BindInputs, tnV2Actual, tnV2Grade | 4, 7, 8, 10, 11, 13, 16, 18, 25, 33 | open |
| 21 | `parts/08-engine/06-v2-calibration.js` | 79 | tnV2BlendWeights, tnV2FitPlatt, tnV2Calibration, tnV2UnderdogLean, tnV2Paired, TN_COIN_LL | 13, 16, 22, 27, 42, 44, 45, 92, 113 | open |
| 22 | `parts/08-engine/07-tn-v2-learn-css.js` | 51 | tnV2PickWindow, tnV2WinRow, tnV2WinTable, tnV2Group, tnV2Calib, tnV2ReportCards, TN_V2_LABEL, tnV2Esc and 5 more | 13, 16, 19, 21, 27, 43, 44, 45, 58, 112 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 23 | `parts/09-predict/01-page-league-section.html` | 131 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 58 more | 112 | open |
| 24 | `parts/09-predict/02-page-b-xt-section.html` | 143 | #bGWon, #bGLost, #bSWonAway, #bSLostAway, #bXtSection, #bXtTbLabel, #bXtTb, #bXtTot and 28 more | 101, 105 | open |
| 25 | `parts/09-predict/03-clear-inputs.js` | 62 | makeSectionsCollapsible, openSection, closeSection, accordionOpen, tnFreshCapture, tnFreshRestore, clearInputs, g_tnFresh and 2 more | 4, 8, 9, 10, 16, 20, 26, 61, 101, 112 | open |
| 26 | `parts/09-predict/04-fast-apply.js` 🔒 | 51 | tnGamesUsed, tnShowGames, tnFastIds, tnFastCapture, tnFastRows, tnFastUsable, tnFastApply, fetchLines and 2 more | 4, 6, 7, 8, 9, 10, 11, 25, 49, 61 | open |
| 27 | `parts/09-predict/05-v2-run-engine.js` | 147 | tnV2RunEngine, tnLockHistory, tnLockOldChoose, tnLockRankChoose, tnV2RenderRows, tnV2Explain, TN_V2_SHORT, __tnLastModel and 1 more | 8, 10, 13, 16, 17, 30, 61, 92, 112, 113 | open |
| 28 | `parts/09-predict/06-boxes-are-read-only.js` | 5 | go | 102 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 29 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 87 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText and 16 more | 102, 152 | open |
| 30 | `parts/10-tracked-picks/02-restore-picks.js` | 122 | runEngine, tnBookSel, tnFinalPicks, tnPublishPicks, leanFix, tnTombSave, tnTombOut, tnSendDeleted and 31 more | 4, 27, 31, 32, 33, 35, 36, 61, 63, 64 | open |
| 31 | `parts/10-tracked-picks/03-tracker-save.js` | 67 | tnScheduleRetry, tnOpenIdb, tnIdbWriteNow, tnIdbSave, tnIdbFlush, tnIdbHydrate, trackerLoad, tnPruneOldPicks and 6 more | 4, 10, 30, 32, 33, 34, 35, 47, 61, 96 | open |
| 32 | `parts/10-tracked-picks/04-one-pick.js` | 62 | trackPicks, tnOnePick, g_tnPushBusy | 7, 8, 18, 27, 30, 33, 35, 61, 96, 99 | open |
| 33 | `parts/10-tracked-picks/05-sync-picks-to-worker.js` | 58 | syncPicksToWorker, actualOf, tnScoreOf, gradeActual, tnApplyWorkerRow, settlePick, gamesLeft, tnScoreOk and 1 more | 4, 16, 20, 30, 32, 35, 38, 40, 61, 62 | open |
| 34 | `parts/10-tracked-picks/06-poll-live-game-clocks-impl.js` | 30 | _pollLiveGameClocksImpl | 6, 30, 31, 36, 38, 61, 62 | open |
| 35 | `parts/10-tracked-picks/07-pull-worker-picks.js` | 35 | pullWorkerPicks | 4, 14, 16, 30, 31, 32, 33, 36, 38, 61 | open |
| 36 | `parts/10-tracked-picks/08-render-tracker.js` | 88 | configPageHtml, tnFindPick, tnPickLive, tnListGroup, tnStartMs, tnSortTracked, tnPickVisible, tnRowHtml and 9 more | 4, 14, 30, 32, 38, 44, 61, 65, 66, 112 | open |
| 37 | `parts/10-tracked-picks/09-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 101, 102, 152 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 38 | `parts/11-settle-picks/01-auto-settle.js` | 101 | settleRetired, srFinal, applyFinal, tnFinalVoid, autoSettle, tnLiveClockText, _tickLiveClocks, startLiveClockTicker and 12 more | 4, 6, 7, 8, 33, 34, 36, 61, 62, 63 | open |
| 39 | `parts/11-settle-picks/02-manual-score-actual.js` | 39 | tnGamesCan, tnManualScoreActual | 40 | open |
| 40 | `parts/11-settle-picks/03-open-manual-settle.js` | 53 | tnValidateManualSettlement, openManualSettle | 4, 8, 30, 31, 33, 36, 39, 61, 99, 110 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 41 | `parts/12-learner/01-league-trust-html.js` | 61 | tnLoadLeagueTrust, tnTrustReady, tnHoldOver, tnTrustCame, tnLeaguePausedWhy, tnLeaguePauseRows, configLabHtml, tnLeagueTrustHtml and 1 more | 8, 18, 19, 22, 30, 32, 44, 47, 48, 61 | open |
| 42 | `parts/12-learner/02-learn-note.js` | 31 | tnLearnState, tnLearnLogLoad, tnMore, tnLearnNote, TN_LEARN_SNAP_KEY | 13, 21, 22, 27, 44, 61 | open |
| 43 | `parts/12-learner/03-past-rows.js` | 30 | tnV2ModelNames, tnV2LearnInfo, tnV2LearnInfoClose, tnPastRows, TN_V2_LEARN_INFO, g_tnInfoBack | 13, 16, 22, 44, 96, 99, 113 | open |
| 44 | `parts/12-learner/04-v2-learning-html.js` | 72 | tnV2LearningHtml | 13, 14, 16, 18, 19, 22, 42, 43, 45, 96 | open |
| 45 | `parts/12-learner/05-v2-upgrades-html.js` | 38 | tnV2UpgradesHtml, tnV2Names, tnV2LearningPageText, tnV2ExportLedger, tnV2LedgerHealth, tnV2SyncText | 4, 13, 14, 16, 21, 22, 44, 61, 64, 66 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 46 | `parts/14-auto-parlay/01-page-ap-modal.html` | 90 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more |  | open |
| 47 | `parts/14-auto-parlay/02-load.js` | 138 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 19 more | 31, 48, 49, 50, 51, 52, 53, 54, 55, 56 | open |
| 48 | `parts/14-auto-parlay/03-predict-one-now.js` 🔒 | 172 | bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, sameSelection, fmtPct and 12 more | 7, 10, 47, 49, 50, 51, 52, 55, 56, 59 | open |
| 49 | `parts/14-auto-parlay/04-tracked-picks-for.js` 🔒 | 137 | finishGame, savedResultFor, trackedPicksFor, savedAtOf, apMoved, fillReady, fillSoon, pendingFor and 6 more | 7, 18, 30, 32, 47, 48, 50, 51, 55, 56 | open |
| 50 | `parts/14-auto-parlay/05-render.js` | 134 | sigOfEvent, sigChanged, recheckSaved, runLoop, pauseRun, counts, render, markSeg and 1 more | 6, 7, 18, 47, 48, 49, 51, 56, 99, 101 | open |
| 51 | `parts/14-auto-parlay/06-render-all-games.js` | 165 | renderAllGames, _moved, candidates, addCandidate, apHasBook, liveStatusRows, isLocked, row and 4 more | 47, 48, 49, 50, 52, 53, 54, 56, 94, 112 | open |
| 52 | `parts/14-auto-parlay/07-validate-legs.js` | 120 | slipStats, parlayText, tnBookName, tnValidateLiveSelection, tnNameWarn, bookBaseUrl, legName, usedAlready and 14 more | 6, 8, 17, 47, 48, 53, 54, 55, 56, 110 | open |
| 53 | `parts/14-auto-parlay/08-book-slip-now.js` | 139 | postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkClean and 11 more | 47, 48, 49, 51, 52, 54, 55, 56, 99, 110 | open |
| 54 | `parts/14-auto-parlay/09-run-split.js` | 116 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 12 more | 47, 51, 52, 53, 55, 56, 99, 110, 112 | open |
| 55 | `parts/14-auto-parlay/10-run-random.js` | 159 | runRandom, bindMulti, copyText, fallback, availableMap, leagueGameCount, probeAvailableLeagues, setLeague and 5 more | 6, 7, 18, 47, 48, 49, 52, 53, 54, 56 | open |
| 56 | `parts/14-auto-parlay/11-bind.js` | 144 | clearAll, forgetAll, openPanel, closePanel, bind, setLegs, setDay, seg and 6 more | 32, 47, 48, 49, 50, 51, 52, 53, 54, 55 | open |
| 57 | `parts/14-auto-parlay/12-lock-rank.js` | 146 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 8 more | 16, 18, 27, 52, 66, 85, 96, 97, 101, 104 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 58 | `parts/15-results-and-reports/01-report-html.js` | 42 | reportHtml, _sevClass | 14, 22, 30, 36, 60, 61, 65, 66, 97, 112 | open |
| 59 | `parts/15-results-and-reports/02-results-by-match-1.js` | 160 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 11 more | 4, 47, 48, 49, 60, 101, 106, 112 | open |
| 60 | `parts/15-results-and-reports/03-results-by-match-2.js` | 43 | actualText, winPct, rows | 30, 32, 36, 38, 48, 58, 59, 65, 66, 112 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 61 | `parts/16-debug/01-tn-data.js` | 95 | isFiniteVal, tnUsageFmt, tnUsageBadgeHtml, tnUsageRefresh, trackerDebug, engineDebug, withErrorBoundary, reportSoftFailure and 31 more | 4, 6, 7, 8, 9, 10, 30, 31, 64, 66 | open |
| 62 | `parts/16-debug/02-count-now.js` | 47 | finalizeEarly, tnCountNow, tnSettleLiveDecided | 16, 33, 34, 35, 38, 61, 95, 99, 112 | open |
| 63 | `parts/16-debug/03-trigger-tracker-military-raid.js` | 43 | tnLiveBlockHtml, raidLog, tnReconcileBuckets, tnPurgeZombieKeys, triggerTrackerMilitaryRaid | 13, 14, 18, 19, 30, 31, 33, 36, 38, 61 | open |
| 64 | `parts/16-debug/04-debug-panel.js` | 150 | log, clear, toggleFilter, copy, _render, open, close, runTestFetch and 2 more | 1, 7, 8, 16, 30, 33, 38, 45, 61, 113 | open |
| 65 | `parts/16-debug/05-update-tracker-insights-button.js` | 31 | syncTrackerModalView, updateTrackerInsightsButton, setTrackerModalView, _rec, _groupRows, _table, _card, g_trackerView and 10 more | 4, 22, 36, 58, 60, 61, 64, 101, 112 | open |
| 66 | `parts/16-debug/06-health-html.js` | 28 | debugHtml, healthHtml | 8, 30, 31, 36, 45, 57, 58, 60, 61, 96 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 67 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 102, 105, 112 | open |
| 68 | `parts/17-phone-app/02-app-notify.js` | 131 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 14 more | 30, 47, 48, 64, 96, 99, 101, 108, 110, 112 | open |
| 69 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 102 | open |
| 70 | `parts/17-phone-app/04-refresh-on-open.js` | 115 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 47, 56, 99, 101, 105, 152 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 71 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 315 |  | 112 | open |
| 72 | `parts/18-look/02-engine-2-dark-mode-section-toggle.css` | 310 |  | 102, 112 | open |
| 73 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 315 |  | 102, 110, 112, 152 | open |
| 74 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card.css` | 310 |  | 102, 110, 112, 152 | open |
| 75 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 310 |  | 110, 112 | open |
| 76 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 295 |  | 110, 112 | open |
| 77 | `parts/18-look/07-theme.js` | 10 |  | 101, 112 | open |
| 78 | `parts/18-look/08-league-picker.css` | 18 |  | 110 | open |
| 79 | `parts/18-look/09-auto-parlay.css` | 258 |  | 110, 112 | open |
| 80 | `parts/18-look/10-copy-confirm.js` | 12 |  |  | open |
| 81 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 112 | open |
| 82 | `parts/18-look/12-touch-area.css` | 27 |  | 101 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 83 | `parts/ORDER-worker-backend.js` | 8 |  | 90, 102 | open |
| 84 | `parts/19-server/01-sporty-route.js` | 116 | writeAllowed, snapEvents, groupTournaments, rowToSporty, sportyRoute, gismoRoute, GISMO, DAY and 6 more | 33, 61, 85, 86, 87, 88, 89, 90, 92, 99 | open |
| 85 | `parts/19-server/02-picks-route.js` | 94 | stripLedgerRow, purgeRemovedMarkets, migrateStores, dedupeSameBet, picksRoute, sameBet, PK, LG and 11 more | 57, 84, 86, 87, 89, 90, 96, 99, 105, 106 | open |
| 86 | `parts/19-server/03-store-rows.js` | 115 | fastValid, fastPrune, fastRoute, ledgerRoute, predictionsRoute, storeRows, loadDays, FAST_MAX_AGE and 6 more | 61, 84, 85, 87, 88, 90, 91, 99, 105, 110 | open |
| 87 | `parts/19-server/04-settle-stored.js` | 90 | settleTurn, settleStored, prunePlayers, oldFinalsKeys, finalFromResult, playedLine, trustRowsOfLedger, labRows and 10 more | 33, 84, 85, 86, 88, 89, 90, 101, 102, 105 | open |
| 88 | `parts/19-server/05-rebuild-derived.js` | 102 | sameFormula, edgeRowsOfLedger, edgeLearnPass, edgeLearnGet, leagueTrustGet, rebuildDerived, snapshotDue, slotOf and 9 more | 33, 61, 84, 86, 87, 89, 90, 92, 101, 105 | open |
| 89 | `parts/19-server/06-pool-route.js` | 83 | serveStep, cronPass, onePass, poolRoute, POOL_MAX_BYTES | 84, 85, 87, 88, 90, 91, 102, 112 | open |
| 90 | `parts/19-server/07-backend-route.js` | 93 | cleanFatigue, derived, cappedBody, backendRoute, BODY_MAX_BYTES | 83, 84, 85, 86, 87, 88, 89, 91, 99, 110 | open |
| 91 | `parts/19-server/08-evidence-pass.js` | 97 | recordPredictionEvidence, registryStep, closingStep, evidencePass, evidenceReportRoute, EVIDENCE_DAY | 86, 89, 90, 99, 110 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 92 | `engine/tn-engine.js` | 363 | wide, bisect, getFormat, holdProb, holdFrom, pointFromHold, tbServerIsFirst, tiebreakProb and 29 more | 13, 17, 21, 27, 44, 113, 122, 143, 166, 186 | open |
| 93 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 44, 98, 99 | open |
| 94 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 18, 36, 47, 51, 96, 97 | open |
| 95 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 38, 62, 110 | open |
| 96 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 1, 6, 22, 30, 31, 32, 43, 44, 99, 101 | open |
| 97 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 8, 9, 16, 26, 48, 57, 58, 64, 94, 113 | open |
| 98 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 44, 93, 112, 113 | open |
| 99 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 2, 16, 17, 27, 32, 36, 49, 96, 105, 110 | open |
| 100 | `shared/look.css` | 87 |  | 110, 112 | open |
| 101 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 4, 9, 10, 27, 48, 57, 59, 70, 96 | open |
| 102 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 3, 4, 5, 8, 9, 10, 13, 101, 112 | open |
| 103 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 36, 51, 56, 99, 101 | open |
| 104 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 16, 18, 32, 44, 47, 48, 49, 55, 57, 173 | open |
| 105 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 13, 16, 18, 19, 24, 32, 36, 44, 51, 99 | open |
| 106 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 8, 17, 32, 36, 59, 63, 85, 90, 99 | open |
| 107 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 7, 17, 18, 47, 52, 57, 90 | open |
| 108 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 68, 99, 101 | open |
| 109 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 38, 63, 112 | open |
| 110 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 5, 17, 22, 33, 40, 52, 53, 90, 99, 112 | open |
| 111 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 47, 50, 51, 56, 96, 99, 101 | open |
| 112 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 1, 4, 14, 22, 25, 27, 36, 51, 59, 65 | open |
| 113 | `shared/tn-formula.js` | 225 | surfaceKey, category, calibrate, format, par, share, strength, serveSide and 32 more | 16, 92, 143, 144, 165, 168, 171, 172, 173, 174 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 114 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 132, 135, 160 | open |
| 115 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 116, 117, 128 | open |
| 116 | `worker/books-sport.js` | 16 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 115, 117, 157 | open |
| 117 | `worker/books.js` | 221 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, round and 29 more | 115, 116, 128, 138, 158, 159, 165 | open |
| 118 | `worker/closing.js` | 79 | slotFor, closingRowsFor, closeOf, closingCounts, CLOSING_SLOTS, KEYS, price, missedRow | 130, 132 | open |
| 119 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName |  | open |
| 120 | `worker/edge-learn.js` | 106 | edgeRowsOfRecord, scoreAt, erfc, pairedGain, edgeGrid, tuneEdge, tuneAll, edgePublic and 7 more | 131 | open |
| 121 | `worker/engine-lock.js` | 119 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, createEngineLock, key and 7 more | 127 | open |
| 122 | `worker/evidence.js` | 200 | fieldInventory, serveValueIds, coverageCounters, mergeCounters, validateReceipt, predictionEvidenceRow, writeEvidenceRows, replayEvidence and 7 more | 92, 128, 130, 134 | open |
| 123 | `worker/gate.js` 🔒 | 168 | limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate, sbJson, GAP_MS and 14 more | 135, 138 | open |
| 124 | `worker/league-trust.js` | 72 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 |  | open |
| 125 | `worker/lines-sport.js` | 16 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 126, 156, 158, 159, 165, 174, 180 | open |
| 126 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 125, 138 | open |
| 127 | `worker/lock-instance.js` | 3 | lockDO, TN_LOCK | 121, 138 | open |
| 128 | `worker/match-list.js` | 80 | snapshotAgeMs, rowOf, matchOf, servedList, matchNow, SERVED_KEY, KEYS, num and 6 more | 115, 117, 122, 132 | open |
| 129 | `worker/push.js` | 194 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 22 more | 138 | open |
| 130 | `worker/registry.js` | 118 | hashOf, buildIdentityRegistry, identityCounts, edition, buildTournamentRegistry, tournamentCounts, EVIDENCE_FLAGS, EVIDENCE_RETENTION_DAYS and 5 more | 118, 122, 131 | open |
| 131 | `worker/results.js` | 214 | normName, nameKey, genderOf, compactEvent, finalOf, actualOf, scoreOf, gradeOf and 23 more | 120, 130, 136, 143, 164, 166, 180 | open |
| 132 | `worker/sb-lines.js` 🔒 | 189 | lineSane, leagueBlockReason, parseSpec, outcomeOf, sideOf, mapMarket, pickMain, compactSbEvent and 29 more | 114, 118, 128, 135, 166, 180 | open |
| 133 | `worker/serve.js` 🔒 | 84 | wonOf, parseDetails, fetchDetails, groundOfInfo, fetchGround, serveStats, GISMO, SERVE_FIELDS and 3 more | 137 | open |
| 134 | `worker/shards.js` | 69 | dayKeys, readRange, writeRows, migrateLegacy, pruneShards, purgeRows, DAY, dayOf and 3 more | 122, 137 | open |
| 135 | `worker/sporty.js` 🔒 | 117 | refreshSnapshot, loadSnapshotText, loadSnapshot, cleanSelections, bookReason, bookSelections, edgeGetText, edgePutText and 6 more | 114, 123, 132, 137 | open |
| 136 | `worker/sr.js` 🔒 | 60 | srMatch, srSets, srRowOf, srLiveEvent, GISMO, CACHE, told, ENDED and 3 more | 131 | open |
| 137 | `worker/store.js` | 48 | hasStore, getJson, putJson, update, list, remove, PREFIX | 133, 134, 135, 160 | open |
| 138 | `worker/tennis-worker.js` | 84 | json, ownPagesOnly, appMirrorRoute, BUILD, CORS, OWN_PAGE, engine, APP_MIRROR_ORIGIN and 1 more | 117, 123, 126, 127, 129, 139 | open |
| 139 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 138 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 140 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |
| 141 | `sw.js` | 4 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 142 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 148 | open |
| 143 | `tools/backtest-core.mjs` | 78 | plain, start, walk, replay, lines, MARKETS, surf, knownAt and 7 more | 92, 113, 131, 144, 145, 168, 169, 170, 171, 172 | open |
| 144 | `tools/backtest-job.mjs` | 35 | shuffled, work, beats, run, r4, ALL | 113, 143, 167, 168, 177, 180, 187 | open |
| 145 | `tools/body-core.mjs` | 27 | bodies, fit, judge, through, FACTS, dot, stepOf | 143, 146 | open |
| 146 | `tools/body-job.mjs` | 11 | run, KEY, numbers | 145, 167, 168, 180, 187 | open |
| 147 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 167, 188, 190 | open |
| 148 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 142, 187, 188, 190, 191, 192, 193, 194 | open |
| 149 | `tools/cf-usage.py` | 99 |  | 189, 193 | open |
| 150 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 151 | open |
| 151 | `tools/clock.mjs` | 23 | late, main | 150, 190, 193 | open |
| 152 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 22, 29, 37, 44, 70, 99, 101, 112 | open |
| 153 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 165 | open |
| 154 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 193 | open |
| 155 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 165 | open |
| 156 | `tools/kinds-job.mjs` | 16 | tally, kindOf | 125, 158, 167, 187 | open |
| 157 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 116, 187 | open |
| 158 | `tools/lines-core.mjs` | 158 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 20 more | 117, 125, 156, 159, 173 | open |
| 159 | `tools/lines-job.mjs` | 52 | trouble, readScores, main, HOUR, scoreDays | 117, 125, 158, 160, 167, 187, 190 | open |
| 160 | `tools/lines-names.mjs` | 8 | sportyHealth | 114, 137, 159 | open |
| 161 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 162 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 163 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 165 | open |
| 164 | `tools/own-core.mjs` | 26 | finalFor, firstWon, betsOf, tally, AB, numberOf, onLine, free and 1 more | 131, 165, 173, 174, 180, 186 | open |
| 165 | `tools/own-job.mjs` | 32 | honestBets, runOwn, F, MARKET, group | 113, 117, 125, 153, 155, 163, 164, 167, 168, 180 | open |
| 166 | `tools/pool-fit.mjs` | 79 | poolRowOf, mergePool, fitPool, surfaceOf, gamesOf, loadOf, fitFatigue, POOL_KEEP_DAYS and 4 more | 92, 131, 132 | open |
| 167 | `tools/r2-store.mjs` | 26 | openStore | 144, 146, 147, 156, 159, 165, 169, 170, 171, 172 | open |
| 168 | `tools/ratings-core.mjs` | 44 | expected, follow, handOut, through, RATING, kind, prepare | 113, 143, 144, 146, 165, 169, 170, 171, 172, 173 | open |
| 169 | `tools/ratings-duel.mjs` | 31 | losses, duel, FROM, GROUPS | 143, 167, 168, 180, 186, 187 | open |
| 170 | `tools/ratings-fit.mjs` | 29 | score, FROM | 143, 167, 168, 180, 186, 187 | open |
| 171 | `tools/ratings-job.mjs` | 24 | runRate, FORM, pastOf, realOf, beside | 113, 143, 167, 168, 177, 180, 187 | open |
| 172 | `tools/ratings-look.mjs` | 34 | wide, solve, look, FROM, low, WAYS, keep | 113, 143, 167, 168, 180, 186, 187 | open |
| 173 | `tools/real-core.mjs` | 54 | linesOf, meetings, formOf, replayLines, verdict, follows, winners, money and 9 more | 104, 113, 143, 158, 164, 168, 174, 186 | open |
| 174 | `tools/real-job.mjs` | 27 | shuffled, newerOf, runReal, F, stepOf, seenOf | 113, 125, 143, 164, 167, 168, 173, 180, 187 | open |
| 175 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 167, 187 | open |
| 176 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 184 | open |
| 177 | `tools/scoreboard.mjs` | 48 | addCells, scoreboard, readCells, call, bendOf, z, newCells, STEPS and 4 more | 143, 144, 171 | open |
| 178 | `tools/season-check.mjs` | 38 | samePerson, firstFits, espnMatches, hold, run, plainName, initialsOf, fits and 3 more | 167, 180, 187 | open |
| 179 | `tools/season-fill.mjs` | 43 | daysToAsk, playersToRead, runFill, maxOf, minutesOf, arg, FIRST_DAYS | 167, 180, 187 | open |
| 180 | `tools/season-store.mjs` | 86 | source, surfaceOf, packTour, packMatch, readPlayer, readDay, openSeasons, TS_PREFIX and 5 more | 125, 131, 132, 143, 144, 146, 164, 165, 169, 170 | open |
| 181 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 183 | open |
| 182 | `tools/settings-job.mjs` | 16 | bring, PARTS, three, had, plan | 143, 168, 180, 183, 186, 187 | open |
| 183 | `tools/settings-run.mjs` | 24 | thread, main | 167, 181, 182 | open |
| 184 | `tools/shadow-run.js` | 138 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 6 more | 176, 193 | open |
| 185 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 193 | open |
| 186 | `tools/tn-fast.mjs` | 50 | cell, put, table, mean, over, curve, setAt, setGames and 14 more | 92, 143, 164, 165, 168, 169, 170, 172, 173, 182 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 187 | `.github/workflows/backtest.yml` | 117 |  | 144, 146, 148, 156, 157, 159, 165, 169, 170, 171 | open |
| 188 | `.github/workflows/brain.yml` | 38 |  | 147, 148 | open |
| 189 | `.github/workflows/cf-usage.yml` | 24 |  | 149 | open |
| 190 | `.github/workflows/clock.yml` | 77 |  | 147, 148, 151, 159 | open |
| 191 | `.github/workflows/deploy-tennis-worker.yml` | 159 |  | 148 | open |
| 192 | `.github/workflows/locked-inputs.yml` | 19 |  | 148 | open |
| 193 | `.github/workflows/shadow-run.yml` | 95 |  | 148, 149, 151, 154, 184, 185 | open |
| 194 | `.github/workflows/tests.yml` | 150 |  | 148 | open |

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
