/* Split part 1 of 4 of worker/shadow-core.js (maximum-split pilot; behaviour unchanged). */
import TNEngine from "../engine/tn-engine.js";
/* Batch 4 shadow core (owner decisions 10, 11, 12, 21 of 31 Dec 2026): serve/return
   point core (x5) + cross-level bridge / repaired ratings (q5) recorded in SHADOW,
   and the §9.3 promotion judge. Nothing here serves: default flags are shadow, a
   cell flips to serve only when every §9.3 leg passes (owner pre-approved that
   flip in decision 21), and harm demotes it back automatically. Free only: inputs
   are fields already fetched; historical priors are a loader only — no download,
   no scraping, no manual work for the owner. Tennis-only (serve/return, levels,
   categories do not exist in the other engines). Prices are read for CLV judging
   and never copied into any output. */

export const { logit, sigm } = TNEngine.util;
export const num = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) ? null : Number(v));
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const SHADOW_FLAGS = Object.freeze({ x5: "shadow", q5: "shadow", v5: "shadow", t5: "shadow", l5: "shadow", y5: "shadow", z5: "shadow" });
/* Owner 31 Dec 2026 12:13: everything wired goes LIVE immediately, engine learns
   from live results and auto-corrects. Default serve; judge demotes on harm. */
export const LIVE_FLAGS = Object.freeze({ x5: "serve", q5: "serve", v5: "serve", t5: "serve", l5: "serve", y5: "serve", z5: "serve" });
/* placeholder constants, labelled simulated until shadow fits them (PEAK M1/M6/W3) */
export const SHADOW_CONST = Object.freeze({
  serveK: 400,          /* shrinkage, in serve/return points (M1 placeholder start) */
  bridgeStep: -0.18,    /* log game-share per level step up (placeholder) */
  bridgeVarPerStep: 0.06,
  debutVarCap: 0.25,    /* never 24.1 again (W3) */
  surfaceVarFloor: 0.02,/* never 0.00405-tiny again (W3) */
  fileAgeVarPerDay: 0.002, /* continuous widening past the old 4-day cliff */
});
export const PROMOTION_BAR = Object.freeze({
  minMatches: 300, minMatchesSmall: 150, smallGroups: ["davis", "bjk", "wta125"],
  minSpanDays: 28, minTournaments: 2, z: 2.77, minGain: 0.002,
  slope: [0.8, 1.25], interceptMax: 0.1, coverage: [0.75, 0.85],
  clvLowerMin: -0.005, clvMinN: 30, harmZ: 2, demoteMinMatches: 100,
  ownerPreapproved: true, /* decision 21 supersedes the §9.3.6 approval point */
});

export function leagueGroup(cat, league) {
  const s = String(cat || "") + " " + String(league || "");
  if (/australian open|french open|roland garros|us open|wimbledon/i.test(s) && !/qualif/i.test(s)) return "slam";
  if (/davis/i.test(s)) return "davis";
  if (/billie jean/i.test(s)) return "bjk";
  if (/125/.test(s)) return "wta125";
  if (/challenger/i.test(s)) return "challenger";
  if (/utr/i.test(s)) return "utr";
  if (/^wta| wta/i.test(s)) return "wta";
  if (/^atp| atp/i.test(s)) return "atp";
  return "other";
}

/* ---- M1 serve/return point core -------------------------------------------
   agg per player over the last 5 (display/gate window unchanged): point counts
   already fetched, first/second split when present, and the mean deviation of
   the opponents faced (opponent adjustment). Deviations are shrunk by points. */
export function serveSideCore(a, base, k) {
  if (!a || !(a.matches >= 3)) return null;
  const counts = [a.svW, a.svP, a.rtW, a.rtP].map(num);
  if (counts.some((v) => v === null || v < 0) || !(a.svP > 0 && a.rtP > 0) || a.svW > a.svP || a.rtW > a.rtP) return null;
  const shrunk = (w, p, prior) => (w + k * prior) / (p + k);
  let pServe = shrunk(a.svW, a.svP, base), splitUsed = false;
  const fs = [a.fsIn, a.fsTot, a.fsW, a.fsP, a.ssW, a.ssP].map(num);
  if (fs.every((v) => v !== null && v >= 0) && a.fsTot >= 50 && a.fsIn <= a.fsTot && a.fsW <= a.fsP && a.ssW <= a.ssP && a.fsP > 0 && a.ssP > 0) {
    const fsRate = shrunk(a.fsIn, a.fsTot, 0.6), fsWin = shrunk(a.fsW, a.fsP, Math.min(0.95, base + 0.12)), ssWin = shrunk(a.ssW, a.ssP, Math.max(0.05, base - 0.14));
    pServe = 0.5 * pServe + 0.5 * (fsRate * fsWin + (1 - fsRate) * ssWin); splitUsed = true;
  }
  const pReturn = shrunk(a.rtW, a.rtP, 1 - base);
  const wS = a.svP / (a.svP + k), wR = a.rtP / (a.rtP + k);
  return {
    serveDev: logit(clamp(pServe, 0.05, 0.97)) - logit(base) + wS * (num(a.oppReturnDev) || 0),
    returnDev: logit(clamp(pReturn, 0.03, 0.95)) - logit(1 - base) + wR * (num(a.oppServeDev) || 0),
    pts: Math.min(a.svP, a.rtP), splitUsed,
  };
}
export function serveCore(input) {
  const base = clamp(num(input && input.basePoint) || 0.62, 0.4, 0.8), k = SHADOW_CONST.serveK;
  const A = serveSideCore(input && input.A, base, k), B = serveSideCore(input && input.B, base, k);
  if (!A || !B) return null;
  const mu = logit(base);
  const pA = sigm(mu + A.serveDev - B.returnDev), pB = sigm(mu + B.serveDev - A.returnDev);
  if (!(pA > 0.2 && pA < 0.97 && pB > 0.2 && pB < 0.97)) return null;
  const lA = logit(TNEngine.holdProb(pA)), lB = logit(TNEngine.holdProb(pB));
  /* own uncertainty: delta method on each point rate, shrunk sample in the denom */
  const varL = (p, pts) => { const e = 1e-4, dLdP = (logit(TNEngine.holdProb(p + e)) - logit(TNEngine.holdProb(p - e))) / (2 * e);
    return dLdP * dLdP * p * (1 - p) / (pts + k); };
  const sigR = clamp(Math.sqrt(varL(pA, A.pts) + varL(pB, B.pts)) / 2, 0.03, 1.2);
  const nEff = Math.round(Math.min(A.pts, B.pts) * k / (Math.min(A.pts, B.pts) + k));
  return { c: (lA + lB) / 2, d: (lA - lB) / 2, sigR, nEff, pA, pB, splitUsed: A.splitUsed || B.splitUsed,
    dev: { serveA: A.serveDev, returnA: A.returnDev, serveB: B.serveDev, returnB: B.returnDev } };
}

/* ---- M6 cross-level bridge prior ------------------------------------------ */
export const LEVEL_RANK = { itf: 0, utr: 1, challenger: 2, wta125: 2, tour: 3, atp: 3, wta: 3, slam: 4, davis: 3, bjk: 3 };
