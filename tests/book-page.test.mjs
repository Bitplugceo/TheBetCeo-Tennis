import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* LOCKED #53 LOCKED #54: Book on SportyBet direct; single tap SportyBet only,
   double tap (350ms) Bangbet only, no automatic backup, no duplicate code.
   A leg SportyBet refuses moves to the main line of now only, or is left out
   and named; one refused leg does not stop the others. Synthetic data only. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 1200))); } };
const browser = await chromium.launch(), page = await browser.newPage(), errors = [], sent = [], KO = Math.floor(Date.now() / 1000) * 1000 + 5 * 36e5; let bad = () => false;
page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(serverSaysUnlocked, true);
await page.route("**/*", async (r) => { const u = r.request().url(); if (u.startsWith("file:")) return r.continue(); if (u.includes("/lock/v1/check")) return r.fulfill({ status: 200, headers: { "Access-Control-Allow-Origin": "*" }, contentType: "application/json", body: JSON.stringify({ ok: true, configured: false }) }); if (u.includes("bet-api.bangbet.com")) return r.fulfill(bangbet(r)); if (paused && u.includes("/sporty/book")) return r.fulfill({ status: r.request().method() === "OPTIONS" ? 204 : 429, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }, contentType: "application/json", body: JSON.stringify({ ok: false, error: "rate_limited", retryAfter: 600 }) }); if (!u.includes("/sporty/book")) return r.abort();
  const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }; if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
  const S = JSON.parse(r.request().postData()).selections; sent.push(S); return S.some(bad) ? r.fulfill({ status: 422, headers: H, contentType: "application/json", body: JSON.stringify({ ok: false, error: "invalid event data, no market there", reason: "selection_not_found", bizCode: 19000 }) }) : r.fulfill({ status: 200, headers: H, contentType: "application/json", body: JSON.stringify({ ok: true, data: { shareCode: "CODE01" } }) }); });
/* a made-up Bangbet: one game with one line; share calls counted */
let paused = false, items = [], shares = 0; function bangbet(r) {
  const u = r.request().url(), H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }, js = (o) => ({ status: 200, headers: H, contentType: "application/json", body: JSON.stringify(o) }); if (r.request().method() === "OPTIONS") return { status: 204, headers: H };
  if (u.endsWith("/match/odds")) { const id = JSON.parse(r.request().postData()).matchId; return js({ result: 1, data: { betradarId: id, producer: 3, marketList: [{ markets: [{ id: "189", specifiers: "total=22.5&", active: true, outcomes: [{ id: "12", odds: 1.91, active: true }, { id: "13", odds: 1.83, active: true }] }] }] } }); }
  if (u.endsWith("/share")) { shares++; items = JSON.parse(r.request().postData()).items; return js({ result: 1, info: "success", data: "Mback1" }); } return js({ result: 1, data: { items } }); }
await page.goto("file://" + new URL("../index.html", import.meta.url).pathname); await page.waitForTimeout(2500);
await page.evaluate(({ KO }) => {
  const T = window.BBAutoParlay._book, run = async (games) => { const pf = T.preflightLegs(games), skipped = pf.skipped, a = await T.validateLegs(pf.candidates, skipped); let b = { legs: [], moved: [] }; if (a.length) try { b = await T.bookSafe(a, skipped, null); } catch (e) { b.err = String(e); } return { code: b.code, err: b.err, legs: b.legs.map((v) => [v.game.home, v.book.specifier, v.book.outcomeId].join(" ")), warn: b.legs.map((v) => (v.warn || []).join("+")), moved: b.moved, skipped }; };
  /* packed line: [key,line,marketId,spec,s1,open,s2,open,fav,changedAt,odds,odds,sporty] */
  const L = (k, id, l, fav, open = 1) => [k, l, id, (k === "gh" || k === "sh" || k === "fh") ? "hcp=" + l : "total=" + l, (k === "gh" || k === "sh" || k === "fh") ? "1714" : "12", open, (k === "gh" || k === "sh" || k === "fh") ? "1715" : "13", open, fav ? 1 : 0, null, 1.95, 1.95, 1];
  const E = (id, lines) => { const M = {}; lines.forEach((x, i) => { if (x[8]) M[x[0]] = [i, "main"]; }); return { id: "sr:match:" + id, t: KO, h: "Home " + id, a: "Away " + id, cat: "ATP", tn: "Test", L: lines, M }; };
  const snap = { ok: true, v: 2, at: Date.now(), events: [E(1, [L("tg", "189", 22.5, 1)]), E(2, [L("tg", "189", 23.5, 1), L("tg", "189", 24.5)]), E(3, [L("tg", "189", 27.5, 1)]), E(4, [L("gh", "187", -3.5, 1), L("gh", "187", -4.5)]), E(5, [L("tg", "189", 21.5, 1), L("tg", "189", 20.5)]), E(6, [L("tg", "189", 22.5, 1)]), E(7, [L("tg", "189", 22.5, 1, 0)]), E(8, [L("tg", "189", 24.5, 1, 0), L("tg", "189", 23.5)]), E(9, [L("pa", "190", 12.5, 1), L("pb", "191", 10.5, 1), L("sh", "188", -1.5, 1), L("ft", "204", 9.5, 1), L("fh", "203", 1.5, 1), L("tg", "189", 22.5, 1), L("gh", "187", -3.5, 1)])] };
  tnSbSnapshot = async () => snap;
  window.__run = run; window.__G = (id, mk, side, line, own, k) => ({ key: "k" + id, value: "sr:match:" + id, home: "Home " + id, away: "Away " + id, league: "atp", eventDate: new Date(KO).toISOString(), best: { marketKey: mk, side, pick: mk === "gh" ? (side === "A" ? "Home " + id + " " + line : "Away " + id + " +" + -line) : side + " " + line, line, projection: own, win: 0.75, evp: 0.75, book: k ? { eventId: "sr:match:" + id, marketId: k[0], specifier: k[1], outcomeId: k[2] } : { eventId: "", marketId: "", specifier: "", outcomeId: "" } } });
}, { KO });
const slip = (S) => (S || []).map((s) => [String(s.eventId).replace("sr:match:", ""), s.marketId, s.specifier, s.outcomeId].join(" "));
/* SportyBet refuses the saved lines of games 2, 3 and 4 (gone from its list):
   2 and 4 move to the main line of now only, 3 cannot hold on its main line */
