/* PART of index.html. */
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
