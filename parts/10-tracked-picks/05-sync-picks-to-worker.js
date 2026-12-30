/* PART of index.html. */
async function syncPicksToWorker() {
  if (TN_TEST_MODE || g_tnPushBusy) return;
  if (tnTombOut().length) await tnSendDeleted().catch((e) => reportSoftFailure("pick-delete-sync", e));
  if (g_tnPushBusy) return;
  const picks = g_tracker.picks.filter((p) => !p.synced && p.eventId && p.resultStatus !== "superseded").slice(0, 100); if (!picks.length) { g_tnPersist.push.failedRows = 0; tnPaintBadge(); return; }
  g_tnPushBusy = true; const sent = picks.map((p) => JSON.stringify(p)); let again = false;
  const post = async (arr) => { const r = await fetch(TN_WORKER_URL + "/tn/picks", { signal: AbortSignal.timeout(15000), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ picks: arr }) }); let j = null; try { j = await r.json(); } catch (_e) {} if (!r.ok && r.status !== 400) throw new Error("the worker answered HTTP " + r.status); return !!(r.ok && j && j.ok); };
  try {
    let batchOk = false, netErr = "";
    try { batchOk = await post(picks); } catch (e) { netErr = String((e && e.message) || e); }
    let failed = 0;
    if (batchOk) picks.forEach((p, i) => { if (JSON.stringify(p) === sent[i]) { p.synced = true; delete p.syncFail; } else again = true; });
    else if (!netErr) {
      for (const p of picks) { const s = JSON.stringify(p); try { if (await post([p])) { if (JSON.stringify(p) === s) { p.synced = true; delete p.syncFail; } else again = true; } else { p.syncFail = (p.syncFail || 0) + 1; failed++; } } catch (e) { netErr = String((e && e.message) || e); break; } }
    }
    if (netErr) { g_tnPersist.push = { at: Date.now(), ok: false, err: netErr, failedRows: picks.filter((p) => !p.synced).length }; reportSoftFailure("pick-sync", new Error(netErr)); }
    else if (failed) { g_tnPersist.push = { at: Date.now(), ok: false, err: failed + " row(s) refused by the worker", failedRows: failed }; engineDebug("pick-sync: worker refused " + failed + " row(s)", { sigs: picks.filter((p) => p.syncFail).map((p) => p.signature).slice(0, 10) }); }
    else g_tnPersist.push = { at: Date.now(), ok: true, err: "", failedRows: 0 };
    if (picks.some((p) => p.synced)) { trackerSave(); if (picks.length === 100) again = true; /* more than fit in one go: on with the next */ } else tnPaintBadge();
  } finally { g_tnPushBusy = false; if (again) setTimeout(syncPicksToWorker, 0); }
}
function actualOf(mk, r) { return tnV2Actual(mk, r); }
/* Design: a settled pick shows the score of its own part of the match, player A first: "16 - 13" games, "2 - 1" sets, "6 - 4" for the first set */
const tnScoreOk = (v) => /^\d{1,3} - \d{1,3}$/.test(String(v || ""));
function tnScoreOf(mk, r) {
  if (!r) return ""; const s = Array.isArray(r.sets) && r.sets[0], two = (a, b) => (Number.isInteger(a) && Number.isInteger(b) ? a + " - " + b : "");
  return mk === "ft" || mk === "fh" ? (s ? two(s[0], s[1]) : "") : mk === "sh" || mk === "ts" ? two(r.sa, r.sb) : two(r.gA, r.gB);
}
function gradeActual(p, actual) { return tnV2Grade(p, actual); }
function tnApplyWorkerRow(p, x, at) {
  if (!p || !x || !x.status || x.status === "pending" || p.nowOff === true) return false;
  if (x.status === "void") { p.resultStatus = "void"; p.actual = NaNv; }
  else if (isFiniteVal(x.actual) && Number(x.actual) >= 0 && ((p.marketKey === "pa" || p.marketKey === "pb") || Number(x.actual) > 0) && isFiniteVal(p.line) && (p.side === "OVER" || p.side === "UNDER")) { const g = gradeActual(p, Number(x.actual)); if (!g) return false; p.actual = Number(x.actual); p.resultStatus = g; }
  else if (isFiniteVal(x.actual) && (p.side === "A" || p.side === "B") && TN_V2_AB.has(p.marketKey)) { const g = gradeActual(p, Number(x.actual)); if (!g) return false; p.actual = Number(x.actual); p.resultStatus = g; }
  else return false;
  if (x.status !== "void" && tnScoreOk(x.score)) p.score = x.score; else delete p.score;
  p.settledAt = at || Date.now(); p.settledBy = "worker";
  return true;
}
function settlePick(p, r) {
  if (!r || !Array.isArray(r.sets) || !r.sets.length) return false; if (p.bo && r.bo && Number(p.bo) !== r.bo) { engineDebug("settle skipped: best-of mismatch for " + p.eventId, { pick: p.bo, result: r.bo }); return false; } const actual = actualOf(p.marketKey, r); if (!isFiniteVal(actual) || (!TN_V2_AB.has(p.marketKey) && (Number(actual) < 0 || ((p.marketKey !== "pa" && p.marketKey !== "pb") && Number(actual) <= 0)))) return false;
  const g = gradeActual(p, actual); if (!g) return false; p.actual = actual; p.resultStatus = g; p.settledAt = Date.now(); p.settledBy = "final (validated score)"; p.score = tnScoreOf(p.marketKey, r); p.actualScore = r.sets.map((x) => x.join("-" )).join(", ");
  return true;
}
const tnSetsWon = (S) => S.filter((x) => x[0] > x[1]).length + " - " + S.filter((x) => x[1] > x[0]).length;
/* the smallest and the largest games difference a match that was given up could still have ended with, counted with the rules of a set */
function gamesLeft(S, bo, mtb) {
  const need = (bo + 1) / 2, ENDS = [[6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 5], [7, 6]], full = (x) => ENDS.some((e) => (e[0] === x[0] && e[1] === x[1]) || (e[0] === x[1] && e[1] === x[0])); if (bo !== 3 && bo !== 5) return null;
  let wa = 0, wb = 0, d = 0, i = 0; const last = (n) => n === bo - 1;
  for (; i < S.length && full(S[i]) && !(last(i) && mtb); i++) { d += S[i][0] - S[i][1]; if (S[i][0] > S[i][1]) wa++; else wb++; }
  if (i < S.length - 1) return null; /* a set that is not over with another one after it: the score is not to be trusted */
  if (wa >= need || wb >= need) return [d, d];
  let lo = Infinity, hi = -Infinity; const cur = S[i] || null, any = [[6, 0], [7, 6], [6, 7], [0, 6]];
  const open = cur ? ENDS.concat(ENDS.map((e) => [e[1], e[0]])).filter((e) => e[0] >= cur[0] && e[1] >= cur[1]) : any, ends = last(i) && mtb ? open.concat([[1, 0], [0, 1]]) : open; if (!ends.length) return null;
  const go = (a, b, x, first) => { if (a >= need || b >= need) { lo = Math.min(lo, x); hi = Math.max(hi, x); return; } (first ? ends : any).forEach((e) => go(a + (e[0] > e[1] ? 1 : 0), b + (e[0] < e[1] ? 1 : 0), x + e[0] - e[1], false)); };
  go(wa, wb, d, true); return Number.isFinite(lo) ? [lo, hi] : null;
}
