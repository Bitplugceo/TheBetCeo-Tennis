/* LOCKED NOTE #1533 (LOCKED #1533): issue 672, LOCKED NOTE #1551 (LOCKED #1551): issue 775, LOCKED NOTE #1552 (LOCKED #1552): issue 776, LOCKED NOTE #1553 (LOCKED #1553): issue 777, LOCKED NOTE #1581 (LOCKED #1581): issue 908, LOCKED NOTE #1582 (LOCKED #1582): issue 909, LOCKED NOTE #1613 (LOCKED #1613): issue 1141, LOCKED NOTE #1614 (LOCKED #1614): issue 1142, LOCKED NOTE #1644 (LOCKED #1644): issue 1304, LOCKED NOTE #1645 (LOCKED #1645): issue 1305, LOCKED NOTE #1692 (LOCKED #1692): issue 1727, LOCKED NOTE #1778 (LOCKED #1778): issue 2010, LOCKED NOTE #1779 (LOCKED #1779): issue 2011, LOCKED NOTE #1808 (LOCKED #1808): issue 2183, LOCKED NOTE #1824 (LOCKED #1824): issue 2276, LOCKED NOTE #1825 (LOCKED #1825): issue 2304, LOCKED NOTE #1868 (LOCKED #1868): issue 2402, LOCKED NOTE #1869 (LOCKED #1869): issue 2403, LOCKED NOTE #1870 (LOCKED #1870): issue 2404, LOCKED NOTE #1871 (LOCKED #1871): issue 2405, LOCKED NOTE #1872 (LOCKED #1872): issue 2406, LOCKED NOTE #1873 (LOCKED #1873): issue 2408. Fixed for good, see LOCKED-NOTES.md. */
/* Independent checks for engine/tn-engine.js. Run: node tests/engine.test.js
   Every expected value here is computed a different way from the engine (closed form vs recursion,
   exact vs simulation, hand-worked scorelines), so a passing run means two methods agree. */
"use strict";
const E = require("../engine/tn-engine.js");
let pass = 0, fail = 0; const failures = [];
function ok(name, cond, detail) { if (cond) pass++; else { fail++; failures.push(name + (detail ? " — " + detail : "")); } }
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-9);
const sumMap = (m) => [...m.values()].reduce((s, x) => s + x, 0);

/* ---- game ---- */
function gameRec(p) { const q = 1 - p, memo = new Map(); const f = (a, b) => { if (a >= 4 && a - b >= 2) return 1; if (b >= 4 && b - a >= 2) return 0; if (a >= 60 || b >= 60) return 0.5; /* deep deuce: mass below 1e-12 */ const k = a + "," + b; if (!memo.has(k)) memo.set(k, p * f(a + 1, b) + q * f(a, b + 1)); return memo.get(k); }; return f(0, 0); }
[0.3, 0.5, 0.55, 0.6, 0.64, 0.7, 0.8].forEach((p) => ok("hold(" + p + ") closed form = point recursion", near(E.holdProb(p), gameRec(p), 1e-4), E.holdProb(p) + " vs " + gameRec(p)));
ok("hold(0.5) = 0.5 exactly", near(E.holdProb(0.5), 0.5, 1e-12));
ok("hold(0.64) = 0.8126", near(E.holdProb(0.64), 0.812615, 1e-6));
ok("holdFrom(0,0) = holdProb", near(E.holdFrom(0, 0, 0.62), E.holdProb(0.62), 1e-12));
ok("holdFrom deuce = p²/(p²+q²)", near(E.holdFrom(3, 3, 0.6), 0.36 / (0.36 + 0.16), 1e-12));
ok("pointFromHold inverts holdProb", near(E.holdProb(E.pointFromHold(0.8)), 0.8, 1e-9));
ok("no-ad hold(0.5) = 0.5", near(E.holdProb(0.5, true), 0.5, 1e-12));

/* ---- tiebreak ---- */
function tbSim(pa, pb, T, aFirst, N, seed) { const r = E.rng32(seed); let w = 0; for (let i = 0; i < N; i++) { let a = 0, b = 0, n = 0; for (;;) { const aSrv = (Math.floor((n + 1) / 2) % 2 === 0) === aFirst; if (r() < (aSrv ? pa : 1 - pb)) a++; else b++; n++; if (a >= T && a - b >= 2) { w++; break; } if (b >= T && b - a >= 2) break; } } return w / N; }
ok("tiebreak symmetric players = 0.5", near(E.tiebreakProb(0.62, 0.62, true, 7), 0.5, 1e-12));
const tbx = E.tiebreakProb(0.64, 0.60, true, 7), tbs = tbSim(0.64, 0.60, 7, true, 300000, 7);
ok("tiebreak exact vs 300k simulation (A first)", near(tbx, tbs, 0.004), tbx + " vs " + tbs);
const tbx2 = E.tiebreakProb(0.64, 0.60, false, 10), tbs2 = tbSim(0.64, 0.60, 10, false, 300000, 9);
ok("10-point tiebreak exact vs simulation (B first)", near(tbx2, tbs2, 0.004), tbx2 + " vs " + tbs2);
ok("tiebreak service order: points 0..6 = F,O,O,F,F,O,O", [0, 1, 2, 3, 4, 5, 6].map(E.tbServerIsFirst).join() === "true,false,false,true,true,false,false");

