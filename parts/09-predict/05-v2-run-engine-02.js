/* PART of index.html. */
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
  const facts = TableView.why({ lockWhy: p.isLock && !isNo ? p.lockWhy : "", grade: isNo ? "NaN" : p.grade || "NaN" /* NO PLAY grade is NaN (owner, all engines) */, noPlay: p.reason, chance: p.pSide,
    h2h: !q ? "OFF" : q.status === "GAP" ? "GAP" : q.status === "UNAVAILABLE" ? "NONE" : { hits: q.hits, used: q.decided, need: q.required, result: q.status === "PASS" ? "passed" : "failed" }, form: q && q.form && q.form.text ? { text: q.form.text.replace(/Team /g, "Player "), status: q.form.status } : null, games: "matches",
    projection: !Number.isFinite(pr) ? "" : ab ? TableView.margin(pr, A, B) : TableView.num(pr), line: !Number.isFinite(ln) ? "" : ab ? TableView.hcpPick(p.side === "B" || !p.side && ed < 0 ? "away" : "home", A, B, ln) : String(ln), edge: TableView.edge(ed), unit: p.marketKey === "sh" ? " sets" : " games",
    required: "win chance " + ((0.5 + need) * 100).toFixed(1) + "%" + (isFiniteVal(p.pSide) && Number(p.pSide) > 0 ? " (this pick " + (Number(p.pSide) * 100).toFixed(1) + "%)" : ""), more });
  facts.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
  const b = document.createElement("div"); b.className = "why-pick-body"; b.appendChild(ul); d.appendChild(b); return d;
}
