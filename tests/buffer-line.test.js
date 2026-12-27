/* LOCKED NOTE #1513 (LOCKED #1513): issue 621, LOCKED NOTE #1514 (LOCKED #1514): issue 622, LOCKED NOTE #1531 (LOCKED #1531): issue 669, LOCKED NOTE #1546 (LOCKED #1546): issue 758, LOCKED NOTE #1577 (LOCKED #1577): issue 895, LOCKED NOTE #1578 (LOCKED #1578): issue 896, LOCKED NOTE #1608 (LOCKED #1608): issue 1125, LOCKED NOTE #1609 (LOCKED #1609): issue 1126, LOCKED NOTE #1631 (LOCKED #1631): issue 1269, LOCKED NOTE #1632 (LOCKED #1632): issue 1270, LOCKED NOTE #1633 (LOCKED #1633): issue 1271, LOCKED NOTE #1634 (LOCKED #1634): issue 1272, LOCKED NOTE #1656 (LOCKED #1656): issue 1335, LOCKED NOTE #1668 (LOCKED #1668): issue 1412, LOCKED NOTE #1797 (LOCKED #1797): issue 2157, LOCKED NOTE #1798 (LOCKED #1798): issue 2158, LOCKED NOTE #1799 (LOCKED #1799): issue 2159, LOCKED NOTE #1800 (LOCKED #1800): issue 2160, LOCKED NOTE #1801 (LOCKED #1801): issue 2161, LOCKED NOTE #1802 (LOCKED #1802): issue 2162, LOCKED NOTE #1803 (LOCKED #1803): issue 2163, LOCKED NOTE #1806 (LOCKED #1806): issue 2175, LOCKED NOTE #1867 (LOCKED #1867): issue 2398. Fixed for good, see LOCKED-NOTES.md. */
/* No buffer (owner's order of 22 Dec 2026): every pick stands on the bookmaker's main line; only a whole number becomes the .5 line in the pick's favour.
   Synthetic ladder only, never stored. node tests/buffer-line.test.js */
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
  await page.waitForFunction(() => window.TNEngine && typeof tnV2Evaluate === "function" && typeof tnBookSel === "function", null, { timeout: 60000 }); /* issue 623 */
  const R = await page.evaluate(() => {
    const out = {};
    const D = TNEngine.gapDistribution(1.2, 0.2, 0.45, "bo3-tb7", null), M = TNEngine.marginals(D);
    const proj = TNEngine.evaluateMarket("tg", M, 22.5).projection;
    const main = Math.floor(proj) + 1.5; /* the model leans Under at this line */
    out.main = main;
    const L = (ln, open = true) => ({ tnKey: "tg", line: ln, marketId: "189", specifier: "total=" + ln, s1: { outcomeId: "12", open }, s2: { outcomeId: "13", open }, suspended: false });
    const ev = "sr:match:9";
    AppState.fixture = { eventId: ev, start: Date.now() + 3600e3, home: "A", away: "B" };
    AppState.lineMeta = { tg: { source: "SportyBet", verified: true, sb: { eventId: ev, marketId: "189", specifier: "total=" + main, line: main, o1: "12", o2: "13" } } };
    const inputs = {}; TN_V2_MARKETS.forEach((m) => { inputs[m.k] = { line: null, meta: null }; });
    inputs.tg = { line: main, meta: AppState.lineMeta.tg };
    const conf = { level: "Medium" };
    const run = (ladder) => { window.__bbSportyRaw = { eventId: ev, sbAll: ladder }; const rows = tnV2Evaluate(M, inputs, conf); const before = rows.find((r) => r.marketKey === "tg"); const b = { pick: before.pick, line: before.line }; tnV2HalfRows(rows, M, inputs, conf); return { before: b, after: rows.find((r) => r.marketKey === "tg") }; };
    /* Under main: one open line above it */
    const a = run([L(main - 1), L(main), L(main + 1)]);
    out.a = { before: a.before, line: a.after.line, pick: a.after.pick, steps: a.after.bufferSteps, mid: a.after.midLine, keys: Object.keys(a.after), sb: a.after.bufferSb };
    out.book = tnBookSel(a.after, AppState.fixture);
    /* never more than two steps */
    const b = run([L(main), L(main + 1), L(main + 2), L(main + 3)]);
    out.b = { line: b.after.line, steps: b.after.bufferSteps };
    /* single listed line: no move */
    const c = run([L(main)]); out.c = c.after.line;
    /* the alt line is suspended: main stays */
    const d = run([L(main), L(main + 1, false)]); out.d = { line: d.after.line, before: d.before.line };
    /* a typed line that is not the SportyBet line: no move */
    inputs.tg.line = main + 3; const e = run([L(main), L(main + 1)]); out.e = e.after.line;
    /* whole-number lines: the pick gets the half point in its own favour, a safer line never stops on a whole number */
    { const w = main + 0.5, wl = (ln) => { AppState.lineMeta.tg.sb.line = ln; AppState.lineMeta.tg.sb.specifier = "total=" + ln; inputs.tg.line = ln; }, sum = (x) => x.after.pick + " " + (x.after.bufferSb ? x.after.bufferSb.specifier : "-") + " " + x.after.midLine;
      wl(w); out.w1 = [w, sum(run([L(w), L(w + 0.5), L(w + 1)]))]; out.w2 = [w, sum(run([L(w)]))]; wl(main); out.w3 = [main, sum(run([L(main), L(main + 0.5), L(main + 1.5)]))];
      window.__bbSportyRaw = null; AppState.lineMeta.tg = { source: "typed" }; inputs.tg = { line: w, meta: null }; const rows = tnV2Evaluate(M, inputs, conf); tnV2HalfRows(rows, M, inputs, conf); const y = rows.find((r) => r.marketKey === "tg"); out.w4 = [w, y.pick, y.line];
      const g = Math.round(TNEngine.meanOf(M.M)), all = {}; [["A", -g + 3], ["B", -g - 3]].forEach(([s, ln]) => { const inp = Object.assign({}, inputs, { gh: { line: ln, meta: null } }), rs = tnV2Evaluate(M, inp, conf), was = rs.find((r) => r.marketKey === "gh"), b4 = was.side + " " + was.line; tnV2HalfRows(rs, M, inp, conf); const h = rs.find((r) => r.marketKey === "gh"); all[s] = [b4, h.side, h.line, h.pick]; }); out.gh = all;
      AppState.lineMeta = { tg: { source: "SportyBet", verified: true, sb: { eventId: ev, marketId: "189", specifier: "total=" + main, line: main, o1: "12", o2: "13" } } }; inputs.tg = { line: main, meta: AppState.lineMeta.tg }; }
    /* Hard mode with an H2H that refuses the pick: the buffered row AND the ledger's main-line row are NO PLAY */
    inputs.tg.line = main; window.__bbSportyRaw = { eventId: ev, sbAll: [L(main), L(main + 1)] };
    const meet = { m: { sets: [[6, 4], [4, 6], [7, 6]] }, home: true, won: 2, lost: 1, own: 17, oppG: 16, total: 33, mtb: false };
    const keepH = AppState.h2h, keepHist = AppState.hist; AppState.h2h = [meet, meet];
    try { const rows = tnV2Evaluate(M, inputs, conf), rowsMain = rows.slice(); tnV2HalfRows(rows, M, inputs, conf);
      const shown = rows.find((r) => r.marketKey === "tg"), mainRow = rowsMain.find((r) => r.marketKey === "tg"), moved = shown !== mainRow;
      tnV2ApplyRules(rows, rowsMain, { name: "Test League" }); /* the way the page goes, no other (#621) */
      out.f = { moved, shown: shown.pick, ledger: mainRow.pick };
      /* the rule, in every market: the meetings (up to ten) and the last ten matches of both players, or of the one player a player market is about */
      const game = (a, b) => { const won = a > b; return { m: { sets: won ? [[a - 6, b - 4], [6, 4]] : [[a - 4, b - 6], [4, 6]] }, home: true, won: won ? 2 : 0, lost: won ? 0 : 2, own: a, oppG: b, total: a + b, mtb: false }; }, n = (k, x, y) => Array.from({ length: 10 }, (_, i) => (i < k ? game(...x) : game(...y))), LONG = [13, 10], SHORT = [12, 5], W = [12, 5], X = [5, 12];
      const P = (k, side, line) => ({ marketKey: k, side, line, pick: side + " " + line, grade: "A" }), rule = (p, A, B, met) => { AppState.hist = { A, B }; AppState.h2h = met; const x = tnApplyPredMode([p])[0]; return [x.pick !== "NO PLAY", x.h2hQ.status, x.h2hQ.form.status, x.reason]; }, tg = () => P("tg", "OVER", 20.5), gh = () => P("gh", "A", -3.5);
      out.sets = [LONG, SHORT, W, X].map((x) => game(...x));
      out.rule = { both: rule(tg(), n(6, LONG, SHORT), n(7, LONG, SHORT), n(6, LONG, SHORT)), met5: rule(tg(), n(6, LONG, SHORT), n(7, LONG, SHORT), n(5, LONG, SHORT)), form: rule(tg(), n(6, LONG, SHORT), n(5, LONG, SHORT), n(6, LONG, SHORT)), never: rule(tg(), n(6, LONG, SHORT), n(6, LONG, SHORT), []), once: rule(tg(), n(6, LONG, SHORT), n(6, LONG, SHORT), [game(...SHORT)]), neverNo: rule(tg(), n(5, LONG, SHORT), n(6, LONG, SHORT), []), few: rule(tg(), n(6, LONG, SHORT).slice(0, 4), n(6, LONG, SHORT), []),
        one: rule(P("pa", "OVER", 10.5), n(6, W, X), n(0, W, X), []), oneNo: rule(P("pb", "OVER", 10.5), n(10, W, X), n(5, W, X), []), hcp: rule(gh(), n(6, W, X), n(6, X, W), [game(...W), game(...W)]), hcpForm: rule(gh(), n(6, W, X), n(5, X, W), [game(...W), game(...W)]), hcpMet: rule(gh(), n(6, W, X), n(6, X, W), [game(...X), game(...W)]), hcpB: rule(P("gh", "B", 3.5), n(6, X, W), n(6, W, X), []), set: rule(P("ft", "OVER", 9.5), n(6, LONG, SHORT), n(6, LONG, SHORT), []) };
      const b = document.getElementById("engineMode"); out.mode = [b.textContent]; b.click(); out.mode.push(b.textContent, engineRule.tag(), rule(tg(), n(5, LONG, SHORT), n(5, LONG, SHORT), n(5, LONG, SHORT))[0]); b.click(); out.mode.push(b.textContent, engineRule.tag());
      AppState.h2h = n(10, LONG, SHORT); out.five = [tnV2X().h2h.length, AppState.h2h.length];
    } finally { AppState.h2h = keepH; AppState.hist = keepHist; }
    return out;
  });
  ok("main pick is an Under play", /^UNDER /.test(R.a.before.pick), JSON.stringify(R.a.before));
  ok("a safer listed line is never used", R.a.line === R.main && R.a.pick === "UNDER " + R.main && R.a.steps === undefined && R.b.line === R.main && R.c === R.main && R.d.line === R.main, JSON.stringify([R.a, R.b, R.c, R.d]));
  ok("no price on the row", !R.a.keys.some((k) => /odds|price/i.test(k)), R.a.keys.join());
  ok("booking uses the main line", R.book && R.book.specifier === "total=" + R.main && R.book.outcomeId === "13" && R.book.marketId === "189", JSON.stringify(R.book));
  ok("typed line: no move", R.e === R.main + 3);
  ok("UNDER on a whole-number line becomes the .5 line above, and stops there", R.w1[1] === "UNDER " + (R.w1[0] + 0.5) + " total=" + (R.w1[0] + 0.5) + " " + R.w1[0], JSON.stringify(R.w1));
  ok("a single whole-number line still becomes the .5 line", R.w2[1] === "UNDER " + (R.w2[0] + 0.5) + " total=" + (R.w2[0] + 0.5) + " " + R.w2[0], JSON.stringify(R.w2));
  ok("a .5 main line stays, whatever else is listed", R.w3[1].startsWith("UNDER " + R.w3[0] + " -"), JSON.stringify(R.w3));
  ok("a typed whole number follows the same rule", R.w4[1] === "UNDER " + (R.w4[0] + 0.5) && R.w4[2] === R.w4[0] + 0.5, JSON.stringify(R.w4));
  ok("a whole-number handicap: half a game more for the side that is picked", Object.values(R.gh).every(([b4, s, ln, pk]) => { const [side, was] = b4.split(" "); return side === s && ln === Number(was) + (s === "A" ? 0.5 : -0.5) && /\.5$/.test(pk); }) && new Set(Object.values(R.gh).map((x) => x[1])).size === 2, JSON.stringify(R.gh));
  { const Q = R.rule, on = (k) => Q[k][0] === true, off = (k) => Q[k][0] === false;
    ok("the meetings and both players' last ten agree: it plays; 5 of 10 meetings are not enough", on("both") && off("met5") && Q.met5[1] === "FAIL" && off("form") && Q.form[1] === "PASS" && /RECENT FORM/.test(Q.form[3]), JSON.stringify([Q.both, Q.met5, Q.form]));
    ok("never met, or once: the form decides alone; fewer than five matches: no play", on("never") && on("once") && off("neverNo") && off("few"), JSON.stringify([Q.never, Q.once, Q.neverNo, Q.few]));
    ok("a player's own games ask that player only; handicap and first set follow the same rule", on("one") && off("oneNo") && on("hcp") && off("hcpForm") && off("hcpMet") && on("hcpB") && on("set"), JSON.stringify([Q.one, Q.oneNo, Q.hcp, Q.hcpForm, Q.hcpMet, Q.hcpB, Q.set])); }
  ok("the page starts in Hard; Normal stops nothing", R.mode.join() === "Hard,Normal,meetings-form-1-n,true,Hard,meetings-form-1", R.mode.join());
  ok("the projection counts the same ten meetings as the rule and the boxes", R.five.join() === "10,10", R.five.join());
  ok("Hard mode H2H veto reaches the ledger's main-line row too", R.f && R.f.shown === "NO PLAY" && R.f.ledger === "NO PLAY", JSON.stringify(R.f));
