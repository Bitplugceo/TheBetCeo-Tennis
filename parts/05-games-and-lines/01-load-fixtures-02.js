/* PART of index.html. */
function tnRequestRun() {
  const f = AppState.fixture; if (typeof tnContextPrefetch === "function") tnContextPrefetch(f, curLeague() && curLeague().name); const id = ++g_tnRunQueued, lg = curLeague(), gen = window.__tnMatchGen || 0;
  if (f && !g_tnLoad && !AppState.lastFetch && !tnStartedNow(f)) tnTrackLoad(f, withErrorBoundary(fetchStats, "fetchStats_runRetry")());
  const L = g_tnLoad; if (!f || !L || L.f !== f) { runEngine(); return Promise.resolve(true); }
  const table = document.getElementById("results"), typed = tnTypedLine();
  const saved = typed ? null : tnSavedRows(tnSbEvent(g_sbSnap, f.eventId) || f.ev, lg), note = (t) => { if (table && !saved && id === g_tnRunQueued && AppState.fixture === f) { table.style.display = "table"; table.innerHTML = '<tr><td colspan="5"><span class="spinner"></span>' + t + "</td></tr>"; } };
  if (table && saved) { AppState.nameA = String(f.home).split(",")[0]; AppState.nameB = String(f.away).split(",")[0]; tnV2RenderRows(table, saved, lg, f.home, f.away, null, true); }
  else note("Predicting as soon as the last 5 are in…");
  const slow = setTimeout(() => note("The results source is slow for this match. It is predicted the moment its last 5 arrive…"), TN_RUN_NOTE_MS);
  return L.load.then(() => { clearTimeout(slow); if (id !== g_tnRunQueued || AppState.fixture !== f || gen !== (window.__tnMatchGen || 0) || (saved && !AppState.lastFetch)) return false; runEngine(); return true; });
}
window.tnRequestRun = tnRequestRun;
function tnSyncFetchBtn() { const b = document.getElementById("fetchBtn"); if (!b) return; const A = ((document.getElementById("teamAName") || {}).value || "").trim(), B = ((document.getElementById("teamBName") || {}).value || "").trim(); b.disabled = !(curLeague() && A && B); }

/* LOCKED INPUT loadH2H: owner order, do not change. */
async function loadH2H(f, A, B, HA, HB, targetCtx) {
  let gap = "";
  const cut = f && isFiniteVal(Number(f.start)) ? Number(f.start) - 600000 : Infinity; const rows = new Map();
  const id = (x) => { const m = String(x || "").match(/^sr:competitor:(\d{1,9})$/); return m && m[1]; };
  if (f && id(f.hid) && id(f.aid)) { try { const d = await gismo("stats_team_versusrecent/" + id(f.hid) + "/" + id(f.aid), 3600000); tnGismoEnrich(d).forEach((m) => { const r = fromGismo(m); if (r && r.t < cut) rows.set(r.id, r); }); } catch (e) { /* an answer without data is an answer; no answer is a gap in the list */ if (!/^Sportradar exception/.test(String(e && e.message))) gap = String(e && e.message || e); } }
  else gap = "the numbers of the players are missing, so their meetings could not be asked for";
  [...HA.list, ...HB.list].forEach((m) => { if (!rows.has(m.id) && m.t < cut && ![...rows.values()].some((y) => tnSameMatch(y, m))) rows.set(m.id, m); });
  const nA = tnNameKey(A), nB = tnNameKey(B), ctx = targetCtx || tnHistoryTargetContext(curLeague(), f);
  const pair = [...rows.values()].filter((m) => { const x = tnNameKey(m.h), y = tnNameKey(m.a); return ((x === nA && y === nB) || (x === nB && y === nA)) && Number(m.bo) === Number(ctx.bo); }).sort((x, y) => y.t - x.t);
  const all = pair.filter((m) => { const cat = String(m.tourCat || tnTourCatFromLabel(m.lg || "")); const gender = String(m.gender || tnGenderKeyFromLabel(m.lg || "", cat) || "").toLowerCase(); return !!cat && (!ctx.cat || cat.toLowerCase() === String(ctx.cat).toLowerCase()) && (!ctx.gender || gender === ctx.gender); });
  const sameSurface = ctx.surface ? all.filter((m) => tnSurfaceKey(m.surface || m.ground) === ctx.surface) : [];
  const useSurfaceOnly = !!ctx.surface && sameSurface.length >= 3;
  const chosen = (useSurfaceOnly ? sameSurface : all).slice(0, 5);
  const result = chosen.map((m) => playerView(m, A));
  result.scope = { meetings: all.length, pairMeetings: pair.length, categoryExcluded: pair.length - all.length, category: ctx.cat || "any-known-tour", gender: ctx.gender || "any", sameSurface: sameSurface.length, used: chosen.length, surface: ctx.surface || "unknown", usedSurfaceOnly: useSurfaceOnly, bestOf: ctx.bo, crossTournament: true, failed: chosen.length < 5 && gap || "" };
  return result;
}
/* END LOCKED INPUT */
