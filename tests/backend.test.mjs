import "./no-pin-open.mjs";
/* LOCKED NOTE #1467 (LOCKED #1467): issue 613, LOCKED NOTE #1468 (LOCKED #1468): issue 653, LOCKED NOTE #1469 (LOCKED #1469): issue 739, LOCKED NOTE #1470 (LOCKED #1470): issue 740, LOCKED NOTE #1471 (LOCKED #1471): issue 760, LOCKED NOTE #1472 (LOCKED #1472): issue 774, LOCKED NOTE #1473 (LOCKED #1473): issue 885, LOCKED NOTE #1474 (LOCKED #1474): issue 886, LOCKED NOTE #1475 (LOCKED #1475): issue 888, LOCKED NOTE #1476 (LOCKED #1476): issue 889, LOCKED NOTE #1477 (LOCKED #1477): issue 1103, LOCKED NOTE #1478 (LOCKED #1478): issue 1104, LOCKED NOTE #1479 (LOCKED #1479): issue 1105, LOCKED NOTE #1480 (LOCKED #1480): issue 1106, LOCKED NOTE #1481 (LOCKED #1481): issue 1107, LOCKED NOTE #1482 (LOCKED #1482): issue 1108, LOCKED NOTE #1483 (LOCKED #1483): issue 1110, LOCKED NOTE #1484 (LOCKED #1484): issue 1111, LOCKED NOTE #1485 (LOCKED #1485): issue 1112, LOCKED NOTE #1486 (LOCKED #1486): issue 1113, LOCKED NOTE #1487 (LOCKED #1487): issue 1114, LOCKED NOTE #1488 (LOCKED #1488): issue 1257, LOCKED NOTE #1489 (LOCKED #1489): issue 1258, LOCKED NOTE #1490 (LOCKED #1490): issue 1259, LOCKED NOTE #1491 (LOCKED #1491): issue 1260, LOCKED NOTE #1492 (LOCKED #1492): issue 1261, LOCKED NOTE #1493 (LOCKED #1493): issue 1686, LOCKED NOTE #1494 (LOCKED #1494): issue 1687, LOCKED NOTE #1495 (LOCKED #1495): issue 1690, LOCKED NOTE #1496 (LOCKED #1496): issue 1691, LOCKED NOTE #1497 (LOCKED #1497): issue 1694, LOCKED NOTE #1498 (LOCKED #1498): issue 1695, LOCKED NOTE #1499 (LOCKED #1499): issue 1696, LOCKED NOTE #1500 (LOCKED #1500): issue 1833, LOCKED NOTE #1501 (LOCKED #1501): issue 1836, LOCKED NOTE #1502 (LOCKED #1502): issue 1998, LOCKED NOTE #1503 (LOCKED #1503): issue 2169, LOCKED NOTE #1504 (LOCKED #1504): issue 2301, LOCKED NOTE #1505 (LOCKED #1505): issue 2383. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #2175 (LOCKED #2175): issue 1960. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #2077 (LOCKED #2077): issue 2416. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #1509 (LOCKED #1509): issue 614, LOCKED NOTE #1532 (LOCKED #1532): issue 670, LOCKED NOTE #1602 (LOCKED #1602): issue 1102, LOCKED NOTE #1603 (LOCKED #1603): issue 1109, LOCKED NOTE #1667 (LOCKED #1667): issue 1410, LOCKED NOTE #1685 (LOCKED #1685): issue 1692, LOCKED NOTE #1686 (LOCKED #1686): issue 1693, LOCKED NOTE #1688 (LOCKED #1688): issue 1719, LOCKED NOTE #1862 (LOCKED #1862): issue 2382, LOCKED NOTE #1863 (LOCKED #1863): issue 2384. Fixed for good, see LOCKED-NOTES.md. */
/* Tests for the rebuilt tennis backend (worker/results.js, sporty.js, store.js, backend.js).
   SportyBet responses follow the real shapes captured on 17 Dec 2026 (pcUpcomingEvents, eventResultList);
   players and scores here are synthetic. Run: node tests/backend.test.mjs */
import * as R from "../worker/results.js";
let pass = 0, fail = 0; const failures = [];
const ok = (n, c, d) => { if (c) pass++; else { fail++; failures.push(n + (d ? " — " + d : "")); } };
process.on("uncaughtException", (e) => { failures.forEach((x) => console.log("  FAIL " + x)); console.log("  FAIL the test stopped at: " + String(e && e.stack || e).split("\n").slice(0, 2).join(" ")); console.log(`backend tests: ${pass} passed, ${fail + 1} failed`); process.exit(1); });
globalThis.__TN_GATE_GAP_MS = 0; /* the 10 s gap is tested in sb-lines.test.mjs */

const row = (g, ss, st, extra) => Object.assign({ id: "sr:match:1", t: Date.UTC(2026, 11, 16, 10), cat: "ITF", tn: "ITF M25 Test, Men Singles", h: "Alpha, Al", a: "Beta, Bo", st: st || "Ended", ss, g }, extra || {});

/* ---- finals ---- */
let f = R.finalOf(row([[6, 2], [6, 4]], "2:0"));
ok("straight sets final", f && f.sa === 2 && f.sb === 0 && f.total === 18 && f.gA === 12 && f.nsets === 2 && !f.mtb && f.bestOf === 3);
f = R.finalOf(row([[6, 4], [3, 6], [10, 8]], "2:1"));
ok("match tiebreak counts as ONE game", f && f.mtb && f.total === 20 && f.gA === 10 && f.gB === 10);
ok("tiebreak set 7-6 legal", !!R.finalOf(row([[7, 6], [6, 7], [7, 6]], "2:1")));
ok("illegal set 6-5 refused", R.finalOf(row([[6, 5], [6, 4]], "2:0")) === null);
ok("set score disagreeing with sets refused", R.finalOf(row([[6, 2], [6, 4]], "2:1")) === null);
ok("retired row is not a final", R.finalOf(row([[6, 2], [2, 1]], "1:0", "Retired")) === null);
ok("in-play row is not a final", R.finalOf(row([[6, 2]], "1:0", "set 2")) === null);
ok("set after the match was won refused", R.finalOf(row([[6, 2], [6, 4], [1, 6]], "2:1")) === null);
ok("best-of-5 straight sets", R.finalOf(row([[6, 2], [6, 4], [6, 1]], "3:0"))?.bestOf === 5);
f = R.finalOf(row([[6, 4], [4, 6], [7, 6], [3, 6], [7, 6]], "3:2"));
ok("best-of-5 with final-set tiebreak", f && f.bestOf === 5 && f.total === 55 && !f.mtb);
ok("advantage final set in best of 5", !!R.finalOf(row([[6, 4], [4, 6], [6, 3], [3, 6], [12, 10]], "3:2")));

/* ---- actual + grading (same numbers as tnV2Actual / tnV2Grade) ---- */
f = R.finalOf(row([[6, 4], [3, 6], [6, 3]], "2:1"));
const A = (k) => R.actualOf(k, f);
ok("actuals", A("tg") === 28 && A("pa") === 15 && A("pb") === 13 && A("sh") === 1 && A("gh") === 2 && A("ft") === 10 && A("fh") === 2, JSON.stringify(["tg", "pa", "pb", "sh", "gh", "ft", "fh"].map(A)));
ok("removed markets have no actual and are never graded", ["mw", "fw", "ts", "wt"].every((k) => A(k) === null && R.gradeOf({ marketKey: k, side: "A", line: 2.5 }, 1) === null) && R.MARKET_KEYS.length === 7);
ok("over wins", R.gradeOf({ marketKey: "tg", side: "OVER", line: 22.5 }, 28) === "win");
ok("under push on whole line", R.gradeOf({ marketKey: "tg", side: "UNDER", line: 28 }, 28) === "push");
ok("A handicap -2.5 with +2 margin loses", R.gradeOf({ marketKey: "gh", side: "A", line: -2.5 }, 2) === "loss");
ok("B side of A line -1.5 wins with +1 margin", R.gradeOf({ marketKey: "sh", side: "B", line: -1.5 }, 1) === "win");
ok("handicap push", R.gradeOf({ marketKey: "gh", side: "A", line: -2 }, 2) === "push");
ok("settle refuses best-of mismatch", R.settleFromRow({ marketKey: "tg", side: "OVER", line: 22.5, bo: 5 }, row([[6, 2], [6, 4]], "2:0")) === null);
{ const sc = (mk, side, line) => (R.settleFromRow({ marketKey: mk, side, line, bo: 3 }, row([[6, 2], [6, 4]], "2:0")) || {}).score;
  ok("the score is saved with the result: games, sets for the set handicap, the first set for its own bets", sc("tg", "OVER", 17.5) === "12 - 6" && sc("gh", "A", -3.5) === "12 - 6" && sc("sh", "A", -1.5) === "2 - 0" && sc("ft", "OVER", 7.5) === "6 - 2" && sc("fh", "A", -1.5) === "6 - 2", [sc("tg", "OVER", 17.5), sc("sh", "A", -1.5), sc("ft", "OVER", 7.5)]); }
ok("settle voids cancelled", R.settleFromRow({ marketKey: "tg", side: "OVER", line: 22.5 }, row([], "", "Cancelled")).status === "void");
/* audit 3, Issue 7: the worker settles a retirement with the page's settleRetired rule */
ok("retired: OVER not passed is void", R.settleFromRow({ marketKey: "tg", side: "OVER", line: 22.5 }, row([[6, 2], [2, 1]], "1:0", "Retired")).status === "void");
ok("retired: OVER passed wins", (() => { const s = R.settleFromRow({ marketKey: "tg", side: "OVER", line: 18.5 }, row([[7, 6], [5, 4]], "1:0", "Retired")); return s.status === "win" && s.actual === 22; })());
ok("retired: UNDER passed loses", R.settleFromRow({ marketKey: "tg", side: "UNDER", line: 18.5 }, row([[7, 6], [5, 4]], "1:0", "Retired")).status === "loss");
ok("retired: first set complete settles ft", (() => { const s = R.settleFromRow({ marketKey: "ft", side: "UNDER", line: 9.5 }, row([[6, 2], [1, 0]], "1:0", "Retired")); return s.status === "win" && s.actual === 8; })());
ok("retired: gh voided", R.settleFromRow({ marketKey: "gh", side: "A", line: -2.5 }, row([[6, 0], [5, 0]], "1:0", "Retired")).status === "void");
ok("retired: sh decided stands (A +1.5 after A won set 1)", (() => { const s = R.settleFromRow({ marketKey: "sh", side: "A", line: 1.5, bo: 3 }, row([[6, 2], [3, 1]], "1:0", "Retired")); return s.status === "win" && s.actual === 1; })());
ok("retired: sh still open is void", R.settleFromRow({ marketKey: "sh", side: "A", line: -1.5, bo: 3 }, row([[6, 2], [3, 1]], "1:0", "Retired")).status === "void");
ok("retired: mtb-possible deciding set not counted", R.settleFromRow({ marketKey: "tg", side: "OVER", line: 24.5, bo: 3, cat: "Davis Cup" }, row([[6, 4], [4, 6], [8, 5]], "1:1", "Retired"), { mtbPossible: R.mtbPossibleOf({}) }).status === "void");
ok("retired: deciding set counted when no mtb", R.settleFromRow({ marketKey: "tg", side: "OVER", line: 24.5, bo: 3, cat: "ATP" }, row([[6, 4], [4, 6], [3, 2]], "1:1", "Retired"), { mtbPossible: R.mtbPossibleOf({ ATP: { mtb: 0 } }) }).status === "win");
ok("ledger result format", JSON.stringify(R.ledgerResultOf(row([[6, 2], [6, 4]], "2:0"))) === JSON.stringify({ sets: [[6, 2], [6, 4]], mtb: false, sa: 2, sb: 0, by: "worker" }));

/* ---- category stats ---- */
const many = []; for (let i = 0; i < 40; i++) many.push(row(i % 4 === 0 ? [[6, 4], [4, 6], [6, 3]] : i % 4 === 1 ? [[6, 4], [4, 6], [10, 6]] : [[6, 3], [6, 4]], i % 4 < 2 ? "2:1" : "2:0", "Ended", { id: "sr:match:" + i }));
const cs = R.catStats(many).ITF;
ok("cats: n, p3, mtb", cs && cs.n === 40 && Math.abs(cs.p3 - 0.5) < 1e-9 && Math.abs(cs.mtb - 0.5) < 1e-9, JSON.stringify(cs));
ok("cats: avgTotal on full-set basis", cs && Math.abs(cs.avgTotal - (0.5 * 19 + 0.5 * 29)) < 1e-6, String(cs && cs.avgTotal));
ok("cats: best-of-5 ignored", !R.catStats([row([[6, 4], [4, 6], [7, 6], [3, 6], [7, 6]], "3:2")]).ITF);

