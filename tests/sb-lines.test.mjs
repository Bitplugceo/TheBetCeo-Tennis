/* LOCKED NOTE #1413 (LOCKED #1413): issue 644, LOCKED NOTE #1415 (LOCKED #1415): issue 708, LOCKED NOTE #1417 (LOCKED #1417): issue 1064, LOCKED NOTE #1418 (LOCKED #1418): issue 1065, LOCKED NOTE #1419 (LOCKED #1419): issue 1066, LOCKED NOTE #1420 (LOCKED #1420): issue 1067, LOCKED NOTE #1421 (LOCKED #1421): issue 1068, LOCKED NOTE #1422 (LOCKED #1422): issue 1069, LOCKED NOTE #1423 (LOCKED #1423): issue 1070, LOCKED NOTE #1424 (LOCKED #1424): issue 1072, LOCKED NOTE #1429 (LOCKED #1429): issue 1302, LOCKED NOTE #1431 (LOCKED #1431): issue 1468, LOCKED NOTE #1432 (LOCKED #1432): issue 1469, LOCKED NOTE #1443 (LOCKED #1443): issue 2225, LOCKED NOTE #1444 (LOCKED #1444): issue 2319, LOCKED NOTE #1445 (LOCKED #1445): issue 2431. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #2044 (LOCKED #2044): issue 2019, LOCKED NOTE #2066 (LOCKED #2066): issue 2238. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #1599 (LOCKED #1599): issue 1071. Fixed for good, see LOCKED-NOTES.md. */
/* SportyBet line mapping, replayed on REAL SportyBet replies captured on 17 Dec 2026:
     tests/fixtures/sb-event-77651972.json   event reply, 24 markets (Fernandez v Ambrogi, Challenger La Paz 2)
     tests/fixtures/sb-list-186-187-189.json pcUpcomingEvents list with marketId=186,187,189 (trimmed to 5 events)
   Run: node tests/sb-lines.test.mjs */
import { readFileSync } from "node:fs";
import * as L from "../worker/sb-lines.js";

let pass = 0, fail = 0; const failures = [];
const ok = (n, c, d) => { if (c) pass++; else { fail++; failures.push(n + (d ? " — " + d : "")); } };
/* one early failure must not hide the rest: what stops the test is told beside what had failed until then */
process.on("uncaughtException", (e) => { failures.forEach((x) => console.log("  FAIL " + x)); console.log("  FAIL the test stopped at: " + String(e && e.stack || e).split("\n").slice(0, 2).join(" ")); console.log(`sb-lines tests: ${pass} passed, ${fail + 1} failed`); process.exit(1); });
const EV = JSON.parse(readFileSync(new URL("./fixtures/sb-event-77651972.json", import.meta.url)));
const LIST = JSON.parse(readFileSync(new URL("./fixtures/sb-list-186-187-189.json", import.meta.url)));
const e = EV.data || EV;

