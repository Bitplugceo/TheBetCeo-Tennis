/* PART of index.html. */

async function pullWorkerPicks(must) {
  if (TN_TEST_MODE) return 0;
  try {
    /* Design: small downloads. All 120 days once per device, the last 8 days every 6 h, otherwise only what was stored or settled since the last pull */
    const P = tnSyncState("picks"), t0 = Date.now(), first = !(P.full > 0) || !g_tracker.picks.length, full = first || t0 - P.day > 6 * 3600e3, since = t0 - (first ? 120 : Math.min(120, 8 + Math.ceil((t0 - P.day) / 864e5))) * 86400000;
    const r = await fetch(TN_WORKER_URL + "/tn/picks?since=" + since + (full ? "" : "&after=" + (P.at - 2 * 3600e3)) + "&_=" + Date.now(), { signal: AbortSignal.timeout(15000), cache: "no-store" }); const j = await r.json(); if (!j || !j.ok) { throw new Error("the server did not hand out the picks"); } g_tnPersist.pull = { at: Date.now(), ok: true, err: "" };
    let added = 0, upd = 0, blocked = 0, gone = false;
    (j.deleted || []).forEach((x) => { const t = Number(x && x.at); if (x && typeof x.sig === "string" && t > 0 && !(Number(g_tnTomb[x.sig]) >= t)) { g_tnTomb[x.sig] = t; gone = true; } });
    if (gone) { tnTombSave(); const n = g_tracker.picks.length; g_tracker.picks = g_tracker.picks.filter((p) => !tnIsTombed(p.signature, tnAlive(p))); if (g_tracker.picks.length !== n) upd++; }
    const have = new Map(g_tracker.picks.map((p) => [p.signature, p]));
    (j.rows || []).forEach((x) => {
      if (!x || typeof x !== "object") return;
      if (tnIsTombed(x.sig, tnAlive(x.p)) || (x.p && tnIsTombed(x.p.signature, tnAlive(x.p)))) { blocked++; return; }
      const ex = have.get(x.sig);
      if (ex) { if (ex.awaitFinal && x.status && x.status !== "pending" && isFiniteVal(x.actual)) { finalizeEarly(ex, x.actual, "worker", x.score); upd++; return; } if (ex.awaitFinal && x.status === "void") { tnFinalVoid(ex); upd++; return; } if (tnOnePick.take(ex, x.p)) upd++;
        /* a result that came from the server follows the server: corrected there, or taken back */
        if (ex.fromServer === true && x.status && (x.status !== ex.resultStatus || isFiniteVal(x.actual) && Number(x.actual) !== Number(ex.actual) || x.status !== "void" && ex.score && tnScoreOk(x.score) && x.score !== ex.score /* only the score was corrected */)) { ex.resultStatus = "pending"; ex.actual = NaNv; ["score", "actualScore", "settledAt", "settledBy", "fromServer", "finalAt", "finalBy", "manual", "manualScore", "voidReason"].forEach((k) => { delete ex[k]; }); ex.awaitFinal = false; upd++; }
        if (ex.resultStatus === "pending" && tnApplyWorkerRow(ex, x, x.settled)) { ex.fromServer = true; upd++; } return; }
      if (!x.p || !tnGoodPick(x.p) || !TN_V2_KEYS.has(x.p.marketKey) || !isFiniteVal(x.p.line)) return; const own = Object.assign({}, x.p); if (!tnIsSettledStatus(x.status)) ["settledAt", "settledBy", "awaitFinal", "finalAt", "finalBy", "manual", "manualScore", "voidReason", "actualScore", "score", "fromServer"].forEach((k) => { delete own[k]; }); else own.fromServer = true;
      g_tracker.picks.push(Object.assign(own, { resultStatus: tnRankStatus(x.status) > 0 ? x.status : "pending", actual: isFiniteVal(x.actual) ? x.actual : NaNv, synced: true }, tnScoreOk(x.score) ? { score: x.score } : {}, tnIsSettledStatus(x.status) && Number(x.settled) > 0 ? { settledAt: Number(x.settled) } : {})); added++;
    });
    if (full) {
      const bet = (q) => [q.eventId, q.marketKey, String(q.side || "").toLowerCase(), Number(q.line)].join("|"), sigs = new Set(), bets = new Set();
      (j.rows || []).forEach((x) => { if (x && x.sig) sigs.add(x.sig); if (x && x.p) bets.add(bet(x.p)); });
      g_tracker.picks.forEach((p) => { if (p && p.synced && p.eventId && p.resultStatus !== "superseded" && Number(p.eventDate) >= since && Number(p.eventDate) < Date.now() + 7 * 864e5 && !sigs.has(p.signature) && !bets.has(bet(p))) { p.synced = false; upd++; } });
    }
    if (blocked) engineDebug("worker pull: skipped " + blocked + " row(s) deleted on this device");
    if (added || upd) { g_tracker.picks = tnDedupe(g_tracker.picks); trackerSave(); renderTracker(); }
    /* only when they are really saved: they are asked for again otherwise */
    if (g_tnPersist.ok !== false) tnSyncState("picks", { full: first ? t0 : P.full, day: full ? t0 : P.day, at: t0 });
    return added;
  } catch (e) { g_tnPersist.pull = { at: Date.now(), ok: false, err: String((e && e.message) || e) }; reportSoftFailure("worker-picks-pull", e); if (must) throw e; return 0; }
}
