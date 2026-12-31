/* PART of index.html. */
async function onLeagueChange() {
  window.__tnLeagueBusy = (window.__tnLeagueBusy || 0) + 1;
  try { await tnOnLeagueChangeBody(); } finally { window.__tnLeagueBusy = Math.max(0, (window.__tnLeagueBusy || 1) - 1); }
}
async function tnOnLeagueChangeBody() {
  setEngineAlert(false);
  clearInputs();
  AppState.fixtures = [];
  const fs = document.getElementById("fixtureSelect"); if (fs) fs.innerHTML = '<option value="">- Select match -</option>';
  document.querySelectorAll(".section").forEach((s) => { s.classList.add("collapsed"); });
  const lg = curLeague();
  const fx = document.getElementById("fixtureSection"); if (fx) fx.style.display = lg ? "" : "none";
  tnSyncFetchBtn();
  AppState.bo = defaultBo(lg); accordionOpen(lg ? "fixtureSection" : "leagueSection"); { await loadFixtures(g_fixtureDay); }
}

let g_fixtureDay = 0;
function watDayBounds(dayOffset) { const s = (watDayKey(Date.now()) + dayOffset) * 86400000 - 3600000; return [s, s + 86400000]; }
let g_fxSeq = 0;
/* LOCKED INPUT loadFixtures: owner order, do not change. */
async function loadFixtures(dayOffset) {
  const seq = ++g_fxSeq;
  if (g_fixtureDay !== dayOffset && AppState.fixture) { clearInputs(); tnSyncFetchBtn(); } /* another day: the match of the first day is not chosen any more */
  g_fixtureDay = dayOffset;
  document.getElementById("fixturesTodayBtn").classList.toggle("active", dayOffset === 0);
  document.getElementById("fixturesTomorrowBtn").classList.toggle("active", dayOffset === 1);
  const lg = curLeague(); const sel = document.getElementById("fixtureSelect"); if (!sel) return;
  sel.innerHTML = '<option value="">Loading…</option>';
  const out = new Map(); const errs = []; let snap = null;
  try { snap = await tnSbSnapshot(); } catch (er) { errs.push(String(er && er.message || er)); }
  if (snap && seq === g_fxSeq) {
    g_leagueDay = tnSbDayLeagues(snap, dayOffset, TN_START_GRACE);
    if (lg && !g_leagueDay.has(lg.key)) errs.push(lg.name + " has no matches " + (dayOffset ? "tomorrow" : "today"));
    tnSbDay(snap, dayOffset, TN_START_GRACE).forEach((c) => {
      const nm = tnSbLeagueName(c), lgi = TN_LEAGUES[leagueKeyOf(nm)]; if (!lgi || (lg && lgi.key !== lg.key)) return;
      out.set(c.id, { eventId: c.id, home: c.h, away: c.a, hid: c.hid, aid: c.aid, start: c.t, ev: c, src: "SportyBet", lkey: lgi.key, surface: tnSurfaceKey(""), ground: "", competitionLevel: "", gender: String(tnGenderKeyFromLabel(nm, c.cat) || "").toLowerCase(), bestOf: tnBestOfValue(undefined), kept: { surface: tnSurfaceKey(c.surface || c.ground || ""), ground: String(c.ground || ""), indoor: typeof c.indoor === "boolean" ? c.indoor : null, competitionLevel: String(c.competitionLevel || ""), bestOf: tnBestOfValue(c.bestOf) || null, qual: c.ql === 1, tid: c.tid || "" } });
    });
  }
  if (seq !== g_fxSeq) return "__superseded__";
  document.getElementById("fixturesTodayBtn").classList.toggle("active", g_fixtureDay === 0); document.getElementById("fixturesTomorrowBtn").classList.toggle("active", g_fixtureDay === 1);
  AppState.fixtures = [...out.values()].sort((x, y) => x.start - y.start);
  sel.innerHTML = '<option value="">- Select match -</option>' + AppState.fixtures.map((f) => `<option value="${escapeHtml(f.eventId)}" data-home="${escapeHtml(f.home)}" data-away="${escapeHtml(f.away)}" data-event-date="${new Date(f.start).toISOString()}">${f.start <= Date.now() ? "⏳ " : ""}${fmtT(f.start)} ${escapeHtml(f.home)} vs ${escapeHtml(f.away)}</option>`).join("");
  if (AppState.fixture && AppState.fixtures.some((f) => String(f.eventId) === String(AppState.fixture.eventId))) sel.value = String(AppState.fixture.eventId); /* the chosen match stays chosen in a new list */
  renderLeagueOptions(); const n = AppState.fixtures.length; const age = tnSbAgeMin(snap); const pe = errs.length ? " Partial: " + [...new Set(errs.map((x) => x.replace(/\(not JSON.*$/, "(blocked)")))].join("; ") : "";
  if (n) fetchDone(`${n} upcoming match(es) ${dayOffset ? "tomorrow" : "today"} (WAT)${age === null ? "" : " · lines " + age + " min old"}.` + pe, false); else fetchDone("No upcoming fixtures found (live/finished matches are hidden)." + pe, true);
}
/* END LOCKED INPUT */
function tnStartedNow(f) { if (!f || !isFiniteVal(Number(f.start))) return false; const now = Date.now(); if (Number(f.start) > now) return false; return !(f.srNotStartedAt && now - f.srNotStartedAt < 10 * 60000); }
async function tnConfirmStart(f) {
  if (!f || !tnStartedNow(f)) return { started: false };
  if (!/^sr:match:\d+$/.test(String(f.eventId || ""))) return { started: true, why: "start time passed" };
  try {
    const j = await fetchJson(TN_WORKER_URL + "/sporty/live?ids=" + encodeURIComponent(f.eventId) + "&_=" + Date.now(), "Start check (Sportradar)", 1, 8000);
    const e = (((j && j.data && j.data.tournaments) || [])[0] || { events: [] }).events.find((x) => String(x.eventId) === String(f.eventId));
    if (e && Number(e.status) === 0) { f.srNotStartedAt = Date.now(); if (Number(e.startTime) > Date.now()) f.start = Number(e.startTime); engineDebug("Start moved / not started yet (Sportradar): " + f.home + " v " + f.away, { start: new Date(Number(f.start)).toISOString() }); return { started: false, moved: true }; }
    return { started: true, why: e ? "Sportradar: " + (e.matchStatus || (Number(e.status) === 3 ? "ended" : "in play")) : "start time passed and Sportradar has no not-started status" };
  } catch (er) { engineDebug("start check failed", { error: er && er.message || String(er) }); return { started: true, why: "start time passed (start check failed)" }; }
}
/* LOCKED INPUT onFixtureSelect: owner order, do not change. */
async function onFixtureSelect() {
  const sel = document.getElementById("fixtureSelect"); const f = AppState.fixtures.find((x) => String(x.eventId) === String(sel.value));
  clearInputs(); if (!f) { tnSyncFetchBtn(); return; }
  { const ls = document.getElementById("leagueSelect"); if (ls && f.lkey && TN_LEAGUES[f.lkey]) { if (!Array.from(ls.options).some((o) => o.value === f.lkey)) renderLeagueOptions(); ls.value = f.lkey; try { window.tnLeaguePicker && window.tnLeaguePicker.refresh && window.tnLeaguePicker.refresh(); } catch (_e) {} } }
  tnSyncFetchBtn();
  AppState.fixture = f; AppState.bo = Number(f.bestOf) === 5 ? 5 : Number(f.bestOf) === 3 ? 3 : defaultBo(curLeague());
  setVal("teamAName", f.home); setVal("teamBName", f.away);
  accordionOpen("fixtureSection");
  engineDebug("Fixture selected: " + f.home + " v " + f.away + " (" + f.eventId + ")");
  const gen = window.__tnMatchGen || 0;
  fetchSpin("Match selected. Reading both players' last 5 and H2H…");
  /* Design: lines and stats load side by side; the lines come from the list in memory, so they are on screen at once */
  const load = Promise.allSettled([withErrorBoundary(fetchLines, "fetchLines_pickFixture")(), (async () => {
    if (Number(f.start) <= Date.now()) { await tnConfirmStart(f); if (gen !== window.__tnMatchGen) return; }
    if (await tnFastApply(f)) return; if (gen === window.__tnMatchGen) await withErrorBoundary(fetchStats, "fetchStats_pickFixture")();
  })()]);
  window.__bbFixtureFetchP = load; tnTrackLoad(f, load); tnShowPredicted(f);
  return load;
}
/* END LOCKED INPUT */
/* Design: Run answers at once. A match with a saved prediction shows it immediately; pressed while the stats are still
   loading, Run is remembered and predicts the moment they are in, so it never has to be pressed twice. */
let g_tnLoad = null, g_tnRunQueued = 0;
const TN_RUN_NOTE_MS = 12000;
function tnTrackLoad(f, first) { const load = Promise.all([first, tnForm.ready()]); g_tnLoad = { f, load }; const done = () => { if (g_tnLoad && g_tnLoad.load === load) g_tnLoad = null; }; load.then(done, done); }
/* Owner's order of 30 Dec 2026: a chosen match that is predicted already shows its table by itself, as if Run was pressed. Until Run is pressed it is only shown: no pick is saved and the learner writes nothing. */
let g_tnShown = null;
function tnOnlyShown() { return !!g_tnShown && g_tnShown === AppState.fixture; }
function tnShowPredicted(f) {
  if (window.TN_SHADOW || AppState.fixture !== f || !tnSavedMap()[f.eventId]) return;
  g_tnShown = f; tnRequestRun().catch((e) => reportSoftFailure("show-predicted", e));
}
/* the Run button: it answers at once, and the lines of now are read beside it; when one moved, the match is predicted again (tnLinesRenewed) */
function tnRunPressed() { g_tnShown = null; const f = AppState.fixture; if (f && tnSbEvent(g_sbSnap, f.eventId)) tnLinesNow(f.eventId); if (g_sbSnap && Date.now() - g_sbSnapAt > 60000) tnSbSnapshot(true).catch((e) => reportSoftFailure("lines-on-run", e)); return tnRequestRun(); }
function tnRequestRun() {
  const f = AppState.fixture, id = ++g_tnRunQueued, lg = curLeague(), gen = window.__tnMatchGen || 0;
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
