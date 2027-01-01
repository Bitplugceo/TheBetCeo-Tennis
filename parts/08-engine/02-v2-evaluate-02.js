/* PART of index.html. */
/* Owner order 1 Jan 2027: odds are out of every decision. A pick stands on
   its percentage-point edge over 50% alone (tnV2Evaluate); no price is read,
   kept or gated on here. The name stays for its callers. */
function tnPriceRows(rows) {
  (rows || []).forEach((row) => { if (!row) return; delete row.paid; delete row.priceReceipt; delete row.evLo; delete row.evMargin; });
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
/* Owner order 1 Jan 2027 (main line only): a main line that fails its
   percentage-point edge stays NO PLAY. No alternate listed line, low or
   otherwise, is ever evaluated or played; the only move from an integer
   main line is the locked half point in the pick's favour (tnV2HalfRows). */
