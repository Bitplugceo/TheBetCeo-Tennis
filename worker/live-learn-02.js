/* Split part 2 of 5 of worker/live-learn.js (maximum-split pilot; behaviour unchanged). */
import { LIVE_LEARN_CONST, clamp, curveOf, fitLogistic3, logit, num, sigm } from "./live-learn-01.js";
export function fitHierCalibration(rowsIn) {
  const rows = (Array.isArray(rowsIn) ? rowsIn : []).filter((r) => r && num(r.p) !== null && r.p > 0 && r.p < 1 && (r.y === 0 || r.y === 1) && r.market)
    .map((r) => ({ market: String(r.market), group: String(r.group || "other"), p: r.p, pMarket: num(r.pMarket), y: r.y }));
  const C = LIVE_LEARN_CONST;
  const pooled = rows.length ? fitLogistic3(rows, { a: 0, b: 1, gamma: C.gammaPrior, weight: 20 }) : { a: 0, b: 1, gamma: 0 };
  const byMarket = new Map(), byCell = new Map();
  rows.forEach((r) => {
    if (!byMarket.has(r.market)) byMarket.set(r.market, []);
    byMarket.get(r.market).push(r);
    const k = r.market + "|" + r.group;
    if (!byCell.has(k)) byCell.set(k, []);
    byCell.get(k).push(r);
  });
  const markets = {}, cells = {};
  for (const [m, rs] of byMarket) {
    const fit = fitLogistic3(rs, Object.assign({}, pooled, { weight: C.calibPoolK }));
    markets[m] = Object.assign({ n: rs.length }, fit);
  }
  for (const [k, rs] of byCell) {
    const [market, group] = k.split("|");
    const parent = markets[market] || pooled;
    const fit = fitLogistic3(rs, Object.assign({}, parent, { weight: C.calibGroupK }));
    const cell = Object.assign({ market, group, n: rs.length, live: rs.length >= C.calibMinCellN }, fit);
    cell.curve = curveOf(rs, cell);
    cells[market + "|" + group] = cell;
    cells[group + "|" + market] = cell; /* both key orders read the same cell */
  }
  return { v: 1, n: rows.length, pooled, markets, cells };
}
export function applyCalibration(cell, p, pMarket) {
  const pp = num(p);
  if (pp === null || !(pp > 0 && pp < 1)) return pp;
  if (!cell || !Number.isFinite(cell.a) || !Number.isFinite(cell.b)) return pp;
  const z = num(pMarket) !== null ? logit(pMarket) : 0;
  return clamp(sigm(cell.a + cell.b * logit(pp) + (Number(cell.gamma) || 0) * z), 0.001, 0.999);
}
/* auto-demote: recent rows where calibrated log-loss is worse than raw by
   more than 2 clustered-ish SE (rows treated independent here, stated) */
export function calibrationDemotions(cal, recentRows) {
  const by = new Map();
  (Array.isArray(recentRows) ? recentRows : []).forEach((r) => {
    if (!r || num(r.p) === null || (r.y !== 0 && r.y !== 1)) return;
    const k = String(r.market) + "|" + String(r.group || "other");
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(r);
  });
  const ll = (p, y) => { const q = clamp(p, 1e-6, 1 - 1e-6); return -(y ? Math.log(q) : Math.log(1 - q)); };
  const out = [];
  for (const [k, rs] of by) {
    const cell = cal && cal.cells && cal.cells[k];
    if (!cell || rs.length < 100) continue;
    const d = rs.map((r) => ll(r.p, r.y) - ll(applyCalibration(cell, r.p, r.pMarket), r.y));
    const mean = d.reduce((s, x) => s + x, 0) / d.length;
    const se = Math.sqrt(d.reduce((s, x) => s + (x - mean) ** 2, 0) / (d.length - 1) / d.length);
    if (mean < -2 * se) out.push({ key: k, n: rs.length, gain: Math.round(mean * 1e4) / 1e4, se: Math.round(se * 1e4) / 1e4, reason: "calibration harm: live log-loss worse than raw" });
  }
  return out;
}

/* ---- M15/W11 EV margin learning -------------------------------------------
   delta(group, market) starts at the locked zero. It moves up the grid only
   when the band it would exclude proved losing: enough settled rows in the
   band, mean realised return (ret, per unit, push counted by caller) and
   mean CLV both negative with the return mean 1.64 SE below zero. Owner
   pre-approved the proven stricter switch (decision 17). */
export function learnEvMargins(rowsIn) {
  const C = LIVE_LEARN_CONST, by = new Map();
  (Array.isArray(rowsIn) ? rowsIn : []).forEach((r) => {
    if (!r || num(r.evLo) === null || num(r.ret) === null) return;
    const k = String(r.group || "other") + "|" + String(r.market || "");
    if (!by.has(k)) by.set(k, []);
    by.get(k).push({ evLo: r.evLo, ret: r.ret, clv: num(r.clv) });
  });
  const cells = {};
  for (const [k, rs] of by) {
    let delta = 0;
    if (rs.length >= C.marginMinN) {
      for (const g of C.marginGrid.slice(1)) {
        const band = rs.filter((r) => r.evLo > 0 && r.evLo <= g);
        if (band.length < C.marginBandMinN) continue;
        const mean = band.reduce((s, r) => s + r.ret, 0) / band.length;
        const se = band.length > 1 ? Math.sqrt(band.reduce((s, r) => s + (r.ret - mean) ** 2, 0) / (band.length - 1) / band.length) : 0;
        const clvRows = band.filter((r) => r.clv !== null);
        const clvMean = clvRows.length ? clvRows.reduce((s, r) => s + r.clv, 0) / clvRows.length : null;
        if (mean + 1.64 * se < 0 && (clvMean === null || clvMean < 0)) delta = g;
      }
    }
    cells[k] = { delta, n: rs.length, proven: delta > 0 };
  }
  return { v: 1, cells };
}
export function evMarginFor(margins, group, market) {
  const c = margins && margins.cells && margins.cells[String(group || "other") + "|" + String(market || "")];
  return c && Number.isFinite(c.delta) ? clamp(c.delta, 0, 0.05) : 0;
}
