/* LOCKED NOTE #1888 (LOCKED #1888): The list of learnt minimums shows only what is used. */
/* LOCKED NOTE #1926 (LOCKED #1926): issue 764, LOCKED NOTE #1948 (LOCKED #1948): issue 907, LOCKED NOTE #1965 (LOCKED #1965): issue 1145, LOCKED NOTE #2027 (LOCKED #2027): issue 1840, LOCKED NOTE #2041 (LOCKED #2041): issue 2009, LOCKED NOTE #2058 (LOCKED #2058): issue 2182, LOCKED NOTE #2076 (LOCKED #2076): issue 2400. Fixed for good, see LOCKED-NOTES.md. */
/* TN-EDGE-LM-V1 page side: the learnt minimum of a league + market is used for that league + market only; every other one
   keeps the 3-point starting value; out-of-range values are ignored. Every network request is aborted.
   Run: node tests/edge-learn-page.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForFunction(() => typeof tnMinEdgeFor === "function", null, { timeout: 20000 });
const R = await page.evaluate(() => {
  g_tnMinEdge = { ok: true, minEdge: { "ATP Challenger Lima": { tg: { v: 0.05, n: 140 }, gh: { v: 0.5, n: 130 } } }, counts: { "ATP Challenger Lima": { tg: { n: 140, status: "raised" }, ft: { n: 40, status: "waiting 40/120" } } }, changelog: [{ at: Date.now(), league: "ATP Challenger Lima", market: "tg", action: "raised", from: 0.03, to: 0.05, reason: "synthetic" }], rules: { minRows: 120 }, fetchedAt: Date.now() };
  const html = tnMinEdgeHtml((a, b) => "<div>" + a + " = " + b + "</div>", (t) => "<p>" + t + "</p>");
  return { own: tnMinEdgeFor("ATP Challenger Lima", "tg"), otherMk: tnMinEdgeFor("ATP Challenger Lima", "pa"), otherLg: tnMinEdgeFor("ATP Challenger Quito", "tg"), bad: tnMinEdgeFor("ATP Challenger Lima", "gh"), none: tnMinEdgeFor("", "tg"), html, pts: tnEdgePts(0.0525) };
});
ok(R.own === 0.05, "the learnt league + market uses its own 5 pts (" + R.own + ")");
ok(R.otherMk === 0.03 && R.otherLg === 0.03 && R.none === 0.03, "other markets and leagues keep 3 pts (" + [R.otherMk, R.otherLg, R.none] + ")");
ok(R.bad === 0.03, "an out-of-range stored value is ignored (" + R.bad + ")");
ok(/never pooled across leagues/.test(R.html) && /ATP Challenger Lima · [A-Z][A-Za-z ]+ = 5 pts/.test(R.html) && /40 \/ 120/.test(R.html), "learner page section: live value, progress per league + market");
ok(R.pts === "5.25", "points text (" + R.pts + ")");
/* weak tests of the list, part 37 */
const Q = await page.evaluate(() => { const row = (a, b) => "[" + a + " = " + b + "]", mut = (t) => "(" + t + ")", H = () => tnMinEdgeHtml(row, mut), LG = "ATP Challenger Lima", out = {}, doc = (o) => Object.assign({ ok: true, minEdge: {}, counts: {}, changelog: [], rules: { minRows: 120 } }, o), was = g_tnMinEdge;
  const at = Date.now() - 36e5, e = { [LG]: { tg: { v: 0.05, n: 140 }, gh: { v: 0.5, n: 130 }, pa: { v: 0.001, n: 125 } } }, c = { [LG]: { tg: { n: 140, status: "raised" }, ft: { n: 40, status: "waiting 40/120" } } };
  tnTakeMinEdge(doc({ minEdge: e, counts: c, changelog: [{ at, league: LG, market: "tg", action: "raised", from: 0.03, to: 0.05, reason: "synthetic" }] })); out.html = H(); out.date = fmtDT(at); out.L = [TN_V2_LABEL.tg, TN_V2_LABEL.ft]; out.kept = JSON.parse(localStorage.getItem(TN_MIN_EDGE_KEY)).minEdge[LG];
  out.edge = [0.0049, 0.005, 0.0051, 0.1199, 0.12, 0.1201, -0.05, 0, "x", null].map((v) => { g_tnMinEdge = doc({ minEdge: { [LG]: { tg: { v } } }, fetchedAt: Date.now() }); return tnMinEdgeFor(LG, "tg"); });
  tnTakeMinEdge(doc({ minEdge: { [LG]: { tg: { v: 0.05, n: 140 } } } })); tnTakeMinEdge({ ok: false, minEdge: { [LG]: { tg: { v: 0.08 } } } }); tnTakeMinEdge(null); tnTakeMinEdge({ ok: true }); out.after = tnMinEdgeFor(LG, "tg");
  const X = '<img src=x onerror=1>', bad = "ATP " + X; tnTakeMinEdge(doc({ minEdge: { [bad]: { tg: { v: 0.05, n: 1 } } }, counts: { [bad]: { tg: { n: 5, status: X } } }, changelog: [{ at, league: bad, market: X, action: X, from: 0.03, to: 0.05, reason: X }] })); const d = document.createElement("div"); d.innerHTML = H(); out.safe = [d.querySelectorAll("img").length, (d.textContent.match(/<img src=x/g) || []).length];
  g_tnMinEdge = null; out.none = H(); tnTakeMinEdge(doc({})); out.empty = H(); g_tnMinEdge = { ok: true, minEdge: { [LG]: { tg: { v: 0.05 } } }, fetchedAt: Date.now() - 25 * 36e5 }; out.old = tnMinEdgeFor(LG, "tg"); g_tnMinEdge = was; return out; });