/* ---- set & match: distribution integrity ---- */
const fmts = Object.keys(E.FORMATS);
fmts.forEach((f) => { const D = E.matchDistribution(0.64, 0.6, f, null); ok("distribution sums to 1: " + f, near(sumMap(D.final) + D.lost, 1, 1e-9), String(sumMap(D.final))); ok("first-set distribution sums to 1: " + f, near(sumMap(D.first), 1, 1e-9)); });
fmts.forEach((f) => { const D = E.matchDistribution(0.62, 0.62, f, null), M = E.marginals(D); ok("equal players win 50%: " + f, near(M.win, 0.5, 1e-9), String(M.win)); });

/* swap symmetry */
fmts.forEach((f) => {
  const D1 = E.marginals(E.matchDistribution(0.66, 0.58, f, null)), D2 = E.marginals(E.matchDistribution(0.58, 0.66, f, null));
  ok("swap players -> 1 - P: " + f, near(D1.win, 1 - D2.win, 1e-12));
  ok("swap players -> A games = swapped B games: " + f, near(E.meanOf(D1.A), E.meanOf(D2.B), 1e-9));
  ok("swap players -> game margin mirrors: " + f, near(E.meanOf(D1.M), -E.meanOf(D2.M), 1e-9));
});

/* best-of-5 against an independent set recursion that ignores server carry-over (equal players => equal) */
{ const s = 0.6, d = 0.7; const f = (a, b) => a === 3 ? 1 : b === 3 ? 0 : ((a === 2 && b === 2) ? d : s) * f(a + 1, b) + (1 - ((a === 2 && b === 2) ? d : s)) * f(a, b + 1);
  ok("bo5 3-2 term (doc formula) = recursion", near(s ** 3 + 3 * s ** 3 * (1 - s) + 6 * s * s * (1 - s) ** 2 * d, f(0, 0), 1e-12)); }

/* exact vs Monte Carlo, full scoreline markets, with convergence */
function mcMarg(pA, pB, f, N, seed) { const r = E.rng32(seed); const fm = E.getFormat(f); let w = 0, T = 0, A = 0, S3 = 0, f1 = 0, ft = 0; for (let i = 0; i < N; i++) { const s = E.summarizeSets(E.simulateMatch(pA, pB, f, null, r), fm.mtbGames); if (s.sA > s.sB) w++; T += s.gA + s.gB; A += s.gA; if (s.sA + s.sB === 3) S3++; if (s.first.a > s.first.b) f1++; ft += s.first.a + s.first.b; } return { w: w / N, T: T / N, A: A / N, S3: S3 / N, f1: f1 / N, ft: ft / N }; }
["bo3-tb7", "bo5-tb10", "bo3-mtb", "bo3-adv"].forEach((f) => {
  const M = E.marginals(E.matchDistribution(0.65, 0.6, f, null));
  const ex = { w: M.win, T: E.meanOf(M.T), A: E.meanOf(M.A), S3: M.S.get(3) || 0, f1: M.win1, ft: E.meanOf(M.FT) };
  const small = mcMarg(0.65, 0.6, f, 20000, 11), big = mcMarg(0.65, 0.6, f, 200000, 12);
  ok("MC 200k ≈ exact, match win: " + f, near(big.w, ex.w, 0.004), big.w + " vs " + ex.w);
  ok("MC 200k ≈ exact, total games: " + f, near(big.T, ex.T, 0.06), big.T + " vs " + ex.T);
  ok("MC 200k ≈ exact, A games: " + f, near(big.A, ex.A, 0.05), big.A + " vs " + ex.A);
  ok("MC 200k ≈ exact, P(3 sets): " + f, near(big.S3, ex.S3, 0.004), big.S3 + " vs " + ex.S3);
  ok("MC 200k ≈ exact, first-set winner: " + f, near(big.f1, ex.f1, 0.004), big.f1 + " vs " + ex.f1);
  ok("MC 200k ≈ exact, first-set games: " + f, near(big.ft, ex.ft, 0.03), big.ft + " vs " + ex.ft);
  ok("MC converges (200k closer than 20k, total games): " + f, Math.abs(big.T - ex.T) <= Math.abs(small.T - ex.T) + 0.02);
});

