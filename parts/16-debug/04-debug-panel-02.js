/* PART of index.html. */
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