bad = (s) => ["sr:match:2", "sr:match:3", "sr:match:4"].includes(s.eventId) && ["total=22.5", "hcp=-2.5"].includes(s.specifier);
let R = await page.evaluate(() => __run([__G(1, "tg", "OVER", 22.5, 26, ["189", "total=22.5", "12"]), __G(2, "tg", "OVER", 22.5, 26, ["189", "total=22.5", "12"]), __G(3, "tg", "OVER", 22.5, 26, ["189", "total=22.5", "12"]), __G(4, "gh", "B", -2.5, 1, ["187", "hcp=-2.5", "1715"]), __G(6, "tg", "UNDER", 22.5, 20)]));
ok("direct SportyBet code holds the right match, market, line and side of every leg", R.code === "CODE01" && slip(sent.at(-1)).slice().sort().join(";") === "1 189 total=22.5 12;2 189 total=23.5 12;4 187 hcp=-3.5 1715;6 189 total=22.5 13", sent.map(slip));
ok("exactly the legs that moved are named as moved, with the old and the new line", R.moved.join(";") === "Home 2 vs Away 2: OVER 22.5 → OVER 23.5;Home 4 vs Away 4: Away 4 +2.5 → Away 4 +3.5", R.moved);
ok("a line beyond the engine's own number is left out and named, others still book", R.legs.length === 4 && R.skipped.length === 1 && /Home 3 vs Away 3/.test(R.skipped[0]), R);
ok("a pick without a saved selection is looked up", R.legs.includes("Home 6 total=22.5 13"), R);
/* refused main line: no alternate low line rescue (locked #51) */
bad = (s) => s.specifier === "total=21.5"; sent.length = 0;
R = await page.evaluate(() => __run([__G(1, "tg", "OVER", 22.5, 26, ["189", "total=22.5", "12"]), __G(5, "tg", "OVER", 21.5, 26, ["189", "total=21.5", "12"])]));
ok("a refused main line is left out and named, never moved to the alternate 20.5", R.code === "CODE01" && R.legs.join() === "Home 1 total=22.5 12" && R.skipped.length === 1 && /Home 5/.test(R.skipped[0]) && !sent.flat().some((s) => s.specifier === "total=20.5"), [R, sent.map(slip)]);
/* closed lines: SportyBet refuses them; only an open main line of now can take the leg */
bad = (s) => s.specifier === "total=22.5" && ["sr:match:7", "sr:match:8"].includes(s.eventId); sent.length = 0;
{ const x = await page.evaluate(() => __run([__G(7, "tg", "OVER", 22.5, 26, ["189", "total=22.5", "12"]), __G(8, "tg", "OVER", 22.5, 26, ["189", "total=22.5", "12"])]));
  ok("a closed line with no open main line is left out and named; the other books on its open line of now", x.code === "CODE01" && x.legs.join() === "Home 8 total=23.5 12" && x.skipped.length === 1 && /Home 7/.test(x.skipped[0]), x); }
bad = () => false;
{ const l = [["pa", "OVER", 12.5, "190 total=12.5 12"], ["pa", "UNDER", 12.5, "190 total=12.5 13"], ["pb", "OVER", 10.5, "191 total=10.5 12"], ["pb", "UNDER", 10.5, "191 total=10.5 13"], ["sh", "A", -1.5, "188 hcp=-1.5 1714"], ["sh", "B", -1.5, "188 hcp=-1.5 1715"], ["ft", "OVER", 9.5, "204 total=9.5 12"], ["ft", "UNDER", 9.5, "204 total=9.5 13"], ["fh", "A", 1.5, "203 hcp=1.5 1714"], ["fh", "B", 1.5, "203 hcp=1.5 1715"], ["tg", "UNDER", 22.5, "189 total=22.5 13"], ["gh", "A", -3.5, "187 hcp=-3.5 1714"]], out = [];
  for (const [mk, side, line, want] of l) { sent.length = 0; const x = await page.evaluate(([mk, side, line]) => __run([__G(9, mk, side, line, side === "OVER" ? line + 3 : side === "UNDER" ? line - 3 : side === "A" ? 5 - line : -5 - line)]), [mk, side, line]); if (x.code !== "CODE01" || x.moved.length || x.skipped.length || sent.length !== 1 || slip(sent[0]).join() !== "9 " + want) out.push([mk, side, want, sent.map(slip), x]); }
  ok("each of the seven markets, on both sides, is looked up and sent under its own market number", !out.length, out); }
