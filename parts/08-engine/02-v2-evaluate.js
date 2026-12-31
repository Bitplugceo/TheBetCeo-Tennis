/* PART of index.html. */
/* Design: lines only. The side with the higher win chance (pushes left out) is judged against an even 50%: it needs the
   minimum edge, enough history and a verified line. A market with no line is NO PLAY. */
function tnV2Evaluate(M, inputs, conf, calib) {
  const honestLive = ((typeof tnForm !== "undefined" && tnForm.honest && tnForm.honest()) || {}).state === "LIVE";
  return TN_V2_MARKETS.map((m) => {
    const inp = inputs[m.k];
    const badLine = Number.isNaN(inp.line) || (inp.line !== null && Math.abs(inp.line * 2 - Math.round(inp.line * 2)) > 1e-9);
    const r = TNEngine.evaluateMarket(m.k, M, badLine ? null : inp.line);
    if (calib && calib[m.k] && !honestLive) tnV2ApplyCalib(r, calib[m.k]); /* the honest chance learnt from the raw chance: the same difference is never pulled down twice */
    const label = m.k === "pa" ? (AppState.nameA || "Player A") + " games" : m.k === "pb" ? (AppState.nameB || "Player B") + " games" : m.label;
    const row = { marketKey: m.k, name: label, line: badLine ? NaNv : inp.line, proj: r.projection, fairLine: r.fairLine, eval: r, meta: inp.meta, conf: conf.level, pick: "NO PLAY", grade: "", side: "", reason: "", minEdge: tnMinEdgeFor(g_tnEvalLeague, m.k) };
    if (badLine) { row.reason = "The line is not a whole or half number (quarter lines are not supported)."; return row; }
    if (inp.line === null) { row.reason = "No bookmaker line: projection only."; return row; }
    if (!r.edge) { row.reason = "The line can only push: nothing to predict."; return row; }
    const best = r.edge.best, sideIdx = best === r.edge.s1 ? 0 : 1, side = m.s[sideIdx], pm = best.pModel, ab = TN_V2_AB.has(m.k);
    Object.assign(row, { side, pSide: pm, diff: best.diff, push: r.model.push, pRaw: pm });
    row.edge = ab ? (sideIdx === 0 ? 1 : -1) * ((m.k === "sh" ? TNEngine.meanOf(M.SM) : m.k === "fh" ? TNEngine.meanOf(M.FM) : TNEngine.meanOf(M.M)) + inp.line) : r.projection - inp.line;
    /* a line further from the prediction than any real result can reach is a data error, not a confident play. Totals too, by the owner's choice of 27 Dec 2026 */
    /* LOCKED NOTE #10: chosen by the owner, see LOCKED-NOTES.md. */
    const hcpBound = { gh: 20, sh: 4, fh: 7, tg: 20, pa: 12, pb: 12, ft: 8 }[m.k];
    if (hcpBound && Math.abs(row.edge) > hcpBound + (inp.half ? 0.5 : 0)) { /* the .5 line beside a good main line stands half a game further away */ row.pick = "NO PLAY"; row.grade = ""; row.reason = (ab ? "Handicap " : "Line ") + inp.line + " is more than " + hcpBound + " away from the " + (ab ? "predicted margin" : "projection") + ": the line is taken for a data error."; return row; }
    const verdict = [], need = row.minEdge;
    if (best.diff < need) verdict.push(tnEdgeBelow(best.diff, need));
    if (conf.level === "Very low" || conf.level === "Low") verdict.push(`${conf.level.toLowerCase()} confidence`);
    if (inp.meta && inp.meta.verified === false) verdict.push("line not yet verified");
    row.xb = verdict.some((v) => !/^edge /.test(v)) ? 1 : 0;
    const sideText = side === "A" ? (AppState.nameA || "Player A") : side === "B" ? (AppState.nameB || "Player B") : side;
    const lineText = tnV2LineText(m.k, side, inp.line);
    const desc = `${sideText}${lineText}: win chance ${(pm * 100).toFixed(1)}%, needs ${((0.5 + need) * 100).toFixed(1)}%` + (r.calibrated ? ` (calibrated on ${r.calibrated.n} ${r.calibrated.past ? "past matches" : "settled predictions"}; raw ${((sideIdx === 0 ? r.calibrated.from : 1 - r.calibrated.from) * 100).toFixed(1)}%)` : "") + (inp.meta && inp.meta.suspended ? " (line suspended at the moment)" : "");
    if (verdict.length) { row.reason = desc + ". No pick: " + verdict.join("; ") + "."; return row; }
    row.pick = (ab ? sideText : side) + lineText;
    row.grade = tnGradeOf(pm);
    row.reason = desc + ".";
    return row;
  });
}
function tnV2LineText(k, side, line) { return " " + (TN_V2_AB.has(k) ? ((side === "B" ? line <= 0 : line >= 0) ? "+" : "-") + Math.abs(line) : line); }

