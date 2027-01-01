/* PART of index.html. */
async function tnPullSaved(force) {
  if (TN_TEST_MODE || (!force && Date.now() - g_tnSavedPullAt < TN_SAVED_PULL_MS)) return 0;
  g_tnSavedPullAt = Date.now();
  try { const j = await tnSoon(fetch(TN_WORKER_URL + "/tn/predictions", { cache: "no-store" }).then((r) => r.json())); return j && j.ok ? tnSavedPut(j.rows) : 0; }
  catch (e) { reportSoftFailure("saved-predictions", e); return 0; }
}
function tnSavedOf(rows, lg) {
  const n4 = (v) => (v !== null && v !== undefined && Number.isFinite(Number(v)) ? Math.round(Number(v) * 1e4) / 1e4 : null);
  return { ...(tnForm.state.file ? {} : { nr: 1 }) /* made without the player ratings */, b: TN_V2.build, nx: tnNextOf(AppState.fixture), lg: lg.key, m: engineRule.tag(), nm: [normName(AppState.fixture && AppState.fixture.home || AppState.nameA), normName(AppState.fixture && AppState.fixture.away || AppState.nameB)] /* whose match it is */, p: tnLeaguePausedWhy(lg.name) ? 1 : 0, r: rows.filter((x) => x.line !== null && Number.isFinite(Number(x.line))).map((x) => {
    const play = x.pick !== "NO PLAY", q = x.h2hQ, z = { k: x.marketKey, ln: Number(x.midLine !== undefined ? x.midLine : x.line), pl: Number(x.line), rc: x.reach || null, dq: x.dq || null, nd: n4(x.minEdge), pr: n4(x.proj), ed: n4(x.edge), d: n4(x.diff), sd: x.side || "", s: n4(x.pSide), pm: x.pModel === undefined ? null : n4(x.pModel), pu: n4(x.push), pk: play ? x.pick : "", g: play ? x.grade : "", wy: String(x.reason || "").length > 600 ? String(x.reason).slice(0, 599) + "…" : String(x.reason || "") }; /* long enough for the whole reason; a cut is shown */
    if (x.midLine !== undefined) Object.assign(z, { mp: x.midPick, md: n4(x.midDiff), st: x.bufferSteps });
    if (x.qLo > 0 && x.qHi > 0) Object.assign(z, { ql: n4(x.qLo), qh: n4(x.qHi), ne: x.nEff === undefined ? null : x.nEff, ev: x.evidence || null });
    if (q) z.h = { status: q.status, hits: q.hits, decided: q.decided, required: q.required || null, form: q.form ? { status: q.form.status, text: q.form.text } : null };
    if (x.isLock) z.lk = 1;
    /* no price is stored (owner, 1 Jan 2027) */
    return z;
  }) };
}
/* a pick that was tracked before the DQ was saved shows that of its newest saved prediction */
function tnDqOf(p) { if (!p || p.dq) return p && p.dq || null; const x = tnSavedMap()[p.eventId], r = x && Array.isArray(x.r) && x.r.find((y) => y && y.k === p.marketKey); return r && r.dq || null; }
function tnSavedRows(ev, lg) {
  const now = Date.now(); if (!ev || !lg || !(Number(ev.t) > now)) return null;
  const x = tnSavedMap()[ev.id]; if (!x || x.b !== TN_V2.build || x.lg !== lg.key || x.m !== engineRule.tag() || !Array.isArray(x.r) || !(now - Number(x.at) <= TN_SAVED_MAX_AGE_MS) || tnPlayedSince(x.nx, x.at, ev.t) || !!x.p !== !!tnLeaguePausedWhy(lg.name)) return null;
  const like = (n, m) => String(n || "").split(" ").some((w) => w.length > 2 && normName(m).split(" ").includes(w)); /* another bookmaker may write a name shorter */
  if (Array.isArray(x.nm) && !(like(x.nm[0], ev.h) && like(x.nm[1], ev.a))) return null; /* other players, or the two the other way round: predicted again */
  const L = tnSbLines(ev), src = tnBookOf(ev.src), out = [], nA = String(ev.h).split(",")[0], nB = String(ev.a).split(",")[0];
  for (const m of TN_V2_MARKETS) {
    const q = L.main[m.k], z = x.r.find((y) => y && y.k === m.k);
    /* its line was there when the prediction was saved and is gone now: predicted again */
    if (!q) { if (z && z.ln !== null && z.ln !== undefined) return null; continue; }
    if (!z || Number(z.ln) !== Number(q.line)) return null;
    /* saved beside the main line, before the order "no buffer": predicted again */
    if (z.al || (Number(z.pl) !== Number(z.ln) && (!Number.isInteger(Number(z.ln)) || Math.abs(Number(z.pl) - Number(z.ln)) > 0.5))) return null; /* main line only: a saved alternate-line pick is predicted again */
    if (z.nd !== null && Math.abs(Number(z.nd) - tnMinEdgeFor(lg.name, m.k)) > 1e-3) return null;
    const listed = (ln) => L.all.find((y) => y.tnKey === m.k && y.marketId === q.marketId && Number(y.line) === ln), near = (ln) => { const y = listed(ln); return y && Object.assign({}, y, { line: Number(z.pl), specifier: tnHalfSpec(y.specifier, Number(z.pl)) }); };
    /* a .5 line made from a listed whole number is found again through that number */
    const leg = Number(z.pl) === Number(q.line) ? q : listed(Number(z.pl)) || near(Number(z.pl) - 0.5) || near(Number(z.pl) + 0.5); if (z.pk && !leg) return null;
    /* corrected to the 1 Jan 2027 rule: odds never decide. A saved pick that
       does not clear its percentage-point edge becomes NO PLAY; a saved
       NO PLAY stopped only by the old price rule stands again when its edge
       clears. Each such row is named in its reason. */
    const needEdge = Number(z.nd) >= 0 ? Number(z.nd) : TN_V2.minEdge, clears = Number(z.d) >= needEdge - 1e-9;
    if (z.pk && !clears) { z.pk = ""; z.g = ""; z.wy = String(z.wy || "") + " Corrected 1 Jan 2027: below its percentage-point edge, so NO PLAY."; }
    if (!z.pk && z.sd && clears && /price|pays|paying/i.test(String(z.wy || "")) && !/edge .* below|confidence|not yet verified|H2H|RECENT FORM|not offered on SportyBet|data error/i.test(String(z.wy || ""))) {
      z.pk = (TN_V2_AB.has(m.k) ? (z.sd === "A" ? nA : nB) : z.sd) + tnV2LineText(m.k, z.sd, Number(z.pl)); z.g = tnGradeOf(Number(z.ql) > 0 ? Number(z.ql) : Number(z.s));
      z.wy = String(z.wy || "") + " Corrected 1 Jan 2027: odds no longer decide and its edge clears, so the pick stands.";
    }
    const row = { marketKey: m.k, name: m.k === "pa" ? nA + " games" : m.k === "pb" ? nB + " games" : m.label, line: Number(z.pl), qLo: z.ql || null, qHi: z.qh || null, nEff: z.ne === undefined ? null : z.ne, evidence: z.ev || null, reach: z.rc || null, dq: z.dq || null, pick: z.pk || "NO PLAY", grade: z.g || "", side: z.sd, reason: q.suspended && !/suspended at the moment/.test(String(z.wy || "")) ? (z.wy ? z.wy + " " : "") + "(line suspended at the moment)" : z.wy, pSide: z.s, pRaw: z.pm === undefined || z.pm === null ? z.s : z.pm, prob: z.s === null ? NaN : z.s * (1 - (z.pu || 0)), push: z.pu || 0, diff: z.d, edge: z.ed === null ? NaN : z.ed, minEdge: z.nd, proj: z.pr, eval: { projection: z.pr, model: null }, h2hQ: z.h || null, isLock: !!z.lk, saved: true,
      meta: { source: ev.lb && ev.lb[m.k] || src, at: Number(ev.lm && ev.lm[m.k]) || Number(ev.la) || null, verified: tnLineVerified(ev.ot && ev.ot[m.k], q.line), suspended: !!q.suspended, sb: { eventId: ev.id, marketId: q.marketId, specifier: q.specifier, line: q.line, o1: q.s1.outcomeId, o2: q.s2.outcomeId } } };
    if (leg && leg !== q) Object.assign(row, { midLine: Number(z.ln), midPick: z.mp, midDiff: z.md, bufferSteps: z.st, bufferVersion: "TN-BUFFER-LINE-V1", bufferSb: { marketId: leg.marketId, specifier: leg.specifier, line: Number(leg.line), o1: leg.s1.outcomeId, o2: leg.s2.outcomeId } });
    out.push(row);
  }
  return out.length ? out : null;
}