/* single tap = SportyBet only: SportyBet pauses, no Bangbet code is made */
paused = true; sent.length = 0;
const bookMode = (mode) => page.evaluate(async (mode) => { const T = window.BBAutoParlay._book, C = window.BBAutoParlay._t.ctx, g = __G(1, "tg", "OVER", 22.5, 26, ["189", "total=22.5", "12"]), out = document.createElement("div"), btn = document.createElement("button"); document.body.appendChild(out); C.tableSel = [g]; await T.bookSlip([g], btn, out, undefined, mode); return { text: out.textContent, codes: (JSON.parse(localStorage.getItem("TN_AP_BOOKINGS_V1") || "{}").codes || []) }; }, mode);
let Z = await bookMode("sportybet");
ok("single tap SportyBet only: pause makes no Bangbet code", Z.codes.length === 0 && shares === 0 && /Could not book on SportyBet/.test(Z.text) && !/Bangbet code/.test(Z.text), [Z, shares]);
/* double tap = Bangbet only: no SportyBet booking call */
const sentBefore = sent.length;
Z = await bookMode("bangbet");
ok("double tap Bangbet only: Bangbet code made once, SportyBet not called", Z.codes.length === 1 && Z.codes[0].code === "Mback1" && /Bangbet/.test(Z.codes[0].label) && Z.codes[0].legs.length === 1 && shares === 1 && sent.length === sentBefore && /Booked on Bangbet in [\d.]+s/.test(Z.text) && /Bangbet code holds 1 of 1 game/.test(Z.text) && !Z.text.includes("Mback1"), [Z, shares, sent.length]);
ok("Bangbet gets the right match, market, line and side, its own price and tennis sport id 5", items.length === 1 && [items[0].eventId, items[0].marketId, items[0].specifiers, items[0].outcomeId, items[0].odds, items[0].sportId].join(" ") === "sr:match:1 189 total=22.5& 12 1.91 sr:sport:5", items);
/* single tap again, SportyBet open: direct code once, no new Bangbet backup */
paused = false;
Z = await bookMode("sportybet");
ok("single tap SportyBet only: direct code added once, no Bangbet backup beside it", Z.codes.length === 2 && Z.codes.filter((c) => c.code === "CODE01").length === 1 && Z.codes.filter((c) => c.code === "Mback1").length === 1 && shares === 1 && /Booked on SportyBet in [\d.]+s/.test(Z.text) && !Z.text.includes("CODE01"), [Z, shares]);
/* the real button: header odds, single tap after 350ms, double tap Bangbet */
await page.evaluate(() => { const C = window.BBAutoParlay._t.ctx, S = window.BBAutoParlay._t.state(); S.cfg.legs = 8; C.tableSel = [__G(1, "tg", "OVER", 22.5, 26, ["189", "total=22.5", "12"])]; C.bookKey = ""; C.slipOddsKey = ""; window.BBAutoParlay._t.renderBook(); });
await page.waitForFunction(() => document.getElementById("apBookSum") && /Odds 1\.91/.test(document.getElementById("apBookSum").textContent), null, { timeout: 5000 }).catch(() => {});
const head = await page.evaluate(() => ({ sum: document.getElementById("apBookSum").textContent, btn: document.getElementById("apBook").textContent }));
ok("slip header exact with odds before booking, button Book on SportyBet", head.sum === "Slip · 1 Leg · Odds 1.91" && /Book on SportyBet/.test(head.btn), head);
sent.length = 0;
await page.evaluate(() => document.getElementById("apBook").click());
await page.waitForTimeout(900);
ok("one tap on the button books SportyBet only after the 350ms wait", sent.length === 1 && shares === 1, [sent.length, shares]);
await page.evaluate(() => { const b = document.getElementById("apBook"); b.click(); b.click(); });
await page.waitForTimeout(1200);
ok("double tap on the button books Bangbet only, no second SportyBet call, code still once", sent.length === 1 && shares === 2, [sent.length, shares]);
const codesNow = await page.evaluate(() => (JSON.parse(localStorage.getItem("TN_AP_BOOKINGS_V1") || "{}").codes || []).map((c) => c.code));
ok("no duplicate codes after repeated booking", codesNow.filter((c) => c === "Mback1").length === 1 && codesNow.filter((c) => c === "CODE01").length === 1, codesNow);
ok("no page errors", errors.length === 0, errors); await browser.close(); console.log("booking: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