/* ---- one event, every market ---- */
const r = L.compactSbEvent(e, null);
ok("event kept (Challenger singles, pre-match)", r.ev && r.ev.eventId === "sr:match:77651972" && r.ev.h === "Fernandez, Bruno" && r.ev.a === "Ambrogi, Luciano Emanuel");
ok("league text exact", r.ev.league === "Challenger - ATP Challenger La Paz 2, Bolivia Men Singles", r.ev.league);
ok("no mapping issues on the real reply", r.ev.issues.length === 0, JSON.stringify(r.ev.issues));
const M = r.ev.main;
ok("all 7 engine markets found", L.TN_KEYS.length === 7 && L.TN_KEYS.every((k) => M[k]), Object.keys(M).join(","));
ok("Match Winner (186) and 1st Set Winner (202) are not engine markets: dropped", !M.mw && !M.fw && !r.ev.all.some((l) => l.marketId === "186" || l.marketId === "202") && L.mapMarket(e.markets.find((m) => m.id === "186")) === null);
ok("total sets (ts) not invented", !M.ts);
const chk = (k, line, p1, p2, mid, spec, o1, o2) => ok(`${k}: line ${line} @ ${p1}/${p2}`, M[k] && M[k].line === line && M[k].s1.odds === p1 && M[k].s2.odds === p2 && M[k].marketId === mid && M[k].specifier === spec && M[k].s1.outcomeId === o1 && M[k].s2.outcomeId === o2 && M[k].mainBy === "SportyBet main line" && !M[k].suspended, JSON.stringify(M[k]));
chk("sh", 1.5, 1.96, 1.75, "188", "hcp=1.5", "1714", "1715");
chk("gh", 3.5, 2.1, 1.65, "187", "hcp=3.5", "1714", "1715");
chk("tg", 22.5, 2, 1.72, "189", "total=22.5", "12", "13");
chk("pa", 9.5, 1.78, 1.93, "190", "total=9.5", "12", "13");
chk("pb", 12.5, 1.75, 1.96, "191", "total=12.5", "12", "13");
chk("fh", 1.5, 2.2, 1.61, "203", "setnr=1|hcp=1.5", "1714", "1715");
chk("ft", 9.5, 1.78, 1.97, "204", "setnr=1|total=9.5", "12", "13");
ok("set 2 winner ignored (setnr=2)", !r.ev.all.some((l) => l.specifier === "setnr=2"));
ok("markets 192/193/1055 ignored", !r.ev.all.some((l) => ["192", "193", "1055"].includes(l.marketId)));
ok("alternative total lines kept (7 game totals)", r.ev.all.filter((l) => l.tnKey === "tg").length === 7);
const negSh = r.ev.all.find((l) => l.tnKey === "sh" && l.line === -1.5);
ok("negative set handicap kept with sign: Home (-1.5) = A -1.5", negSh && negSh.s1.odds === 5.9 && negSh.s2.odds === 1.1);

/* ---- safety: wrong labels, suspended markets, inactive outcomes ---- */
const clone = (x) => JSON.parse(JSON.stringify(x));
const gh = clone(e.markets.find((m) => m.id === "187")); gh.outcomes[0].desc = "Home (-3.5)";
ok("handicap whose label disagrees with the specifier is refused", L.mapMarket(gh).issue);
const tg = clone(e.markets.find((m) => m.id === "189" && m.specifier === "total=22.5")); tg.outcomes[1].desc = "Under 23.5";
ok("total whose label disagrees is refused", L.mapMarket(tg).issue);
const SH = (m) => m.id === "188" && m.specifier === "hcp=1.5";
const sus = clone(e.markets.find(SH)); sus.status = 2;
let ml = L.mapMarket(sus); ok("suspended market: no prices, flagged suspended", ml.suspended && ml.s1.odds === null && ml.s2.odds === null);
const ina = clone(e.markets.find(SH)); ina.outcomes[1].isActive = 0;
ml = L.mapMarket(ina); ok("inactive outcome: that side has no price", ml.suspended && ml.s1.odds === 1.96 && ml.s2.odds === null);
const e2 = clone(e); e2.markets.find((m) => m.id === "189" && m.specifier === "total=22.5").status = 2;
const m2 = L.compactSbEvent(e2, null).ev.main.tg;
ok("main line suspended -> the most balanced open line (21.5)", m2.line === 21.5 && m2.mainBy === "most balanced open line", JSON.stringify(m2));
const e3 = clone(e); e3.markets.filter((m) => m.id === "189").forEach((m) => { m.status = 2; });
const m3 = L.compactSbEvent(e3, null).ev.main.tg;
ok("all totals suspended -> main shown as suspended, no price", m3.line === 22.5 && m3.suspended && m3.mainBy === "suspended" && m3.s1.odds === null);
const e4 = clone(e); e4.status = 1;
ok("started match is not in the snapshot", L.compactSbEvent(e4, null).skip === "not pre-match");

/* ---- leagues: ITF, doubles and simulations removed; everything else welcome ---- */
const B = L.leagueBlockReason;
ok("ITF category blocked", B("ITF", "ITF M15 Antalya") === "itf");
ok("ITF tournament name blocked", B("International", "ITF W35 Monastir") === "itf");
ok("BET_GENIUS feed blocked as ITF", B("Other", "Something", "A", "B", "BET_GENIUS") === "itf");
ok("doubles by tournament name", B("Challenger", "ATP Challenger La Paz 2, Bolivia Men Doubles") === "doubles");
ok("doubles by slash in names", B("ATP", "Cup", "Covato M / Voelzke G", "Brown P / Cooper S") === "doubles");
ok("Simulated Reality blocked", B("Simulated Reality Men", "SRL Doha") === "simulated");
ok("ATP / WTA / Challenger / WTA 125K / UTR / exhibitions allowed", ["ATP", "WTA", "Challenger", "WTA 125K", "UTR", "Exhibition", "Davis Cup", "Billie Jean King Cup"].every((c) => L.leagueAllowed(c, c + " Event Singles", "A, B", "C, D")));