/* formats behave as tennis does */
{ const M = E.marginals(E.matchDistribution(0.64, 0.6, "bo3-tb7", null)); ok("bo3 has only 2 or 3 sets", [...M.S.keys()].every((k) => k === 2 || k === 3)); ok("bo3 total games within 12..39", [...M.T.keys()].every((k) => k >= 12 && k <= 39)); }
{ const M = E.marginals(E.matchDistribution(0.64, 0.6, "bo5-tb7", null)); ok("bo5 has 3, 4 or 5 sets", [...M.S.keys()].every((k) => k >= 3 && k <= 5)); ok("bo5 set margins are ±1..3", [...M.SM.keys()].every((k) => Math.abs(k) >= 1 && Math.abs(k) <= 3)); }
{ const M = E.marginals(E.matchDistribution(0.64, 0.6, "bo3-mtb", null)); ok("match tiebreak counts as one game (max 27 games: 7-6 6-7 + 1)", Math.max(...M.T.keys()) === 27, String(Math.max(...M.T.keys()))); }
{ const D = E.matchDistribution(0.64, 0.6, "bo3-adv", null); const big = [...D.final.keys()].some((k) => { const [, , a, b] = k.split(",").map(Number); return a + b > 39; }); ok("advantage final set allows > 39 games", big); ok("advantage truncation mass < 1e-12", D.lost < 1e-12, String(D.lost)); }
{ const D = E.matchDistribution(0.64, 0.6, "bo3-tb10", null); const fs = [...D.first.keys()]; ok("first set ends at valid scores only", fs.every((k) => { const [a, b] = k.split(",").map(Number); const w = Math.max(a, b), l = Math.min(a, b); return (w === 6 && l <= 4) || (w === 7 && (l === 5 || l === 6)); })); }
/* known first server matters slightly, unknown is the 50/50 average */
{ const a = E.marginals(E.matchDistribution(0.66, 0.6, "bo3-tb7", true)).win, b = E.marginals(E.matchDistribution(0.66, 0.6, "bo3-tb7", false)).win, u = E.marginals(E.matchDistribution(0.66, 0.6, "bo3-tb7", null)).win;
  ok("unknown first server = average of both", near(u, (a + b) / 2, 1e-12)); }

/* ---- markets ---- */
{ const M = E.marginals(E.matchDistribution(0.65, 0.6, "bo3-tb7", null));
  E.MARKETS.forEach((mk) => { const line = { tg: 22.5, gh: -2.5, pa: 12.5, pb: 10.5, sh: -1.5, ft: 9.5, fh: -1.5 }[mk.key]; const r = E.evaluateMarket(mk.key, M, line); ok("market produced: " + mk.key, r && r.model && near(r.model.s1 + r.model.s2 + r.model.push, 1, 1e-9)); ok("edge = win chance over 50%, best side first: " + mk.key, r.edge && near(r.edge[r.edge.best.side === r.sides[0] ? "s1" : "s2"].diff, Math.max(r.modelNoPush.s1, r.modelNoPush.s2) - 0.5, 1e-9), JSON.stringify(r.edge)); });
  /* integer line push */
  const r = E.evaluateMarket("tg", M, 22); ok("integer line has push mass", r.model.push > 0.02, String(r.model.push)); ok("push excluded from over and under", near(r.model.s1 + r.model.s2, 1 - r.model.push, 1e-12));
  ok("missing line on a total -> no probability", E.evaluateMarket("tg", M).model === null);
  /* handicap direction: A -2.5 covers iff A wins by 3+ games */
  let cover = 0; M.M.forEach((p, v) => { if (v >= 3) cover += p; }); ok("A -2.5 game handicap = P(A margin ≥ 3)", near(E.evaluateMarket("gh", M, -2.5).model.s1, cover, 1e-12));
  let coverB = 0; M.M.forEach((p, v) => { if (v <= 2) coverB += p; }); ok("B +2.5 = P(A margin ≤ 2)", near(E.evaluateMarket("gh", M, -2.5).model.s2, coverB, 1e-12));
  let sh = 0; M.SM.forEach((p, v) => { if (v === 2) sh += p; }); ok("A -1.5 sets (bo3) = P(A wins 2-0)", near(E.evaluateMarket("sh", M, -1.5).model.s1, sh, 1e-12));
  ok("set handicap ≠ game handicap", !near(E.evaluateMarket("sh", M, -1.5).model.s1, E.evaluateMarket("gh", M, -1.5).model.s1, 1e-6));
  ok("first-set winner differs from match winner", !near(M.win, M.win1, 1e-6));
  /* consistency: A games + B games = total games; P(2 sets) = P(2-0) + P(0-2) */
  ok("E[A]+E[B] = E[total]", near(E.meanOf(M.A) + E.meanOf(M.B), E.meanOf(M.T), 1e-9));
  ok("E[A]-E[B] = E[margin]", near(E.meanOf(M.A) - E.meanOf(M.B), E.meanOf(M.M), 1e-9));
  ok("P(2 sets) = P(2-0) + P(0-2)", near(M.S.get(2), (M.SM.get(2) || 0) + (M.SM.get(-2) || 0), 1e-12));
  ok("P(A wins) = P(set margin > 0)", near(M.win, (M.SM.get(2) || 0) + (M.SM.get(1) || 0), 1e-12));
  ok("no price helper is left in the engine", !("noVig" in E) && !("validOdds" in E));
}

