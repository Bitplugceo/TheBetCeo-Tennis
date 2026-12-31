/* Batch 2 B2.1: coverage counters + field-presence inventory. Recording only:
   counts and field paths, never values, never prices shown. */
import { fieldInventory, coverageCounters, mergeCounters, serveValueIds } from "../worker/evidence.js";
import { readDay, readPlayer } from "../tools/season-store.mjs";
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log("FAIL", name, extra === undefined ? "" : JSON.stringify(extra)); } };
const same = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), [a, b]);

/* inventory: paths counted, values never stored */
const inv = fieldInventory([{ a: 1, b: { c: "secret-value" }, markets: [{ id: 189, lastOddsChangeTime: 5 }, { id: 187 }] }, { a: 2, ground: { name: "Clay" } }]);
same("inventory counts field paths across payloads", [inv.payloads, inv.seen.a, inv.seen["b.c"], inv.seen["markets[].id"], inv.seen["markets[].lastOddsChangeTime"], inv.seen["ground.name"]], [2, 2, 1, 2, 1, 1]);
ok("inventory stores no values", !JSON.stringify(inv).includes("secret-value") && !JSON.stringify(inv).includes("Clay"), inv);
same("serve value ids are keys only, sorted", serveValueIds({ values: { 141: { value: {} }, 9999: { value: {} }, 137: {} } }), ["137", "141", "9999"]);
same("serve value ids absent is empty, not invented", serveValueIds(null), []);

/* coverage counters over served events (packed lines: index 9 = changedAt, 10/11 = prices, counted only) */
const now = 1_800_000_000_000;
const ev = (cat, L, extra) => Object.assign({ id: "sr:match:1", t: now + 3600e3, cat, tn: "X", h: "A", a: "B", L, M: {}, la: now - 60e3 }, extra || {});
const line = (k, changedAt, p1, p2) => [k, 22.5, "189", "total=22.5", "12", p1 ? 1 : 0, "13", p2 ? 1 : 0, 1, changedAt, p1, p2, 1];
const cov = coverageCounters([
  ev("ATP", [line("tg", now - 10 * 60e3, 1.9, 1.9), line("gh", now - 45 * 60e3, 2.0, null)]),
  ev("Challenger", [line("tg", null, null, null)], { ql: 1, kept: { surface: "clay" } }),
  ev("ATP", []),
], now);
same("fixtures and lines counted", [cov.fixtures, cov.withLines, cov.lines], [3, 2, 3]);
same("prices present counted, never valued", [cov.pricesPresent, cov.pricesMissing], [3, 3]);
ok("counter object carries no price value", !JSON.stringify(cov).includes("1.9"), cov);
same("quote time present/missing", [cov.quoteAtPresent, cov.quoteAtMissing], [2, 1]);
same("quote age buckets", cov.quoteAge, { fresh30: 1, stale30to90: 1, over90: 0, future: 0, unknown: 1 });
same("by category and market", [cov.byCat.ATP.fixtures, cov.byCat.Challenger.qualifying, cov.byMarket.tg.lines, cov.byMarket.gh.pricesPresent], [2, 1, 2, 1]);
same("surface known only when kept field says so", [cov.surfaceKnown, cov.surfaceUnknown], [1, 2]);
const merged = mergeCounters(cov, cov);
same("merge doubles counts", [merged.fixtures, merged.byMarket.tg.lines, merged.quoteAge.fresh30], [6, 4, 2]);

/* season drop counters: listed vs kept vs dropped, no silent loss */
const match = (id, extra) => Object.assign({ _id: id, _tid: 7, time: { uts: 1750000000 }, teams: { home: { uid: 11, name: "A, Al" }, away: { uid: 12, name: "B, Bo" } }, result: { winner: "home", home: 2, away: 0 }, periods: { p1: { home: 6, away: 4 }, p2: { home: 6, away: 3 }, ft: { home: 2, away: 0 } } }, extra || {});
const day = readDay({ data: { sport: { realcategories: [{ name: "ATP", tournaments: [{ _tid: 7, name: "ATP X", matches: [match(1), match(2, { walkover: true }), match(3, { teams: { home: { uid: 11, name: "A / C" }, away: { uid: 12, name: "B, Bo" } } })] }] }] } } });
same("season day counters account for every listed match", [day.counts.listed, day.counts.kept, day.counts.dropped], [3, 1, 2]);
const player = readPlayer({ data: { matches: [match(4), match(5, { canceled: true })], tournaments: { 7: { name: "ATP X" } }, uniquetournaments: {}, realcategories: {} } });
same("season player counters account for every match", [player.counts.listed, player.counts.kept, player.counts.dropped], [2, 1, 1]);

console.log(`evidence-coverage: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
