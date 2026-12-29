/* LOCKED NOTE #1366 (LOCKED #1366): issue 615, LOCKED NOTE #1368 (LOCKED #1368): issue 765, LOCKED NOTE #1371 (LOCKED #1371): issue 897, LOCKED NOTE #1372 (LOCKED #1372): issue 898, LOCKED NOTE #1376 (LOCKED #1376): issue 1127, LOCKED NOTE #1377 (LOCKED #1377): issue 1128, LOCKED NOTE #1378 (LOCKED #1378): issue 1129, LOCKED NOTE #1379 (LOCKED #1379): issue 1130, LOCKED NOTE #1383 (LOCKED #1383): issue 1273, LOCKED NOTE #1384 (LOCKED #1384): issue 1274, LOCKED NOTE #1386 (LOCKED #1386): issue 1336, LOCKED NOTE #1387 (LOCKED #1387): issue 1413, LOCKED NOTE #1390 (LOCKED #1390): issue 1722, LOCKED NOTE #1398 (LOCKED #1398): issue 1995, LOCKED NOTE #1401 (LOCKED #1401): issue 2176, LOCKED NOTE #1404 (LOCKED #1404): issue 2237, LOCKED NOTE #1405 (LOCKED #1405): issue 2303, LOCKED NOTE #1408 (LOCKED #1408): issue 2391, LOCKED NOTE #1409 (LOCKED #1409): issue 2392. Fixed for good, see LOCKED-NOTES.md. */
/* TN-CB-FALLBACK-V1: while the SportyBet snapshot is old, Cloudbet tennis matches are served under their SportyBet
   identity (Sportradar match id = SportyBet event id) with SportyBet market ids, specifiers and outcome ids; only
   Cloudbet keys checked live are used; Cloudbet's line stands before SportyBet's. Run: node tests/cb-fallback.test.mjs */
import { buildSupplement, servedSnapshot, srCompactDay, srPair, snapshotAgeMs, SB_FRESH_MS } from "../worker/cb-fallback.js";
import { VERIFIED_KEYS } from "../worker/cloudbet-map.js";
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const now = Date.parse("2026-12-19T12:00:00Z"), t1 = now + 3 * 3600e3, uts = Math.floor(t1 / 1000);
/* Sportradar shape as read live on 19 Dec 2026 (UTR Loughborough): ids map to SportyBet's tid / catId / hid */
const srJs = { doc: [{ data: { sport: { realcategories: [{ _id: 2516, name: "UTR Men", tournaments: [{ _utid: 46681, name: "UTR PTT Loughborough Men 01, Group C", matches: [
  { _id: 77949394, _dt: { uts }, teams: { home: { name: "Weir, Phoenix", uid: 812372 }, away: { name: "Worthington, Ilias Hirani", uid: 1111147 } } },
  { _id: 77949400, _dt: { uts }, teams: { home: { name: "Smith, John", uid: 1 }, away: { name: "Brown, Adam", uid: 2 } } }] }] },
  { _id: 9, name: "ITF Men", tournaments: [{ _utid: 5, name: "ITF M15", matches: [{ _id: 1, _dt: { uts }, teams: { home: { name: "Itf, One", uid: 3 }, away: { name: "Itf, Two", uid: 4 } } }] }] }] } } }] };
const sr = srCompactDay(srJs);
ok(sr.length === 3 && sr[0].tid === "sr:tournament:46681" && sr[0].catId === "sr:category:2516" && sr[0].hid === "sr:competitor:812372", "Sportradar day compacted with SportyBet-shaped ids: " + JSON.stringify(sr[0]));
const sel = (o, params, price) => ({ outcome: o, params, price, status: "SELECTION_ENABLED" });
const cbEv = (id, h, a, markets) => ({ id, home: { name: h }, away: { name: a }, status: "TRADING", cutoffTime: new Date(t1).toISOString(), markets, _comp: { key: "tennis-utr", name: "UTR Loughborough", category: { name: "UTR Men" } } });
const mk = {
  "tennis.total_games": { submarkets: { "period=match": { selections: [sel("over", "total=22.5", 1.9), sel("under", "total=22.5", 1.9)] } } },
  "tennis.game_handicap": { submarkets: { "period=match": { selections: [sel("home", "handicap=-3.5", 1.85), sel("away", "handicap=-3.5", 1.95)] } } } };