/* Design: every pick stands on the bookmaker's main line (the owner's order of 22 Dec 2026: no buffer, no forced picks). The engine never plays a whole-number line: the side is decided
   on the bookmaker's line, then the pick gets the half point in its own favour: UNDER 22 -> UNDER 22.5, OVER 22 -> OVER 21.5, Player A -4 -> -3.5, Player B +4 -> +4.5 (a handicap line
   is Player A's). A typed line follows the same rule. midLine / midPick / midDiff keep the whole number for learning. */
function tnHalfLine(line, side) { const n = Number(line); return Number.isInteger(n) ? n + (side === "OVER" || side === "B" ? -0.5 : 0.5) : n; }
const tnHalfSpec = (spec, line) => String(spec || "").replace(/(total=|hcp=)[+-]?[\d.]+/, "$1" + line);
function tnMainLadder(k) {
  const raw = window.__bbSportyRaw, f = AppState.fixture, meta = (AppState.lineMeta || {})[k], sb = meta && meta.sb;
  if (!raw || !f || !sb || String(raw.eventId) !== String(f.eventId) || String(sb.eventId) !== String(f.eventId)) return null;
  const seen = new Set(), out = [];
  (raw.sbAll || []).forEach((L) => {
    if (!L || L.tnKey !== k || String(L.marketId) !== String(sb.marketId) || L.suspended) return;
    const ln = Number(L.line); if (!Number.isFinite(ln) || seen.has(ln)) return;
    if (!L.s1 || !L.s2 || !L.s1.outcomeId || !L.s2.outcomeId || !L.s1.open || !L.s2.open) return;
    seen.add(ln); out.push({ line: ln, specifier: String(L.specifier || ""), oid1: String(L.s1.outcomeId), oid2: String(L.s2.outcomeId) });
  });
  out.sort((a, b) => a.line - b.line);
  return { sb, ladder: out };
}
/* Design: While the honest chance is being tested, a pick keeps the model's chance. Once it is live, every row shows the honest one, the grade follows it, and
   a pick that is hardly better than a coin toss is not played. */
function tnHonestRows(rows, cat) {
  const H = tnForm.honest(); if (!H || H.state !== "LIVE") return rows;
  (rows || []).forEach((row) => { if (!row || !row.side || !(row.pSide > 0 && row.pSide < 1) || row.calibLive) return; /* Batch 6: live hierarchical calibration replaces honest for its markets, never both */
    const first = row.side === "OVER" || row.side === "A", of = (p) => (first ? p : 1 - p), main = row.midDiff !== undefined && Number.isFinite(Number(row.midDiff)) ? 0.5 + Number(row.midDiff) : row.pSide, h1 = TNFormula.honest(H, TNFormula.ID, row.marketKey, cat || "?", of(main), of(row.pSide)); if (h1 === null || !Number.isFinite(h1)) return; const h = first ? h1 : 1 - h1;
    /* the interval ends go through the same honest turn, so the range stays honest too */
    if (row.qLo > 0 && row.qHi > 0) { const end = (q) => { const e = TNFormula.honest(H, TNFormula.ID, row.marketKey, cat || "?", of(main), of(q)); return e === null || !Number.isFinite(e) ? q : first ? e : 1 - e; }; const a = end(row.qLo), b = end(row.qHi); row.qLo = Math.max(0.001, Math.min(h, a, b)); row.qHi = Math.min(0.999, Math.max(h, a, b)); }
    row.pModel = row.pSide; row.pSide = h; row.honestFrom = TNFormula.HONEST_FROM; if (row.pick === "NO PLAY") { row.reason = String(row.reason || "") + ` Honest chance ${(h * 100).toFixed(1)}%.`; return; } row.grade = tnGradeOf(row.qLo > 0 ? row.qLo : h); row.reason += ` Honest chance ${(h * 100).toFixed(1)}%.`;
    if (h < TNFormula.HONEST_FROM) { row.stopped = 1; row.pick = "NO PLAY"; row.grade = ""; row.xb = 1; /* the saved prediction says that another rule than the edge stopped it */ row.reason += ` No pick: it needs ${(TNFormula.HONEST_FROM * 100).toFixed(1)}%.`; } });
  return rows;
}
/* what a pick was made against, for the engine only (shared/price-receipt.js). L: its line as the list has it */
function tnReceipt(row, L, paid) {
  const first = row.side === "OVER" || row.side === "A", o = L && (first ? L.s2 : L.s1), m = row.meta || {}, sb = m.sb || {};
  return PriceReceipt.make({ marketKey: row.marketKey, side: row.side, line: row.line, price: paid, oppositePrice: o && o.open !== false ? o.paid : null, book: m.source, quoteAt: (L && L.changedAt) || m.at, marketId: L && L.marketId || sb.marketId, specifier: L && L.specifier || sb.specifier, outcomeId: L && (first ? L.s1 : L.s2).outcomeId, eventId: sb.eventId || (AppState.fixture || {}).eventId, mainLine: row.midLine === undefined, sourceRoute: "lines", reason: L ? "PRICE_NOT_PUBLISHED" : "MARKET_NOT_IN_STASH" });
}
/* Earned verified (not hardcoded): a main line is verified when no other bookmaker disagrees with it by more
   than one game. others: the other books' main lines for this market (ot), or null when this book stands alone —
   alone still counts under the three-books rule; active far disagreement is what is not verified. */