/* ---- ratings ---- */
const rr = []; const pl = ["P1, A", "P2, B", "P3, C", "P4, D"];
for (let i = 0; i < 30; i++) { const a = pl[i % 4], b = pl[(i + 1) % 4]; const strong = pl.indexOf(a) < pl.indexOf(b); rr.push(row(strong ? [[6, 2], [6, 3]] : [[3, 6], [2, 6]], "2:0".replace(/./, strong ? "2" : "0").replace(/0$/, strong ? "0" : "2"), "Ended", { id: "sr:match:r" + i, h: a, a: b, t: i })); }
const rt = R.fitRatings(rr);
ok("ratings ordered by strength", rt["P1, A"][0] > rt["P2, B"][0] && rt["P2, B"][0] > rt["P3, C"][0] && rt["P3, C"][0] > rt["P4, D"][0], JSON.stringify(rt));
ok("ratings carry match counts", rt["P1, A"][1] === 15);
ok("simulated excluded from ratings", Object.keys(R.fitRatings([row([[6, 2], [6, 4]], "2:0", "Ended", { cat: "Simulated Reality" })])).length === 0);
ok("gender pools", R.genderOf("WTA 125K", "Limoges Women Singles") === "women" && R.genderOf("Challenger", "Lima") === "men" && R.genderOf("ITF", "ITF W35 Monastir") === "women");
ok("shard stable across name forms", R.shardOf("Cerúndolo, Francisco") === R.shardOf("cerundolo francisco"));
ok("name key ignores order and accents", R.nameKey("Cerúndolo, Francisco") === R.nameKey("Francisco Cerundolo") && R.nameKey("Alvarez Valdes, Luis Carlos") === R.nameKey("Luis Carlos Alvarez Valdes"));
ok("ratings keyed by name key (same player, two spellings, one rating)", (() => { const x = R.fitRatings([row([[6, 2], [6, 4]], "2:0", "Ended", { id: "a", h: "Alpha, Al", a: "Beta, Bo" }), row([[6, 2], [6, 4]], "2:0", "Ended", { id: "b", h: "Al Alpha", a: "Gamma, G" })]); return Object.keys(x).length === 3; })());

/* ---- routes with mocked SportyBet (real list reply), edge cache and R2 ---- */
import { readFileSync } from "node:fs";
const LIST = JSON.parse(readFileSync(new URL("./fixtures/sb-list-186-187-189.json", import.meta.url)));
const now = Date.now();
LIST.data.totalNum = 5; /* the trimmed reply holds 5 of the real 200 */
LIST.data.tournaments.forEach((t) => t.events.forEach((e, i) => { e.estimateStartTime = now + (3 + i) * 3600e3; })); /* move the real reply to "today" */
const now0 = now - 5 * 3600e3; const CH = { id: "sr:category:72", name: "Challenger", tournament: { id: "sr:tournament:9001", name: "ATP Challenger Test, Men Singles" } };
const ITF = { id: "sr:category:785", name: "ITF", tournament: { id: "sr:tournament:777", name: "ITF M25 Test" } };
const ev = (id, h, a, extra, cat) => Object.assign({ eventId: "sr:match:" + id, estimateStartTime: now + 3 * 3600e3, status: 0, matchStatus: "Not start", homeTeamName: h, awayTeamName: a, homeTeamId: "sr:competitor:" + id + "1", awayTeamId: "sr:competitor:" + id + "2", sport: { id: "sr:sport:5", name: "Tennis", category: cat || CH } }, extra || {});
const done = ev(21, "Alpha, Al", "Beta, Bo", { estimateStartTime: now - 5 * 3600e3, status: 4, matchStatus: "Ended", setScore: "2:1", gameScore: ["6:4", "3:6", "6:3"] });
const doneItf = ev(23, "Itf, One", "Itf, Two", { estimateStartTime: now - 5 * 3600e3, status: 4, matchStatus: "Ended", setScore: "2:0", gameScore: ["6:1", "6:1"] }, ITF);
const live = ev(22, "Gamma, G", "Delta, D", { estimateStartTime: now - 3600e3, status: 3, matchStatus: "set 2", setScore: "1:0", gameScore: ["6:4", "2:1"], pointScore: "15:30" });
const liveItf = ev(24, "Itf, Three", "Itf, Four", { estimateStartTime: now - 3600e3, status: 3, matchStatus: "set 1", setScore: "0:0", gameScore: ["2:1"] }, ITF);
const RES = { bizCode: 10000, message: "", data: { totalNum: 4, tournaments: [{ id: "sr:tournament:9001", name: CH.tournament.name, categoryName: "Challenger", events: [done, live] }, { id: "sr:tournament:777", name: "ITF M25 Test", categoryName: "ITF", events: [doneItf, liveItf] }] } };
let sbMode = "ok", sbCalls = 0, gismoCalls = 0, books = [], bookReply = null; const listPages = [];
/* Sportradar match_info replies in the real shape (see worker/sr.js): 22 in play, 23 ended 6-4 6-3, 24 ended but self-contradicting */
const srm = (id, st, res, per) => ({ _id: id, status: { _id: st[0], name: st[1] }, result: res, periods: per, _dt: { uts: Math.floor((Date.now() - 3 * 3600e3) / 1000) }, teams: { home: { name: "Delta, D" }, away: { name: "Echo, E" } } });
const SRM = { 22: srm(22, [9, "2nd set"], { home: 1, away: 0 }, { p1: { home: 6, away: 4 }, p2: { home: 2, away: 1 } }),
  21: srm(21, [100, "Ended"], { home: 2, away: 1, winner: "home" }, { p1: { home: 6, away: 4 }, p2: { home: 3, away: 6 }, p3: { home: 6, away: 3 } }),
  25: srm(25, [100, "Ended"], { home: 2, away: 0, winner: "home" }, { p1: { home: 6, away: 1 }, p2: { home: 6, away: 1 } }),
  23: srm(23, [100, "Ended"], { home: 2, away: 0, winner: "home" }, { p1: { home: 6, away: 4 }, p2: { home: 6, away: 3 } }),
  24: srm(24, [100, "Ended"], { home: 2, away: 1, winner: "home" }, { p1: { home: 6, away: 4 }, p2: { home: 6, away: 3 } }),
  26: Object.assign(srm(26, [0, "Not started"], {}, {}), { _dt: { uts: Math.floor((Date.now() + 20 * 60e3) / 1000) } }),
  27: Object.assign(srm(27, [61, "Start delayed"], {}, {}), { _dt: { uts: Math.floor((Date.now() - 5 * 60e3) / 1000) } }),
  28: Object.assign(srm(28, [22, "About to start"], { home: null, away: null }, undefined), { _dt: { uts: Math.floor((Date.now() + 30 * 60e3) / 1000) } }) };
const byKind = {}, strangers = new Set(), oddIds = new Set();
globalThis.fetch = async (u, o) => {
  const url = new URL(u);
  if (url.hostname === "stats.fn.sportradar.com") {
    gismoCalls++; const mi = url.pathname.match(/match_info\/(\d+)$/);
    if (mi && SRM[mi[1]]) return new Response(JSON.stringify({ doc: [{ event: "match_info", data: { match: SRM[mi[1]] } }] }), { status: 200 });
    if (/match_info\/88800001$/.test(url.pathname)) { globalThis.__miGround = (globalThis.__miGround || 0) + 1; return new Response(JSON.stringify({ doc: [{ event: "match_info", data: { match: { _id: 88800001 }, tournament: { ground: { _doc: "ground", _id: "8", name: "Hardcourt outdoor", mainid: "2", main: "Hardcourt" } } } }] }), { status: 200 }); }
    if (/match_detailsextended\/77653320$/.test(url.pathname)) { globalThis.__mdeCalls = (globalThis.__mdeCalls || 0) + 1; return new Response(readFileSync(new URL("./fixtures/sr-match-detailsextended-77653320.json", import.meta.url), "utf8"), { status: 200 }); }
    if (mi) oddIds.add(mi[1]); return new Response(JSON.stringify({ doc: [{ event: "match_info", data: { ok: 1 } }] }), { status: 200 }); /* #1836: a number nobody knows is written down */
  }
  if (url.hostname !== "www.sportybet.com") { strangers.add(url.hostname); return new Response("{}", { status: 404 }); }
  sbCalls++; const k = url.pathname.split("/").pop(); byKind[k] = (byKind[k] || 0) + 1; if (k === "pcUpcomingEvents") listPages.push(url.searchParams.get("pageSize") + "/" + url.searchParams.get("pageNum"));
  if (sbMode === "limited") return new Response(JSON.stringify({ bizCode: 19411, message: "Rate limit exceeded" }), { status: 200 });
  if (url.pathname.endsWith("/orders/share")) { books.push(JSON.parse(o.body)); return new Response(JSON.stringify(bookReply || { bizCode: 10000, message: "Success", data: { shareCode: "TN7Q2X", shareURL: "https://www.sportybet.com/ng/?shareCode=TN7Q2X" } }), { status: 200 }); }
  if (url.pathname.endsWith("/pcUpcomingEvents")) return new Response(JSON.stringify(Object.assign({}, LIST, { data: Object.assign({}, LIST.data, { totalNum: 5 }) })), { status: 200 }); /* the whole slate on one page */
  if (url.pathname.endsWith("/eventResultList")) return new Response(JSON.stringify(RES), { status: 200 });
  return new Response(JSON.stringify({ bizCode: 19001, message: "Resource not found", data: {} }), { status: 404 });
};
const cstore = new Map();
globalThis.caches = { default: { match: async (r) => cstore.get(r.url) ? cstore.get(r.url).clone() : undefined, put: async (r, res) => { cstore.set(r.url, res); } } };
/* R2 mock with etags and onlyIf.etagMatches */
const objs = new Map(); let etagN = 0;
const BUCKET = {
  async get(k) { const o = objs.get(k); return o ? { etag: o.etag, text: async () => o.body } : null; },
  async put(k, body, opts) { const cur = objs.get(k); if (opts && opts.onlyIf && opts.onlyIf.etagDoesNotMatch === "*" && cur) return null; if (opts && opts.onlyIf && opts.onlyIf.etagMatches && (!cur || cur.etag !== opts.onlyIf.etagMatches)) return null; const o = { body: body instanceof ArrayBuffer ? new TextDecoder().decode(body) : String(body), etag: "e" + (++etagN) }; objs.set(k, o); return { etag: o.etag }; },
  async list(o) { return { objects: [...objs.keys()].filter((k) => k.startsWith(o.prefix)).map((key) => ({ key })), truncated: false }; },
  async delete(ks) { [].concat(ks).forEach((k) => objs.delete(k)); },
};
const W = (await import("../worker/tennis-worker.js")).default;
const { cronPass } = await import("../worker/backend.js");
const { _resetLocalGate } = await import("../worker/gate.js");
const ctx = { waits: [], waitUntil(p) { this.waits.push(p); } };
const ENV = { CLOUDBET_API_KEY: "TESTKEY", BRAIN_BUCKET: BUCKET };
const call = async (path, opt, env) => { const r = await W.fetch(new Request("https://w.test" + path, opt), env || ENV, ctx); let body = null; try { body = await r.json(); } catch (_e) {} return { status: r.status, body, headers: r.headers }; };
const post = (path, body, headers, env) => call(path, { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, headers || {}), body: JSON.stringify(body) }, env);

let r = await call("/sporty/snapshot");
ok("before the first cron: no snapshot -> 503, nothing invented", r.status === 503 && r.body.error === "no_snapshot");
ok("reading the app routes never calls SportyBet", sbCalls === 0);
r = await call("/sporty/tournaments"); ok("tournaments without snapshot -> 503", r.status === 503 && sbCalls === 0);

/* picks + ledger posted before the cron */
const pick = { signature: "sig-1", eventId: "sr:match:21", eventDate: now - 5 * 3600e3, marketKey: "tg", side: "OVER", line: 22.5, bo: 3, synced: false };
const pickAB = { signature: "sig-2", eventId: "sr:match:21", eventDate: now - 5 * 3600e3, marketKey: "gh", side: "A", line: -1.5, bo: 3 };
r = await post("/tn/picks", { picks: [pick, pickAB] }); ok("picks POST", r.body.ok && r.body.added === 2, JSON.stringify(r.body));
r = await post("/tn/picks", { picks: [{ eventId: "x" }] }); ok("invalid pick refused (page then retries one by one)", r.status === 400 && r.body.ok === false);
r = await call("/tn/picks?since=" + (now - 864e5)); ok("picks GET rows {sig,status,actual,settled,p}", r.body.ok && r.body.rows.length === 2 && r.body.rows[0].status === "pending" && r.body.rows[0].p.signature && !("synced" in r.body.rows[0].p));
const rec = { eventId: "sr:match:21", start: now - 5 * 3600e3, at: now - 6 * 3600e3, markets: [{ k: "tg", line: 22.5, s1: 0.6 }], result: null };
r = await post("/tn/ledger", { rows: [rec] }); ok("ledger POST", r.body.ok && r.body.stored === 1);

/* ---- cron: ONE SportyBet request (a snapshot page); finals and history from Sportradar ---- */
/* the watch list as earlier runs would have left it: matches the snapshot listed, now started */
{ const S = await import("../worker/store.js"); const w = (id, t, cat, tn, h, a) => ({ t, cat, tn, tid: cat === "ITF" ? "sr:tournament:777" : "sr:tournament:9001", h, a, hid: "sr:competitor:" + id + "1", aid: "sr:competitor:" + id + "2" });
  await S.putJson(ENV, "watch.json", { m: {
    "sr:match:21": w(21, now - 5 * 3600e3, "Challenger", CH.tournament.name, "Alpha, Al", "Beta, Bo"),
    "sr:match:22": w(22, now - 65 * 60e3, "Challenger", CH.tournament.name, "Gamma, G", "Delta, D"),
    "sr:match:25": w(25, now - 5 * 3600e3, "ITF", "ITF M25 Test", "Itf, One", "Itf, Two"),
    "sr:match:26": w(26, now - 20 * 60e3, "Challenger", CH.tournament.name, "Early, E", "Start, S"),
    "sr:match:27": w(27, now - 3 * 86400e3, "Challenger", CH.tournament.name, "Old, O", "Gone, G") } }); }