const fixtures = [
  cbEv(1001, "Phoenix Weir", "Ilias Hirani Worthington", mk),            /* same order as Sportradar */
  cbEv(1002, "Adam Brown", "John Smith", mk),                             /* Cloudbet home = Sportradar away */
  cbEv(1003, "Nobody Here", "Someone Else", mk),                          /* no Sportradar match */
  cbEv(1004, "One Itf", "Two Itf", mk)];                                  /* ITF: never */
const deps = { cbFixtures: async () => ({ events: fixtures, errors: [] }), srDay: async () => sr };
const _saved = [...VERIFIED_KEYS]; VERIFIED_KEYS.clear();
const s0 = await buildSupplement(deps, now);
ok(s0.n === 0 && s0.skipped.noLines === 2, "no verified Cloudbet keys: nothing is served (" + JSON.stringify(s0.skipped) + ")");
_saved.forEach((k) => VERIFIED_KEYS.add(k));
ok(VERIFIED_KEYS.has("tennis.total_games|tg") && VERIFIED_KEYS.has("tennis.game_handicap|gh"), "TN-CB-KEYS-V1: total games and game handicap are checked keys");
const sup = await buildSupplement(deps, now);
ok(sup.n === 2 && sup.skipped.noSportradar === 1 && sup.skipped.league === 1, "two matches served, unmatched and ITF left out: " + JSON.stringify(sup.skipped));
const a = sup.events.find((e) => e.id === "sr:match:77949394"), b = sup.events.find((e) => e.id === "sr:match:77949400");
ok(a && a.src === "cloudbet" && a.cbId === "1001" && a.tid === "sr:tournament:46681" && a.hid === "sr:competitor:812372" && a.h === "Weir, Phoenix", "served under the SportyBet id with SportyBet identity");
const line = (e, k) => e.L[e.M[k][0]];
ok(a && JSON.stringify(line(a, "tg").slice(0, 8)) === JSON.stringify(["tg", 22.5, "189", "total=22.5", "12", 1, "13", 1]), "total games -> SportyBet 189 total=22.5, outcomes 12/13: " + JSON.stringify(a && line(a, "tg")));
ok(a && JSON.stringify(line(a, "gh").slice(0, 8)) === JSON.stringify(["gh", -3.5, "187", "hcp=-3.5", "1714", 1, "1715", 1]), "game handicap -> SportyBet 187 hcp=-3.5, outcomes 1714/1715: " + JSON.stringify(a && line(a, "gh")));
ok(b && JSON.stringify(line(b, "gh").slice(0, 8)) === JSON.stringify(["gh", 3.5, "187", "hcp=3.5", "1714", 1, "1715", 1]), "swapped players: handicap from Sportradar's home side (+3.5), open flags only: " + JSON.stringify(b && line(b, "gh")));
const snap = { v: 2, at: now - 2 * 3600e3, pageAt: { 1: now - 2 * 3600e3 }, events: [{ id: "sr:match:77949394", t: t1, tid: "sr:tournament:46681", tn: "UTR Loughborough M01", L: [["tg", 21.5, "189", "total=21.5", "12", 1, "13", 1, 1, null]], M: { tg: [0, "main"] } }] };
ok(snapshotAgeMs(snap, now) > SB_FRESH_MS, "a 2-hour-old snapshot counts as old");
/* Design: Cloudbet's line first; SportyBet's copy gives only what Cloudbet does not list */
const old = servedSnapshot(snap, sup, now), fresh = servedSnapshot(Object.assign({}, snap, { at: now - 10 * 60e3, pageAt: { 1: now - 10 * 60e3 } }), sup, now), none = servedSnapshot(null, sup, now);
const same = (s) => s.events.filter((e) => e.id === "sr:match:77949394");
ok(old.n === 2 && same(old).length === 1 && same(old)[0].src === "cloudbet", "an old SportyBet copy: the match comes from Cloudbet, once");
ok(fresh.n === 2 && same(fresh).length === 1 && same(fresh)[0].src === "cloudbet" && line(same(fresh)[0], "tg")[1] === 22.5, "a match both list: Cloudbet's line, also beside a SportyBet copy of just now");
{ const s2 = JSON.parse(JSON.stringify(snap)); s2.events[0].L.push(["sh", -1.5, "188", "hcp=-1.5", "1714", 1, "1715", 1, 1, null]); s2.events[0].M.sh = [1, "main"];
  const at = (min) => servedSnapshot(Object.assign({}, s2, { at: now - min * 60e3, pageAt: { 1: now - min * 60e3 } }), sup, now), x = same(at(10))[0], y = same(at(100))[0], n = a.L.length;
  ok(x.src === "cloudbet" && x.L.length === n + 1 && line(x, "sh")[1] === -1.5 && line(x, "tg")[1] === 22.5 && line(x, "gh")[1] === -3.5, "a market only SportyBet lists is added while its copy is fresh, with its main line");
  ok(y.L.length === n && !y.M.sh && a.L.length === n && !a.M.sh, "an old copy adds nothing, and the stored list is not changed"); }
