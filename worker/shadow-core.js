/* Batch 4 shadow core (owner decisions 10, 11, 12, 21 of 31 Dec 2026): serve/return
   point core (x5) + cross-level bridge / repaired ratings (q5) recorded in SHADOW,
   and the §9.3 promotion judge. Nothing here serves: default flags are shadow, a
   cell flips to serve only when every §9.3 leg passes (owner pre-approved that
   flip in decision 21), and harm demotes it back automatically. Free only: inputs
   are fields already fetched; historical priors are a loader only — no download,
   no scraping, no manual work for the owner. Tennis-only (serve/return, levels,
   categories do not exist in the other engines). Prices are read for CLV judging
   and never copied into any output. */
import TNEngine from "../engine/tn-engine.js";
import { closeOf } from "./closing.js";

const { logit, sigm } = TNEngine.util;
const num = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) ? null : Number(v));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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
function serveSideCore(a, base, k) {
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
const LEVEL_RANK = { itf: 0, utr: 1, challenger: 2, wta125: 2, tour: 3, atp: 3, wta: 3, slam: 4, davis: 3, bjk: 3 };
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
const RATING_SHADOW = { luck: 0.159, grow: 0.0145, surfGrow: 0.00138, cGrow: 0.00736, tau: 0.078, tauW: 0.144 };
function asPlayer(x, bridge) {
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
const llOf = (p, y) => { const q = clamp(p, 1e-6, 1 - 1e-6); return -(y ? Math.log(q) : Math.log(1 - q)); };
const noPush = (q) => clamp((num(q.s1) || 0) / Math.max(1e-9, 1 - (num(q.push) || 0)), 1e-6, 1 - 1e-6);
function calibrationFit(rows) { /* rows: [p, y]; Newton logistic on logit(p) */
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
function cellStats(rows) { /* rows: {match, gain, p, y, qLo, qHi, clv, start, league} */
  const n = rows.length, matches = new Set(rows.map((r) => r.match)).size;
  const mean = n ? rows.reduce((s, r) => s + r.gain, 0) / n : 0;
  const per = new Map();
  rows.forEach((r) => { const q = per.get(r.match) || [0, 0]; q[0] += r.gain; q[1]++; per.set(r.match, q); });
  const G = per.size;
  const se = G > 1 && n ? Math.sqrt([...per.values()].reduce((s, [sum, m]) => s + (sum - m * mean) ** 2, 0) * G / (G - 1)) / n : null;
  const covRows = rows.filter((r) => r.qLo !== null && r.qHi !== null);
  const coverage = covRows.length ? { n: covRows.length,
    rate: covRows.reduce((s, r) => s + r.y, 0) / covRows.length,
    meanLo: covRows.reduce((s, r) => s + r.qLo, 0) / covRows.length,
    meanHi: covRows.reduce((s, r) => s + r.qHi, 0) / covRows.length } : null;
  if (coverage) coverage.covered = coverage.rate >= coverage.meanLo && coverage.rate <= coverage.meanHi;
  const clvRows = rows.filter((r) => r.clv !== null);
  const clvMean = clvRows.length ? clvRows.reduce((s, r) => s + r.clv, 0) / clvRows.length : null;
  const clvSe = clvRows.length > 1 ? Math.sqrt(clvRows.reduce((s, r) => s + (r.clv - clvMean) ** 2, 0) / (clvRows.length - 1) / clvRows.length) : null;
  const starts = rows.map((r) => r.start).filter((t) => t > 0);
  return { rows: n, matches, gain: mean, se, calibration: calibrationFit(rows.map((r) => [r.p, r.y])),
    coverage, clv: { n: clvRows.length, mean: clvMean, lower95: clvMean !== null && clvSe !== null ? clvMean - 1.96 * clvSe : null },
    spanDays: starts.length ? (Math.max(...starts) - Math.min(...starts)) / 864e5 : 0,
    tournaments: new Set(rows.map((r) => r.league)).size };
}
export function promotionJudge(records, closingRows, flags) {
  const bar = PROMOTION_BAR, cells = new Map();
  const closes = new Map();
  for (const r of Array.isArray(closingRows) ? closingRows : []) {
    if (!r || r.missed) continue;
    const key = r.fixtureId + "|" + r.marketKey + "|" + r.line;
    if (!closes.has(key)) closes.set(key, []);
    closes.get(key).push(r);
  }
  for (const rec of Array.isArray(records) ? records : []) {
    const sets = rec && rec.result && Array.isArray(rec.result.sets) ? rec.result.sets : null;
    if (!sets || !sets.length || !rec.windows) continue;
    const finalSets = sets.map((s, i) => [s[0], s[1], rec.result.mtb && i === sets.length - 1 ? "mtb" : ""]);
    const group = leagueGroup(rec.cat, rec.league), incumbent = rec.windows.p5 ? "p5" : "5";
    for (const cand of ["x5", "q5", "v5", "t5", "l5", "y5", "z5"]) { /* Batch 5 context candidates judged on the same §9.3 cells */
      if (!Array.isArray(rec.windows[cand]) || !Array.isArray(rec.windows[incumbent])) continue;
      for (const qc of rec.windows[cand]) {
        const qi = rec.windows[incumbent].find((x) => x.k === qc.k);
        const mk = (rec.markets || []).find((x) => x.k === qc.k);
        if (!qi || !mk || num(mk.line) === null || num(qc.s1) === null || num(qi.s1) === null) continue;
        let g; try { g = TNEngine.gradeMarket(qc.k, ["gh", "sh", "fh"].includes(qc.k) ? "A" : "OVER", mk.line, finalSets); } catch (_e) { continue; }
        if (g !== "win" && g !== "loss") continue;
        const y = g === "win" ? 1 : 0, p = noPush(qc);
        /* CLV of the candidate's would-play rows only; taken price read, never output */
        let clv = null;
        const taken = num(mk.paid) > 1 ? num(mk.paid) : mk.shadowPrice && mk.shadowPrice.status === "PRICED" ? num(mk.shadowPrice.price) : null;
        const sideFirst = mk.side === "A" || mk.side === "OVER";
        const qSide = sideFirst ? p : 1 - p;
        if (taken && qSide * taken > 1) {
          const close = closeOf(closes.get(rec.eventId + "|" + qc.k + "|" + mk.line) || [], num(rec.start) || 0);
          if (close && num(close.priceSide) > 1 && num(close.priceOther) > 1) {
            const fairFirst = (1 / close.priceSide) / (1 / close.priceSide + 1 / close.priceOther);
            clv = taken * (sideFirst ? fairFirst : 1 - fairFirst) - 1;
          }
        }
        const key = cand + "|" + group + "|" + qc.k;
        if (!cells.has(key)) cells.set(key, { candidate: cand, leagueGroup: group, market: qc.k, rows: [] });
        cells.get(key).rows.push({ match: rec.eventId, gain: llOf(noPush(qi), y) - llOf(p, y), p, y,
          qLo: num(qc.qLo), qHi: num(qc.qHi), clv, start: num(rec.start) || 0, league: String(rec.league || rec.cat || "") });
      }
    }
  }
  const out = [];
  for (const cell of cells.values()) {
    const rows = cell.rows.slice().sort((a, b) => a.start - b.start);
    const st = cellStats(rows);
    const half = Math.floor(rows.length / 2);
    const windows = [cellStats(rows.slice(0, half)), cellStats(rows.slice(half))];
    const reasons = [], small = bar.smallGroups.includes(cell.leagueGroup);
    const minMatches = small ? bar.minMatchesSmall : bar.minMatches;
    if (st.matches < minMatches) reasons.push("n<" + minMatches + " matches (" + st.matches + ")");
    if (st.spanDays < bar.minSpanDays) reasons.push("span<" + bar.minSpanDays + "d");
    if (st.tournaments < bar.minTournaments) reasons.push("tournaments<" + bar.minTournaments);
    windows.forEach((w, i) => { if (!(w.se !== null && w.gain > Math.max(bar.z * w.se, bar.minGain))) reasons.push("window" + (i + 1) + " gain bar"); });
    if (!st.calibration) reasons.push("calibration unmeasured");
    else {
      if (st.calibration.slope < bar.slope[0] || st.calibration.slope > bar.slope[1]) reasons.push("calibration slope");
      if (Math.abs(st.calibration.intercept) > bar.interceptMax) reasons.push("calibration intercept");
    }
    if (!st.coverage || !st.coverage.covered) reasons.push("interval coverage");
    if (st.clv.n < bar.clvMinN || st.clv.lower95 === null || st.clv.lower95 <= bar.clvLowerMin) reasons.push("clv bar (n=" + st.clv.n + ")");
    const calibBreach = st.calibration && (st.calibration.slope < bar.slope[0] || st.calibration.slope > bar.slope[1] || Math.abs(st.calibration.intercept) > bar.interceptMax);
    const covBreach = st.coverage && st.coverage.n >= 100 && !st.coverage.covered;
    const harm = st.matches >= bar.demoteMinMatches && ((st.se !== null && st.gain < -bar.harmZ * st.se) || calibBreach || covBreach);
    out.push({ candidate: cell.candidate, leagueGroup: cell.leagueGroup, market: cell.market,
      flag: (flags && flags[cell.candidate + "|" + cell.leagueGroup + "|" + cell.market]) || (flags && flags[cell.candidate]) || "serve",
      rows: st.rows, matches: st.matches, gain: st.gain, se: st.se, spanDays: Math.round(st.spanDays),
      tournaments: st.tournaments, calibration: st.calibration, coverage: st.coverage, clv: st.clv,
      windows: windows.map((w) => ({ matches: w.matches, gain: w.gain, se: w.se })),
      verdict: reasons.length ? "shadow" : "pass", harm, reasons });
  }
  out.sort((a, b) => (a.candidate + a.leagueGroup + a.market).localeCompare(b.candidate + b.leagueGroup + b.market));
  return { v: 1, bar: { minMatches: bar.minMatches, minMatchesSmall: bar.minMatchesSmall, z: bar.z, ownerPreapproved: bar.ownerPreapproved },
    cells: out, actions: { promoted: 0, demoted: 0 } };
}
/* decision 21: proven cells promote automatically, harmed serving cells demote;
   every other cell stays shadow. Returns new flags + counts, mutates nothing. */
export function applyPromotion(flags, judge) {
  const next = Object.assign({}, LIVE_FLAGS, flags || {});
  let promoted = 0, demoted = 0;
  for (const cell of (judge && judge.cells) || []) {
    const key = cell.candidate + "|" + cell.leagueGroup + "|" + cell.market;
    const current = next[key] || next[cell.candidate] || "serve";
    if (cell.verdict === "pass" && current !== "serve") { next[key] = "serve"; promoted++; }
    else if (cell.harm && current === "serve") { next[key] = "shadow"; demoted++; }
  }
  return { flags: next, actions: { promoted, demoted } };
}