function tnLineVerified(others, line) {
  const vals = others && typeof others === "object" ? Object.values(others).map(Number).filter(Number.isFinite) : [];
  return !vals.length || vals.some((v) => Math.abs(v - Number(line)) <= 1);
}
/* the price of each pick at its own line; without a price, or when the price does not pay, it is NO PLAY (shared/price-rule.js).
   Freshness (owner decision 16, 31 Dec 2026): the quote/read time already carried in row.meta.at decides — older than
   90 minutes, missing, or from the future is no price; 30-90 minutes must clear a bigger edge. Push is counted:
   EV = (1-push) * (pSide * price - 1), pSide being the no-push chance; fresh margin stays the locked zero.
   STALE_MARGIN 0.02 is a PLACEHOLDER (simulated, not measured): 2% EV demanded of a 30-90 minute old quote to pay
   for line movement since it was read, until shadow closing-line evidence fits a real number. */
function tnPriceRows(rows) {
  const raw = window.__bbSportyRaw, f = AppState.fixture, mine = !!raw && !!f && String(raw.eventId) === String(f.eventId), now = Date.now(), STALE_MARGIN = 0.02;
  (rows || []).forEach((row) => { if (!row || !row.side || !isFiniteVal(row.line) || !(row.pSide > 0 && row.pSide < 1)) return;
    const L = !mine ? null : (raw.sbAll || []).find((x) => x && x.tnKey === row.marketKey && !x.suspended && Number(x.line) === Number(row.line)), s = L && (row.side === "OVER" || row.side === "A" ? L.s1 : L.s2);
    const at = Number(row.meta && row.meta.at) || 0, age = at ? now - at : Infinity, stale = age > 30 * 60e3;
    row.paid = s && age <= 90 * 60e3 && age >= -5 * 60e3 ? s.paid || null : null; row.priceReceipt = tnReceipt(row, L, row.paid);
    if (row.pick === "NO PLAY") return;
    const push = Number.isFinite(Number(row.push)) ? Number(row.push) : 0, ev = row.paid && push >= 0 && push < 1 ? (1 - push) * (row.pSide * row.paid - 1) : null;
    /* Batch 6 live: learned EV margin delta(group, market) on top of locked zero;
       stale-quote margin stays. qLo-based EV recorded for the margin learner. */
    const evMargin = typeof tnEvMarginFor === "function" ? tnEvMarginFor(window.__tnGroup, row.marketKey) : 0;
    row.evMargin = evMargin;
    row.evLo = row.paid && row.qLo > 0 && push >= 0 && push < 1 ? (1 - push) * (row.qLo * row.paid - 1) : null;
    const needEv = Math.max(stale ? STALE_MARGIN : 0, evMargin);
    const why = !row.paid ? PriceRule.NO_PRICE : ev === null || ev <= needEv ? (stale && ev !== null && ev > 0 ? "The price for this pick was read a while ago and the edge is too small for a price of that age." : evMargin > 0 && ev !== null && ev > 0 ? "The edge is too small for what this league and market have proved." : PriceRule.WHY) : "";
    if (why) { row.stopped = 1; row.xb = 1; row.pick = "NO PLAY"; row.grade = ""; row.reason += " No pick: " + why; } });
  return rows;
}
/* Batch 3 (owner decisions 10 + 18, 31 Dec 2026): every row carries an 80% interval.
   The gap uncertainty sigR (posterior for ratings, last-5 + tau otherwise, widened for a
   thin category in the run) is propagated through the match distribution itself: the
   caller evaluates the same lines at d - 1.2816*sig and d + 1.2816*sig (the 10th/90th
   points of a normal gap) and hands those rows here. No logit-normal shortcut. The grade
   is on the lower bound qLo, same A/B cuts. Evidence counts stand on the row. */