/* ---- the real list page -> snapshot ---- */
const snap = L.buildSnapshot([LIST], { pages: 1, totalNum: 200 });
ok("snapshot keeps only the 2 La Paz singles matches", snap.n === 2 && snap.events.every((x) => /Singles$/.test(x.tn)), JSON.stringify(snap.events.map((x) => x.tn)));
ok("snapshot counts what it dropped", snap.skipped.itf === 2 && snap.skipped.doubles === 1, JSON.stringify(snap.skipped));
ok("snapshot sorted by start time", snap.events[0].t <= snap.events[1].t);
ok("snapshot carries meta", snap.v === 2 && snap.totalNum === 200 && snap.pages === 1 && snap.at > 0);
const fe = L.unpackEvent(snap.events.find((x) => x.id === "sr:match:77651972"));
ok("list: total 25.5 at status 2 is not usable", fe.all.find((l) => l.line === 25.5).suspended === true);
ok("list: main total is the favourite 22.5", fe.main.tg.line === 22.5 && fe.main.tg.s1.open && fe.main.tg.s2.open && !("odds" in fe.main.tg.s1), JSON.stringify(fe.main.tg));
ok("list: winner prices dropped (not an engine market)", !fe.main.mw && !fe.all.some((l) => l.marketId === "186"));

