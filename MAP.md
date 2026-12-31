# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

294 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `worker/backend.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 333 | #time-limit-v1, #engine-one-rule-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #look-css, #look-js, #tn-critical-lock and 22 more | 94, 98, 154, 157, 162, 163, 167, 173, 174, 247 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 160, 247 | open |
| 3 | `parts/01-start/02-boot-errors-02.js` | 24 |  | 4, 48 | open |
| 4 | `parts/01-start/02-boot-errors.js` | 94 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 3, 94, 163, 173 | open |
| 5 | `parts/01-start/03-boot.js` | 84 | reportText, trackerText, copyText, copySaid, boot, __tnMatchGen, __tnRenderLimit, __tnOpenTracker and 4 more | 10, 14, 41, 48, 49, 54, 57, 94, 99, 173 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 6 | `parts/03-leagues-and-teams/01-league-picker.js` | 67 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 7, 14, 160, 162, 163, 171 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 7 | `parts/04-data-sources/01-fetch-json.js` 🔒 | 71 | renderLeagueOptions, refreshLeagues, fetchJson, tnSbSnapshot, g_leagueDay, _cache, gismo, sportyTN and 7 more | 5, 6, 9, 11, 12, 13, 14, 15, 16, 94 | open |
| 8 | `parts/04-data-sources/02-gismo-competition-meta-02.js` 🔒 | 43 | tnGismoCompetitionMeta, tnHistoryTargetContext, tnFilterRecentContext | 9, 10, 11, 12, 13, 94, 174 | open |
| 9 | `parts/04-data-sources/02-gismo-competition-meta.js` 🔒 | 101 | tnLinesRenewed, tnSbUnpackLine, tnSbEvent, tnSbLines, tnSbLeagueName, tnBookOf, tnSbPlayable, tnSbDay and 11 more | 7, 8, 11, 13, 14, 15, 25, 83, 94, 98 | open |
| 10 | `parts/04-data-sources/03-load-player-history-02.js` | 14 | setVal, setTag, fmtDT, fmtT, setStatusHTML, fetchSpin, fetchDone, marketStatus and 4 more | 5, 8, 9, 11, 12, 14, 15, 41, 42, 94 | open |
| 11 | `parts/04-data-sources/03-load-player-history.js` 🔒 | 98 | tnGismoEnrich, fromGismo, tnSameMatch, fromSporty, tnCountSets, partialScore, normName, tnNameKey and 4 more | 5, 7, 8, 9, 12, 13, 42, 57, 94, 158 | open |
| 12 | `parts/04-data-sources/04-fetch-stats.js` 🔒 | 84 | tnRenderFetchNotes, fetchStats, tnServeFetch, tnNextOf, tnPlayedSince, TN_FAST_MAX_AGE | 5, 7, 10, 11, 13, 25, 42, 94, 158, 162 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 13 | `parts/05-games-and-lines/01-load-fixtures-02.js` 🔒 | 34 | tnRequestRun, tnSyncFetchBtn, loadH2H | 5, 7, 8, 9, 10, 11, 12, 14, 94, 162 | open |
| 14 | `parts/05-games-and-lines/01-load-fixtures.js` 🔒 | 94 | onLeagueChange, tnOnLeagueChangeBody, watDayBounds, loadFixtures, tnStartedNow, tnConfirmStart, onFixtureSelect, tnTrackLoad and 10 more | 5, 7, 9, 10, 13, 41, 42, 44, 68, 94 | open |
| 15 | `parts/05-games-and-lines/02-v2-fetch-lines.js` 🔒 | 54 | tnV2FetchLines, tnShowLines, __bbSportyRaw | 7, 9, 10, 16, 21, 22, 24, 27, 36, 42 | open |
| 16 | `parts/05-games-and-lines/03-lines-now.js` 🔒 | 25 | tnWithLive, tnLinesNow, TN_LINES_OLD_MS, g_tnLive, __tnSbSnap | 7, 9, 14, 15, 94, 160 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 17 | `parts/06-form-and-meetings/01-v2-ledger-record.js` | 94 | tnV2LedgerLoad, tnV2LedgerKeep, tnV2Round, tnV2LedgerSave, tnV2LedgerRecord, tnV2LedgerSettle, tnV2SettleRound, tnV2LedgerReport and 8 more | 18, 21, 28, 29, 34, 36, 44, 61, 63, 64 | open |
| 18 | `parts/06-form-and-meetings/02-v2-ledger-sync.js` | 69 | tnResultText, tnV2SrcFilterHtml, tnSyncState, tnV2LedgerSync, g_tnV2LedgerSyncBusy, __tnTrkSrc, __tnV2LedgerSync | 17, 25, 53, 54, 63, 64, 89, 94, 96, 173 | open |
| 19 | `parts/06-form-and-meetings/03-last5-ui.js` | 27 | parseCount, badCount, updateLabels, updateAll, tnUpdateSampleCountLabels | 163 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 20 | `parts/08-engine/01-form-02.js` | 30 | tnV2ReadInputs, tnV2Confidence, tnV2ApplyCalib, tnGradeOf, TN_GRADE_CUTS | 10, 21, 22, 24, 34, 44, 50, 153 | open |
| 21 | `parts/08-engine/01-form.js` | 88 | tnV2Num, tnV2CatGender, tnV2Pool, tnV2Category, take, pull, of, TN_V2 and 8 more | 15, 20, 24, 25, 27, 28, 44, 63, 94, 174 | open |
| 22 | `parts/08-engine/02-v2-evaluate-02.js` | 97 | tnPriceRows, tnSideChance, tnAttachIntervals, tnIntervalLabel, tnAltListedRows | 10, 15, 20, 24, 34, 43, 44, 94, 171, 174 | open |
| 23 | `parts/08-engine/02-v2-evaluate-03.js` | 28 | tnV2HalfRows, tnSavedMap, tnSavedPut, tnSoon, TN_SAVED_KEY, g_tnSaved | 14, 24, 25, 26, 44, 50, 72, 94, 160 | open |
| 24 | `parts/08-engine/02-v2-evaluate.js` | 87 | tnV2Evaluate, tnV2LineText, tnHalfLine, tnMainLadder, tnHonestRows, tnReceipt, tnLineVerified, tnHalfSpec | 10, 15, 20, 21, 23, 25, 26, 44, 153, 174 | open |
| 25 | `parts/08-engine/03-saved-rows.js` | 98 | tnPullSaved, tnSavedOf, tnDqOf, tnSavedRows, tnH2HRequired, tnH2HFinal, tnH2HQualify, tnFormCheck and 7 more | 9, 12, 21, 23, 24, 26, 50, 60, 72, 94 | open |
| 26 | `parts/08-engine/04-min-edge-html.js` | 46 | tnTakeMinEdge, tnLoadMinEdge, tnLiveEdges, tnMinEdgeFor, tnEdgePts, tnEdgeBelow, tnMinEdgeHtml, tnV2ApplyRules and 5 more | 23, 24, 25, 29, 44, 50, 60, 63, 94, 96 | open |
| 27 | `parts/08-engine/05-v2-bind-inputs.js` | 42 | tnTypedLine, tnV2SetSrc, tnV2BindInputs, tnV2Actual, tnV2Grade | 5, 9, 10, 13, 15, 17, 21, 25, 41, 51 | open |
| 28 | `parts/08-engine/06-v2-calibration.js` | 79 | tnV2BlendWeights, tnV2FitPlatt, tnV2Calibration, tnV2UnderdogLean, tnV2Paired, TN_COIN_LL | 17, 21, 29, 44, 61, 63, 64, 153, 174 | open |
| 29 | `parts/08-engine/07-tn-v2-learn-css.js` | 51 | tnV2PickWindow, tnV2WinRow, tnV2WinTable, tnV2Group, tnV2Calib, tnV2ReportCards, TN_V2_LABEL, tnV2Esc and 5 more | 17, 21, 26, 28, 44, 62, 63, 64, 89, 173 | open |
| 30 | `parts/08-engine/08-shadow-core-02.js` | 11 | tnShadowCandidates, __tnContext | 21, 31, 32, 44 | open |
| 31 | `parts/08-engine/08-shadow-core.js` | 93 | tnServeCoreAgg, tnShadowServeCore, tnShadowBridgeRating, TN_SHADOW | 11, 12, 14, 17, 21, 30, 42, 43, 153, 174 | open |
| 32 | `parts/08-engine/09-shadow-context-02.js` | 74 | tnContextTerms, tnContextCandidates, tnApplyLiveContext | 30, 33, 35, 44, 94 | open |
| 33 | `parts/08-engine/09-shadow-context.js` | 75 | tnVenueFor, tnLeagueGroup, tnLiveFlags, tnCellDemoted, tnLiveSelect, tnWeatherFor, TN_VENUES, tnLiveFlagsCache and 1 more | 32, 34, 36, 44, 94, 162 | open |
| 34 | `parts/08-engine/10-live-learn-02.js` | 98 | tnApplyCalibCell, tnApplyLiveCalibration, tnEvMargins, tnEvMarginFor, tnJointAdjust, tnMarginCache, tnCourtSpeedCache | 17, 20, 22, 33, 35, 36, 44, 76, 157, 160 | open |
| 35 | `parts/08-engine/10-live-learn-03.js` | 33 | tnCourtSpeedFor, tnCourtSpeedTermC, tnProfileInventory | 32, 34, 94 | open |
| 36 | `parts/08-engine/10-live-learn.js` | 81 | tnPowerDevig, tnMarketPrior, tnFitLogistic3, tnHierCalibration, tnHierCalibCache | 10, 15, 17, 33, 34, 157, 162, 173 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 37 | `parts/09-predict/01-page-league-section-02.html` | 68 | #marketSection, #mAutoTag, #marketAutoStatus, #marketCoreGrid, #tgMarketCell, #tgMarketLabel, #tgMarket, #tgSrc and 44 more | 173 | open |
| 38 | `parts/09-predict/01-page-league-section.html` | 64 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 6 more | 173 | open |
| 39 | `parts/09-predict/02-page-b-xt-section-02.html` | 64 | #trackerModal, #trackerHeadTitle, #trackerStatusLabel, #trackerAutoParlayBtn, #trackerMilitaryRaidBtn, #trackerConfigBtn, #trackerCopyDataBtn, #engineHealthBatteryWrap and 3 more |  | open |
| 40 | `parts/09-predict/02-page-b-xt-section.html` | 80 | #bGWon, #bGLost, #bSWonAway, #bSLostAway, #bXtSection, #bXtTbLabel, #bXtTb, #bXtTot and 17 more | 162, 166 | open |
| 41 | `parts/09-predict/03-clear-inputs.js` | 62 | makeSectionsCollapsible, openSection, closeSection, accordionOpen, tnFreshCapture, tnFreshRestore, clearInputs, g_tnFresh and 2 more | 5, 10, 12, 14, 21, 27, 42, 94, 162, 173 | open |
| 42 | `parts/09-predict/04-fast-apply.js` 🔒 | 51 | tnGamesUsed, tnShowGames, tnFastIds, tnFastCapture, tnFastRows, tnFastUsable, tnFastApply, fetchLines and 2 more | 5, 7, 9, 10, 11, 12, 13, 14, 15, 94 | open |
| 43 | `parts/09-predict/05-v2-run-engine-02.js` | 74 | tnLockHistory, tnLockOldChoose, tnLockRankChoose, tnV2RenderRows, tnV2Explain | 10, 13, 14, 22, 31, 44, 48, 50, 87, 173 | open |
| 44 | `parts/09-predict/05-v2-run-engine.js` | 90 | tnV2RunEngine, TN_V2_SHORT, __tnGroup, __tnLastModel, __tnHeld | 14, 17, 20, 21, 22, 23, 33, 94, 153, 174 | open |
| 45 | `parts/09-predict/06-boxes-are-read-only.js` | 5 | go | 163 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 46 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 87 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText and 16 more | 163, 247 | open |
| 47 | `parts/10-tracked-picks/02-restore-picks-02.js` | 39 | tnMergeInto, tnRestorePicks, tnTombReload, tnParseSnap, tnBadgeHtml, tnPaintBadge, tnVerifyIdb, tnVerifyDisk | 48, 49, 50, 51, 54, 94, 96, 97, 100, 157 | open |
| 48 | `parts/10-tracked-picks/02-restore-picks.js` | 84 | runEngine, tnBookSel, tnFinalPicks, tnPublishPicks, leanFix, tnTombSave, tnTombOut, tnSendDeleted and 23 more | 5, 43, 47, 49, 50, 51, 53, 54, 72, 94 | open |
| 49 | `parts/10-tracked-picks/03-tracker-save.js` | 67 | tnScheduleRetry, tnOpenIdb, tnIdbWriteNow, tnIdbSave, tnIdbFlush, tnIdbHydrate, trackerLoad, tnPruneOldPicks and 6 more | 5, 14, 47, 48, 50, 51, 52, 53, 94, 157 | open |
| 50 | `parts/10-tracked-picks/04-one-pick.js` | 62 | trackPicks, tnOnePick, g_tnPushBusy | 9, 25, 43, 48, 51, 53, 54, 94, 157, 160 | open |
| 51 | `parts/10-tracked-picks/05-sync-picks-to-worker.js` | 58 | syncPicksToWorker, actualOf, tnScoreOf, gradeActual, tnApplyWorkerRow, settlePick, gamesLeft, tnScoreOk and 1 more | 5, 27, 47, 48, 50, 53, 57, 59, 94, 95 | open |
| 52 | `parts/10-tracked-picks/06-poll-live-game-clocks-impl.js` | 30 | _pollLiveGameClocksImpl | 7, 48, 49, 54, 57, 94, 95 | open |
| 53 | `parts/10-tracked-picks/07-pull-worker-picks.js` | 35 | pullWorkerPicks | 5, 18, 21, 48, 49, 50, 51, 54, 57, 94 | open |
| 54 | `parts/10-tracked-picks/08-render-tracker.js` | 88 | configPageHtml, tnFindPick, tnPickLive, tnListGroup, tnStartMs, tnSortTracked, tnPickVisible, tnRowHtml and 9 more | 5, 18, 47, 48, 50, 57, 94, 99, 100, 173 | open |
| 55 | `parts/10-tracked-picks/09-tracker-fullscreen-02.js` | 48 | check, consider, queue, install, __v4Fullscreen | 56, 162, 163 | open |
| 56 | `parts/10-tracked-picks/09-tracker-fullscreen.js` | 101 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 11 more | 55, 162, 247 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 57 | `parts/11-settle-picks/01-auto-settle.js` | 101 | settleRetired, srFinal, applyFinal, tnFinalVoid, autoSettle, tnLiveClockText, _tickLiveClocks, startLiveClockTicker and 12 more | 5, 7, 9, 11, 51, 52, 54, 94, 95, 96 | open |
| 58 | `parts/11-settle-picks/02-manual-score-actual.js` | 39 | tnGamesCan, tnManualScoreActual | 59 | open |
| 59 | `parts/11-settle-picks/03-open-manual-settle.js` | 53 | tnValidateManualSettlement, openManualSettle | 5, 10, 48, 49, 51, 54, 58, 94, 160, 171 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 60 | `parts/12-learner/01-league-trust-html.js` | 61 | tnLoadLeagueTrust, tnTrustReady, tnHoldOver, tnTrustCame, tnLeaguePausedWhy, tnLeaguePauseRows, configLabHtml, tnLeagueTrustHtml and 1 more | 10, 25, 26, 29, 31, 48, 50, 63, 67, 94 | open |
| 61 | `parts/12-learner/02-learn-note.js` | 31 | tnLearnState, tnLearnLogLoad, tnMore, tnLearnNote, TN_LEARN_SNAP_KEY | 17, 28, 29, 44, 63, 94 | open |
| 62 | `parts/12-learner/03-past-rows.js` | 30 | tnV2ModelNames, tnV2LearnInfo, tnV2LearnInfoClose, tnPastRows, TN_V2_LEARN_INFO, g_tnInfoBack | 17, 21, 29, 63, 157, 160, 174 | open |
| 63 | `parts/12-learner/04-v2-learning-html.js` | 72 | tnV2LearningHtml | 17, 18, 21, 25, 26, 29, 61, 62, 64, 157 | open |
| 64 | `parts/12-learner/05-v2-upgrades-html.js` | 38 | tnV2UpgradesHtml, tnV2Names, tnV2LearningPageText, tnV2ExportLedger, tnV2LedgerHealth, tnV2SyncText | 5, 17, 18, 21, 28, 29, 63, 94, 98, 100 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 65 | `parts/14-auto-parlay/01-page-ap-modal.html` | 90 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more |  | open |
| 66 | `parts/14-auto-parlay/02-load-02.js` | 45 | gradeRank, usedLine, isFullPlay, strength, edgeMult, cmpPick, marketName, pickText and 1 more | 49, 70, 72, 85, 103, 155, 165, 168 | open |
| 67 | `parts/14-auto-parlay/02-load.js` | 95 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 10 more | 68, 69, 70, 72, 74, 75, 76, 80, 81, 83 | open |
| 68 | `parts/14-auto-parlay/03-predict-one-now-02.js` 🔒 | 50 | hasFixture, ensureFixtures, apToDay, discover, setErr, predictOne | 7, 9, 14, 67, 69, 70, 72, 74, 83, 85 | open |
| 69 | `parts/14-auto-parlay/03-predict-one-now-03.js` | 54 | predictOneNow, __bbFixtureFetchP, __lastRunFinalPicks, __lastRunFixtureMeta | 10, 21, 48, 60, 67, 68, 70, 71, 72, 92 | open |
| 70 | `parts/14-auto-parlay/03-predict-one-now.js` | 70 | bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, sameSelection, fmtPct and 2 more | 9, 66, 67, 68, 69, 72, 75, 76, 78, 85 | open |
| 71 | `parts/14-auto-parlay/04-tracked-picks-for-02.js` 🔒 | 40 | acquireWake, releaseWake, fetchT, fetchEvent, ensureMarketLines | 7, 9, 10, 42, 69, 74, 77, 80, 85 | open |
| 72 | `parts/14-auto-parlay/04-tracked-picks-for.js` | 98 | finishGame, savedResultFor, trackedPicksFor, savedAtOf, apMoved, fillReady, fillSoon, pendingFor and 1 more | 9, 25, 48, 50, 66, 67, 69, 74, 83, 85 | open |
| 73 | `parts/14-auto-parlay/05-render-02.js` | 78 | counts, render, markSeg, lineOf | 67, 72, 75, 76, 172, 173 | open |
| 74 | `parts/14-auto-parlay/05-render.js` | 57 | sigOfEvent, sigChanged, recheckSaved, runLoop, pauseRun | 7, 9, 25, 67, 68, 70, 71, 72, 85, 160 | open |
| 75 | `parts/14-auto-parlay/06-render-all-games-02.js` | 80 | isLocked, row, makeSlipSnapshot, slipSnapshotKey, slipSel, renderBook | 67, 70, 72, 73, 76, 78, 80, 82, 85, 173 | open |
| 76 | `parts/14-auto-parlay/06-render-all-games.js` | 87 | renderAllGames, _moved, candidates, addCandidate, apHasBook, liveStatusRows | 34, 67, 70, 72, 73, 75, 157, 162, 172, 173 | open |
| 77 | `parts/14-auto-parlay/07-validate-legs-02.js` | 75 | bookBaseUrl, legName, usedAlready, bookIdOf, movedHtmlOf, skipHtmlOf, onceEach, preflightLegs and 9 more | 7, 24, 78, 79, 80, 81, 82, 84, 85, 171 | open |
| 78 | `parts/14-auto-parlay/07-validate-legs.js` | 46 | slipStats, parlayText, tnBookName, tnValidateLiveSelection, tnNameWarn | 11, 67, 70, 75, 77, 85, 88, 157, 160, 173 | open |
| 79 | `parts/14-auto-parlay/08-book-slip-now-02.js` | 54 | bkClean, bkLoad, codesLostHtml, bkSave, bkKeep, bkCut, bkAdd, bkReset and 4 more | 77, 80, 82, 84, 166, 173 | open |
| 80 | `parts/14-auto-parlay/08-book-slip-now.js` | 86 | postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow | 67, 70, 71, 75, 77, 79, 81, 82, 85, 171 | open |
| 81 | `parts/14-auto-parlay/09-run-split-02.js` | 31 | runSplit | 67, 77, 80, 82, 84, 160, 171 | open |
| 82 | `parts/14-auto-parlay/09-run-split.js` | 86 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 11 more | 75, 77, 79, 80, 81, 84, 86, 160, 173 | open |
| 83 | `parts/14-auto-parlay/10-run-random-02.js` | 84 | availableMap, leagueGameCount, probeAvailableLeagues, setLeague, openLeagues, closeLeagues, apLetter, readyCounts and 1 more | 7, 9, 25, 67, 68, 70, 72, 85, 86, 94 | open |
| 84 | `parts/14-auto-parlay/10-run-random.js` | 76 | runRandom, bindMulti, copyText, fallback | 77, 79, 80, 81, 82, 85, 98, 160, 171, 173 | open |
| 85 | `parts/14-auto-parlay/11-bind-02.js` | 44 | init, BBAutoParlay | 68, 70, 71, 72, 74, 75, 77, 78, 83, 86 | open |
| 86 | `parts/14-auto-parlay/11-bind.js` | 101 | clearAll, forgetAll, openPanel, closePanel, bind, setLegs, setDay, seg and 4 more | 67, 72, 82, 83, 85, 106, 162, 172, 173 | open |
| 87 | `parts/14-auto-parlay/12-lock-rank-02.js` | 46 | decide, choose, describe, LockRankV1 | 25, 43, 88, 100, 162, 165 | open |
| 88 | `parts/14-auto-parlay/12-lock-rank.js` | 101 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 4 more | 21, 78, 87, 143, 157, 158, 162, 168, 174 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 89 | `parts/15-results-and-reports/01-report-html.js` | 42 | reportHtml, _sevClass | 18, 29, 48, 54, 93, 94, 99, 100, 158, 173 | open |
| 90 | `parts/15-results-and-reports/02-results-by-match-1-02.js` | 53 | allRows, oneEach, build, put, render | 70, 91, 92, 162, 167, 173 | open |
| 91 | `parts/15-results-and-reports/02-results-by-match-1-03.js` | 53 | save, open, close, addButton, __rvRepaint, ResultsView, installResultsView | 5, 70, 90, 92, 93, 162, 173 | open |
| 92 | `parts/15-results-and-reports/02-results-by-match-1.js` | 56 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install | 67, 68, 69, 72, 90, 91, 162, 173 | open |
| 93 | `parts/15-results-and-reports/03-results-by-match-2.js` | 43 | actualText, winPct, rows | 48, 50, 54, 57, 70, 89, 91, 99, 100, 173 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 94 | `parts/16-debug/01-tn-data.js` | 95 | isFiniteVal, tnUsageFmt, tnUsageBadgeHtml, tnUsageRefresh, trackerDebug, engineDebug, withErrorBoundary, reportSoftFailure and 31 more | 5, 7, 9, 12, 14, 44, 48, 49, 57, 100 | open |
| 95 | `parts/16-debug/02-count-now.js` | 47 | finalizeEarly, tnCountNow, tnSettleLiveDecided | 21, 51, 52, 53, 57, 94, 156, 160, 173 | open |
| 96 | `parts/16-debug/03-trigger-tracker-military-raid.js` | 43 | tnLiveBlockHtml, raidLog, tnReconcileBuckets, tnPurgeZombieKeys, triggerTrackerMilitaryRaid | 17, 18, 25, 26, 47, 48, 49, 54, 57, 94 | open |
| 97 | `parts/16-debug/04-debug-panel-02.js` | 50 |  | 10, 21, 47, 48, 51, 57, 94, 98, 162 | open |
| 98 | `parts/16-debug/04-debug-panel.js` | 101 | log, clear, toggleFilter, copy, _render, open, close, runTestFetch and 2 more | 1, 9, 10, 48, 64, 84, 85, 94, 97, 174 | open |
| 99 | `parts/16-debug/05-update-tracker-insights-button.js` | 31 | syncTrackerModalView, updateTrackerInsightsButton, setTrackerModalView, _rec, _groupRows, _table, _card, g_trackerView and 10 more | 5, 29, 54, 89, 93, 94, 98, 162, 173 | open |
| 100 | `parts/16-debug/06-health-html.js` | 28 | debugHtml, healthHtml | 10, 47, 48, 49, 54, 64, 87, 89, 93, 94 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 101 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 163, 166, 173 | open |
| 102 | `parts/17-phone-app/02-app-notify-02.js` | 31 | appNotifyPanel | 98, 103, 157, 162, 173 | open |
| 103 | `parts/17-phone-app/02-app-notify.js` | 101 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 13 more | 48, 66, 70, 102, 160, 169, 171 | open |
| 104 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 163 | open |
| 105 | `parts/17-phone-app/04-refresh-on-open-02.js` | 15 | __refreshOnOpen | 106 | open |
| 106 | `parts/17-phone-app/04-refresh-on-open.js` | 101 | touched, busy, held, offer, typing, reloadOnce, askWorker, check | 67, 86, 105, 160, 162, 166, 247 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 107 | `parts/18-look/01-engine-1-ffffff-dark-mode-02.css` | 85 |  | 173 | open |
| 108 | `parts/18-look/01-engine-1-ffffff-dark-mode-03.css` | 83 |  | 173 | open |
| 109 | `parts/18-look/01-engine-1-ffffff-dark-mode-04.css` | 87 |  | 173 | open |
| 110 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 63 |  | 173 | open |
| 111 | `parts/18-look/02-engine-2-dark-mode-section-toggle-02.css` | 101 |  | 173 | open |
| 112 | `parts/18-look/02-engine-2-dark-mode-section-toggle-03.css` | 50 |  | 163, 173 | open |
| 113 | `parts/18-look/02-engine-2-dark-mode-section-toggle-04.css` | 62 |  | 173 | open |
| 114 | `parts/18-look/02-engine-2-dark-mode-section-toggle.css` | 100 |  | 173 | open |
| 115 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-02.css` | 66 |  | 173 | open |
| 116 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-03.css` | 94 |  | 171, 173 | open |
| 117 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-04.css` | 93 |  | 163, 173, 247 | open |
| 118 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 65 |  |  | open |
| 119 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card-02.css` | 74 |  | 163, 173 | open |
| 120 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card-03.css` | 61 |  |  | open |
| 121 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card-04.css` | 93 |  | 173 | open |
| 122 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card-05.css` | 23 |  | 173 | open |
| 123 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card.css` | 63 |  | 163, 171, 173, 247 | open |
| 124 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-02.css` | 98 |  |  | open |
| 125 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-03.css` | 91 |  | 171 | open |
| 126 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-04.css` | 32 |  |  | open |
| 127 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 92 |  | 173 | open |
| 128 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-02.css` | 96 |  | 173 | open |
| 129 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-03.css` | 73 |  | 171 | open |
| 130 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-04.css` | 68 |  | 171, 173 | open |
| 131 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 61 |  |  | open |
| 132 | `parts/18-look/07-theme.js` | 10 |  | 162, 173 | open |
| 133 | `parts/18-look/08-league-picker.css` | 18 |  | 171 | open |
| 134 | `parts/18-look/09-auto-parlay-02.css` | 97 |  | 173 | open |
| 135 | `parts/18-look/09-auto-parlay-03.css` | 100 |  | 171, 173 | open |
| 136 | `parts/18-look/09-auto-parlay.css` | 63 |  | 173 | open |
| 137 | `parts/18-look/10-copy-confirm.js` | 12 |  |  | open |
| 138 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 173 | open |
| 139 | `parts/18-look/12-touch-area.css` | 27 |  | 162 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 140 | `parts/ORDER-worker-backend.js` | 12 |  | 150, 163 | open |
| 141 | `parts/19-server/01-sporty-route-02.js` | 17 | gismoRoute, pickValid | 143, 150 | open |
| 142 | `parts/19-server/01-sporty-route.js` | 100 | writeAllowed, snapEvents, groupTournaments, rowToSporty, sportyRoute, GISMO, DAY, FINALS_KEEP_DAYS and 4 more | 51, 94, 144, 146, 148, 149, 150, 153, 160, 162 | open |
| 143 | `parts/19-server/02-picks-route.js` | 94 | stripLedgerRow, purgeRemovedMarkets, migrateStores, dedupeSameBet, picksRoute, sameBet, PK, LG and 11 more | 88, 141, 145, 146, 149, 150, 157, 160, 166, 167 | open |
| 144 | `parts/19-server/03-store-rows-02.js` | 45 | storeRows, loadDays, daysAround | 94, 142, 146, 147, 160 | open |
| 145 | `parts/19-server/03-store-rows.js` | 71 | fastValid, fastPrune, fastRoute, ledgerRoute, predictionsRoute, FAST_MAX_AGE, fastKey, fastRows and 3 more | 143, 150, 152, 166, 171 | open |
| 146 | `parts/19-server/04-settle-stored.js` | 90 | settleTurn, settleStored, prunePlayers, oldFinalsKeys, finalFromResult, playedLine, trustRowsOfLedger, labRows and 10 more | 51, 142, 143, 144, 148, 149, 150, 162, 163, 166 | open |
| 147 | `parts/19-server/05-rebuild-derived-02.js` | 29 | watchAdd, watchDue, harvestTournament, harvest, dueAt, asObject | 144, 149, 150, 174 | open |
| 148 | `parts/19-server/05-rebuild-derived.js` | 74 | sameFormula, edgeRowsOfLedger, edgeLearnPass, edgeLearnGet, leagueTrustGet, rebuildDerived, snapshotDue, slotOf and 3 more | 51, 94, 142, 146, 149, 150, 153, 162, 166 | open |
| 149 | `parts/19-server/06-pool-route.js` | 83 | serveStep, cronPass, onePass, poolRoute, POOL_MAX_BYTES | 142, 143, 146, 147, 148, 150, 151, 152, 163, 173 | open |
| 150 | `parts/19-server/07-backend-route.js` | 94 | cleanFatigue, derived, cappedBody, backendRoute, BODY_MAX_BYTES | 140, 141, 142, 143, 145, 146, 148, 149, 151, 171 | open |
| 151 | `parts/19-server/08-evidence-pass-02.js` | 80 | evidencePass, evidenceReportRoute, weatherRoute | 149, 150, 152, 157, 160 | open |
| 152 | `parts/19-server/08-evidence-pass.js` | 58 | recordPredictionEvidence, registryStep, closingStep, EVIDENCE_DAY | 145, 149, 151, 160, 171 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 153 | `engine/tn-engine.js` | 363 | wide, bisect, getFormat, holdProb, holdFrom, pointFromHold, tbServerIsFirst, tiebreakProb and 29 more | 31, 174, 197, 207, 224, 225, 226, 238, 263, 286 | open |
| 154 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 63, 159, 160 | open |
| 155 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 25, 54, 66, 75, 157, 158 | open |
| 156 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 57, 95, 171 | open |
| 157 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 1, 7, 24, 29, 34, 49, 50, 63, 160, 162 | open |
| 158 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 11, 12, 21, 42, 69, 88, 89, 98, 155, 174 | open |
| 159 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 63, 154, 173, 174 | open |
| 160 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 2, 21, 50, 54, 72, 142, 144, 157, 166, 171 | open |
| 161 | `shared/look.css` | 87 |  | 171, 173 | open |
| 162 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 5, 12, 13, 90, 106, 157, 163, 164, 247 | open |
| 163 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 4, 5, 6, 10, 12, 14, 17, 162, 173 | open |
| 164 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 54, 75, 85, 160, 162 | open |
| 165 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 21, 25, 50, 63, 66, 67, 68, 72, 83, 270 | open |
| 166 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 17, 21, 25, 26, 40, 50, 54, 63, 75, 160 | open |
| 167 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 11, 24, 50, 54, 90, 96, 143, 150, 160 | open |
| 168 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 9, 22, 25, 66, 77, 88, 150 | open |
| 169 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 103, 160, 162 | open |
| 170 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 57, 96, 173 | open |
| 171 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 6, 22, 29, 51, 59, 77, 80, 150, 160, 173 | open |
| 172 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 34, 67, 73, 75, 76, 86, 157, 160, 162 | open |
| 173 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 1, 5, 18, 29, 41, 43, 54, 75, 82, 99 | open |
| 174 | `shared/tn-formula.js` | 225 | surfaceKey, category, calibrate, format, par, share, strength, serveSide and 32 more | 21, 153, 238, 239, 262, 265, 268, 269, 270, 271 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 175 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 222, 230, 257 | open |
| 176 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 180, 181, 210 | open |
| 177 | `worker/books-01.js` | 97 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, MIN and 14 more | 178, 179, 180, 181 | open |
| 178 | `worker/books-02.js` | 103 | round, store, booksMeta, booksNow, booksTick, booksLast, booksRead, booksHealth and 4 more | 177, 179, 180, 181 | open |
| 179 | `worker/books-03.js` | 29 | shadowPrice, shadowPrices, shadowTell | 177, 178, 180, 181 | open |
| 180 | `worker/books-sport.js` | 16 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 176, 177, 178, 179, 252 | open |
| 181 | `worker/books.js` | 5 |  | 176, 177, 178, 179, 210, 233, 254, 256, 262 | open |
| 182 | `worker/closing.js` | 79 | slotFor, closingRowsFor, closeOf, closingCounts, CLOSING_SLOTS, KEYS, price, missedRow | 207, 217, 222, 226 | open |
| 183 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName |  | open |
| 184 | `worker/context-01.js` | 94 | venueFor, courtSpeedUpdate, metRequest, num, clamp, CONTEXT_FLAGS, CONTEXT_CANDIDATES, CONTEXT_CONST and 2 more | 185, 186, 187, 188 | open |
| 185 | `worker/context-02.js` | 70 | parseMetForecast, metCacheDecision, weatherTerm, histStats, haversineKm, DAY, feat | 184, 186, 187, 188 | open |
| 186 | `worker/context-03.js` | 98 | contextFeatures, truncationProbs, retirementGrade | 184, 185, 187, 188 | open |
| 187 | `worker/context-04.js` | 73 | contextCandidates, contextSummary, metFetch | 184, 185, 186, 188 | open |
| 188 | `worker/context.js` | 6 |  | 184, 185, 186, 187, 216 | open |
| 189 | `worker/edge-learn-01.js` | 99 | edgeRowsOfRecord, scoreAt, erfc, pairedGain, edgeGrid, tuneEdge, tuneAll, EDGE_RULES and 6 more | 190, 191, 221 | open |
| 190 | `worker/edge-learn-02.js` | 10 | edgePublic | 189, 191 | open |
| 191 | `worker/edge-learn.js` | 5 |  | 189, 190 | open |
| 192 | `worker/engine-lock-01.js` | 26 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, TTL_MS, enc and 1 more | 193, 194 | open |
| 193 | `worker/engine-lock-02.js` | 96 | createEngineLock, key, makeToken, valid, route, gate | 192, 194 | open |
| 194 | `worker/engine-lock.js` | 4 |  | 192, 193, 209 | open |
| 195 | `worker/evidence-01.js` | 85 | fieldInventory, serveValueIds, coverageCounters, mergeCounters, blankCat, blankMarket, numOrNull, RECEIPT_WHY | 196, 197, 198 | open |
| 196 | `worker/evidence-02.js` | 97 | validateReceipt, predictionEvidenceRow, writeEvidenceRows, replayEvidence, dailyCoverageReport, pct | 195, 198, 217, 229 | open |
| 197 | `worker/evidence-03.js` | 32 | intervalCoverageCounters | 153, 195, 198 | open |
| 198 | `worker/evidence.js` | 5 |  | 195, 196, 197, 210 | open |
| 199 | `worker/gate.js` 🔒 | 168 | limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate, sbJson, GAP_MS and 14 more | 230, 233 | open |
| 200 | `worker/league-trust.js` | 72 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 |  | open |
| 201 | `worker/lines-sport.js` | 16 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 202, 251, 253, 254, 256, 262, 271, 277 | open |
| 202 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 201, 233 | open |
| 203 | `worker/live-learn-01.js` | 88 | powerDevig, fitLogistic3, curveOf, num, clamp, sigm, logit, LIVE_LEARN_CONST | 204, 205, 206, 207, 208 | open |
| 204 | `worker/live-learn-02.js` | 97 | fitHierCalibration, applyCalibration, calibrationDemotions, learnEvMargins, evMarginFor | 203, 208 | open |
| 205 | `worker/live-learn-03.js` | 82 | leagueMonitor, normCdf, normInv, jointSlip, GRADE_RANK | 203, 206, 208, 228 | open |
| 206 | `worker/live-learn-04.js` | 89 | rankJointLegs, driftReport, rollbackFlag, storageBudget, courtSpeedTermC, profileInventory, PROFILE_FIELDS | 203, 205, 208, 228 | open |
| 207 | `worker/live-learn-05.js` | 56 | settledLearnRows | 153, 182, 203, 208, 228 | open |
| 208 | `worker/live-learn.js` | 7 |  | 203, 204, 205, 206, 207 | open |
| 209 | `worker/lock-instance.js` | 3 | lockDO, TN_LOCK | 194, 233 | open |
| 210 | `worker/match-list.js` | 80 | snapshotAgeMs, rowOf, matchOf, servedList, matchNow, SERVED_KEY, KEYS, num and 6 more | 176, 181, 198, 222 | open |
| 211 | `worker/push-01.js` | 89 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 11 more | 212, 214 | open |
| 212 | `worker/push-02.js` | 100 | pushSendAll, pushSettledMessage, pushSettled, pushOut, pushRetry, pushCleanSub, pushRenew, pushRoute and 2 more | 211, 214 | open |
| 213 | `worker/push-03.js` | 8 | pushItemOf | 214 | open |
| 214 | `worker/push.js` | 5 |  | 211, 212, 213, 233 | open |
| 215 | `worker/registry-01.js` | 91 | hashOf, buildIdentityRegistry, identityCounts, edition, EVIDENCE_FLAGS, EVIDENCE_RETENTION_DAYS, srId, pidOf and 3 more | 216, 217, 221 | open |
| 216 | `worker/registry-02.js` | 40 | buildTournamentRegistry, tournamentCounts | 188, 215, 217 | open |
| 217 | `worker/registry.js` | 4 |  | 182, 196, 215, 216 | open |
| 218 | `worker/results-01.js` | 91 | normName, nameKey, genderOf, compactEvent, finalOf, actualOf, scoreOf, gradeOf and 13 more | 219, 220, 221 | open |
| 219 | `worker/results-02.js` | 83 | gamesLeft, settleRetiredRow, mtbPossibleOf, settleFromRow, ledgerResultOf, historyRow, STATIC_MTB_CATS | 218, 221 | open |
| 220 | `worker/results-03.js` | 45 | catStats, fitRatings, shardOf | 218, 221 | open |
| 221 | `worker/results.js` | 5 |  | 189, 215, 218, 219, 220, 231, 238, 261, 263, 277 | open |
| 222 | `worker/sb-lines.js` 🔒 | 189 | lineSane, leagueBlockReason, parseSpec, outcomeOf, sideOf, mapMarket, pickMain, compactSbEvent and 29 more | 175, 182, 210, 230, 263, 277 | open |
| 223 | `worker/serve.js` 🔒 | 84 | wonOf, parseDetails, fetchDetails, groundOfInfo, fetchGround, serveStats, GISMO, SERVE_FIELDS and 3 more | 232 | open |
| 224 | `worker/shadow-core-01.js` | 92 | leagueGroup, serveSideCore, serveCore, num, clamp, SHADOW_FLAGS, LIVE_FLAGS, SHADOW_CONST and 2 more | 153, 225, 226, 227, 228 | open |
| 225 | `worker/shadow-core-02.js` | 83 | bridgePrior, asPlayer, repairedRating, priorsLoader, calibrationFit, RATING_SHADOW, llOf, noPush | 153, 224, 226, 228 | open |
| 226 | `worker/shadow-core-03.js` | 102 | cellStats, promotionJudge | 153, 182, 224, 225, 228 | open |
| 227 | `worker/shadow-core-04.js` | 15 | applyPromotion | 224, 228 | open |
| 228 | `worker/shadow-core.js` | 6 |  | 205, 206, 207, 224, 225, 226, 227 | open |
| 229 | `worker/shards.js` | 69 | dayKeys, readRange, writeRows, migrateLegacy, pruneShards, purgeRows, DAY, dayOf and 3 more | 196, 232 | open |
| 230 | `worker/sporty.js` 🔒 | 117 | refreshSnapshot, loadSnapshotText, loadSnapshot, cleanSelections, bookReason, bookSelections, edgeGetText, edgePutText and 6 more | 175, 199, 222, 232 | open |
| 231 | `worker/sr.js` 🔒 | 60 | srMatch, srSets, srRowOf, srLiveEvent, GISMO, CACHE, told, ENDED and 3 more | 221 | open |
| 232 | `worker/store.js` | 48 | hasStore, getJson, putJson, update, list, remove, PREFIX | 223, 229, 230, 257 | open |
| 233 | `worker/tennis-worker.js` | 84 | json, ownPagesOnly, appMirrorRoute, BUILD, CORS, OWN_PAGE, engine, APP_MIRROR_ORIGIN and 1 more | 181, 199, 202, 209, 214, 234 | open |
| 234 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 233 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 235 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |
| 236 | `sw.js` | 4 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 237 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 243 | open |
| 238 | `tools/backtest-core.mjs` | 78 | plain, start, walk, replay, lines, MARKETS, surf, knownAt and 7 more | 153, 174, 221, 239, 240, 265, 266, 267, 268, 269 | open |
| 239 | `tools/backtest-job.mjs` | 35 | shuffled, work, beats, run, r4, ALL | 174, 238, 264, 265, 274, 277, 287 | open |
| 240 | `tools/body-core.mjs` | 27 | bodies, fit, judge, through, FACTS, dot, stepOf | 238, 241 | open |
| 241 | `tools/body-job.mjs` | 11 | run, KEY, numbers | 240, 264, 265, 277, 287 | open |
| 242 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 264, 288, 290 | open |
| 243 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 237, 287, 288, 290, 291, 292, 293, 294 | open |
| 244 | `tools/cf-usage.py` | 99 |  | 289, 293 | open |
| 245 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 246 | open |
| 246 | `tools/clock.mjs` | 23 | late, main | 245, 290, 293 | open |
| 247 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 29, 46, 56, 63, 106, 160, 162, 173 | open |
| 248 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 262 | open |
| 249 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 293 | open |
| 250 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 262 | open |
| 251 | `tools/kinds-job.mjs` | 16 | tally, kindOf | 201, 255, 264, 287 | open |
| 252 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 180, 287 | open |
| 253 | `tools/lines-core-01.mjs` | 101 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 12 more | 201, 254, 255 | open |
| 254 | `tools/lines-core-02.mjs` | 62 | loadDay, gameAt, addLines, foldPiece, coverage, pieceCount, countPiece, ENDED | 181, 201, 253, 255 | open |
| 255 | `tools/lines-core.mjs` | 4 |  | 251, 253, 254, 256, 270 | open |
| 256 | `tools/lines-job.mjs` | 52 | trouble, readScores, main, HOUR, scoreDays | 181, 201, 255, 257, 264, 287, 290 | open |
| 257 | `tools/lines-names.mjs` | 8 | sportyHealth | 175, 232, 256 | open |
| 258 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 259 | `tools/locked-notes.mjs` | 63 | check, markdown, ROOT, at, load, bare, bareOf | 285 | open |
| 260 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 262 | open |
| 261 | `tools/own-core.mjs` | 26 | finalFor, firstWon, betsOf, tally, AB, numberOf, onLine, free and 1 more | 221, 262, 270, 271, 277, 286 | open |
| 262 | `tools/own-job.mjs` | 32 | honestBets, runOwn, F, MARKET, group | 174, 181, 201, 248, 250, 260, 261, 264, 265, 277 | open |
| 263 | `tools/pool-fit.mjs` | 79 | poolRowOf, mergePool, fitPool, surfaceOf, gamesOf, loadOf, fitFatigue, POOL_KEEP_DAYS and 4 more | 153, 221, 222 | open |
| 264 | `tools/r2-store.mjs` | 26 | openStore | 239, 241, 242, 251, 256, 262, 266, 267, 268, 269 | open |
| 265 | `tools/ratings-core.mjs` | 44 | expected, follow, handOut, through, RATING, kind, prepare | 174, 238, 239, 241, 262, 266, 267, 268, 269, 270 | open |
| 266 | `tools/ratings-duel.mjs` | 31 | losses, duel, FROM, GROUPS | 238, 264, 265, 277, 286, 287 | open |
| 267 | `tools/ratings-fit.mjs` | 29 | score, FROM | 238, 264, 265, 277, 286, 287 | open |
| 268 | `tools/ratings-job.mjs` | 24 | runRate, FORM, pastOf, realOf, beside | 174, 238, 264, 265, 274, 277, 287 | open |
| 269 | `tools/ratings-look.mjs` | 34 | wide, solve, look, FROM, low, WAYS, keep | 174, 238, 264, 265, 277, 286, 287 | open |
| 270 | `tools/real-core.mjs` | 54 | linesOf, meetings, formOf, replayLines, verdict, follows, winners, money and 9 more | 165, 174, 238, 255, 261, 265, 271, 286 | open |
| 271 | `tools/real-job.mjs` | 27 | shuffled, newerOf, runReal, F, stepOf, seenOf | 174, 201, 238, 261, 264, 265, 270, 277, 287 | open |
| 272 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 264, 287 | open |
| 273 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 283 | open |
| 274 | `tools/scoreboard.mjs` | 48 | addCells, scoreboard, readCells, call, bendOf, z, newCells, STEPS and 4 more | 238, 239, 268 | open |
| 275 | `tools/season-check.mjs` | 38 | samePerson, firstFits, espnMatches, hold, run, plainName, initialsOf, fits and 3 more | 264, 277, 287 | open |
| 276 | `tools/season-fill.mjs` | 43 | daysToAsk, playersToRead, runFill, maxOf, minutesOf, arg, FIRST_DAYS | 264, 277, 287 | open |
| 277 | `tools/season-store.mjs` | 86 | source, surfaceOf, packTour, packMatch, readPlayer, readDay, openSeasons, TS_PREFIX and 5 more | 201, 221, 222, 238, 239, 241, 261, 262, 266, 267 | open |
| 278 | `tools/settings-core-01.mjs` | 101 | solve, fit, miss2, walk, row, sums, choose, holds and 17 more | 279, 280 | open |
| 279 | `tools/settings-core-02.mjs` | 61 | rules, prove, shut, addTo, tellSettings, tellChoice, tellProof, tellRules and 4 more | 278, 280 | open |
| 280 | `tools/settings-core.mjs` | 4 |  | 278, 279, 282 | open |
| 281 | `tools/settings-job.mjs` | 16 | bring, PARTS, three, had, plan | 238, 265, 277, 282, 286, 287 | open |
| 282 | `tools/settings-run.mjs` | 24 | thread, main | 264, 280, 281 | open |
| 283 | `tools/shadow-run.js` | 138 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 6 more | 273, 293 | open |
| 284 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 293 | open |
| 285 | `tools/split-text.mjs` | 26 | readSplit, ROOT | 259 | open |
| 286 | `tools/tn-fast.mjs` | 50 | cell, put, table, mean, over, curve, setAt, setGames and 14 more | 153, 238, 261, 262, 265, 266, 267, 269, 270, 281 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 287 | `.github/workflows/backtest.yml` | 117 |  | 239, 241, 243, 251, 252, 256, 262, 266, 267, 268 | open |
| 288 | `.github/workflows/brain.yml` | 38 |  | 242, 243 | open |
| 289 | `.github/workflows/cf-usage.yml` | 24 |  | 244 | open |
| 290 | `.github/workflows/clock.yml` | 77 |  | 242, 243, 246, 256 | open |
| 291 | `.github/workflows/deploy-tennis-worker.yml` | 159 |  | 243 | open |
| 292 | `.github/workflows/locked-inputs.yml` | 19 |  | 243 | open |
| 293 | `.github/workflows/shadow-run.yml` | 95 |  | 243, 244, 246, 249, 283, 284 | open |
| 294 | `.github/workflows/tests.yml` | 162 |  | 243 | open |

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