ok(!/50 pts|0\.1 pts/.test(Q.html) && Q.html.includes(" = 5 pts (n 140)]"), "#764 a learnt value outside the range, which the engine does not use, is not shown as a live one: " + Q.html.slice(700, 1100));
ok(Q.html.includes("[ATP Challenger Lima · " + Q.L[0] + " = 5 pts (n 140)]") && (Q.html.match(/ pts \(n /g) || []).length === 1, "#2009 the live line names the league, the market, the points and the games: " + Q.html.slice(700, 1300));
ok(Q.html.includes("[ATP Challenger Lima · " + Q.L[0] + " = 120 / 120 · raised]") && Q.html.includes("[ATP Challenger Lima · " + Q.L[1] + " = 40 / 120 · waiting 40/120]") && Q.html.indexOf("120 / 120 · raised") < Q.html.indexOf("40 / 120 · waiting"), "#907 #2009 the progress of each market with its state, the fullest first");
ok(Q.html.includes("[" + Q.date + " · ATP Challenger Lima · " + Q.L[0] + " = raised 3 → 5 pts: synthetic]"), "#907 the change stands there with its day, league, market, points and reason");
ok(Q.edge.join() === "0.03,0.005,0.0051,0.1199,0.12,0.03,0.03,0.03,0.03,0.03", "#1145 the range is half a point to twelve points, both ends included: " + Q.edge);
ok(Q.after === 0.05 && Q.old === 0.03, "#2182 an answer that is not ok changes nothing, and what is older than a day no longer counts: " + [Q.after, Q.old]);
ok(Q.safe[0] === 0 && Q.safe[1] >= 6, "#1840 a name or a reason with signs of code in it stays text: " + Q.safe);
ok(/^\(Not loaded yet\. /.test(Q.none) && /None yet: every league \+ market still uses 3 pts\./.test(Q.empty) && /No settled league \+ market games yet\./.test(Q.empty) && /No changes yet\./.test(Q.empty), "#2400 nothing loaded and nothing learnt are both said in words: " + [Q.none, Q.empty.slice(-300)]);
{ const seen = []; for (const [age, v] of [[23, 0.05], [25, 0.05], [1, 0.5]]) { const p2 = await browser.newPage(); await p2.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort()); await p2.addInitScript(([age, v]) => localStorage.setItem("TN_MIN_EDGE_V1", JSON.stringify({ ok: true, minEdge: { "ATP Challenger Lima": { tg: { v, n: 140 } } }, fetchedAt: Date.now() - age * 36e5 })), [age, v]); await p2.goto("file://" + path.join(__dirname, "..", "index.html")); await p2.waitForFunction(() => typeof tnMinEdgeFor === "function", null, { timeout: 20000 }); seen.push(await p2.evaluate(() => tnMinEdgeFor("ATP Challenger Lima", "tg"))); await p2.close(); }
  ok(seen.join() === "0.05,0.03,0.03", "#2182 what the phone kept counts at the next start for one day, and only inside the range: " + seen); }
ok(errors.length === 0, "no page errors: " + errors.slice(0, 2).join(" | "));
await browser.close();
console.log("edge learner page tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