/* ---- one page per cron run, merged with the pages read before ---- */
{
  const page = (total, evs) => ({ bizCode: 10000, data: { totalNum: total, tournaments: [{ id: "sr:tournament:1", name: "ATP Challenger X, Y Men Singles", categoryName: "Challenger", events: evs }] } });
  const base = LIST.data.tournaments.flatMap((t) => t.events.map((e) => ({ e, t }))).find((x) => /Singles$/.test(x.t.name));
  const mk = (id, start) => Object.assign(JSON.parse(JSON.stringify(base.e)), { eventId: "sr:match:" + id, estimateStartTime: start, homeTeamName: "Home" + id + ", A", awayTeamName: "Away" + id + ", B",
    sport: Object.assign({}, base.e.sport, { category: Object.assign({}, base.e.sport && base.e.sport.category, { name: "Challenger", tournament: { id: "sr:tournament:1", name: "ATP Challenger X, Y Men Singles" } }) }) });
  const T0 = Date.UTC(2026, 11, 17, 16, 0), H = 3600e3;
  /* pages of 2 rows (size 2), 3 matches listed -> 2 pages */
  const s1 = L.mergeSnapshotPage(null, page(3, [mk(1, T0 + H), mk(2, T0 + 2 * H)]), 1, T0, 2);
  ok("merge: first page -> partial, reads page 2 next", s1.n === 2 && s1.partial === true && s1.nPages === 2 && s1.next === 2 && s1.at === T0 && s1.pageSize === 2, JSON.stringify({ n: s1.n, p: s1.partial, np: s1.nPages, nx: s1.next }));
  ok("merge: events remember their page", s1.events.every((c) => c.pg === 1));
  const s2 = L.mergeSnapshotPage(s1, page(3, [mk(3, T0 + 3 * H), mk(2, T0 + 2 * H)]), 2, T0 + 5 * 60e3, 2);
  ok("merge: second page keeps page 1, complete, wraps to page 1", s2.n === 3 && !s2.partial && s2.next === 1 && s2.pages === 2, JSON.stringify({ n: s2.n, p: s2.partial, nx: s2.next }));
  ok("merge: an event on two pages appears once (newest copy)", s2.events.filter((c) => c.id === "sr:match:2").length === 1 && s2.events.find((c) => c.id === "sr:match:2").pg === 2);
  ok("merge: `at` is the oldest page kept, newestAt the newest", s2.at === T0 && s2.newestAt === T0 + 5 * 60e3);
  ok("merge: sorted by start", s2.events.map((c) => c.id).join() === "sr:match:1,sr:match:2,sr:match:3");
  const s3 = L.mergeSnapshotPage(s2, page(3, [mk(4, T0 + 4 * H), mk(8, T0 + 5 * H)]), 1, T0 + 10 * 60e3, 2);
  ok("merge: re-reading page 1 replaces what page 1 had (match 1 gone)", !s3.events.some((c) => c.id === "sr:match:1") && s3.events.some((c) => c.id === "sr:match:4") && s3.events.some((c) => c.id === "sr:match:3"), JSON.stringify(s3.events.map((c) => c.id)));
  const s4 = L.mergeSnapshotPage(s3, page(3, [mk(5, T0 + 9 * H), mk(9, T0 + 10 * H)]), 1, T0 + 5 * H, 2);
  ok("merge: started matches and pages older than 4 h are dropped", s4.n === 2 && s4.events[0].id === "sr:match:5" && s4.partial === true, JSON.stringify(s4.events.map((c) => c.id)));
  { const g1 = L.mergeSnapshotPage(null, page(4, [mk(11, T0 + 20 * 60e3), mk(12, T0 + 2 * H)]), 1, T0, 2);
    const g2 = L.mergeSnapshotPage(g1, page(4, [mk(13, T0 + 3 * H), mk(14, T0 + 4 * H)]), 2, T0 + 40 * 60e3, 2);
    ok("merge: a row whose start just passed stays (kickoffs move) until its page is read again", g2.events.some((c) => c.id === "sr:match:11"), JSON.stringify(g2.events.map((c) => c.id)));
    const g3 = L.mergeSnapshotPage(g2, page(4, [mk(13, T0 + 3 * H), mk(14, T0 + 4 * H)]), 2, T0 + 85 * 60e3, 2);
    ok("merge: ... but not more than 60 min past its start", !g3.events.some((c) => c.id === "sr:match:11") && g3.events.some((c) => c.id === "sr:match:12")); }
  const s5 = L.mergeSnapshotPage(s2, page(2, [mk(6, T0 + 6 * H), mk(10, T0 + 7 * H)]), 1, T0 + 10 * 60e3, 2);
  ok("merge: slate shrinks to one page -> page 2 dropped, next is 1", s5.nPages === 1 && s5.next === 1 && !s5.partial && s5.n === 2);
  ok("merge: skipped counts summed over kept pages", typeof s2.skipped.itf === "number");
  /* one big page (250) holding the whole slate -> complete in one request */
  const big = L.mergeSnapshotPage(null, page(3, [mk(11, T0 + H), mk(12, T0 + H), mk(13, T0 + H)]), 1, T0, 250);
  ok("big page: whole slate in one request, complete, next is page 1 again", big.n === 3 && big.nPages === 1 && !big.partial && big.next === 1 && big.pageSize === 250);
  /* SportyBet caps the page: 250 asked, 100 served of 188 -> real size 100, 2 pages */
  const hundred = []; for (let i = 0; i < 100; i++) hundred.push(mk(1000 + i, T0 + H + i * 60e3));
  const cap = L.mergeSnapshotPage(null, page(188, hundred), 1, T0, 250);
  ok("big page capped at 100 -> page size 100, 2 pages, page 2 next", cap.pageSize === 100 && cap.nPages === 2 && cap.next === 2 && cap.partial && cap.n === 100, JSON.stringify({ ps: cap.pageSize, np: cap.nPages }));
  const after = L.mergeSnapshotPage(big, page(188, hundred), 1, T0 + 5 * 60e3, 250);
  ok("page size changed -> old pages dropped (they do not line up)", after.n === 100 && !after.events.some((c) => c.id === "sr:match:11"));
  const legacy = L.buildSnapshot([LIST], { pages: 1, totalNum: 200 });
  const s6 = L.mergeSnapshotPage(legacy, page(1, [mk(7, T0 + H)]), 1, T0, 250);
  ok("merge: an old-format snapshot is replaced, not mixed in", s6.n === 1 && s6.events[0].id === "sr:match:7");
}