/* ---- the example scoreline from the spec: 7-5, 6-4 ---- */
{ const sets = [[7, 5, ""], [6, 4, ""]]; const s = E.summarizeSets(sets);
  ok("7-5 6-4: total 22", s.gA + s.gB === 22); ok("7-5 6-4: A 13, B 9", s.gA === 13 && s.gB === 9); ok("7-5 6-4: 2 sets", s.sA + s.sB === 2);
  ok("7-5 6-4: first set 12 games, margin +2", s.first.a + s.first.b === 12 && s.first.a - s.first.b === 2);
  ["mw", "fw", "ts", "wt"].forEach((k) => { let threw = false; try { E.gradeMarket(k, "A", 2.5, sets); } catch (_e) { threw = true; } ok("removed market is not graded: " + k, threw); });
  ok("removed markets are not engine markets", !E.MARKETS.some((m) => ["mw", "fw", "ts"].includes(m.key)) && E.MARKETS.length === 7);
  ok("grade tg over 21.5 = win", E.gradeMarket("tg", "OVER", 21.5, sets) === "win");
  ok("grade tg over 22 = push", E.gradeMarket("tg", "OVER", 22, sets) === "push");
  ok("grade tg under 22 = push", E.gradeMarket("tg", "UNDER", 22, sets) === "push");
  ok("grade gh A -3.5 = win (margin 4)", E.gradeMarket("gh", "A", -3.5, sets) === "win");
  ok("grade gh A -4 = push", E.gradeMarket("gh", "A", -4, sets) === "push");
  ok("grade gh B +3.5 (line given as A -3.5) = loss", E.gradeMarket("gh", "B", -3.5, sets) === "loss");
  ok("grade sh A -1.5 = win", E.gradeMarket("sh", "A", -1.5, sets) === "win");
  ok("grade sh B -1.5 = loss", E.gradeMarket("sh", "B", -1.5, sets) === "loss");
  ok("grade ft under 12.5 = win", E.gradeMarket("ft", "UNDER", 12.5, sets) === "win");
  ok("grade fh A -1.5 = win", E.gradeMarket("fh", "A", -1.5, sets) === "win");
  ok("grade pa over 12.5 = win; pb under 9.5 = win", E.gradeMarket("pa", "OVER", 12.5, sets) === "win" && E.gradeMarket("pb", "UNDER", 9.5, sets) === "win");
}
/* best of 5 and match tiebreak settlement */
{ const s5 = [[6, 4, ""], [3, 6, ""], [7, 6, "tb"], [4, 6, ""], [7, 6, "tb"]];
  ok("bo5 3-2: A wins, 5 sets", E.summarizeSets(s5).sA === 3 && E.summarizeSets(s5).sB === 2 && E.gradeMarket("sh", "A", -0.5, s5) === "win");
  ok("bo5 total games = 55", E.summarizeSets(s5).gA + E.summarizeSets(s5).gB === 55);
  const mt = [[6, 4, ""], [4, 6, ""], [10, 8, "mtb"]]; const sm = E.summarizeSets(mt, "one");
  ok("match tiebreak counted as 1 game: total 21", sm.gA + sm.gB === 21); ok("match tiebreak: A wins 2-1", sm.sA === 2 && sm.sB === 1); }

/* ---- strength ---- */
{ const c = 1.3, d = 0.4; const pp = E.pointsFromGap(c, d); ok("gap -> holds reproduce", near(E.holdProb(pp.pA), E.util.sigm(c + d), 1e-9) && near(E.holdProb(pp.pB), E.util.sigm(c - d), 1e-9));
  const g = E.gapForMatchWin(c, 0.7, 0.5, "bo3-tb7"); ok("gapForMatchWin hits target", near(E.matchWinFromGap(c, g, 0.5, "bo3-tb7"), 0.7, 1e-4));
  ok("gapForMatchWin antisymmetric", near(E.gapForMatchWin(c, 0.3, 0.5, "bo3-tb7"), -g, 1e-4)); }
/* Elo */
{ ok("Elo example: 1900 v 1750 = 0.703", near(E.eloExpected(1900, 1750), 0.7034, 1e-4)); ok("K(100) = 38.86", near(E.eloK(100), 38.86, 0.01));
  const pool = E.createEloPool(); const pre = pool.update({ t: 1, a: "x", b: "y", winner: "a", surface: "hard", level: "main" });
  ok("Elo pre-match prob for debutants = 0.5", near(pre.p, 0.5, 1e-12));
  ok("Elo zero-sum for equal n", near(pool.rating("x", "hard").overall + pool.rating("y", "hard").overall, 3000, 1e-9));
  let threw = false; try { pool.update({ t: 0, a: "x", b: "y", winner: "a", surface: "hard", level: "main" }); } catch (_e) { threw = true; } ok("Elo refuses out-of-order matches", threw);
  const p2 = E.createEloPool(); p2.update({ t: 1, a: "c", b: "d", winner: "a", surface: "clay", level: "challenger" }); ok("Challenger debut = 1350", near(p2.rating("c", "clay").overall + p2.rating("d", "clay").overall, 2700, 1e-9));
  const p3 = E.createEloPool(); const r = p3.update({ t: 1, a: "e", b: "f", winner: "a", surface: "grass", level: "itf", walkover: true }); ok("walkover skipped", r === null && p3.rating("e", "grass") === null);
  const p4 = E.createEloPool(); p4.update({ t: 1, a: "g", b: "h", winner: "a", surface: "hard", level: "main", retired: true }); const p5 = E.createEloPool(); p5.update({ t: 1, a: "g", b: "h", winner: "a", surface: "hard", level: "main" });
  ok("retirement gives half the rating change", near(p4.rating("g", "hard").overall - 1500, 0.5 * (p5.rating("g", "hard").overall - 1500), 1e-9)); }