function tnSideChance(row, shifted) {
  const m = shifted && shifted.eval && shifted.eval.model; if (!m || !row.side) return null;
  const nv = 1 - (Number(m.push) || 0); if (!(nv > 0)) return null;
  const s1 = Math.min(1, Math.max(0, Number(m.s1) / nv));
  return row.side === "OVER" || row.side === "A" ? s1 : 1 - s1;
}
function tnAttachIntervals(rows, loRows, hiRows, evidence) {
  const byKey = (list) => Object.fromEntries((list || []).map((r) => [r.marketKey, r]));
  const lo = byKey(loRows), hi = byKey(hiRows);
  (rows || []).forEach((row) => {
    if (!row || !row.side || !(row.pSide > 0 && row.pSide < 1)) return;
    const a = tnSideChance(row, lo[row.marketKey]), b = tnSideChance(row, hi[row.marketKey]);
    if (a === null || b === null) return;
    row.qLo = Math.max(0.001, Math.min(row.pSide, a, b));
    row.qHi = Math.min(0.999, Math.max(row.pSide, a, b));
    if (evidence) {
      row.evidence = evidence;
      const n = Array.isArray(evidence.n) ? evidence.n.map(Number).filter(Number.isFinite) : [];
      row.nEff = n.length ? Math.min(...n) : null;
    }
    if (row.pick !== "NO PLAY") row.grade = tnGradeOf(row.qLo);
  });
  return rows;
}
/* plain words for the why surface: chance, range, evidence. Never a price. */
function tnIntervalLabel(row) {
  if (!row || !(row.qLo > 0) || !(row.qHi > 0) || !(row.pSide > 0)) return "";
  const pc = (x) => (x * 100).toFixed(1) + "%", ev = row.evidence || {};
  const n = Array.isArray(ev.n) && ev.n.length === 2 ? `, evidence ${ev.n[0]}/${ev.n[1]} matches` : "";
  const cat = Number(ev.categoryN) > 0 ? `, category ${ev.categoryN}` : "";
  const thin = row.qHi - row.qLo >= 0.25 ? " — thin evidence, wide range" : "";
  return `Chance ${pc(row.pSide)} (range ${pc(row.qLo)}–${pc(row.qHi)})${n}${cat}${thin}. Grade is on the low end of the range.`;
}
/* Batch 3 (owner decision 16): when the main/played line fails on price or edge, the other
   LISTED lines of the same market in the same book set are evaluated at their own prices.
   A line that is not listed is never played. Same side only, one row per game+market
   (locked #40), the chosen line and its own receipt stand on the row. Freshness and push
   rules are the price gate's own. Best paying EV wins, nearest line breaks a tie. */