/* weak tests of the list, part 18 */
  ok("#622 the made-up matches are matches that can be played", R.sets.every((g) => g.m.sets.every(([a, b]) => { const w = Math.max(a, b), l = Math.min(a, b); return w === 6 && l <= 4 || w === 7 && (l === 5 || l === 6); }) && g.m.sets.reduce((s, x) => s + x[0], 0) === g.own && g.m.sets.reduce((s, x) => s + x[1], 0) === g.oppG && g.won === g.m.sets.filter((x) => x[0] > x[1]).length), JSON.stringify(R.sets.map((g) => g.m.sets)));
  ok("#669 #895 a pick that did not move carries nothing of a move", R.a.mid === undefined && R.a.sb === undefined && R.b.steps === undefined && R.w3[1] === "UNDER " + R.w3[0] + " - undefined", JSON.stringify([R.a.mid, R.a.sb, R.b.steps, R.w3]));
  { const Q = R.rule, st = Object.keys(Q).map((k) => k + ":" + Q[k][1] + "/" + Q[k][2]).join(" "); ok("#1125 what the meetings and the form say, in every case: " + st, st === "both:PASS/PASS met5:FAIL/PASS form:PASS/FAIL never:UNAVAILABLE/PASS once:UNAVAILABLE/PASS neverNo:UNAVAILABLE/FAIL few:UNAVAILABLE/UNAVAILABLE one:UNAVAILABLE/PASS oneNo:UNAVAILABLE/FAIL hcp:PASS/PASS hcpForm:PASS/FAIL hcpMet:FAIL/PASS hcpB:UNAVAILABLE/PASS set:UNAVAILABLE/PASS"); }
  /* a tap on Normal is for this visit only */
  const was = await page.evaluate(() => { const b = document.getElementById("engineMode"); if (engineRule.hard()) b.click(); return b.textContent + " " + engineRule.mode(); }); await page.reload(); await page.waitForFunction(() => window.TNEngine && typeof tnV2Evaluate === "function" && typeof tnBookSel === "function", null, { timeout: 60000 }); /* issue 623 */
  const now = await page.evaluate(() => document.getElementById("engineMode").textContent + " " + engineRule.mode()); ok("#2163 opened again, the page starts in Hard: " + was + " -> " + now, was === "Normal normal" && now === "Hard hard");
  const S = await page.evaluate(() => {
    const out = {}, ev = "sr:match:9", conf = { level: "Medium" }, D = TNEngine.gapDistribution(1.2, 0.2, 0.45, "bo3-tb7", null), M = TNEngine.marginals(D), mean = { tg: M.T, pa: M.A, pb: M.B, ft: M.FT, gh: M.M, sh: M.SM, fh: M.FM }, ids = { tg: "189", pa: "190", pb: "191", ft: "204", gh: "187", sh: "188", fh: "203" }, hcp = (k) => /^(gh|sh|fh)$/.test(k), spec = (k, l) => (/^f/.test(k) ? "setnr=1|" : "") + (hcp(k) ? "hcp=" : "total=") + l;
    AppState.nameA = "Player A"; AppState.nameB = "Player B"; AppState.fixture = { eventId: ev, start: Date.now() + 3600e3, home: "A", away: "B" }; AppState.h2h = []; AppState.hist = { A: [], B: [] };
    /* every line has outcome numbers of its own */
    const L = (k, l, o) => Object.assign({ tnKey: k, line: l, marketId: ids[k], specifier: spec(k, l), s1: { outcomeId: "one" + l, open: true }, s2: { outcomeId: "two" + l, open: true }, suspended: false }, o);
    const run = (k, l, ladder, o) => { o = o || {}; const sb = Object.assign({ eventId: ev, marketId: ids[k], specifier: spec(k, l), line: l, o1: "one" + l, o2: "two" + l }, o.sb); AppState.lineMeta = { [k]: { source: "SportyBet", verified: true, sb } }; const inp = {}; TN_V2_MARKETS.forEach((m) => { inp[m.k] = { line: null, meta: null }; }); inp[k] = { line: l, meta: AppState.lineMeta[k] }; window.__bbSportyRaw = { eventId: o.rawEvent || ev, sbAll: ladder };
      const rows = tnV2Evaluate(M, inp, conf), main = rows.slice(), a = rows.find((r) => r.marketKey === k), before = JSON.stringify(a); tnV2HalfRows(rows, M, inp, conf); const b = rows.find((r) => r.marketKey === k); return { rows, main, same: a === b && JSON.stringify(b) === before, was: { pick: a.pick, line: a.line, side: a.side, diff: a.diff }, row: b, book: tnBookSel(b, AppState.fixture) }; };
    const show = (x) => ({ was: x.was, pick: x.row.pick, line: x.row.line, side: x.row.side, pSide: x.row.pSide, diff: x.row.diff, push: x.row.push, grade: x.row.grade, mid: x.row.midLine, midPick: x.row.midPick, midDiff: x.row.midDiff, steps: x.row.bufferSteps, sb: x.row.bufferSb, book: x.book, same: x.same });
    const truth = (k, l, side) => { const r = TNEngine.evaluateMarket(k, M, l), p = side === "OVER" || side === "A" ? r.modelNoPush.s1 : r.modelNoPush.s2; return { p, push: r.model.push, grade: tnGradeOf(p) }; };
    /* a whole line in every market, for both sides: with the half line on the list and without it */
    out.moves = []; Object.keys(ids).forEach((k) => { const c = Math.round(TNEngine.meanOf(mean[k])), far = k === "sh" ? 1 : k === "ft" || k === "fh" ? 2 : 3; [far, k === "sh" ? -2 : -far].forEach((d) => { const l = hcp(k) ? -c + d : c + d, first = run(k, l, [L(k, l)]), half = tnHalfLine(l, first.was.side), listed = run(k, l, [L(k, l), L(k, half), L(k, half + 1), L(k, half - 1)]); out.moves.push({ k, l, half, one: show(first), two: show(listed), truth: truth(k, half, first.was.side) }); }); });
    /* a line on the list that can not be taken is not taken */
    { const l = Math.round(TNEngine.meanOf(M.T)) + 3, h = l + 0.5, bad = { market: { tnKey: "pa" }, number: { marketId: "999" }, suspended: { suspended: true }, over: { s1: { outcomeId: "one" + h, open: false } }, under: { s2: { outcomeId: "two" + h, open: false } }, noId: { s2: { open: true } } }; out.bad = {}; Object.keys(bad).forEach((n) => { out.bad[n] = show(run("tg", l, [L("tg", l), L("tg", h, Object.assign({ specifier: "total=" + h + "|bad" }, bad[n]))])); }); out.badLine = l;
      out.event = show(run("tg", l, [L("tg", l), L("tg", h)], { rawEvent: "sr:match:8" })); out.sbEvent = show(run("tg", l, [L("tg", l), L("tg", h)], { sb: { eventId: "sr:match:8" } })); out.other = show(run("tg", l, [L("tg", l), L("tg", h)], { sb: { line: l + 2 } }));
      /* nothing moves on a half line: the pick stays the same in everything */
      const m = l + 0.5; out.stay = [[L("tg", m), L("tg", m + 1), L("tg", m + 2)], [L("tg", m)], [L("tg", m), L("tg", m + 1, { suspended: true })], [L("tg", m), L("tg", m + 0.5), L("tg", m - 0.5)]].map((x) => show(run("tg", m, x))); out.stayTruth = truth("tg", m, "UNDER"); out.typed = show(run("tg", m, [L("tg", m + 1)], { sb: { line: m + 1 } })); }
    /* a whole line that is refused stays refused, although the half line beside it would play */
    out.no = []; for (let l = 12; l <= 34; l++) { const x = run("tg", l, [L("tg", l), L("tg", l + 0.5), L("tg", l - 0.5)]); if (x.was.pick !== "NO PLAY") continue; const h = tnHalfLine(l, x.was.side); out.no.push([l, x.same, x.row.midLine === undefined && x.row.bufferSb === undefined, run("tg", h, [L("tg", h)]).was.pick]); }
    /* Hard: the pick on the half line and the row of the bookmaker's own line are both refused by the meetings */
    { const l = Math.round(TNEngine.meanOf(M.T)) + 3, long = { m: { sets: [[7, 6], [6, 7], [7, 6]] }, home: true, won: 2, lost: 1, own: 20, oppG: 19, total: 39, mtb: false }; AppState.h2h = [long, long]; const x = run("tg", l, [L("tg", l), L("tg", l + 0.5)]), mr = x.main.find((r) => r.marketKey === "tg"), b4 = [x.row.pick, mr.pick]; tnV2ApplyRules(x.rows, x.main, { name: "Test League" }); out.veto = { moved: x.row !== mr, b4, after: [x.row.pick, mr.pick], why: [x.row.reason, mr.reason], lines: [x.row.line, mr.line] }; }
    /* the rule, counted by hand */
    const G = (sets) => { const w = sets.filter((s) => s[0] > s[1]).length, own = sets.reduce((s, x) => s + x[0], 0), opp = sets.reduce((s, x) => s + x[1], 0); return { m: { sets }, home: true, won: w, lost: sets.length - w, own, oppG: opp, total: own + opp, mtb: false }; }, S17 = G([[6, 1], [6, 4]]), S22 = G([[7, 5], [6, 4]]), S26 = G([[7, 6], [7, 6]]), rep = (n, x) => Array.from({ length: n }, () => x), P = (k, side, line) => ({ marketKey: k, side, line, pick: side + " " + line, grade: "A" });
    const ask = (p, met, A, B) => { AppState.h2h = met; AppState.hist = { A: A || [], B: B || A || [] }; const m = tnH2HQualify(p), f = tnFormCheck(p); return [m.status, m.hits, m.decided, m.pushes, f.status, f.A && f.A.hits, f.A && f.A.decided]; };
    out.need = []; for (let n = 2; n <= 10; n++) { let least = null; for (let h = 0; h <= n && least === null; h++) if (ask(P("tg", "UNDER", 20.5), rep(h, S17).concat(rep(n - h, S26)))[0] === "PASS") least = h; out.need.push(least); }
    out.push = [ask(P("tg", "UNDER", 22), [S22, S22, S17, S17], rep(5, S17).concat(rep(5, S22))), ask(P("tg", "OVER", 22), [S22, S22, S26, S26], rep(5, S26).concat(rep(5, S22))), ask(P("tg", "UNDER", 22), [S22, S22, S22, S17], rep(4, S17).concat(rep(6, S22)))];
    out.cap = [ask(P("tg", "UNDER", 20.5), rep(10, S17).concat(rep(5, S26))).slice(0, 3)]; AppState.h2h = rep(10, S17).concat(rep(3, S26)); { const x = tnV2X().h2h; out.cap.push(x.length, x.every((y) => y.total === 17)); }
    /* the set and the first set, for both players */
    const win = G([[6, 1], [6, 4]]), tight = G([[7, 5], [4, 6], [6, 4]]), lose = G([[1, 6], [4, 6]]); out.sets = [["sh", "A", -1.5], ["sh", "B", -1.5], ["sh", "B", 1.5], ["fh", "A", -2.5], ["fh", "B", -2.5], ["fh", "B", 2.5]].map(([k, s, l]) => [k + " " + s + " " + l, ask(P(k, s, l), [win, win, tight], [win, win, win, win, win, tight, tight], [lose, lose, lose, lose, lose, lose, lose])[0], ask(P(k, s, l), [], [win, win, win, win, win, tight, tight], [lose, lose, lose, lose, lose, lose, lose])[4]].join(" "));
    return out;
  });
  { const T = S.moves, first = (x) => x.one.was.side === "OVER" || x.one.was.side === "A", bad = (f) => T.filter((x) => !f(x)).map((x) => x.k + " " + x.l + " " + JSON.stringify([x.one, x.two, x.truth])).join(" ## ").slice(0, 900);
    ok("#1269 #2162 every market was tried on a whole line for both sides", T.length === 14 && Object.values(T.reduce((o, x) => { (o[x.k] = o[x.k] || new Set()).add(x.one.was.side); return o; }, {})).every((s) => s.size === 2) && T.every((x) => x.one.was.pick !== "NO PLAY"), T.map((x) => x.k + " " + x.l + " " + x.one.was.pick).join(", "));
    const step = { OVER: -0.5, UNDER: 0.5, A: 0.5, B: -0.5 }; ok("#1269 the half point goes to the side that is picked, never away from it", !bad((x) => [x.one, x.two].every((r) => r.line === x.l + step[r.was.side] && r.side === r.was.side)), bad((x) => [x.one, x.two].every((r) => r.line === x.l + step[r.was.side] && r.side === r.was.side)));
    const text = (x) => { const s = x.one.was.side, l = x.l + step[s]; if (s === "OVER" || s === "UNDER") return s + " " + l; const own = s === "A" ? l : -l; return "Player " + s + " " + (own > 0 ? "+" : "-") + Math.abs(own); }; ok("#1126 the words of the pick name that side and that line", !bad((x) => x.one.pick === text(x) && x.two.pick === text(x)), bad((x) => x.one.pick === text(x) && x.two.pick === text(x)));
    const val = (x) => [x.one, x.two].every((r) => Math.abs(r.pSide - x.truth.p) < 1e-12 && Math.abs(r.diff - (x.truth.p - 0.5)) < 1e-12 && r.push === 0 && x.truth.push === 0 && r.grade === x.truth.grade && r.mid === x.l && r.midPick === r.was.pick && r.midDiff === r.was.diff && r.diff > r.was.diff - 1e-5 && r.steps === 0); ok("#2162 the chance, the edge and the grade are those of the line that is played, the whole line is kept beside them", !bad(val), bad(val));
    const sp = (x, l) => (/^f/.test(x.k) ? "setnr=1|" : "") + (/^(gh|sh|fh)$/.test(x.k) ? "hcp=" : "total=") + l, bk = (x) => { const n = (l) => (first(x) ? "one" : "two") + l, g = (r, l) => r.book && r.book.eventId === "sr:match:9" && r.book.marketId === { tg: "189", pa: "190", pb: "191", ft: "204", gh: "187", sh: "188", fh: "203" }[x.k] && r.book.specifier === sp(x, x.half) && r.book.outcomeId === n(l); return g(x.one, x.l) && g(x.two, x.half); }; ok("#1271 #2157 #2398 the slip takes this match, this market, this line and the side that is picked", !bad(bk), bad(bk)); }
  { const l = S.badLine, own = (r) => r.pick === "UNDER " + (l + 0.5) && r.sb && r.sb.specifier === "total=" + (l + 0.5) && r.sb.o1 === "one" + l && r.sb.o2 === "two" + l && r.book.outcomeId === "two" + l; Object.keys(S.bad).forEach((n) => ok("#1270 #2158 a line on the list that can not be taken (" + n + ") is not taken", own(S.bad[n]), JSON.stringify(S.bad[n])));
    ok("#2158 the list of another match, or of another line, is not used at all", [S.event, S.sbEvent, S.other].every((r) => r.pick === "UNDER " + (l + 0.5) && r.sb === undefined && r.book === null), JSON.stringify([S.event, S.sbEvent, S.other]));
    ok("#896 #1412 on a half line nothing of the pick changes, whatever else is on the list", S.stay.concat([S.typed]).every((r) => r.same && r.pick === "UNDER " + (l + 0.5) && r.line === l + 0.5 && Math.abs(r.pSide - S.stayTruth.p) < 1e-12 && r.grade === S.stayTruth.grade && r.mid === undefined && r.sb === undefined), JSON.stringify(S.stay)); ok("#1412 and it is booked as it stands", S.stay.every((r) => r.book && r.book.outcomeId === "two" + (l + 0.5) && r.book.specifier === "total=" + (l + 0.5)), JSON.stringify(S.stay.map((r) => r.book))); }
  ok("#2159 a whole line that is refused stays refused: " + JSON.stringify(S.no), S.no.length >= 1 && S.no.every((x) => x[1] && x[2]) && S.no.some((x) => x[3] !== "NO PLAY"));
  ok("#621 #758 #1335 the meetings refuse the pick on the half line and the row of the whole line, two rows of their own", S.veto.moved && S.veto.b4.every((p) => /^UNDER/.test(p)) && S.veto.lines[0] === S.veto.lines[1] + 0.5 && S.veto.after.join() === "NO PLAY,NO PLAY" && S.veto.why.every((w) => /H2H QUALIFICATION/.test(w)), JSON.stringify(S.veto));
  ok("#2160 how many of 2 to 10 meetings must back a pick: " + S.need.join(), S.need.join() === "2,2,3,3,4,5,5,6,6");
  ok("#2161 a match that ended on the line says nothing for or against: " + JSON.stringify(S.push), JSON.stringify(S.push) === JSON.stringify([["PASS", 2, 2, 2, "PASS", 5, 5], ["PASS", 2, 2, 2, "PASS", 5, 5], ["UNAVAILABLE", 1, 1, 3, "UNAVAILABLE", 4, 4]]));
  ok("#1272 older meetings than the ten newest count nowhere: " + JSON.stringify(S.cap), JSON.stringify(S.cap) === JSON.stringify([["PASS", 10, 10], 10, true]));
  ok("#2175 the set handicap and the handicap of the first set follow the rule for both players: " + S.sets.join(", "), S.sets.join() === "sh A -1.5 PASS PASS,sh B -1.5 FAIL FAIL,sh B 1.5 FAIL FAIL,fh A -2.5 PASS PASS,fh B -2.5 FAIL FAIL,fh B 2.5 FAIL FAIL");
  ok("no page errors", errors.length === 0, errors.join(" | "));
  await browser.close();
  console.log((fail ? "FAIL" : "PASS") + " tn buffer-line: " + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})();
