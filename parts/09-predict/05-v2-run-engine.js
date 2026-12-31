/* PART of index.html. */
function tnV2RunEngine() {
  setEngineAlert(false);
  const table = tnV2El("results"); const lg = curLeague();
  const nameA = tnV2El("teamAName").value.trim(), nameB = tnV2El("teamBName").value.trim();
  AppState.nameA = nameA.split(",")[0] || "Player A"; AppState.nameB = nameB.split(",")[0] || "Player B";
  const stop = (why) => { table.style.display = "table"; table.innerHTML = '<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr><tr><td colspan="5" class="pred-noplay"></td></tr>'; table.rows[1].cells[0].textContent = "⚠ " + why; addIssue(why); };
  if (!lg) return stop("No league selected.");
  if (isDoubles(lg.name) || /\//.test(nameA + nameB)) return stop("Doubles are not modelled: the singles model would mix singles and doubles statistics.");
  if (!nameA || !nameB) return stop("Player names missing.");
  if (!AppState.lastFetch || AppState.lastFetch.league !== lg.key || normName(AppState.lastFetch.A) !== normName(nameA) || normName(AppState.lastFetch.B) !== normName(nameB)) return stop("Player history was not fetched for these players in this league. Press Fetch Stats.");
  if (AppState.fixture && tnStartedNow(AppState.fixture)) return stop("Match already started. The model is prematch only.");
  const bo = isFiniteVal(AppState.bo) ? Number(AppState.bo) : defaultBo(lg);
  const C = tnV2Category(lg), cal = tnV2Calibrate(C), format = tnV2Format(lg, bo, C);
  const W = tnV2PickWindow();
  try { tnLearnNote(W); } catch (_lnE) {}
  const cands = tnV2Candidates(cal, format, C);
  try { Object.assign(cands, tnShadowCandidates(cal, C, cands)); } catch (_shE) {} /* owner 12:13: x5/q5 + context LIVE immediately, learner learns from live results */
  const first = TNFormula.plays(cands), base = cands["5"], dists = {};
  Object.entries(cands).forEach(([k, x]) => { dists[k] = tnV2Distribution(Object.assign({}, cal, { c: x.c }), x.d, x.sigR, format); });
  const BW = tnV2BlendWeights(), bk = Object.keys(dists).filter((k) => BW.w[k] > 0), bTot = bk.reduce((s, k) => s + BW.w[k], 0);
  if (bk.length >= 2 && bTot > 0) {
    const wt = Object.fromEntries(bk.map((k) => [k, BW.w[k] / bTot])), avg = (f) => bk.reduce((s, k) => s + wt[k] * f(cands[k]), 0);
    dists["b" + TN_V2.window] = TNEngine.mixDistributions(bk.map((k) => ({ d: dists[k], w: wt[k] })));
    cands["b" + TN_V2.window] = { c: avg((x) => x.c), d: avg((x) => x.d), sigR: base.sigR, n: base.n, blend: wt, src: `blend of ${bk.length} models (${bk.map((k) => k + " " + Math.round(wt[k] * 100) + "%").join(", ")}; weights from ${BW.n} settled predictions)` };
  }
  const liveUse = typeof tnLiveSelect === "function" ? tnLiveSelect(cands, tnLiveFlags(), tnLeagueGroup(lg.cat, lg.name)) : null;
  const use = liveUse && (liveUse === "x5" || liveUse === "q5") ? liveUse
    : W.use !== TN_V2_FIRST && cands[W.use] ? W.use : liveUse || first;
  let sel = cands[use]; const st = base.st;
  try { if (typeof tnApplyLiveContext === "function" && window.__tnContext) { sel = tnApplyLiveContext(sel, window.__tnContext);
    dists[use] = tnV2Distribution(Object.assign({}, cal, { c: sel.c }), sel.d, sel.sigR, format); } } catch (_ctxE) {}
  if (use !== "5") st.src = sel.src;
  const sigR = sel.sigR, D = dists[use], M = TNEngine.marginals(D);
  const conf = tnV2Confidence(C), inputs = tnV2ReadInputs();
  g_tnEvalLeague = lg.name;
  const CB = tnV2Calibration(use), rows = tnV2Evaluate(M, inputs, conf, CB.use);
  const rowsMain = rows.slice();
  try { tnV2HalfRows(rows, M, inputs, conf, CB.use); } catch (_halfE) { console.warn("half-point line:", _halfE); }
  tnPriceRows(rows);
  /* Batch 3: a main line that fails price/edge may still play at another LISTED line (decision 16) */
  try { tnAltListedRows(rows, (key, line) => tnV2Evaluate(M, Object.assign({}, inputs, { [key]: Object.assign({}, inputs[key], { line, half: true }) }), conf, CB.use).find((x) => x.marketKey === key)); } catch (_altE) { console.warn("alternate listed line:", _altE); }
  /* Batch 3: 80% interval by propagating the gap uncertainty through the distribution at
     d +/- 1.2816*sig. sig is widened for a thin category: (1 - n/(n+300)) * 0.10^2 added
     in quadrature — 0.10 is a PLACEHOLDER (simulated, not measured) until interval
     coverage counters fit it. A blend propagates its averaged c/d. */
  try {
    const catW = C.n > 0 ? C.n / (C.n + TN_V2.priorN) : 0, sigEff = Math.sqrt(sigR * sigR + (1 - catW) * 0.01);
    const atLines = Object.assign({}, inputs); rows.forEach((r) => { if (isFiniteVal(r.line)) atLines[r.marketKey] = Object.assign({}, inputs[r.marketKey], { line: r.line, half: true }); });
    const shifted = (sgn) => tnV2Evaluate(TNEngine.marginals(tnV2Distribution(Object.assign({}, cal, { c: sel.c }), sel.d + sgn * 1.2816 * sigEff, 0, format)), atLines, conf, CB.use);
    tnAttachIntervals(rows, shifted(-1), shifted(1), { model: use, n: Array.isArray(sel.n) ? sel.n.slice() : null, categoryN: C.n, serveN: cands["s" + TN_V2.window] && cands["s" + TN_V2.window].serve ? cands["s" + TN_V2.window].serve.n : null, sigR: Math.round(sigEff * 1e4) / 1e4 });
  } catch (_intE) { console.warn("interval:", _intE); }
  window.__tnGroup = tnLeagueGroup(lg.cat, lg.name);
  try { tnApplyLiveCalibration(rows, window.__tnGroup, use); } catch (_calE) { console.warn("live calibration:", _calE); }
  tnHonestRows(rows, lg.cat);
  tnPriceRows(rows); /* re-asked at the honest chance / alternate line; a NO PLAY row is untouched */
  const pts = sel.pts || TNEngine.pointsFromGap(sel.c, sel.d);
  const byWindow = {};
  const probsOf = (Dx) => tnV2Evaluate(TNEngine.marginals(Dx), inputs, conf).map((r) => ({ k: r.marketKey, s1: r.eval.model ? r.eval.model.s1 : null, push: r.eval.model ? r.eval.model.push : null, proj: r.proj }));
  Object.entries(cands).forEach(([k, x]) => { const probs = probsOf(dists[k]);
    if (x.shadow && x.sigR > 0) { /* shadow candidate interval for the promotion judge coverage leg */
      const lo = probsOf(tnV2Distribution(Object.assign({}, cal, { c: x.c }), x.d - 1.2816 * x.sigR, 0, format));
      const hi = probsOf(tnV2Distribution(Object.assign({}, cal, { c: x.c }), x.d + 1.2816 * x.sigR, 0, format));
      probs.forEach((q, i) => { const a = lo[i] && lo[i].s1, b = hi[i] && hi[i].s1;
        if (Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(q.s1)) { q.qLo = Math.max(0.001, Math.min(q.s1, a, b)); q.qHi = Math.min(0.999, Math.max(q.s1, a, b)); } });
    }
    byWindow[k] = { d: x.d, c: x.c, sigR: x.sigR, n: x.n, nEff: x.nEff !== undefined ? x.nEff : Array.isArray(x.n) ? Math.min(x.n[0], x.n[1]) : null, probs }; });
  const sv = cands["s" + TN_V2.window] ? cands["s" + TN_V2.window].serve : null;
  const model = { build: TN_V2.build, engine: TNEngine.VERSION, C, cal, format, st, sigR, pts, M, conf, byWindow, lost: D.lost, W, use, context: window.__tnContext ? window.__tnContext.summary : null, serve: sv, useServe: use === "s" + TN_V2.window, calib: CB, liveLearn: { group: window.__tnGroup, calibrated: rows.filter((r) => r.calibLive).length, pMarketKnown: rows.filter((r) => r.pMarket > 0).length }, blend: BW, params: { tau: tnV2P("tau"), n0: tnV2P("n0"), h2hK: tnV2P("h2hK") } };
  g_tnV2Last = { lg, nameA, nameB, model, rows, at: Date.now() };
  window.__tnLastModel = { league: lg.name, bo, model, C };
  rows.forEach((r) => { r.model = model; });
  tnV2ApplyRules(rows, rowsMain, lg);
  { const h = rows.find((r) => /^LEAGUE (TRUST NOT LOADED|PAUSED)/.test(String(r.reason || ""))); window.__tnHeld = h && AppState.fixture ? { f: AppState.fixture, lg: lg.name, why: String(h.reason) } : null; }
  /* the learners judge the pick that is shown, not the row before the half point and the honest chance */
  rowsMain.forEach((r) => { const q = rows.find((x) => x.marketKey === r.marketKey); if (q && q !== r) r.playedAs = q; });
  /* Design: A market SportyBet does not offer for the match is not predicted or shown. */
  const offered = rows.filter((r) => !(r.line === null && /No bookmaker line/.test(String(r.reason || ""))));
  /* Design: a line typed by hand is a test of the user; nothing is saved from it, and the learners never see it */
  const typed = tnTypedLine() || tnOnlyShown(); /* nor does a match that is only shown (tnShowPredicted) write a second record */
  if (!offered.length) { if (!typed) tnV2LedgerRecord(lg, nameA, nameB, model, rowsMain, inputs); return stop("No lines are listed for this match yet, so nothing is predicted."); }
  tnV2RenderRows(table, offered, lg, nameA, nameB, model);
  const f0 = AppState.fixture, fin = f0 && !typed ? tnSavedOf(offered, lg) : null;
  if (fin) tnSavedPut([Object.assign({ id: String(f0.eventId), t: Number(f0.start), at: Date.now() }, fin)]);
  if (!typed) tnV2LedgerRecord(lg, nameA, nameB, model, rowsMain, inputs, fin);
  setTimeout(() => { try { table.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (_e) {} }, 300);
}
/* Design: The results table is Pick, Projection, Edge, Grade, Prediction; tap a prediction for its reason. No notes
   under it. */
const TN_V2_SHORT = { tg: "Total Games", gh: "Game Handicap", sh: "Set Handicap", ft: "1st Set Total Games", fh: "1st Set Handicap" };
function tnLockHistory() {
  let h = 0;
  const rows = ((typeof g_tracker !== "undefined" && g_tracker && g_tracker.picks) || []).map((r) => {
    if (!r || !r.marketKey || r.lean || r.resultStatus === "void" || r.resultStatus === "superseded" || r.lineSrc === "Manual" /* typed by hand: nothing is learnt from it */) return null; /* a NO PLAY can never be the LOCK */
    const match = String(r.leagueKey || r.league || "") + "|" + String(r.eventId || r.signature || "");
    const res = String(r.resultStatus || "pending").toLowerCase();
    const old = typeof r.lockOld === "boolean" && r.lockRule ? r.lockOld : r.lockRule ? null : !!r.isLock;
    const k = [match, r.marketKey, res, old, r.prob, r.eventDate || r.createdAt, r.grade].join("|"); /* all that is used further on: a corrected chance or start counts anew */
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
    return { match: match, at: Number(r.eventDate) || Number(r.createdAt) || NaNv, league: r.leagueKey || r.league, market: r.marketKey, p: Number(r.prob), grade: r.grade, result: res, oldLock: old };
  }).filter(Boolean);
  return { rows: rows, sig: rows.length + ":" + h };
}
function tnLockOldChoose(g) { let best = -1; g.forEach((r, i) => { if (Number.isFinite(r.p) && (best < 0 || r.p > g[best].p)) best = i; }); return best; }
function tnLockRankChoose(rows, oldLock, lg) {
  const elig = rows.filter((p) => p.pick !== "NO PLAY" && Number.isFinite(p.pSide));
  elig.forEach((p) => { p.lockOld = p === oldLock; p.lockNew = false; p.lockRule = "current"; p.lockWhy = ""; });
  if (!oldLock || !window.LockRankV1) return oldLock;
  try {
    const hist = tnLockHistory(), lgKey = lg && (lg.key || lg.name) || "";
    const cands = elig.map((p) => ({ p: Number(p.qLo > 0 ? p.qLo : p.pSide), grade: p.grade, market: p.marketKey, league: lgKey })); /* LOCK ranks on the lower bound, like the grade */
    const res = window.LockRankV1.choose(cands, elig.indexOf(oldLock), hist.rows, { sig: hist.sig, oldChoose: tnLockOldChoose, gameMs: 4 * 3600e3 });
    elig.forEach((p, i) => { p.lockNew = i === res.newIdx; p.lockRule = res.rule; });
    const chosen = res.idx >= 0 ? elig[res.idx] : oldLock;
    chosen.lockWhy = window.LockRankV1.describe(res);
    return chosen;
  } catch (_e) { return oldLock; }
}
function tnV2RenderRows(table, rows, lg, nameA, nameB, model, showOnly) {
  table.style.display = "table";
  table.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
  const toTrack = [], sA = AppState.nameA || "Player A", sB = AppState.nameB || "Player B";
  let lock = null; const lockP = (p) => Number(p.qLo > 0 ? p.qLo : p.pSide); rows.forEach((p) => { if (p.pick !== "NO PLAY" && Number.isFinite(p.pSide) && (!lock || lockP(p) > lockP(lock))) lock = p; }); /* LOCK on the lower bound (decision 18) */
  lock = showOnly && rows.some((p) => p.isLock === true) ? rows.find((p) => p.isLock === true) : tnLockRankChoose(rows, lock, lg); /* a saved prediction keeps its own LOCK */
  rows.forEach((p) => {
    const e = p.eval, tr = table.insertRow(), isNo = p.pick === "NO PLAY"; p.isLock = p === lock;
    const k = p.marketKey, hcp = k === "gh" || k === "sh" || k === "fh";
    const name = k === "pa" ? sA + " Games" : k === "pb" ? sB + " Games" : TN_V2_SHORT[k] || p.name;
    const pr = Number(e.projection), ed = Number(p.edge);
    /* tennis has no home side: a handicap names the player it is played on */
    const proj = !Number.isFinite(pr) ? "NaN" : hcp ? (isNo ? (p.side === "A" || p.side === "B" ? "(" + (p.side === "B" ? sB : sA) + ")" : ed ? "(" + (ed > 0 ? sA : sB) + ")" : "NaN") : p.side === "B" ? sB : sA) : TableView.num(pr);
    const edge = TableView.edge(ed);
    const g = isNo ? "" : String(p.grade || "");
    [name, proj, edge].forEach((t) => { const td = document.createElement("td"); td.textContent = t; tr.appendChild(td); });
    const tdG = document.createElement("td"); tdG.textContent = /^[ABC]$/.test(g) ? g : "NaN"; tdG.className = /^[ABC]$/.test(g) ? "conf-" + g.toLowerCase() : "conf-none"; tr.appendChild(tdG);
    const td = document.createElement("td"); td.style.whiteSpace = "nowrap"; td.style.fontSize = "11px";
    td.className = isNo ? "pred-noplay" : p.side === "A" ? "pred-home" : p.side === "B" ? "pred-away" : p.side === "UNDER" ? "pred-under" : "pred-over"; if (isNo) td.style.opacity = "0.85";
    const wrap = document.createElement("div"); wrap.style.display = "inline-block"; const sp = document.createElement("span");
    sp.textContent = isNo ? "NO PLAY ⓘ" : p.pick; if (p.isLock && !isNo) { sp.appendChild(document.createTextNode(" ")); const l = document.createElement("span"); l.className = "lock"; l.textContent = "🔒"; sp.appendChild(l); }
    const det = tnV2Explain(p, model); TableView.toggle(sp, det);
    wrap.appendChild(sp); wrap.appendChild(det); td.appendChild(wrap); td.title = p.reason; tr.appendChild(td);
    if (!isNo) toTrack.push(p);
  });
  if (showOnly) return;
  tnPublishPicks(rows.map((r) => Object.assign({}, r, { edge: Number.isFinite(r.edge) ? r.edge : NaNv, prob: Number.isFinite(r.pSide) ? r.pSide * (1 - (r.push || 0)) : null })), AppState.fixture, nameA, nameB);
  if (lg && (toTrack.length || AppState.fixture) && !tnOnlyShown()) trackPicks(toTrack, lg, nameA, nameB);
}
function tnV2Explain(p, m) {
  /* Design: "Why this pick" shows only the grade, the H2H check, projection vs edge, and Required. */
  const d = document.createElement("details"); d.className = "why-pick-details"; const s = document.createElement("summary"); s.style.display = "none"; d.appendChild(s);
  const ul = document.createElement("ul"); ul.className = "why-pick-list";
  const isNo = p.pick === "NO PLAY", more = [], q = p.h2hQ, A = AppState.nameA || "Player A", B = AppState.nameB || "Player B";
  const pr = isFiniteVal(p.eval && p.eval.projection) ? Number(p.eval.projection) : NaNv, ed = isFiniteVal(p.edge) ? Number(p.edge) : NaNv, ab = p.marketKey === "gh" || p.marketKey === "sh" || p.marketKey === "fh", ln = isFiniteVal(p.line) ? Number(p.line) : NaNv;
  const need = Math.max(isFiniteVal(p.minEdge) ? Number(p.minEdge) : TN_V2.minEdge, Number(p.honestFrom) > 0 ? Number(p.honestFrom) - 0.5 : 0); /* with the honest chance live, the higher of the two is what a pick needs */
  if (!window.TN_SHADOW && AppState.fixture && AppState.fixture.eventId) { let l1 = ""; try { l1 = tnOnePick.boxLine(p, [AppState.fixture.eventId]); } catch (_ln) {} if (l1) more.push(l1); }
  const intLab = typeof tnIntervalLabel === "function" ? tnIntervalLabel(p) : ""; if (intLab) more.push(intLab); /* chance + range + evidence, plain words, no price */
  const facts = TableView.why({ lockWhy: p.isLock && !isNo ? p.lockWhy : "", grade: isNo ? "" : p.grade || "NaN", noPlay: p.reason, chance: p.pSide,
    h2h: !q ? "OFF" : q.status === "GAP" ? "GAP" : q.status === "UNAVAILABLE" ? "NONE" : { hits: q.hits, used: q.decided, need: q.required, result: q.status === "PASS" ? "passed" : "failed" }, form: q && q.form && q.form.text ? { text: q.form.text.replace(/Team /g, "Player "), status: q.form.status } : null, games: "matches",
    projection: !Number.isFinite(pr) ? "" : ab ? TableView.margin(pr, A, B) : TableView.num(pr), line: !Number.isFinite(ln) ? "" : ab ? TableView.hcpPick(p.side === "B" || !p.side && ed < 0 ? "away" : "home", A, B, ln) : String(ln), edge: TableView.edge(ed), unit: p.marketKey === "sh" ? " sets" : " games",
    required: "win chance " + ((0.5 + need) * 100).toFixed(1) + "%" + (isFiniteVal(p.pSide) && Number(p.pSide) > 0 ? " (this pick " + (Number(p.pSide) * 100).toFixed(1) + "%)" : ""), more });
  facts.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
  const b = document.createElement("div"); b.className = "why-pick-body"; b.appendChild(ul); d.appendChild(b); return d;
}
