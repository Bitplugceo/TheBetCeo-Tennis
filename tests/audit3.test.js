/* LOCKED NOTE #1903 (LOCKED #1903): issue 607, LOCKED NOTE #1916 (LOCKED #1916): issue 671, LOCKED NOTE #1927 (LOCKED #1927): issue 770, LOCKED NOTE #1942 (LOCKED #1942): issue 881, LOCKED NOTE #1943 (LOCKED #1943): issue 882, LOCKED NOTE #1980 (LOCKED #1980): issue 1337, LOCKED NOTE #1989 (LOCKED #1989): issue 1407, LOCKED NOTE #2025 (LOCKED #2025): issue 1831. Fixed for good, see LOCKED-NOTES.md. */
/* Audit 3 fixes (20 Dec 2026). node tests/audit3.test.js — offline, synthetic data only.
   Issue 9: every line is predicted on the line alone, against an even 50%; no price is read, kept or shown.
   Issue 5: a cron pass without Cloudbet access keeps the served Cloudbet copy. */
"use strict";
const { chromium } = require("playwright");
const path = require("path");
let pass = 0, fail = 0;
const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
  await page.goto("file://" + path.join(__dirname, "..", "index.html"));
  await page.waitForFunction(() => window.TNEngine && typeof tnV2Evaluate === "function" && typeof tnBookSel === "function" && document.querySelector("#marketCoreGrid input"), null, { timeout: 60000 }); /* issue 623: it waits for what it needs, not for a number of seconds */
  const R = await page.evaluate(() => {
    const D = TNEngine.gapDistribution(1.2, 0.2, 0.45, "bo3-tb7", null), M = TNEngine.marginals(D);
    const conf = { level: "Medium" }, meta = { source: "SportyBet", verified: true };
    const blank = () => { const i = {}; TN_V2_MARKETS.forEach((m) => { i[m.k] = { line: null, meta: null }; }); return i; };
    const proj = TNEngine.evaluateMarket("tg", M, 22.5).projection;
    const far = Math.round(proj) + 3.5, near = Math.round(proj) + 0.5; /* far line: a clear Under; near line: close to even */
    const one = (k, line, m2, c2) => { const i = blank(); i[k] = { line, meta: Object.assign({}, meta, m2 || {}) }; return tnV2Evaluate(M, i, c2 || conf).find((r) => r.marketKey === k); };
    const pModel = TNEngine.evaluateMarket("tg", M, far).modelNoPush;
    return {
      play: one("tg", far), suspended: one("tg", far, { suspended: true }), near: one("tg", near), noLine: one("tg", null), pUnder: pModel.s2,
      lowConf: one("tg", far, null, { level: "Low" }), inputs: document.querySelectorAll("#marketCoreGrid input").length, lineBoxes: TN_V2_MARKETS.filter((m) => document.getElementById(m.line)).length,
      book: (() => { const ev = "sr:match:9"; const f = { eventId: ev }; AppState.lineMeta = { tg: { sb: { eventId: ev, marketId: "18", specifier: "total=" + far, line: far, o1: "12", o2: "13" } } }; return tnBookSel(one("tg", far), f); })(),
    };
  });
  const np = R.play, grade = (p) => (p >= 0.65 ? "A" : p >= 0.58 ? "B" : "C");
  ok("predicted on the line alone (UNDER)", np.pick !== "NO PLAY" && np.side === "UNDER" && Math.abs(np.pSide - R.pUnder) < 1e-12, JSON.stringify(np).slice(0, 300));
  ok("edge = win chance over 50%", Math.abs(np.diff - (R.pUnder - 0.5)) < 1e-12);
  ok("grade from the win chance: A 65%, B 58%", np.grade === grade(np.pSide), np.grade);
  ok("no price, EV or money field on a row", !Object.keys(np).some((k) => /odds|price|^ev$|fair$|vig/i.test(k)) && !/price|odds/i.test(np.reason), Object.keys(np).join());
  ok("suspended line: predicted the same way", R.suspended.pick === np.pick && R.suspended.grade === np.grade && /suspended/.test(R.suspended.reason), R.suspended.reason);
  ok("near even: NO PLAY exactly under the minimum edge", (R.near.diff < 0.03) === (R.near.pick === "NO PLAY"), JSON.stringify([R.near.pick, R.near.diff]));
  ok("low confidence: NO PLAY", R.lowConf.pick === "NO PLAY" && /low confidence/.test(R.lowConf.reason));
  ok("no line: NO PLAY", R.noLine.pick === "NO PLAY");
  ok("books the listed selection", R.book && R.book.outcomeId === "13" && R.book.marketId === "18");
  ok("the page has line boxes only, no price boxes", R.inputs === 7 && R.lineBoxes === 7, JSON.stringify([R.inputs, R.lineBoxes]));
  ok("no page errors", errors.length === 0, errors.join(" | "));
