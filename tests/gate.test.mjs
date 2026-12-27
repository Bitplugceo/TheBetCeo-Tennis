/* LOCKED NOTE #1414 (LOCKED #1414): issue 706, LOCKED NOTE #1416 (LOCKED #1416): issue 948, LOCKED NOTE #1425 (LOCKED #1425): issue 1073, LOCKED NOTE #1426 (LOCKED #1426): issue 1074, LOCKED NOTE #1427 (LOCKED #1427): issue 1075, LOCKED NOTE #1428 (LOCKED #1428): issue 1076, LOCKED NOTE #1430 (LOCKED #1430): issue 1467, LOCKED NOTE #1433 (LOCKED #1433): issue 1796, LOCKED NOTE #1434 (LOCKED #1434): issue 1797, LOCKED NOTE #1435 (LOCKED #1435): issue 1798, LOCKED NOTE #1436 (LOCKED #1436): issue 1799, LOCKED NOTE #1437 (LOCKED #1437): issue 1800, LOCKED NOTE #1438 (LOCKED #1438): issue 1895, LOCKED NOTE #1439 (LOCKED #1439): issue 1896, LOCKED NOTE #1440 (LOCKED #1440): issue 1897, LOCKED NOTE #1441 (LOCKED #1441): issue 1898, LOCKED NOTE #1442 (LOCKED #1442): issue 1899. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #1564 (LOCKED #1564): issue 814. Fixed for good, see LOCKED-NOTES.md. */
/* The SportyBet gate (worker/gate.js), the one door to SportyBet: one request at a time, the waiting time between two, the pauses after "slow down", the daily limit, what is answered from
   memory, and what stays after a restart. A made-up SportyBet, nothing leaves this computer. Run: node tests/gate.test.mjs */
