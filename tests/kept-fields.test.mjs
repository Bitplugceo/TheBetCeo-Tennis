/* Batch 2 B2.2 keep-fields: fields already fetched stop being thrown away.
   Recording only — no probability, gate or pick change. Unverified fields
   (ace/DF/break-point ids, round, duration) stay inventory-only. */
import fs from "node:fs";
import { matchOf } from "../worker/match-list.js";
import { parseDetails, groundOfInfo } from "../worker/serve.js";
import { compactEvent, historyRow } from "../worker/results.js";
import { packMatch } from "../tools/season-store.mjs";
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log("FAIL", name, extra === undefined ? "" : JSON.stringify(extra)); } };
const same = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), [a, b]);
const src = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");

/* changedAt: SportyBet packed line index 9 survives the three-book join into the served list */
const now = 1_800_000_000_000, changedAt = now - 12 * 60e3;
const own = { id: "sr:match:42", t: now + 3600e3, cat: "ATP", catId: "sr:category:1", tid: "sr:tournament:9", tn: "ATP X", h: "Alpha, Al", a: "Beta, Bo", hid: "sr:competitor:11", aid: "sr:competitor:12", nm: 9,
  L: [["tg", 22.5, "189", "total=22.5", "12", 1, "13", 1, 1, changedAt, 1.9, 1.9, 1]], M: { tg: [0, "main"] } };
const { sportyCopy } = await import("../worker/book-lines.js");
const asEv = { eventId: own.id, estimateStartTime: own.t, homeTeamName: own.h, awayTeamName: own.a, markets: [{ id: "189", specifier: "total=22.5", status: 0, outcomes: [{ id: "12", paid: 1.9, isActive: 1 }, { id: "13", paid: 1.9, isActive: 1 }] }] };
const g = { id: "42", at: own.t, home: own.h, away: own.a, hi: "11", ai: "12", t: "9", tn: "ATP X", c: "1", cn: "ATP" };
const joined = matchOf(g, own, [sportyCopy(asEv, now - 60e3)], null, null, now);
same("changedAt kept through join at packed index 9", joined.L.map((x) => x[9]), [changedAt]);
/* a line from another book gets no invented quote time */
const bang = { v: 1, book: "bangbet", at: now - 30e3, start: own.t, home: own.h, away: own.a, p: { "189|22.5": [1.85, 1.95] }, shut: {}, own: {} };
const joined2 = matchOf(g, own, [bang, sportyCopy(asEv, now - 60e3)], null, null, now);
ok("newer other-book line keeps quoteAt honestly null", joined2.L.length === 1 && joined2.L[0][9] === null, joined2.L);

/* client unpack + receipt keep changedAt; gate time (meta.at) untouched */
ok("client unpack keeps changedAt", /tnSbUnpackLine[\s\S]{0,400}changedAt: x\[9\] \|\| null/.test(src("parts/04-data-sources/02-gismo-competition-meta.js")));
ok("lineMeta records quoteAt beside read time", /quoteAt: L\.changedAt \|\| null/.test(src("parts/05-games-and-lines/02-v2-fetch-lines.js")));
ok("receipt quoteAt is the bookmaker quote time when kept", /quoteAt: \(L && L\.changedAt\) \|\| m\.at/.test(src("parts/08-engine/02-v2-evaluate.js")));
ok("fixture keeps surface/indoor/level/bestOf/qual/tid as recorded kept fields, serving fields unchanged",
  /kept: \{ surface: tnSurfaceKey\(c\.surface \|\| c\.ground \|\| ""\), ground: String\(c\.ground \|\| ""\), indoor: typeof c\.indoor === "boolean" \? c\.indoor : null, competitionLevel: String\(c\.competitionLevel \|\| ""\), bestOf: tnBestOfValue\(c\.bestOf\) \|\| null, qual: c\.ql === 1, tid: c\.tid \|\| "" \}/.test(src("parts/05-games-and-lines/01-load-fixtures.js")));

/* serve: value-id inventory recorded; no ace/DF/BP field invented */
const vals = {}; for (const [id, v] of [["141", "30/45"], ["1410", "20/45"], ["1189", "25/45"], ["137", "18/25"], ["138", "12/20"], ["145", "8/10"], ["4242", "3/4"]]) vals[id] = { value: { home: v, away: v } };
const det = parseDetails({ values: vals });
ok("serve row still parses the 12 known fields", det && det.h.length === 12 && det.a.length === 12, det);
same("serve value ids inventoried, unknown id recorded not interpreted", det && det.valueIds, ["1189", "137", "138", "141", "1410", "145", "4242"]);
same("ground keeps raw name/main plus indoor flag", groundOfInfo({ tournament: { ground: { name: "Hardcourt indoor", main: "Hardcourt" } } }), { g: "Hardcourt indoor", main: "Hardcourt", indoor: true });
same("outdoor ground indoor false", groundOfInfo({ tournament: { ground: { name: "Red clay", main: "Clay" } } }).indoor, false);

/* worker history/season rows: nullable kept fields, old rows read as unknown */
const row = compactEvent({ eventId: "sr:match:7", estimateStartTime: now, homeTeamName: "A, Al", awayTeamName: "B, Bo", homeTeamId: "sr:competitor:11", awayTeamId: "sr:competitor:12", matchStatus: "Ended", status: 3, setScore: "2:0", gameScore: ["6:4", "6:3"], ground: { name: "Clay outdoor" }, sport: { category: { name: "ATP", tournament: { id: "sr:tournament:9", name: "ATP X", level: "250" } } } }, null);
same("compactEvent keeps ground/indoor/level", [row.ground, row.indoor, row.level], ["Clay outdoor", false, "250"]);
const hr = historyRow(row);
same("historyRow keeps surface/indoor/tid/level", [hr.surface, hr.indoor, hr.tid, hr.level], ["clay", false, "sr:tournament:9", "250"]);
const hrOld = historyRow({ id: "sr:match:8", t: now, cat: "ATP", tn: "ATP X", h: "A, Al", a: "B, Bo", st: "Ended", ss: "2:0", g: [[6, 4], [6, 3]] });
same("old row without kept fields reads unknown, never guessed", [hrOld.surface, hrOld.indoor, hrOld.tid, hrOld.level], [null, null, "", ""]);
const packed = packMatch({ _id: 9, _tid: 7, time: { uts: 1750000000 }, ground: { name: "Grass" }, teams: { home: { uid: 11, name: "A, Al" }, away: { uid: 12, name: "B, Bo" } }, result: { winner: "home", home: 2, away: 0 }, periods: { p1: { home: 6, away: 4 }, p2: { home: 6, away: 3 }, ft: { home: 2, away: 0 } } });
same("season tuple appends ground code at index 8, earlier indices unchanged", [packed.slice(0, 8), packed[8]], [[9, 1750000000, 7, 11, 12, [6, 6], [4, 3], 0], 3]);
const packedNoGround = packMatch({ _id: 10, _tid: 7, time: { uts: 1750000000 }, teams: { home: { uid: 11, name: "A, Al" }, away: { uid: 12, name: "B, Bo" } }, result: { winner: "home", home: 2, away: 0 }, periods: { p1: { home: 6, away: 4 }, p2: { home: 6, away: 3 }, ft: { home: 2, away: 0 } } });
same("season ground absent is 0 unknown", packedNoGround[8], 0);

console.log(`kept-fields: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