const sb0 = sbCalls, gz0 = gismoCalls; const cr = await cronPass(ENV, ctx);
ok("run 1: ONE SportyBet request (a 100-row snapshot page), whole slate, complete", cr.log.job === "snapshot" && sbCalls === sb0 + 1 && listPages.join() === "100/1" && cr.log.snapshot.page === 1 && cr.log.snapshot.nPages === 1 && cr.log.snapshot.next === 1 && cr.log.snapshot.partial === false, JSON.stringify(cr.log));
ok("cron built the snapshot from one list request", cr.ok && cr.log.snapshot.ok && cr.log.snapshot.n === 2 && cr.log.snapshot.pages === 1 && byKind.pcUpcomingEvents === 1, JSON.stringify(cr.log.snapshot));
ok("SportyBet's results list is never read", !byKind.eventResultList);
ok("harvest: the snapshot's matches are added to the watch list", cr.log.harvest.added === 2, JSON.stringify(cr.log.harvest));
ok("harvest: asks Sportradar only for matches started over 1 h ago (21, 22, 25), drops 2-day-old ones", cr.log.harvest.asked === 3 && cr.log.harvest.finals === 2 && cr.log.harvest.watching === 4 && gismoCalls === gz0 + 3, JSON.stringify(cr.log.harvest));
ok("harvest stored one final (the ITF final is not allowed)", cr.log.harvest.newFinals === 1, JSON.stringify(cr.log.harvest));
const gz1 = gismoCalls, cr2 = await cronPass(ENV, ctx); ok("#1102 the second run asks Sportradar for nothing", gismoCalls === gz1, String(gismoCalls - gz1));
ok("run 2: snapshot fresh -> no SportyBet request; the in-play match is not asked again within 15 min", cr2.log.job === null && sbCalls === sb0 + 1 && cr2.log.harvest.asked === 0, JSON.stringify(cr2.log));
r = await call("/tn/picks"); const byS = Object.fromEntries(r.body.rows.map((x) => [x.sig, x]));
ok("cron settled OVER 22.5 on 28 games -> win", byS["sig-1"].status === "win" && byS["sig-1"].actual === 28 && byS["sig-1"].settled > 0);
ok("cron settled A -1.5 on +2 games -> win", byS["sig-2"].status === "win" && byS["sig-2"].actual === 2);
r = await call("/tn/ledger"); ok("cron settled the ledger row", r.body.rows[0].result && r.body.rows[0].result.sa === 2 && r.body.rows[0].result.sb === 1);

/* ---- app reads come from the snapshot ---- */
r = await call("/sporty/snapshot");
ok("snapshot served: 2 La Paz singles matches, packed v2", r.status === 200 && r.body.v === 2 && r.body.n === 2 && r.body.events.every((e) => e.L.length && e.M.tg && !e.M.mw && !e.M.fw), JSON.stringify(r.body).slice(0, 200));
ok("snapshot reports dropped ITF + doubles", r.body.skipped.itf === 2 && r.body.skipped.doubles === 1, JSON.stringify(r.body.skipped));
r = await call("/sporty/tournaments");
const tour = r.body.data[0];
ok("tournaments from snapshot: one league, exact name, match count", r.body.bizCode === 10000 && r.body.data.length === 1 && tour.name === "Challenger - ATP Challenger La Paz 2, Bolivia Men Singles" && tour.n === 2, JSON.stringify(r.body.data));
r = await call("/sporty/list?tids=" + encodeURIComponent(tour.id));
ok("list from snapshot: both fixtures in SportyBet shape", r.body.data.tournaments[0].events.length === 2 && r.body.data.tournaments[0].events[0].homeTeamName === "Fernandez, Bruno");
r = await call("/sporty/list?tids=sr:tournament:1"); ok("list: other tournament -> empty, not guessed", r.body.data.tournaments.length === 0);
r = await call("/sporty/event?id=sr:match:77651972");
ok("event from snapshot carries packed lines", r.body.bizCode === 10000 && r.body.data.tn && r.body.data.tn.M.tg && r.body.data.homeTeamName === "Fernandez, Bruno");
r = await call("/sporty/event?id=sr:match:1"); ok("event not in snapshot -> 404, nothing invented", r.status === 404 && r.body.error === "not_in_snapshot");
/* 100 predictions + an Auto Parlay scan: zero extra SportyBet requests */
const before = sbCalls;
const poor = []; for (let i = 0; i < 100; i++) for (const p of ["/sporty/snapshot", "/sporty/event?id=sr:match:77651972", "/sporty/tournaments", "/sporty/list?tids=" + encodeURIComponent(tour.id)]) { const q = await call(p), b = q.body || {}, n = b.events ? b.events.length : Array.isArray(b.data) ? b.data.length : b.data && b.data.tournaments ? b.data.tournaments[0].events.length : b.data && b.data.tn ? 1 : 0; if (q.status !== 200 || !n) poor.push(p + " " + q.status + " " + n); }
ok("#670 #739 each of the 400 reads is a good answer with something in it", !poor.length, poor.slice(0, 3).join());
ok("400 app reads (100 predictions + scans) -> 0 SportyBet requests", sbCalls === before, String(sbCalls - before));

/* ---- results from stored finals ---- */
r = await call("/sporty/results?start=" + (now - 864e5) + "&end=" + now + "&page=1");
const rs = r.body.data.tournaments.flatMap((t) => t.events);
ok("results from stored finals (no SportyBet call)", r.body.bizCode === 10000 && r.body.data.totalNum === 1 && rs[0].eventId === "sr:match:21" && rs[0].gameScore.join(",") === "6:4,3:6,6:3" && rs[0].matchStatus === "Ended" && sbCalls === before);
ok("results: bad window refused", (await call("/sporty/results?start=5&end=1")).status === 400);

/* ---- live scores: Sportradar match_info for the ids the page names; SportyBet never asked ---- */
const sbL = sbCalls;
r = await call("/sporty/live?ids=" + encodeURIComponent("sr:match:22,sr:match:23,sr:match:99,bad"));
const lv = r.body.data.tournaments.flatMap((t) => t.events);
ok("live: in-play row in the page's shape (status 1, set and game scores)", lv.find((e) => e.eventId === "sr:match:22" && e.status === 1 && e.setScore === "1:0" && e.gameScore.join() === "6:4,2:1"), JSON.stringify(lv).slice(0, 300));
ok("live: an ended match comes back as status 3; unknown ids are left out", lv.find((e) => e.eventId === "sr:match:23").status === 3 && lv.length === 2);
ok("live: no SportyBet request", sbCalls === sbL);
{ const r2 = await call("/sporty/live?ids=" + encodeURIComponent("sr:match:26,sr:match:27,sr:match:28")); const l2 = r2.body.data.tournaments.flatMap((t) => t.events);
  const ns = l2.find((e) => e.eventId === "sr:match:26"), dl = l2.find((e) => e.eventId === "sr:match:27");
  ok("live: 'Not started' is never in play: status 0 with the current scheduled start (moved kickoffs are followed)", ns && ns.status === 0 && ns.startTime === SRM[26]._dt.uts * 1000 && !ns.gameScore.length, JSON.stringify(l2).slice(0, 300));
  ok("live: 'Start delayed' is not in play either (status 0)", dl && dl.status === 0);
  const ab = l2.find((e) => e.eventId === "sr:match:28"); ok("live: 'About to start' (real reply 17 Dec, start moved) is status 0 with the new start", ab && ab.status === 0 && ab.startTime > Date.now() + 29 * 60e3, JSON.stringify(ab)); }
r = await call("/sporty/live"); ok("live without ids: empty, no request", r.body.bizCode === 10000 && r.body.data.tournaments.length === 0 && sbCalls === sbL);

/* ---- booking ---- */
const leg = (id, m, o, sp) => ({ eventId: id, marketId: m, outcomeId: o, specifier: sp });
r = await post("/sporty/book", { selections: [leg("sr:match:77651972", "189", "12", "total=22.5"), leg("77651970", "186", "5", "")] });
ok("booking: one POST, share code back", r.status === 200 && r.body.ok && r.body.data.shareCode === "TN7Q2X" && books.length === 1, JSON.stringify(r.body));
ok("booking: bare id gets sr:match: prefix, specifier kept", books[0].selections[1].eventId === "sr:match:77651970" && books[0].selections[0].specifier === "total=22.5");
r = await post("/sporty/book", { selections: [] }); ok("booking: empty refused", r.status === 400 && books.length === 1);
r = await post("/sporty/book", { selections: [leg("sr:match:1", "189", "12", "total=22.5"), leg("sr:match:1", "189", "13", "total=22.5")] }); ok("booking: both sides of one market refused", r.status === 400 && /duplicate/.test(r.body.error));
r = await post("/sporty/book", { selections: [leg("sr:match:1", "18x", "12", "")] }); ok("booking: malformed market refused", r.status === 400);
r = await post("/sporty/book", { selections: Array.from({ length: 51 }, (_, i) => leg("sr:match:" + (i + 1), "186", "4", "")) }); ok("booking: over 50 legs refused", r.status === 400);
r = await call("/sporty/book"); ok("booking: GET refused", r.status === 405);
bookReply = { bizCode: 4000, message: "Selection is suspended" };
r = await post("/sporty/book", { selections: [leg("sr:match:77651972", "186", "4", "")] }); ok("booking: SportyBet refusal -> reason, no code", r.status === 422 && !r.body.ok && r.body.reason === "market_suspended");
bookReply = null;
/* ---- settlement from Sportradar when no SportyBet final is stored ---- */
{ const B = await import("../worker/backend.js"); const sbS = sbCalls;
  await post("/tn/picks", { picks: [{ signature: "sig-sr", eventId: "sr:match:23", eventDate: now - 3 * 3600e3, marketKey: "tg", side: "OVER", line: 18.5, bo: 3 },
    { signature: "sig-bad", eventId: "sr:match:24", eventDate: now - 3 * 3600e3, marketKey: "tg", side: "OVER", line: 18.5, bo: 3 }] });
  const st = await B.settleStored(ENV); r = await call("/tn/picks"); const bs = Object.fromEntries(r.body.rows.map((x) => [x.sig, x]));
  ok("settled from Sportradar: 6-4 6-3 = 19 games, OVER 18.5 wins", bs["sig-sr"].status === "win" && bs["sig-sr"].actual === 19 && st.sportradar >= 1, JSON.stringify(bs["sig-sr"]) + JSON.stringify(st));
  ok("Sportradar reply that disagrees with itself (2:1 result, two sets) -> stays pending", bs["sig-bad"].status === "pending");
  ok("settlement never asks SportyBet", sbCalls === sbS); }
const LENV0 = Object.assign({}, ENV, { TN_ENGINE_PIN: "4321", TN_LOCK_KEY: "made-up-".repeat(5) });
r = await post("/sporty/book", { selections: [leg("sr:match:77651972", "186", "4", "")] }, {}, LENV0); ok("booking needs the PIN token when a PIN is set", r.status === 401 && r.body.error === "pin_required");

/* ---- rate limit: pause, stale copies, nothing invented ---- */
sbMode = "limited"; const nb = books.length;
r = await post("/sporty/book", { selections: [leg("sr:match:77651972", "186", "4", "")] });
ok("booking hit by a rate limit -> 429, gate paused", r.status === 429 && r.body.error === "rate_limited");
const lim = sbCalls;
r = await post("/sporty/book", { selections: [leg("sr:match:77651972", "186", "4", "")] });
ok("while paused: booking refused without touching SportyBet", r.status === 429 && sbCalls === lim && /paused/.test(r.body.reason));
const c2 = await cronPass(ENV, ctx);
ok("a booking pause: the cron run still works (snapshot fresh, no SportyBet request), old snapshot kept", c2.log.job === null && sbCalls === lim && (await call("/sporty/snapshot")).body.n === 2, JSON.stringify(c2.log));
{ const G = await import("../worker/gate.js"); const rr = await G.sbJson(ENV, "factsCenter/pcUpcomingEvents?x=1", { kind: "snapshot" }); ok("a refused read pauses the read lane", rr.error === "gate_limited"); }
{ const G = await import("../worker/gate.js"); const st = await G.gateStatus(ENV); const d = Object.values(st.days || {}).reduce((a, x) => ({ reads: a.reads + x.reads, books: a.books + x.books, limited: a.limited + x.limited }), { reads: 0, books: 0, limited: 0 }); /* #624: also when midnight falls in between */
  ok("gate keeps a per-day count of reads, bookings and rate limits, and the recent requests with their spacing", d && d.reads >= 1 && d.books >= 1 && d.limited >= 2 && Array.isArray(st.recent) && st.recent.length >= 3 && st.recent.some((x) => x.limited) && st.recent[st.recent.length - 1].afterMs >= 0, JSON.stringify(d)); }
const lim2 = sbCalls; const c2b = await cronPass(ENV, ctx);
ok("reads paused: the next run picks no job and sends nothing", sbCalls === lim2 && c2b.log.job === null && c2b.log.wait && c2b.log.wait.paused === true, JSON.stringify(c2b.log));
r = await call("/sporty/live?ids=sr:match:22");
ok("while SportyBet reads are paused: live scores still answer (Sportradar), no SportyBet request", r.status === 200 && r.body.data.tournaments.length === 1 && sbCalls === lim2);
r = await call("/tn/health");
ok("health shows the gate pause and the snapshot", r.body.ok && r.body.gate && r.body.gate.pausedUntil > Date.now() && r.body.snapshot && r.body.snapshot.n === 2 && r.body.snapshot.ageMs >= 0 && r.body.gateMode.startsWith("in-process"), JSON.stringify(r.body).slice(0, 300));
sbMode = "ok"; _resetLocalGate();

