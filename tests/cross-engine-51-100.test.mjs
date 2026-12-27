/* LOCKED NOTE #1550 (LOCKED #1550): issue 769, LOCKED NOTE #1579 (LOCKED #1579): issue 899, LOCKED NOTE #1610 (LOCKED #1610): issue 1131, LOCKED NOTE #1611 (LOCKED #1611): issue 1132, LOCKED NOTE #1612 (LOCKED #1612): issue 1133, LOCKED NOTE #1635 (LOCKED #1635): issue 1275, LOCKED NOTE #1636 (LOCKED #1636): issue 1276, LOCKED NOTE #1637 (LOCKED #1637): issue 1277, LOCKED NOTE #1659 (LOCKED #1659): issue 1342, LOCKED NOTE #1669 (LOCKED #1669): issue 1414, LOCKED NOTE #1742 (LOCKED #1742): issue 1837, LOCKED NOTE #1807 (LOCKED #1807): issue 2177, LOCKED NOTE #1866 (LOCKED #1866): issue 2393. Fixed for good, see LOCKED-NOTES.md. */
/* Basketball audit issues 51-100 checked in tennis: the ones tennis had too (57, 90, 92, 98).
   Made-up data only, no network. Run: node tests/cross-engine-51-100.test.mjs */
import fs from "node:fs"; import vm from "node:vm"; import { createRequire } from "node:module";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };
const HERE = new URL("../", import.meta.url), text = (f) => fs.readFileSync(new URL(f, HERE), "utf8");

/* 57: a slower older fetchJson must not overwrite the fresher answer in the cache */
{
  const html = text("index.html");
  /* LOCKED NOTE #157: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const seg = html.slice(html.indexOf("const _cache = new Map();"), html.indexOf("/* END LOCKED INPUT */", html.indexOf("async function fetchJson")));
  let call = 0; const delays = [60, 5];
  const ctx = { console, AbortController, setTimeout, clearTimeout, window: {}, engineDebug() {}, g_fetchLog: [], AFDB: { log() {} },
    fetch: async () => { const n = ++call; await new Promise((r) => setTimeout(r, delays[n - 1])); return { ok: true, status: 200, text: async () => JSON.stringify({ v: n }) }; } };
  vm.createContext(ctx); vm.runInContext(seg + ";globalThis.__f = fetchJson; globalThis.__c = _cache;", ctx);
  const p1 = ctx.__f("https://x.test/a", "t", 60000);
  await new Promise((r) => setTimeout(r, 10));
  const p2 = ctx.__f("https://x.test/a", "t", 60000);
  ok("57 fresher answer wins the cache", (await p2).v === 2 && (await p1).v === 1 && ctx.__c.get("https://x.test/a").d.v === 2, ctx.__c.get("https://x.test/a"));
}

