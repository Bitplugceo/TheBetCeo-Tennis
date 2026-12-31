/* Split part 1 of 5 of worker/live-learn.js (maximum-split pilot; behaviour unchanged). */
import { applyCalibration } from "./live-learn-02.js";
/* Batch 6 (owner order 31 Dec 2026 12:13: everything wired goes LIVE, the
   engine learns from live results and auto-corrects/demotes if wrong):
   hierarchical calibration + market prior (M12/M14), EV margin learning
   (M15/W11), league monitor, parlay joint model (W20/M15), drift/rollback
   (M23), court-speed feed-back and profile inventory (Batch 5 gaps).
   Tennis-only. Prices are read for de-vig/EV/CLV maths and never output:
   every report here is counts/means only. No bet amounts anywhere (locked #47).
   Placeholder constants are labelled simulated until live results fit them. */
export const num = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) ? null : Number(v));
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const sigm = (x) => 1 / (1 + Math.exp(-clamp(x, -30, 30)));
export const logit = (p) => Math.log(clamp(p, 1e-6, 1 - 1e-6) / (1 - clamp(p, 1e-6, 1 - 1e-6)));

export const LIVE_LEARN_CONST = Object.freeze({
  calibPoolK: 200, calibGroupK: 300, calibMinCellN: 30, gammaPrior: 0.25,
  marginGrid: [0, 0.01, 0.02, 0.03, 0.05], marginMinN: 100, marginBandMinN: 30,
  jointRhoLeague: 0.18, jointRhoMarket: 0.12, jointRhoPlayer: 0.25, /* placeholder correlations, simulated */
  courtSpeedTermK: 0.15, storageAlarmPct: 70,
  r2FreePuts: 1000000, r2FreeGets: 10000000, /* verified free-tier monthly caps, PEAK §9.4 */
});

/* ---- M12 market prior: one power de-vig method everywhere -----------------
   fair_i proportional to (1/price_i)^kappa, kappa solved so fair chances
   sum to 1. Returns [fair1, fair2] or null. Price never leaves this maths. */
export function powerDevig(price1, price2) {
  const a = num(price1), b = num(price2);
  if (!(a > 1 && a < 1000) || !(b > 1 && b < 1000)) return null;
  const x = 1 / a, y = 1 / b;
  let lo = 0.01, hi = 10;
  for (let i = 0; i < 80; i++) {
    const k = (lo + hi) / 2, s = Math.pow(x, k) + Math.pow(y, k);
    if (s > 1) lo = k; else hi = k;
  }
  const k = (lo + hi) / 2, u = Math.pow(x, k), v = Math.pow(y, k);
  return [u / (u + v), v / (u + v)];
}

/* ---- M14 hierarchical calibration -----------------------------------------
   logit(q) = a + b*logit(p) + gamma*logit(pMarket), fitted pooled, then
   per market, then per league-group x market, each level shrunk toward its
   parent by n/(n+K). Market prior is a feature, never a hard anchor and
   never overrides a NO PLAY gate (caller applies it to chance only). */
export function fitLogistic3(rows, prior) {
  /* rows: {p, pMarket, y}; prior {a,b,gamma,weight} ridge toward parent */
  let a = prior.a, b = prior.b, g = prior.gamma;
  const W = prior.weight;
  for (let it = 0; it < 60; it++) {
    let ga = -W * (a - prior.a), gb = -W * (b - prior.b), gg = -W * (g - prior.gamma);
    const H = [[W + 1e-6, 0, 0], [0, W + 1e-6, 0], [0, 0, W + 1e-6]];
    for (const r of rows) {
      const x = logit(r.p), z = r.pMarket !== null && r.pMarket !== undefined ? logit(r.pMarket) : 0;
      const q = sigm(a + b * x + g * z), w = q * (1 - q), d = r.y - q;
      ga += d; gb += d * x; gg += d * z;
      H[0][0] += w; H[0][1] += w * x; H[0][2] += w * z;
      H[1][1] += w * x * x; H[1][2] += w * x * z; H[2][2] += w * z * z;
    }
    H[1][0] = H[0][1]; H[2][0] = H[0][2]; H[2][1] = H[1][2];
    /* 3x3 solve by Cramer; singular = keep prior */
    const det = H[0][0] * (H[1][1] * H[2][2] - H[1][2] * H[2][1])
      - H[0][1] * (H[1][0] * H[2][2] - H[1][2] * H[2][0])
      + H[0][2] * (H[1][0] * H[2][1] - H[1][1] * H[2][0]);
    if (!(Math.abs(det) > 1e-12)) break;
    const rep = (col, v) => H.map((row, i) => row.map((c, j) => (j === col ? v[i] : c)));
    const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
      - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
      + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const gv = [ga, gb, gg];
    const da = det3(rep(0, gv)) / det, db = det3(rep(1, gv)) / det, dg = det3(rep(2, gv)) / det;
    a = clamp(a + clamp(da, -1, 1), -3, 3);
    b = clamp(b + clamp(db, -1, 1), 0, 3);
    g = clamp(g + clamp(dg, -1, 1), -1, 1);
    if (Math.abs(da) + Math.abs(db) + Math.abs(dg) < 1e-10) break;
  }
  return { a, b, gamma: g };
}
export function curveOf(rows, cell) {
  const buckets = new Map();
  for (const r of rows) {
    const q = applyCalibration(cell, r.p, r.pMarket);
    const k = Math.min(9, Math.floor(q * 10));
    const o = buckets.get(k) || { bucket: k / 10, n: 0, meanQ: 0, rate: 0 };
    o.n++; o.meanQ += q; o.rate += r.y; buckets.set(k, o);
  }
  return [...buckets.values()].sort((x, y) => x.bucket - y.bucket)
    .map((o) => ({ bucket: o.bucket, n: o.n, meanQ: Math.round(o.meanQ / o.n * 1e4) / 1e4, rate: Math.round(o.rate / o.n * 1e4) / 1e4 }));
}