ok(none && none.n === 2, "no SportyBet copy at all: every Cloudbet match is served");
ok(srPair(sr, "Phoenix Weir", "Ilias Hirani Worthington", t1 + 5 * 3600e3) === null, "a start more than 3 hours apart is not paired");
/* TN-CB-KEYS-V1: the real Cloudbet answer of 21 Dec 2026 (UTR Loughborough, event 37763984, trimmed): period= repeats */
{
  const { mapEvent, pickMain } = await import("../worker/cloudbet-map.js");
  const fs = await import("fs");
  const real = JSON.parse(fs.readFileSync(new URL("./fixtures/cloudbet-tennis-20261221.json", import.meta.url)));
  const mm = pickMain(mapEvent(real).lines.filter((l) => l.verified));
  ok(mm.gh && mm.gh.line === -4.5 && mm.gh.s1.odds === 1.83 && mm.gh.s2.odds === 1.81, "real: full-match game handicap (period=default&...&set5) -> gh -4.5 1.83/1.81");
  ok(mm.tg && mm.tg.line === 19.5 && mm.tg.s1.odds === 1.75, "real: full-match total games -> tg 19.5");
  ok(mm.sh && mm.sh.line === -1.5, "real: set handicap -> sh -1.5");
  ok(mm.fh && mm.fh.line === -2.5 && mm.ft && mm.ft.line === 9.5, "real: 1st set game handicap -2.5 and total games 9.5 (period=set1&period=wo, set=1)");
  ok(!mm.mw && !mm.fw && !mm.ts, "real: deleted markets (winner, set winner, total sets) are never verified");
}
/* weak tests of the list, part 10 */
{ const j = JSON.stringify, H = 3600e3, K = await import("../worker/cb-fallback.js"), { mapEvent, orient } = await import("../worker/cloudbet-map.js"), fs = await import("fs"), ids = (s) => s.events.map((e) => e.id).sort().join(), both = "sr:match:77949394,sr:match:77949400", minutes = (n) => servedSnapshot(Object.assign({}, snap, { at: now - n, pageAt: { 1: now - n } }), sup, now);
  const TG = ["tg", 22.5, "189", "total=22.5", "12", 1, "13", 1, 1, null], GH = ["gh", -3.5, "187", "hcp=-3.5", "1714", 1, "1715", 1, 1, null], GHx = ["gh", 3.5, "187", "hcp=3.5", "1714", 1, "1715", 1, 1, null], bare = (l) => l.slice(0, 10), sorted = (e) => j(e.L.map(bare).sort((x, y) => (x[0] < y[0] ? 1 : -1)));
  ok(j([line(a, "tg"), line(a, "gh"), line(b, "gh")].map(bare)) === j([TG, GH, GHx]) && [line(a, "tg"), line(a, "gh")].every((l) => l[10] > 1 && l[11] > 1), "#615 the whole line, the mark of the main one too: " + j([line(a, "tg"), line(b, "gh")]));
  ok(sorted(a) === j([TG, GH]) && sorted(b) === j([TG, GHx]) && [old, none].every((s) => sorted(same(s)[0]) === j([TG, GH])) && [a, b].every((e) => Object.keys(e.M).sort().join() === "gh,tg"), "#1127 #1128 these lines and no others, whatever the age of SportyBet's copy: " + j([a.L, same(old)[0].L]));
  ok(j([b.h, b.a, b.hid, b.aid, b.tid, b.catId, b.cat, b.cbId, b.src, b.t]) === j(["Smith, John", "Brown, Adam", "sr:competitor:1", "sr:competitor:2", "sr:tournament:46681", "sr:category:2516", "UTR Men", "1002", "cloudbet", uts * 1000]), "#765 the match the other way round: its names and numbers from Sportradar's side, as its handicap: " + j(b));
  ok([sup, old, fresh, none].every((s) => s.events.length === s.n && ids(s) === both), "#898 #1722 the number is that of the list, and the two matches are two different ones: " + j([sup, old, fresh, none].map(ids)));
  ok(j([...VERIFIED_KEYS].sort()) === j(["tennis.game_handicap_in_set|fh", "tennis.game_handicap|gh", "tennis.set_handicap|sh", "tennis.total_games_in_set|ft", "tennis.total_games|tg"]), "#897 these five markets are checked and no other: " + [...VERIFIED_KEYS]);
  /* both sides of the time limit, and two that are equally good */
  const P = (dt, list = sr) => { const r = srPair(list, "Phoenix Weir", "Ilias Hirani Worthington", t1 + dt); return r && r.g.id; }, other = (dt) => Object.assign({}, sr[0], { id: 5, uts: uts + dt / 1000 });
  ok(P(-3 * H) === 77949394 && P(3 * H) === 77949394 && P(-3 * H - 1) === null && P(3 * H + 1) === null && P(-5 * H) === null, "#1130 three hours either way is the same match, more is none: " + j([P(-3 * H), P(3 * H), P(-3 * H - 1), P(3 * H + 1)]));
  ok(P(0, sr.concat(other(0))) === null && P(0, sr.concat(other(H))) === null && P(0, sr.concat(other(2.5 * H))) === 77949394 && P(2.5 * H, sr.concat(other(2.5 * H))) === 5, "#2392 two that fit equally well: none is taken; one that fits clearly better: that one: " + j([P(0, sr.concat(other(0))), P(0, sr.concat(other(2.5 * H)))]));
  /* what is closed, given up or already on */
  const fx = (id, o) => Object.assign(cbEv(id, "Phoenix Weir", "Ilias Hirani Worthington", mk), o), of = async (events, more) => buildSupplement(Object.assign({ cbFixtures: async () => ({ events, errors: [] }), srDay: async () => sr }, more), now);
  { const x = await of(["FINISHED", "SUSPENDED", "CANCELLED"].map((s, i) => fx(i, { status: s }))); ok(x.n === 0 && x.events.length === 0 && x.skipped.started === 3, "#1273 a match that is not open for bets is not served: " + j([x.n, x.skipped])); }
  { const m = JSON.parse(j(mk)); m["tennis.total_games"].submarkets["period=match"].selections.forEach((s) => { s.status = "SELECTION_DISABLED"; }); m["tennis.game_handicap"].submarkets["period=match"].selections.unshift(...["home", "away"].map((o) => ({ outcome: o, params: "handicap=-9.5", price: 1.9, status: "SELECTION_DISABLED" })));
    const x = await of([fx(1, { markets: m })]), e = x.events[0]; ok(x.n === 1 && e.L.filter((l) => l[0] === "tg").every((l) => l[5] === 0 && l[7] === 0) && j(e.L.filter((l) => l[0] === "gh").map(bare)) === j([GH]) && e.L.filter((l) => l[0] === "tg").every((l) => l[10] === null && l[11] === null), "#1273 a closed total is not open, a closed handicap beside an open one is left out: " + j(e && e.L)); }
  { const x = await of([fx(1, { cutoffTime: new Date(now - H).toISOString() }), fx(2, { cutoffTime: new Date(now).toISOString() }), fx(3)]); ok(x.n === 1 && x.events[0].cbId === "3" && x.skipped.started === 2, "#1413 a match that has started, also one that starts now, is left out: " + j([x.events.map((e) => e.cbId), x.skipped])); }
  /* which days are asked */
  { const asked = [], sd = [], late = Date.parse("2026-12-19T23:30:00Z"), g = Object.assign({}, sr[0], { uts: late / 1000 }), x = await of(null, { cbFixtures: async (d) => { asked.push(...d); return { events: [fx(1), fx(2, { cutoffTime: new Date(late).toISOString(), home: { name: "John Smith" }, away: { name: "Adam Brown" } })], errors: [] }; }, srDay: async (d) => { sd.push(d); return d === "2026-12-20" ? [Object.assign({}, sr[1], { uts: late / 1000 + 3600 })] : d === "2026-12-19" ? [sr[0]] : []; } });
    ok(asked.join() === "2026-12-19,2026-12-20,2026-12-21", "#1336 Cloudbet is asked for today and the next two days: " + asked); ok(sd.sort().join() === "2026-12-19,2026-12-20" && ids(x) === both, "#1336 Sportradar for the day of the match, and for the next one near midnight, each once: " + j([sd, ids(x)]));
    ok(x.events.find((e) => e.id === "sr:match:77949400").t === late + 3600e3, "#2303 the start is Sportradar's, the one the match is booked under: " + j(x.events.map((e) => e.t))); }
  /* the age of SportyBet's copy, to the second, and for each of its pages */
  const extra = ["sh", -1.5, "188", "hcp=-1.5", "1714", 1, "1715", 1, 1, null], sbEv = (id, pg, t) => ({ id, t, pg, tid: "sr:tournament:46681", tn: "UTR Loughborough M01", L: [["tg", 21.5, "189", "total=21.5", "12", 1, "13", 1, 1, null], extra], M: { tg: [0, "main"], sh: [1, "main"] } }), has = (s, id) => s.events.find((e) => e.id === id).L.some((l) => l[0] === "sh"), two = both.split(",");
  ok(SB_FRESH_MS === 90 * 60e3 && [SB_FRESH_MS, SB_FRESH_MS + 1].map((ms) => has(servedSnapshot({ v: 2, at: now - ms, pageAt: { 1: now - ms }, events: [sbEv(two[0], 1, t1)] }, sup, now), two[0])).join() === "true,false", "#1274 ninety minutes old is fresh, one moment more is not");
  { const T1 = now - 100 * 60e3, T2 = now - 5 * 60e3, s = servedSnapshot({ v: 2, at: T2, pageAt: { 1: T1, 2: T2 }, events: [sbEv(two[0], 1, t1), sbEv(two[1], 2, t1 + H), sbEv("sr:match:555", 1, t1 + 2 * H), sbEv("sr:match:556", 2, t1 + 3 * H)] }, sup, now), e = (id) => s.events.find((x) => x.id === id);
    ok(!has(s, two[0]) && has(s, two[1]) && e("sr:match:555").la === T1 && e("sr:match:556").la === T2, "#2176 the age of its own page counts for each match: " + j([has(s, two[0]), has(s, two[1]), e("sr:match:555"), e("sr:match:556")]));
    ok(s.n === 4 && s.events.length === 4 && s.events.map((x) => x.t).join() === [uts * 1000, uts * 1000, t1 + 2 * H, t1 + 3 * H].join() && e("sr:match:555").src !== "cloudbet" && line(e("sr:match:555"), "tg")[1] === 21.5 && line(e("sr:match:555"), "sh")[1] === -1.5, "#2391 #2303 a match only SportyBet has is served with its own start and its own lines; one both have with the start of Cloudbet's: " + j(s.events.map((x) => [x.id, x.t])));
    const alone = servedSnapshot({ v: 2, at: T2, pageAt: { 1: T2 }, events: [sbEv("sr:match:555", 1, t1)] }, Object.assign({}, sup, { events: [], n: 0 }), now); ok(alone.n === 1 && alone.events[0].id === "sr:match:555", "#2391 also when Cloudbet has nothing at all"); }
  /* a match Cloudbet leaves out for a moment */
  { const e = (id, t, la) => Object.assign({ id, t, L: [], M: {} }, la ? { la } : null), prev = { at: now - H, events: [e("gone", t1), e("both", t1 + 1), e("started", now), e("old", t1, now - K.KEEP_MS), e("nearly", t1 + 2, now - K.KEEP_MS + 1)] }, was = j(prev), r = K.keepMissing({ ok: true, at: now, n: 2, events: [e("both", t1 + 5), e("new", now + 1)] }, prev, now);
    ok(K.KEEP_MS === 3 * H && r.events.map((x) => x.id).join() === "new,gone,nearly,both" && r.n === 4 && r.kept === 2, "#1995 kept for three hours while it has not started, in order of the start; what is there again counts as new: " + j(r));
    ok(r.events.find((x) => x.id === "gone").la === now - H && r.events.find((x) => x.id === "nearly").la === now - K.KEEP_MS + 1 && r.events.find((x) => x.id === "both").t === t1 + 5 && r.ok && r.at === now && j(prev) === was, "#1995 it keeps the time of its last reading, and the stored list is not changed: " + j(r.events)); }
  /* the real answer: every side of every market, and two player totals that are made up */
  { const real = JSON.parse(fs.readFileSync(new URL("./fixtures/cloudbet-tennis-20261221.json", import.meta.url))), see = (sw) => K.sbLinesFromCloudbet(real, sw).map((l) => [l.tnKey, l.line, l.marketId, l.specifier, l.s1.odds, l.s1.outcomeId, l.s2.odds, l.s2.outcomeId, l.suspended, l.favourite].join(" ")).sort().join("|");
    const want = ["fh -2.5 203 setnr=1|hcp=-2.5 2.14 1714 1.58 1715 false true", "ft 9.5 204 setnr=1|total=9.5 2.14 12 1.58 13 false true", "gh -4.5 187 hcp=-4.5 1.83 1714 1.81 1715 false true", "sh -1.5 188 hcp=-1.5 1.73 1714 1.91 1715 false true", "tg 19.5 189 total=19.5 1.75 12 1.89 13 false true"], turned = ["fh 2.5 203 setnr=1|hcp=2.5 1.58 1714 2.14 1715 false true", "ft 9.5 204 setnr=1|total=9.5 2.14 12 1.58 13 false true", "gh 4.5 187 hcp=4.5 1.81 1714 1.83 1715 false true", "sh 1.5 188 hcp=1.5 1.91 1714 1.73 1715 false true", "tg 19.5 189 total=19.5 1.75 12 1.89 13 false true"];
    ok(see(false) === want.join("|") && see(true) === turned.join("|"), "#1129 the price of each side stands at its own side, in all five markets, either way round: " + see(false) + " / " + see(true));
    real.markets["tennis.player_total_games"] = { submarkets: { "period=default&period=wo": { selections: ["home&total=10.5", "away&total=8.5"].flatMap((p, i) => ["over", "under"].map((o, k) => ({ outcome: o, params: "team=" + p, price: [[1.7, 2.1], [1.6, 2.3]][i][k], status: "SELECTION_ENABLED" }))) } } };
    const pl = mapEvent(real).lines.filter((l) => l.cbKey === "tennis.player_total_games"), s = (x) => x.map((l) => [l.tnKey, l.line, l.s1.odds, l.s2.odds, l.verified].join(" ")).sort().join("|"); ok(s(pl) === "pa 10.5 1.7 2.1 false|pb 8.5 1.6 2.3 false" && s(orient(pl, true)) === "pa 8.5 1.6 2.3 false|pb 10.5 1.7 2.1 false" && see(false) === want.join("|"), "#2237 the games of one player (made up, the real answer has none): known by the player, turned round with him, and not served while nobody has checked it: " + s(pl)); } }
console.log("tennis cloudbet-fallback tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
