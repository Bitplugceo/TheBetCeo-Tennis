/* PART of index.html. */

window.openEngineErrorDebug = function () { AFDB.open(); };

const AFDB = (function () {
  const LOG_LIMIT = 600; let _log = []; let _isOpen = false; let _currentLogLevel = "ALL";
  const LEVELS = { BOOT:{color:"#7aa6ff"}, NET:{color:"#4ea9ff"}, FETCH:{color:"#49d45f"}, FILL:{color:"#2aff9e"}, PICK:{color:"#d4af37"}, H2H:{color:"#c678dd"}, SUCCESS:{color:"#49d45f"}, WARN:{color:"#ffcf73"}, ERROR:{color:"#ff5c61"}, INFO:{color:"#aaa"}, ENGINE:{color:"#d4af37"}, TRACKER:{color:"#4ea9ff"}, VERDICT:{color:"#49d45f"} };
  const ICONS = { BOOT:"⚙️", NET:"🌐", FETCH:"📡", FILL:"✏️", PICK:"📌", H2H:"🔄", SUCCESS:"✅", WARN:"⚠️", ERROR:"❌", INFO:"ℹ️", ENGINE:"⚙️", TRACKER:"📊", VERDICT:"🏆" };
  const esc = (v) => escapeHtml(v == null ? "" : String(v));
  function log(level, section, msg, data) {
    const entry = { ts: new Date().toLocaleTimeString("en-US"), level: LEVELS[level] ? level : "INFO", section: section || "CORE", msg: String(msg || ""), data: data !== undefined ? data : null };
    _log.unshift(entry); if (_log.length > LOG_LIMIT) _log.length = LOG_LIMIT; if (_isOpen) _render();
  }
  function clear() { _log = []; _render(); }
  function toggleFilter() { const levels = ["ALL", "ERROR", "WARN"]; _currentLogLevel = levels[(levels.indexOf(_currentLogLevel) + 1) % levels.length]; _render(); }
  function copy(btnEl) {
    const visible = _currentLogLevel === "ALL" ? _log : _log.filter((e) => e.level === _currentLogLevel || (_currentLogLevel === "ERROR" && e.level === "VERDICT") || (_currentLogLevel === "WARN" && (e.level === "ERROR" || e.level === "VERDICT")));
    const text = visible.slice().reverse().map((e) => {
      let line = "[" + e.ts + "] [" + e.level + "] [" + e.section + "] " + e.msg;
      if (e.data !== null) { try { line += " | " + JSON.stringify(e.data); } catch (_e) { line += " | " + String(e.data); } }
      return line;
    }).join("\n\n");
    const finish = (ok) => {
      if (btnEl) { const old = "📋 Copy Log"; btnEl.innerHTML = ok ? "✅ COPIED!" : "❌ FAIL"; setTimeout(() => { if (btnEl) btnEl.innerHTML = old; }, 1500); }
      if (!ok) log("WARN", "AFDB", "Clipboard blocked — copy fallback failed; log remains visible in the panel.");
    };
    const fallback = () => {
      try {
        const ta = Object.assign(document.createElement("textarea"), { value: text, style: "position:fixed;opacity:0" });
        document.body.appendChild(ta); let ok = false; try { ta.select(); ok = document.execCommand("copy"); } finally { ta.remove(); } finish(ok === true);
      } catch (_e) { finish(false); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => finish(true)).catch(fallback);
    else fallback();
  }
  function _render() {
    const panel = document.getElementById("afdbPanel"); if (!panel) return;
    const visible = _log.filter((e) => _currentLogLevel === "ALL" || e.level === _currentLogLevel || (_currentLogLevel === "ERROR" && e.level === "VERDICT") || (_currentLogLevel === "WARN" && (e.level === "ERROR" || e.level === "VERDICT")));
    const logRows = visible.map((e) => {
      const d = LEVELS[e.level] || LEVELS.INFO, icon = ICONS[e.level] || "•"; let dataHtml = "";
      if (e.data !== null) { let data; try { data = typeof e.data === "object" ? JSON.stringify(e.data, null, 2) : String(e.data); } catch (_e) { data = String(e.data); }
        dataHtml = '<pre style="color:#888;font-size:9px;margin:4px 0 0;padding:6px;background:#070707;border-left:2px solid #222;white-space:pre-wrap;word-break:break-all;">' + esc(data) + "</pre>"; }
      return '<div style="padding:8px;border-bottom:1px solid #151515;"><div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;"><span style="color:#555;font-size:9px;min-width:65px;flex-shrink:0;">' + esc(e.ts) + '</span><span style="color:' + d.color + ';font-size:10px;font-weight:900;min-width:75px;flex-shrink:0;">' + icon + " " + esc(e.level) + '</span><span style="color:#777;font-size:9px;min-width:80px;flex-shrink:0;">[' + esc(e.section) + ']</span><span style="color:' + d.color + ';font-size:11px;font-weight:700;flex:1;white-space:pre-wrap;">' + esc(e.msg) + "</span></div>" + dataHtml + "</div>";
    }).join("");
    const headerBtns = '<button onclick="AFDB.copy(this)" style="background:#111;border:1px solid #333;color:#49d45f;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">📋 Copy Log</button><button onclick="AFDB.clear()" style="background:#111;border:1px solid #333;color:#ff5c61;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">🗑️ Clear</button><button onclick="typeof triggerTrackerMilitaryRaid === \'function\' ? triggerTrackerMilitaryRaid() : AFDB.runTestFetch()" style="background:#2a0608;border:1px solid #d91f26;color:#fff;padding:6px 12px;font-size:11px;font-weight:900;cursor:pointer;border-radius:4px;box-shadow:0 0 8px rgba(217,31,38,0.4);">🚨 MILITARY RAID</button><button onclick="window.openVisualReportFromDebug()" style="background:#111;border:1px solid #333;color:#d4af37;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">📊 Tracker Report</button><button onclick="AFDB.close()" style="background:#111;border:1px solid #555;color:#ccc;padding:6px 12px;font-size:11px;font-weight:900;cursor:pointer;border-radius:4px;">✕ Close</button>';
    const emptyMsg = _log.length ? "No entries at this level." : "No log entries yet. Run a fetch.";
    const wasAt = panel.children[1] ? panel.children[1].scrollTop : 0, wasHigh = panel.children[1] ? panel.children[1].scrollHeight : 0;
    panel.innerHTML = '<div style="background:#080808;border-bottom:1px solid #222;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex-shrink:0;position:relative;">' + tnUsageBadgeHtml() + '<div style="display:flex;align-items:center;gap:6px;"><button type="button" id="appNotifyBtn" title="Notifications" aria-label="Notifications" onclick="window.appNotifyPanel&&window.appNotifyPanel()" style="background:none;border:0;font-size:18px;padding:0 2px;cursor:pointer;line-height:1;">\ud83d\udd14</button><div style="color:#d4af37;font-size:14px;font-weight:900;letter-spacing:1px;">🔬 AUTO-FETCH DEBUG BRAIN (TENNIS)</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;">' + headerBtns + '</div></div>' +
      '<div style="display:flex;flex-direction:column;flex:1;overflow-y:auto;background:#0a0a0a;"><div style="flex:1;"><div style="padding:10px 12px;background:#111;color:#d4af37;font-size:11px;font-weight:900;text-transform:uppercase;position:sticky;top:0;z-index:10;border-bottom:1px solid #222;display:flex;justify-content:space-between;align-items:center;"><span>📡 FETCH &amp; ENGINE LOGS</span><button onclick="AFDB.toggleFilter()" style="background:none;border:none;color:#4ea9ff;font-size:14px;font-weight:bold;cursor:pointer;">🎯 LEVEL: ' + esc(_currentLogLevel) + '</button></div><div style="padding-bottom:15px;">' + (logRows || '<div style="color:#555;font-size:12px;text-align:center;padding:30px;font-weight:bold;">' + emptyMsg + '</div>') + '</div></div></div>';
    if (wasAt && panel.children[1]) panel.children[1].scrollTop = wasAt + Math.max(0, panel.children[1].scrollHeight - wasHigh); /* new lines come in at the top: the line that is being read stays in its place */
  }
  function open() { _isOpen = true; const ov = document.getElementById("afdbOverlay"); if (ov) { ov.style.display = "flex"; _render(); } tnUsageRefresh(); }
  function close() { _isOpen = false; const ov = document.getElementById("afdbOverlay"); if (ov) ov.style.display = "none"; }
  async function runTestFetch() {
    let suspects = 0, warnings = 0;
    const issue = (level, section, message, data) => { log(level, section, message, data); if (level === "ERROR") suspects++; else if (level === "WARN") warnings++; };
    const picks = g_tracker && Array.isArray(g_tracker.picks) ? g_tracker.picks : [];
    const now = Date.now();

    if (!TN_CONFIG || TN_CONFIG.lastN !== 10 || TN_CONFIG.minGames !== 7) issue("ERROR", "CONFIG", "Tennis recent-form configuration is not last-10 / minimum-7.", { lastN: TN_CONFIG && TN_CONFIG.lastN, minGames: TN_CONFIG && TN_CONFIG.minGames });

    const inputIds = ["aGWon", "aGLost", "bGWon", "bGLost", "aSWonHome", "aSLostHome", "bSWonAway", "bSLostAway", "aXtTot", "bXtTot"];
    inputIds.forEach((id) => {
      const el = document.getElementById(id); if (!el) return;
      const raw = String(el.value || "").trim(); if (!raw) return;
      const parts = raw.split(/[ ,]+/).filter(Boolean);
      if (parts.length > 10) issue("ERROR", "UI INPUT", id + " exceeds the ten-match input limit.", { count: parts.length });
      if (parts.some((x) => !/^\d+(?:\.\d+)?$/.test(x))) issue("ERROR", "UI INPUT", "Invalid numeric entry in " + id + ".", { value: raw });
    });

    const H = AppState && AppState.hist, ctx = AppState && AppState.historyContext;
    if (!H || !Array.isArray(H.A) || !Array.isArray(H.B)) log("INFO", "HISTORY", "No two-player history sample is loaded in this session yet.");
    else {
      ["A", "B"].forEach((side) => {
        const arr = H[side] || [];
        if (arr.length > 10) issue("ERROR", "HISTORY", "Player " + side + " history exceeds ten rows.", { count: arr.length });
        const ids = arr.map((x) => x && x.m && x.m.id).filter(Boolean);
        if (new Set(ids).size !== ids.length) issue("ERROR", "HISTORY", "Player " + side + " history contains duplicate match IDs.");
        const wrongBo = arr.filter((m) => Number(m.bo) !== Number(ctx && ctx.bo)).length;
        const wrongCat = ctx && ctx.cat ? arr.filter((m) => String(m.m && (m.m.tourCat || tnTourCatFromLabel(m.m.lg || "")) || "").toLowerCase() !== String(ctx.cat).toLowerCase()).length : 0;
        const wrongGender = ctx && ctx.gender ? arr.filter((m) => String(m.m && (m.m.gender || tnGenderKeyFromLabel(m.m.lg || "", m.m.tourCat)) || "").toLowerCase() !== ctx.gender).length : 0;
        const wrongSurface = ctx && ctx.surface ? arr.filter((m) => tnSurfaceKey(m.m && (m.m.surface || m.m.ground)) !== ctx.surface).length : 0;
        const future = arr.filter((m) => Number(m.t) >= now).length;
        if (wrongBo || wrongCat || wrongGender || wrongSurface || future) issue("ERROR", "HISTORY", "Player " + side + " history contains rows outside the selected sample context.", { wrongBo, wrongCat, wrongGender, wrongSurface, future, expected: ctx });
        else log("SUCCESS", "HISTORY", "Player " + side + " history passes the last-10 context checks.", { count: arr.length, expected: ctx });
      });
      if (ctx && !ctx.surface) issue("WARN", "HISTORY", "The fixture did not supply an identifiable court surface; surface matching cannot be enforced for this sample.", { competition: ctx.competition });
    }
    const h2h = Array.isArray(AppState && AppState.h2h) ? AppState.h2h : [];
    if (h2h.length > 10) issue("ERROR", "H2H", "Head-to-head history exceeds the ten-meeting cap.", { count: h2h.length });
    const hs = AppState && AppState.h2hScope;
    if (hs && ctx) {
      const categoryMismatch = !!ctx.cat && String(hs.category || "").toLowerCase() !== String(ctx.cat).toLowerCase();
      const genderMismatch = !!ctx.gender && String(hs.gender || "").toLowerCase() !== String(ctx.gender).toLowerCase();
      if (categoryMismatch || genderMismatch || Number(hs.bestOf) !== Number(ctx.bo)) issue("ERROR", "H2H", "H2H metadata does not match the selected competition context.", { h2h: hs, target: ctx });
      else log("SUCCESS", "H2H", "H2H sample stays within the selected competition category, gender and best-of format.", hs);
      if (ctx.surface && hs.usedSurfaceOnly !== true) issue("INFO", "H2H", "H2H uses cross-surface meetings because fewer than three same-surface meetings were available.", hs);
    }

    log("SUCCESS", "LEARNER", "Engine v2: the old Tennis GOD learner is retired; the prediction ledger and forward test run instead.", tnV2LedgerHealth());

    const sigs = new Set(); let duplicates = 0, malformed = 0, badGrade = 0, manualNoActual = 0, stalePending = 0;
    const allowedStatuses = new Set(["pending", "win", "loss", "push", "void", "superseded", "lean-win", "lean-loss", "lean-push"]);
    picks.forEach((p) => {
      if (!p || !p.signature || !Number.isFinite(Number(p.eventDate)) || !p.eventId || !TN_V2_MARKETS.some((m) => m.k === p.marketKey) || !isFiniteVal(p.line) || !["OVER", "UNDER", "A", "B"].includes(p.side)) malformed++;
      if (p && p.signature) { if (sigs.has(p.signature)) duplicates++; sigs.add(p.signature); }
      const status = String(p && p.resultStatus || "pending").toLowerCase();
      if (!allowedStatuses.has(status)) malformed++;
      if (status === "pending" && Number(p.eventDate) < now - 24 * 3600000) stalePending++;
      if (["win", "loss", "push", "lean-win", "lean-loss", "lean-push"].includes(status)) {
        const baseStatus = status.startsWith("lean-") ? status.slice(5) : status;
        if (!isFiniteVal(p.actual)) malformed++;
        else if (!p.awaitFinal && gradeActual(p, Number(p.actual)) !== baseStatus) badGrade++;
      }
      if (p.manual && ["win", "loss", "push", "lean-win", "lean-loss", "lean-push"].includes(status) && (!isFiniteVal(p.actual) || !p.manualScore || !Number.isSafeInteger(Number(p.manualScore.playerA)) || !Number.isSafeInteger(Number(p.manualScore.playerB)))) manualNoActual++;
    });
    if (duplicates) issue("ERROR", "TRACKER", "Duplicate tracked-pick signatures found.", { duplicates });
    if (malformed) issue("ERROR", "TRACKER", "Malformed tracked-pick rows or unsupported statuses found.", { malformed });
    if (badGrade) issue("ERROR", "SETTLEMENT", "Stored WIN/LOSS/PUSH status contradicts the stored line, side and actual.", { count: badGrade });
    if (manualNoActual) issue("ERROR", "SETTLEMENT", "Manual decisive settlement lacks a complete validated two-player score.", { count: manualNoActual });
    if (stalePending) issue("WARN", "SETTLEMENT", "Pending picks older than 24 hours remain unsettled; they need a final feed or a manual review.", { count: stalePending });
    if (!duplicates && !malformed && !badGrade && !manualNoActual) log("SUCCESS", "TRACKER", "Tracked-pick identities, statuses and decisive results pass structural checks.", { picks: picks.length });

    const disk = picks.length ? (typeof tnVerifyDisk === "function" ? tnVerifyDisk() : { ok: false, reason: "verify unavailable" }) : { ok: true, empty: true, note: "No picks to verify yet." };
    log(disk.ok ? "SUCCESS" : "WARN", "STORAGE", disk.empty ? "Tracker is empty; no snapshot is required yet." : disk.ok ? "Local tracker snapshot matches memory." : "Local tracker snapshot needs inspection.", disk);
    if (!disk.ok && !TN_TEST_MODE) warnings++;
    if (g_tnPersist && g_tnPersist.local === false && g_tnPersist.idb !== "ok") issue("ERROR", "STORAGE", "Neither the local snapshot nor IndexedDB currently confirms a durable save.", g_tnPersist);
    else if (g_tnPersist) log("INFO", "STORAGE", "Tracker persistence status.", { local: g_tnPersist.local, idb: g_tnPersist.idb, writes: g_tnPersist.writes, failures: g_tnPersist.fails, source: g_tnPersist.source });
    if (g_tnPersist && g_tnPersist.push && g_tnPersist.push.ok === false) issue("WARN", "SYNC", "One or more tracker rows are not backed up to the Tennis worker.", g_tnPersist.push);
    if (g_tnPersist && g_tnPersist.pull && g_tnPersist.pull.ok === false) issue("WARN", "SYNC", "The last pull from the Tennis worker did not complete successfully.", g_tnPersist.pull);
    if (!AppState.lastFetch) log("INFO", "FETCH", "No player-history fetch has been completed in this page session.");
    else log("INFO", "FETCH", "Last fetch context.", AppState.lastFetch);
    log("INFO", "ENGINE", "Runtime snapshot.", { picks: picks.length, pending: picks.filter((p) => String(p.resultStatus || "pending").toLowerCase() === "pending").length, liveRows: g_liveGameStatus ? g_liveGameStatus.size : 0, engineLogRows: (g_engineDebugLog || []).length, trackerLogRows: (g_trackerLog || []).length });

    let timer = null;
    try {
      const ctrl = new AbortController(); timer = setTimeout(() => ctrl.abort(), 12000);
      const resp = await fetch(TN_WORKER_URL + "/tn/health", { cache: "no-store", signal: ctrl.signal });
      const data = await resp.json(); const ok = !!(resp.ok && data && data.ok);
      if (timer) clearTimeout(timer); timer = null;
      log(ok ? "SUCCESS" : "WARN", "WORKER", ok ? "Tennis worker reachable." : "Tennis worker health endpoint returned an unhealthy response.", data);
      if (!ok) warnings++;
    } catch (e) { if (timer) clearTimeout(timer); log("WARN", "WORKER", "Health endpoint unavailable during diagnostic sweep.", { error: String(e && e.message || e) }); warnings++; }

    const verdict = { ts: new Date().toLocaleTimeString("en-US"), level: suspects ? "ERROR" : warnings ? "WARN" : "VERDICT", section: "DIAGNOSTIC SWEEP", msg: suspects ? "Sweep complete. " + suspects + " blocking issue(s) need review." : warnings ? "Sweep complete. No structural blocker found; " + warnings + " warning(s) need attention." : "Sweep complete. No blocking issue found by these checks.", data: { picks: picks.length, pending: picks.filter((p) => String(p.resultStatus || "pending").toLowerCase() === "pending").length, issues: suspects, warnings } };
    _log.unshift(verdict); if (_log.length > LOG_LIMIT) _log.length = LOG_LIMIT; if (_isOpen) _render();
    return verdict.data;
  }
  return { log, clear, copy, toggleFilter, open, close, runTestFetch, get isOpen() { return _isOpen; }, get logs() { return _log; } };
})();
