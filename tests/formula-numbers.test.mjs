/* The numbers of the formula, each against a value worked out by hand: a changed sign, limit or share turns this test red. */
/* LOCKED NOTE #1555 (LOCKED #1555): issue 779, LOCKED NOTE #1584 (LOCKED #1584): issue 911, LOCKED NOTE #1615 (LOCKED #1615): issue 1144, LOCKED NOTE #1639 (LOCKED #1639): issue 1282, LOCKED NOTE #1640 (LOCKED #1640): issue 1283, LOCKED NOTE #1674 (LOCKED #1674): issue 1428, LOCKED NOTE #1693 (LOCKED #1693): issue 1728, LOCKED NOTE #1744 (LOCKED #1744): issue 1842, LOCKED NOTE #1781 (LOCKED #1781): issue 2020, LOCKED NOTE #1809 (LOCKED #1809): issue 2184, LOCKED NOTE #1827 (LOCKED #1827): issue 2310, LOCKED NOTE #1875 (LOCKED #1875): issue 2418. Fixed for good, see LOCKED-NOTES.md. */
import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/tn-formula.js");
import { settleRetiredRow, catStats } from "../worker/results.js"; import { tuneEdge } from "../worker/edge-learn.js";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " " + JSON.stringify(x)); } }, near = (a, b) => Math.abs(a - b) < 1e-9;
/* two rated players: strength, extra for the ground, spread of the day */
const pl = (m, s, n) => ({ m, v: 0.02, at: 1e9, n, c: 0.1, cv: 0.01, s: [s, 0, 0, 0], sv: [0.001, 0, 0, 0], sat: [1e9, 1e9, 1e9, 1e9] });
const men = F.meet(pl(0.5, 0.07, 9), pl(0.2, 0.03, 9), 1, 0, 1e9), women = F.meet(pl(0.5, 0.07, 9), pl(0.2, 0.03, 9), 1, 0, 1e9, null, true);
ok("gap: 0.5 + 0.07 - 0.2 - 0.03", near(men.x, 0.34), men.x); ok("level: 1 + 0.1 + 0.1", near(men.c, 1.2), men.c); ok("a day of men and of women", men.day === 0.078 && women.day === 0.144, [men.day, women.day]);
/* a rating needs 7 matches of both */
const now = 1.8e12, list = (n) => F.packPlayer(Object.assign(pl(0.3, 0, n), { at: now / 1000 })), X = (a, b) => ({ now, form: { id: F.RATING_ID, at: now - 1000, base: { "1|3": 1 }, A: list(a), B: list(b) } }), has = (a, b) => F.rated(X(a, b), { cat: "ATP", gender: "men" }) !== null;
ok("7 and 7 are enough, 6 of either are not", has(7, 7) && !has(6, 7) && !has(7, 6), [has(7, 7), has(6, 7), has(7, 6)]);
/* meetings: two of them, k = 8 */
const m = (gW, gL, days) => ({ gW, gL, t: now - days * 864e5 }), same = { A: [m(60, 60, 1)], B: [m(60, 60, 1)] }, h = F.strength({ histFull: same, h2h: [m(12, 6, 9), m(12, 6, 9)] }, 10, { c: 1.2 });
ok("meetings: 2 x ln(12.5 / 6.5) / (2 + 8)", near(h.h2hTerm, 2 * Math.log(12.5 / 6.5) / 10), h.h2hTerm);
/* a match of 90 days ago counts half: A won 12:0 today and lost 0:12 then, so 12 + 24 of 12 + 6 + 48 games */
const r = F.candidates({ now, histFull: { A: [m(12, 0, 0), m(0, 12, 90)], B: [m(60, 60, 0)] } }, { c: 1.2 }, { mix: [{ fmt: "bo3-tb7", w: 1 }] }, null).r10;
ok("90 days ago counts half: (12 + 24) / (12 + 6 + 48)", near(r.st.a.s, 36 / 66), r.st.a.s);
/* the honest chance: trust 0.5 of (logit of 0.6 less the lean 0.1) */
const L = Math.log(0.6 / 0.4), y = F.honest({ state: "LIVE", id: "H1/x", par: { trust: { "*": 0.5 }, lean: { tg: 0.1 } } }, "x", "tg", "ATP", 0.6, 0.6); ok("honest chance", near(y, 1 / (1 + Math.exp(-0.5 * (L - 0.1)))), y);
/* retired after 6:4: sets can still end 2:0 or 1:2, so only a line outside -1 to 2 is decided */
const sh = (side, line, g = [[6, 4]]) => settleRetiredRow({ marketKey: "sh", side, line, bo: 3 }, { g }).status; ok("retired after 4:6: 2:0 is out of reach", sh("A", -1.5, [[4, 6]]) === "loss", sh("A", -1.5, [[4, 6]])); ok("retired after one set", sh("A", 1.5) === "win" && sh("B", 1.5) === "loss" && sh("A", -1.5) === "void" && sh("A", 0.5) === "void", [sh("A", 1.5), sh("B", 1.5), sh("A", -1.5), sh("A", 0.5)]);
/* the averages are of best-of-three matches only */
const row = (id, g) => ({ id, st: "Ended", cat: "ATP", tn: "Rome", h: "A " + id, a: "B " + id, t: 1, g, ss: [g.filter((x) => x[0] > x[1]).length, g.filter((x) => x[1] > x[0]).length].join(":") }), c = catStats([row("1", [[6, 4], [6, 4]]), row("2", [[6, 4], [4, 6], [6, 4]]), row("3", [[6, 4], [6, 4], [4, 6], [6, 4]])], 1).ATP;
ok("a match over five sets is not in the average", c && c.n === 2 && c.avgTotal === 25, c);
/* the older 70% choose: the games with a small edge win at first and lose from number 100 on, which only 70% of 200 games can see */
const rows = Array.from({ length: 200 }, (_, i) => ({ t: i, play: true, diff: i % 2 ? 0.04 : 0.08, win: i % 2 ? i < 60 : i % 4 === 0 })), st = tuneEdge(rows, null, 1).state; ok("chosen on the older 70%", st.status === "raised" && st.v > 0.04, st);
/* weak tests of the list, part 16 */
/* the same numbers from other sides */
{ const Eng = require("../engine/tn-engine.js"), lg = (p) => Math.log(p / (1 - p)), sg = (x) => 1 / (1 + Math.exp(-x)), YEAR = 86400 * 365, R = F.RATING;
  /* two players with another number for every kind of ground, last seen one and two years ago */
  const p2 = (m, s, sv, back) => ({ m, v: 0.02, at: 2e9 - back * YEAR, n: 9, c: 0.1, cv: 0.01, s, sv, sat: [2e9, 2e9 - YEAR, 2e9, 2e9] }), a = p2(0.5, [0.07, 0.2, -0.3, 0.01], [0.001, 0.002, 0.003, 0.004], 0), b = p2(0.2, [0.03, -0.1, 0.05, 0.02], [0.001, 0.005, 0.006, 0.007], 2);
  ok("#911 how unsure the gap and the level are: both players and their ground", near(men.v, 0.042) && near(men.cv, 0.02) && near(women.v, 0.042) && near(women.cv, 0.02), [men.v, men.cv, women.v, women.cv]);
  ok("#2020 the gap and the level of women are worked out in the same way", near(women.x, 0.34) && near(women.c, 1.2) && women.nA === 9 && women.nB === 9, women);
  [[0, 0.34], [1, 0.6], [2, -0.05], [3, 0.29]].forEach(([k, x]) => { const y = F.meet(a, b, 1, k, 2e9); ok("#1728 each kind of ground has its own extra: " + k, near(y.x, x), [k, y.x, x]); });
  { const y = F.meet(a, b, 1, 1, 2e9); ok("#2184 a player who was away is known less well: the spread grows with the years", near(y.v, 0.04 + R.grow * 2 + 0.002 + 0.005 + 2 * R.surfGrow) && near(y.cv, 0.02 + R.cGrow * 2) && F.meet(a, b, 1, 1, 2e9 + YEAR).v > y.v, y); }
  /* strength from games won: unequal form of both players, and meetings that say less than the form */
  const n0 = F.CFG.n0, sh = (w, l) => (w + n0 * 6) / (w + l + n0 * 12), form = { A: [m(120, 60, 1)], B: [m(50, 90, 1)] }, x0 = lg(sh(120, 60)) - lg(sh(50, 90)), t1 = F.strength({ histFull: form, h2h: [m(12, 6, 9), m(12, 6, 9)] }, 10, { c: 1.2 }), t0 = F.strength({ histFull: form }, 10, { c: 1.2 }), back = F.strength({ histFull: { A: form.B, B: form.A } }, 10, { c: 1.2 });
  ok("#1282 the form of the second player counts against the first", near(t0.x, x0) && near(t0.b.s, sh(50, 90)) && near(back.x, -x0) && t0.d > 0 && Math.abs(back.d + t0.d) < 1e-3, [t0.x, x0, back.x]);
  ok("#1144 meetings count for what they say beyond the form", near(t1.h2hTerm, 2 * (Math.log(12.5 / 6.5) - x0) / 10) && t1.h2hTerm < 0 && near(t1.x, x0 + t1.h2hTerm), [t1.h2hTerm, x0]);
  /* one match, three models: gap, number of matches and spread */
  { const fm = { id: F.RATING_ID, at: now - 1000, base: { "1|3": 1 }, A: F.packPlayer(Object.assign(pl(0.3, 0, 8), { at: now / 1000, sat: [1, 1, 1, 1].map(() => now / 1000) })), B: F.packPlayer(Object.assign(pl(0.1, 0, 9), { at: now / 1000, sat: [1, 1, 1, 1].map(() => now / 1000) })) };
    const c = F.candidates({ now, histFull: form, elo: { A: [1900, 30], B: [1750, 40] }, form: fm }, { c: 1.2 }, { mix: [{ fmt: "bo3-tb7", w: 1 }] }, { cat: "ATP", gender: "men" }), d10 = Eng.gapForShareLogit(1.2, x0), va = (s, w, l) => 1 / ((w + l + n0 * 12) * s * (1 - s)), seD = Math.sqrt(va(sh(120, 60), 120, 60) + va(sh(50, 90), 50, 90)) / Eng.shareSlope(1.2, d10);
    ok("#2310 the model of the last ten matches: gap, matches and spread", near(c[10].d, d10) && c[10].n.join() === "1,1" && near(c[10].sigR, Math.sqrt(seD * seD + F.CFG.tau ** 2)) && c[10].c === 1.2, [c[10].d, d10, c[10].n, c[10].sigR]);
    ok("#2310 the model of the Elo: the gap gives back the Elo chance", !!c.e10 && Math.abs(Eng.matchWinFromGap(1.2, c.e10.d, c.e10.sigR, "bo3-tb7") - 1 / (1 + 10 ** (-150 / 400))) < 1e-5 && c.e10.n.join() === "30,40" && c.e10.sigR === c[10].sigR, c.e10 && [c.e10.d, c.e10.n]);
    const mt = F.meet(F.openPlayer(fm.A), F.openPlayer(fm.B), 1, 3, now / 1000), dp = Eng.gapForShareLogit(1.2, 0.2); ok("#2310 the model of the player ratings", !!c.p10 && near(mt.x, 0.2) && near(c.p10.d, dp) && c.p10.n.join() === "8,9" && Math.abs(c.p10.sigR - Math.sqrt(mt.v + 0.078) / Eng.shareSlope(1.2, dp)) < 1e-6, c.p10); }
  /* ratings that are old, made with other numbers, from tomorrow, or without men and women apart */
  { const f = (o, c) => { const x = X(8, 8); Object.assign(x.form, o); return F.rated(x, Object.assign({ cat: "ATP", gender: "men" }, c)) !== null; }, day = 864e5, L4 = F.RATED.maxAgeDays * day;
    ok("#2418 only ratings of this formula and of the last days are used", f({}) && f({ at: now - L4 + 1000 }) && !f({ at: now - L4 }) && !f({ at: now - 30 * day }) && !f({ at: now + day }) && !f({ at: "x" }) && !f({ id: "r2.other" }) && !f({ id: undefined }) && !f({}, { gender: "" }) && !f({}, { gender: "women" }), [f({}), f({ at: now - L4 }), f({ id: "r2.other" })]); }
  /* the honest chance on another line than the main one, and whose trust counts */
  { const H = { state: "LIVE", id: "H1/x", par: { trust: { "*": 0.5, tg: 0.4, "tg|ATP": 0.2 }, lean: { tg: 0.1 } } }, want = (t, M, N) => sg(t * (lg(M) - 0.1) + lg(N) - lg(M)), g = (k, L_, M, N) => F.honest(H, "x", k, L_, M, N);
    ok("#1842 the honest chance moves with the line that is played", near(g("tg", "ATP", 0.6, 0.7), want(0.2, 0.6, 0.7)) && near(g("tg", "WTA", 0.6, 0.45), want(0.4, 0.6, 0.45)) && near(g("gh", "ATP", 0.6, 0.7), sg(0.5 * lg(0.6) + lg(0.7) - lg(0.6))) && near(g("tg", "ATP", 0.6, 0.99), want(0.2, 0.6, 0.95)), [g("tg", "ATP", 0.6, 0.7), want(0.2, 0.6, 0.7)]);
    ok("#1842 and it is silent until it is live", F.honest(Object.assign({}, H, { state: "TESTING" }), "x", "tg", "ATP", 0.6, 0.7) === null && F.honest(H, "other", "tg", "ATP", 0.6, 0.7) === null && g("tg", "ATP", 0, 0.5) === null); }
  /* retired in a match over five sets: three sets are still needed */
  { const s5 = (side, line, g) => settleRetiredRow({ marketKey: "sh", side, line, bo: 5 }, { g }).status, one = [[6, 4]], two = [[6, 4], [6, 4]], g = [s5("A", 1.5, one), s5("A", 2.5, one), s5("B", 2.5, one), s5("A", -1.5, one), s5("A", -2.5, [[4, 6]]), s5("A", -1.5, [[4, 6]]), s5("A", 1.5, two), s5("A", 0.5, two)].join();
    ok("#1428 retired in best of five: only what is out of reach is decided", g === "void,win,loss,void,loss,void,win,void", g); }
  /* the averages: how often a third set is played, and how often it is a match tiebreak */
  { const q = catStats([row("1", [[6, 4], [6, 4]]), row("2", [[6, 4], [4, 6], [6, 4]]), row("4", [[6, 4], [6, 4]]), row("5", [[6, 4], [6, 4]]), row("6", [[6, 4], [4, 6], [10, 8]])], 1).ATP; ok("#1283 two of five go to a third set, one of the two is a match tiebreak", q && q.n === 5 && q.p3 === 0.4 && q.mtb === 0.5 && q.avgTotal === 24, q); }
  ok("#779 the edge that is learnt is the one that parts the good from the bad games", st.v === 0.0425 && st.prev === 0.03 && st.n === 200 && st.changedAt === 1, st);
}
console.log(`formula numbers: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
