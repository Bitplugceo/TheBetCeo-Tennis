/* PART of index.html. */

/* the report page as it stands on the screen, for the copy; nothing on another page */
function reportText() { const el = isTrackerReportView() ? document.getElementById("trackerAnalyticsPanel") : null, said = el ? String(el.innerText || el.textContent || "").trim() : ""; return said ? "REPORT, " + new Date().toLocaleString() + "\n\n" + said + "\n\nPICKS\n" : ""; }
function trackerText() { return g_tracker.picks.map((p) => [Number(p.eventDate) > 0 && Number(p.eventDate) < 8e15 ? new Date(Number(p.eventDate)).toISOString() : "no start", TableView.shown(p.league), TableView.shown(p.homeTeam) + " v " + TableView.shown(p.awayTeam), TableView.shown(p.market), isFiniteVal(p.line) ? p.line : "NaN", TableView.shown(p.pick), TableView.shown(p.grade), p.resultStatus, isFiniteVal(p.actual) ? p.actual : "NaN"].join(" | ")).join("\n"); }
function copyText(t) { const fb = () => { let ok = false; try { const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); try { ta.select(); ok = document.execCommand("copy"); } finally { ta.remove(); } if (!ok) alert("Copy is blocked in this browser."); } catch (_e) { alert("Copy is blocked in this browser."); } return ok; }; try { return navigator.clipboard.writeText(t).then(() => true, fb); } catch (_e) { return Promise.resolve(fb()); } }
/* a copy button says for a moment whether it worked */
function copySaid(id, ok) { const b = document.getElementById(id); if (!b) return; const old = b.dataset.label || (b.dataset.label = b.textContent); b.textContent = ok ? "✅" : "❌"; setTimeout(() => { b.textContent = old; }, 1800); }

