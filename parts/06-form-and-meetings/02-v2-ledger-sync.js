/* PART of index.html. */
/* what stands under WIN or LOSS; a pick settled before the score was kept shows its number or the margin */
function tnResultText(p) {
  if (!p || /^(void|pending)$/.test(String(p.resultStatus || "pending").toLowerCase())) return ""; if (p.score) return TableView.score(p.score);
  const a = Number(p.actual), k = p.marketKey; if (!isFiniteVal(p.actual)) return "";
  return k !== "sh" && k !== "gh" && k !== "fh" ? String(a) : a === 0 ? "level" : ((a > 0 ? p.homeTeam : p.awayTeam) || "Player") + " by " + Math.abs(a);
}
function tnV2SrcFilterHtml() {
  const src = window.__tnTrkSrc || "all";
  const b = (k, t) => `<button type="button" data-tn-src="${k}" aria-pressed="${src === k}" style="font-size:11px;font-weight:800;padding:3px 10px;border-radius:12px;border:1px solid var(--muted);cursor:pointer;${src === k ? "background:var(--tracker-strong, #333);color:var(--panel, #fff);" : "background:transparent;color:inherit;"}">${t}</button>`;
  return `<div id="bbAutoFilterBar" style="display:flex;gap:6px;margin:6px 0 2px;flex-wrap:wrap;">${b("all", "All")}${b("my", "My picks")}${b("auto", "Auto")}</div>`;
}
if (typeof document !== "undefined") document.addEventListener("click", (e) => { const t = e.target && e.target.closest && e.target.closest("[data-tn-src]"); if (!t) return; window.__tnTrkSrc = t.getAttribute("data-tn-src"); try { renderTracker(); } catch (_e) {} });