let g_tnV2Last = null;
function tnH2HRequired(d) { return engineRule.need(d); }
function tnH2HFinal(h) {
  if (!h || !h.m || !Array.isArray(h.m.sets)) return null;
  const sets = h.home ? h.m.sets.map((x) => [x[0], x[1]]) : h.m.sets.map((x) => [x[1], x[0]]);
  return { sets, sa: Number(h.won), sb: Number(h.lost), gA: Number(h.own), gB: Number(h.oppG), total: Number(h.total), mtb: !!h.mtb };
}
function tnH2HQualify(r) {
  if (AppState.h2hScope && AppState.h2hScope.failed) return { status: "GAP", n: 0, hits: 0, decided: 0, pushes: 0, required: null, why: "the list of past meetings could not be loaded" };
  const list = (Array.isArray(AppState.h2h) ? AppState.h2h : []).slice(0, engineRule.MEETINGS);
  let hits = 0, against = 0, pushes = 0, n = 0;
  list.forEach((h) => { const g = tnV2Grade({ marketKey: r.marketKey, side: r.side, line: Number(r.line) }, tnV2Actual(r.marketKey, tnH2HFinal(h))); if (!g) return; n++; if (g === "win") hits++; else if (g === "loss") against++; else pushes++; });
  const decided = hits + against;
  if (!n) return { status: "UNAVAILABLE", n, hits, decided, pushes, required: null, why: "no same-format meeting" };
  if (decided < 2) return { status: "UNAVAILABLE", n, hits, decided, pushes, required: null, why: "fewer than 2 decided meetings" };
  const required = tnH2HRequired(decided);
  return { status: hits >= required ? "PASS" : "FAIL", n, hits, decided, pushes, required };
}
/* the last five matches on the pick's market, line and side: of both players, or of the one player a player market is about. Each match counts +1 for the pick, -1 against it, 0 on the line;
   player B's matches are turned round, so B stands on the B side */
