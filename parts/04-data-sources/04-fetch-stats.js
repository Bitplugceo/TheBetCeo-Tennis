/* PART of index.html. */
function tnRenderFetchNotes(items) { AppState.fetchNotes = (Array.isArray(items) ? items : []).filter(Boolean); }

/* LOCKED INPUT fetchStats: owner order, do not change. */
async function fetchStats() {
  const lg = curLeague(); const A = document.getElementById("teamAName").value.trim(), B = document.getElementById("teamBName").value.trim();
  if (!lg) return fetchDone("❌ Pick a match (or choose a league) first.", true);
  if (!A || !B || normName(A) === normName(B)) return fetchDone("❌ Enter two different players (Player A home, Player B away).", true);
  if (isDoubles(lg.name) || / \/ /.test(A + B)) return fetchDone("❌ Doubles are not modelled (no player history model) → NO PLAY.", true);
  const btn = document.getElementById("fetchBtn"); btn.disabled = true; const _gen = window.__tnMatchGen || 0; const stale = () => (window.__tnMatchGen || 0) !== _gen;
  if (AppState.fixture && /^sr:competitor:\d+$/.test(String(AppState.fixture.hid)) && /^sr:competitor:\d+$/.test(String(AppState.fixture.aid))) gismo("stats_team_versusrecent/" + String(AppState.fixture.hid).split(":")[2] + "/" + String(AppState.fixture.aid).split(":")[2], 3600000).catch(() => {});
  const f = AppState.fixture && normName(AppState.fixture.home) === normName(A) && normName(AppState.fixture.away) === normName(B) ? AppState.fixture : null;
  const historyCtx = tnHistoryTargetContext(lg, f); AppState.historyContext = historyCtx;
  AppState.fetchNotes = [];
  tnRenderFetchNotes(["Fetching the latest " + TN_CONFIG.lastN + " eligible singles results for " + A + " and " + B + ". Previous matchup notes have been cleared."], "ok");
  fetchSpin("Scanning recent records and selecting the latest " + TN_CONFIG.lastN + " eligible " + (historyCtx.cat || "competition") + " matches for " + A + " and " + B + "...");
  try {
    const [HA, HB, RT] = await Promise.all([loadPlayerHistory(A, f && f.hid, historyCtx), loadPlayerHistory(B, f && f.aid, historyCtx), fetchJson(TN_WORKER_URL + "/tn/ratings?names=" + encodeURIComponent(A + "|" + B) + "&ids=" + encodeURIComponent((f && f.hid || "") + "|" + (f && f.aid || "")), "Ratings(worker)", 10 * 60000, 15000).catch((e) => { reportSoftFailure("ratings", e); return null; })]);
    { const cut = f && isFiniteVal(Number(f.start)) ? Number(f.start) - 600000 : Infinity; HA.list = HA.list.filter((m) => m.t < cut); HB.list = HB.list.filter((m) => m.t < cut); }
    if (stale()) { engineDebug("stats for " + A + " v " + B + " discarded (match changed while loading)"); return; }
    AppState.ratings = RT && RT.rows ? { A: RT.rows[A] || null, B: RT.rows[B] || null, at: RT.at } : null; AppState.elo = RT && RT.elo ? { A: RT.elo[A] || null, B: RT.elo[B] || null } : null;
    AppState.eloS = RT && RT.eloS ? { A: RT.eloS[A] || null, B: RT.eloS[B] || null } : null; AppState.fatigue = (RT && RT.fatigue) || null; AppState.params = (RT && RT.params) || null;
    const pa = HA.list.slice(0, TN_CONFIG.lastN).map((m) => playerView(m, A)), pb = HB.list.slice(0, TN_CONFIG.lastN).map((m) => playerView(m, B));
    const now = Date.now();
    const fill = (s, arr) => {
      const k = sideKey(s);
      setVal(s + "GWon", arr.map((x) => x.gW).join(",")); setVal(s + "GLost", arr.map((x) => x.gL).join(","));
      setVal(s + "SWon" + k, arr.map((x) => x.won).join(",")); setVal(s + "SLost" + k, arr.map((x) => x.lost).join(","));
      setVal(s + "XtTb", arr.map((x) => x.tb).join(",")); setVal(s + "XtTot", arr.map((x) => x.total).join(","));
      setVal(s + "XtMtb" + k, arr.map((x) => x.mtb).join(",")); setVal(s + "XtDays" + k, arr.map((x) => Math.floor((now - x.t) / 86400000)).join(","));
      setTag(s + "AutoTag", arr.length > 0);
      const it = document.getElementById(s + "IntegrityTag"); if (it) { it.style.display = arr.length ? "inline" : "none"; it.style.color = arr.length >= TN_CONFIG.minGames ? "#2f8f4a" : "#d98a00"; it.textContent = "· " + arr.length + "/" + TN_CONFIG.lastN + " matches"; }
    };
    fill("a", pa); fill("b", pb);
    const h2 = await loadH2H(f, A, B, HA, HB, historyCtx);
    if (stale()) { engineDebug("H2H for " + A + " v " + B + " discarded (match changed)"); return; }
    AppState.h2h = h2.slice(0, 5); AppState.h2hScope = h2.scope || null; tnShowGames(tnGamesUsed(f, A, B, HA, HB, AppState.h2h, h2.scope)); const tnBefore = (m) => !(f && isFiniteVal(Number(f.start))) || m.t < Number(f.start) - 600000; AppState.hist = { A: HA.list.filter(tnBefore).slice(0, TN_CONFIG.lastN).map((m) => playerView(m, A)), B: HB.list.filter(tnBefore).slice(0, TN_CONFIG.lastN).map((m) => playerView(m, B)) }; AppState.histFull = { A: HA.list.filter(tnBefore).slice(0, TN_CONFIG.lastN).map((m) => playerView(m, A)), B: HB.list.filter(tnBefore).slice(0, TN_CONFIG.lastN).map((m) => playerView(m, B)) };
    setVal("aGH2H", AppState.h2h.map((x) => x.gW).join(",")); setVal("bGH2H", AppState.h2h.map((x) => x.gL).join(","));
    setVal("aSetH2H", AppState.h2h.map((x) => x.won).join(",")); setVal("bSetH2H", AppState.h2h.map((x) => x.lost).join(","));
    setTag("h2hAutoTag", h2.length > 0);
    AppState.lastFetch = { at: now, league: lg.key, leagueName: lg.name, category: historyCtx.cat, surface: historyCtx.surface, bestOf: historyCtx.bo, A, B, nA: pa.length, nB: pb.length, nH2H: h2.length, h2hScope: AppState.h2hScope };
    const errs = HA.errs.concat(HB.errs); const short = pa.length < TN_CONFIG.minGames || pb.length < TN_CONFIG.minGames;
    const notes = [
      `Recent form: last ${TN_CONFIG.lastN} eligible singles matches in ${historyCtx.cat || "the selected tour category"}${historyCtx.gender ? " (" + historyCtx.gender + ")" : ""}; same best-of ${historyCtx.bo}. Exact tournament may differ.`,
      `Surface: ${historyCtx.surface ? "restricted to " + historyCtx.surface : "not exposed by the selected fixture; no surface filter was applied"}.`,
      `${A}: ${pa.length}/${TN_CONFIG.lastN} eligible (${HA.eligibleCount || 0} matched from ${HA.rawCount || 0} raw; excluded ${Object.values(HA.excluded || {}).reduce((x,y)=>x+y,0)} by context). Source: ${HA.src.join(", ") || "none"}.`,
      `${B}: ${pb.length}/${TN_CONFIG.lastN} eligible (${HB.eligibleCount || 0} matched from ${HB.rawCount || 0} raw; excluded ${Object.values(HB.excluded || {}).reduce((x,y)=>x+y,0)} by context). Source: ${HB.src.join(", ") || "none"}.`,
      `H2H: ${AppState.h2h.length}/5 same-category, same-gender, same-format meeting(s) across tournaments (${AppState.h2hScope && AppState.h2hScope.categoryExcluded || 0} other-category/gender meeting(s) excluded); ${AppState.h2hScope && AppState.h2hScope.usedSurfaceOnly ? "same-surface sample used" : "all same-category surfaces retained (same-surface sample below three or surface unknown)"}.`,
      `Pick rule (engine v2): a market is picked when its win chance passes the minimum edge over 50% and confidence is not Low or Very low. H2H moves the strength from the first meeting, shrunk by h2hK. The form gate reads the last five matches only.`,
      `Only completed singles with valid set scores are admitted. Walkovers, cancellations, retirements and post-kickoff rows are not part of recent form.`
    ];
    if (historyCtx.cat && (!pa.length || !pb.length)) notes.push("No same-category history was found for one or both players; the final verification will return NO PLAY rather than mixing tours.");
    if (errs.length) notes.push("Provider partial errors: " + [...new Set(errs.map((x) => x.replace(/\(not JSON.*$/, "(blocked)")))].join("; "));
    tnRenderFetchNotes(notes, short ? "warning" : "ok");
    AppState.serve = await tnServeFetch(f, AppState.histFull); if (stale()) return;
    tnFastCapture(f, lg, pa.length, pb.length, notes);
    fetchDone(short ? "⚠️ Not enough history: " + A + " " + pa.length + "/" + TN_CONFIG.lastN + ", " + B + " " + pb.length + "/" + TN_CONFIG.lastN + " (needs " + TN_CONFIG.minGames + " each) → NO PLAY" : "Historical matches loaded for both players ✅ (" + pa.length + "/" + TN_CONFIG.lastN + " · " + pb.length + "/" + TN_CONFIG.lastN + " · H2H " + h2.length + ")", short);
  } catch (e) {
    const message = "Fetch failed: " + String(e && e.message || e);
    tnRenderFetchNotes([message, "No new history was committed for this fetch. Check the Fetch & Network and Debug Brain sections for provider details."], "warning");
    fetchDone("❌ " + message + ". Tap Fetch Stats to retry.", true, true);
  }
  finally { tnSyncFetchBtn(); }
}
/* END LOCKED INPUT */

/* LOCKED INPUT tnServeFetch: owner order, do not change. */
async function tnServeFetch(f, H) {
  try {
    const seen = new Set(), ids = [];
    ["A", "B"].forEach((s) => ((H && H[s]) || []).forEach((v) => { const id = String((v.m && v.m.id) || "").replace(/^sr:match:/, ""); if (/^\d{1,12}$/.test(id) && !seen.has(id)) { seen.add(id); ids.push(id + "@" + Math.round(v.t)); } }));
    const fid = f && String(f.eventId || "").replace(/^sr:match:/, ""), fx = fid && /^\d{1,12}$/.test(fid) && Number(f.start) > 0 ? fid + "@" + Math.round(Number(f.start)) : "";
    if (!ids.length && !fx) return null;
    const j = await fetchJson(TN_WORKER_URL + "/tn/serve?ids=" + encodeURIComponent(ids.slice(0, 10).join(",")) + (fx ? "&fixture=" + encodeURIComponent(fx) : ""), "Serve stats(worker)", 30 * 60000, window.TN_SHADOW ? 20000 : 5000);
    return j && j.ok ? { rows: j.rows || {}, ground: j.ground || null } : null;
  } catch (e) { try { reportSoftFailure("serve", e); } catch (_e) {} return null; }
}
/* END LOCKED INPUT */

const TN_FAST_MAX_AGE = 6 * 3600e3;
/* Design: numbers are saved with the other matches of both players that are still to be played before this one; once such a match is over they are not used any more. A match counts as over three hours after its start */
function tnNextOf(f) { const ids = [f && f.hid, f && f.aid].filter((x) => /\d/.test(String(x || ""))).map(String), start = Number(f && f.start); return ((g_sbSnap && g_sbSnap.events) || []).filter((c) => String(c.id) !== String(f.eventId) && Number(c.t) < start - 36e5 && (ids.includes(String(c.hid)) || ids.includes(String(c.aid)))).map((c) => Number(c.t)); }
/* LOCKED NOTE #13: chosen by the owner, see LOCKED-NOTES.md. */
function tnPlayedSince(nx, at, start) { return GamesUsed.playedSince((Array.isArray(nx) ? nx : []).map((t) => ({ t })), Number(at), Date.now(), Number(start), 3 * 3600e3); }
