/* PART of index.html. */
function tnApplyCalibCell(cell, p, pMarket) {
  if (!cell || !(p > 0 && p < 1)) return p;
  const z = pMarket !== null && pMarket !== undefined && pMarket > 0 && pMarket < 1 ? logit(pMarket) : 0;
  return Math.max(0.001, Math.min(0.999, 1 / (1 + Math.exp(-(cell.a + cell.b * logit(p) + (Number(cell.gamma) || 0) * z)))));
}
/* LIVE calibration replaces the honest/Platt flip for markets with a proven
   cell (n>=30 settled): chance, interval ends and grade recompute from q.
   NO PLAY rows keep their reason; the prior never resurrects a pick. */
function tnApplyLiveCalibration(rows, group, useKey) {
  const cal = tnHierCalibration(useKey);
  (rows || []).forEach((row) => {
    if (!row || !row.side || !(row.pSide > 0 && row.pSide < 1)) return;
    row.pMarket = tnMarketPrior(row);
    const cell = cal.cells[row.marketKey + "|" + group] || (cal.markets[row.marketKey] && cal.markets[row.marketKey].n >= 100 ? cal.markets[row.marketKey] : null);
    if (!cell || !(cell.n >= 30)) return;
    const first = row.side === "OVER" || row.side === "A";
    const of = (p) => (first ? p : 1 - p);
    const q1 = tnApplyCalibCell(cell, of(row.pSide), row.pMarket);
    const q = first ? q1 : 1 - q1;
    if (row.qLo > 0 && row.qHi > 0) {
      const eLo = tnApplyCalibCell(cell, of(row.qLo), row.pMarket), eHi = tnApplyCalibCell(cell, of(row.qHi), row.pMarket);
      const a = first ? eLo : 1 - eLo, b = first ? eHi : 1 - eHi;
      row.qLo = Math.max(0.001, Math.min(q, a, b)); row.qHi = Math.min(0.999, Math.max(q, a, b));
    }
    row.pRawLive = row.pSide; row.pSide = q; row.calibLive = { n: cell.n, group };
    if (row.pick !== "NO PLAY") row.grade = tnGradeOf(row.qLo > 0 ? row.qLo : q);
    row.reason = String(row.reason || "") + ` Calibrated live on ${cell.n} settled predictions.`;
  });
  return rows;
}
/* EV margin learned live from settled ledger rows that carried a price:
   starts at locked zero, moves only on the proven band rule (worker mirror). */
let tnMarginCache = { raw: null, out: null };
function tnEvMargins() {
  let raw = null; try { raw = localStorage.getItem(TN_V2_LEDGER_KEY); } catch (_e) {}
  if (tnMarginCache.raw === raw && tnMarginCache.out) return tnMarginCache.out;
  const by = {};
  tnV2SettledCases().forEach((c) => {
    const mk = c.mk; if (!mk || !(Number(mk.paid) > 1) || !(Number(mk.qLo) > 0)) return;
    const sideFirst = mk.side === "A" || mk.side === "OVER";
    const qLoSide = sideFirst ? Number(mk.qLo) : 1 - Number(mk.qHi > 0 ? mk.qHi : mk.qLo);
    const push = Number(mk.push) || 0;
    const evLo = (1 - push) * (qLoSide * Number(mk.paid) - 1);
    const ySide = sideFirst ? c.y : 1 - c.y;
    const ret = ySide ? (1 - push) * (Number(mk.paid) - 1) : -(1 - push);
    const group = typeof tnLeagueGroup === "function" ? tnLeagueGroup(c.rec.cat, c.rec.league) : "other";
    const k = group + "|" + c.k; (by[k] = by[k] || []).push({ evLo, ret });
  });
  const cells = {};
  Object.entries(by).forEach(([k, rs]) => {
    let delta = 0;
    if (rs.length >= 100) [0.01, 0.02, 0.03, 0.05].forEach((g) => {
      const band = rs.filter((r) => r.evLo > 0 && r.evLo <= g);
      if (band.length < 30) return;
      const mean = band.reduce((s, r) => s + r.ret, 0) / band.length;
      const se = Math.sqrt(band.reduce((s, r) => s + (r.ret - mean) ** 2, 0) / (band.length - 1) / band.length);
      if (mean + 1.64 * se < 0) delta = g;
    });
    cells[k] = { delta, n: rs.length };
  });
  const out = { cells };
  tnMarginCache = { raw, out };
  return out;
}
function tnEvMarginFor(group, market) {
  try { const c = tnEvMargins().cells[String(group || "other") + "|" + String(market || "")];
    return c && Number.isFinite(c.delta) ? Math.max(0, Math.min(0.05, c.delta)) : 0; } catch (_e) { return 0; }
}
/* parlay joint ranking (tennis side of shared SlipMix): evp is the leg's own
   lower-bound chance (qLo, else win). Correlation with other legs changes
   the JOINT chance, never a leg's own EV, so the haircut must not shrink
   evp: evp feeds the SlipMix value gate (chance x price > 1) and the
   booking re-check, and shrinking it threw every later same-league leg off
   the unlimited slip. The haircut is kept as jointEvp/jointHaircut for
   ranking information only (SlipMix's own repeat penalty mixes leagues and
   markets). Joint chance/price/return are never shown. */
function tnJointAdjust(groups) {
  const legs = [];
  (groups || []).forEach((gr, gi) => (gr.picks || []).forEach((x) => legs.push({ gr, gi, x,
    game: gi, league: String(gr.g && gr.g.league || ""), market: String(x.marketKey || ""),
    players: [gr.g && gr.g.home, gr.g && gr.g.away].filter(Boolean),
    qLo: Number(x.qLo) > 0 ? Number(x.qLo) : Number(x.win) })));
  const evLo = (l) => Number(l.x.paid) > 1 ? (1 - (Number(l.x.pPush) || 0)) * (l.qLo * Number(l.x.paid) - 1) : -Infinity;
  legs.sort((a, b) => evLo(b) - evLo(a));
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