import { SbGate, sbJson, _resetLocalGate, DAILY_CAP, widenGap, narrowGap, GAP_MAX_MS, GAP_MS, BOOK_GAP_MS } from "../worker/gate.js";
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (d ? " — " + d : "")); } };
/* ---- the gate ---- */
let calls = 0, mode = "ok"; const stamps = [];
globalThis.fetch = async (u, o) => {
  calls++; stamps.push(Date.now());
  if (mode === "limited") return new Response(JSON.stringify({ bizCode: 19411, message: "Rate limit exceeded" }), { status: 200 });
  if (mode === "blocked") return new Response("<html>Request blocked. The request could not be satisfied.</html>", { status: 403 });
  if (o && o.method === "POST") return new Response(JSON.stringify({ bizCode: 10000, data: { shareCode: "ABC123", shareURL: "https://www.sportybet.com/?shareCode=ABC123" } }), { status: 200 });
  return new Response(JSON.stringify({ bizCode: 10000, data: { totalNum: 0, tournaments: [] } }), { status: 200 });
};
globalThis.__TN_GATE_GAP_MS = 120;
const G = new SbGate(null, {});
await Promise.all([G.run({ path: "a" }), G.run({ path: "b" }), G.run({ path: "c" })]);
ok("gate: three callers at once -> one at a time, gap respected", calls === 3 && stamps[1] - stamps[0] >= 115 && stamps[2] - stamps[1] >= 115, JSON.stringify(stamps.map((x) => x - stamps[0])));
let g = await G.run({ path: "a", reuseMs: 60e3 }); const c1 = calls; g = await G.run({ path: "a", reuseMs: 60e3 });
ok("gate: identical GET within reuse -> no new request", calls === c1 && g.reused === true);
g = await G.run({ path: "a", reuseMs: 0 }); ok("gate: reuse 0 -> real request", calls === c1 + 1 && !g.reused);
G.s.nextAt = Date.now() + 5000; g = await G.run({ path: "z", maxWaitMs: 1000 });
ok("gate: caller that cannot wait gets busy, no request", g.gate === "busy" && calls === c1 + 1); G.s.nextAt = 0;
mode = "limited"; g = await G.run({ path: "x" }); const c2 = calls;
ok("gate: bizCode 19411 pauses the read lane for 10 min", g.gate === "limited" && G.s.pausedUntil - Date.now() > 9 * 60e3 && G.s.pausedUntil - Date.now() <= 10 * 60e3);
g = await G.run({ path: "y" }); ok("gate: while paused no request is sent", g.gate === "paused" && calls === c2);
G.s.pausedUntil = 0; g = await G.run({ path: "y" }); ok("gate: second rate limit doubles the pause (20 min)", g.gate === "limited" && G.s.pauseMs === 20 * 60e3);
G.s.pausedUntil = 0; mode = "blocked"; g = await G.run({ path: "y" }); ok("gate: CloudFront 403 'Request blocked' also pauses (40 min)", g.gate === "limited" && G.s.pauseMs === 40 * 60e3);
G.s.pausedUntil = 0; mode = "ok"; g = await G.run({ path: "y" }); ok("gate: a clean answer resets the backoff", g.gate === "ok" && G.s.pauseMs === 0);
for (let i = 0; i < 6; i++) { G.s.pausedUntil = 0; G.s.pauseMs = G.s.pauseMs ? G.s.pauseMs * 2 : 10 * 60e3; }
G.s.pauseMs = 3 * 3600e3; mode = "limited"; await G.run({ path: "q" }); ok("gate: pause never longer than 4 h", G.s.pauseMs === 4 * 3600e3);
G.s.pausedUntil = 0; G.s.pauseMs = 0; mode = "ok";
G.s.count = DAILY_CAP; const c3 = calls; g = await G.run({ path: "cap" }); ok("gate: daily ceiling never exceeded", g.gate === "cap" && calls === c3);
G.s.day = "2000-01-01"; g = await G.run({ path: "cap" }); ok("gate: new day resets the count", g.gate === "ok" && G.s.count === 1);
g = await G.run({ path: "orders/share", method: "POST", body: "{}", reuseMs: 60e3 }); const c4 = calls; await G.run({ path: "orders/share", method: "POST", body: "{}", reuseMs: 60e3 });
ok("gate: a booking POST is never answered from memory", calls === c4 + 1);
/* adaptive gap: a rate-limit answer widens the spacing, clean answers narrow it back slowly */
ok("gap: first limit -> at least 3x the base (10 s -> 30 s)", widenGap(10e3, 10e3) === 30e3);
ok("gap: later limits double (30 s -> 60 s)", widenGap(30e3, 10e3) === 60e3);
ok("gap: never wider than 30 min", widenGap(20 * 60e3, 10e3) === GAP_MAX_MS && GAP_MAX_MS === 30 * 60e3);
ok("read floor is 30 min, booking 10 s", GAP_MS === 30 * 60e3 && BOOK_GAP_MS === 10e3);
ok("gap: clean answer narrows by 10% (60 s -> 54 s)", narrowGap(60e3, 10e3) === 54e3);
ok("gap: never below the base", narrowGap(11e3, 10e3) === 10e3 && narrowGap(10e3, 10e3) === 10e3);
{ const GA = new SbGate(null, {}); mode = "limited"; await GA.run({ path: "ga" });
  ok("gate: after a limit the status reports the wider gap", GA.status().gapMs === 360 && GA.status().baseGapMs === 120, JSON.stringify(GA.status()));
  GA.s.pausedUntil = 0; GA.s.nextAt = 0; mode = "ok"; await GA.run({ path: "gb" });
  ok("gate: a clean answer narrows it (360 -> 324 ms)", GA.status().gapMs === 324, String(GA.status().gapMs));
  /* lanes: a read pause never holds up a booking, and the other way round */
  GA.s.pausedUntil = 0; GA.s.nextAt = 0; mode = "limited"; await GA.run({ path: "gc" }); const cb = calls;
  mode = "ok"; let gb = await GA.run({ path: "orders/share", method: "POST", body: "{}", kind: "book" });
  ok("gate: reads paused -> a booking still goes out", gb.gate === "ok" && calls === cb + 1, JSON.stringify(gb).slice(0, 120));
  gb = await GA.run({ path: "gd" }); ok("gate: ... while reads stay paused", gb.gate === "paused" && calls === cb + 1);
  GA.s.pausedUntil = 0; GA.s.nextAt = 0; mode = "limited"; GA.s.book.nextAt = 0; await GA.run({ path: "orders/share", method: "POST", body: "{}", kind: "book" });
  mode = "ok"; const cc = calls; gb = await GA.run({ path: "ge" });
  ok("gate: booking paused -> reads still go out", gb.gate === "ok" && calls === cc + 1 && GA.s.book.pausedUntil > Date.now());
  const t0 = Date.now(); GA.s.nextAt = Date.now() + 5000; GA.s.book = { nextAt: 0, pausedUntil: 0, pauseMs: 0 };
  const pr = GA.run({ path: "gf", maxWaitMs: 10000 }); gb = await GA.run({ path: "orders/share", method: "POST", body: "{}", kind: "book" });
  ok("gate: a booking never waits behind a queued read", gb.gate === "ok" && Date.now() - t0 < 2000, String(Date.now() - t0)); const late = await pr; ok("#814 and the read that waited is answered after it", late.gate === "ok" && late.status === 200 && Date.now() - t0 >= 4900, JSON.stringify([late.gate, Date.now() - t0])); }