/* 90: a fixture with no player names is not listed */
{
  const { compactSbEvent, buildSnapshot } = await import("../worker/sb-lines.js");
  const ev = { eventId: "sr:match:9", status: 0, estimateStartTime: Date.now() + 9e7, homeTeamName: "", awayTeamName: "  ",
    sport: { category: { name: "ATP", tournament: { name: "ATP Doha Men Singles" } } },
    markets: [{ id: "189", specifier: "total=21.5", status: 0, outcomes: [{ id: "12", desc: "Over (21.5)", odds: 1.9, isActive: 1 }, { id: "13", desc: "Under (21.5)", odds: 1.9, isActive: 1 }] }] };
  /* LOCKED NOTE #159: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  ok("90 no-name event skipped", compactSbEvent(ev, null).skip === "no name" && buildSnapshot([{ data: { tournaments: [{ events: [ev] }] } }], {}).events.length === 0);
  const named = Object.assign({}, ev, { homeTeamName: "A", awayTeamName: "B" });
  ok("90 named event kept", !!compactSbEvent(named, null).ev);
}

/* 92: set scores do not shift when a middle set is missing or blank */
{
  const { srSets, srRowOf } = await import("../worker/sr.js");
  /* LOCKED NOTE #160: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  ok("92 missing p2 gives no sets, not shifted sets", JSON.stringify(srSets({ periods: { p1: { home: 6, away: 4 }, p3: { home: 6, away: 3 } } })) === "[]");
  ok("92 blank p2 gives no sets, not a 0-0 set", JSON.stringify(srSets({ periods: { p1: { home: 6, away: 4 }, p2: { home: "", away: "" }, p3: { home: 6, away: 3 } } })) === "[]");
  ok("92 whole sets kept in order", JSON.stringify(srSets({ periods: { p1: { home: 6, away: 4 }, p2: { home: 3, away: 6 }, p3: { home: 6, away: 3 } } })) === "[[6,4],[3,6],[6,3]]");
  ok("92 ended row with a missing set is not a final", srRowOf({ status: { _id: 100, name: "Ended" }, result: { home: 2, away: 0, winner: "home" }, teams: { home: { name: "A" }, away: { name: "B" } }, _dt: { uts: 1 }, periods: { p1: { home: 6, away: 4 }, p3: { home: 6, away: 3 } } }, "sr:match:1") === null);
  const { settleRetiredRow } = await import("../worker/results.js");
  const r = settleRetiredRow({ marketKey: "ft", side: "OVER", line: 9.5 }, { g: [[6, 4], ["x", "y"], [6, 3]] });
  ok("92 retired row with a broken middle set is void, not shifted", r && r.status === "void", r);
}

/* 98: the why box invents no 0.0 projection or 0.0 edge from empty fields, and a NO PLAY row shows no grade */
{
  const src = text("engine/tn-app-v2.js");
  const seg = src.slice(src.indexOf("function tnV2Explain"), src.indexOf("\n}\n", src.indexOf("function tnV2Explain")) + 3);
  const el = () => ({ children: [], style: {}, className: "", textContent: "", appendChild(c) { this.children.push(c); } });
  const ctx = { console, NaNv: Number.NaN, window: {}, AppState: { nameA: "A", nameB: "B", fixture: null }, TN_V2: { minEdge: 0.03 },
    isFiniteVal: (v) => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" ? v.trim() !== "" && Number.isFinite(Number(v)) : false,
    document: { createElement: el }, TableView: createRequire(import.meta.url)("../shared/table-view.js") };
  vm.createContext(ctx); vm.runInContext(seg + ";globalThis.__x = tnV2Explain;", ctx);
  const facts = (p) => ctx.__x(p).children[1].children[0].children.map((li) => li.textContent).join(" | ");
  const empty = facts({ pick: "NO PLAY", grade: "C", reason: "NO PLAY — Edge too small.", marketKey: "tg", eval: { projection: "" }, edge: "", line: "", minEdge: "", pSide: "" });
  ok("98 empty fields invent nothing and NO PLAY shows no grade C", !/Projection|0\.0|Grade: C/.test(empty) && /Grade: NO PLAY/.test(empty) && /Required: win chance 53\.0%/.test(empty), empty);
  const real = facts({ pick: "OVER 21.5", grade: "B", reason: "", marketKey: "tg", eval: { projection: 23.4 }, edge: 1.9, line: 21.5, minEdge: 0.03, pSide: 0.6 });
  ok("98 real numbers still shown", /Projection 23\.4 vs line 21\.5 · edge \+1\.9 games/.test(real) && /Grade: B/.test(real), real);
}

/* 12: an older successful request must not clear a fresh 429 cooldown */
{
  const html = text("index.html");
  const seg = html.slice(html.indexOf("const _cache = new Map();"), html.indexOf("/* END LOCKED INPUT */", html.indexOf("async function fetchJson")));
  let call = 0;
  const ctx = { console, AbortController, setTimeout, clearTimeout, window: {}, engineDebug() {}, g_fetchLog: [], AFDB: { log() {} },
    fetch: async () => { const n = ++call;
      if (n === 1) { await new Promise((r) => setTimeout(r, 60)); return { ok: true, status: 200, text: async () => "{}" }; }
      if (n === 2) { await new Promise((r) => setTimeout(r, 5)); return { ok: false, status: 429, text: async () => "{}" }; }
      return { ok: true, status: 200, text: async () => "{}" }; } };
  vm.createContext(ctx); vm.runInContext(seg + ";globalThis.__f = fetchJson;", ctx);
  const pA = ctx.__f("https://x.workers.dev/a", "t", 0);
  await new Promise((r) => setTimeout(r, 10));
  await ctx.__f("https://x.workers.dev/b", "t", 0).catch(() => {});
  await pA;
  ok("12 older OK leaves the 429 cooldown standing", ctx.window.__tnRate429Until > Date.now(), ctx.window.__tnRate429Until - Date.now());
  ctx.window.__tnRate429Until = Date.now() - 1; /* cooldown expires */
  await ctx.__f("https://x.workers.dev/c", "t", 0);
  /* LOCKED NOTE #150: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  ok("12 fresh OK after the 429 clears the cooldown", ctx.window.__tnRate429Ms === 0 && ctx.window.__tnRate429Until === 0);
}

/* weak tests of the list, part 27 */
{ /* fetchJson again, with a clock and answers of our own: nothing depends on how fast the computer is */
  const html = text("index.html"), seg = html.slice(html.indexOf("const _cache = new Map();"), html.indexOf("/* END LOCKED INPUT */", html.indexOf("async function fetchJson")));
  const make = () => { const open = [], h = { now: 1e12, open, w: {} }; class D extends Date { constructor(...a) { a.length ? super(...a) : super(h.now); } static now() { return h.now; } }
    const c = vm.createContext({ console, Date: D, AbortController, setTimeout: () => 0, clearTimeout() {}, window: h.w, engineDebug() {}, g_fetchLog: [], AFDB: { log() {} }, fetch: (u) => new Promise((go) => open.push((status, v) => { go({ ok: status === 200, status, text: async () => JSON.stringify({ v }) }); })) }); vm.runInContext(seg + ";globalThis.__f = fetchJson; globalThis.__c = _cache;", c);
    h.ask = (p, ttl) => c.__f("https://x.workers.dev/" + p, "t", ttl).then((d) => "v" + d.v, (e) => "no: " + e.message); h.held = (p) => { const x = c.__c.get("https://x.workers.dev/" + p); return x && x.d.v; }; h.wait = () => [Math.round((h.w.__tnRate429Until || 0) - h.now), h.w.__tnRate429Ms || 0].join(); return h; };
  { const h = make(), a = h.ask("a", 60000), b = h.ask("a", 60000); h.open[1](200, 2); const rb = await b; h.open[0](200, 1); const ra = await a, c = await h.ask("a", 60000), n = h.open.length; h.now += 59999; const d = await h.ask("a", 60000), m = h.open.length; h.now += 2; const e = h.ask("a", 60000), k = h.open.length; h.open[2](200, 3); const got = [ra, rb, c, n, d, m, k, await e, h.held("a")].join(); ok("#1131 #2393 an answer is kept and given again for as long as it may, then asked for anew, and an older answer that comes late is not kept", got === "v1,v2,v2,2,v2,2,3,v3,3", got); }
  { const h = make(), said = []; const old = h.ask("a", 0), b = h.ask("b", 0); h.now += 10; h.open[1](429, 0); said.push(await b, h.wait()); h.now += 5; h.open[0](200, 1); said.push(await old, h.wait()); const n = h.open.length; said.push(await h.ask("c", 0), h.open.length - n);
    h.now += 14995; const d = h.ask("d", 0); h.open[2](429, 0); said.push(await d, h.wait()); h.now += 30000; for (let i = 0; i < 5; i++) { const x = h.ask("e" + i, 0); h.open[h.open.length - 1](429, 0); await x; said.push(h.wait().split(",")[1]); h.now += 180000; } const z = h.ask("z", 0); h.open[h.open.length - 1](200, 9); said.push(await z, h.w.__tnRate429Ms, h.w.__tnRate429Until);
    ok("#769 #1132 too many questions: that one fails, the next ones wait 15 seconds, then 30, 60, up to three minutes; an older answer changes nothing, a new good one ends it", said.join(" | ") === "no: t HTTP 429 | 15000,15000 | v1 | 14995,15000 | no: t paused: Cloudflare rate limit (HTTP 429), retry in 15 s | 0 | no: t HTTP 429 | 30000,30000 | 60000 | 120000 | 180000 | 180000 | 180000 | v9 | 0 | 0", said.join(" | ")); } }
{ const { compactSbEvent, buildSnapshot } = await import("../worker/sb-lines.js"), ev = (id, home, away) => ({ eventId: "sr:match:" + id, status: 0, estimateStartTime: Date.now() + 9e7, homeTeamName: home, awayTeamName: away, sport: { category: { name: "ATP", tournament: { name: "ATP Doha Men Singles" } } }, markets: [{ id: "189", specifier: "total=21.5", status: 0, outcomes: [{ id: "12", desc: "Over (21.5)", odds: 1.9, isActive: 1 }, { id: "13", desc: "Under (21.5)", odds: 1.9, isActive: 1 }] }] });
  const list = [ev(1, "", "B"), ev(2, "A", "  "), ev(3, "", ""), ev(4, undefined, "B"), ev(5, "A", null), ev(6, "Ana", "Bo")], snap = buildSnapshot([{ data: { tournaments: [{ events: list }] } }], {}).events; ok("#899 #1275 #1342 one name missing is enough to leave a match out; one with both names is listed, with its line", list.map((e) => compactSbEvent(e, null).skip || "ok").join() === "no name,no name,no name,no name,no name,ok" && snap.length === 1 && JSON.stringify(snap[0]).includes("sr:match:6") && JSON.stringify(snap[0]).includes("Ana") && JSON.stringify(snap[0]).includes("21.5"), [list.map((e) => compactSbEvent(e, null).skip || "ok"), snap]); }
{ const { srSets, srRowOf } = await import("../worker/sr.js"), P = (l) => Object.fromEntries(l.map((x, i) => ["p" + (i + 1), x && { home: x[0], away: x[1] }]).filter((x) => x[1])), row = (l, result) => srRowOf({ status: { _id: 100, name: "Ended" }, result, teams: { home: { name: "A" }, away: { name: "B" } }, _dt: { uts: 1 }, periods: P(l) }, "sr:match:1"), five = [[6, 4], [3, 6], [6, 7], [7, 5], [10, 8]], r = row(five, { home: 3, away: 2, winner: "home" });
  ok("#1133 a match of five sets keeps all five", JSON.stringify(srSets({ periods: P(five) })) === JSON.stringify(five) && r && r.st === "Ended" && r.ss === "3:2" && JSON.stringify(r.g) === JSON.stringify(five) && r.t === 1000 && r.h === "A" && r.a === "B", r);
  const two = [[6, 4], [6, 3]]; ok("#1414 sets that are whole but do not say what the result says are no final: the count, or the winner", !!row(two, { home: 2, away: 0, winner: "home" }) && !!row(two, { home: 2, away: 0 }) && row(two, { home: 2, away: 0, winner: "away" }) === null && row(two, { home: 2, away: 1, winner: "home" }) === null && row(two, { home: 1, away: 0, winner: "home" }) === null && row(two, { home: 0, away: 2, winner: "away" }) === null);
  ok("#1342 the first set missing, or any other in the middle, gives no sets", [[null, [6, 4], [6, 3]], [[6, 4], [3, 6], null, [6, 2]], [null, [6, 4]]].every((l) => srSets({ periods: P(l) }).length === 0)); }
{ const src = text("engine/tn-app-v2.js"), from = src.indexOf("function tnV2Explain"), seg = src.slice(from, src.indexOf("\n}\n", from) + 3), el = () => ({ children: [], style: {}, className: "", textContent: "", appendChild(c) { this.children.push(c); } }), ctx = vm.createContext({ console, NaNv: Number.NaN, window: {}, AppState: { nameA: "Ana", nameB: "Bo", fixture: null }, TN_V2: { minEdge: 0.03 }, isFiniteVal: (v) => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" ? v.trim() !== "" && Number.isFinite(Number(v)) : false, document: { createElement: el }, TableView: createRequire(import.meta.url)("../shared/table-view.js") }); vm.runInContext(seg + ";globalThis.__x = tnV2Explain;", ctx);
  const facts = (p) => ctx.__x(p).children[1].children[0].children.map((li) => li.textContent), of = (o) => facts(Object.assign({ pick: "OVER 21.5", grade: "B", reason: "", marketKey: "tg", eval: { projection: 23.4 }, edge: 1.9, line: 21.5, minEdge: 0.03, pSide: 0.6 }, o)).join(" | ");
  const empty = [of({ pick: "NO PLAY", grade: "C", eval: { projection: "" }, edge: "", line: "", minEdge: "", pSide: "" }), of({ pick: "NO PLAY", eval: null, edge: null, line: null, minEdge: null, pSide: null }), of({ pick: "NO PLAY", eval: {}, edge: NaN, line: undefined, minEdge: NaN, pSide: NaN })]; ok("#1276 nothing is made up out of what is not there", empty.every((x) => !/NaN|undefined|null|Infinity|Projection|this pick|Win chance/i.test(x.replace("Required: win chance", ""))), empty);
  const no = of({ pick: "NO PLAY", grade: "A", reason: "Edge too small." }); ok("#1277 a NO PLAY with real numbers has no grade either, and keeps its numbers", !/Grade: A/.test(no) && /Grade: NO PLAY/.test(no) && /Projection 23\.4 vs line 21\.5/.test(no), no);
  const need = (o) => (/Required: (win chance [\d.]+%)/.exec(of(o)) || [])[1]; ok("#2177 the win chance that is needed is the one that was learnt, and the higher of the two", [need({ minEdge: 0.03 }), need({ minEdge: 0.055 }), need({ minEdge: 0 }), need({ minEdge: "" }), need({ minEdge: 0.03, honestFrom: 0.58 }), need({ minEdge: 0.09, honestFrom: 0.58 })].join() === ["53.0", "55.5", "50.0", "53.0", "58.0", "59.0"].map((x) => "win chance " + x + "%").join(), [need({ minEdge: 0.055 }), need({ minEdge: 0 }), need({ minEdge: 0.03, honestFrom: 0.58 })]);
  const zero = [of({ marketKey: "gh", pick: "Ana 0", side: "A", eval: { projection: 0 }, edge: 0, line: 0 }), of({ marketKey: "gh", pick: "Ana +2.5", side: "A", eval: { projection: 0 }, edge: 2.5, line: 2.5 }), of({ eval: { projection: 21.5 }, edge: 0 })]; ok("#1837 a projection, a line or an edge of nought is a number like another", zero.every((x) => /Projection /.test(x) && !/NaN|undefined/.test(x)) && /edge \+?0\.0 games/.test(zero[2]) && /Projection 21\.5 vs line 21\.5/.test(zero[2]), zero); }
console.log("cross-engine 51-100: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
