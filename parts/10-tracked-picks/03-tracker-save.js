/* PART of index.html. */
function tnScheduleRetry() { if (g_tnRetryTimer) return; g_tnRetryTimer = setTimeout(() => { g_tnRetryTimer = null; if (!g_tnPersist.local) trackerSave(); }, 60000); }
function tnOpenIdb() { return new Promise((res, rej) => { try { const r = indexedDB.open(TN_IDB_NAME, 1); r.onupgradeneeded = () => { try { r.result.createObjectStore(TN_IDB_STORE); } catch (_e) {} }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error || new Error("idb open failed")); r.onblocked = () => rej(new Error("idb blocked")); } catch (e) { rej(e); } }); }
let g_tnIdbDirty = false, g_tnIdbTries = 0, g_tnIdbTurn = 0;
function tnIdbWriteNow() {
  return (async () => { try { const db = await tnOpenIdb(), turn = g_tnIdbTurn; await new Promise((res, rej) => { const tx = db.transaction(TN_IDB_STORE, "readwrite"); tx.objectStore(TN_IDB_STORE).put({ savedAt: Date.now(), picks: JSON.parse(JSON.stringify(g_tracker.picks)), tombs: Object.assign({}, g_tnTomb) }, "main"); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error || new Error("idb write failed")); tx.onabort = () => rej(tx.error || new Error("idb aborted")); }); db.close(); g_tnPersist.idb = "ok"; g_tnPersist.idbAt = Date.now(); g_tnPersist.ok = true; if (turn === g_tnIdbTurn) g_tnIdbDirty = false; /* a pick saved while this was writing still has to go in */ g_tnIdbTries = 0; return true; }
    catch (e) { g_tnPersist.idb = "fail: " + String((e && e.message) || e); if (!g_tnPersist.local) g_tnPersist.ok = false; if (g_tnIdbDirty && !g_tnIdbTimer) g_tnIdbTimer = setTimeout(() => { g_tnIdbTimer = null; tnIdbWriteNow(); }, Math.min(6e4, 2e3 * Math.pow(2, g_tnIdbTries++))); return false; } })();
}
function tnIdbSave() {
  if (TN_TEST_MODE || typeof indexedDB === "undefined") return; g_tnIdbDirty = true; g_tnIdbTurn++; clearTimeout(g_tnIdbTimer); g_tnIdbTimer = setTimeout(() => { g_tnIdbTimer = null; tnIdbWriteNow(); }, 150);
}
function tnIdbFlush() { if (g_tnIdbDirty) { clearTimeout(g_tnIdbTimer); g_tnIdbTimer = null; tnIdbWriteNow(); } }
async function tnIdbHydrate() {
  if (TN_TEST_MODE) return 0; if (typeof indexedDB === "undefined") { g_tnPersist.idb = "unavailable"; return 0; }
  try { const db = await tnOpenIdb(); const rec = await new Promise((res, rej) => { const rq = db.transaction(TN_IDB_STORE, "readonly").objectStore(TN_IDB_STORE).get("main"); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => rej(rq.error || new Error("idb read failed")); }); db.close();
    g_tnPersist.idb = "ok"; if (!rec) { tnIdbSave(); return 0; }
    let tombChanged = false; if (rec.tombs && typeof rec.tombs === "object") Object.keys(rec.tombs).forEach((k) => { const t = Number(rec.tombs[k]); if (t > 0 && !(Number(g_tnTomb[k]) >= t)) { g_tnTomb[k] = t; tombChanged = true; } }); if (tombChanged) tnTombSave();
    const r = tnMergeInto(Array.isArray(rec.picks) ? rec.picks : []); g_tracker.picks = tnDedupe(g_tracker.picks);
    if (r.added || r.replaced || tombChanged) { tnSyncFp(); trackerSave(); renderTracker(); engineDebug("tracker merged from IndexedDB copy", r); } else tnIdbSave();
    return r.added; } catch (e) { g_tnPersist.idb = "fail: " + String((e && e.message) || e); return 0; }
}
function trackerLoad() {
  if (g_tnLoadBusy) return; g_tnLoadBusy = true;
  try { setTimeout(() => { const st = g_tracker.picks.reduce((o, p) => { o[p.resultStatus] = (o[p.resultStatus] || 0) + 1; return o; }, {}); engineDebug("hydrate state snapshot", { local: { totalCount: g_tracker.picks.length, pending: st.pending || 0, wins: st.win || 0, losses: st.loss || 0, pushes: st.push || 0 } }); }, 0);
    tnTombReload(); let rawMain = null, main = null, bak = null;
    try { rawMain = localStorage.getItem(TRACKER_KEY); main = tnParseSnap(rawMain); } catch (_e) {}
    try { bak = tnParseSnap(localStorage.getItem(TN_TRACKER_BAK_KEY)); } catch (_e) {}
    if (rawMain && main === null) { try { localStorage.setItem(TN_TRACKER_CORRUPT_KEY, rawMain); } catch (_e) {} addIssue("Stored tracker copy was unreadable; kept a raw copy and restored from IndexedDB / the worker."); }
    g_tnPersist.source = main ? "stored copy" + (bak ? " + backup" : "") : bak ? "backup copy" : "empty (worker / IndexedDB restore)";
    const r1 = tnMergeInto(main || []), r2 = tnMergeInto(bak || []); const pruned = tnPruneOldPicks();
    const _nBefore = g_tracker.picks.length; g_tracker.picks = tnDedupe(g_tracker.picks); const deduped = _nBefore - g_tracker.picks.length; tnSyncFp();
    const disk = new Map((main || []).map((p) => [p.signature, p])); let dirty = !main || (rawMain && main === null) || pruned > 0 || deduped > 0;
    g_tracker.picks.forEach((p) => { const o = disk.get(p.signature); if (!o || tnFp(o) !== tnFp(p) || (Number(o.rev) || 0) !== (Number(p.rev) || 0)) dirty = true; });
    if (dirty && g_tracker.picks.length) trackerSave();
    return { added: r1.added + r2.added, replaced: r1.replaced + r2.replaced };
  } catch (e) { engineDebug("trackerLoad failed — in-memory picks kept", { error: String((e && e.message) || e) }); }
  finally { g_tnLoadBusy = false; }
}
const TN_PICKS_KEEP_DAYS = 120, TN_STALE_PENDING_DAYS = 7; /* Design: a pick with no result 7 days after its match is dropped, never left hanging */
/* Design: Picks on the removed markets are deleted from this device too. */
/* LOCKED NOTE #3: chosen by the owner, see LOCKED-NOTES.md. */
const TN_REMOVED_MARKETS = new Set(["mw", "fw", "ts", "wt"]);
function tnPruneOldPicks() {
  const cut = Date.now() - TN_PICKS_KEEP_DAYS * 864e5, n = g_tracker.picks.length;
  g_tracker.picks = g_tracker.picks.filter((p) => { const t = Number(p && (p.eventDate || p.createdAt)); return !(t > 0 && t < cut) && !(t > 0 && t < Date.now() - TN_STALE_PENDING_DAYS * 864e5 && p.resultStatus === "pending") && !(p && TN_REMOVED_MARKETS.has(String(p.marketKey))); });
  return n - g_tracker.picks.length;
}
function trackerSave() {
  g_tracker.picks.forEach(leanFix); trackerDebug("tracker save", { picks: g_tracker.picks.length, testMode: !!TN_TEST_MODE }); if (TN_TEST_MODE) return;
  tnStampRevs();
  let readOk = true;
  try { tnTombReload(); const raw = localStorage.getItem(TRACKER_KEY), disk = tnParseSnap(raw); if (raw && !disk) try { localStorage.setItem(TN_TRACKER_CORRUPT_KEY, raw); } catch (_c) { /* no room for a copy */ } /* a copy that is broken is put aside before a new one takes its place */ if (disk) { const r = tnMergeInto(disk); g_tracker.picks = tnDedupe(g_tracker.picks); if (r.added || r.replaced) engineDebug("save: merged newer stored picks (stale writer prevented)", r); } } catch (_e) { readOk = false; }
  tnPruneOldPicks(); tnSyncFp();
  const payload = JSON.stringify({ v: 2, savedAt: Date.now(), picks: g_tracker.picks });
  const write = () => { localStorage.setItem(TRACKER_KEY, payload); if (localStorage.getItem(TRACKER_KEY) !== payload) throw new Error("read-back mismatch (storage did not keep the write)"); };
  let localOk = false, err = "";
  /* a stored copy that could not be read is not overwritten with what is in memory; the IndexedDB copy still saves */
  if (!readOk) err = "stored copy could not be read; not overwritten";
  else try { write(); localOk = true; } catch (e) { err = String((e && e.message) || e);
    [TN_TRACKER_BAK_KEY, TN_TRACKER_CORRUPT_KEY].forEach((k) => { try { localStorage.removeItem(k); } catch (_e) {} });
    try { write(); localOk = true; err = ""; } catch (e2) { err = String((e2 && e2.message) || e2); } }
  if (localOk) { try { localStorage.removeItem(TN_TRACKER_BAK_KEY); } catch (_e) {} g_tnPersist.lastOkAt = Date.now(); g_tnPersist.writes++; const was = window.__tnSaveFailures > 0; window.__tnSaveFailures = 0; if (was) setEngineAlert(false); }
  else { g_tnPersist.fails++; window.__tnSaveFailures = (window.__tnSaveFailures || 0) + 1; setEngineAlert(true); if (g_tnPersist.local !== false) engineDebug("localStorage full - IndexedDB copy is the primary store now", { error: err }); tnScheduleRetry(); }
  g_tnPersist.local = localOk; g_tnPersist.lastErr = localOk ? "" : err; g_tnPersist.ok = localOk || g_tnPersist.idb === "ok" || g_tnPersist.idb === "pending";
  if (readOk) tnIdbSave(); else tnIdbHydrate(); /* the small storage could not be read: the big one is read and joined first, then written */ tnPaintBadge();
}
function watDayKey(ms) { return Math.floor((ms + 3600000) / 86400000); }
