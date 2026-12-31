# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

297 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `worker/backend.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 335 | #time-limit-v1, #engine-one-rule-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #look-css, #look-js, #tn-critical-lock and 22 more | 95, 99, 155, 158, 163, 164, 168, 175, 176, 250 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 161, 250 | open |
| 3 | `parts/01-start/02-boot-errors-02.js` | 24 |  | 4, 49 | open |
| 4 | `parts/01-start/02-boot-errors.js` | 94 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, fetch | 3, 95, 164, 175 | open |
| 5 | `parts/01-start/03-boot.js` | 84 | reportText, trackerText, copyText, copySaid, boot, __tnMatchGen, __tnRenderLimit, __tnOpenTracker and 4 more | 10, 14, 42, 49, 50, 55, 58, 95, 100, 175 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 6 | `parts/03-leagues-and-teams/01-league-picker.js` | 67 | init, opts, letterOf, label, render, measure, jump, open and 4 more | 7, 14, 161, 163, 164, 173 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 7 | `parts/04-data-sources/01-fetch-json.js` 🔒 | 71 | renderLeagueOptions, refreshLeagues, fetchJson, tnSbSnapshot, g_leagueDay, _cache, gismo, sportyTN and 7 more | 5, 6, 9, 11, 12, 13, 14, 15, 16, 95 | open |
| 8 | `parts/04-data-sources/02-gismo-competition-meta-02.js` 🔒 | 43 | tnGismoCompetitionMeta, tnHistoryTargetContext, tnFilterRecentContext | 9, 10, 11, 12, 13, 95, 176 | open |
| 9 | `parts/04-data-sources/02-gismo-competition-meta.js` 🔒 | 101 | tnLinesRenewed, tnSbUnpackLine, tnSbEvent, tnSbLines, tnSbLeagueName, tnBookOf, tnSbPlayable, tnSbDay and 11 more | 7, 8, 11, 13, 14, 15, 25, 84, 95, 99 | open |
| 10 | `parts/04-data-sources/03-load-player-history-02.js` | 14 | setVal, setTag, fmtDT, fmtT, setStatusHTML, fetchSpin, fetchDone, marketStatus and 4 more | 5, 8, 9, 11, 12, 14, 15, 42, 43, 95 | open |
| 11 | `parts/04-data-sources/03-load-player-history.js` 🔒 | 98 | tnGismoEnrich, fromGismo, tnSameMatch, fromSporty, tnCountSets, partialScore, normName, tnNameKey and 4 more | 5, 7, 8, 9, 12, 13, 43, 58, 95, 159 | open |
| 12 | `parts/04-data-sources/04-fetch-stats.js` 🔒 | 84 | tnRenderFetchNotes, fetchStats, tnServeFetch, tnNextOf, tnPlayedSince, TN_FAST_MAX_AGE | 5, 7, 10, 11, 13, 25, 43, 95, 159, 163 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 13 | `parts/05-games-and-lines/01-load-fixtures-02.js` 🔒 | 34 | tnRequestRun, tnSyncFetchBtn, loadH2H | 5, 7, 8, 9, 10, 11, 12, 14, 95, 163 | open |
| 14 | `parts/05-games-and-lines/01-load-fixtures.js` 🔒 | 94 | onLeagueChange, tnOnLeagueChangeBody, watDayBounds, loadFixtures, tnStartedNow, tnConfirmStart, onFixtureSelect, tnTrackLoad and 10 more | 5, 7, 9, 10, 13, 42, 43, 45, 69, 95 | open |
| 15 | `parts/05-games-and-lines/02-v2-fetch-lines.js` 🔒 | 54 | tnV2FetchLines, tnShowLines, __bbSportyRaw | 7, 9, 10, 16, 21, 22, 24, 27, 36, 37 | open |
| 16 | `parts/05-games-and-lines/03-lines-now.js` 🔒 | 25 | tnWithLive, tnLinesNow, TN_LINES_OLD_MS, g_tnLive, __tnSbSnap | 7, 9, 14, 15, 95, 161 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 17 | `parts/06-form-and-meetings/01-v2-ledger-record.js` | 94 | tnV2LedgerLoad, tnV2LedgerKeep, tnV2Round, tnV2LedgerSave, tnV2LedgerRecord, tnV2LedgerSettle, tnV2SettleRound, tnV2LedgerReport and 8 more | 18, 21, 28, 29, 34, 36, 45, 62, 64, 65 | open |
| 18 | `parts/06-form-and-meetings/02-v2-ledger-sync.js` | 69 | tnResultText, tnV2SrcFilterHtml, tnSyncState, tnV2LedgerSync, g_tnV2LedgerSyncBusy, __tnTrkSrc, __tnV2LedgerSync | 17, 25, 54, 55, 64, 65, 90, 95, 97, 175 | open |
| 19 | `parts/06-form-and-meetings/03-last5-ui.js` | 27 | parseCount, badCount, updateLabels, updateAll, tnUpdateSampleCountLabels | 164 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 20 | `parts/08-engine/01-form-02.js` | 30 | tnV2ReadInputs, tnV2Confidence, tnV2ApplyCalib, tnGradeOf, TN_GRADE_CUTS | 10, 21, 22, 24, 34, 45, 51, 154 | open |
| 21 | `parts/08-engine/01-form.js` | 88 | tnV2Num, tnV2CatGender, tnV2Pool, tnV2Category, take, pull, of, TN_V2 and 8 more | 15, 20, 24, 25, 27, 28, 45, 64, 95, 176 | open |
| 22 | `parts/08-engine/02-v2-evaluate-02.js` | 98 | tnPriceRows, tnSideChance, tnAttachIntervals, tnIntervalLabel, tnAltListedRows | 10, 15, 20, 24, 34, 37, 44, 45, 173, 176 | open |
| 23 | `parts/08-engine/02-v2-evaluate-03.js` | 28 | tnV2HalfRows, tnSavedMap, tnSavedPut, tnSoon, TN_SAVED_KEY, g_tnSaved | 14, 24, 25, 26, 45, 51, 73, 95, 161 | open |
| 24 | `parts/08-engine/02-v2-evaluate.js` | 87 | tnV2Evaluate, tnV2LineText, tnHalfLine, tnMainLadder, tnHonestRows, tnReceipt, tnLineVerified, tnHalfSpec | 10, 15, 20, 21, 23, 25, 26, 45, 154, 176 | open |
| 25 | `parts/08-engine/03-saved-rows.js` | 98 | tnPullSaved, tnSavedOf, tnDqOf, tnSavedRows, tnH2HRequired, tnH2HFinal, tnH2HQualify, tnFormCheck and 7 more | 9, 12, 21, 23, 24, 26, 51, 61, 73, 95 | open |
| 26 | `parts/08-engine/04-min-edge-html.js` | 46 | tnTakeMinEdge, tnLoadMinEdge, tnLiveEdges, tnMinEdgeFor, tnEdgePts, tnEdgeBelow, tnMinEdgeHtml, tnV2ApplyRules and 5 more | 23, 24, 25, 29, 45, 51, 61, 64, 95, 97 | open |
| 27 | `parts/08-engine/05-v2-bind-inputs.js` | 42 | tnTypedLine, tnV2SetSrc, tnV2BindInputs, tnV2Actual, tnV2Grade | 5, 9, 10, 13, 15, 17, 21, 25, 42, 52 | open |
| 28 | `parts/08-engine/06-v2-calibration.js` | 79 | tnV2BlendWeights, tnV2FitPlatt, tnV2Calibration, tnV2UnderdogLean, tnV2Paired, TN_COIN_LL | 17, 21, 29, 45, 62, 64, 65, 154, 176 | open |
| 29 | `parts/08-engine/07-tn-v2-learn-css.js` | 51 | tnV2PickWindow, tnV2WinRow, tnV2WinTable, tnV2Group, tnV2Calib, tnV2ReportCards, TN_V2_LABEL, tnV2Esc and 5 more | 17, 21, 26, 28, 45, 63, 64, 65, 90, 175 | open |
| 30 | `parts/08-engine/08-shadow-core-02.js` | 11 | tnShadowCandidates, __tnContext | 21, 31, 32, 45 | open |
| 31 | `parts/08-engine/08-shadow-core.js` | 93 | tnServeCoreAgg, tnShadowServeCore, tnShadowBridgeRating, TN_SHADOW | 11, 12, 14, 17, 21, 30, 43, 44, 154, 176 | open |
| 32 | `parts/08-engine/09-shadow-context-02.js` | 94 | tnContextTerms, tnContextCandidates, tnApplyLiveContext | 30, 33, 35, 45, 95 | open |
| 33 | `parts/08-engine/09-shadow-context.js` | 84 | tnVenueFor, tnLeagueGroup, tnLiveFlags, tnCellDemoted, tnLiveSelect, tnWeatherFor, tnWeatherAgeMin, tnContextPrefetch and 3 more | 13, 32, 34, 36, 45, 95, 163 | open |
| 34 | `parts/08-engine/10-live-learn-02.js` | 104 | tnApplyCalibCell, tnApplyLiveCalibration, tnEvMargins, tnEvMarginFor, tnJointAdjust, tnMarginCache, tnCourtSpeedCache | 17, 20, 22, 33, 35, 36, 45, 77, 158, 161 | open |
| 35 | `parts/08-engine/10-live-learn-03.js` | 33 | tnCourtSpeedFor, tnCourtSpeedTermC, tnProfileInventory | 32, 34, 95 | open |
| 36 | `parts/08-engine/10-live-learn.js` | 81 | tnPowerDevig, tnMarketPrior, tnFitLogistic3, tnHierCalibration, tnHierCalibCache | 10, 15, 17, 33, 34, 158, 163, 175 | open |
| 37 | `parts/08-engine/11-sportybet-first.js` | 70 | catalogue, filterRows, guard, tnSportyFirstRows, TN_SPORTY_FIRST | 10, 15, 22, 45, 158, 161 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 38 | `parts/09-predict/01-page-league-section-02.html` | 68 | #marketSection, #mAutoTag, #marketAutoStatus, #marketCoreGrid, #tgMarketCell, #tgMarketLabel, #tgMarket, #tgSrc and 44 more | 175 | open |
| 39 | `parts/09-predict/01-page-league-section.html` | 64 | #leagueSection, #leagueSelect, #fixtureSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel, #fixtureSelect and 6 more | 175 | open |
| 40 | `parts/09-predict/02-page-b-xt-section-02.html` | 64 | #trackerModal, #trackerHeadTitle, #trackerStatusLabel, #trackerAutoParlayBtn, #trackerMilitaryRaidBtn, #trackerConfigBtn, #trackerCopyDataBtn, #engineHealthBatteryWrap and 3 more |  | open |
| 41 | `parts/09-predict/02-page-b-xt-section.html` | 80 | #bGWon, #bGLost, #bSWonAway, #bSLostAway, #bXtSection, #bXtTbLabel, #bXtTb, #bXtTot and 17 more | 163, 167 | open |
| 42 | `parts/09-predict/03-clear-inputs.js` | 62 | makeSectionsCollapsible, openSection, closeSection, accordionOpen, tnFreshCapture, tnFreshRestore, clearInputs, g_tnFresh and 2 more | 5, 10, 12, 14, 21, 27, 43, 95, 163, 175 | open |
| 43 | `parts/09-predict/04-fast-apply.js` 🔒 | 51 | tnGamesUsed, tnShowGames, tnFastIds, tnFastCapture, tnFastRows, tnFastUsable, tnFastApply, fetchLines and 2 more | 5, 7, 9, 10, 11, 12, 13, 14, 15, 95 | open |
| 44 | `parts/09-predict/05-v2-run-engine-02.js` | 74 | tnLockHistory, tnLockOldChoose, tnLockRankChoose, tnV2RenderRows, tnV2Explain | 10, 13, 14, 22, 31, 45, 49, 51, 88, 175 | open |
| 45 | `parts/09-predict/05-v2-run-engine.js` | 91 | tnV2RunEngine, TN_V2_SHORT, __tnGroup, __tnLastModel, __tnHeld | 14, 17, 20, 21, 22, 23, 33, 95, 154, 176 | open |
| 46 | `parts/09-predict/06-boxes-are-read-only.js` | 5 | go | 164 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 47 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 87 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #trackerDeleteConfirm, #trackerDeleteConfirmText and 16 more | 164, 250 | open |
| 48 | `parts/10-tracked-picks/02-restore-picks-02.js` | 39 | tnMergeInto, tnRestorePicks, tnTombReload, tnParseSnap, tnBadgeHtml, tnPaintBadge, tnVerifyIdb, tnVerifyDisk | 49, 50, 51, 52, 55, 95, 97, 98, 101, 158 | open |
| 49 | `parts/10-tracked-picks/02-restore-picks.js` | 84 | runEngine, tnBookSel, tnFinalPicks, tnPublishPicks, leanFix, tnTombSave, tnTombOut, tnSendDeleted and 23 more | 5, 44, 48, 50, 51, 52, 54, 55, 73, 95 | open |
| 50 | `parts/10-tracked-picks/03-tracker-save.js` | 67 | tnScheduleRetry, tnOpenIdb, tnIdbWriteNow, tnIdbSave, tnIdbFlush, tnIdbHydrate, trackerLoad, tnPruneOldPicks and 6 more | 5, 14, 48, 49, 51, 52, 53, 54, 95, 158 | open |
| 51 | `parts/10-tracked-picks/04-one-pick.js` | 62 | trackPicks, tnOnePick, g_tnPushBusy | 9, 25, 44, 49, 52, 54, 55, 95, 158, 161 | open |
| 52 | `parts/10-tracked-picks/05-sync-picks-to-worker.js` | 58 | syncPicksToWorker, actualOf, tnScoreOf, gradeActual, tnApplyWorkerRow, settlePick, gamesLeft, tnScoreOk and 1 more | 5, 27, 48, 49, 51, 54, 58, 60, 95, 96 | open |
| 53 | `parts/10-tracked-picks/06-poll-live-game-clocks-impl.js` | 30 | _pollLiveGameClocksImpl | 7, 49, 50, 55, 58, 95, 96 | open |
| 54 | `parts/10-tracked-picks/07-pull-worker-picks.js` | 35 | pullWorkerPicks | 5, 18, 21, 49, 50, 51, 52, 55, 58, 95 | open |
| 55 | `parts/10-tracked-picks/08-render-tracker.js` | 88 | configPageHtml, tnFindPick, tnPickLive, tnListGroup, tnStartMs, tnSortTracked, tnPickVisible, tnRowHtml and 9 more | 5, 18, 48, 49, 51, 58, 95, 100, 101, 175 | open |
| 56 | `parts/10-tracked-picks/09-tracker-fullscreen-02.js` | 48 | check, consider, queue, install, __v4Fullscreen | 57, 163, 164 | open |
| 57 | `parts/10-tracked-picks/09-tracker-fullscreen.js` | 101 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 11 more | 56, 163, 250 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 58 | `parts/11-settle-picks/01-auto-settle.js` | 101 | settleRetired, srFinal, applyFinal, tnFinalVoid, autoSettle, tnLiveClockText, _tickLiveClocks, startLiveClockTicker and 12 more | 5, 7, 9, 11, 52, 53, 55, 95, 96, 97 | open |
| 59 | `parts/11-settle-picks/02-manual-score-actual.js` | 39 | tnGamesCan, tnManualScoreActual | 60 | open |
| 60 | `parts/11-settle-picks/03-open-manual-settle.js` | 53 | tnValidateManualSettlement, openManualSettle | 5, 10, 49, 50, 52, 55, 59, 95, 161, 173 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 61 | `parts/12-learner/01-league-trust-html.js` | 61 | tnLoadLeagueTrust, tnTrustReady, tnHoldOver, tnTrustCame, tnLeaguePausedWhy, tnLeaguePauseRows, configLabHtml, tnLeagueTrustHtml and 1 more | 10, 25, 26, 29, 31, 49, 51, 64, 68, 95 | open |
| 62 | `parts/12-learner/02-learn-note.js` | 31 | tnLearnState, tnLearnLogLoad, tnMore, tnLearnNote, TN_LEARN_SNAP_KEY | 17, 28, 29, 45, 64, 95 | open |
| 63 | `parts/12-learner/03-past-rows.js` | 30 | tnV2ModelNames, tnV2LearnInfo, tnV2LearnInfoClose, tnPastRows, TN_V2_LEARN_INFO, g_tnInfoBack | 17, 21, 29, 64, 158, 161, 176 | open |
| 64 | `parts/12-learner/04-v2-learning-html.js` | 72 | tnV2LearningHtml | 17, 18, 21, 25, 26, 29, 62, 63, 65, 158 | open |
| 65 | `parts/12-learner/05-v2-upgrades-html.js` | 38 | tnV2UpgradesHtml, tnV2Names, tnV2LearningPageText, tnV2ExportLedger, tnV2LedgerHealth, tnV2SyncText | 5, 17, 18, 21, 28, 29, 64, 95, 99, 101 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 66 | `parts/14-auto-parlay/01-page-ap-modal.html` | 90 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more |  | open |
| 67 | `parts/14-auto-parlay/02-load-02.js` | 45 | gradeRank, usedLine, isFullPlay, strength, edgeMult, cmpPick, marketName, pickText and 1 more | 50, 71, 73, 86, 104, 156, 166, 169 | open |
| 68 | `parts/14-auto-parlay/02-load.js` | 95 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 10 more | 69, 70, 71, 73, 75, 76, 77, 81, 82, 84 | open |
| 69 | `parts/14-auto-parlay/03-predict-one-now-02.js` 🔒 | 50 | hasFixture, ensureFixtures, apToDay, discover, setErr, predictOne | 7, 9, 14, 68, 70, 71, 73, 75, 84, 86 | open |
| 70 | `parts/14-auto-parlay/03-predict-one-now-03.js` | 54 | predictOneNow, __bbFixtureFetchP, __lastRunFinalPicks, __lastRunFixtureMeta | 10, 21, 49, 61, 68, 69, 71, 72, 73, 93 | open |
| 71 | `parts/14-auto-parlay/03-predict-one-now.js` | 70 | bestOfGame, dirOfCand, leagueTier, candKey, pickLabel, marketLabel, sameSelection, fmtPct and 2 more | 9, 67, 68, 69, 70, 73, 76, 77, 79, 86 | open |
| 72 | `parts/14-auto-parlay/04-tracked-picks-for-02.js` 🔒 | 40 | acquireWake, releaseWake, fetchT, fetchEvent, ensureMarketLines | 7, 9, 10, 43, 70, 75, 78, 81, 86 | open |
| 73 | `parts/14-auto-parlay/04-tracked-picks-for.js` | 98 | finishGame, savedResultFor, trackedPicksFor, savedAtOf, apMoved, fillReady, fillSoon, pendingFor and 1 more | 9, 25, 49, 51, 67, 68, 70, 75, 84, 86 | open |
| 74 | `parts/14-auto-parlay/05-render-02.js` | 78 | counts, render, markSeg, lineOf | 68, 73, 76, 77, 174, 175 | open |
| 75 | `parts/14-auto-parlay/05-render.js` | 57 | sigOfEvent, sigChanged, recheckSaved, runLoop, pauseRun | 7, 9, 25, 68, 69, 71, 72, 73, 86, 161 | open |
| 76 | `parts/14-auto-parlay/06-render-all-games-02.js` | 80 | isLocked, row, makeSlipSnapshot, slipSnapshotKey, slipSel, renderBook | 68, 71, 73, 74, 77, 79, 81, 83, 86, 175 | open |
| 77 | `parts/14-auto-parlay/06-render-all-games.js` | 87 | renderAllGames, _moved, candidates, addCandidate, apHasBook, liveStatusRows | 34, 68, 71, 73, 74, 76, 158, 163, 174, 175 | open |
| 78 | `parts/14-auto-parlay/07-validate-legs-02.js` | 75 | bookBaseUrl, legName, usedAlready, bookIdOf, movedHtmlOf, skipHtmlOf, onceEach, preflightLegs and 9 more | 7, 24, 79, 80, 81, 82, 83, 85, 86, 173 | open |
| 79 | `parts/14-auto-parlay/07-validate-legs.js` | 46 | slipStats, parlayText, tnBookName, tnValidateLiveSelection, tnNameWarn | 11, 68, 71, 76, 78, 86, 89, 158, 161, 175 | open |
| 80 | `parts/14-auto-parlay/08-book-slip-now-02.js` | 54 | bkClean, bkLoad, codesLostHtml, bkSave, bkKeep, bkCut, bkAdd, bkReset and 4 more | 78, 81, 83, 85, 167, 175 | open |
| 81 | `parts/14-auto-parlay/08-book-slip-now.js` | 99 | bangCode, bangHtml, postBook, sortByKickoff, splitIsCorrect, legLine, bindCopyBox, bookSlip and 1 more | 68, 71, 76, 78, 80, 82, 85, 86, 161, 173 | open |
| 82 | `parts/14-auto-parlay/09-run-split-02.js` | 33 | runSplit | 68, 78, 81, 83, 85, 158, 161, 173 | open |
| 83 | `parts/14-auto-parlay/09-run-split.js` | 86 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 11 more | 76, 78, 80, 81, 82, 85, 87, 161, 175 | open |
| 84 | `parts/14-auto-parlay/10-run-random-02.js` | 84 | availableMap, leagueGameCount, probeAvailableLeagues, setLeague, openLeagues, closeLeagues, apLetter, readyCounts and 1 more | 7, 9, 25, 68, 69, 71, 73, 86, 87, 95 | open |
| 85 | `parts/14-auto-parlay/10-run-random.js` | 77 | runRandom, bindMulti, copyText, fallback | 78, 80, 81, 82, 83, 86, 99, 158, 161, 173 | open |
| 86 | `parts/14-auto-parlay/11-bind-02.js` | 44 | init, BBAutoParlay | 69, 71, 72, 73, 75, 76, 78, 79, 84, 87 | open |
| 87 | `parts/14-auto-parlay/11-bind.js` | 101 | clearAll, forgetAll, openPanel, closePanel, bind, setLegs, setDay, seg and 4 more | 68, 73, 83, 84, 86, 107, 163, 174, 175 | open |
| 88 | `parts/14-auto-parlay/12-lock-rank-02.js` | 46 | decide, choose, describe, LockRankV1 | 25, 44, 89, 101, 163, 166 | open |
| 89 | `parts/14-auto-parlay/12-lock-rank.js` | 101 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 4 more | 21, 79, 88, 144, 158, 159, 163, 169, 176 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 90 | `parts/15-results-and-reports/01-report-html.js` | 42 | reportHtml, _sevClass | 18, 29, 49, 55, 94, 95, 100, 101, 159, 175 | open |
| 91 | `parts/15-results-and-reports/02-results-by-match-1-02.js` | 53 | allRows, oneEach, build, put, render | 71, 92, 93, 163, 168, 175 | open |
| 92 | `parts/15-results-and-reports/02-results-by-match-1-03.js` | 53 | save, open, close, addButton, __rvRepaint, ResultsView, installResultsView | 5, 71, 91, 93, 94, 163, 175 | open |
| 93 | `parts/15-results-and-reports/02-results-by-match-1.js` | 56 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install | 68, 69, 70, 73, 91, 92, 163, 175 | open |
| 94 | `parts/15-results-and-reports/03-results-by-match-2.js` | 43 | actualText, winPct, rows | 49, 51, 55, 58, 71, 90, 92, 100, 101, 175 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 95 | `parts/16-debug/01-tn-data.js` | 95 | isFiniteVal, tnUsageFmt, tnUsageBadgeHtml, tnUsageRefresh, trackerDebug, engineDebug, withErrorBoundary, reportSoftFailure and 31 more | 5, 7, 9, 12, 14, 45, 49, 50, 58, 101 | open |
| 96 | `parts/16-debug/02-count-now.js` | 47 | finalizeEarly, tnCountNow, tnSettleLiveDecided | 21, 52, 53, 54, 58, 95, 157, 161, 175 | open |
| 97 | `parts/16-debug/03-trigger-tracker-military-raid.js` | 43 | tnLiveBlockHtml, raidLog, tnReconcileBuckets, tnPurgeZombieKeys, triggerTrackerMilitaryRaid | 17, 18, 25, 26, 48, 49, 50, 55, 58, 95 | open |
| 98 | `parts/16-debug/04-debug-panel-02.js` | 50 |  | 10, 21, 48, 49, 52, 58, 95, 99, 163 | open |
| 99 | `parts/16-debug/04-debug-panel.js` | 101 | log, clear, toggleFilter, copy, _render, open, close, runTestFetch and 2 more | 1, 9, 10, 49, 65, 85, 86, 95, 98, 176 | open |
| 100 | `parts/16-debug/05-update-tracker-insights-button.js` | 31 | syncTrackerModalView, updateTrackerInsightsButton, setTrackerModalView, _rec, _groupRows, _table, _card, g_trackerView and 10 more | 5, 29, 55, 90, 94, 95, 99, 163, 175 | open |
| 101 | `parts/16-debug/06-health-html.js` | 28 | debugHtml, healthHtml | 10, 48, 49, 50, 55, 65, 88, 90, 94, 95 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 102 | `parts/17-phone-app/01-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 164, 167, 175 | open |
| 103 | `parts/17-phone-app/02-app-notify-02.js` | 31 | appNotifyPanel | 99, 104, 158, 163, 175 | open |
| 104 | `parts/17-phone-app/02-app-notify.js` | 101 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 13 more | 49, 67, 71, 103, 161, 170, 173 | open |
| 105 | `parts/17-phone-app/03-app-fullbleed.js` | 32 | solid, bgOf, overlayAt, check, soon, start | 164 | open |
| 106 | `parts/17-phone-app/04-refresh-on-open-02.js` | 15 | __refreshOnOpen | 107 | open |
| 107 | `parts/17-phone-app/04-refresh-on-open.js` | 101 | touched, busy, held, offer, typing, reloadOnce, askWorker, check | 68, 87, 106, 161, 163, 167, 250 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 108 | `parts/18-look/01-engine-1-ffffff-dark-mode-02.css` | 85 |  | 175 | open |
| 109 | `parts/18-look/01-engine-1-ffffff-dark-mode-03.css` | 83 |  | 175 | open |
| 110 | `parts/18-look/01-engine-1-ffffff-dark-mode-04.css` | 87 |  | 175 | open |
| 111 | `parts/18-look/01-engine-1-ffffff-dark-mode.css` | 63 |  | 175 | open |
| 112 | `parts/18-look/02-engine-2-dark-mode-section-toggle-02.css` | 101 |  | 175 | open |
| 113 | `parts/18-look/02-engine-2-dark-mode-section-toggle-03.css` | 50 |  | 164, 175 | open |
| 114 | `parts/18-look/02-engine-2-dark-mode-section-toggle-04.css` | 62 |  | 175 | open |
| 115 | `parts/18-look/02-engine-2-dark-mode-section-toggle.css` | 100 |  | 175 | open |
| 116 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-02.css` | 66 |  | 175 | open |
| 117 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-03.css` | 94 |  | 173, 175 | open |
| 118 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table-04.css` | 93 |  | 164, 175, 250 | open |
| 119 | `parts/18-look/03-engine-3-edge-lab-tracked-picks-table.css` | 65 |  |  | open |
| 120 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card-02.css` | 74 |  | 164, 175 | open |
| 121 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card-03.css` | 61 |  |  | open |
| 122 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card-04.css` | 93 |  | 175 | open |
| 123 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card-05.css` | 23 |  | 175 | open |
| 124 | `parts/18-look/04-engine-4-engine-alert-manual-settle-card.css` | 63 |  | 164, 173, 175, 250 | open |
| 125 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-02.css` | 98 |  |  | open |
| 126 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-03.css` | 91 |  | 173 | open |
| 127 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye-04.css` | 32 |  |  | open |
| 128 | `parts/18-look/05-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 92 |  | 175 | open |
| 129 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-02.css` | 96 |  | 175 | open |
| 130 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-03.css` | 73 |  | 173 | open |
| 131 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel-04.css` | 68 |  | 173, 175 | open |
| 132 | `parts/18-look/06-engine-6-tracked-picks-table-tracker-panel.css` | 61 |  |  | open |
| 133 | `parts/18-look/07-theme.js` | 10 |  | 163, 175 | open |
| 134 | `parts/18-look/08-league-picker.css` | 18 |  | 173 | open |
| 135 | `parts/18-look/09-auto-parlay-02.css` | 97 |  | 175 | open |
| 136 | `parts/18-look/09-auto-parlay-03.css` | 100 |  | 173, 175 | open |
| 137 | `parts/18-look/09-auto-parlay.css` | 63 |  | 175 | open |
| 138 | `parts/18-look/10-copy-confirm.js` | 12 |  |  | open |
| 139 | `parts/18-look/11-tracker-fullscreen.css` | 30 |  | 175 | open |
| 140 | `parts/18-look/12-touch-area.css` | 27 |  | 163 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 141 | `parts/ORDER-worker-backend.js` | 12 |  | 151, 164 | open |
| 142 | `parts/19-server/01-sporty-route-02.js` | 17 | gismoRoute, pickValid | 144, 151 | open |
| 143 | `parts/19-server/01-sporty-route.js` | 101 | writeAllowed, snapEvents, groupTournaments, rowToSporty, sportyRoute, GISMO, DAY, FINALS_KEEP_DAYS and 4 more | 52, 95, 145, 147, 149, 150, 151, 154, 161, 163 | open |
| 144 | `parts/19-server/02-picks-route.js` | 94 | stripLedgerRow, purgeRemovedMarkets, migrateStores, dedupeSameBet, picksRoute, sameBet, PK, LG and 11 more | 89, 142, 146, 147, 150, 151, 158, 161, 167, 168 | open |
| 145 | `parts/19-server/03-store-rows-02.js` | 45 | storeRows, loadDays, daysAround | 95, 143, 147, 148, 161 | open |
| 146 | `parts/19-server/03-store-rows.js` | 71 | fastValid, fastPrune, fastRoute, ledgerRoute, predictionsRoute, FAST_MAX_AGE, fastKey, fastRows and 3 more | 144, 151, 153, 167, 173 | open |
| 147 | `parts/19-server/04-settle-stored.js` | 90 | settleTurn, settleStored, prunePlayers, oldFinalsKeys, finalFromResult, playedLine, trustRowsOfLedger, labRows and 10 more | 52, 143, 144, 145, 149, 150, 151, 163, 164, 167 | open |
| 148 | `parts/19-server/05-rebuild-derived-02.js` | 29 | watchAdd, watchDue, harvestTournament, harvest, dueAt, asObject | 145, 150, 151, 176 | open |
| 149 | `parts/19-server/05-rebuild-derived.js` | 74 | sameFormula, edgeRowsOfLedger, edgeLearnPass, edgeLearnGet, leagueTrustGet, rebuildDerived, snapshotDue, slotOf and 3 more | 52, 95, 143, 147, 150, 151, 154, 163, 167 | open |
| 150 | `parts/19-server/06-pool-route.js` | 83 | serveStep, cronPass, onePass, poolRoute, POOL_MAX_BYTES | 143, 144, 147, 148, 149, 151, 152, 153, 164, 175 | open |
| 151 | `parts/19-server/07-backend-route.js` | 94 | cleanFatigue, derived, cappedBody, backendRoute, BODY_MAX_BYTES | 141, 142, 143, 144, 146, 147, 149, 150, 152, 173 | open |
| 152 | `parts/19-server/08-evidence-pass-02.js` | 81 | evidencePass, evidenceReportRoute, weatherRoute | 150, 151, 153, 158, 161 | open |
| 153 | `parts/19-server/08-evidence-pass.js` | 59 | recordPredictionEvidence, registryStep, closingStep, EVIDENCE_DAY | 146, 150, 152, 161, 173 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 154 | `engine/tn-engine.js` | 363 | wide, bisect, getFormat, holdProb, holdFrom, pointFromHold, tbServerIsFirst, tiebreakProb and 29 more | 31, 176, 200, 210, 227, 228, 229, 241, 266, 289 | open |
| 155 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 64, 160, 161 | open |
| 156 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 25, 55, 67, 76, 158, 159 | open |
| 157 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 58, 96, 173 | open |
| 158 | `shared/edge-lab.js` | 150 | num, miss, pct, sgn, time, played, tally, clv and 30 more | 1, 7, 24, 29, 34, 50, 51, 64, 161, 163 | open |
| 159 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 11, 12, 21, 43, 70, 89, 90, 99, 156, 176 | open |
| 160 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 64, 155, 175, 176 | open |
| 161 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 2, 21, 51, 55, 73, 81, 143, 158, 167, 173 | open |
| 162 | `shared/look.css` | 87 |  | 173, 175 | open |
| 163 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 5, 12, 13, 91, 107, 158, 164, 165, 250 | open |
| 164 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 4, 5, 6, 10, 12, 14, 17, 163, 175 | open |
| 165 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 55, 76, 86, 161, 163 | open |
| 166 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 21, 25, 51, 64, 67, 68, 69, 73, 84, 273 | open |
| 167 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 17, 21, 25, 26, 41, 51, 55, 64, 76, 161 | open |
| 168 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 11, 24, 51, 55, 91, 97, 144, 151, 161 | open |
| 169 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 9, 22, 25, 67, 78, 89, 151 | open |
| 170 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 104, 161, 163 | open |
| 171 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 58, 97, 175 | open |
| 172 | `shared/slip-bangbet.js` | 76 | id, bare, lines, find, ask, pool, rowsForBook, keyOf and 2 more | 81, 158, 161, 173, 175 | open |
| 173 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 6, 22, 29, 52, 60, 78, 81, 151, 161, 175 | open |
| 174 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 34, 68, 74, 76, 77, 87, 158, 161, 163 | open |
| 175 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 1, 5, 18, 29, 42, 44, 55, 76, 83, 100 | open |
| 176 | `shared/tn-formula.js` | 225 | surfaceKey, category, calibrate, format, par, share, strength, serveSide and 32 more | 21, 154, 241, 242, 265, 268, 271, 272, 273, 274 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 177 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 225, 233, 260 | open |
| 178 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 183, 184, 213 | open |
| 179 | `worker/book-log.js` | 23 | bookEntry, bookNote, bookTell, KEEP, text | 275 | open |
| 180 | `worker/books-01.js` | 97 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, MIN and 14 more | 181, 182, 183, 184 | open |
| 181 | `worker/books-02.js` | 103 | round, store, booksMeta, booksNow, booksTick, booksLast, booksRead, booksHealth and 4 more | 180, 182, 183, 184 | open |
| 182 | `worker/books-03.js` | 29 | shadowPrice, shadowPrices, shadowTell | 180, 181, 183, 184 | open |
| 183 | `worker/books-sport.js` | 16 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 178, 180, 181, 182, 255 | open |
| 184 | `worker/books.js` | 5 |  | 178, 180, 181, 182, 213, 236, 257, 259, 265 | open |
| 185 | `worker/closing.js` | 79 | slotFor, closingRowsFor, closeOf, closingCounts, CLOSING_SLOTS, KEYS, price, missedRow | 210, 220, 225, 229 | open |
| 186 | `worker/config-lab.js` | 14 | configLab, LAB, range, ruleName |  | open |
| 187 | `worker/context-01.js` | 94 | venueFor, courtSpeedUpdate, metRequest, num, clamp, CONTEXT_FLAGS, CONTEXT_CANDIDATES, CONTEXT_CONST and 2 more | 188, 189, 190, 191 | open |
| 188 | `worker/context-02.js` | 70 | parseMetForecast, metCacheDecision, weatherTerm, histStats, haversineKm, DAY, feat | 187, 189, 190, 191 | open |
| 189 | `worker/context-03.js` | 98 | contextFeatures, truncationProbs, retirementGrade | 187, 188, 190, 191 | open |
| 190 | `worker/context-04.js` | 78 | contextCandidates, contextSummary, metFetch | 187, 188, 189, 191 | open |
| 191 | `worker/context.js` | 6 |  | 187, 188, 189, 190, 219 | open |
| 192 | `worker/edge-learn-01.js` | 99 | edgeRowsOfRecord, scoreAt, erfc, pairedGain, edgeGrid, tuneEdge, tuneAll, EDGE_RULES and 6 more | 193, 194, 224 | open |
| 193 | `worker/edge-learn-02.js` | 10 | edgePublic | 192, 194 | open |
| 194 | `worker/edge-learn.js` | 5 |  | 192, 193 | open |
| 195 | `worker/engine-lock-01.js` | 26 | sha256Hex, hmacHex, sameHex, shortText, callerOf, soundCount, TTL_MS, enc and 1 more | 196, 197 | open |
| 196 | `worker/engine-lock-02.js` | 96 | createEngineLock, key, makeToken, valid, route, gate | 195, 197 | open |
| 197 | `worker/engine-lock.js` | 4 |  | 195, 196, 212 | open |
| 198 | `worker/evidence-01.js` | 85 | fieldInventory, serveValueIds, coverageCounters, mergeCounters, blankCat, blankMarket, numOrNull, RECEIPT_WHY | 199, 200, 201 | open |
| 199 | `worker/evidence-02.js` | 97 | validateReceipt, predictionEvidenceRow, writeEvidenceRows, replayEvidence, dailyCoverageReport, pct | 198, 201, 220, 232 | open |
| 200 | `worker/evidence-03.js` | 32 | intervalCoverageCounters | 154, 198, 201 | open |
| 201 | `worker/evidence.js` | 5 |  | 198, 199, 200, 213 | open |
| 202 | `worker/gate.js` 🔒 | 168 | limitedAnswer, cleanState, gateMode, sbGate, gateStatus, _resetLocalGate, sbJson, GAP_MS and 14 more | 233, 236 | open |
| 203 | `worker/league-trust.js` | 72 | wilson, tally, leagueStats, evaluateLeagues, leaguePaused, LEAGUE_TRUST_RULES, R, r3 |  | open |
| 204 | `worker/lines-sport.js` | 16 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 205, 254, 256, 257, 259, 265, 274, 280 | open |
| 205 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 204, 236 | open |
| 206 | `worker/live-learn-01.js` | 88 | powerDevig, fitLogistic3, curveOf, num, clamp, sigm, logit, LIVE_LEARN_CONST | 207, 208, 209, 210, 211 | open |
| 207 | `worker/live-learn-02.js` | 97 | fitHierCalibration, applyCalibration, calibrationDemotions, learnEvMargins, evMarginFor | 206, 211 | open |
| 208 | `worker/live-learn-03.js` | 82 | leagueMonitor, normCdf, normInv, jointSlip, GRADE_RANK | 206, 209, 211, 231 | open |
| 209 | `worker/live-learn-04.js` | 93 | rankJointLegs, driftReport, rollbackFlag, storageBudget, courtSpeedTermC, profileInventory, PROFILE_FIELDS | 206, 208, 211, 231 | open |
| 210 | `worker/live-learn-05.js` | 56 | settledLearnRows | 154, 185, 206, 211, 231 | open |
| 211 | `worker/live-learn.js` | 7 |  | 206, 207, 208, 209, 210 | open |
| 212 | `worker/lock-instance.js` | 3 | lockDO, TN_LOCK | 197, 236 | open |
| 213 | `worker/match-list.js` | 91 | snapshotAgeMs, rowOf, matchOf, servedList, matchNow, SERVED_KEY, KEYS, num and 6 more | 178, 184, 201, 225 | open |
| 214 | `worker/push-01.js` | 89 | pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange, pushKeysOk and 11 more | 215, 217 | open |
| 215 | `worker/push-02.js` | 100 | pushSendAll, pushSettledMessage, pushSettled, pushOut, pushRetry, pushCleanSub, pushRenew, pushRoute and 2 more | 214, 217 | open |
| 216 | `worker/push-03.js` | 8 | pushItemOf | 217 | open |
| 217 | `worker/push.js` | 5 |  | 214, 215, 216, 236 | open |
| 218 | `worker/registry-01.js` | 91 | hashOf, buildIdentityRegistry, identityCounts, edition, EVIDENCE_FLAGS, EVIDENCE_RETENTION_DAYS, srId, pidOf and 3 more | 219, 220, 224 | open |
| 219 | `worker/registry-02.js` | 40 | buildTournamentRegistry, tournamentCounts | 191, 218, 220 | open |
| 220 | `worker/registry.js` | 4 |  | 185, 199, 218, 219 | open |
| 221 | `worker/results-01.js` | 91 | normName, nameKey, genderOf, compactEvent, finalOf, actualOf, scoreOf, gradeOf and 13 more | 222, 223, 224 | open |
| 222 | `worker/results-02.js` | 83 | gamesLeft, settleRetiredRow, mtbPossibleOf, settleFromRow, ledgerResultOf, historyRow, STATIC_MTB_CATS | 221, 224 | open |
| 223 | `worker/results-03.js` | 45 | catStats, fitRatings, shardOf | 221, 224 | open |
| 224 | `worker/results.js` | 5 |  | 192, 218, 221, 222, 223, 234, 241, 264, 266, 280 | open |
| 225 | `worker/sb-lines.js` 🔒 | 189 | lineSane, leagueBlockReason, parseSpec, outcomeOf, sideOf, mapMarket, pickMain, compactSbEvent and 29 more | 177, 185, 213, 233, 266, 280 | open |
| 226 | `worker/serve.js` 🔒 | 84 | wonOf, parseDetails, fetchDetails, groundOfInfo, fetchGround, serveStats, GISMO, SERVE_FIELDS and 3 more | 235 | open |
| 227 | `worker/shadow-core-01.js` | 92 | leagueGroup, serveSideCore, serveCore, num, clamp, SHADOW_FLAGS, LIVE_FLAGS, SHADOW_CONST and 2 more | 154, 228, 229, 230, 231 | open |
| 228 | `worker/shadow-core-02.js` | 83 | bridgePrior, asPlayer, repairedRating, priorsLoader, calibrationFit, RATING_SHADOW, llOf, noPush | 154, 227, 229, 231 | open |
| 229 | `worker/shadow-core-03.js` | 102 | cellStats, promotionJudge | 154, 185, 227, 228, 231 | open |
| 230 | `worker/shadow-core-04.js` | 15 | applyPromotion | 227, 231 | open |
| 231 | `worker/shadow-core.js` | 6 |  | 208, 209, 210, 227, 228, 229, 230 | open |
| 232 | `worker/shards.js` | 69 | dayKeys, readRange, writeRows, migrateLegacy, pruneShards, purgeRows, DAY, dayOf and 3 more | 199, 235 | open |
| 233 | `worker/sporty.js` 🔒 | 117 | refreshSnapshot, loadSnapshotText, loadSnapshot, cleanSelections, bookReason, bookSelections, edgeGetText, edgePutText and 6 more | 177, 202, 225, 235 | open |
| 234 | `worker/sr.js` 🔒 | 60 | srMatch, srSets, srRowOf, srLiveEvent, GISMO, CACHE, told, ENDED and 3 more | 224 | open |
| 235 | `worker/store.js` | 48 | hasStore, getJson, putJson, update, list, remove, PREFIX | 226, 232, 233, 260 | open |
| 236 | `worker/tennis-worker.js` | 84 | json, ownPagesOnly, appMirrorRoute, BUILD, CORS, OWN_PAGE, engine, APP_MIRROR_ORIGIN and 1 more | 184, 202, 205, 212, 217, 237 | open |
| 237 | `worker/usage.js` | 41 | readUsage, usageRoute, backgroundAllowed, USAGE_CACHE_S, FREE_DAILY, BACKGROUND_CAP | 236 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 238 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |
| 239 | `sw.js` | 4 |  |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 240 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 246 | open |
| 241 | `tools/backtest-core.mjs` | 78 | plain, start, walk, replay, lines, MARKETS, surf, knownAt and 7 more | 154, 176, 224, 242, 243, 268, 269, 270, 271, 272 | open |
| 242 | `tools/backtest-job.mjs` | 35 | shuffled, work, beats, run, r4, ALL | 176, 241, 267, 268, 277, 280, 290 | open |
| 243 | `tools/body-core.mjs` | 27 | bodies, fit, judge, through, FACTS, dot, stepOf | 241, 244 | open |
| 244 | `tools/body-job.mjs` | 11 | run, KEY, numbers | 243, 267, 268, 280, 290 | open |
| 245 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 267, 291, 293 | open |
| 246 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 240, 290, 291, 293, 294, 295, 296, 297 | open |
| 247 | `tools/cf-usage.py` | 99 |  | 292, 296 | open |
| 248 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 249 | open |
| 249 | `tools/clock.mjs` | 23 | late, main | 248, 293, 296 | open |
| 250 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 29, 47, 57, 64, 107, 161, 163, 175 | open |
| 251 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 265 | open |
| 252 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 296 | open |
| 253 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 265 | open |
| 254 | `tools/kinds-job.mjs` | 16 | tally, kindOf | 204, 258, 267, 290 | open |
| 255 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 183, 290 | open |
| 256 | `tools/lines-core-01.mjs` | 101 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 12 more | 204, 257, 258 | open |
| 257 | `tools/lines-core-02.mjs` | 62 | loadDay, gameAt, addLines, foldPiece, coverage, pieceCount, countPiece, ENDED | 184, 204, 256, 258 | open |
| 258 | `tools/lines-core.mjs` | 4 |  | 254, 256, 257, 259, 273 | open |
| 259 | `tools/lines-job.mjs` | 52 | trouble, readScores, main, HOUR, scoreDays | 184, 204, 258, 260, 267, 290, 293 | open |
| 260 | `tools/lines-names.mjs` | 8 | sportyHealth | 177, 235, 259 | open |
| 261 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 262 | `tools/locked-notes.mjs` | 63 | check, markdown, ROOT, at, load, bare, bareOf | 288 | open |
| 263 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 265 | open |
| 264 | `tools/own-core.mjs` | 26 | finalFor, firstWon, betsOf, tally, AB, numberOf, onLine, free and 1 more | 224, 265, 273, 274, 280, 289 | open |
| 265 | `tools/own-job.mjs` | 32 | honestBets, runOwn, F, MARKET, group | 176, 184, 204, 251, 253, 263, 264, 267, 268, 280 | open |
| 266 | `tools/pool-fit.mjs` | 79 | poolRowOf, mergePool, fitPool, surfaceOf, gamesOf, loadOf, fitFatigue, POOL_KEEP_DAYS and 4 more | 154, 224, 225 | open |
| 267 | `tools/r2-store.mjs` | 26 | openStore | 242, 244, 245, 254, 259, 265, 269, 270, 271, 272 | open |
| 268 | `tools/ratings-core.mjs` | 44 | expected, follow, handOut, through, RATING, kind, prepare | 176, 241, 242, 244, 265, 269, 270, 271, 272, 273 | open |
| 269 | `tools/ratings-duel.mjs` | 31 | losses, duel, FROM, GROUPS | 241, 267, 268, 280, 289, 290 | open |
| 270 | `tools/ratings-fit.mjs` | 29 | score, FROM | 241, 267, 268, 280, 289, 290 | open |
| 271 | `tools/ratings-job.mjs` | 24 | runRate, FORM, pastOf, realOf, beside | 176, 241, 267, 268, 277, 280, 290 | open |
| 272 | `tools/ratings-look.mjs` | 34 | wide, solve, look, FROM, low, WAYS, keep | 176, 241, 267, 268, 280, 289, 290 | open |
| 273 | `tools/real-core.mjs` | 54 | linesOf, meetings, formOf, replayLines, verdict, follows, winners, money and 9 more | 166, 176, 241, 258, 264, 268, 274, 289 | open |
| 274 | `tools/real-job.mjs` | 27 | shuffled, newerOf, runReal, F, stepOf, seenOf | 176, 204, 241, 264, 267, 268, 273, 280, 290 | open |
| 275 | `tools/room.mjs` | 26 | folderOf, folders, requests, run, DAY | 179, 267, 290 | open |
| 276 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 286 | open |
| 277 | `tools/scoreboard.mjs` | 48 | addCells, scoreboard, readCells, call, bendOf, z, newCells, STEPS and 4 more | 241, 242, 271 | open |
| 278 | `tools/season-check.mjs` | 38 | samePerson, firstFits, espnMatches, hold, run, plainName, initialsOf, fits and 3 more | 267, 280, 290 | open |
| 279 | `tools/season-fill.mjs` | 43 | daysToAsk, playersToRead, runFill, maxOf, minutesOf, arg, FIRST_DAYS | 267, 280, 290 | open |
| 280 | `tools/season-store.mjs` | 86 | source, surfaceOf, packTour, packMatch, readPlayer, readDay, openSeasons, TS_PREFIX and 5 more | 204, 224, 225, 241, 242, 244, 264, 265, 269, 270 | open |
| 281 | `tools/settings-core-01.mjs` | 101 | solve, fit, miss2, walk, row, sums, choose, holds and 17 more | 282, 283 | open |
| 282 | `tools/settings-core-02.mjs` | 61 | rules, prove, shut, addTo, tellSettings, tellChoice, tellProof, tellRules and 4 more | 281, 283 | open |
| 283 | `tools/settings-core.mjs` | 4 |  | 281, 282, 285 | open |
| 284 | `tools/settings-job.mjs` | 16 | bring, PARTS, three, had, plan | 241, 268, 280, 285, 289, 290 | open |
| 285 | `tools/settings-run.mjs` | 24 | thread, main | 267, 283, 284 | open |
| 286 | `tools/shadow-run.js` | 138 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 6 more | 276, 296 | open |
| 287 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 296 | open |
| 288 | `tools/split-text.mjs` | 26 | readSplit, ROOT | 262 | open |
| 289 | `tools/tn-fast.mjs` | 50 | cell, put, table, mean, over, curve, setAt, setGames and 14 more | 154, 241, 264, 265, 268, 269, 270, 272, 273, 284 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 290 | `.github/workflows/backtest.yml` | 117 |  | 242, 244, 246, 254, 255, 259, 265, 269, 270, 271 | open |
| 291 | `.github/workflows/brain.yml` | 38 |  | 245, 246 | open |
| 292 | `.github/workflows/cf-usage.yml` | 24 |  | 247 | open |
| 293 | `.github/workflows/clock.yml` | 77 |  | 245, 246, 249, 259 | open |
| 294 | `.github/workflows/deploy-tennis-worker.yml` | 159 |  | 246 | open |
| 295 | `.github/workflows/locked-inputs.yml` | 19 |  | 246 | open |
| 296 | `.github/workflows/shadow-run.yml` | 95 |  | 246, 247, 249, 252, 286, 287 | open |
| 297 | `.github/workflows/tests.yml` | 164 |  | 246 | open |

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
