/* PART of index.html. */
/* Design: while the league records are missing every pick is held as NO PLAY, so they are asked for again after half a minute, not after a quarter of an hour, and what was held is predicted again as soon as they are there. */
function tnLoadLeagueTrust(force) {
  if (g_tnTrustP) return g_tnTrustP;
  if (!force && Date.now() - g_tnTrustAt < 15 * 60000) return Promise.resolve(g_tnTrust);
  g_tnTrustAt = Date.now();
  g_tnTrustP = (async () => {
    let came = false;
    try {
      const ask = fetch(TN_WORKER_URL + "/tn/league-trust", { cache: "no-store" }).then((r) => r.json());
      const j = await (typeof setTimeout === "function" ? Promise.race([ask, new Promise((_r, no) => setTimeout(() => no(new Error("the league records did not answer in time")), 15000))]) : ask);
      if (j && j.ok && j.leagues && typeof j.leagues === "object" && !Array.isArray(j.leagues)) { /* the learnt minimum edges come with the league records: no pick is made on the records without them */ tnTakeMinEdge(j.edges); delete j.edges; j.leagues = tnCleanEntries(j.leagues); g_tnTrust = Object.assign({}, j, { fetchedAt: Date.now() }); try { localStorage.setItem(TN_TRUST_KEY, JSON.stringify(g_tnTrust)); } catch (_s) {} came = true; }
    } catch (e) { }
    g_tnTrustP = null;
    if (g_tnTrustT) { clearTimeout(g_tnTrustT); g_tnTrustT = null; }
    if (!tnTrustKnown()) {
      const wait = Math.min(300000, 30000 * Math.pow(2, Math.min(4, g_tnTrustTries++))); g_tnTrustAt = Date.now() - 15 * 60000 + 30000;
      if (typeof setTimeout === "function") g_tnTrustT = setTimeout(() => { g_tnTrustT = null; tnLoadLeagueTrust(true); }, wait);
    } else { g_tnTrustTries = 0; if (came) tnTrustCame(); }
    return g_tnTrust;
  })();
  return g_tnTrustP;
}
/* a prediction waits a moment for the records instead of being held for want of them */
function tnTrustReady(ms) { return tnTrustKnown() ? Promise.resolve(true) : Promise.race([tnLoadLeagueTrust(false).then(tnTrustKnown), new Promise((res) => setTimeout(() => res(tnTrustKnown()), ms || 8000))]); }
/* held for want of the records, or for a pause that is over: true for the text of a reason that no longer holds */
function tnHoldOver(text, league) { return tnTrustKnown() && (/LEAGUE TRUST NOT LOADED/.test(text) || /LEAGUE PAUSED by the learner/.test(text) && !tnLeaguePausedWhy(league)); }
function tnTrustCame() {
  try { document.dispatchEvent(new CustomEvent("league-trust")); } catch (_e) {}
  try { const h = window.__tnHeld; if (h && h.f && h.f === AppState.fixture && !window.TN_SHADOW && tnHoldOver(h.why, h.lg)) { window.__tnHeld = null; runEngine(); } } catch (_e) {}
}
function tnLeaguePausedWhy(name) {
  /* unknown trust is not "unpaused" (audit issue 293):
     until the learner's records have loaded (no cache, or cache older than 6h), every
     league is held as NO PLAY shadow, so a paused league can never leak a real pick
     in the window before the fetch lands. */
  if (!tnTrustKnown()) { tnLoadLeagueTrust(false); return "LEAGUE TRUST NOT LOADED YET: picks are held as NO PLAY (shadow) until the learner's league records arrive, so a paused league cannot give a real pick before they load."; }
  const l = g_tnTrust.leagues[name];
  if (!l || l.state !== "paused") return "";
  return "LEAGUE PAUSED by the learner: " + l.wins + "/" + l.plays + " (" + Math.round((l.hit || 0) * 100) + "% vs " + Math.round((l.be || 0) * 100) + "% needed), " + l.score + " points. Shadow since pause: " + (l.sincePlays || 0) + " plays, " + (l.sinceScore || 0) + " points.";
}
function tnLeaguePauseRows(rows, lg) {
  const why = tnLeaguePausedWhy(lg && lg.name); if (!why) return rows;
  (rows || []).forEach((r) => { if (!r || r.pick === "NO PLAY") return; r.heldPick = r.pick; r.blockedPick = r.pick; r.pick = "NO PLAY"; r.grade = ""; r.leaguePaused = true; r.reason = why + (r.reason ? " " + r.reason : ""); });
  return rows;
}
/* Design: the Config lab of basketball and ice hockey; the server counts it with the league records (worker/config-lab.js). It only shows. */
function configLabHtml(list) {
  const E = escapeHtml, pct = (x) => Math.round(Number(x) * 1000) / 10 + "%";
  return (Array.isArray(list) ? list : []).filter((c) => c && typeof c === "object").map((c) => '<div class="row"><span>' + E(String(c.key)) + '<br><span class="muted">best ' + E(String(c.best)) + " " + pct(c.bestRate) + " (n" + Number(c.bestN) + ") vs " + E(String(c.worst)) + " " + pct(c.worstRate) + " (n" + Number(c.worstN) + ')</span></span><span class="tag ' + (c.proven ? "PROVEN" : "GATHERING") + '">' + (c.proven ? "PROPOSE" : "UNPROVEN") + "</span></div>").join("") || '<div class="muted">Needs history recorded under at least two different values of the same setting, 30+ results each.</div>';
}
async function tnReleaseLeague(btn) { const lg = btn && btn.dataset && btn.dataset.release; if (!lg) return; btn.disabled = true; btn.textContent = "Releasing…"; try { const r = await fetch(TN_WORKER_URL + "/tn/league-release", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ league: lg }) }); const j = await r.json(); if (!j || !j.ok) throw new Error((j && j.error) || ("HTTP " + r.status)); if (g_tnTrust && g_tnTrust.leagues && g_tnTrust.leagues[lg]) { g_tnTrust.leagues[lg].state = "ok"; g_tnTrust.leagues[lg].releasedAt = Date.now(); try { localStorage.setItem(TN_TRUST_KEY, JSON.stringify(g_tnTrust)); } catch (_s) {} } btn.textContent = "Released"; tnTrustCame(); if (typeof renderTracker === "function") renderTracker(); } catch (e) { btn.disabled = false; btn.textContent = "Release failed — tap again"; } }
function tnLeagueTrustHtml(row, muted) {
  const T = g_tnTrust, E = tnV2Esc;
  if (!T || !T.leagues) return muted("League trust not loaded yet. The worker checks every league hourly.");
  const R = Object.fromEntries(Object.entries(T.rules || {}).map(([k, v]) => [k, Number(v) || 0])), order = { paused: 0, probation: 1, trusted: 2, ok: 3, new: 4 }, lab = { paused: "⛔ PAUSED", probation: "🟡 PROBATION", trusted: "🟢 TRUSTED", ok: "OK", new: "NEW (learning)" };
  const list = Object.keys(T.leagues).map((k) => { const l = Object.assign({ lg: k }, T.leagues[k]); ["wins", "plays", "score", "sincePlays", "sinceScore"].forEach((x) => { l[x] = Number(l[x]) || 0; }); return l; }).sort((a, b) => (order[a.state] - order[b.state]) || (b.plays - a.plays));
  const rows = list.map((l) => row(E(l.lg), (lab[l.state] || E(l.state)) + " · " + l.wins + "/" + l.plays + " (" + Math.round((l.hit || 0) * 100) + "% vs " + Math.round((l.be || 0) * 100) + "%) · " + l.score + " pts · " + E(l.consistency && !/^(nan%?|—|–|-)$/i.test(String(l.consistency).trim()) ? l.consistency : "NaN") + (l.state === "paused" || l.state === "probation" ? (l.state === "paused" ? " · shadow since pause " : " · since probation began ") + (l.sincePlays || 0) + " plays, " + (l.sinceScore || 0) + " pts" : "") + (l.state === "paused" || l.state === "probation" ? ' <button type="button" class="tn-release" data-release="' + E(l.lg).replace(/"/g, "&quot;") + '" onclick="tnReleaseLeague(this)">Release</button>' : ""))).join("");
  const log = (Array.isArray(T.log) ? T.log : []).filter((e) => e && typeof e === "object").slice(0, 20).map((e) => row(fmtDT(e.at) + " · " + E(e.lg), E(e.from) + " → " + E(e.to) + ": " + E(e.why || ""))).join("");
  return muted("You can release any paused league yourself with its Release button; it reopens at once, is judged fresh from then, shadow learning continues, and auto-pause can pause it again on new evidence. Automatic. Every hour each league's last " + (R.WINDOW_DAYS || 60) + " days of settled picks are graded. A league with " + (R.MIN_JUDGE || 20) + "+ plays that wins less than " + Math.round((R.MIN_WIN_RATE || 0.55) * 100) + "% and whose 80% confidence hit rate stays below that, or that collapses over its last " + (R.RECENT || 20) + " plays, is PAUSED: its picks show NO PLAY but it keeps being predicted in the shadow. After " + (R.REGAIN_PLAYS || 15) + "+ shadow plays at or above that rate it goes on PROBATION (picks back on); " + (R.PROBATION_PLAYS || 15) + " good probation plays return it to OK, losing " + (R.PROBATION_LOSS || 4) + " points over at least " + (R.PROBATION_MIN_PLAYS || 8) + " probation plays pauses it again (a win earns about 0.8 point, a loss costs 1). A pause lasts at least " + (R.DWELL_HOURS || 24) + " hours and a league that earned its way back cannot be paused again for " + (R.REPAUSE_COOLDOWN_HOURS || 48) + " hours, so it never flaps. Consistent = 60%+ of 10-play blocks at or above that rate.")
    + (rows || muted("No settled picks yet.")) + muted("<b>Changes</b>") + (log || muted("No changes yet."));
}