/* serve/return */
{ ok("missing serve stats -> null (not zero)", E.serveReturnPoints({ serveWon: 100, servePlayed: 150 }, { serveWon: 90, servePlayed: 150, returnWon: 50, returnPlayed: 150 }, 0.63, 300) === null);
  const sr = E.serveReturnPoints({ serveWon: 650, servePlayed: 1000, returnWon: 400, returnPlayed: 1000 }, { serveWon: 610, servePlayed: 1000, returnWon: 360, returnPlayed: 1000 }, 0.63, 300);
  const sA = (650 + 300 * 0.63) / 1300, rB = (360 + 300 * 0.37) / 1300; ok("serve/return denominators and baseline", near(sr.pA, 0.63 + (sA - 0.63) - (rB - 0.37), 1e-12));
  ok("percentages rejected as counts", E.shrinkRate(70, 0.6, 0.6, 300) === null); }
/* features & blender */
{ ok("layoff = ln(1+days)", near(E.FEATURES.layoff(0, 10 * 864e5), Math.log(11), 1e-12)); ok("missing layoff -> null", E.FEATURES.layoff(undefined, 1) === null);
  ok("h2h shrinks: one win at E=0.5 -> 0.0833", near(E.FEATURES.h2h([{ S: 1, E: 0.5 }]), 0.5 / 6, 1e-12));
  ok("fatigue unknown minutes -> null", E.FEATURES.fatigue([{ t: 1, minutes: undefined }], 2) === null);
  const coef = { elo: 1.1, form: 0.5 }; const x = { elo: 0.8, form: 0.1 }, xs = { elo: -0.8, form: -0.1 };
  ok("blender swap symmetry", near(E.blendPredict(coef, x), 1 - E.blendPredict(coef, xs), 1e-12)); }

/* audit 17 Dec 2026: exact quadrature, share <-> gap conversion, advantage-set keys */
{ let v = 0, w = 0; E.QZ.forEach((z, i) => { v += E.QW[i] * z * z; w += E.QW[i]; });
  ok("strength uncertainty: Gauss-Hermite weights sum to 1 and give variance 1", Math.abs(w - 1) < 1e-5 && Math.abs(v - 1) < 1e-5, w + " " + v);
  [[23.95, 0.375], [22.31, 0.3295], [21.72, 0.3163]].forEach(([t, p3]) => { const cal = E.calibrateCategory(t, p3, "bo3-tb7");
    [-0.8, 0.15, 0.4, 1.2].forEach((x) => { const d = E.gapForShareLogit(cal.c, x); ok(`gap for share log-odds ${x} (avg total ${t}) reproduces it`, Math.abs(E.shareLogitFromGap(cal.c, d) - x) < 0.002 && Math.sign(d) === Math.sign(x) && Math.abs(d) > Math.abs(x), d); }); });
  [[23.95, 0.375], [23.2, 0.357], [21.72, 0.316], [22.31, 0.3295]].forEach(([t, p3]) => { const q = E.calibrateCategory(t, p3, "bo3-tb7"); ok("the level of a category meets its two targets (" + t + ", " + p3 + ")", q.err < 0.05, q.err + " " + q.c); });
  const cal = E.calibrateCategory(23.95, 0.375, "bo3-tb7"), d = E.gapForShareLogit(cal.c, 0.4);
  ok("ATP: a 0.40 rating gap is a 0.69 hold-logit gap (was used as 0.34)", Math.abs(d - 0.688) < 0.01, d);
  ok("share slope is the conversion factor (0.59 for ATP)", Math.abs(E.shareSlope(cal.c, d) - 0.593) < 0.01, E.shareSlope(cal.c, d));
  const o = E.setOutcomes(0.52, 0.52, true, "adv", false); const tot = o.list.reduce((s, x) => s + x.p, 0) + o.lost;
  ok("advantage set: every score reached is a legal final score and the mass adds to 1", Math.abs(tot - 1) < 1e-9 && o.list.every((x) => Math.max(x.a, x.b) >= 6 && Math.abs(x.a - x.b) >= 2 && Math.max(x.a, x.b) <= 162), tot); }

