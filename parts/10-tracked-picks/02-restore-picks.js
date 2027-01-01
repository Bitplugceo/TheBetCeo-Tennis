/* PART of index.html. */

function runEngine() { return tnV2RunEngine(); }

function tnBookSel(r, f) { try { if (!r || !f) return null; const m = r.saved ? r.meta : AppState.lineMeta && AppState.lineMeta[r.marketKey]; const sb0 = m && m.sb;
  const sb = sb0 && r.bufferSb && Number(r.bufferSb.line) === Number(r.line) ? Object.assign({}, sb0, r.bufferSb) : sb0;
  if (!sb || String(sb.eventId) !== String(f.eventId) || !sb.marketId) return null;
  if (sb.line != null && !(Number(r.line) === Number(sb.line))) return null;
  if (sb.line == null) return null;
  const first = r.side === "OVER" || r.side === "A", oid = first ? sb.o1 : sb.o2; if (!oid) return null;
  return { eventId: String(f.eventId), marketId: String(sb.marketId), specifier: String(sb.specifier || ""), outcomeId: String(oid) }; } catch (_e) { return null; } }
function tnFinalPicks(rows, f) {
  return rows.map((r) => ({ marketKey: r.marketKey, name: r.name, pick: r.pick, line: r.line, displayLineUsed: r.line, side: r.side, winProbability: r.prob, pushProbability: r.push || 0, confidence: /^(nan%?|—|–|-)$/i.test(String(r.grade || "").trim()) ? "" : r.grade, confidenceDisplay: /^(nan%?|—|–|-)$/i.test(String(r.grade || "").trim()) ? "" : r.grade, minEdge: r.minEdge, edge: r.edge, highEdgeMultiple: Math.abs(r.edge), proj: r.proj, reach: r.reach || undefined, dq: r.dq || undefined, qLo: r.qLo > 0 ? r.qLo : undefined, qHi: r.qHi > 0 ? r.qHi : undefined, homeTeam: f && (f.h || f.home) || undefined, awayTeam: f && (f.a || f.away) || undefined, isLock: !!r.isLock, sportyBook: tnBookSel(r, f) || undefined, fullModel: true,
    finalVerificationStatus: r.finalVerificationStatus || "NOT_RUN", finalVerificationReason: r.finalVerificationReason || "", finalFormH2HDetails: r.finalFormH2HDetails || null }));
}
function tnPublishPicks(rows, f, A, B) {
  window.__lastRunFinalPicks = tnFinalPicks(rows, f);
  window.__lastRunFixtureMeta = f ? { eventId: String(f.eventId), eventDate: new Date(f.start).toISOString(), homeTeam: A, awayTeam: B } : {};
}
function leanFix(p) { if (p && p.lean && /^(win|loss|push)$/.test(String(p.resultStatus || ""))) p.resultStatus = "lean-" + p.resultStatus; }

