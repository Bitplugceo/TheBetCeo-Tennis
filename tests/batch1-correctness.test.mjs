/* Batch 1 correctness (owner decisions 1-3, 16 of 31 Dec 2026): exhibition/juniors/unknown blocked,
   qualifying flagged, first-set markets set 1 only, one line-sanity rule for all three books,
   price freshness + push counted at the price gate, earned verified. Made-up answers only. */
import fs from "node:fs"; import { createRequire } from "node:module";
import { readSplit } from "../tools/split-text.mjs";
import * as L from "../worker/sb-lines.js"; import * as F from "../worker/match-list.js";
const need = createRequire(import.meta.url), P = need("../shared/price-rule.js"), R = need("../shared/price-receipt.js");
const file = (f) => readSplit(f);
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 400))); } };
const M = 60e3, T = Date.now();

/* 1. scope blocks, worker side */
const B = L.leagueBlockReason;
ok("exhibition blocked by category and by tournament", B("Exhibition", "Exhibition Event Singles", "A", "B") === "exhibition" && B("ATP", "Exhibition Doha Singles", "A", "B") === "exhibition");
ok("juniors blocked explicitly", B("ATP", "Australian Open Junior Boys Singles", "A", "B") === "junior" && B("WTA", "Wimbledon Girls Singles", "A", "B") === "junior" && B("Junior", "Cup Singles", "A", "B") === "junior");
ok("unknown category is NO PLAY, known scope still plays", B("United Cup", "United Cup", "France", "Italy") === "unknown" && B("Other", "Cup", "A", "B", "BET_RADAR") === "unknown" && B("", "Cup", "A", "B") === "unknown"
  && ["ATP", "WTA", "Challenger", "WTA 125K", "UTR Men", "UTR Women", "Davis Cup", "Billie Jean King Cup"].every((c) => B(c, c + " Event Singles", "A, B", "C, D") === ""));
ok("qualifying is flagged, not blocked", typeof L.qualifyingOf === "function" && L.qualifyingOf("ATP", "Doha Qualification Men Singles") === true && L.qualifyingOf("ATP", "Doha Men Singles") === false && B("ATP", "Doha Qualification Men Singles", "A", "B") === "");

/* 1b. scope blocks, page side (same words) */
{ const src = file("parts/16-debug/01-tn-data.js"), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
  const run = new Function("TN_LEAGUES", cut("function normLeagueName", "const TN_LEAGUES") + cut("function tnQualifying", "TN_DATA.tours.forEach") + "; return { block: tnLeagueBlock, add: addLeague, qual: typeof tnQualifying === 'function' ? tnQualifying : null };")({});
  ok("page blocks exhibition/junior/unknown the same way", run.block("Exhibition", "Exhibition Singles") === "exhibition" && run.block("ATP", "Junior Boys Singles") === "junior" && run.block("United Cup", "United Cup") === "unknown" && run.block("ATP", "Doha Singles") === "");
  const q = run.add("sr:tournament:1", "ATP - Doha Qualification Men Singles", "ATP"), m = run.add("sr:tournament:2", "ATP - Doha Men Singles", "ATP");
  ok("page league carries the qualifying flag", !!q && q.qual === true && !!m && !m.qual && run.qual && run.qual("ATP", "Doha Qualification") === true, [q, m]); }

