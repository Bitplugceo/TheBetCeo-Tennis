/* PART of index.html. */
/* Batch 6 (owner order 31 Dec 2026 12:13: everything wired goes LIVE, the
   engine learns and auto-corrects/demotes if wrong). Page mirror of
   worker/live-learn.js: hierarchical calibration + market prior, EV margin,
   parlay joint ranking, court-speed feed-back, profile inventory.
   Tennis-only. Prices are read for de-vig/EV maths and never shown; the
   market prior never overrides a NO PLAY gate. Placeholder constants are
   labelled simulated until live results fit them. */
function tnPowerDevig(price1, price2) {
  const a = Number(price1), b = Number(price2);
  if (!(a > 1 && a < 1000) || !(b > 1 && b < 1000)) return null;
  const x = 1 / a, y = 1 / b; let lo = 0.01, hi = 10;
  for (let i = 0; i < 80; i++) { const k = (lo + hi) / 2; if (Math.pow(x, k) + Math.pow(y, k) > 1) lo = k; else hi = k; }
  const k = (lo + hi) / 2, u = Math.pow(x, k), v = Math.pow(y, k);
  return [u / (u + v), v / (u + v)];
}
/* de-vigged fair chance of side 1 at the row's listed line, from the book
   stash already read. Null when no two-sided listed price: unknown, not 50%. */
function tnMarketPrior(row) {
  try {
    const raw = window.__bbSportyRaw, f = AppState.fixture;
    if (!raw || !f || String(raw.eventId) !== String(f.eventId) || !row) return null;
    const line = row.midLine !== undefined && Number.isFinite(Number(row.midLine)) ? Number(row.midLine) : Number(row.line);
    const L = (raw.sbAll || []).find((x) => x && x.tnKey === row.marketKey && !x.suspended && Number(x.line) === line);
    if (!L || !L.s1 || !L.s2) return null;
    const dv = tnPowerDevig(Number(L.s1.paid), Number(L.s2.paid));
    return dv ? dv[0] : null;
  } catch (_e) { return null; }
}
function tnFitLogistic3(rows, prior) {
  let a = prior.a, b = prior.b, g = prior.gamma; const W = prior.weight;
  const sigm = (x) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, x))));
  for (let it = 0; it < 60; it++) {
    let ga = -W * (a - prior.a), gb = -W * (b - prior.b), gg = -W * (g - prior.gamma);
    const H = [[W + 1e-6, 0, 0], [0, W + 1e-6, 0], [0, 0, W + 1e-6]];
    rows.forEach((r) => {
      const x = logit(r.p), z = r.pMarket !== null && r.pMarket !== undefined ? logit(r.pMarket) : 0;
      const q = sigm(a + b * x + g * z), w = q * (1 - q), d = r.y - q;
      ga += d; gb += d * x; gg += d * z;
      H[0][0] += w; H[0][1] += w * x; H[0][2] += w * z; H[1][1] += w * x * x; H[1][2] += w * x * z; H[2][2] += w * z * z;
    });
    H[1][0] = H[0][1]; H[2][0] = H[0][2]; H[2][1] = H[1][2];
    const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const det = det3(H); if (!(Math.abs(det) > 1e-12)) break;
    const rep = (col, v) => H.map((row, i) => row.map((c, j) => (j === col ? v[i] : c)));
    const gv = [ga, gb, gg];
    const da = det3(rep(0, gv)) / det, db = det3(rep(1, gv)) / det, dg = det3(rep(2, gv)) / det;
    a = Math.max(-3, Math.min(3, a + Math.max(-1, Math.min(1, da))));
    b = Math.max(0, Math.min(3, b + Math.max(-1, Math.min(1, db))));
    g = Math.max(-1, Math.min(1, g + Math.max(-1, Math.min(1, dg))));
    if (Math.abs(da) + Math.abs(db) + Math.abs(dg) < 1e-10) break;
  }
  return { a, b, gamma: g };
}
/* hierarchical calibration fitted live from settled ledger cases: pooled ->
   market -> league-group x market, shrunk n/(n+K). Cached per ledger state. */
let tnHierCalibCache = { raw: null, use: null, out: null };
function tnHierCalibration(useKey) {
  let raw = null; try { raw = localStorage.getItem(TN_V2_LEDGER_KEY); } catch (_e) {}
  if (tnHierCalibCache.raw === raw && tnHierCalibCache.use === useKey && tnHierCalibCache.out) return tnHierCalibCache.out;
  const rows = [];
  tnV2SettledCases().forEach((c) => {
    const p = c.probs[useKey] !== undefined ? c.probs[useKey] : c.probs[TN_V2_FIRST] !== undefined ? c.probs[TN_V2_FIRST] : c.probs["5"];
    if (!(p > 0 && p < 1)) return;
    rows.push({ market: c.k, group: typeof tnLeagueGroup === "function" ? tnLeagueGroup(c.rec.cat, c.rec.league) : "other",
      p, pMarket: c.mk && Number(c.mk.pMarket) > 0 && Number(c.mk.pMarket) < 1 ? Number(c.mk.pMarket) : null, y: c.y });
  });
  const pooled = rows.length ? tnFitLogistic3(rows, { a: 0, b: 1, gamma: 0.25, weight: 20 }) : { a: 0, b: 1, gamma: 0 };
  const byMarket = {}, byCell = {};
  rows.forEach((r) => { (byMarket[r.market] = byMarket[r.market] || []).push(r);
    const k = r.market + "|" + r.group; (byCell[k] = byCell[k] || []).push(r); });
  const markets = {}, cells = {};
  Object.entries(byMarket).forEach(([m, rs]) => { markets[m] = Object.assign({ n: rs.length }, tnFitLogistic3(rs, Object.assign({}, pooled, { weight: 200 }))); });
  Object.entries(byCell).forEach(([k, rs]) => {
    const market = k.split("|")[0];
    cells[k] = Object.assign({ n: rs.length, live: rs.length >= 30 }, tnFitLogistic3(rs, Object.assign({}, markets[market] || pooled, { weight: 300 })));
  });
  const out = { n: rows.length, pooled, markets, cells };
  tnHierCalibCache = { raw, use: useKey, out };
  return out;
}
