/* PART of index.html. */
function tnApplyCalibCell(cell, p) {
  if (!cell || !(p > 0 && p < 1)) return p;
  return Math.max(0.001, Math.min(0.999, 1 / (1 + Math.exp(-(cell.a + cell.b * logit(p)))))); /* model chance only, no odds */
}
/* LIVE calibration replaces the honest/Platt flip for markets with a proven
   cell (n>=30 settled): chance, interval ends and grade recompute from q.
   NO PLAY rows keep their reason; the prior never resurrects a pick. */
function tnApplyLiveCalibration(rows, group, useKey) {
  const cal = tnHierCalibration(useKey);
  (rows || []).forEach((row) => {
    if (!row || !row.side || !(row.pSide > 0 && row.pSide < 1)) return;
    const cell = cal.cells[row.marketKey + "|" + group] || (cal.markets[row.marketKey] && cal.markets[row.marketKey].n >= 100 ? cal.markets[row.marketKey] : null);
    if (!cell || !(cell.n >= 30)) return;
    const first = row.side === "OVER" || row.side === "A";
    const of = (p) => (first ? p : 1 - p);
    const q1 = tnApplyCalibCell(cell, of(row.pSide));
    const q = first ? q1 : 1 - q1;
    if (row.qLo > 0 && row.qHi > 0) {
      const eLo = tnApplyCalibCell(cell, of(row.qLo)), eHi = tnApplyCalibCell(cell, of(row.qHi));
      const a = first ? eLo : 1 - eLo, b = first ? eHi : 1 - eHi;
      row.qLo = Math.max(0.001, Math.min(q, a, b)); row.qHi = Math.min(0.999, Math.max(q, a, b));
    }
    row.pRawLive = row.pSide; row.pSide = q; row.calibLive = { n: cell.n, group };
    if (row.pick !== "NO PLAY") row.grade = tnGradeOf(row.qLo > 0 ? row.qLo : q);
    row.reason = String(row.reason || "") + ` Calibrated live on ${cell.n} settled predictions.`;
  });
  return rows;
}
/* parlay joint ranking (tennis side of shared SlipMix): evp is the leg's own
   lower-bound chance (qLo, else win). Correlation with other legs changes
   the JOINT chance, never a leg's own EV, so the haircut must not shrink
   evp feeds the SlipMix percentage-point edge gate and the booking
   re-check, and shrinking it threw legs off the slip. The haircut is kept as jointEvp/jointHaircut for
   ranking information only (SlipMix's own repeat penalty mixes leagues and
   markets). Joint chance/price/return are never shown. */
function tnJointAdjust(groups) {
  const legs = [];
  (groups || []).forEach((gr, gi) => (gr.picks || []).forEach((x) => legs.push({ gr, gi, x,
    game: gi, league: String(gr.g && gr.g.league || ""), market: String(x.marketKey || ""),
    players: [gr.g && gr.g.home, gr.g && gr.g.away].filter(Boolean),
    qLo: Number(x.qLo) > 0 ? Number(x.qLo) : Number(x.win) })));
  legs.sort((a, b) => b.qLo - a.qLo); /* strongest chance first, no odds */
  const chosen = [], games = new Set();
  legs.forEach((l) => {
    if (games.has(l.game)) { l.x.evp = l.qLo; l.x.jointEvp = l.qLo; l.x.jointHaircut = 0; return; }
    games.add(l.game);
    let hair = 0;
    chosen.forEach((c) => {
      if (c.league && c.league === l.league) hair += 0.18;
      if (c.market && c.market === l.market) hair += 0.12;
      l.players.forEach((p) => { if (c.players.includes(p)) hair += 0.25; });
    });
    l.x.evp = l.qLo;
    l.x.jointEvp = Math.max(0.001, Math.min(l.qLo, l.qLo * (1 - Math.min(0.6, hair))));
    l.x.jointHaircut = Math.round(hair * 1e4) / 1e4;
    chosen.push(l);
  });
  return groups;
}
/* court-speed edition state fed back from the worker evidence report */
let tnCourtSpeedCache = null, tnCourtSpeedAsked = false;