/* weak tests of the list, part 28 */
  { const X = await page.evaluate(() => {
      const D = TNEngine.gapDistribution(1.2, 0.2, 0.45, "bo3-tb7", null), M = TNEngine.marginals(D), meta = { source: "SportyBet", verified: true }, one = (k, line, m2) => { const i = {}; TN_V2_MARKETS.forEach((m) => { i[m.k] = { line: null, meta: null }; }); i[k] = { line, meta: Object.assign({}, meta, m2 || {}) }; return tnV2Evaluate(M, i, { level: "Medium" }).find((r) => r.marketKey === k); };
      const lines = Array.from({ length: 25 }, (_, i) => one("tg", 10.5 + i)), proj = TNEngine.evaluateMarket("tg", M, 22.5).projection, far = Math.round(proj) + 3.5, raw = (l) => { const m = TNEngine.evaluateMarket("tg", M, l).modelNoPush; return Math.max(m.s1, m.s2); };
      const own = [...document.querySelectorAll("#marketCoreGrid input")].map((e) => e.id).sort(), want = TN_V2_MARKETS.map((m) => m.line).sort(), f = { eventId: "sr:match:9" }; AppState.lineMeta = { tg: { sb: { eventId: "sr:match:9", marketId: "18", specifier: "total=" + far, line: far, o1: "12", o2: "13" } } };
      return { far, rows: lines.map((r) => ({ line: r.line, pick: r.pick, grade: r.grade, p: r.pSide, diff: r.diff, need: r.minEdge, raw: raw(r.line), reason: r.reason })), a: one("tg", far), b: one("tg", far, { suspended: true }), own, want, sel: tnBookSel(one("tg", far), f), other: tnBookSel(one("tg", far), { eventId: "sr:match:8" }), low: tnBookSel(one("tg", far - 1), f), over: (() => { const l = lines.find((r) => r.side === "OVER" && r.pick !== "NO PLAY"); AppState.lineMeta.tg.sb.line = l.line; AppState.lineMeta.tg.sb.specifier = "total=" + l.line; return [l.line, tnBookSel(l, f)]; })() }; });
    const near = X.rows.filter((r) => r.diff < 0.03), play = X.rows.filter((r) => r.pick !== "NO PLAY"), g = (p) => (p >= 0.65 ? "A" : p >= 0.58 ? "B" : "C"); ok("#607 #1337 nearly even is NO PLAY and says why; the first line that is better than the minimum is played", near.length > 0 && near.every((r) => r.pick === "NO PLAY" && r.grade === "" && /edge /.test(r.reason)) && X.rows.every((r) => r.need === 0.03 && (r.diff >= 0.03) === (r.pick !== "NO PLAY") && Math.abs(r.diff - (r.raw - 0.5)) < 1e-9) && play.length > 8, JSON.stringify(X.rows.map((r) => [r.line, r.pick, r.diff])));
    ok("#882 the grades A, B and C each come at their own win chance", ["A", "B", "C"].every((x) => play.some((r) => r.grade === x)) && play.every((r) => r.grade === g(r.p)), JSON.stringify(play.map((r) => [r.p, r.grade])));
    ok("#770 a line that is suspended at the moment has the same chance, edge, line, side and projection", ["pick", "grade", "side", "pSide", "diff", "line", "edge", "proj", "push", "minEdge"].every((k) => X.a[k] === X.b[k]) && X.a.reason !== X.b.reason, JSON.stringify([X.a, X.b]).slice(0, 600));
    ok("#671 the bet goes to this match, this line and this side, or nowhere", JSON.stringify(X.sel) === JSON.stringify({ eventId: "sr:match:9", marketId: "18", specifier: "total=" + X.far, outcomeId: "13" }) && X.other === null && X.low === null && X.over[1].outcomeId === "12" && X.over[1].specifier === "total=" + X.over[0], JSON.stringify([X.sel, X.other, X.low, X.over]));
    ok("#1407 the boxes to type in are the seven lines and nothing else", X.own.length === 7 && X.own.join() === X.want.join(), X.own.join());
    const bad = []; const walk = (o, at) => { if (o && typeof o === "object") Object.entries(o).forEach(([k, v]) => { if (/odds|price|payout|stake|money|profit|kelly|vig|fair(?!Line)|(^|[a-z])E[Vv]([A-Z]|$)|^ev([A-Z]|$)/.test(k)) bad.push(at + k); walk(v, at + k + "."); }); else if (typeof o === "string" && /\b(odds|price|EV|stake|payout|money)\b/i.test(o)) bad.push(at + o); }; [X.a, X.b, ...X.rows].forEach((r) => walk(r, "")); ok("#1831 no price, stake or expected value anywhere on a prediction, also not inside a part of it or in its words", !bad.length, bad.join()); }
  await browser.close();

  /* Issue 5: worker side, a stale snapshot and no Cloudbet access in this pass */
  const B = await import("../worker/backend.js");
  let deleted = 0; const env = { BRAIN_BUCKET: { delete: async () => { deleted++; }, get: async () => null, put: async () => {} } };
  const meta = { served: { at: 1, cloudbet: 4 } }, now = Date.now(), snap = { at: now - 3 * 3600e3 };
  const out = await B.cbFallbackStep(env, meta, snap, undefined, now);
  ok("cron pass without Cloudbet access keeps the served copy", deleted === 0 && meta.served && meta.served.cloudbet === 4 && /unchanged/.test(out.served), JSON.stringify(out));
/* weak tests of the list, part 28 */
  { const put = []; let gone = 0; const kept = { at: 1, cloudbet: 4 }, m2 = { served: Object.assign({}, kept) }, e2 = { BRAIN_BUCKET: { delete: async () => { gone++; }, get: async () => null, put: async (k) => { put.push(k); return {}; } } }, o = await B.cbFallbackStep(e2, m2, snap, undefined, now), o2 = await B.cbFallbackStep(e2, { served: null }, snap, undefined, now); ok("#881 without access to Cloudbet nothing is written and nothing is deleted", !put.length && gone === 0 && JSON.stringify(m2) === JSON.stringify({ served: kept }) && /unchanged/.test(o.served) && o2.served === "snapshot" && o.keyed === false, JSON.stringify([put, gone, m2, o, o2])); }
  console.log(`audit3 tests: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