/* storage survives a restart (Durable Object storage) */
const store = new Map(); const st = { storage: { get: async (k) => store.get(k), put: async (k, v) => { store.set(k, JSON.parse(JSON.stringify(v))); } } };
const G1 = new SbGate(st, {}); mode = "limited"; await G1.run({ path: "p" });
const G2 = new SbGate(st, {}); mode = "ok"; const c5 = calls; g = await G2.run({ path: "p2" });
ok("gate: a pause survives a restart", g.gate === "paused" && calls === c5);
/* sbJson: business errors are errors, never data */
_resetLocalGate(); mode = "limited"; let j = await sbJson({}, "factsCenter/x");
ok("sbJson: rate limit -> error, no body", !j.body && j.error === "gate_limited");
_resetLocalGate(); mode = "ok"; j = await sbJson({}, "factsCenter/x"); ok("sbJson: ok -> body", j.body && j.body.bizCode === 10000);

/* weak tests of the list, part 11 */
{ const GM = await import("../worker/gate.js"), j = JSON.stringify, was = globalThis.fetch, wasGap = globalThis.__TN_GATE_GAP_MS, good = { bizCode: 10000, data: {} }; let sent = [], reply = () => [200, j(good)]; globalThis.__TN_GATE_GAP_MS = 0;
  globalThis.fetch = async (u, o) => { sent.push({ u: String(u), m: o.method, h: o.headers, b: o.body, s: o.signal }); const x = reply(String(u), o); if (x instanceof Error) throw x; return new Response(x[1], { status: x[0] }); };
  const gate = (st) => new GM.SbGate(st || null, {}), get = (g, path, o) => g.run(Object.assign({ path, method: "GET", kind: "read" }, o)), post = (g, o) => g.run(Object.assign({ path: "orders/share", method: "POST", body: '{"a":1}', kind: "book" }, o)), free = (g) => { g.s.nextAt = 0; g.s.pausedUntil = 0; g.s.book.nextAt = 0; g.s.book.pausedUntil = 0; }, SLOW = [200, '{"bizCode":19411,"message":"Rate limit exceeded"}'];
  /* what is asked, and how */
  { const g = gate(); await get(g, "factsCenter/x?day=1"); await post(g); const [a, b] = sent; ok("#948 #1896 a read goes to SportyBet's own address, with its headers and a time limit", a.u === "https://www.sportybet.com/api/ng/factsCenter/x?day=1" && a.m === "GET" && a.b === undefined && j(a.h) === j(GM.READ_HEADERS) && a.h.clientid === "web" && a.h.operid === "2" && a.h.platform === "web" && /Mozilla/.test(a.h["User-Agent"]) && a.h.Referer === "https://www.sportybet.com/ng/" && a.s instanceof AbortSignal && !a.s.aborted, j(a)); ok("#1796 #1896 a booking is sent as a booking, with what is booked in it", b.u === "https://www.sportybet.com/api/ng/orders/share" && b.m === "POST" && b.b === '{"a":1}' && j(b.h) === j(GM.BOOK_HEADERS) && b.h["Content-Type"] === "application/json" && b.s instanceof AbortSignal, j(b)); }
  /* the memory: the answer itself, how long, for which address, what never goes in, how many */
  { const g = gate(); let n = 0; reply = () => [200, j(Object.assign({ n: ++n }, good))]; const R = { reuseMs: 60e3 }, one = await get(g, "a?day=1", R), two = await get(g, "a?day=1", R), three = await get(g, "a?day=2", R); ok("#706 the answer from memory is the one that was given", two.reused === true && two.gate === "ok" && two.status === 200 && two.text === one.text && two.at === one.at && JSON.parse(two.text).n === 1, j(two)); ok("#1797 another day in the address is another question", !three.reused && JSON.parse(three.text).n === 2, j(three));
    const k = [...g.memo.keys()][0], age = (ms) => { g.memo.get(k).at = Date.now() - ms; return get(g, "a?day=1", R); }; ok("#1467 after its time the answer is asked for anew", (await age(59e3)).reused === true && !(await age(60e3 + 1)).reused && n === 3, String(n));
    const h = gate(), bad = [[500, j(good)], [200, '{"bizCode":19000}'], SLOW, [404, "no"]], left = []; for (const x of bad) { reply = () => x; free(h); await get(h, "bad" + left.length, R); left.push(h.memo.size); } reply = () => [200, j(good)]; free(h); const again = await get(h, "bad0", R); ok("#1897 only a good answer is remembered", left.join() === "0,0,0,0" && !again.reused && again.status === 200, j([left, again])); for (let i = 0; i < 15; i++) await get(h, "many" + i, R); ok("#1897 twelve answers at most, the oldest goes first", h.memo.size === 12 && (await get(h, "many14", R)).reused === true && !(await get(h, "many0", R)).reused, String(h.memo.size)); }
  /* the ways SportyBet can say no */
  { const kinds = [[[429, "x"], "limited"], [[403, "<html>Forbidden</html>"], "ok"], [[403, "Request blocked"], "limited"], [[500, "x"], "ok"], [new Error("no net"), "error"]], got = []; for (const [x] of kinds) { const g = gate(); reply = () => x; const r = await get(g, "x"); got.push(r.gate); reply = () => [200, j(good)]; const paused = g.s.pausedUntil > Date.now(); free(g); const n = await get(g, "y"); got.push(paused, n.gate, g.s.pauseMs); if (x instanceof Error) ok("#1074 a question that never arrived is told, and the next one goes out", r.gate === "error" && /^sportybet_fetch_failed: .*no net/.test(r.error) && /no net/.test(r.error), j(r)); } ok("#1074 too many, forbidden, blocked, broken, no network: only the first and the third pause", j(got) === j(["limited", true, "ok", 0, "ok", false, "ok", 0, "limited", true, "ok", 0, "ok", false, "ok", 0, "error", false, "ok", 0]), j(got)); }
  { const g = gate(), len = []; reply = () => SLOW; for (let i = 0; i < 7; i++) { free(g); const t = Date.now(), r = await get(g, "x"); len.push(Math.round((g.s.pausedUntil - t) / 60e3)); if (r.retryAt !== g.s.pausedUntil) len.push("not told"); } ok("#1798 the pause really gets longer: 10, 20, 40, 80, 160 and then 240 minutes", len.join() === "10,20,40,80,160,240,240", len.join()); const b = []; for (let i = 0; i < 3; i++) { free(g); const t = Date.now(); await post(g); b.push(Math.round((g.s.book.pausedUntil - t) / 60e3)); } ok("#1798 the bookings have a pause of their own that grows the same way", b.join() === "10,20,40", b.join()); }
  /* the daily limit */
  { reply = () => [200, j(good)]; const g = gate(); ok("#1072 four hundred requests a day at the most", GM.DAILY_CAP === 400); g.s.count = 399; const last = await get(g, "x"), n = sent.length, no = [await get(g, "y"), await post(g)]; ok("#1800 the last one goes, then neither a read nor a booking", last.gate === "ok" && no.every((x) => x.gate === "cap") && sent.length === n && g.s.count === 400, j([last.gate, no.map((x) => x.gate), g.s.count]));
    g.s.day = "2000-01-01"; const day = []; for (let i = 0; i < 3; i++) { free(g); await get(g, "d" + i); day.push(g.s.count); } ok("#1799 the new day is written down, so its requests add up", day.join() === "1,2,3" && g.s.day === new Date().toISOString().slice(0, 10), j([day, g.s.day]));
    const c = g.s.count; g.s.nextAt = Date.now() + 9e4; const busy = await get(g, "x", { maxWaitMs: 1 }); g.s.pausedUntil = Date.now() + 9e4; const paused = await get(g, "x"); g.memo.set("GET kept", { at: Date.now(), status: 200, text: "x" }); const kept = await get(g, "kept", { reuseMs: 6e4 }); ok("#1895 what was not sent does not count", busy.gate === "busy" && paused.gate === "paused" && kept.reused === true && g.s.count === c, j([busy.gate, paused.gate, g.s.count, c])); }
  /* the waiting time of each lane, as it is without a test's own */
  { delete globalThis.__TN_GATE_GAP_MS; const g = gate(), t = Date.now(); await get(g, "x"); await post(g); const near = (x, y) => Math.abs(x - t - y) < 3000; ok("#1075 after a read the next one waits half an hour, after a booking the next booking ten seconds", near(g.s.nextAt, 30 * 60e3) && near(g.s.book.nextAt, 10e3), j([g.s.nextAt - t, g.s.book.nextAt - t])); globalThis.__TN_GATE_GAP_MS = 0; }
  /* a restart, with a storage that takes its time */
  { const kept = new Map(), later = () => new Promise((f) => setTimeout(f, 15)), st = { storage: { get: async (k) => { await later(); return kept.get(k); }, put: async (k, v) => { const x = JSON.parse(j(v)); await later(); kept.set(k, x); } } }, a = gate(st); reply = () => SLOW; await get(a, "x"); const b0 = await post(a); ok("#1076 an answer is given when the state is stored, not before", b0.gate === "limited" && kept.get("gate") && kept.get("gate").count === 2 && kept.get("gate").book.pausedUntil === a.s.book.pausedUntil, j(kept.get("gate")));
    const b = gate(st), n = sent.length, r = await get(b, "y"), q = await post(b); ok("#1076 after a restart everything is as it was: both pauses, the count, the wider gap, what was last", r.gate === "paused" && q.gate === "paused" && sent.length === n && ["count", "pauseMs", "pausedUntil", "nextAt", "gap", "limited", "lastLimitAt", "day"].every((k) => b.s[k] === a.s[k]) && j(b.s.book) === j(a.s.book) && j(b.s.last) === j(a.s.last) && b.s.count === 2 && b.s.pauseMs === 10 * 60e3, j([a.s, b.s])); }

  /* the history the owner can look at */
  { const g = gate(), t = Date.now(), d = new Date().toISOString().slice(0, 10); reply = () => [200, j(good)]; await get(g, "a"); await post(g); reply = () => SLOW; free(g); await get(g, "b"); reply = () => new Error("no net"); free(g); await get(g, "c"); const s = g.status(); ok("#1898 the status tells what was asked: by day, one by one, the last limit and the counts", j(s.days) === j({ [d]: { reads: 3, books: 1, limited: 1 } }) && j(s.recent.map((x) => [x.kind, x.status, x.limited])) === j([["read", 200, false], ["book", 200, false], ["read", 200, true], ["read", 0, false]]) && s.recent[0].afterMs === null && s.recent.slice(1).every((x) => x.afterMs >= 0) && s.lastLimit.path === "b" && s.lastLimit.limited === true && s.lastLimitAt >= t && s.limitedTotal === 1 && s.count === 4 && s.cap === 400 && s.today === d && s.last.path === "c" && /no net/.test(s.last.error) && s.book === g.s.book, j(s));
    for (let i = 0; i < 310; i++) g.note(t + i, "read", 200, false); ok("#1898 of the single requests the newest 300 are kept and 60 shown", g.s.recent.length === 300 && g.status().recent.length === 60 && g.status().recent[59].at === t + 309); }
  /* the answers as data */
  { const ask = async (x, o) => { GM._resetLocalGate(); reply = () => x; return GM.sbJson({}, "factsCenter/x", o); }, biz = await ask([404, '{"bizCode":19001,"message":"not found"}']), html = await ask([503, "<html>busy</html>"]), nul = await ask([200, "null"]), good1 = await ask([200, j(good)]); ok("#1073 a refusal of SportyBet is an error with its reason and holds no data", j(biz) === j({ error: "sportybet_bizcode_19001", reason: "not found" }) && nul.error === "sportybet_bizcode_null" && !("body" in nul), j([biz, nul])); ok("#1899 a page that is no data is an error with its number and its first words", j(html) === j({ error: "sportybet_http_503_not_json", reason: "<html>busy</html>" }), j(html)); ok("#1899 good data comes with its time and text", j(good1.body) === j(good) && good1.text === j(good) && good1.reused === false && Date.now() - good1.at < 5000, j(good1));
    GM._resetLocalGate(); reply = () => [200, j(good)]; const o = { reuseMs: 6e4 }, r1 = await GM.sbJson({}, "k", o), r2 = await GM.sbJson({}, "k", o), n = sent.length, p = await GM.sbJson({}, "orders/share", { method: "POST", body: "[1]", kind: "book" }), last = sent[sent.length - 1], S = await GM.gateStatus({}); ok("#1899 what is asked for is passed on: memory, way, content and lane", r1.reused === false && r2.reused === true && !!p.body && sent.length === n + 1 && last.m === "POST" && last.b === "[1]" && S.recent.map((x) => x.kind).join() === "read,book", j([r2.reused, last, S.recent])); globalThis.__TN_GATE_GAP_MS = 60e3; GM._resetLocalGate(); await GM.sbJson({}, "k1"); const w = await GM.sbJson({}, "k2", { maxWaitMs: 5 }); ok("#1899 and how long to wait", w.error === "gate_busy" && w.retryAt > Date.now() && /queue busy/.test(w.reason), j(w)); GM._resetLocalGate(); }

  globalThis.fetch = was; globalThis.__TN_GATE_GAP_MS = wasGap; }
console.log("gate tests: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