function tnAltListedRows(rows, atLine) {
  const raw = window.__bbSportyRaw, f = AppState.fixture, now = Date.now(), STALE_MARGIN = 0.02;
  if (!raw || !f || String(raw.eventId) !== String(f.eventId) || typeof atLine !== "function") return rows;
  (rows || []).forEach((row, idx) => {
    if (!row || row.pick !== "NO PLAY" || !row.side || !isFiniteVal(row.line)) return;
    const at = Number(row.meta && row.meta.at) || 0, age = at ? now - at : Infinity;
    if (!(age <= 90 * 60e3 && age >= -5 * 60e3)) return; /* stale read: no price at any line */
    const stale = age > 30 * 60e3;
    let best = null;
    (raw.sbAll || []).forEach((L) => {
      if (!L || L.tnKey !== row.marketKey || L.suspended || Number(L.line) === Number(row.line)) return;
      const s = row.side === "OVER" || row.side === "A" ? L.s1 : L.s2;
      if (!s || !s.open || !(Number(s.paid) > 1)) return;
      const cand = atLine(row.marketKey, Number(L.line));
      if (!cand || cand.pick === "NO PLAY" || cand.side !== row.side) return;
      const push = Number.isFinite(Number(cand.push)) ? Number(cand.push) : 0;
      if (!(push >= 0 && push < 1) || !(cand.pSide > 0 && cand.pSide < 1)) return;
      const ev = (1 - push) * (cand.pSide * Number(s.paid) - 1);
      const evMargin = typeof tnEvMarginFor === "function" ? tnEvMarginFor(window.__tnGroup, row.marketKey) : 0;
      if (!(ev > Math.max(stale ? STALE_MARGIN : 0, evMargin))) return;
      const dist = Math.abs(Number(L.line) - Number(row.line));
      if (!best || ev > best.ev + 1e-12 || (Math.abs(ev - best.ev) <= 1e-12 && dist < best.dist)) best = { cand, L, paid: Number(s.paid), ev, dist };
    });
    if (!best) return;
    const keep = {};
    ["midLine", "midPick", "midDiff", "bufferSb", "bufferSteps", "bufferVersion"].forEach((k) => { if (row[k] !== undefined) keep[k] = row[k]; });
    const next = Object.assign(best.cand, keep, { altFromLine: row.line, altListed: true, paid: best.paid });
    next.priceReceipt = tnReceipt(next, best.L, best.paid);
    next.reason = String(next.reason || "") + ` Played at the listed line ${next.line}: the main line had no paying price or edge.`;
    rows[idx] = next;
  });
  return rows;
}
function tnV2HalfRows(rows, M, inputs, conf, calib) {
  const at = (key, line) => tnV2Evaluate(M, Object.assign({}, inputs, { [key]: Object.assign({}, inputs[key], { line, half: true }) }), conf, calib).find((x) => x.marketKey === key);
  (rows || []).forEach((row, idx) => {
    if (!row || row.pick === "NO PLAY" || !row.side || !Number.isInteger(Number(row.line))) return;
    const found = tnMainLadder(row.marketKey), L = found && Number(found.sb.line) === Number(row.line) ? found : null, line = tnHalfLine(row.line, row.side), r2 = at(row.marketKey, line); if (!r2) return;
    const listed = L && L.ladder.find((x) => Number(x.line) === line), own = L && (L.ladder.find((x) => Number(x.line) === Number(row.line)) || (L.sb.o1 && L.sb.o2 ? { specifier: String(L.sb.specifier || ""), oid1: String(L.sb.o1), oid2: String(L.sb.o2) } : null)) /* a main line that is suspended is not in the ladder; its own numbers are known */, c = Object.assign({}, listed || own, { line }, L && !listed ? { specifier: tnHalfSpec((own || L.sb).specifier, line) } : {});
    rows[idx] = Object.assign(r2, { midLine: row.line, midPick: row.pick, midDiff: row.diff, bufferSteps: 0, bufferVersion: "TN-BUFFER-LINE-V1" }, L ? { bufferSb: { marketId: String(L.sb.marketId), specifier: c.specifier, line, o1: c.oid1, o2: c.oid2 } } : {});
  });
  return rows;
}

/* Design: every match is predicted once. The final decision of each market, NO PLAY included, is kept on this device and
   (with the ledger row) on the worker, where the whole-slate run puts them too. It is shown again without predicting
   while nothing it was made from has changed: same main lines, mode, model build, minimum edge and league-pause state,
   under TN_SAVED_MAX_AGE_MS old, and the match has not started. */
const TN_SAVED_KEY = "TN_SAVED_PRED_V1", TN_SAVED_MAX_AGE_MS = 6 * 3600e3, TN_SAVED_PULL_MS = 10 * 60e3;
let g_tnSaved = null, g_tnSavedPullAt = 0;
function tnSavedMap() { if (!g_tnSaved) { try { const v = JSON.parse(localStorage.getItem(TN_SAVED_KEY) || "{}"); g_tnSaved = v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (_e) { g_tnSaved = {}; } } return g_tnSaved; }
function tnSavedPut(list) {
  const m = tnSavedMap(), now = Date.now(); let n = 0;
  (list || []).forEach((x) => { if (!x || !x.id || !Array.isArray(x.r) || !(Number(x.t) > now) || !(Number(x.at) > 0 && Number(x.at) <= now + 3600e3)) return; x.r = x.r.filter((y) => y && typeof y === "object" && y.k); if (!m[x.id] || Number(x.at) > Number(m[x.id].at)) { m[x.id] = x; n++; } });
  Object.keys(m).forEach((k) => { const x = m[k]; if (!x || !Array.isArray(x.r) || !(Number(x.t) > now) || !(now - Number(x.at) <= TN_SAVED_MAX_AGE_MS) || Number(x.at) > now + 3600e3) { delete m[k]; n++; } });
  if (n && !TN_TEST_MODE) { try { localStorage.setItem(TN_SAVED_KEY, JSON.stringify(m)); } catch (_e) {} }
  return n;
}
/* an answer within 15 seconds, or a fault: a request that hangs never holds the others up */
function tnSoon(p) { return typeof setTimeout === "function" ? Promise.race([p, new Promise((_r, no) => setTimeout(() => no(new Error("no answer in time")), 15000))]) : p; }