/* ---- gismo ---- */
r = await call("/sr/gismo/match_info/123"); const g1 = gismoCalls, r9 = await call("/sr/gismo/match_info/123"); ok("#1109 the kept answer is the same as the first one", r9.status === 200 && JSON.stringify(r9.body) === JSON.stringify(r.body) && r9.body.doc[0].data.ok === 1, JSON.stringify(r9.body));
ok("gismo pass-through cached", r.status === 200 && r.body.doc[0].event === "match_info" && gismoCalls === g1);
ok("gismo bad path refused", (await call("/sr/gismo/..%2Fx")).status === 400);

/* ---- history + ratings: names in either order, or competitor id ---- */
r = await call("/tn/history?name=" + encodeURIComponent("Alpha, Al"));
ok("history row for the player", r.body.ok && r.body.rows.length === 1 && r.body.rows[0].lg === "Challenger - ATP Challenger Test, Men Singles" && JSON.stringify(r.body.rows[0].s) === "[[6,4],[3,6],[6,3]]" && r.body.rows[0].bestOf === 3);
r = await call("/tn/history?name=" + encodeURIComponent("Al Alpha")); ok("history found with the name written the other way round", r.body.rows.length === 1);
r = await call("/tn/history?id=" + encodeURIComponent("sr:competitor:211") + "&name=" + encodeURIComponent("Someone Else")); ok("history found by competitor id", r.body.by === "id" && r.body.rows.length === 1);
ok("ITF final not in history", !(await call("/tn/history?name=" + encodeURIComponent("Itf, One"))).body.rows.length);
ok("live row not stored as a final", !(await call("/tn/history?name=" + encodeURIComponent("Gamma, G"))).body.rows.length);
r = await call("/tn/ratings?names=" + encodeURIComponent("Alpha, Al|Nobody, N"));
ok("ratings: known player has [rating, n], unknown absent", Array.isArray(r.body.rows["Alpha, Al"]) && r.body.rows["Alpha, Al"][1] === 1 && !r.body.rows["Nobody, N"] && Array.isArray(r.body.elo["Alpha, Al"]));
r = await call("/tn/ratings?names=" + encodeURIComponent("A. Alpha|B. Beta") + "&ids=" + encodeURIComponent("sr:competitor:211|sr:competitor:212"));
ok("ratings by competitor id when the names differ", Array.isArray(r.body.rows["A. Alpha"]) && Array.isArray(r.body.rows["B. Beta"]));
r = await call("/tn/cats"); ok("cats held back under 150 matches", r.body.ok && Object.keys(r.body.cats).length === 0 && r.body.minN === 150);
/* a settled pick keeps its bet and its result, whatever is sent later */
await post("/tn/picks", { picks: [pick] }); r = await call("/tn/picks"); ok("same bet re-posted keeps settlement", r.body.rows.find((x) => x.sig === "sig-1").status === "win");
await post("/tn/picks", { picks: [Object.assign({}, pick, { line: 30.5 })] }); r = await call("/tn/picks"); { const x = r.body.rows.find((y) => y.sig === "sig-1"); ok("#614 #1410 another line later never opens a settled pick", x.status === "win" && x.p.line === 22.5 && x.p.side === "OVER" && x.actual === 28, JSON.stringify(x)); }
r = await call("/tn/health"); ok("health shows the collector", r.body.ok && r.body.store && r.body.lastCollect > 0 && r.body.lastSnapshot > 0);
r = await post("/tn/cron", {}); ok("manual cron rate-limited", r.status === 429);
/* cadence: nothing due -> no request; 30 min later the snapshot again (one request) */
const k0 = Object.assign({}, byKind), sb1 = sbCalls; const c3 = await cronPass(ENV, ctx);
ok("next run with nothing due: no SportyBet request at all", c3.log.job === null && sbCalls === sb1, JSON.stringify(c3.log));
const realNow = Date.now; Date.now = () => realNow() + 30 * 60e3;
const c4 = await cronPass(ENV, ctx); Date.now = realNow; _resetLocalGate(); /* the gate stamped its next slot in the shifted clock */
ok("30 min later: the snapshot only, one 100-row request", c4.log.job === "snapshot" && c4.log.snapshot.ok && sbCalls === sb1 + 1 && listPages.filter((x) => x !== "null/null").join() === "100/1,100/1" && byKind.eventResultList === k0.eventResultList, JSON.stringify([c4.log.job, sbCalls - sb1, listPages, byKind]));
{ const B = await import("../worker/backend.js"), T = Date.UTC(2026, 11, 17, 17), M = 60e3;
  const one = { pageAt: { 1: T }, nPages: 1, partial: false }, two = { pageAt: { 1: T, 2: T + 10 * M }, nPages: 2, partial: false };
  ok("schedule: no snapshot / partial snapshot -> snapshot", B.pickJob({}, null, T) === "snapshot" && B.pickJob({}, { pageAt: { 1: T }, nPages: 2, partial: true }, T + M) === "snapshot");
  ok("schedule: 1 page -> refreshed every 30 min", B.pickJob({}, one, T + 25 * M, 10 * M) === null && B.pickJob({}, one, T + 30 * M, 10 * M) === "snapshot");
  ok("schedule: 2 pages -> each page refreshed every 30 min", B.pickJob({}, two, T + 25 * M, 10 * M) === null && B.pickJob({}, two, T + 30 * M, 10 * M) === "snapshot");
  ok("slot: 5 min, or the gate's spacing rounded up to whole runs", B.slotOf(10e3) === 5 * M && B.slotOf(6 * M) === 10 * M && B.slotOf(15 * M) === 15 * M);
  const watch = {}; const snapX = { events: [{ id: "sr:match:1", t: T - 2 * 3600e3, cat: "Challenger", tn: "X", h: "A, A", a: "B, B" }, { id: "sr:match:2", t: T + 3600e3, cat: "WTA", tn: "Y", h: "C, C", a: "D, D" }] };
  ok("watch: snapshot matches added once", B.watchAdd(watch, snapX, T) === 2 && B.watchAdd(watch, snapX, T) === 0);
  ok("watch: only started > 1 h ago is due", B.watchDue(watch, T, 15).map((x) => x[0]).join() === "sr:match:1");
  watch["sr:match:1"].c = T; ok("watch: re-asked no sooner than 15 min", B.watchDue(watch, T + 10 * M, 15).length === 0 && B.watchDue(watch, T + 15 * M, 15).length === 1);
  const R = await import("../worker/results.js"); const tt = B.harvestTournament(watch["sr:match:1"], "sr:match:1", { st: "Ended", ss: "2:0", g: [[6, 3], [7, 6]] });
  const row = R.compactEvent(tt.events[0], tt); ok("harvest row -> a stored final with category, tournament and sets", R.finalOf(row) && row.cat === "Challenger" && row.tn === "X" && row.h === "A, A" && R.finalOf(row).total === 22, JSON.stringify(row)); }

/* fast predict store */
{ const nowF = Date.now(); const snap = (id, extra) => Object.assign({ v: 1, id: "sr:match:" + id, at: nowF - 60e3, start: nowF + 3600e3, lg: "x", A: "Alpha, Al", B: "Beta, Bo", nA: 10, nB: 9, inputs: { aGWon: "6,6" } }, extra || {});
  let r = await post("/tn/fast", { snaps: [snap(1), snap(2, { start: nowF - 60e3 }), snap(3, { at: nowF - 7 * 3600e3 }), snap(4, { id: "bad" }), snap(5, { inputs: { x: "y".repeat(30000) } })] });
  ok("fast: saves a valid snapshot, refuses started / bad id / oversized", r.body.ok && r.body.saved === 1 && r.body.refused === 4, JSON.stringify(r.body));
  r = await call("/tn/fast?id=sr:match:1"); const ix = await call("/tn/fast"); ok("fast: GET ?id returns that match; the index lists live matches only", r.body.ok && r.body.n === 1 && r.body.rows["sr:match:1"].nA === 10 && ix.body.n === 1 && ix.body.rows["sr:match:1"].at > 0 && !ix.body.rows["sr:match:1"].inputs, JSON.stringify(r.body).slice(0, 200));
  r = await post("/tn/fast", { snaps: [snap(1, { at: nowF - 120e3, nA: 3 })] }); const r2 = await call("/tn/fast?id=sr:match:1"); ok("fast: an older save never replaces a newer one", r.body.saved === 0 && r2.body.rows["sr:match:1"].nA === 10);
  const B = await import("../worker/backend.js"); const rows = { a: { at: nowF - 7 * 3600e3, start: nowF + 1 }, b: { at: nowF, start: nowF - 1 }, c: { at: nowF, start: nowF + 1 } }; B.fastPrune(rows, nowF); ok("fast: prune drops expired and started", Object.keys(rows).join() === "c"); }

/* PIN lock (ENGINE-LOCK-V3, the basketball lock): every route needs the token once TN_ENGINE_PIN is set */
const LENV = Object.assign({}, ENV, { TN_ENGINE_PIN: "4321", TN_LOCK_KEY: "made-up-".repeat(5) });
const lcall = (p, opt) => W.fetch(new Request("https://w.test" + p, opt), LENV, ctx).then(async (x) => ({ status: x.status, body: await x.json() }));
const unl = (pin) => lcall("/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "9.9.9." + pin.length }, body: JSON.stringify({ pin }) });
r = await call("/lock/v1/check"); ok("no PIN set -> no lock", r.body.ok && r.body.configured === false);
r = await call("/tn/picks"); ok("no PIN set -> reads open", r.status === 200);
r = await lcall("/lock/v1/check"); ok("PIN set -> configured, no valid token", r.body.configured === true && r.body.valid === false);
r = await lcall("/tn/picks"); ok("PIN set -> reads refused without the token", r.status === 401 && r.body.error === "pin_required");
r = await lcall("/health"); ok("bare /health stays open (build only)", r.status === 200);
r = await unl("0000"); ok("wrong PIN refused with tries left", r.status === 403 && r.body.wrong && r.body.triesLeft === 4);
r = await unl("4321"); const tok = r.body.token; ok("right PIN -> 12 h token", r.body.ok && /^v3\.\d+\.[0-9a-f]{64}$/.test(tok) && Math.abs(r.body.exp - Date.now() - 12 * 3600e3) < 5000);
r = await lcall("/tn/picks?lk=" + encodeURIComponent(tok)); ok("read with lk= token", r.status === 200 && r.body.ok);
r = await lcall("/tn/picks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ picks: [pick] }) }); ok("write without token refused", r.status === 401);
r = await lcall("/tn/picks?lk=" + encodeURIComponent(tok), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ picks: [pick] }) }); ok("write with token accepted", r.status === 200 && r.body.ok);
r = await lcall("/sporty/book", { method: "POST", headers: { "Content-Type": "application/json", "X-Engine-Proxy-Token": tok }, body: JSON.stringify({ selections: [leg("sr:match:77651972", "186", "4", "")] }) }); ok("booking with the token header accepted", r.status === 200 && r.body.ok);
r = await lcall("/lock/v1/check?token=" + encodeURIComponent(tok)); ok("token check", r.body.valid === true);
r = await W.fetch(new Request("https://w.test/tn/picks?lk=" + encodeURIComponent(tok)), Object.assign({}, LENV, { TN_ENGINE_PIN: "9999" }), ctx); ok("changing the PIN signs every device out", r.status === 401);
r = await lcall("/tn/picks?lk=" + encodeURIComponent(tok.replace(/.$/, (c) => (c === "0" ? "1" : "0")))); ok("a forged token is refused", r.status === 401);
for (let i = 0; i < 4; i++) await lcall("/lock/v1/unlock", { method: "POST", headers: { "CF-Connecting-IP": "7.7.7.7" }, body: JSON.stringify({ pin: "1111" }) });
r = await lcall("/lock/v1/unlock", { method: "POST", headers: { "CF-Connecting-IP": "7.7.7.7" }, body: JSON.stringify({ pin: "1111" }) }); ok("after 4 wrong PINs the next one waits", r.status === 403 && r.body.retryInMs > 0);
r = await lcall("/lock/v1/unlock", { method: "POST", headers: { "CF-Connecting-IP": "7.7.7.7" }, body: JSON.stringify({ pin: "4321" }) }); ok("even the right PIN waits during the pause", r.status === 429);
r = await call("/tn/picks", { method: "GET" }, { CLOUDBET_API_KEY: "TESTKEY" }); ok("no R2 binding -> 503 no_store", r.status === 503 && r.body.error === "no_store");

