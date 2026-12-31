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
