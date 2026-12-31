/* Split part 2 of 4 of worker/shadow-core.js (maximum-split pilot; behaviour unchanged). */
import TNEngine from "../engine/tn-engine.js";
import { LEVEL_RANK, SHADOW_CONST, clamp, logit, num, sigm } from "./shadow-core-01.js";
export function bridgePrior(input) {
  const inp = input || {}, to = LEVEL_RANK[String(inp.toLevel || "tour").toLowerCase()] ?? 3;
  const from = LEVEL_RANK[String(inp.fromLevel || "").toLowerCase()];
  if (num(inp.lowerM) !== null && from !== undefined) {
    const steps = Math.max(0, to - from);
    return { m: num(inp.lowerM) + SHADOW_CONST.bridgeStep * steps,
      v: clamp((num(inp.lowerV) ?? 0.08) + SHADOW_CONST.bridgeVarPerStep * steps, 0.02, 0.35),
      n: num(inp.lowerN) || 0, source: "bridge", steps };
  }
  if (num(inp.rank) > 0) { /* ranking prior observation, placeholder weight */
    const ageAdj = num(inp.ageYears) !== null ? clamp((26 - num(inp.ageYears)) * 0.01, -0.1, 0.1) : 0;
    return { m: clamp(-0.55 * Math.log10(num(inp.rank) / 50), -1.4, 0.8) + ageAdj, v: 0.16, n: 0, source: "rank_prior", steps: 0 };
  }
  return { m: -1.18 + 0.18 * Math.max(0, 3 - to), v: SHADOW_CONST.debutVarCap, n: 0, source: "level_prior", steps: 0 };
}

/* ---- W3 rating repairs, shadow variant only --------------------------------
   Same state shape as TNFormula players; incumbent serving path untouched.
   Repairs: debut variance capped, surface variance floored, file age widens
   variance continuously (no 4-day cliff), missing player = bridge prior. */
export const RATING_SHADOW = { luck: 0.159, grow: 0.0145, surfGrow: 0.00138, cGrow: 0.00736, tau: 0.078, tauW: 0.144 };
export function asPlayer(x, bridge) {
  if (x && Number.isFinite(x.m)) return { m: x.m, v: clamp(num(x.v) ?? SHADOW_CONST.debutVarCap, 0.001, SHADOW_CONST.debutVarCap),
    at: num(x.at) || 0, n: num(x.n) || 0, c: num(x.c) || 0, cv: num(x.cv) || 0,
    s: Array.isArray(x.s) ? x.s : [0, 0, 0, 0], sv: Array.isArray(x.sv) ? x.sv : [0, 0, 0, 0],
    sat: Array.isArray(x.sat) ? x.sat : [0, 0, 0, 0], bridged: false };
  if (!bridge) return null;
  return { m: bridge.m, v: bridge.v, at: 0, n: bridge.n || 0, c: 0, cv: 0.02, s: [0, 0, 0, 0], sv: [0, 0, 0, 0], sat: [0, 0, 0, 0], bridged: true };
}
export function repairedRating(input) {
  const inp = input || {}, k = clamp(Math.round(num(inp.k) || 0), 0, 3), t = num(inp.tSec) || 0;
  const A = asPlayer(inp.A, inp.bridgeA), B = asPlayer(inp.B, inp.bridgeB);
  if (!A || !B || num(inp.base) === null) return null;
  const YEAR = 86400 * 365, R = RATING_SHADOW;
  const agedV = (x) => x.v + R.grow * Math.max(0, t - x.at) / YEAR
    + Math.max(SHADOW_CONST.surfaceVarFloor, (num(x.sv[k]) || 0) + R.surfGrow * Math.max(0, t - (num(x.sat[k]) || t)) / YEAR);
  const fileAge = Math.max(0, num(inp.fileAgeDays) || 0);
  const v = agedV(A) + agedV(B) + SHADOW_CONST.fileAgeVarPerDay * Math.max(0, fileAge - 1);
  const c = clamp(num(inp.base) + A.c + B.c, 0, 3);
  const x = A.m + (num(A.s[k]) || 0) - B.m - (num(B.s[k]) || 0);
  const d = TNEngine.gapForShareLogit(c, x);
  const day = inp.women ? R.tauW : R.tau;
  const sigR = clamp(Math.sqrt(v + day) / Math.max(0.2, TNEngine.shareSlope(c, d)), 0.03, 1.5);
  return { c, d, sigR, n: [A.n, B.n], nEff: Math.min(A.n, B.n), v,
    bridged: A.bridged && B.bridged ? "both" : A.bridged ? "A" : B.bridged ? "B" : null };
}

/* ---- M22 historical priors: loader only ------------------------------------
   Sackmann/MCP are CC BY-NC-SA non-commercial, private, never redistributed.
   No download is made here and none is needed from the owner: with no snapshot
   present the status is absent_unverified and the bridge uses own-data priors. */
export function priorsLoader(rows) {
  const licence = "CC BY-NC-SA 4.0 non-commercial, private use only, never redistributed";
  if (!Array.isArray(rows) || !rows.length) return { status: "absent_unverified", licence, n: 0, dropped: 0, source: "none" };
  let n = 0, dropped = 0; const surfaces = {};
  for (const r of rows) {
    if (r && r.winner && r.loser && r.tourney_date) { n++; if (r.surface) surfaces[r.surface] = (surfaces[r.surface] || 0) + 1; }
    else dropped++;
  }
  return { status: n ? "loaded" : "absent_unverified", licence, n, dropped, surfaces, source: "snapshot" };
}

/* ---- §9.3 promotion judge ---------------------------------------------------
   Settled ledger records + Batch 2 closing rows in; per candidate x league
   group x market scoreboard out. Counts/means only — no price value leaves. */
export const llOf = (p, y) => { const q = clamp(p, 1e-6, 1 - 1e-6); return -(y ? Math.log(q) : Math.log(1 - q)); };
export const noPush = (q) => clamp((num(q.s1) || 0) / Math.max(1e-9, 1 - (num(q.push) || 0)), 1e-6, 1 - 1e-6);
export function calibrationFit(rows) { /* rows: [p, y]; Newton logistic on logit(p) */
  if (rows.length < 30) return null;
  let a = 0, b = 1;
  for (let it = 0; it < 60; it++) {
    let ga = 0, gb = 0, haa = 1e-6, hab = 0, hbb = 1e-6;
    for (const [p, y] of rows) { const x = logit(clamp(p, 1e-6, 1 - 1e-6)), q = sigm(a + b * x), w = q * (1 - q);
      ga += y - q; gb += (y - q) * x; haa += w; hab += w * x; hbb += w * x * x; }
    const det = haa * hbb - hab * hab; if (!(det > 1e-12)) return null;
    const da = (hbb * ga - hab * gb) / det, db = (haa * gb - hab * ga) / det;
    a += da; b += db; if (Math.abs(da) + Math.abs(db) < 1e-10) break;
  }
  return Number.isFinite(a) && Number.isFinite(b) ? { intercept: a, slope: b } : null;
}