/* 2+3. books join through matchOf: set 1 only, whole/half sane lines only, for every book */
{ const g = { id: "81", at: T + 5 * 3600e3, home: "Holger Hometown", away: "Alex Awaycity", cn: "ATP", tn: "Paris, France" };
  const copy = (book, p, shut) => ({ v: 1, book, at: T - M, start: g.at, home: g.home, away: g.away, p, ...(shut ? { shut } : {}) });
  const only2 = F.matchOf(g, null, [copy("bangbet", { "204:2|10.5": [1.85, 1.9], "203:2|1.5": [1.9, 1.9] })], null, null, T);
  ok("204:2 / 203:2 never serve as first-set", !only2.L.length && !only2.M.ft && !only2.M.fh && only2.ask === 1, only2);
  const both = F.matchOf(g, null, [copy("bangbet", { "204:1|9.5": [1.85, 1.9], "204:2|10.5": [1.85, 1.9] })], null, null, T);
  ok("set 1 stands, set 2 does not join it", both.L.length === 1 && both.L[0][0] === "ft" && both.L[0][1] === 9.5 && both.L[0][3] === "setnr=1|total=9.5", both.L);
  const quarter = F.matchOf(g, null, [copy("bangbet", { "189|22.25": [1.9, 1.9] }), copy("superbet", { "189|99.5": [1.9, 1.9], "187|30.5": [1.9, 1.9] })], null, null, T);
  ok("quarter and impossible lines rejected from Bangbet and Superbet too", !quarter.L.length && quarter.ask === 1, quarter);
  const mixed = F.matchOf(g, null, [copy("bangbet", { "189|22.5": [1.9, 1.9] }), copy("superbet", { "189|22.25": [1.9, 1.9] })], null, null, T);
  ok("a quarter line at another book does not confirm or pollute the main line", mixed.L.length === 1 && mixed.L[0][1] === 22.5 && !(mixed.ot && mixed.ot.tg), mixed);
  const shutQ = F.matchOf(g, null, [copy("bangbet", {}, { "204:2|10.5": T - M, "189|22.25": T - M })], null, null, T);
  ok("closed set-2 / quarter boxes stay out too", !shutQ.L.length && shutQ.ask === 1, shutQ); }

/* 4+5. price gate: freshness, stale margin, push counted */
{ const src = file("parts/08-engine/02-v2-evaluate.js"), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
  const run = (rows) => new Function("window", "AppState", "PriceRule", "PriceReceipt", "isFiniteVal", cut("function tnReceipt(", "function tnV2HalfRows(") + ";return tnPriceRows;")(
    { __bbSportyRaw: { eventId: "7", sbAll: [{ tnKey: "tg", line: 22.5, marketId: "189", specifier: "total=22.5", s1: { outcomeId: "12", open: true, paid: 2.0 }, s2: { outcomeId: "13", open: true, paid: 2.0 } }] } },
    { fixture: { eventId: "7" } }, P, R, (v) => typeof v === "number" && Number.isFinite(v))(rows);
  const row = (o) => Object.assign({ marketKey: "tg", side: "UNDER", line: 22.5, pSide: 0.6, push: 0, pick: "UNDER 22.5", reason: "", meta: { source: "Bangbet", at: T - M } }, o);
  const [fresh, stale91, staleSmall, staleBig, pushAll, noTime] = run([
    row(), row({ meta: { source: "Bangbet", at: T - 91 * M } }),
    row({ pSide: 0.505, meta: { source: "Bangbet", at: T - 45 * M } }),
    row({ pSide: 0.6, meta: { source: "Bangbet", at: T - 45 * M } }),
    row({ push: 1 }), row({ meta: { source: "Bangbet" } })]);
  ok("fresh price that pays still plays", fresh.pick === "UNDER 22.5" && fresh.paid === 2.0, fresh);
  ok("quote older than 90 min is no price, NO PLAY", stale91.pick === "NO PLAY" && !stale91.paid, stale91);
  ok("30-90 min needs the bigger edge (placeholder margin)", staleSmall.pick === "NO PLAY" && staleBig.pick === "UNDER 22.5", [staleSmall.pick, staleBig.pick]);
  ok("push counted: a line that can only push never plays", pushAll.pick === "NO PLAY", pushAll);
  ok("no quote time is no price, never invented", noTime.pick === "NO PLAY" && !noTime.paid, noTime); }

/* 6. earned verified from the other books' main lines (ot), not hardcoded */
{ const src = file("parts/08-engine/02-v2-evaluate.js"), i = src.indexOf("function tnLineVerified(");
  const fn = i < 0 ? null : new Function(src.slice(i, src.indexOf("\n}", i) + 2) + ";return tnLineVerified;")();
  ok("verified earned: alone or confirmed near, not when every other book is far", !!fn && fn(null, 22.5) === true && fn({ superbet: 22.5 }, 22.5) === true && fn({ superbet: 21.5 }, 22.5) === true && fn({ superbet: 19.5, sportybet: 18.5 }, 22.5) === false);
  ok("the page uses the earned value, not a hardcoded true", !/verified: true/.test(file("parts/05-games-and-lines/02-v2-fetch-lines.js")) && /tnLineVerified\(/.test(file("parts/05-games-and-lines/02-v2-fetch-lines.js"))); }

console.log(`batch1 correctness: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