function boot() {
  makeSectionsCollapsible();
  renderLeagueOptions(); refreshLeagues();
  document.querySelectorAll(".section").forEach((s) => { s.classList.add("collapsed"); });
  const ls = document.getElementById("leagueSelect"); ls.value = "";
  ls.addEventListener("change", onLeagueChange);
  document.getElementById("fixtureSection").style.display = "none";
  accordionOpen("leagueSection"); tnSyncFetchBtn();
  const day0 = g_fxSeq; refreshLeagues().then(() => { if (!curLeague() && g_fxSeq === day0 /* no day was chosen meanwhile */) loadFixtures(0); }).catch(() => {});
  document.getElementById("fixturesTodayBtn").addEventListener("click", () => loadFixtures(0));
  document.getElementById("fixturesTomorrowBtn").addEventListener("click", () => loadFixtures(1));
  document.getElementById("fixtureSelect").addEventListener("change", onFixtureSelect);
  ["teamAName", "teamBName"].forEach((id) => document.getElementById(id).addEventListener("input", () => { window.__tnMatchGen = (window.__tnMatchGen || 0) + 1; if (/spinner/.test(document.getElementById("fetchStatus").innerHTML)) setStatusHTML(""); /* the reading for the old names is over */
    if (AppState.fixture) {
      TN_V2_MARKETS.forEach((m) => setVal(m.line, "")); AppState.lineMeta = {}; TN_V2_MARKETS.forEach((m) => tnV2SetSrc(m.k));
      setStatus("marketAutoStatus", "Lines cleared: the player names were changed after the match was chosen."); }
    if (AppState.fixture || AppState.lastFetch || AppState.hist) { ["a", "b"].forEach((s) => PLAYER_FIELDS.forEach((f) => setVal(s + f, ""))); const t = document.getElementById("results"); if (t) { t.style.display = "none"; t.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>"; } } /* nothing of the old match stays under the new name */
    AppState.fixture = null; AppState.hist = null; AppState.histFull = null; AppState.serve = null; AppState.h2h = null; AppState.ratings = null; AppState.eloS = null; AppState.lastFetch = null; AppState.historyContext = null; AppState.fetchNotes = []; AppState.sportyEvent = null; AppState.autoLines = {}; if (typeof tnRenderFetchNotes === "function") tnRenderFetchNotes([], "ok"); tnSyncFetchBtn(); }));
  document.getElementById("fetchBtn").addEventListener("click", fetchStats);
  document.getElementById("runBtn").addEventListener("click", async () => { try { const _f = AppState.fixture; if (tnStartedNow(_f)) await tnConfirmStart(_f); if (AppState.fixture !== _f) return; await tnRunPressed(); } catch (e) { addIssue("runEngine crashed: " + e.message); engineDebug("runEngine crash", { e: e.stack }); } });
  document.getElementById("clearBtn").addEventListener("click", () => { ls.value = ""; ls.dispatchEvent(new Event("change")); tnFreshRestore(); setEngineAlert(false); g_issues.length = 0; accordionOpen("leagueSection"); });
  document.getElementById("inputsCopyBtn").addEventListener("click", () => { const o = {}; document.querySelectorAll(".wrapper input").forEach((el) => { if (el.id) o[el.id] = el.type === "checkbox" ? el.checked : el.value; }); o.league = ls.value; o.bestOf = AppState.bo; copyText(JSON.stringify(o)).then((ok) => copySaid("inputsCopyBtn", ok)); });
  tnFreshCapture();
  trackerLoad();
  try { AFDB.log("BOOT", "TRACKER", "Tracked-picks subsystem ready", { savedPicks: g_tracker.picks.length, build: TN_BUILD }); } catch (_e) {}
  tnIdbHydrate(); try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (_e) {}
  const modal = document.getElementById("trackerModal");
  let _tnScrollY = 0, _tnHk = null;
  let opener = null;
  const openT = () => { opener = document.activeElement; g_trackerView = "picks"; window.__tnRenderLimit = 50; renderTracker(); modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); try { document.getElementById("trackerCloseBtn").focus({ preventScroll: true }); } catch (_f) {}
    if (!document.body.classList.contains("tracker-open")) { _tnScrollY = window.scrollY || window.pageYOffset || 0; document.body.classList.add("tracker-open"); document.body.style.top = `-${_tnScrollY}px`; }
    clearInterval(_tnHk); _tnHk = setInterval(() => { if (isTrackerPicksView()) renderTracker(); }, 60000);
    pullWorkerPicks().then(() => autoSettle()); scheduleLiveClockPoll(0); };
  const closeT = () => { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); clearInterval(_tnHk); _tnHk = null;
    if (document.body.classList.contains("tracker-open")) { document.body.classList.remove("tracker-open"); document.body.style.top = ""; window.scrollTo(0, _tnScrollY); }
    const from = opener, goBack = () => { try { if (from && document.contains(from) && (document.activeElement === document.body || modal.contains(document.activeElement)) && !modal.classList.contains("open")) from.focus({ preventScroll: true }); } catch (_f) {} }; opener = null; goBack(); setTimeout(goBack, 200); /* the page behind comes back a moment later */ };
  document.getElementById("trackerToggleBtn").addEventListener("click", openT);
  document.getElementById("trackerCloseBtn").addEventListener("click", closeT);
  window.__tnOpenTracker = openT;
  const _th = document.getElementById("trackerHeadTitle"); if (_th) _th.addEventListener("click", () => { if (!isTrackerPicksView()) setTrackerModalView("picks"); });
  const toggleView = (v) => setTrackerModalView(g_trackerView === v ? "picks" : v);
  window.toggleTrackerHealthView = () => toggleView("health");
  document.getElementById("trackerConfigBtn").addEventListener("click", () => toggleView("config"));
  const raidBtn = document.getElementById("trackerMilitaryRaidBtn");
  let raidTap = 0; raidBtn.addEventListener("click", () => { clearTimeout(raidTap); raidTap = setTimeout(() => triggerTrackerMilitaryRaid(), 300); }); /* a double tap is not a raid */
  raidBtn.addEventListener("dblclick", (e) => { e.stopImmediatePropagation(); clearTimeout(raidTap); setTrackerModalView(g_trackerView === "debug" ? "report" : "debug"); });
  window.triggerTrackerMilitaryRaid = triggerTrackerMilitaryRaid;
  document.getElementById("trackerCopyDataBtn").addEventListener("click", () => copyText(g_trackerView === "config" ? tnV2LearningPageText() : reportText() + trackerText()).then((ok) => copySaid("trackerCopyDataBtn", ok)));
  let delSig = ""; const conf = document.getElementById("trackerDeleteConfirm");
  const closeConf = () => { conf.classList.remove("open"); conf.setAttribute("aria-hidden", "true"); delSig = ""; };
  document.getElementById("trackedPicksBody").addEventListener("click", (e) => {
    if (e.target.closest("[data-load-more]")) { window.__tnRenderLimit = (window.__tnRenderLimit || 50) + 50; renderTracker(); return; }
    const t = e.target.closest(".tracker-disp-toggle,[data-manual-settle],.tracker-custom-settle-btn,.tracker-settled-edit-btn,.tracker-delete-pick-btn"); if (!t) return;
    const sig = tnDec(t.getAttribute("data-sig")); if (!sig) return;
    if (t.classList.contains("tracker-disp-toggle")) { window.__tnOpenSettle[sig] = true; const act = document.getElementById("act-" + t.dataset.pid); if (act) { act.style.display = "flex"; t.style.display = "none"; } return; }
    const p = tnFindPick(sig); if (!p) { renderTracker(); return; }
    if (t.dataset.manualSettle) { delete window.__tnOpenSettle[sig]; openManualSettle(p, t.dataset.manualSettle); return; }
    if (t.classList.contains("tracker-custom-settle-btn") || t.classList.contains("tracker-settled-edit-btn")) { delete window.__tnOpenSettle[sig]; openManualSettle(p); return; }
    if (t.classList.contains("tracker-delete-pick-btn")) { delSig = sig; document.getElementById("trackerDeleteConfirmText").textContent = `Are you sure you want to permanently delete "${p.pick || "this pick"}" for ${p.homeTeam || "A"} vs ${p.awayTeam || "B"}?`; conf.classList.add("open"); conf.setAttribute("aria-hidden", "false"); }
  });
  document.getElementById("trackerDeleteCancelBtn").addEventListener("click", closeConf);
  document.getElementById("trackerDeleteOkBtn").addEventListener("click", () => { const sig = delSig; closeConf(); if (sig) tnDeletePick(sig); });
  renderTracker();
  setInterval(() => document.hidden ? null : pullWorkerPicks().then(() => autoSettle()).then(() => syncPicksToWorker()), 5 * 60000); TableView.asking(() => { renderTracker(); if (window.__rvRepaint) window.__rvRepaint(); }); pullWorkerPicks().then(() => { if (g_tnPersist.pull && g_tnPersist.pull.ok === false) TableView.answered(false); else TableView.answeredAfter(true, autoSettle()); return syncPicksToWorker(); });
  scheduleLiveClockPoll(0);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && g_tracker.picks.some((p) => p.resultStatus === "pending")) scheduleLiveClockPoll(0); });
  const tnResync = () => { try { trackerLoad(); renderTracker(); } catch (_e) {} };
  window.addEventListener("storage", (e) => { if (e.key === null || e.key === TRACKER_KEY || e.key === TN_TOMB_KEY || e.key === TN_TRACKER_BAK_KEY) tnResync(); });
  window.addEventListener("pageshow", (e) => { tnResync(); if (e && e.persisted) pullWorkerPicks().then(() => autoSettle()); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { trackerSave(); tnIdbFlush(); tnSendDeleted().catch(() => {}); } else { tnResync(); pullWorkerPicks().then(() => autoSettle()); } });
  window.addEventListener("pagehide", () => { try { trackerSave(); } catch (_e) {} tnIdbFlush(); tnSendDeleted().catch(() => {}); });
  window.__BETCEO_ENGINE_BOOT_SEEN = true;
  window.TN = { clearInputs, runEngine, fetchStats, fetchLines, loadFixtures, AppState, TN_LEAGUES, TN_CONFIG, loadPlayerHistory, g_tracker: () => g_tracker, pullWorkerPicks, g_liveGameStatus, pollLiveGameClocks, renderTracker, triggerTrackerMilitaryRaid, tnDeletePick, tnTombs: () => g_tnTomb, tnSortTracked, tnPickVisible };
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
