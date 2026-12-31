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
  return rows.map((r) => ({ marketKey: r.marketKey, name: r.name, pick: r.pick, line: r.line, displayLineUsed: r.line, side: r.side, winProbability: r.prob, pushProbability: r.push || 0, confidence: /^(nan%?|—|–|-)$/i.test(String(r.grade || "").trim()) ? "" : r.grade, confidenceDisplay: /^(nan%?|—|–|-)$/i.test(String(r.grade || "").trim()) ? "" : r.grade, minEdge: r.minEdge, edge: r.edge, highEdgeMultiple: Math.abs(r.edge), proj: r.proj, reach: r.reach || undefined, dq: r.dq || undefined, paid: r.paid || undefined, qLo: r.qLo > 0 ? r.qLo : undefined, qHi: r.qHi > 0 ? r.qHi : undefined, homeTeam: f && (f.h || f.home) || undefined, awayTeam: f && (f.a || f.away) || undefined, priceReceipt: r.priceReceipt || undefined, isLock: !!r.isLock, sportyBook: tnBookSel(r, f) || undefined, fullModel: true,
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
const tnNormPick = (p) => { if (!/^(pending|win|loss|push|void|lean-win|lean-loss|lean-push|superseded)$/.test(String(p.resultStatus || ""))) p.resultStatus = "pending"; return p; };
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
function tnMergeInto(incoming) {
  const map = new Map(); let added = 0, replaced = 0;
  g_tracker.picks.forEach((p) => { const o = map.get(p.signature); if (!o) map.set(p.signature, p); else if (tnNewer(p, o)) map.set(p.signature, p); });
  (incoming || []).forEach((p) => { if (!tnGoodPick(p)) return; tnNormPick(p); if (tnIsTombed(p.signature, tnAlive(p))) return; const o = map.get(p.signature);
    if (!o) { map.set(p.signature, p); added++; } else if (tnNewer(p, o)) { map.set(p.signature, p); replaced++; } });
  const seen = new Set(), out = []; g_tracker.picks.forEach((p) => { const w = map.get(p.signature); if (w && !seen.has(p.signature)) { seen.add(p.signature); out.push(w); } });
  map.forEach((w, sig) => { if (!seen.has(sig)) { seen.add(sig); out.push(w); } });
  g_tracker.picks = out.filter((p) => !tnIsTombed(p.signature, tnAlive(p))); g_tnPersist.mergedIn += added + replaced;
  return { added, replaced };
}
/* a pick the owner brings back from a backup is wanted again: it carries the time of that, so neither this phone nor the server takes the old deletion for the last word */
function tnRestorePicks(list, deleted) {
  /* a pick that is not here now is told to the server as brought back: another phone may have deleted it */
  const now = Date.now(), here = new Set(g_tracker.picks.map((p) => p.signature)); (list || []).forEach((p) => { if (tnGoodPick(p) && (!here.has(p.signature) || tnIsTombed(p.signature, tnAlive(p)))) { p.back = now; p.synced = false; } });
  const r = tnMergeInto(list);
  /* deletions of the backup come over too, except of a pick that is here now (tracked again later) */
  const have = new Set(g_tracker.picks.map((p) => p.signature)), gone = (Array.isArray(deleted) ? deleted : []).filter((x) => x && typeof x.sig === "string" && !have.has(x.sig)), out = tnTombOut(), known = new Set(out.map((x) => x.sig + "|" + x.at));
  gone.forEach((x) => { const at = Number(x.at); if (!(Number(g_tnTomb[x.sig]) >= at)) g_tnTomb[x.sig] = at; if (!known.has(x.sig + "|" + at)) out.push({ sig: x.sig, eventDate: Number(x.eventDate), at }); });
  if (gone.length) { tnTombSave(); tnTombOut(out); }
  g_tracker.picks = tnDedupe(g_tracker.picks); trackerSave(); renderTracker(); syncPicksToWorker();
  return Object.assign(r, { deleted: gone.length, saved: g_tnPersist.local !== false });
}
function tnTombReload() { try { const j = JSON.parse(localStorage.getItem(TN_TOMB_KEY) || "null"); if (j && typeof j === "object" && !Array.isArray(j)) Object.keys(j).forEach((k) => { const t = Number(j[k]); if (t > 0 && !(Number(g_tnTomb[k]) >= t)) g_tnTomb[k] = t; }); } catch (_e) {} }
function tnParseSnap(str) { try { const j = JSON.parse(str || "null"); return j && Array.isArray(j.picks) ? j.picks.filter(tnGoodPick).map(tnNormPick) : null; } catch (_e) { return null; } }
function tnBadgeHtml() {
  const bits = [];
  const unsynced = g_tracker.picks.filter((p) => !p.synced && p.eventId && p.resultStatus !== "superseded").length;
  if (unsynced && g_tnPersist.push.ok === false) bits.push('<span id="trackerSyncBadge" style="color:#ffcf73;font-weight:900;" title="' + escapeHtml(g_tnPersist.push.err || "") + '"> • ☁ ' + unsynced + " not backed up</span>");
  return bits.join("");
}
function tnPaintBadge() { try { const el = document.getElementById("trackerSummary"); if (!el) return; el.querySelectorAll("#trackerPersistBadge,#trackerSyncBadge").forEach((n) => n.remove()); const h = tnBadgeHtml(); if (h) el.insertAdjacentHTML("beforeend", h); } catch (_e) {} }
async function tnVerifyIdb() { try { if (typeof indexedDB === "undefined") return false; await tnIdbWriteNow(); const db = await tnOpenIdb(); const rec = await new Promise((res, rej) => { const rq = db.transaction(TN_IDB_STORE, "readonly").objectStore(TN_IDB_STORE).get("main"); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => rej(rq.error); }); db.close(); if (!rec || !Array.isArray(rec.picks)) return false; const m = new Map(rec.picks.map((p) => [p.signature, p])); return m.size === new Set(g_tracker.picks.map((p) => p.signature)).size && g_tracker.picks.every((p) => { const o = m.get(p.signature); return !!o && tnFp(o) === tnFp(p); }); } catch (_e) { return false; } }
function tnVerifyDisk() {
  if (TN_TEST_MODE) return { ok: true, skipped: true };
  try { const d = tnParseSnap(localStorage.getItem(TRACKER_KEY)); if (!d) return { ok: false, why: "stored copy unreadable or missing", mem: g_tracker.picks.length };
    const m = new Map(d.map((p) => [p.signature, p])); let missing = 0, stale = 0; g_tracker.picks.forEach((p) => { const o = m.get(p.signature); if (!o) missing++; else if (tnFp(o) !== tnFp(p)) stale++; });
    const here = new Set(g_tracker.picks.map((p) => p.signature)), extra = d.filter((p) => !here.has(p.signature)).length; return { ok: !missing && !stale && !extra, missing, stale, extra, disk: d.length, mem: g_tracker.picks.length }; } catch (e) { return { ok: false, why: String((e && e.message) || e) }; }
}