/* ---- packed form is lossless for what the engine and booking use ---- */
const P = L.packEvent(r.ev), U = L.unpackEvent(P);
ok("packed event under 2 KB", JSON.stringify(P).length < 2000, String(JSON.stringify(P).length));
ok("pack/unpack round trip on every main line", L.TN_KEYS.every((k) => { const a = M[k], b = U.main[k]; return a.line === b.line && a.marketId === b.marketId && a.specifier === b.specifier && a.s1.outcomeId === b.s1.outcomeId && a.s2.outcomeId === b.s2.outcomeId && !!a.s1.odds === b.s1.open && !!a.s2.odds === b.s2.open && a.suspended === b.suspended && a.mainBy === b.mainBy; }));
ok("the packed line carries open flags, and a price only at its end", P.L.every((x) => [0, 1].includes(x[5]) && [0, 1].includes(x[7])) && !/odds|price/i.test(JSON.stringify(P)));
ok("an event stored with prices is served with open flags", JSON.stringify(L.lineOnlyEvent({ L: [["tg", 22.5, "189", "total=22.5", "12", 1.9, "13", null, 1, null]] }).L[0].slice(5, 8)) === JSON.stringify([1, "13", 0]));
ok("pack/unpack keeps every alternative line", U.all.length === r.ev.all.length);
const sh = L.sportyShape(P);
ok("SportyBet shape for the fixture list", sh.eventId === "sr:match:77651972" && sh.homeTeamName === "Fernandez, Bruno" && sh.sport.category.tournament.name === "ATP Challenger La Paz 2, Bolivia Men Singles" && sh.status === 0);

