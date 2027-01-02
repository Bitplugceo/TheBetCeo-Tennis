/* PART of index.html. */
let g_leagueDay = null;
function renderLeagueOptions() {
  const sel = document.getElementById("leagueSelect"); if (!sel) return; const keep = sel.value;
  const list = Object.values(TN_LEAGUES).filter((l) => g_leagueDay && g_leagueDay.has(l.key)) /* selected day only (owner, all engines): no league without matches that day, not even the chosen one */.sort((a, b) => a.name.localeCompare(b.name));
  const groups = {}; list.forEach((l) => { const L = l.name.charAt(0).toUpperCase(); (groups[L] = groups[L] || []).push(l); });
  const note = !list.length ? '<option value="" disabled>' + escapeHtml(window.__tnLeagueNote || "No leagues with matches on this day") + "</option>" : "";
  sel.innerHTML = '<option value="">- Select League -</option>' + note + Object.keys(groups).sort().map((L) => `<optgroup label="── ${escapeHtml(L)} ──────────────────">` + groups[L].map((l) => `<option value="${l.key}">${escapeHtml(l.name)}</option>`).join("") + "</optgroup>").join("");
  if (keep && list.some((l) => l.key === keep)) sel.value = keep;
}
async function refreshLeagues() { try { const snap = await tnSbSnapshot(); g_leagueDay = tnSbDayLeagues(snap, g_fixtureDay, TN_START_GRACE); window.__tnLeagueNote = ""; renderLeagueOptions(); engineDebug("League list refreshed from the line list", { leagues: g_leagueDay.size, day: g_fixtureDay }); } catch (e) { reportSoftFailure("league-list", e); window.__tnLeagueNote = "No leagues yet: the line list is not available (" + String(e && e.message || e).slice(0, 90) + ")"; renderLeagueOptions(); } }

