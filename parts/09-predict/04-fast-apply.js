/* PART of index.html. */
/* the matches behind the numbers of the chosen match, for the small list under the boxes */
function tnGamesUsed(f, A, B, HA, HB, h2, scope) {
  try {
    const row = (name) => (m) => { const v = playerView(m, name); return { t: m.t, home: null, opp: "v " + String(v.opp || "unknown"), my: v.gW, their: v.gL, note: String(m.lg || "") }; };
    const side = (name, H) => { const rows = H.list.slice(0, TN_CONFIG.lastN).map(row(name)), left = Math.max(0, (Number(H.rawCount) || 0) - (Number(H.eligibleCount) || 0)); return { name, rest: null, rows, notes: [left ? left + " more matches were read and left out: another tour, another number of sets, another surface, or not finished." : ""] }; };
    const S = scope || {}; return { about: "Finished singles of the same tour and the same number of sets. The scores are games won and lost.", sides: [side(A, HA), side(B, HB)], h2h: { rows: h2.map((v) => ({ t: v.t, home: null, opp: A + " v " + B, my: v.gW, their: v.gL, note: String(v.m && v.m.lg || "") })), notes: [S.categoryExcluded ? S.categoryExcluded + " meeting(s) of another tour left out." : "", S.usedSurfaceOnly ? "Only meetings on the same surface: " + S.surface + "." : "", S.failed ? "The list of meetings did not load completely." : ""] } };
  } catch (e) { reportSoftFailure("games-used", e); return null; }
}
function tnShowGames(x) { try { AppState.gamesUsed = x || null; GamesUsed.show(x ? document.getElementById("h2hSection") : null, x || null); } catch (_e) {} }
let g_tnFast = { at: 0, rows: null, p: null };
function tnFastIds() { const ids = []; ["a", "b"].forEach((s) => { const k = sideKey(s); [s + "GWon", s + "GLost", s + "SWon" + k, s + "SLost" + k, s + "XtTb", s + "XtTot", s + "XtMtb" + k, s + "XtDays" + k].forEach((x) => ids.push(x)); }); return ids.concat(["aGH2H", "bGH2H", "aSetH2H", "bSetH2H"]); }
function tnFastCapture(f, lg, nA, nB, notes) {
  try {
    if (!f || !lg || !AppState.lastFetch || AppState.h2hScope && AppState.h2hScope.failed || !AppState.ratings || !AppState.serve) return null; /* a copy with a gap would be shown for hours */
    const inputs = {}; tnFastIds().forEach((id) => { const el = document.getElementById(id); if (el) inputs[id] = String(el.value || ""); });
    const snap = { v: 1, id: String(f.eventId), at: Date.now(), start: Number(f.start), lg: lg.key, A: f.home, B: f.away, nA, nB, inputs, ratings: AppState.ratings || null, elo: AppState.elo || null, eloS: AppState.eloS || null, fatigue: AppState.fatigue || null, params: AppState.params || null, h2h: AppState.h2h || [], h2hScope: AppState.h2hScope || null, nx: tnNextOf(f), gu: AppState.gamesUsed || null, hist: AppState.hist || null, histFull: AppState.histFull || null, serve: AppState.serve || null, lastFetch: AppState.lastFetch, historyContext: AppState.historyContext || null, notes: (notes || []).slice(0, 10) };
    if (window.TN_SHADOW) (window.__tnFastCaptured = window.__tnFastCaptured || []).push(snap);
    return snap;
  } catch (_e) { return null; }
}
async function tnFastRows(id) {
  const k = String(id || ""); g_tnFast.rows = g_tnFast.rows || {}; g_tnFast.seen = g_tnFast.seen || {};
  if (g_tnFast.seen[k] && Date.now() - g_tnFast.seen[k] < 10 * 60e3) return g_tnFast.rows;
  try { const j = await fetchJson(TN_WORKER_URL + "/tn/fast?id=" + encodeURIComponent(k), "Fast predict(worker)", 0, 8000); if (!j || !j.ok) return g_tnFast.rows; /* no answer: it may be asked again at once */ if (!(j.rows && j.rows[k])) delete g_tnFast.rows[k]; if (j.rows) Object.assign(g_tnFast.rows, j.rows); } catch (_e) { return g_tnFast.rows; }
  g_tnFast.seen[k] = Date.now(); g_tnFast.at = Date.now(); return g_tnFast.rows;
}
function tnFastUsable(s, f, lg, now) { return !!(s && f && lg && String(s.id) === String(f.eventId) && s.lg === lg.key && normName(s.A) === normName(f.home) && normName(s.B) === normName(f.away) && Number(f.start) > now && now - Number(s.at) <= TN_FAST_MAX_AGE && now >= Number(s.at) - 60e3 && !tnPlayedSince(s.nx, s.at, f.start) && s.inputs && tnFastIds().every((id) => typeof s.inputs[id] === "string")) /* a saved row that is not whole is fetched anew */; }
async function tnFastApply(f) {
  if (window.TN_SHADOW || window.__tnFastForceFull) { window.__tnFastForceFull = false; return false; }
  const lg = curLeague(); const gen = window.__tnMatchGen || 0; let rows = null;
  try { rows = await tnFastRows(f.eventId); } catch (_e) { return false; }
  if (gen !== (window.__tnMatchGen || 0) || AppState.fixture !== f) return false;
  const s = rows && rows[String(f.eventId)]; const now = Date.now();
  if (!tnFastUsable(s, f, lg, now)) return false;
  tnFastIds().forEach((id) => setVal(id, s.inputs[id]));
  AppState.ratings = s.ratings || null; AppState.elo = s.elo || null; AppState.eloS = s.eloS || null; AppState.fatigue = s.fatigue || null; AppState.params = s.params || null; AppState.h2h = s.h2h || []; AppState.h2hScope = s.h2hScope || null; AppState.hist = s.hist || null; AppState.histFull = s.histFull || s.hist || null; AppState.serve = s.serve || null; AppState.historyContext = s.historyContext || null;
  AppState.lastFetch = Object.assign({}, s.lastFetch, { fast: true, savedAt: s.at });
  ["a", "b"].forEach((x) => { const n = x === "a" ? Number(s.nA) || 0 : Number(s.nB) || 0; setTag(x + "AutoTag", n > 0); const it = document.getElementById(x + "IntegrityTag"); if (it) { it.style.display = n ? "inline" : "none"; it.style.color = n >= TN_CONFIG.minGames ? "#2f8f4a" : "#d98a00"; it.textContent = "· " + n + "/" + TN_CONFIG.lastN + " matches"; } });
  setTag("h2hAutoTag", (s.h2h || []).length > 0);
  AppState.fetchNotes = s.notes || []; tnShowGames(s.gu);
  const mins = Math.max(1, Math.round((now - s.at) / 60000)); const age = mins < 90 ? mins + " min" : Math.round(mins / 60) + " h";
  try { AFDB.log("SUCCESS", "FETCH", "Fast predict: stats saved by the automatic run " + age + " ago (" + f.home + " v " + f.away + ")"); } catch (_e) {}
  setStatusHTML('<div style="font-weight:bold;">⚡ Using the stats saved by the automatic prediction ' + age + " ago (no stats fetch): " + escapeHtml(f.home) + " " + (Number(s.nA) || 0) + "/" + TN_CONFIG.lastN + " • " + escapeHtml(f.away) + " " + (Number(s.nB) || 0) + "/" + TN_CONFIG.lastN + '. <button type="button" id="tnFastRefreshBtn" style="margin-left:6px;padding:2px 8px;font-size:12px;">Refresh stats</button></div>', "ok");
  setTimeout(() => { const b = document.getElementById("tnFastRefreshBtn"); if (b) b.onclick = () => { window.__tnFastForceFull = true; withErrorBoundary(fetchStats, "fetchStats_fastRefresh")(); }; }, 0);
  tnSyncFetchBtn();
  return true;
}

/* LOCKED INPUT fetchLines: owner order, do not change. */
async function fetchLines() { return tnV2FetchLines(); }
/* END LOCKED INPUT */