/* weak tests of the list, part 11 */
{ const j = JSON.stringify, at0 = 1797510025621, row = (x, ch) => [x[0], x[1], x[2], x[3], ...(["sh", "gh", "fh"].includes(x[0]) ? ["1714", 1, "1715", 1] : ["12", 1, "13", 1]), x[4] || 0, ch || null], want = [row(["sh", -1.5, "188", "hcp=-1.5"], at0), row(["sh", 1.5, "188", "hcp=1.5", 1], at0), row(["gh", 3.5, "187", "hcp=3.5", 1], at0), ...[18.5, 19.5, 20.5, 21.5, 22.5, 23.5, 24.5].map((x) => row(["tg", x, "189", "total=" + x, x === 22.5 ? 1 : 0])), row(["pa", 9.5, "190", "total=9.5", 1]), row(["pb", 12.5, "191", "total=12.5", 1]), row(["fh", 1.5, "203", "setnr=1|hcp=1.5", 1]), ...[6.5, 7.5, 8.5, 9.5, 10.5].map((x) => row(["ft", x, "204", "setnr=1|total=" + x, x === 9.5 ? 1 : 0]))];
  ok("#644 #1065 #1066 every line of the match as it is stored: ten fields, each the right one, then the price of each open side for the engine", j(P.L.map((x) => x.slice(0, 10))) === j(want) && P.L.every((x) => x.length === 12 && [[5, 10], [7, 11]].every(([o, p]) => (x[o] ? x[p] > 1 : x[p] === null))), j(P.L.find((x, i) => j(x.slice(0, 10)) !== j(want[i])))); ok("#1066 and nothing else is stored", j(Object.keys(P)) === j(["id", "t", "cat", "catId", "tid", "tn", "h", "a", "hid", "aid", "src", "nm", "L", "M"]) && j(P.M) === j({ sh: [1, "main"], gh: [2, "main"], tg: [7, "main"], pa: [10, "main"], pb: [11, "main"], fh: [12, "main"], ft: [16, "main"] }), j(P.M));
  ok("#644 #1065 unpacked, each line is the one that was read", U.all.length === 18 && U.all.every((l, i) => { const a = r.ev.all[i]; return l.tnKey === a.tnKey && l.line === a.line && l.marketId === a.marketId && l.specifier === a.specifier && l.s1.outcomeId === a.s1.outcomeId && l.s2.outcomeId === a.s2.outcomeId && l.s1.open === !!a.s1.odds && l.s2.open === !!a.s2.odds && l.favourite === a.favourite && l.changedAt === a.changedAt && l.suspended === a.suspended && !("odds" in l.s1); }));
  ok("#1072 the seven markets of the engine, each once", L.TN_KEYS.join() === "tg,gh,pa,pb,sh,ft,fh");
  ok("#2431 the numbers of players, category and tournament stay with the match", j([U.hid, U.aid, U.catId, U.tid, U.h, U.a, U.cat, U.start, U.src]) === j(["sr:competitor:839036", "sr:competitor:652290", "sr:category:72", "sr:tournament:53528", "Fernandez, Bruno", "Ambrogi, Luciano Emanuel", "Challenger", 1797609600000, "BET_RADAR"]) && ["hid", "aid", "catId", "tid"].every((k) => U[k] === r.ev[k]), j(U));
  ok("#708 the shape for the fixture list, field by field", j(sh) === j({ eventId: "sr:match:77651972", estimateStartTime: 1797609600000, status: 0, matchStatus: "Not start", homeTeamName: "Fernandez, Bruno", awayTeamName: "Ambrogi, Luciano Emanuel", homeTeamId: "sr:competitor:839036", awayTeamId: "sr:competitor:652290", sport: { id: "sr:sport:5", name: "Tennis", category: { id: "sr:category:72", name: "Challenger", tournament: { id: "sr:tournament:53528", name: "ATP Challenger La Paz 2, Bolivia Men Singles" } } } }), j(sh));
  const posSh = r.ev.all.find((l) => l.tnKey === "sh" && l.line === 1.5); ok("#2319 set handicap: the first side is booked as 1714, the second as 1715, whatever the sign", [negSh, posSh].every((l) => l.s1.outcomeId === "1714" && l.s2.outcomeId === "1715") && negSh.specifier === "hcp=-1.5" && posSh.specifier === "hcp=1.5" && posSh.s1.odds === 1.96);
  ok("#2225 a closed main line has no price and is not open, on either side", [m3.s1, m3.s2].every((s) => s.odds === null && s.active === false) && [sus].map(L.mapMarket).every((m) => !m.s1.active && !m.s2.active), j(m3));
  /* a market whose words and number disagree stays out, and is told */
  for (const [name, bad, id, spec] of [["handicap", gh, "187", "hcp=3.5"], ["total", tg, "189", "total=22.5"]]) { const x = clone(e); x.markets = x.markets.map((m) => (m.id === id && m.specifier === spec ? bad : m)); const v = L.compactSbEvent(x, null).ev, one = (l) => l.marketId === id && l.specifier === spec; ok("#1302 a refused " + name + " is neither among the lines nor the main one, the others stay", !v.all.some(one) && !Object.values(v.main).some(one) && v.all.length === 17 && v.issues.length === 1 && v.issues[0].startsWith("market " + id + " " + spec + ": outcome labels"), j([v.issues, v.all.length]));
    const page = clone(LIST); page.data.tournaments[0].events[0].markets.push(clone(bad)); const S = L.buildSnapshot([page], {}), told = "sr:match:77651972: market " + id + " " + spec + ": outcome labels"; ok("#1069 the snapshot tells it with the match, on one page and after the next one", S.issues.length === 1 && S.issues[0].startsWith(told) && L.mergeSnapshotPage(null, page, 1, 1797500000000, 100).issues[0].startsWith(told), j(S.issues)); }
  /* outcome numbers that SportyBet gave anew: the words decide, wrong words still refuse */
  { const anew = (id, spec) => { const m = clone(e.markets.find((x) => x.id === id && x.specifier === spec)); m.outcomes = [m.outcomes[1], m.outcomes[0]]; m.outcomes.forEach((o) => { o.id = "9" + o.id; }); return m; }, a = L.mapMarket(anew("187", "hcp=3.5")), b = L.mapMarket(anew("189", "total=22.5")), c = anew("189", "total=22.5"); c.outcomes.forEach((o) => { o.desc = "Yes"; });
    ok("#1469 new numbers for the outcomes: the sides are found by their words", a.line === 3.5 && a.s1.outcomeId === "91714" && a.s1.odds === 2.1 && a.s2.outcomeId === "91715" && a.s2.odds === 1.65 && b.s1.outcomeId === "912" && b.s1.odds === 2 && b.s2.odds === 1.72, j([a, b])); ok("#1469 neither number nor words: refused", /outcomes not recognised/.test(L.mapMarket(c).issue)); }
  /* the reason stands in one place only */
  const why = [["ITF", "M15 Antalya"], ["Other", "ITF M15"], ["Doubles", "Cup"], ["ATP", "Cup Doubles"], ["ATP", "Cup", "A / B", "C"], ["ATP", "Cup", "A", "C / D"], ["Simulated Reality", "Doha"], ["ATP", "Simulated Doha"], ["ATP SRL", "Doha"], ["ATP", "Doha SRL"]], names = why.map(([c, t, a = "A", b = "B"]) => B(c, t, a, b)); ok("#1064 blocked by the category alone, the tournament alone, or one player's name alone", names.join() === "itf,itf,doubles,doubles,doubles,doubles,simulated,simulated,simulated,simulated" && why.every(([c, t, a = "A", b = "B"]) => L.leagueAllowed(c, t, a, b) === false) && L.leagueAllowed("Other", "Cup", "A", "B", "BET_GENIUS") === false && L.leagueAllowed("ATP", "Doha", "A", "B", "BET_RADAR") === true, names.join());
  /* the match that names no tournament takes that of the list */
  { const x = clone(e), t = { id: "sr:tournament:9", name: "ATP Challenger X Men Singles", categoryName: "Challenger", categoryId: "sr:category:7" }; delete x.sport.category; const v = L.compactSbEvent(x, t).ev, itf = L.compactSbEvent(x, Object.assign({}, t, { categoryName: "ITF" })), own = L.compactSbEvent(e, t).ev; ok("#1070 a match without a tournament of its own takes that of its list, its own goes first", j([v.cat, v.tn, v.catId, v.tid, v.league]) === j(["Challenger", "ATP Challenger X Men Singles", "sr:category:7", "sr:tournament:9", "Challenger - ATP Challenger X Men Singles"]) && itf.skip === "itf" && own.tid === "sr:tournament:53528", j(v)); }
  /* pages: order, the newest copy, the limits to the moment, what was left out */
  { const base = LIST.data.tournaments[0].events[0], mk = (id, start, o) => Object.assign(clone(base), { eventId: "sr:match:" + id, estimateStartTime: start }, o), T0 = 1797500000000, M1 = 60e3, H = 3600e3, pg = (total, evs, more) => ({ bizCode: 10000, data: { totalNum: total, tournaments: [Object.assign(clone(LIST.data.tournaments[0]), { events: evs })].concat(more || []) } }), ids = (s) => s.events.map((c) => c.id.slice(9)).join();
    const S = L.buildSnapshot([pg(3, [mk(3, T0 + 3 * H), mk(1, T0 + H), mk(2, T0 + 2 * H)])], {}); ok("#1468 the snapshot goes by the start, the earliest first", ids(S) === "1,2,3", ids(S));
    const total = clone(base); total.markets = [clone(tg)]; total.markets[0].specifier = "total=30.5"; total.markets[0].outcomes[0].desc = "Over 30.5"; total.markets[0].outcomes[1].desc = "Under 30.5";
    const p1 = L.mergeSnapshotPage(null, pg(4, [mk(1, T0 + H), mk(2, T0 + 2 * H)]), 1, T0, 2), p2 = L.mergeSnapshotPage(p1, pg(4, [mk(2, T0 + 5 * H, { homeTeamName: "New, Name", markets: total.markets }), mk(3, T0 + 3 * H)]), 2, T0 + M1, 2), two = p2.events.find((c) => c.id === "sr:match:2"); ok("#1067 a match on two pages: the newest reading stands, name, start and lines", ids(p2) === "1,3,2" && two.h === "New, Name" && two.t === T0 + 5 * H && two.pg === 2 && two.L.length === 1 && two.L[0][1] === 30.5, j(two));
    const near = (min) => ids(L.mergeSnapshotPage(L.mergeSnapshotPage(null, pg(4, [mk(11, T0), mk(12, T0 + 9 * H)]), 1, T0 - M1, 2), pg(4, [mk(13, T0 + 9 * H)]), 2, T0 + min * M1, 2)).includes("11"), old = (ms) => L.mergeSnapshotPage(L.mergeSnapshotPage(null, pg(4, [mk(11, T0 + 20 * H), mk(12, T0 + 20 * H)]), 1, T0, 2), pg(4, [mk(13, T0 + 9 * H)]), 2, T0 + ms, 2).pages; ok("#1068 a match stays until 60 minutes after its start, and not at 60", near(59) && !near(60) && !near(61)); ok("#1068 a page counts for four hours, and no moment longer", old(4 * H - 1) === 2 && old(4 * H) === 2 && old(4 * H + 1) === 1);
    const itf = clone(LIST.data.tournaments[2]), dbl = clone(LIST.data.tournaments[1]), q1 = L.mergeSnapshotPage(null, pg(4, [mk(1, T0 + H)], [itf]), 1, T0, 2), q2 = L.mergeSnapshotPage(q1, pg(4, [mk(3, T0 + 3 * H)], [itf, dbl]), 2, T0 + M1, 2), q3 = L.mergeSnapshotPage(q2, pg(4, [mk(3, T0 + 3 * H)]), 2, T0 + 2 * M1, 2), n = (s) => [s.skipped.itf, s.skipped.doubles]; ok("#644 what was left out is counted for each page and added up, and a page read again counts anew", j([q1, q2, q3].map(n)) === "[[1,0],[2,1],[1,0]]", j([q1, q2, q3].map(n))); }
}
/* weak tests of the list, part 16 */
/* a price of 1.00 or less, or none, is no price */
["1.00", "0.95", "", undefined, "x"].forEach((o) => { const q = L.mapMarket({ id: "189", specifier: "total=22.5", status: 0, outcomes: [{ id: "12", desc: "Over 22.5", odds: o, isActive: 1 }, { id: "13", desc: "Under 22.5", odds: "1.90", isActive: 1 }] }); ok("#1071 a side with the price " + String(o) + " is closed", q.line === 22.5 && q.suspended === true && q.s1.odds === null && q.s1.active === false && q.s2.odds === 1.9, JSON.stringify(q)); });
/* weak tests of the list, part 41 */
{ const KEYS = Object.entries(M), shut = KEYS.map(([k, l]) => { const x = clone(e.markets.find((m) => m.id === l.marketId && m.specifier === l.specifier)); x.status = 1; const y = L.mapMarket(x); return k + ":" + [y.suspended, y.s1.odds, y.s2.odds].join(); }); ok("#2238 a market of any kind that is closed (status 1) has no price", KEYS.length === 7 && shut.every((x) => /:true,,$/.test(x)), shut.join(" "));
  const off = clone(e); off.markets.forEach((m) => { m.status = 1; }); const none = L.compactSbEvent(off, null).ev.main; ok("#2238 a match with every market closed offers no line that can be bet", Object.keys(none).length === 7 && Object.values(none).every((x) => x.suspended && x.s1.odds === null && x.s2.odds === null), JSON.stringify(none).slice(0, 300));
  const half = clone(e), t = half.markets.find((m) => m.id === "189" && m.specifier === "total=22.5"); t.outcomes[0].isActive = 0; const h = L.compactSbEvent(half, null).ev; ok("#2238 a line with one side closed is not the line that is played: the next one is", h.main.tg.line === 21.5 && !h.main.tg.suspended && h.all.find((l) => l.tnKey === "tg" && l.line === 22.5).suspended === true, JSON.stringify(h.main.tg));
  const list = clone(LIST), evs = (list.data || list).tournaments.flatMap((x) => x.events), good = evs.find((x) => { const y = L.compactSbEvent(x, null).ev; return y && Object.values(y.main).some((z) => !z.suspended); }), had = good && L.compactSbEvent(good, null).ev.main, id = good && Object.values(had)[0].marketId; if (good) good.markets.filter((m) => m.id === id).forEach((m) => { m.status = 1; }); const now2 = good ? L.compactSbEvent(good, null).ev.main : {}; ok("#2019 in the list too: a market of a kept match that closes is shown closed, the others stay open", !!good && Object.values(now2).length > 1 && Object.values(now2).every((x) => x.suspended === (x.marketId === id)), JSON.stringify(now2).slice(0, 400)); }
console.log(`sb-lines tests: ${pass} passed, ${fail} failed`);
if (fail) { failures.forEach((x) => console.log("  FAIL " + x)); process.exitCode = 1; }