/* nothing grows forever: old finished-match files and long-inactive players are deleted */
{ const B = await import("../worker/backend.js"), S = await import("../worker/store.js"), now = Date.UTC(2026, 11, 17, 12), D = 864e5;
  const day = (n) => new Date(now - n * D).toISOString().slice(0, 10);
  ok("keep: finals older than 730 days are picked for deletion", JSON.stringify(B.oldFinalsKeys(["finals/" + day(800) + ".json", "finals/" + day(731) + ".json", "finals/" + day(729) + ".json", "finals/" + day(1) + ".json", "derived.json"], now)) === JSON.stringify(["finals/" + day(800) + ".json", "finals/" + day(731) + ".json"]));
  const p = { old: [{ t: now - 400 * D }, { t: now - 380 * D }], recent: [{ t: now - 400 * D }, { t: now - 3 * D }], empty: [] };
  ok("keep: a player inactive for over a year is dropped", B.prunePlayers(p, now) === 2 && Object.keys(p).join() === "recent");
  const real = (n) => new Date(Date.now() - n * D).toISOString().slice(0, 10); /* #1689: the pass looks at the clock of today */ await S.putJson(ENV, "finals/" + real(800) + ".json", { day: real(800), rows: {} }); await S.putJson(ENV, "finals/" + real(2) + ".json", { day: real(2), rows: {} });
  await B.rebuildDerived(ENV); const left = await S.list(ENV, "finals/" + real(800)); const kept = await S.list(ENV, "finals/" + real(2));
  ok("keep: the 2-hourly rebuild deletes old finals files and keeps recent ones", left.length === 0 && kept.length === 1); }

/* picks and ledger in day files: a legacy single file moves over once, days are read by range, old days are deleted */
{ const B = await import("../worker/backend.js"), S = await import("../worker/store.js"), SH = await import("../worker/shards.js"), D = 864e5, t0 = Date.now();
  await S.putJson(ENV, "picks.json", { rows: { old1: { sig: "old1", status: "pending", p: { signature: "old1", eventId: "sr:match:5", eventDate: t0 - 2 * D }, at: 1 }, old2: { sig: "old2", status: "win", p: { signature: "old2", eventId: "sr:match:6", eventDate: t0 - 1 * D }, at: 1 } } });
  await S.putJson(ENV, "ledger.json", { rows: { "sr:match:5": { eventId: "sr:match:5", start: t0 - 2 * D, at: 1, markets: [], result: null } } });
  const had = new Set(await S.list(ENV, "picks/")), mg = await B.migrateStores(ENV);
  const gone = (await S.list(ENV, "picks.json")).length + (await S.list(ENV, "ledger.json")).length;
  const files = await S.list(ENV, "picks/");
  ok("shards: legacy picks.json / ledger.json moved into day files and deleted", mg.picks === 2 && mg.ledger === 1 && gone === 0 && files.length >= 2, JSON.stringify({ mg, gone, files }));
  { const at = async (n) => Object.keys(((await S.getJson(ENV, "picks/" + new Date(t0 - n * D).toISOString().slice(0, 10) + ".json", null)).value || { rows: {} }).rows).filter((x) => /^old/.test(x)), f2 = [await at(2), await at(1), await at(0)]; ok("#2384 each old pick stands in the file of its own day and nowhere else", JSON.stringify(f2) === JSON.stringify([["old1"], ["old2"], []]) && files.filter((k) => !had.has(k)).every((k) => [1, 2].some((n) => k.includes(new Date(t0 - n * D).toISOString().slice(0, 10)))), JSON.stringify([f2, files.filter((k) => !had.has(k))])); }
  let r = await call("/tn/picks?since=" + (t0 - 3 * D)); ok("shards: GET reads the day files", r.body.rows.some((x) => x.sig === "old1") && r.body.rows.some((x) => x.sig === "old2"));
  r = await call("/tn/picks?since=" + (t0 - 1.5 * D)); ok("shards: since limits the rows", !r.body.rows.some((x) => x.sig === "old1") && r.body.rows.some((x) => x.sig === "old2"));
  r = await call("/tn/ledger?since=" + (t0 - 3 * D)); ok("shards: ledger day files readable", r.body.rows.some((x) => x.eventId === "sr:match:5"));
  await S.putJson(ENV, "picks/" + new Date(t0 - 200 * D).toISOString().slice(0, 10) + ".json", { rows: { z: { sig: "z", p: { eventDate: t0 - 200 * D } } } });
  const n = await SH.pruneShards(ENV, "picks", 120, t0);
  ok("shards: day files older than the keep window are deleted", n === 1 && !(await S.list(ENV, "picks/" + new Date(t0 - 200 * D).toISOString().slice(0, 10))).length); }

/* removed markets (Match Winner, 1st Set Winner, Total Sets, Winner & Total): refused on POST, hidden on GET, purged once */
{ const B = await import("../worker/backend.js"), S = await import("../worker/store.js"), D = 864e5, t0 = Date.now(), day = new Date(t0 - D).toISOString().slice(0, 10);
  const pk = (sig, k) => ({ signature: sig, eventId: "sr:match:77", eventDate: t0 - D, marketKey: k, side: "A", line: k === "mw" || k === "fw" ? null : -1.5, bo: 3 });
  let r = await post("/tn/picks", { picks: [pk("w-mw", "mw"), pk("w-gh", "gh"), pk("w-fw", "fw")] });
  ok("removed: winner picks are refused, the rest stored", r.body.ok && r.body.added === 1 && r.body.dropped === 2, JSON.stringify(r.body));
  await S.update(ENV, "picks/" + day + ".json", { rows: {} }, (v) => { v.rows["old-mw"] = { sig: "old-mw", status: "loss", p: pk("old-mw", "mw"), at: 1 }; v.rows["old-wt"] = { sig: "old-wt", status: "win", p: pk("old-wt", "wt"), at: 1 }; });
  await S.update(ENV, "ledger/" + day + ".json", { rows: {} }, (v) => { v.rows["sr:match:77"] = { eventId: "sr:match:77", start: t0 - D, at: 1, markets: [{ k: "mw", s1: 0.6 }, { k: "tg", line: 22.5, s1: 0.5 }], windows: { 10: [{ k: "mw", s1: 0.6 }, { k: "fw", s1: 0.55 }, { k: "tg", s1: 0.5 }] }, result: null }; });
  r = await call("/tn/picks?since=" + (t0 - 3 * D)); ok("removed: GET never serves them", r.body.rows.some((x) => x.sig === "w-gh") && !r.body.rows.some((x) => ["mw", "fw", "ts", "wt"].includes(x.p.marketKey)));
  r = await call("/tn/ledger?since=" + (t0 - 3 * D)); const lr = r.body.rows.find((x) => x.eventId === "sr:match:77");
  ok("#1719 removed: ledger GET strips them", lr && lr.markets.length === 1 && lr.markets[0].k === "tg" && lr.windows["10"].map((x) => x.k).join() === "tg", JSON.stringify(lr));
  const pg = await B.purgeRemovedMarkets(ENV);
  const raw = (await S.getJson(ENV, "picks/" + day + ".json", null)).value.rows, rawL = (await S.getJson(ENV, "ledger/" + day + ".json", null)).value.rows["sr:match:77"];
  ok("removed: one-time purge deletes stored winner picks and strips the ledger", !raw["old-mw"] && !raw["old-wt"] && raw["w-gh"] && rawL.markets.length === 1 && rawL.markets[0].k === "tg" && rawL.windows["10"].map((x) => x.k).join() === "tg" && pg.picks.removed >= 2, JSON.stringify(pg));
  const again = await B.purgeRemovedMarkets(ENV); ok("removed: a second purge changes nothing", again.picks.removed === 0 && again.picks.files === 0 && again.ledger.files === 0, JSON.stringify(again)); }

/* serve / return statistics: parsed from the real match_detailsextended reply, fetched once, then served from R2 */
{ const SV = await import("../worker/serve.js"); const real = JSON.parse(readFileSync(new URL("./fixtures/sr-match-detailsextended-77653320.json", import.meta.url), "utf8")).doc[0].data;
  const c = SV.parseDetails(real);
  ok("serve: real reply parsed (home 49/78 on serve, 52/108 on return, 53/78 first serves in, 37/53 and 12/25 won, 9/12 holds)", JSON.stringify(c.h) === JSON.stringify([49, 78, 52, 108, 53, 78, 37, 53, 12, 25, 9, 12]) && JSON.stringify(c.a) === JSON.stringify([56, 108, 29, 78, 58, 108, 39, 58, 17, 50, 7, 13]), JSON.stringify(c));
  ok("serve: unreadable figures stay null, never 0", JSON.stringify(SV.wonOf("x")) === "[null,null]" && SV.parseDetails({ values: {} }) === null);
  { /* the reply also holds the numbers of each set, under other names: they are never taken for the whole match */
    const at = { 141: 0, 1410: 2, 1189: 4, 137: 6, 138: 8, 145: 10 }, odd = []; for (const [id, i] of Object.entries(at)) { const x = JSON.parse(JSON.stringify(real)); x.values[id].value.home = null; const y = SV.parseDetails(x), want = (l) => JSON.stringify(l.map((v, j) => (j === i || j === i + 1 ? null : v))); if (!y || JSON.stringify(y.h) !== want(c.h) || JSON.stringify(y.a) !== JSON.stringify(c.a)) odd.push([id, y]); }
    ok("#2416 a number that is missing stays missing: the numbers of the sets do not take its place, and the others stay", Object.keys(real.values).length > 25 && !odd.length, JSON.stringify(odd).slice(0, 400)); }
  const t = Date.now() - 2 * 864e5; globalThis.__mdeCalls = 0;
  let r = await call("/tn/serve?ids=77653320@" + t); const first = globalThis.__mdeCalls;
  let r2 = await call("/tn/serve?ids=sr:match:77653320@" + t);
  ok("serve: fetched once from Sportradar, then served from storage", r.body.ok && r.body.rows["77653320"].h[0] === 49 && first === 1 && globalThis.__mdeCalls === 1 && r2.body.rows["77653320"].a[0] === 56, JSON.stringify(r.body).slice(0, 200));
  const g8 = globalThis.__mdeCalls, z8 = gismoCalls; r = await call("/tn/serve?ids=77653320@" + Date.now()); ok("#1692 serve: a match that may not be finished is not fetched", r.body.rows["77653320"].later === 1 && globalThis.__mdeCalls === g8 && gismoCalls === z8, String(globalThis.__mdeCalls - g8));
  globalThis.__miGround = 0; const ft = Date.now() + 3600e3;
  r = await call("/tn/serve?ids=77653320@" + t + "&fixture=sr:match:88800001@" + ft); r2 = await call("/tn/serve?fixture=88800001@" + ft);
  ok("serve: the court of the upcoming match is read once from Sportradar match_info and kept", r.body.ground && r.body.ground.g === "Hardcourt outdoor" && r2.body.ground.main === "Hardcourt" && globalThis.__miGround === 1, JSON.stringify(r2.body));
  r = await call("/tn/serve?ids=bad"); ok("serve: no usable ids is a 400", r.status === 400); }

/* /tn/pool (audit issues 2 + 3): pool stored as sent, ratings served from the pool shards, categories from the pool */
{ const rowsBody = JSON.stringify({ rows: [{ id: "sr:match:1", t: Date.now() - 864e5, cat: "ATP", tn: "x men", h: "Pool, Anna", a: "Test, Bob", g: [[6, 4], [6, 4]], st: "Ended", ss: "2:0" }] });
  let r = await call("/tn/pool?part=rows", { method: "POST", headers: { "Content-Type": "application/json" }, body: rowsBody });
  const g = await W.fetch(new Request("https://w.test/tn/pool"), ENV, ctx); const gt = await g.text();
  ok("pool: rows stored exactly as sent and read back unparsed", r.body.ok && gt === rowsBody, gt.slice(0, 80));
  r = await call("/tn/pool?part=rows", { method: "POST", body: "not a pool" }); ok("pool: anything that is not a pool is refused", r.status === 400); { const g3 = await (await W.fetch(new Request("https://w.test/tn/pool"), ENV, ctx)).text(); ok("#1693 and what was refused did not touch the stored pool", g3 === rowsBody, g3.slice(0, 60)); }
  const cat = { n: 400, avgTotal: 22.2, p3: 0.33, mtb: 0, src: "Sportradar pool" };
  r = await post("/tn/pool?part=derived", { ratings: { "anna pool": [0.31, 42], "bob test": [-0.12, 37] }, elo: { "anna pool": [1612.4, 42] }, ids: { "sr:competitor:555": "anna pool" }, cats: { ATP: cat, Challenger: cat, WTA: cat, "WTA 125K": cat, "UTR Men": cat, Tiny: Object.assign({}, cat, { n: 20 }) }, matches: 2, from: "2026-01-01" });
  ok("pool: derived stored in 32 rating shards", r.body.ok && r.body.players === 2 && r.body.cats === 6, JSON.stringify(r.body));
  r = await call("/tn/ratings?names=" + encodeURIComponent("Whatever Name|Test, Bob|Nobody") + "&ids=" + encodeURIComponent("sr:competitor:555||"));
  ok("ratings: the competitor id finds the pool rating, the name finds the other, an unknown player gets none", JSON.stringify(r.body.rows) === JSON.stringify({ "Whatever Name": [0.31, 42], "Test, Bob": [-0.12, 37] }) && r.body.elo["Whatever Name"][0] === 1612.4 && /Sportradar pool/.test(r.body.basis), JSON.stringify(r.body));
  r = await call("/tn/cats"); ok("cats: served from the pool, categories under 150 matches held back", r.body.source === "Sportradar pool" && Object.keys(r.body.cats).length === 5 && r.body.held === 1, JSON.stringify(r.body).slice(0, 200)); }