let g_tnV2LedgerSyncBusy = false;
function tnSyncState(kind, v) { const k = "TN_SYNC_AT_" + kind; try { if (v) { localStorage.setItem(k, JSON.stringify(v)); return v; } const o = JSON.parse(localStorage.getItem(k) || "null"); const past = (x) => (Number(x) > 0 && Number(x) <= Date.now() + 6e4 ? Number(x) : 0); /* a time that is still to come, from a clock that was wrong, is none */ return { full: past(o && o.full), day: past(o && o.day), at: past(o && o.at) }; } catch (_e) { return { full: 0, day: 0, at: 0 }; } }
async function tnV2LedgerSync() {
  if (TN_TEST_MODE || g_tnV2LedgerSyncBusy) return { skipped: true }; g_tnV2LedgerSyncBusy = true;
  const out = { pushed: 0, pulled: 0, results: 0, err: "" }; let again = false;
  /* the newer row of the server takes the place of the one here; a result that only this device has goes up again */
  const swap = (mine, w) => { const had = mine.result; Object.keys(mine).forEach((k) => { delete mine[k]; }); Object.assign(mine, w, { synced: true }); if (had && !mine.result) { mine.result = had; mine.synced = false; } else if (!had && mine.result) out.results++; out.pulled++; };
  try {
    const L = tnV2LedgerLoad(), asked = new Set();
    /* 200 at a time until all are sent; each match is sent once in a turn */
    for (let round = 0; round < 20; round++) { const todo = tnV2LedgerLoad().filter((x) => !x.synced && !asked.has(x.eventId)).slice(0, 200); if (!todo.length) break; todo.forEach((x) => asked.add(x.eventId));
      const r = await fetch(TN_V2.cbUrl + "/tn/ledger", { signal: AbortSignal.timeout(15000), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows: todo }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok) { const sent = new Map(todo.map((x) => [x.eventId, JSON.stringify(x)])); const L2 = tnV2LedgerLoad(); let ok = 0; L2.forEach((x) => { if (!sent.has(x.eventId)) return; if (sent.get(x.eventId) === JSON.stringify(x)) { x.synced = true; ok++; } else if (!x.synced) again = true; /* it changed while it was on its way: sent once more at once */ });
        (Array.isArray(j.newer) ? j.newer : []).forEach((w) => { const mine = w && L2.find((x) => x.eventId === w.eventId); if (mine && Number(w.at) > Number(mine.at) && Array.isArray(w.markets)) { swap(mine, w); ok--; } });
        tnV2LedgerSave(L2); out.pushed += Math.max(0, ok); }
      else { out.err = "push: " + (j && (j.error || j.message) || "HTTP " + r.status); break; }
    }
    /* Design: small downloads. A device reads the last 45 days once; after that it asks only for rows stored or settled
       since its last sync (2 h overlap), and once a day it compares the last 8 days with what it holds. */
    const now2 = Date.now(), P = tnSyncState("ledger"), first = !L.length || !(P.full > 0), daily = !first && now2 - P.day > 864e5, whole = first || daily;
    const since = now2 - (first ? 45 : Math.min(45, 8 + Math.floor(Math.max(0, now2 - P.at) / 864e5))) * 864e5; /* after a pause the days in between are asked too */
    const r2 = await fetch(TN_V2.cbUrl + "/tn/ledger?since=" + since + (whole ? "" : "&after=" + (P.at - 2 * 3600e3)), { signal: AbortSignal.timeout(15000), cache: "no-store" }); const j2 = await r2.json().catch(() => null);
    if (j2 && j2.ok && Array.isArray(j2.rows)) {
      const L3 = tnV2LedgerLoad(); const byId = new Map(L3.map((x) => [x.eventId, x])); let changed = false;
      j2.rows.forEach((w) => { if (!w || !w.eventId) return; const mine = byId.get(w.eventId);
        if (!mine) { const row = Object.assign({}, w, { synced: true }); L3.push(row); byId.set(w.eventId, row); /* the same match twice in one answer is one row */ out.pulled++; changed = true; }
        else {
          /* a newer prediction of another device takes the place of the older one, as on the server */
          if (Number(w.at) > Number(mine.at) && Array.isArray(w.markets)) { swap(mine, w); changed = true; }
          else if (!mine.result && w.result) { mine.result = w.result; out.results++; changed = true; }
        } });
      if (whole) {
      const got = new Set(j2.rows.map((w) => w && w.eventId));
      L3.forEach((x) => { if (x.synced && Number(x.start) >= since && Number(x.start) < Date.now() + 7 * 864e5 && !got.has(x.eventId)) { x.synced = false; changed = true; } });
      }
      let kept = true; if (changed) { L3.sort((a, b) => a.start - b.start); kept = tnV2LedgerSave(L3); }
      if (kept) /* what could not be saved is asked for again */ tnSyncState("ledger", { full: first ? now2 : P.full, day: whole ? now2 : P.day, at: now2 });
    } else if (!out.err) out.err = "pull: " + (j2 && (j2.error || j2.message) || "HTTP " + r2.status);
  } catch (e) { out.err = String(e && e.message || e); }
  finally { g_tnV2LedgerSyncBusy = false; }
  window.__tnV2LedgerSync = Object.assign({ at: Date.now() }, out);
  if (again && !out.err && typeof setTimeout === "function") setTimeout(() => { tnV2LedgerSync().catch(() => {}); }, 0);
  return out;
}

if (typeof window !== "undefined" && typeof setTimeout === "function" && !(typeof TN_TEST_MODE !== "undefined" && TN_TEST_MODE)) {
  setTimeout(() => { tnV2LedgerSync().catch(() => {}); }, 25000);
  setTimeout(() => { tnPullSaved(true).catch(() => {}); }, 1200);
  let syncedAt = 0; const both = () => { if (document.hidden) return; syncedAt = Date.now(); tnV2LedgerSync().catch(() => {}); tnPullSaved(false).catch(() => {}); };
  setInterval(both, 10 * 60000);
  document.addEventListener("visibilitychange", () => { if (Date.now() - syncedAt > 5 * 60000 || syncedAt > Date.now()) both(); }); /* back on the page: what was missed meanwhile is fetched at once, at most every five minutes */
  if ("serviceWorker" in navigator && /^https:/.test(location.protocol)) { try { navigator.serviceWorker.register("sw-app.js?v=20261221b").catch(() => {}); } catch (_e) {} }
}