function tnFormCheck(r) {
  const H = AppState.hist || {}, teams = {}, turn = (g) => g && { sets: g.sets.map((x) => [x[1], x[0]]), sa: g.sb, sb: g.sa, gA: g.gB, gB: g.gA, total: g.total, mtb: g.mtb };
  (r.marketKey === "pa" ? ["A"] : r.marketKey === "pb" ? ["B"] : ["A", "B"]).forEach((p) => { teams[p] = (H[p] || []).map((h) => { const g = tnH2HFinal(h), x = tnV2Grade({ marketKey: r.marketKey, side: r.side, line: Number(r.line) }, tnV2Actual(r.marketKey, p === "A" ? g : turn(g))); return x === "win" ? 1 : x === "loss" ? -1 : x === "push" ? 0 : null; }); });
  return engineRule.form(teams, 0, "OVER");
}
/* Design: Hard: a pick, in every market, stays only when the meetings and the last five matches both back it; without two meetings that decide the form decides alone (shared/one-rule.js).
   Normal: both are only shown. The page and the background run always start in Hard. */
function tnApplyPredMode(rows) {
  (rows || []).forEach((r) => {
    if (r && isFiniteVal(r.line)) { const h = AppState.hist || {}, n = (x) => (Array.isArray(x) ? x.length : 0); r.dq = DataQuality.count(Math.min(n(h.A), n(h.B)), !/^(UNAVAILABLE|GAP)$/.test(tnH2HQualify(r).status)); }
    /* how far the line may move before the 60% break, for both sides; counted for a NO PLAY too, because an easier line can bring the pick back */
    if (r && isFiniteVal(r.line)) r.reach = engineRule.reach(r.line, (l, up) => { const x = { marketKey: r.marketKey, side: TN_V2_AB.has(r.marketKey) ? (up ? "B" : "A") : up ? "OVER" : "UNDER", line: l }; return !engineRule.agree(tnH2HQualify(x), tnFormCheck(x)); });
    if (r && r.pick === "NO PLAY" && r.stopped) { r.h2hQ = tnH2HQualify(r); r.h2hQ.form = tnFormCheck(r); return; } /* stopped by the honest chance: what the meetings and the last five matches say is still shown and kept */
    if (!r || r.pick === "NO PLAY") return;
    const q = tnH2HQualify(r); r.h2hQ = q; q.form = tnFormCheck(r); const no = engineRule.agree(q, q.form);
    const txt = q.status === "GAP" ? "the list of past meetings could not be loaded, try again" : q.status === "UNAVAILABLE" ? "H2H unavailable (" + q.why + "): not applied" : "H2H " + q.hits + "/" + q.decided + " same-market meetings" + (q.required ? " (needs " + q.required + ")" : "") + (q.status === "PASS" ? ": passed" : ": failed"), form = "last five matches: " + q.form.text.replace(/Team /g, "Player ");
    if (no && engineRule.hard()) { r.blockedPick = r.pick; r.pick = "NO PLAY"; r.grade = ""; r.reason = (no === "meetings" ? "H2H QUALIFICATION: " + txt : "RECENT FORM: the last five matches do not back this pick: " + q.form.text.replace(/Team /g, "Player ")) + ". " + (r.reason || ""); return; }
    r.reason = (r.reason || "") + " " + txt + "; " + form + (no ? " (Normal mode: not applied)" : "") + ".";
  });
  return rows;
}
/* Design: A paused league is still predicted and still learnt from, so it can earn its way back. */
const TN_TRUST_KEY = "TN_LEAGUE_TRUST_V1";
const tnCleanEntries = (o) => { const out = {}; if (o && typeof o === "object" && !Array.isArray(o)) Object.keys(o).forEach((k) => { if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) out[k] = o[k]; }); return out; };
let g_tnTrust = (() => { try { const v = JSON.parse(localStorage.getItem(TN_TRUST_KEY) || "null"); const real = v && v.leagues && typeof v.leagues === "object" && !Array.isArray(v.leagues); if (real) v.leagues = tnCleanEntries(v.leagues); return real && Date.now() - Number(v.fetchedAt || 0) < 6 * 3600e3 ? v : null; } catch (_e) { return null; } })();
let g_tnTrustAt = 0, g_tnTrustP = null, g_tnTrustTries = 0, g_tnTrustT = null;
const tnTrustKnown = () => !!(g_tnTrust && g_tnTrust.leagues && typeof g_tnTrust.leagues === "object" && !Array.isArray(g_tnTrust.leagues) && !(Date.now() - Number(g_tnTrust.fetchedAt) > 6 * 3600000)); /* records older than six hours count as not loaded, also in a page that stays open */