/* upgrades 3-5: surface Elo in the rating shards, the fatigue fit and the backtest constants in pool-meta, all on /tn/ratings */
{ let r = await post("/tn/pool?part=derived", { ratings: { "anna pool": [0.31, 42] }, elo: { "anna pool": [1612.4, 42] }, eloS: { "anna pool": [1600, 20, 1650.5, 22, 1350, 0], "bad row": [1, 2] }, fatigue: { n: 400, g: { b: -0.2, se: 0.05, use: true }, m: { b: 0.1, se: 0.2, use: false } }, ids: {}, cats: {}, matches: 1, from: "2026-01-01" });
  ok("pool: derived with surface Elo and fatigue stored", r.body.ok, JSON.stringify(r.body));
  r = await post("/tn/pool?part=params", { tau: 0.5, n0: 8, h2hK: 16, gain: 0.05, se: 0.01, n: 300 });
  ok("params: no script writes the formula's constants any more", r.status === 400 && r.body.error === "part_required", JSON.stringify(r.body));
  r = await call("/tn/ratings?names=" + encodeURIComponent("Pool, Anna"));
  ok("ratings: surface Elo and fatigue fit come with the ratings (one request)", JSON.stringify(r.body.eloS) === JSON.stringify({ "Pool, Anna": [1600, 20, 1650.5, 22, 1350, 0] }) && r.body.fatigue && r.body.fatigue.g.use === true && r.body.fatigue.m.use === false, JSON.stringify(r.body).slice(0, 400)); }

{ const B2 = await import("../worker/backend.js"); const mk = (sig, auto, side, line, at) => ({ sig, p: { signature: sig, eventId: "sr:match:9", marketKey: "tg", side, line, auto, createdAt: at } });
  const out = B2.dedupeSameBet([mk("auto|sr:match:9|tg", true, "OVER", 21.5, 100), mk("sr:match:9|tg", false, "OVER", 21.5, 200), mk("x2", false, "OVER", 22.5, 300), mk("x3", false, "UNDER", 21.5, 400)]).map((x) => x.sig);
  ok("picks: your same prediction as the AUTO pick is served once (the AUTO one); a new line or side stays", JSON.stringify(out) === JSON.stringify(["auto|sr:match:9|tg", "x2", "x3"]), JSON.stringify(out)); }
/* ---- the page's small downloads, saved predictions and the settle rotation ---- */
{ const B3 = await import("../worker/backend.js"), DAY = 864e5, H = 3600e3, now = Date.now();
  const store = new Map(); const env = { BRAIN_BUCKET: { get: async (k) => store.has(k) ? { text: async () => store.get(k), json: async () => JSON.parse(store.get(k)), etag: "e", httpEtag: "e" } : null, put: async (k, v) => { store.set(k, String(v)); return { etag: "e" }; }, delete: async (k) => { store.delete(k); }, list: async ({ prefix }) => ({ objects: [...store.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })), truncated: false }) } };
  const json = (b, status) => new Response(JSON.stringify(b), { status: status || 200 });
  const get = async (p, init) => { const u = new URL("https://w.test" + p); const r = await B3.backendRoute(new Request(u, init), u, env, { waitUntil() {} }, json); if (r.status !== 200) { ok("#2382 " + p + " answers 200", false, String(r.status)); } return r.json(); };
  const day = (t) => new Date(t).toISOString().slice(0, 10), put = (kind, t, key, v) => { const k = "tennis/v2/" + kind + "/" + day(t) + ".json", c = JSON.parse(store.get(k) || '{"rows":{}}'); c.rows[key] = v; store.set(k, JSON.stringify(c)); };
  const led = (id, start, o) => put("ledger", start, id, Object.assign({ eventId: id, start, at: now - 5 * DAY, league: "L", markets: [] }, o));
  const fin = { b: "x", lg: "l", m: "hard", p: 0, r: [{ k: "tg", ln: 20.5 }] };
  led("sr:match:1", now + 5 * H, { rx: now - H, fin }); led("sr:match:2", now - 2 * DAY, { rx: now - 2 * DAY, resAt: now - H, result: { sets: [[6, 1], [6, 1]] }, fin }); led("sr:match:3", now - 2 * DAY, { rx: now - 2 * DAY });
  const ids = (j) => j.rows.map((x) => x.eventId || x.id || x.sig).sort().join();
  const all = await get("/tn/ledger?since=" + (now - 45 * DAY)), newer = await get("/tn/ledger?since=" + (now - 45 * DAY) + "&after=" + (now - 3 * H));
  ok("ledger: the whole range on request", ids(all) === "sr:match:1,sr:match:2,sr:match:3", ids(all));
  ok("ledger ?after: only rows stored or settled since", ids(newer) === "sr:match:1,sr:match:2", ids(newer));
  ok("ledger rows travel without the saved-prediction copy", all.rows.every((x) => !("fin" in x) && !("rx" in x)));
  const pr = await get("/tn/predictions");
  ok("saved predictions: only matches that have not started", pr.ok && ids(pr) === "sr:match:1" && pr.rows[0].t === now + 5 * H && pr.rows[0].r.length === 1, JSON.stringify(pr));
  const pk = (sig, t, o) => put("picks", t, sig, Object.assign({ sig, status: "pending", at: now - 5 * DAY, p: { signature: sig, eventId: "sr:match:" + sig, eventDate: t, marketKey: "tg", side: "OVER", line: 20.5, odds: 1.9, marketPrice: 1.9 } }, o));
  pk("91", now - 8 * DAY); pk("92", now - 2 * DAY, { status: "win", settled: now - H }); pk("93", now + H, { at: now - 5 * DAY });
  const P = await get("/tn/picks?since=" + (now - 100 * DAY)), P2 = await get("/tn/picks?since=" + (now - 100 * DAY) + "&after=" + (now - 3 * H));
  ok("picks: a pick with no result a week after its match is not served", ids(P) === "92,93", ids(P));
  ok("picks ?after: only what was stored or settled since", ids(P2) === "92", ids(P2));
  ok("picks are served without prices", P.rows.every((x) => !Object.keys(x.p).some((k) => /odds|price/i.test(k))), JSON.stringify(P.rows[0]));
  store.set("tennis/v2/sb/snapshot.json", JSON.stringify({ ok: true, v: 2, at: now - H, n: 0, events: [] }));
  const s1 = await get("/sporty/snapshot"), s2 = await get("/sporty/snapshot?have=" + s1.at), s3 = await get("/sporty/snapshot?have=" + (s1.at - 1));
  ok("line list ?have: a few bytes when nothing is newer, the list otherwise", Array.isArray(s1.events) && s2.same === true && !s2.events && Array.isArray(s3.events), JSON.stringify([s1.at, s2, s3.at]));
  /* 30 matches that never get a final must not use up the look-ups of the newer ones */
  const due = new Map(); for (let i = 0; i < 30; i++) due.set("dead" + i, now - 3 * DAY + i); for (let i = 0; i < 5; i++) due.set("new" + i, now - H);
  let checks = {}; const t1 = B3.settleTurn(due, checks, now, 15); t1.forEach((id) => { checks[id] = now; });
  const t2 = B3.settleTurn(due, checks, now + 10 * 60e3, 15); t2.forEach((id) => { checks[id] = now + 10 * 60e3; });
  const t3 = B3.settleTurn(due, checks, now + 20 * 60e3, 15);
  ok("settle: at most 15 look-ups a pass, never the same ones twice in a row", t1.size === 15 && t2.size === 15 && ![...t2].some((x) => t1.has(x)));
  ok("settle: every match has had its turn after 3 passes", [...due.keys()].every((x) => t1.has(x) || t2.has(x) || t3.has(x)), String(t3.size));
  checks = {}; due.forEach((_t, id) => { checks[id] = now; }); const t4 = B3.settleTurn(due, checks, now + 10 * 60e3, 15);
  ok("settle: a match over a day old is asked again every 6 hours, a new one every pass", t4.size === 5 && [...t4].every((x) => x.startsWith("new")), [...t4].join()); }
/* a pick moves with the bookmaker's line until the start, or is NO PLAY (owner's order of 23 Dec 2026) */
{ const T = Date.now() + 2 * 3600e3, one = async (p) => { await post("/tn/picks", { picks: [p] }); return (await call("/tn/picks")).body.rows.find((x) => x.sig === p.signature); }, base = { signature: "auto|sr:match:777|tg", eventId: "sr:match:777", eventDate: T, marketKey: "tg", side: "OVER", line: 22.5, pick: "OVER 22.5", createdAt: T - 9e6, auto: true };
  await one(base); let x = await one(Object.assign({}, base, { line: 23.5, pick: "OVER 23.5", openLine: 22.5, movedAt: T - 5e6 })); ok("the pick stands on the new line and keeps its first one", x.p.line === 23.5 && x.p.openLine === 22.5 && x.status === "pending");
  x = await one(base); ok("an older copy from another phone does not take it back", x.p.line === 23.5);
  x = await one(Object.assign({}, base, { line: 23.5, openLine: 22.5, movedAt: T - 4e6, nowOff: true, nowLine: 26.5 })); ok("NO PLAY at 26.5", x.p.nowOff === true && x.p.nowLine === 26.5);
  x = await one(Object.assign({}, base, { line: 20.5, movedAt: T + 1 })); ok("no move after the start", x.p.nowOff === true && x.p.line === 23.5);
  x = await one(Object.assign({}, base, { signature: "auto|sr:match:778|tg", eventId: "sr:match:778", eventDate: Date.now() - 3600e3, movedAt: Date.now() - 2 * 3600e3, nowOff: true, nowLine: 26.5 })); ok("NO PLAY at the start: not handed out any more", !x); }