const _cache = new Map();
/* LOCKED INPUT fetchJson: owner order, do not change. */
async function fetchJson(url, label, ttlMs, timeoutMs) {
  ttlMs = ttlMs == null ? 60000 : ttlMs; /* 0 is an answer that must be fresh, not "one minute" */
  if (!(_cache.get(url) && Date.now() - _cache.get(url).t < ttlMs)) engineDebug("fetch start", { request: url.replace(/^https:\/\/[^/]+/, ""), timeoutMs: timeoutMs || 15000 });
  const c = _cache.get(url); if (c && Date.now() - c.t < ttlMs) return c.d;
  const _isWk = /\.workers\.dev\//.test(url); if (_isWk && (window.__tnRate429Until || 0) > Date.now()) throw new Error(label + " paused: Cloudflare rate limit (HTTP 429), retry in " + Math.ceil((window.__tnRate429Until - Date.now()) / 1000) + " s");
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), timeoutMs || 15000);
  const t0 = Date.now(); const _seq = fetchJson._seq = (fetchJson._seq || 0) + 1;
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: "application/json" } });
    const txt = await r.text(); let d = null; try { d = JSON.parse(txt); } catch (_e) {}
    g_fetchLog.unshift(`${new Date().toLocaleTimeString([], { hour12: false })} ${label} ${r.status} ${Date.now() - t0}ms ${url.slice(0, 160)}`); if (g_fetchLog.length > 150) g_fetchLog.length = 150; try { AFDB.log(r.ok ? "NET" : "ERROR", label, r.status + " · " + (Date.now() - t0) + "ms", url.slice(0, 200)); } catch (_e) {}
    if (_isWk) { if (r.status === 429) { window.__tnRate429Ms = Math.min(180000, (window.__tnRate429Ms || 7500) * 2); window.__tnRate429Until = Date.now() + window.__tnRate429Ms; window.__tnRate429At = Date.now(); } else if (r.ok && !(t0 < (window.__tnRate429At || 0))) { window.__tnRate429Ms = 0; window.__tnRate429Until = 0; } }
    if (!r.ok || !d) throw new Error(label + " HTTP " + r.status + (d ? "" : " (not JSON: " + txt.slice(0, 60) + ")"));
    if (ttlMs > 1000) { const _cur = _cache.get(url); if (!_cur || !(Number(_cur.seq) > _seq)) { _cache.delete(url); _cache.set(url, { t: Date.now(), d, seq: _seq }); while (_cache.size > 300) _cache.delete(_cache.keys().next().value); } }
    return d;
  } catch (e) {
    g_fetchLog.unshift(`${new Date().toLocaleTimeString([], { hour12: false })} ${label} FAIL ${String(e && e.message || e)} ${url.slice(0, 160)}`); if (g_fetchLog.length > 150) g_fetchLog.length = 150; try { AFDB.log("ERROR", label, "FAIL " + String(e && e.message || e), url.slice(0, 200)); } catch (_e) {}
    throw e;
  } finally { clearTimeout(to); }
}
/* END LOCKED INPUT */
const gismo = async (path, ttl) => {
  const pick = (j) => { const d = j && j.doc && j.doc[0]; return d && d.event !== "exception" ? { data: d.data } : { msg: d && d.data && d.data.message }; };
  const wu = TN_WORKER_URL + "/sr/gismo/" + path;
  for (let attempt = 0; attempt < 2; attempt++) {
    try { const r = pick(await fetchJson(wu, "Sportradar(worker)", ttl, attempt ? 20000 : 12000)); if ("data" in r) return r.data; _cache.delete(wu); break; } catch (_e) { _cache.delete(wu); }
  }
  const du = SR_GISMO + path; const r2 = pick(await fetchJson(du, "Sportradar", ttl));
  if (!("data" in r2)) { _cache.delete(du); throw new Error("Sportradar exception " + r2.msg); } return r2.data;
};
/* LOCKED INPUT sportyTN: owner order, do not change. */
const sportyTN = (route, ttl) => { const u = TN_WORKER_URL + "/sporty/" + route; return fetchJson(u, "SportyBet(worker)", ttl).then((j) => { if (!j || j.bizCode !== 10000) { _cache.delete(u); throw new Error("SportyBet " + (j && (j.error || j.message) || "bad response")); } return j.data; }); };
/* END LOCKED INPUT */
let g_sbSnap = null, g_sbSnapAt = 0, g_sbSnapP = null;
const TN_SB_SNAP_TTL = 4 * 60000, TN_SB_SNAP_OLD = 30 * 60000;
/* Design: nothing waits for a newer line list. The copy in memory answers at once; past TN_SB_SNAP_TTL it is renewed beside
   it (a few bytes when the worker has nothing newer). Only a first load, or a copy past TN_SB_SNAP_OLD, is waited for. */
/* LOCKED INPUT tnSbSnapshot: owner order, do not change. */
function tnSbSnapshot(force) {
  const age = Date.now() - g_sbSnapAt; if (!force && g_sbSnap && age < TN_SB_SNAP_TTL) return Promise.resolve(g_sbSnap);
  if (!g_sbSnapP) {
    const was = g_sbSnap;
    g_sbSnapP = (async () => {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000); /* a question that hangs ends after 20 seconds */
      try {
        const r = await fetch(TN_WORKER_URL + "/sporty/snapshot" + (was && was.at ? "?have=" + Number(was.ver || was.at) : ""), { cache: "no-store", signal: ctl.signal }); let j = null; try { j = await r.json(); } catch (_e) {}
        if (r.ok && j && j.same === true && was) { g_sbSnapAt = Date.now(); return g_sbSnap; }
        if (!r.ok || !j || !Array.isArray(j.events)) throw new Error("Line list unavailable (" + ((j && (j.message || j.error)) || "HTTP " + r.status) + ")");
        g_sbSnap = tnWithLive(j); g_sbSnapAt = Date.now(); window.__tnSbSnap = g_sbSnap; return g_sbSnap;
      } catch (e) { if (g_sbSnap) { reportSoftFailure("line-snapshot", e); return g_sbSnap; } throw e; } finally { clearTimeout(to); }
    })();
    g_sbSnapP.then((j) => { g_sbSnapP = null; if (was && j !== was) tnLinesRenewed(was, j); }, () => { g_sbSnapP = null; });
  }
  if (!force && g_sbSnap && age < TN_SB_SNAP_OLD) { g_sbSnapP.catch(() => {}); return Promise.resolve(g_sbSnap); }
  return g_sbSnapP;
}
/* END LOCKED INPUT */