let g_tracker = { picks: [] };
/* Design: A deleted pick stays deleted on every device. */
const TN_TOMB_KEY = "TN_TRACKER_DELETED_V1";
let g_tnTomb = (() => { try { const j = JSON.parse(localStorage.getItem(TN_TOMB_KEY) || "null"); return j && typeof j === "object" && !Array.isArray(j) ? j : {}; } catch (_e) { return {}; } })();
function tnTombSave() {
  if (TN_TEST_MODE) return;
  try { const ks = Object.keys(g_tnTomb); if (ks.length > 5000) ks.sort((a, b) => g_tnTomb[a] - g_tnTomb[b]).slice(0, ks.length - 5000).forEach((k) => delete g_tnTomb[k]); localStorage.setItem(TN_TOMB_KEY, JSON.stringify(g_tnTomb)); }
  catch (e) { addIssue("Delete list save failed: " + e.message); }
}
/* deletions the server has not heard of yet */
const TN_TOMB_OUT_KEY = "TN_TRACKER_DELETED_OUT_V1";
function tnTombOut(list) {
  if (list === undefined) { try { const j = JSON.parse(localStorage.getItem(TN_TOMB_OUT_KEY) || "[]"); return Array.isArray(j) ? j : []; } catch (_e) { return []; } }
  try { if (list.length) localStorage.setItem(TN_TOMB_OUT_KEY, JSON.stringify(list.slice(-5000))); else localStorage.removeItem(TN_TOMB_OUT_KEY); } catch (e) { addIssue("Delete list save failed: " + e.message); }
  return list;
}
async function tnSendDeleted() {
  if (TN_TEST_MODE) return; const out = tnTombOut(); if (!out.length) return; const now = out.slice(0, 200);
  const r = await fetch(TN_WORKER_URL + "/tn/picks", { signal: AbortSignal.timeout(15000), method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deleted: now }) }), j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.ok) throw new Error("the worker answered HTTP " + r.status);
  const sent = new Set(now.map((x) => x.sig + "|" + x.at)); tnTombOut(tnTombOut().filter((x) => !sent.has(x.sig + "|" + x.at)));
}
function tnTombAdd(p) { if (p && typeof p.signature === "string") { if (typeof tnTombReload === "function") tnTombReload(); g_tnTomb[p.signature] = Date.now(); tnTombSave(); if (p.eventId && Number(p.eventDate) > 0) tnTombOut(tnTombOut().concat({ sig: p.signature, eventDate: Number(p.eventDate), at: g_tnTomb[p.signature] })); } }
function tnIsTombed(sig, createdAt) { const at = Number(g_tnTomb[sig]); if (!at) return false; return !(Number(createdAt) > at); }
const tnAlive = (p) => Math.max(Number(p && p.createdAt) || 0, Number(p && p.back) || 0);
function tnDedupe(list) {
  const rank = tnRankStatus, m = new Map();
  list.forEach((p) => { const o = m.get(p.signature); const rp = rank(p.resultStatus), ro = o ? rank(o.resultStatus) : -1; if (!o || rp > ro || (rp === ro && (Number(p.createdAt) || 0) > (Number(o.createdAt) || 0))) m.set(p.signature, p); });
  /* Design: One row per match, market, side and line: the first one stays, and an auto pick stays auto. A different side
     or line is a new prediction. */
  const firstOf = new Map(), slot = (p) => String(p.eventId || "") + "|" + String(p.marketKey || "") + "|" + String(p.side || "").toLowerCase() + "|" + Number(p.line);
  const kept = list.filter((p) => m.get(p.signature) === p);
  kept.forEach((p) => { if (!p || !p.eventId || p.resultStatus === "superseded") return; const k = slot(p), o = firstOf.get(k); if (!o || (Number(p.createdAt) || 0) < (Number(o.createdAt) || 0)) firstOf.set(k, p); });
  return kept.filter((p) => { if (!p || !p.eventId || p.resultStatus === "superseded") return true; return firstOf.get(slot(p)) === p; });
}
function tnDeletePick(sig) {
  const hit = g_tracker.picks.filter((p) => p.signature === sig); if (!hit.length) return false;
  hit.forEach(tnTombAdd);
  g_tracker.picks = g_tracker.picks.filter((p) => p.signature !== sig);
  trackerSave(); renderTracker(); trackerDebug("tracked pick deleted permanently", { signature: sig });
  tnSendDeleted().catch((e) => reportSoftFailure("pick-delete-sync", e));
  return true;
}
const TN_TRACKER_BAK_KEY = "TN_TRACKER_V1_BAK", TN_TRACKER_CORRUPT_KEY = "TN_TRACKER_V1_CORRUPT", TN_IDB_NAME = "TN_TRACKER_IDB", TN_IDB_STORE = "snap";
const g_tnPersist = { ok: true, local: true, lastOkAt: 0, lastErr: "", writes: 0, fails: 0, source: "", mergedIn: 0, idb: "pending", idbAt: 0, bakAt: 0, pull: { at: 0, ok: null, err: "" }, push: { at: 0, ok: null, err: "", failedRows: 0 } };
let g_tnFp = new Map(), g_tnIdbTimer = null, g_tnRetryTimer = null, g_tnLoadBusy = false;
const tnGoodPick = (p) => !!p && typeof p === "object" && typeof p.signature === "string" && !!p.signature && Number.isFinite(Number(p.eventDate));
const tnNormPick = (p) => { delete p.priceReceipt; /* no price receipt is kept (owner, 2 Jan 2027) */ if (!/^(pending|win|loss|push|void|lean-win|lean-loss|lean-push|superseded)$/.test(String(p.resultStatus || ""))) p.resultStatus = "pending"; return p; };
const tnIsSettledStatus = (s) => /^(win|loss|push|void|lean-win|lean-loss|lean-push)$/.test(String(s || ""));
const tnRankStatus = (s) => (tnIsSettledStatus(s) ? 3 : s === "pending" ? 2 : s === "superseded" ? 1 : 0);
function tnFp(p) { return [p.resultStatus, isFiniteVal(p.actual) ? p.actual : "", p.line, p.side, p.settledAt, p.finalAt, p.awaitFinal ? 1 : 0, p.isLock ? 1 : 0, p.grade, p.manual ? 1 : 0, p.nowOff ? 1 : 0, p.nowLine, p.movedAt, p.pick, p.proj, p.edge, p.prob, p.openLine].join("|"); }
function tnLegacyRev(p) { return Math.max(Number(p.createdAt) || 0, Number(p.updatedAt) || 0, Number(p.settledAt) || 0, Number(p.finalAt) || 0); }
function tnSyncFp() { g_tnFp = new Map(g_tracker.picks.map((p) => [p.signature, tnFp(p)])); }
function tnStampRevs() {
  g_tracker.picks.forEach((p) => { const fp = tnFp(p), prev = g_tnFp.get(p.signature);
    if (!(Number(p.rev) > 0)) p.rev = tnLegacyRev(p) || Date.now(); else if (prev !== undefined && prev !== fp) p.rev = Math.max(Date.now(), Number(p.rev) + 1);
    g_tnFp.set(p.signature, fp); });
}
function tnNewer(a, b) {
  const ra = Number(a.rev) || tnLegacyRev(a), rb = Number(b.rev) || tnLegacyRev(b); if (ra !== rb) return ra > rb;
  const sa = tnRankStatus(a.resultStatus), sb = tnRankStatus(b.resultStatus); if (sa !== sb) return sa > sb;
  return false;
}