/* weak tests of the list, part 13 */
/* ---- what the checks above did not see ---- */
{ const j = JSON.stringify, same = (n, a, b) => ok(n, j(a) === j(b), j(a)), DAY = 864e5, H = 3600e3, now = Date.now(), B = await import("../worker/backend.js"), S = await import("../worker/store.js"), V = await import("../worker/serve.js");
  const world = () => { cstore.clear(); const m = new Map(); let n = 0; const Q = { get: async (k) => { const o = m.get(k); return o ? { etag: o.e, text: async () => o.b, json: async () => JSON.parse(o.b) } : null; }, put: async (k, b, o) => { const c = m.get(k); if (o && o.onlyIf && (o.onlyIf.etagDoesNotMatch === "*" && c || o.onlyIf.etagMatches && (!c || c.e !== o.onlyIf.etagMatches))) return null; const x = { b: b instanceof ArrayBuffer ? new TextDecoder().decode(b) : String(b), e: "e" + (++n) }; m.set(k, x); return { etag: x.e }; }, delete: async (k) => { [].concat(k).forEach((x) => m.delete(x)); }, list: async (o) => ({ objects: [...m.keys()].filter((k) => k.startsWith(o.prefix)).map((key) => ({ key })), truncated: false }) }; return { CLOUDBET_API_KEY: "TESTKEY", BRAIN_BUCKET: Q, m }; };
  const day = (t) => new Date(t).toISOString().slice(0, 10), noon = Date.parse(day(now) + "T12:00:00Z"), get = async (env, p, opt) => { const r = await call(p, opt, env); return Object.assign({ status: r.status }, r.body); }, send = (env, p, b) => get(env, p, { method: "POST", headers: { "Content-Type": "application/json" }, body: j(b) });
  /* the names, the list of markets, men and women, the averages */
  same("#885 the key of a name, letter by letter", ["Cerúndolo, Francisco", "Al Alpha", "Søren O'Neil-Łuk", ""].map(R.nameKey), ["cerundolo francisco", "al alpha", "luk neil o soren", ""]); { const N = Array.from({ length: 200 }, (_, i) => "Player" + i + ", X"), K = N.map(R.shardOf); ok("#885 different players, different keys, spread over the 32 files", new Set(N.map(R.nameKey)).size === 200 && new Set(K).size >= 30 && K.every((x) => /^([0-2]\d|3[01])$/.test(x)), String(new Set(K).size)); }
  same("#886 the seven markets by name", R.MARKET_KEYS, ["tg", "gh", "pa", "pb", "sh", "ft", "fh"]); same("#1259 men, women, or not known", [["ITF", "Billie Jean King Cup"], ["Davis Cup", ""], ["UTR", "Pro Series"], ["Boys", "x"], ["Girls", "x"], ["ITF", "M15 X"], ["ATP", "Paris"], ["", ""]].map((x) => R.genderOf(...x)), ["women", "men", "", "men", "women", "men", "men", ""]);
  { const bo5 = row([[6, 4], [4, 6], [7, 6], [3, 6], [7, 6]], "3:2", "Ended", { id: "b5" }), dbl = row([[7, 6], [7, 6]], "2:0", "Ended", { id: "d1", h: "Aa A / Bb B", a: "Cc C / Dd D" }), atp = [0, 1, 2, 3].map((i) => row([[7, 6], [7, 6]], "2:0", "Ended", { id: "t" + i, cat: "ATP" })), was = R.catStats(many).ITF, got = R.catStats([...many, bo5, dbl, ...atp]); same("#613 #1260 five-set matches, doubles and other tournaments change nothing", got.ITF, was); same("#1260 each kind of tournament has its own numbers", [Object.keys(got).sort(), got.ATP.n, got.ATP.avgTotal, got.ATP.p3, was.n], [["ATP", "ITF"], 4, 26, 0, 40]); }
  /* the ratings in numbers */
  { const one = R.fitRatings([row([[6, 2], [6, 4]], "2:0", "Ended", { id: "a", h: "Alpha, Al", a: "Beta, Bo" }), row([[6, 2], [6, 4]], "2:0", "Ended", { id: "b", h: "Al Alpha", a: "Gamma, G" })]), y = Math.log(12.5 / 6.5), a = y / 3, k = Object.keys(one).find((x) => /Alpha/.test(x)); ok("#1105 the size of a rating, worked out by hand, and two matches under one name", Math.abs(one[k][0] - a) < 2e-3 && one[k][1] === 2 && Math.abs(one["Beta, Bo"][0] - (a - y) / 4) < 2e-3 && one["Beta, Bo"][1] === 1, j([one, a])); }
  /* grading, both sides, both ways */
  { const g = (k, side, line, a) => R.gradeOf({ marketKey: k, side, line }, a); same("#2169 over, under, A and B: won, lost, pushed", [g("tg", "OVER", 22.5, 22), g("tg", "OVER", 22, 22), g("tg", "UNDER", 22.5, 22), g("tg", "UNDER", 22.5, 23), g("gh", "A", -2.5, 3), g("gh", "A", 2.5, -3), g("gh", "B", -2.5, 3), g("gh", "B", -2.5, 2), g("gh", "B", -2, 2)], ["loss", "push", "win", "loss", "win", "loss", "loss", "win", "push"]);
    const r5 = row([[6, 4], [3, 6], [6, 3], [6, 4]], "3:1"), s5 = (k, side, line) => { const x = R.settleFromRow({ marketKey: k, side, line, bo: 5 }, r5); return x && [x.status, x.actual, x.score]; }; same("#2301 a best of five that ended 3-1 is settled in every market", [s5("tg", "OVER", 37.5), s5("gh", "A", -4.5), s5("sh", "A", -1.5), s5("pa", "UNDER", 20.5), s5("pb", "OVER", 17), s5("ft", "OVER", 9.5), s5("fh", "B", -2.5)], [["win", 38, "21 - 17"], ["loss", 4, "21 - 17"], ["win", 2, "3 - 1"], ["loss", 21, "21 - 17"], ["push", 17, "21 - 17"], ["win", 10, "6 - 4"], ["win", 2, "6 - 4"]]); same("#2301 and not as a best of three", R.settleFromRow({ marketKey: "tg", side: "OVER", line: 37.5, bo: 3 }, r5), null);
    const cut = row([[6, 4], [4, 6], [8, 5]], "1:1", "Retired"), t = (o) => R.settleFromRow({ marketKey: "tg", side: "OVER", line: 24.5, bo: 3, cat: "ATP" }, cut, o).status; same("#1106 only whether a match tiebreak is possible is different: then the third set does not count", [t({ mtbPossible: () => true }), t({ mtbPossible: () => false }), t({ mtbPossible: R.mtbPossibleOf({ ATP: { mtb: 0.4 } }) }), t({ mtbPossible: R.mtbPossibleOf({ ATP: { mtb: 0 } }) })], ["void", "win", "void", "win"]); }
  /* picks: what is stored, what a settled pick keeps, which copy is served, which markets are gone */
  { const E = world(), P = (sig, o) => Object.assign({ signature: sig, eventId: "sr:match:77001", eventDate: now + 5 * H, marketKey: "tg", side: "OVER", line: 22.5, bo: 3, createdAt: now - H, synced: false }, o);
    await send(E, "/tn/picks", { picks: [P("one"), P("two", { eventId: "sr:match:77002", marketKey: "gh", side: "A", line: -1.5 })] }); let r = await get(E, "/tn/picks"); const by = Object.fromEntries(r.rows.map((x) => [x.sig, x])), clean = (p) => { const q = Object.assign({}, p); delete q.synced; return q; };
    same("#889 a stored pick, every field", ["one", "two"].map((k) => [by[k].sig, by[k].status, by[k].actual, by[k].settled, by[k].p]), [["one", "pending", null, 0, clean(P("one"))], ["two", "pending", null, 0, clean(P("two", { eventId: "sr:match:77002", marketKey: "gh", side: "A", line: -1.5 }))]]);
    const f = "picks/" + day(now + 5 * H) + ".json"; await S.update(E, f, { rows: {} }, (v) => { Object.assign(v.rows.one, { status: "win", actual: 28, settled: now }); }); for (const o of [{ side: "UNDER" }, { line: 30.5 }, { marketKey: "pa", line: 12.5 }]) await send(E, "/tn/picks", { picks: [P("one", o)] }); r = (await get(E, "/tn/picks")).rows.find((x) => x.sig === "one"); same("#1686 a settled pick keeps its side, its line and its market", [r.status, r.actual, r.p.side, r.p.line, r.p.marketKey], ["win", 28, "OVER", 22.5, "tg"]);
    const G = world(), gone = ["mw", "fw", "ts", "wt"].map((k) => P("g-" + k, { marketKey: k, side: k === "ts" ? "OVER" : "A" })); r = await send(G, "/tn/picks", { picks: [...gone, P("stay")] }); same("#1691 all four removed markets are left out of what comes in", [r.added, r.dropped, (await get(G, "/tn/picks")).rows.map((x) => x.sig)], [1, 4, ["stay"]]); await S.update(G, f, { rows: {} }, (v) => { gone.forEach((p) => { v.rows[p.signature] = { sig: p.signature, status: "win", p, at: 1 }; }); }); same("#1691 and none is handed out", (await get(G, "/tn/picks")).rows.map((x) => x.sig), ["stay"]); await B.purgeRemovedMarkets(G); same("#1691 and the clean-up takes all four away", Object.keys((await S.getJson(G, f, null)).value.rows), ["stay"]);
    const c = (sig, o, at) => ({ sig, p: Object.assign({ signature: sig, eventId: "m1", marketKey: "tg", side: "OVER", line: 21.5, createdAt: at }, o) }), d = (l) => B.dedupeSameBet(l).map((x) => x.sig); same("#1258 the same line in another match or another market is another bet", d([c("a", {}, 1), c("b", { eventId: "m2" }, 2), c("c", { marketKey: "pa" }, 3)]), ["a", "b", "c"]); same("#1696 #1998 of two copies the one made first is served, in whichever order they stand", [d([c("auto", { auto: true }, 100), c("mine", {}, 200)]), d([c("mine", {}, 200), c("auto", { auto: true }, 100)]), d([c("auto", { auto: true }, 200), c("mine", {}, 100)])], [["auto"], ["auto"], ["mine"]]);
    const Z = world(), d0 = noon - 3 * DAY; for (const [s, t] of [["early", d0 - 2 * H], ["late", d0 + 2 * H]]) await S.update(Z, "picks/" + day(d0) + ".json", { rows: {} }, (v) => { v.rows[s] = { sig: s, status: "win", settled: t, at: t, p: P(s, { eventDate: t, line: s === "early" ? 20.5 : 21.5 }) }; }); same("#1690 the start is looked at too, not only the day of the file", (await get(Z, "/tn/picks?since=" + d0)).rows.map((x) => x.sig), ["late"]); }
  /* booking: exactly what is sent, and nothing at all when it is refused */
  { _resetLocalGate(); sbMode = "ok"; const E = world(), n0 = books.length, s0 = sbCalls, L = (id, m, o, sp) => ({ eventId: id, marketId: m, outcomeId: o, specifier: sp }); await send(E, "/sporty/book", { selections: [L("sr:match:77651972", "189", "12", "total=22.5"), L("77651970", "187", "1714", "hcp=-3.5"), L("sr:match:77651971", "186", "5", null)] }); same("#1103 what goes to SportyBet, field by field", books.slice(n0), [{ selections: [L("sr:match:77651972", "189", "12", "total=22.5"), L("sr:match:77651970", "187", "1714", "hcp=-3.5"), L("sr:match:77651971", "186", "5", "")] }]);
    const n1 = books.length, s1 = sbCalls, no = [[{ selections: [] }, 400], [{ selections: [L("sr:match:1", "189", "12", "total=22.5"), L("1", "189", "13", "total=22.50")] }, 400], [{ selections: [L("sr:match:1", "18x", "12", "")] }, 400], [{ selections: Array.from({ length: 51 }, (_, i) => L("sr:match:" + (i + 1), "186", "4", "")) }, 400], [{}, 400], [null, 400], [{ selections: [null] }, 400]], got = []; for (const [b] of no) got.push((await send(E, "/sporty/book", b)).status); got.push((await get(E, "/sporty/book")).status, (await send(Object.assign({}, E, { TN_ENGINE_PIN: "4321", TN_LOCK_KEY: "made-up-".repeat(5) }), "/sporty/book", { selections: [L("sr:match:1", "186", "4", "")] })).status); same("#739 every refused booking is refused before anything is sent", [got, books.length - n1, sbCalls - s1, s1 - s0], [[...no.map((x) => x[1]), 405, 401], 0, 0, 1]); }
  /* the list of lines */
  { const E = world(), at = now - H, one = (id, line) => ({ id: "sr:match:" + id, t: now + 5 * H, h: "Home " + id, a: "Away " + id, cat: "ATP", tn: "Paris", tid: "sr:tournament:1", L: [["189", line - 1, 5000], ["189", line, 5000]], M: { tg: [1] } }), ev = [one(1, 22.5), one(2, 24.5)]; await S.putJson(E, "sb/snapshot.json", { ok: true, v: 2, at, n: 2, events: ev }); const a = await get(E, "/sporty/snapshot"), b = await get(E, "/sporty/snapshot?have=" + at), c = await get(E, "/sporty/snapshot?have=" + (at - 1)); same("#1108 the whole list, a few bytes when nothing is newer, the whole list for an older copy", [a.events, a.at, a.n, b, c.events, c.at, c.n], [ev, at, 2, { status: 200, ok: true, same: true, at }, ev, at, 2]);
    same("#1104 both matches, each once, under their own names", (await get(E, "/sporty/list?tids=sr:tournament:1")).data.tournaments[0].events.map((x) => [x.eventId, x.homeTeamName, x.awayTeamName]), [["sr:match:1", "Home 1", "Away 1"], ["sr:match:2", "Home 2", "Away 2"]]); const e2 = (await get(E, "/sporty/event?id=sr:match:2")).data; same("#1104 one match brings its own lines", [e2.eventId, e2.homeTeamName, e2.tn], ["sr:match:2", "Home 2", ev[1]]);
    cstore.clear(); const real = (await call("/sporty/snapshot")).body.events, two = (await call("/sporty/list?tids=" + encodeURIComponent(tour.id))).body.data.tournaments[0].events, src = LIST.data.tournaments.flatMap((t) => t.events); ok("#1104 the real list: two different matches, and the main total of each is a line SportyBet showed", new Set(real.map((x) => x.id)).size === 2 && new Set(two.map((x) => x.eventId)).size === 2 && real.every((x) => { const s = src.find((y) => y.eventId === x.id), l = x.L[x.M.tg[0]], m = s && s.markets.filter((y) => String(y.id) === "189").map((y) => Number(/total=([\d.]+)/.exec(y.specifier)[1])); return s && s.homeTeamName === x.h && l && m.some((v) => l.includes(v)); }), j(real.map((x) => [x.id, x.h, x.M.tg, x.L[x.M.tg[0]]]))); }
  /* live: without a match nothing is asked anywhere */
  { const g = gismoCalls, s = sbCalls; const r = await call("/sporty/live"), r2 = await call("/sporty/live?ids=bad,x"); same("#653 live without a match asks neither SportyBet nor Sportradar", [r.status, r2.status, gismoCalls - g, sbCalls - s], [200, 200, 0, 0]); }
  /* finals, history, ratings and averages from storage */
  { const E = world(), nm = (i) => "P" + String(i).padStart(3, "0"), T1 = noon - 2 * DAY, ev = (id, t, h, a, g, ss, cat, tn) => ({ eventId: "sr:match:" + id, estimateStartTime: t, status: 3, matchStatus: "Ended", setScore: ss, gameScore: g, homeTeamName: h, awayTeamName: a, homeTeamId: "sr:competitor:" + h, awayTeamId: "sr:competitor:" + a, sport: { category: { name: cat || "ATP", tournament: { id: "sr:tournament:5", name: tn || "Paris Men Singles" } } } });
    await S.putJson(E, "finals/" + day(T1) + ".json", { rows: Object.fromEntries([...Array(105).keys()].map((i) => { const r = R.compactEvent(ev(1000 + i, T1 + i * 1000, nm(i), nm(i + 200), ["6:4", "6:4"], "2:0"), {}); return [r.id, r]; }).concat([-1, 1].map((k) => { const r = R.compactEvent(ev(2000 + k, T1 + k * 3 * H, nm(400 + k), nm(500 + k), ["6:4", "6:4"], "2:0"), {}); return [r.id, r]; }))) }); const q = (p, a, b) => get(E, "/sporty/results?start=" + a + "&end=" + b + "&page=" + p), p1 = await q(1, T1, T1 + H), p2 = await q(2, T1, T1 + H), p3 = await q(3, T1, T1 + H), ids = (x) => x.data.tournaments.flatMap((t) => t.events).map((x) => Number(x.eventId.slice(9)));
    same("#1257 the results come a hundred at a time, only those of the asked hours", [ids(p1).length, ids(p1)[0], ids(p1)[99], ids(p2), ids(p3), p1.data.totalNum, p2.data.totalNum], [100, 1000, 1099, [1100, 1101, 1102, 1103, 1104], [], 105, 105]); same("#1257 more than eight days at once is refused, eight are not", [(await q(1, T1 - 8 * DAY - 1, T1)).status, (await q(1, T1 - 8 * DAY, T1)).status], [400, 200]);
    const F = world(), won = (id, t, h, a) => ev(id, t, h, a, ["6:2", "6:3"], "2:0"); await B.storeRows(F, [{ events: [won(1, noon - 5 * DAY, "Best", "Mid"), won(2, noon - 4 * DAY, "Mid", "Last"), won(3, noon - 3 * DAY, "Best", "Last"), ev(4, noon - 3 * DAY, "Lady", "Dame", ["6:4", "4:6", "6:3"], "2:1", "WTA", "Rome Women Singles")] }]); await B.rebuildDerived(F); const D = (await S.getJson(F, "derived.json", null)).value;
    ok("#774 the ratings that are built again: every player once, the winner above, the loser below", j(Object.keys(D.ratings).sort()) === j(["best", "dame", "lady", "last", "mid"]) && D.ratings.best[0] > 0.1 && Math.abs(D.ratings.mid[0]) < 0.05 && D.ratings.last[0] < -0.1 && D.ratings.best[1] === 2 && D.matches === 4 && D.days === 3, j(D)); same("#774 their numbers, averages and Elo too", [D.ids["sr:competitor:Best"], Object.keys(D.cats).sort(), D.cats.ATP.n, D.cats.ATP.avgTotal, D.cats.WTA.p3, D.elo.best[1], D.elo.best[0] > D.elo.mid[0] && D.elo.mid[0] > D.elo.last[0]], ["best", ["ATP", "WTA"], 3, 17, 1, 2, true]);
    const h = async (p) => (await get(F, "/tn/history?" + p)), a = await h("name=Best"), b = await h("id=sr:competitor:Best&name=Nobody"), c = await h("name=Dame"); same("#1110 the matches of the right player, by name and by number", [a.rows.map((x) => [x.id, x.h, x.a, x.s, x.lg, x.bestOf, x.gender]), b.by, b.rows, c.rows.map((x) => [x.id, x.h, x.a])], [[["sr:match:3", "Best", "Last", [[6, 2], [6, 3]], "ATP - Paris Men Singles", 3, "men"], ["sr:match:1", "Best", "Mid", [[6, 2], [6, 3]], "ATP - Paris Men Singles", 3, "men"]], "id", a.rows, [["sr:match:4", "Lady", "Dame"]]]);
    const rt2 = await get(F, "/tn/ratings?names=B.%20Est|L.%20Ast&ids=sr:competitor:Best|sr:competitor:Last"); ok("#653 ratings by number: the winner's is above nought, the loser's below", rt2.rows["B. Est"][0] === D.ratings.best[0] && rt2.rows["B. Est"][0] > 0 && rt2.rows["L. Ast"][0] === D.ratings.last[0] && rt2.rows["L. Ast"][0] < 0, j(rt2.rows)); }
  /* the ratings of the day: put up again, every number stays; a broken row goes */
  { const E = world(), cat = (n) => ({ n, avgTotal: 22.2, p3: 0.33, mtb: 0, src: "Sportradar pool" }), body = { ratings: { "anna pool": [0.31, 42], "bad row": [0.1, 9] }, elo: { "anna pool": [1612.4, 42], "bad row": [1500, 9] }, ids: { "sr:competitor:555": "anna pool" }, cats: { ATP: cat(400), WTA: cat(150), Tiny: cat(149) }, matches: 2, from: "2026-01-01" }; await send(E, "/tn/pool?part=derived", body); const ask = "/tn/ratings?names=" + encodeURIComponent("Pool, Anna|Row, Bad"), one = await get(E, ask);
    await send(E, "/tn/pool?part=derived", Object.assign({}, body, { eloS: { "anna pool": [1600, 20, 1650.5, 22, 1350, 0], "bad row": [1, 2] }, fatigue: { n: 400, g: { b: -0.2, se: 0.05, use: true }, m: { b: 0.1, se: 0.2, use: false } } })); const two = await get(E, ask); same("#1114 put up again with more in it: the ratings and Elo stay as they were", [two.rows, two.elo, one.rows], [{ "Pool, Anna": [0.31, 42], "Row, Bad": [0.1, 9] }, { "Pool, Anna": [1612.4, 42], "Row, Bad": [1500, 9] }, two.rows]); same("#1833 a row of surface numbers that is too short is left out", two.eloS, { "Pool, Anna": [1600, 20, 1650.5, 22, 1350, 0] }); same("#1695 the numbers for tired players come back as they were sent", two.fatigue, { n: 400, g: { b: -0.2, se: 0.05, use: true }, m: { b: 0.1, se: 0.2, use: false } });
    const c = await get(E, "/tn/cats"); same("#653 #1694 which kinds of tournament are served, and which is held back", [Object.keys(c.cats).sort(), c.cats.WTA, c.held], [["ATP", "WTA"], cat(150), 1]); }
  /* the numbers for a quick prediction */
  { const E = world(), sn = (o) => Object.assign({ v: 1, id: "sr:match:9", at: now - 6e4, start: now + H, lg: "x", A: "Alpha, Al", B: "Beta, Bo", nA: 10, nB: 9, inputs: { aGWon: "6,6", bGWon: "4,4" } }, o); await send(E, "/tn/fast", { snaps: [sn()] }); const a = await get(E, "/tn/fast?id=sr:match:9"); await send(E, "/tn/fast", { snaps: [sn({ at: now - 12e4, start: now + 2 * H, nA: 3, nB: 3, inputs: { aGWon: "0" } })] }); const b = await get(E, "/tn/fast?id=sr:match:9"); same("#1111 the saved numbers come back whole, and an older copy changes none", [a.rows, b.rows], [{ "sr:match:9": sn() }, { "sr:match:9": sn() }]); }
  /* saved predictions, through the door of the server */
  { const E = world(), fin = { b: "build", lg: "ATP - Paris", m: "3", p: 0.61, r: [{ k: "tg", ln: 20.5, s: "OVER" }, { k: "gh", ln: -2.5, s: "A" }] }, t = now + 5 * H, row9 = { eventId: "sr:match:9", start: t, at: now - H, league: "ATP - Paris", markets: [{ k: "tg", line: 20.5, s1: 0.6 }], fin }; const p = await send(E, "/tn/ledger", { rows: [row9] }), g = await get(E, "/tn/predictions"); same("#1261 #2383 a saved prediction, every field, asked for through the server itself", [p.stored, g.status, g.n, g.rows], [1, 200, 1, [Object.assign({}, fin, { id: "sr:match:9", t, at: now - H })]]);
    const l = await get(E, "/tn/ledger?after=" + (now - 3 * H)), l0 = await get(E, "/tn/ledger?after=" + (now + H)); same("#2383 what was asked for after a time reaches the server too", [l.rows.map((x) => x.eventId), l0.rows], [["sr:match:9"], []]); }
  /* limits to the day and to the minute */
  { const N = Date.UTC(2026, 11, 17, 12), k = (n) => "finals/" + day(N - n * DAY) + ".json"; same("#1113 a day file of exactly 730 days stays, 731 goes", B.oldFinalsKeys([k(729), k(730), k(731)], N), [k(731)]); const p = { a: [{ t: N - 365 * DAY }], b: [{ t: N - 365 * DAY - 1 }] }; same("#1113 a player seen exactly 365 days ago stays, a moment longer goes", [B.prunePlayers(p, N), Object.keys(p)], [1, ["a"]]);
    const w = Object.fromEntries([59, 60, 61, 120].map((m) => ["m" + m, { t: N - m * 6e4 }])); same("#1687 a match is asked for when it began more than an hour ago, not at sixty minutes", B.watchDue(w, N, 15).map((x) => x[0]).sort(), ["m120", "m61"]); }
  /* whose turn it is */
  { const due = new Map(), ck = {}, take = (at) => { const t = [...B.settleTurn(due, ck, at, 15)]; t.forEach((id) => { ck[id] = at; }); return t; }, names = (a, b, p) => Array.from({ length: b - a }, (_, i) => p + (a + i)); for (let i = 0; i < 30; i++) due.set("dead" + i, now - 3 * DAY + i); for (let i = 0; i < 5; i++) due.set("new" + i, now - H + i); same("#1107 the longest waiting first, then the next, then the new ones; from then on the new ones each time", [take(now), take(now + 6e5), take(now + 12e5), take(now + 18e5)], [names(0, 15, "dead"), names(15, 30, "dead"), names(0, 5, "new"), names(0, 5, "new")]); }
  /* the counter of the requests */
  { _resetLocalGate(); const G = await import("../worker/gate.js"), E = world(), rn = Date.now; let sh = 0; Date.now = () => rn() * 0 + noon + sh; for (const [d, k, m] of [[0, "read", "ok"], [1500, "read", "ok"], [4000, "book", "ok"], [9000, "read", "limited"]]) { sh = d; sbMode = m; await G.sbJson(E, "factsCenter/x?d=" + d, { kind: k, method: k === "book" ? "POST" : "GET" }); } const st = await G.gateStatus(E); Date.now = rn; sbMode = "ok"; _resetLocalGate(); same("#1112 every request counted once, with the time since the one before", [Object.values(st.days), st.recent.map((x) => [x.kind, x.limited, x.afterMs])], [[{ reads: 3, books: 1, limited: 1 }], [["read", false, null], ["read", false, 1500], ["book", false, 2500], ["read", true, 5000]]]); }
  /* with a PIN: every address */
  { const E = Object.assign(world(), { TN_ENGINE_PIN: "4321", TN_LOCK_KEY: "made-up-".repeat(5) }), g0 = gismoCalls, s0 = sbCalls, open = []; for (const p of ["/tn/picks", "/tn/ledger", "/tn/pool", "/tn/predictions", "/tn/league-trust", "/tn/min-edge", "/tn/fast", "/tn/serve?ids=1@1", "/tn/health", "/tn/cats", "/tn/form", "/tn/form?brain=1", "/tn/ratings?names=A", "/tn/history?name=A", "/sporty/snapshot", "/sporty/tournaments", "/sporty/list", "/sporty/event?id=sr:match:1", "/sporty/results?start=1&end=2", "/sporty/live?ids=sr:match:22", "/sporty/book", "/sr/gismo/match_info/22", "/tn-cb/fixtures", "/tn-cb/event?id=1", "/tn-cb/keys", "/usage/v1"]) { const r = await get(E, p); if (r.status !== 401 || r.error !== "pin_required") open.push(p + " " + r.status); }
    for (const p of ["/tn/picks", "/tn/ledger", "/tn/pool?part=rows", "/tn/pool?part=derived", "/tn/fast", "/tn/cron", "/sporty/book"]) { const r = await send(E, p, { rows: [], picks: [] }); if (r.status !== 401) open.push("POST " + p + " " + r.status); } ok("#888 with a PIN set no address answers without it", !open.length && gismoCalls === g0 && sbCalls === s0 && E.m.size === 0, open.join(", ")); }
  /* what was left to be done in the background, whom it asked */
  { const w = await Promise.allSettled(ctx.waits); ok("#760 the work in the background ended well", w.length > 0 && w.every((x) => x.status === "fulfilled"), j(w.filter((x) => x.status !== "fulfilled").map((x) => String(x.reason))) + w.length); ok("#739 nobody unknown was asked", [...strangers].every((x) => x === "sports-api.cloudbet.com"), [...strangers].join()); same("#1836 Sportradar was asked for no number that is not in the test", [...oddIds].filter((x) => !["99", "123"].includes(x)), []); }
  /* the stored match, as it came */
  { const f = (await S.list(ENV, "finals/")), all = []; for (const k of f) all.push(...Object.values((await S.getJson(ENV, k, { rows: {} })).value.rows)); const m = all.find((x) => x.id === "sr:match:21"); same("#740 the stored match has its own names, numbers and tournament, and no other match is with it", [m && [m.t, m.cat, m.tn, m.tid, m.h, m.a, m.hid, m.aid, m.ss, m.g], all.map((x) => x.id)], [[now0, "Challenger", CH.tournament.name, "sr:tournament:9001", "Alpha, Al", "Beta, Bo", "sr:competitor:211", "sr:competitor:212", "2:1", [[6, 4], [3, 6], [6, 3]]], ["sr:match:21"]]); }
}
/* locked repairs */
{ const S = await import("../worker/sporty.js"), snap = JSON.stringify({ v: 2, at: Date.now(), n: 1, sporty: { pages: 3, totalNum: 250, partial: true, nPages: 3, pageSize: 100, next: 2, newestAt: 5 }, events: [] }), B = { get: async (k) => (String(k).endsWith(S.SNAPSHOT_KEY) ? { etag: "1", text: async () => snap, json: async () => JSON.parse(snap) } : null), put: async () => ({ etag: "1" }), list: async () => ({ objects: [] }), head: async () => null };
  cstore.clear(); const x = await (await W.fetch(new Request("https://w.test/tn/health"), { BRAIN_BUCKET: B, CLOUDBET_API_KEY: "TESTKEY" }, ctx)).json(), h = x.snapshot || {}; cstore.clear(); ok("#1960 the health page shows the numbers of SportyBet's own pages from the joined list", JSON.stringify([h.pages, h.totalNum, h.partial, h.nPages, h.next]) === JSON.stringify([3, 250, true, 3, 2]), JSON.stringify(x).slice(0, 400)); }
console.log(`backend tests: ${pass} passed, ${fail} failed`);
if (fail) { failures.forEach((x) => console.log("  FAIL " + x)); process.exitCode = 1; }