/* weak tests of the list, part 15 */
/* the sums themselves, each worked out a second way */
{ const T = E.FORMATS, DAY = 864e5;
  /* a match put together set by set, with who serves next carried over: a second way to the win chance and the length */
  const bySets = (pA, pB, f, first) => { const fm = E.getFormat(f), need = (fm.bestOf + 1) / 2; let win = 0, games = 0;
    const go = (a, b, srv, p, g) => { if (p < 1e-15) return; if (a === need || b === need) { if (a === need) win += p; games += p * g; return; } const o = E.setOutcomes(pA, pB, srv, a === need - 1 && b === need - 1 ? fm.finalSet : fm.setType, fm.noAd); o.list.forEach((x) => go(a + (x.a > x.b ? 1 : 0), b + (x.a > x.b ? 0 : 1), x.aNext, p * x.p, g + x.a + x.b)); };
    go(0, 0, first, 1, 0); return { win, games }; };
  ok("#908 the kinds of match are these seven", Object.keys(T).sort().join() === "bo3-adv,bo3-mtb,bo3-tb10,bo3-tb7,bo5-adv,bo5-tb10,bo5-tb7" && Object.keys(T).every((k) => T[k].bestOf === Number(k[2])), Object.keys(T).join());
  ["bo3-tb7", "bo3-tb10", "bo3-mtb", "bo5-tb7", "bo5-tb10"].forEach((f) => { const M = E.marginals(E.matchDistribution(0.66, 0.58, f, true)), x = bySets(0.66, 0.58, f, true); ok("#672 #2402 the whole match equals its sets put together: " + f, near(M.win, x.win, 1e-9) && near(E.meanOf(M.T), x.games, 1e-9), [M.win, x.win, E.meanOf(M.T), x.games].join()); });
  [["bo3-tb10", 0.8463838646], ["bo5-tb7", 0.8977407037], ["bo5-adv", 0.9004706148]].forEach(([f, w]) => { const got = E.marginals(E.matchDistribution(0.66, 0.58, f, null)).win; ok("#2402 the win chance of this kind of match: " + f, near(got, w, 1e-8), String(got)); });
  ["bo3-tb10", "bo5-tb7", "bo5-adv"].forEach((f) => { const M = E.marginals(E.matchDistribution(0.65, 0.6, f, null)), s = mcMarg(0.65, 0.6, f, 60000, 21); ok("#2402 and a simulation agrees: " + f, near(s.w, M.win, 0.008) && near(s.T, E.meanOf(M.T), 0.15) && near(s.A, E.meanOf(M.A), 0.1), [s.w, M.win, s.T, E.meanOf(M.T)].join()); });
  /* a game */
  const q = 0.4, h = (a, b, noAd) => { if (noAd ? a === 4 : a >= 4 && a - b >= 2) return 1; if (noAd ? b === 4 : b >= 4 && b - a >= 2) return 0; return a + b > 80 ? 0.5 : 0.6 * h2(a + 1, b, noAd) + q * h2(a, b + 1, noAd); }, memo = new Map(), h2 = (a, b, n) => { const k = a + "," + b + n; if (!memo.has(k)) memo.set(k, h(a, b, n)); return memo.get(k); };
  ok("#775 a game without advantage is another sum", near(E.holdProb(0.6, true), 0.710208, 1e-9) && near(E.holdProb(0.6, true), h2(0, 0, true), 1e-9) && near(E.holdFrom(3, 3, 0.6, true), 0.6, 1e-12) && E.holdProb(0.6) > E.holdProb(0.6, true), String(E.holdProb(0.6, true)));
  [[4, 3], [3, 4], [3, 0], [0, 3], [2, 1], [1, 3]].forEach(([a, b]) => ok(`#909 the chance to hold from ${a}-${b}`, near(E.holdFrom(a, b, 0.6), h2(a, b, false), 1e-6), E.holdFrom(a, b, 0.6) + " " + h2(a, b, false)));
  /* a tiebreak, point by point */
  const tb = (pa, pb, N, aFirst) => { const m = new Map(), f = (a, b) => { if (a >= N && a - b >= 2) return 1; if (b >= N && b - a >= 2) return 0; if (a + b > 400) return 0.5; const k = a + "," + b; if (!m.has(k)) { const n = a + b, first = n === 0 || (n - 1) % 4 >= 2, w = first === aFirst ? pa : 1 - pb; m.set(k, w * f(a + 1, b) + (1 - w) * f(a, b + 1)); } return m.get(k); }; return f(0, 0); };
  [[0.64, 0.6, 7, true], [0.7, 0.55, 7, false], [0.58, 0.66, 10, true], [0.64, 0.6, 10, false]].forEach(([a, b, n, f]) => ok("#2405 the tiebreak to " + n + " equals the sum over its points", near(E.tiebreakProb(a, b, f, n), tb(a, b, n, f), 1e-9), E.tiebreakProb(a, b, f, n) + " " + tb(a, b, n, f)));
  /* an advantage set: 6-0 needs six games in a row, 6-6 is played on by pairs of games */
  { const p = 0.62, r = 0.55, hA = E.holdProb(p), hB = E.holdProb(r), o = E.setOutcomes(p, r, true, "adv", false).list, at = (a, b) => o.filter((x) => x.a === a && x.b === b).reduce((s, x) => s + x.p, 0);
    ok("#2011 the chance of 6-0 and 0-6 in an advantage set", near(at(6, 0), hA ** 3 * (1 - hB) ** 3, 1e-12) && near(at(0, 6), (1 - hA) ** 3 * hB ** 3, 1e-12), at(6, 0) + " " + at(0, 6));
    const both = hA * hB + (1 - hA) * (1 - hB); ok("#2011 every two games more from 6-6 cost the same share", near(at(9, 7) / at(8, 6), both, 1e-9) && near(at(12, 10) / at(11, 9), both, 1e-9) && near(at(6, 8) / at(8, 6), (1 - hA) * hB / (hA * (1 - hB)), 1e-9), [at(9, 7) / at(8, 6), both].join());
    const t7 = E.setOutcomes(p, r, true, "tb7", false).list; ok("#2011 below 6-6 it is the ordinary set", [[6, 3], [4, 6], [7, 5]].every(([a, b]) => near(at(a, b), t7.filter((x) => x.a === a && x.b === b).reduce((s, x) => s + x.p, 0), 1e-12))); }
  /* who serves first */
  { const mg = (a, b, f) => { const M = E.marginals(E.matchDistribution(a, b, "bo3-tb7", f)); return { d: E.meanOf(M.M), ft: E.meanOf(M.FT), fm: E.meanOf(M.FM) }; }, A = mg(0.68, 0.58, true), B = mg(0.68, 0.58, false), sw = mg(0.58, 0.68, false);
    ok("#2276 who serves first changes the first set, and changing the players over mirrors it", Math.abs(A.fm - B.fm) > 1e-3 && Math.abs(A.ft - B.ft) > 1e-4 && Math.abs(A.d - B.d) > 1e-4 && near(A.fm, -sw.fm, 1e-9) && near(A.ft, sw.ft, 1e-9) && near(A.d, -sw.d, 1e-9), JSON.stringify([A, B, sw])); }
  /* every market, both sides, whole and half lines, and without a line */
  { const M = E.marginals(E.matchDistribution(0.65, 0.6, "bo3-tb7", null)), of = { tg: "T", gh: "M", pa: "A", pb: "B", sh: "SM", ft: "FT", fh: "FM" }, whole = { tg: 22, gh: -3, pa: 12, pb: 10, sh: -1, ft: 10, fh: -2 }, half = { tg: 21.5, gh: -2.5, pa: 12.5, pb: 9.5, sh: -1.5, ft: 9.5, fh: -1.5 };
    const hand = (k, l) => { let a = 0, b = 0, p = 0; const h = /^(gh|sh|fh)$/.test(k); M[of[k]].forEach((w, v) => { const x = h ? v + l : v - l; if (x === 0) p += w; else if (x > 0) a += w; else b += w; }); return [a, b, p]; };
    E.MARKETS.map((m) => m.key).forEach((k) => {
      [half[k], whole[k]].forEach((l) => { const r = E.evaluateMarket(k, M, l), [a, b, p] = hand(k, l), nv = 1 - p, d1 = a / nv - 0.5; ok(`#2010 #2403 the two sides and the push of ${k} at ${l}`, near(r.model.s1, a, 1e-12) && near(r.model.s2, b, 1e-12) && near(r.model.push, p, 1e-12) && (l % 1 ? p === 0 : p > 0.01), JSON.stringify(r.model) + " " + [a, b, p]);
        ok(`#2408 the edge of both sides of ${k} at ${l}`, near(r.edge.s1.diff, d1, 1e-12) && near(r.edge.s2.diff, -d1, 1e-12) && r.edge.best === (d1 >= 0 ? r.edge.s1 : r.edge.s2) && r.edge.s1.side === r.sides[0] && r.edge.s2.side === r.sides[1], JSON.stringify(r.edge)); });
      [undefined, null, NaN, "22.5"].forEach((l) => { const r = E.evaluateMarket(k, M, l); ok(`#2404 without a line there is no chance and no edge: ${k} ${String(l)}`, r.model === null && r.edge === null && r.line === null && near(r.projection, E.meanOf(M[of[k]]), 1e-12), JSON.stringify(r.model)); }); }); }
  /* 7-5 6-4 once more: the first set has 12 games and is won by two */
  { const s = [[7, 5, ""], [6, 4, ""]], g = (k, side, l) => E.gradeMarket(k, side, l, s); ok("#1727 the total and the handicap of the first set are graded apart", g("ft", "OVER", 9.5) === "win" && g("ft", "UNDER", 9.5) === "loss" && g("ft", "OVER", 12) === "push" && g("fh", "B", -1.5) === "loss" && g("fh", "A", -2.5) === "loss" && g("fh", "B", -2.5) === "win" && g("fh", "A", -2) === "push"); }
  /* serve and return of both players */
  { const r = E.serveReturnPoints({ serveWon: 650, servePlayed: 1000, returnWon: 400, returnPlayed: 1000 }, { serveWon: 610, servePlayed: 1000, returnWon: 360, returnPlayed: 1000 }, 0.63, 300), w = { sA: 839 / 1300, rA: 511 / 1300, sB: 799 / 1300, rB: 471 / 1300 };
    ok("#776 the serve of the second player and the four rates", near(r.pB, 0.63 + (w.sB - 0.63) - (w.rA - 0.37), 1e-12) && near(r.pB, 0.591538, 1e-6) && Object.keys(w).every((k) => near(r.rates[k], w[k], 1e-12)) && r.issues.length === 0, JSON.stringify(r)); }
  /* the features and what mixes them */
  { const F = E.FEATURES, c = { elo: 1.1, form: 0.5 }; ok("#777 the mixer is the sum it says", near(E.blendPredict(c, { elo: 0.8, form: 0.1 }), 1 / (1 + Math.exp(-0.93)), 1e-12) && near(E.blendPredict(c, { elo: 0.8 }), 1 / (1 + Math.exp(-0.88)), 1e-12) && E.blendPredict(c, {}) === null, String(E.blendPredict(c, { elo: 0.8, form: 0.1 })));
    ok("#1304 form: a win today and a loss one half-life ago", near(F.form([{ S: 1, E: 0.4, t: 90 * DAY }, { S: 0, E: 0.5, t: 0 }], 90 * DAY, 90), (0.6 - 0.25) / (1.5 + 5), 1e-12) && F.form([], DAY) === null && F.form([{ S: 1, E: 0.4, t: 2 * DAY }], DAY) === null, String(F.form([{ S: 1, E: 0.4, t: 90 * DAY }, { S: 0, E: 0.5, t: 0 }], 90 * DAY, 90)));
    ok("#1304 age is the distance to 26 years", near(F.age(0, 26 * 365.25 * DAY), 0, 1e-9) && near(F.age(0, 31 * 365.25 * DAY), 5, 1e-9) && near(F.age(0, 21 * 365.25 * DAY), 5, 1e-9) && F.age(undefined, DAY) === null);
    ok("#2183 the minutes of the last seven days are added up", F.fatigue([{ t: 19 * DAY, minutes: 90 }, { t: 15 * DAY, minutes: 120 }, { t: 11 * DAY, minutes: 200 }, { t: 20 * DAY, minutes: 60 }], 20 * DAY) === 210, String(F.fatigue([{ t: 19 * DAY, minutes: 90 }, { t: 15 * DAY, minutes: 120 }, { t: 11 * DAY, minutes: 200 }], 20 * DAY)));
    ok("#2406 meetings and rest follow their numbers", near(F.h2h([{ S: 0, E: 0.5 }]), -0.5 / 6, 1e-12) && F.h2h([]) === 0 && near(F.h2h([{ S: 1, E: 0.3 }, { S: 1, E: 0.6 }, { S: 0, E: 0.4 }]), 0.7 / 8, 1e-12) && F.h2h(null) === null && F.layoff(0, 0) === 0 && near(F.layoff(0, 30 * DAY), Math.log(31), 1e-12) && F.layoff(5, 1) === null && F.layoff(NaN, 1) === null); }
  /* Elo: one rating per ground, and the first rating of each level */
  { const P = E.createEloPool(); P.update({ t: 1, a: "x", b: "y", winner: "a", surface: "clay", level: "main" }); P.update({ t: 2, a: "x", b: "z", winner: "b", surface: "hard", level: "main" });
    const c = P.rating("x", "clay"), h = P.rating("x", "hard"), g = P.rating("x", "grass"), k0 = E.eloK(0) / 2; ok("#1141 a match moves the rating of its own ground only", near(c.surface, 1500 + k0, 1e-9) && c.ns === 1 && near(h.surface, 1500 - k0, 1e-9) && h.ns === 1 && g.surface === 1500 && g.ns === 0 && c.n === 2 && near(c.r, (c.surface + c.overall) / 2, 1e-9), JSON.stringify([c, h, g]));
    const y = P.rating("y", "clay"), p = P.predict("x", "y", "clay"); ok("#1141 and the prediction uses the mixed rating", near(p.p, E.eloExpected(c.r, y.r), 1e-12) && p.p > 0.5 && P.predict("x", "nobody", "clay") === null, JSON.stringify(p));
    [["challenger", 1350], ["itf", 1200], ["main", 1500], ["unknown", 1350]].forEach(([lv, r0]) => { const Q = E.createEloPool(); Q.update({ t: 1, a: "c", b: "d", winner: "a", surface: "clay", level: lv }); const a = Q.rating("c", "clay").overall, b = Q.rating("d", "clay").overall; ok("#2304 both begin at " + r0 + " (" + lv + ")", near(a, r0 + k0, 1e-9) && near(b, r0 - k0, 1e-9), a + " " + b); }); }
  /* the measures of the Learning page */
  { const m = E.metrics, c = m.calibration([0.12, 0.18, 0.95, 1], [0, 1, 1, 1], 10); ok("#1142 log loss, Brier and the bins, worked out by hand", near(m.brier([0.9, 0.1], [1, 0]), 0.01, 1e-12) && near(m.brier([0.8, 0.3], [0, 1]), (0.64 + 0.49) / 2, 1e-12) && near(m.logLoss([0.9, 0.1], [1, 0]), -Math.log(0.9), 1e-12) && near(m.logLoss([0.8], [0]), -Math.log(0.2), 1e-9) && c.length === 10 && c[1].n === 2 && near(c[1].pred, 0.15, 1e-9) && near(c[1].obs, 0.5, 1e-9) && c[9].n === 2 && near(c[9].obs, 1, 1e-9), JSON.stringify([m.brier([0.9, 0.1], [1, 0]), c[1], c[9]])); }
  /* the level of a kind of tournament: what the fit says is what the match gives */
  [[23.95, 0.375], [21.72, 0.3163]].forEach(([t, p3]) => { const f = E.calibrateCategory(t, p3, "bo3-tb7"), M = E.marginals(E.gapDistribution(f.c, 0, f.sig, "bo3-tb7", null)); ok("#1305 the fitted length and share of three sets are the ones asked for", near(f.fitTotal, t, 0.08) && near(f.fitP3, p3, 0.006) && near(E.meanOf(M.T), f.fitTotal, 1e-9) && near(M.S.get(3), f.fitP3, 1e-9), JSON.stringify([t, p3, f])); });
}
console.log(`engine tests: ${pass} passed, ${fail} failed`);
if (fail) { failures.forEach((f) => console.log("  FAIL " + f)); process.exitCode = 1; }
