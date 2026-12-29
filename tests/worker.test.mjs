import "./no-pin-open.mjs";
/* LOCKED NOTE #1508 (LOCKED #1508): issue 612, LOCKED NOTE #1521 (LOCKED #1521): issue 638, LOCKED NOTE #1542 (LOCKED #1542): issue 699, LOCKED NOTE #1566 (LOCKED #1566): issue 827, LOCKED NOTE #1621 (LOCKED #1621): issue 1174, LOCKED NOTE #1649 (LOCKED #1649): issue 1315, LOCKED NOTE #1664 (LOCKED #1664): issue 1373, LOCKED NOTE #1681 (LOCKED #1681): issue 1497, LOCKED NOTE #1682 (LOCKED #1682): issue 1498, LOCKED NOTE #1731 (LOCKED #1731): issue 1818, LOCKED NOTE #1732 (LOCKED #1732): issue 1819, LOCKED NOTE #1764 (LOCKED #1764): issue 1923, LOCKED NOTE #1765 (LOCKED #1765): issue 1924, LOCKED NOTE #1766 (LOCKED #1766): issue 1925, LOCKED NOTE #1767 (LOCKED #1767): issue 1926, LOCKED NOTE #1796 (LOCKED #1796): issue 2067, LOCKED NOTE #1821 (LOCKED #1821): issue 2234, LOCKED NOTE #1822 (LOCKED #1822): issue 2235, LOCKED NOTE #1830 (LOCKED #1830): issue 2332, LOCKED NOTE #1878 (LOCKED #1878): issue 2427, LOCKED NOTE #1880 (LOCKED #1880): issue 2446, LOCKED NOTE #1881 (LOCKED #1881): issue 2447, LOCKED NOTE #1882 (LOCKED #1882): issue 2448, LOCKED NOTE #1883 (LOCKED #1883): issue 2449, LOCKED NOTE #1884 (LOCKED #1884): issue 2455, LOCKED NOTE #1885 (LOCKED #1885): issue 2456, LOCKED NOTE #1886 (LOCKED #1886): issue 2457. Fixed for good, see LOCKED-NOTES.md. */
/* Tests for the Cloudbet tennis mapping and the worker routes. Run: node tests/worker.test.mjs
   Cloudbet events here follow the shape of the Feed API (markets -> submarkets -> selections with
   outcome / params / price / status) as used by the basketball worker. The tennis market KEYS are
   illustrative: the real keys must be confirmed with /tn-cb/keys after deploy. */
import { classify, mapEvent, orient, pickMain, matchFixture, nameScore, VERIFIED_KEYS } from "../worker/cloudbet-map.js";
let pass = 0, fail = 0; const failures = [];
const ok = (n, c, d) => { if (c) pass++; else { fail++; failures.push(n + (d ? " — " + d : "")); } };

const sel = (outcome, params, price, status) => ({ outcome, params, price, status: status || "SELECTION_ENABLED" });
const EV = {
  id: 9001, home: { name: "Sinner, Jannik" }, away: { name: "Alcaraz, Carlos" }, startTime: "2026-12-18T12:00:00Z", status: "TRADING",
  markets: {
    "tennis.winner": { submarkets: { "period=ft": { selections: [sel("home", "", 1.8), sel("away", "", 2.05)] } } },
    "tennis.game_handicap": { submarkets: { "period=ft": { selections: [sel("home", "handicap=-2.5", 1.9), sel("away", "handicap=-2.5", 1.9), sel("home", "handicap=-3.5", 2.2), sel("away", "handicap=-3.5", 1.66)] } } },
    "tennis.total_games": { submarkets: { "period=ft": { selections: [sel("over", "total=22.5", 1.87), sel("under", "total=22.5", 1.93)] } } },
    "tennis.team_total_games": { submarkets: { "period=ft": { selections: [sel("over", "team=home&total=12.5", 1.8), sel("under", "team=home&total=12.5", 2.0), sel("over", "team=away&total=10.5", 1.95), sel("under", "team=away&total=10.5", 1.85)] } } },
    "tennis.set_handicap": { submarkets: { "period=ft": { selections: [sel("home", "handicap=-1.5", 2.6), sel("away", "handicap=-1.5", 1.48)] } } },
    "tennis.total_sets": { submarkets: { "period=ft": { selections: [sel("over", "total=2.5", 2.3), sel("under", "total=2.5", 1.6)] } } },
    "tennis.1st_set_winner": { submarkets: { "period=ft": { selections: [sel("home", "", 1.75), sel("away", "", 2.1)] } } },
    "tennis.1st_set_total_games": { submarkets: { "period=ft": { selections: [sel("over", "total=9.5", 1.85), sel("under", "total=9.5", 1.95)] } } },
    "tennis.1st_set_game_handicap": { submarkets: { "period=ft": { selections: [sel("home", "handicap=-1.5", 1.95), sel("away", "handicap=-1.5", 1.85)] } } },
    "tennis.set_winner": { submarkets: { "setnr=2": { selections: [sel("home", "", 1.7), sel("away", "", 2.1)] } } },
    "tennis.exact_score": { submarkets: { "period=ft": { selections: [sel("2:0", "", 3.4)] } } },
    "tennis.total_games_suspended": { submarkets: { "period=ft": { selections: [sel("over", "total=30.5", 0, "SELECTION_DISABLED"), sel("under", "total=30.5", 0, "SELECTION_DISABLED")] } } },
  },
};

/* classification */
ok("winner -> mw", classify("tennis.winner", "period=ft", { outcome: "home" }) === "mw");
ok("1st set winner -> fw", classify("tennis.1st_set_winner", "", { outcome: "home" }) === "fw");
ok("set winner for set 2 -> ignored", classify("tennis.set_winner", "setnr=2", { outcome: "home" }) === null);
ok("set winner for set 1 -> fw", classify("tennis.set_winner", "setnr=1", { outcome: "home" }) === "fw");
ok("set winner without set number -> ignored (not the match)", classify("tennis.set_winner", "", { outcome: "home" }) === null);
ok("game handicap -> gh", classify("tennis.game_handicap", "period=ft", { params: "handicap=-2.5" }) === "gh");
ok("set handicap -> sh (not gh)", classify("tennis.set_handicap", "period=ft", { params: "handicap=-1.5" }) === "sh");
ok("1st set game handicap -> fh (not gh)", classify("tennis.1st_set_game_handicap", "", { params: "handicap=-1.5" }) === "fh");
ok("total games -> tg", classify("tennis.total_games", "period=ft", { params: "total=22.5" }) === "tg");
ok("1st set total games -> ft (not tg)", classify("tennis.1st_set_total_games", "", { params: "total=9.5" }) === "ft");
ok("team total home -> pa, away -> pb", classify("tennis.team_total_games", "", { params: "team=home&total=12.5" }) === "pa" && classify("tennis.team_total_games", "", { params: "team=away&total=10.5" }) === "pb");
ok("total sets -> ts", classify("tennis.total_sets", "", { params: "total=2.5" }) === "ts");
ok("period=set1 total games -> ft", classify("tennis.total_games", "period=set1", { params: "total=9.5" }) === "ft");
ok("period=set2 -> ignored", classify("tennis.total_games", "period=set2", { params: "total=9.5" }) === null);
ok("non-tennis key ignored", classify("basketball.totals", "", { params: "total=200.5" }) === null);

/* mapping */
const m = mapEvent(EV); const main = pickMain(m.lines);
["mw", "tg", "gh", "pa", "pb", "sh", "ts", "fw", "ft", "fh"].forEach((k) => ok("mapped market present: " + k, !!main[k]));
ok("gh main line = first listed (-2.5)", main.gh.line === -2.5 && main.gh.s1.odds === 1.9);
ok("pa line 12.5 over 1.8", main.pa.line === 12.5 && main.pa.s1.odds === 1.8 && main.pa.s2.odds === 2.0);
ok("unclassified keys reported, not guessed", !!m.unclassified["tennis.exact_score"] && !m.lines.some((l) => l.cbKey === "tennis.exact_score"));
ok("set-2 winner not mapped", !m.lines.some((l) => l.cbKey === "tennis.set_winner"));
const susp = m.lines.find((l) => l.cbKey === "tennis.total_games_suspended");
ok("suspended line kept without prices", susp && susp.suspended && susp.s1.odds === null && susp.s2.odds === null);
ok("a line is verified only when its key|market pair was checked live (TN-CB-KEYS-V1)", m.lines.every((l) => l.verified === VERIFIED_KEYS.has(l.cbKey + "|" + l.tnKey)));

/* orientation when Cloudbet home is the app's Player B */
const sw = pickMain(orient(m.lines, true));
ok("swap: winner prices swap", sw.mw.s1.odds === 2.05 && sw.mw.s2.odds === 1.8);
ok("swap: game handicap line negated (A gets +2.5)", sw.gh.line === 2.5 && sw.gh.s1.odds === 1.9);
ok("swap: set handicap negated", sw.sh.line === 1.5 && sw.sh.s1.odds === 1.48);
ok("swap: player totals exchange (A = Cloudbet away 10.5)", sw.pa.line === 10.5 && sw.pb.line === 12.5);
ok("swap: totals unchanged", sw.tg.line === 22.5 && sw.tg.s1.odds === 1.87);
ok("no swap leaves lines alone", pickMain(orient(m.lines, false)).gh.line === -2.5);

/* name / fixture matching */
ok("name formats match", nameScore("Sinner, Jannik", "Jannik Sinner") === 1);
ok("accents ignored", nameScore("Cerúndolo, Francisco", "Francisco Cerundolo") === 1);
ok("different players do not match", nameScore("Sinner, Jannik", "Zverev, Alexander") === 0);
const start = Date.parse("2026-12-18T12:00:00Z");
const fm = matchFixture([EV], "Jannik Sinner", "Carlos Alcaraz", start); ok("fixture match straight", fm && !fm.swapped);
const fx = matchFixture([EV], "Carlos Alcaraz", "Jannik Sinner", start); ok("fixture match crossed -> swapped", fx && fx.swapped);
ok("fixture far in time rejected", matchFixture([EV], "Jannik Sinner", "Carlos Alcaraz", start + 9 * 3600e3) === null);
ok("doubles never matched", matchFixture([{ home: { name: "A / B" }, away: { name: "C / D" }, startTime: EV.startTime }], "A / B", "C / D", start) === null);

/* worker routes end to end with a mocked Cloudbet and edge cache */
const store = new Map();
globalThis.caches = { default: { match: async (r) => store.get(r.url) ? store.get(r.url).clone() : undefined, put: async (r, res) => { store.set(r.url, res); } } };
let calls = 0;
globalThis.fetch = async (u, opt) => {
  calls++;
  if (!opt || !opt.headers || opt.headers["X-API-Key"] !== "TESTKEY") return new Response("unauthorized", { status: 401 });
  const url = new URL(u);
  if (url.pathname.endsWith("/fixtures")) return new Response(JSON.stringify({ competitions: [{ key: "tennis-atp-test", name: "ATP Test", events: [{ id: 9001, home: EV.home, away: EV.away, startTime: EV.startTime, status: "TRADING" }] }] }), { status: 200 });
  if (url.pathname.endsWith("/events/9001")) return new Response(JSON.stringify(EV), { status: 200 });
  return new Response("{}", { status: 404 });
};
const W = (await import("../worker/tennis-worker.js")).default;
const call = async (path, env) => { const r = await W.fetch(new Request("https://w.test" + path), env || { CLOUDBET_API_KEY: "TESTKEY" }); return { status: r.status, body: await r.json() }; };
let r = await call("/health"); ok("health reports key configured", r.body.ok && r.body.cloudbetKey === true);
r = await call("/tn-cb/match?home=" + encodeURIComponent("Alcaraz, Carlos") + "&away=" + encodeURIComponent("Sinner, Jannik") + "&start=" + start);
ok("match route finds event", r.status === 200 && r.body.found && r.body.cloudbetId === "9001", JSON.stringify(r.body).slice(0, 200));
ok("match route orients to app's Player A", r.body.swapped === true && r.body.main.gh.line === 2.5 && !/"(odds|price|rawOdds)"/.test(JSON.stringify(r.body)));
ok("match route carries quote time", Number.isFinite(r.body.quoteFetchedAt));
const before = calls; await call("/tn-cb/match?home=Carlos+Alcaraz&away=Jannik+Sinner&start=" + start); ok("second call served from cache", calls === before);
r = await call("/tn-cb/match?home=Nobody&away=Else&start=" + start); ok("unknown players -> found:false, no guess", r.body.ok && r.body.found === false);
const real = globalThis.fetch, days = []; globalThis.fetch = async (u, o) => { const d = new URL(u).searchParams.get("date"); if (d) days.push(d); return real(u, o); };
await call("/tn-cb/match?home=Nobody&away=Else"); ok("without a start time today is searched, not 1970", days.length > 0 && days.every((d) => Math.abs(Date.parse(d) - Date.now()) < 3 * 864e5), days.join());
r = await call("/tn-cb/keys?date=abc"); ok("a wrong date is said", r.status === 400 && r.body.error === "bad_date");
globalThis.fetch = async () => new Response("down", { status: 500 }); r = await call("/tn-cb/keys?date=2026-11-05"); ok("no answer from Cloudbet is no empty day", r.body.ok === false && r.body.errors.length > 0, JSON.stringify(r.body).slice(0, 200)); globalThis.fetch = real;
r = await call("/tn-cb/match?home=a&away=b&start=" + (Date.now() + 90 * 864e5), {}); ok("missing key -> 503 missing_cloudbet_key", r.status === 503 && r.body.error === "missing_cloudbet_key");
r = await call("/tn-cb/event?id=9001&home=Zverev&away=Medvedev"); ok("event route refuses mismatched names", r.status === 409);
r = await call("/tn-cb/keys?date=2026-12-18"); ok("keys diagnostic lists classified and unclassified keys", r.body.ok && r.body.keys["tennis.game_handicap"] && r.body.keys["tennis.exact_score"]);
r = await call("/nope"); ok("unknown route 404", r.status === 404);
/* audit 3, Issue 6: an HTTP error from Cloudbet serves the copy of the last 30 minutes, as a network failure does */
const age = async (ms) => { for (const [k, res] of [...store.entries()]) { const body = await res.clone().text(); store.set(k, new Response(body, { headers: { "Content-Type": "application/json", "X-At": String(Date.now() - ms) } })); } };
const realFetch = globalThis.fetch; globalThis.fetch = async () => new Response("busy", { status: 503 });
await age(10 * 60e3); r = await call("/tn-cb/match?home=Carlos+Alcaraz&away=Jannik+Sinner&start=" + start);
ok("HTTP 503: the 10-minute-old copy is served", r.status === 200 && r.body.found === true, JSON.stringify(r.body).slice(0, 160));
await age(40 * 60e3); r = await call("/tn-cb/match?home=Carlos+Alcaraz&away=Jannik+Sinner&start=" + start);
ok("HTTP 503: a 40-minute-old copy is not served", !(r.body && r.body.found === true), JSON.stringify(r.body).slice(0, 160));
globalThis.fetch = realFetch;

/* weak tests of the list, part 21 */
{ /* 1. which market a key is, for the first set written in every way, and which are proven */
  const c = (k, sub, params, o) => String(classify("tennis." + k, sub, { outcome: o || "home", params: params || "" })), one = [["winner", "", "fw"], ["set_handicap", "handicap=-1.5", "null"], ["game_handicap", "handicap=-1.5", "fh"], ["team_total_games", "team=home&total=5.5", "null"], ["total_games", "total=9.5", "ft"], ["total_sets", "total=2.5", "null"]], out = [];
  for (const sub of ["period=set1", "period=1st_set", "setnr=1", "period=default&period=x"]) for (const [k, p, want] of one) { const w = /default/.test(sub) ? { winner: "mw", set_handicap: "sh", game_handicap: "gh", team_total_games: "pa", total_games: "tg", total_sets: "ts" }[k] : want, got = c(k, sub, p); if (got !== w) out.push([k, sub, got, w]); }
  for (const sub of ["period=set2", "setnr=2"]) for (const [k, p] of one) if (c(k, sub, p) !== "null") out.push([k, sub]); ok("#2234 the first set of every market is a market of the first set or none, never one of the match", out.length === 0, JSON.stringify(out));
  const real = { id: 1, home: EV.home, away: EV.away, markets: { "tennis.game_handicap_in_set": { submarkets: { "period=default&setnr=1": { selections: [sel("home", "handicap=-1.5", 1.9), sel("away", "handicap=-1.5", 1.9)] } } }, "tennis.total_games_in_set": { submarkets: { "setnr=1": { selections: [sel("over", "total=9.5", 1.9), sel("under", "total=9.5", 1.9)] } } } } };
  const all = mapEvent({ ...real, markets: { ...EV.markets, ...real.markets } }).lines, sure = [...new Set(all.filter((l) => l.verified).map((l) => l.tnKey + "=" + l.cbKey))].sort().join();
  ok("#612 #1373 the five pairs that were checked at Cloudbet are proven, and no other", sure === "fh=tennis.game_handicap_in_set,ft=tennis.total_games_in_set,gh=tennis.game_handicap,sh=tennis.set_handicap,tg=tennis.total_games" && [...VERIFIED_KEYS].length === 5 && all.filter((l) => /1st_set|winner|team|total_sets/.test(l.cbKey)).every((l) => l.verified === false), sure); }
{ /* 2. every number of every market, in the order of Cloudbet and turned round */
  const see = (l) => l && [l.line, l.s1.odds, l.s2.odds, l.s1.outcome, l.s2.outcome].join("/"), all = (M) => Object.keys(M).sort().map((k) => k + " " + see(M[k])).join(" ");
  const E2 = { id: 9002, home: EV.home, away: EV.away, markets: { "tennis.winner": { submarkets: { "": { selections: [sel("away", "", 2.05), sel("home", "", 1.8)] } } }, "tennis.1st_set_winner": { submarkets: { "": { selections: [sel("away", "", 2.1), sel("home", "", 1.75)] } } }, "tennis.game_handicap": { submarkets: { "": { selections: [sel("away", "handicap=-3.5", 1.61), sel("home", "handicap=-3.5", 2.3), sel("away", "handicap=-2.5", 1.92), sel("home", "handicap=-2.5", 1.88)] } } }, "tennis.set_handicap": { submarkets: { "": { selections: [sel("away", "handicap=-1.5", 1.48), sel("home", "handicap=-1.5", 2.6)] } } }, "tennis.1st_set_game_handicap": { submarkets: { "": { selections: [sel("away", "handicap=-1.5", 1.85), sel("home", "handicap=-1.5", 1.95)] } } }, "tennis.total_games": { submarkets: { "": { selections: [sel("under", "total=22.5", 1.93), sel("over", "total=22.5", 1.87)] } } }, "tennis.1st_set_total_games": { submarkets: { "": { selections: [sel("under", "total=9.5", 1.96), sel("over", "total=9.5", 1.84)] } } }, "tennis.total_sets": { submarkets: { "": { selections: [sel("under", "total=2.5", 1.55), sel("over", "total=2.5", 2.4)] } } }, "tennis.team_total_games": { submarkets: { "": { selections: [sel("under", "team=away&total=10.5", 1.97), sel("over", "team=away&total=10.5", 1.83), sel("under", "team=home&total=12.5", 2), sel("over", "team=home&total=12.5", 1.81)] } } } } };
  const L = mapEvent(E2).lines, a = all(pickMain(orient(L, false))), b = all(pickMain(orient(L, true)));
  ok("#1819 #1924 every market has its own line and prices, and the side is told by its name, not by its place", a === "fh -1.5/1.95/1.85/home/away ft 9.5/1.84/1.96/over/under fw /1.75/2.1/home/away gh -2.5/1.88/1.92/home/away mw /1.8/2.05/home/away pa 12.5/1.81/2/over/under pb 10.5/1.83/1.97/over/under sh -1.5/2.6/1.48/home/away tg 22.5/1.87/1.93/over/under ts 2.5/2.4/1.55/over/under", a);
  ok("#699 #2332 #2427 turned round: the handicaps change sign and side, the winners side, the totals of the players their owner, the other totals nothing", b === "fh 1.5/1.85/1.95/away/home ft 9.5/1.84/1.96/over/under fw /2.1/1.75/away/home gh 2.5/1.92/1.88/away/home mw /2.05/1.8/away/home pa 10.5/1.83/1.97/over/under pb 12.5/1.81/2/over/under sh 1.5/1.48/2.6/away/home tg 22.5/1.87/1.93/over/under ts 2.5/2.4/1.55/over/under", b);
  ok("#1923 the main line is the one with the most even prices, wherever it stands: the second here", L.filter((l) => l.tnKey === "gh").map((l) => l.line + ":" + l.main).join() === "-3.5:false,-2.5:true" && pickMain(L).gh.line === -2.5); }
{ /* 3. which match it is */
  const at = (h, a, hours, id) => ({ id, home: { name: h }, away: { name: a }, startTime: new Date(start + hours * 36e5).toISOString() }), f = (l) => { const x = matchFixture(l, "Andy Murray", "Novak Djokovic", start); return x && x.ev.id + (x.swapped ? "s" : ""); };
  ok("#1174 a match may stand up to six hours away, not more", [-6, -5.9, 5.9, 6].every((h) => f([at("Murray, Andy", "Djokovic, Novak", h, 1)]) === "1") && [-6.1, 6.1, 7, 8.5].every((h) => f([at("Murray, Andy", "Djokovic, Novak", h, 1)]) === null));
  ok("#1818 a brother with the same surname is another player", nameScore("Murray, Andy", "Jamie Murray") < 0.5 && nameScore("Murray, A", "Murray, J") < 0.5 && nameScore("Murray, A.", "Andy Murray") === 0.75 && f([at("Murray, Jamie", "Djokovic, Novak", 0, 1)]) === null && f([at("Djokovic, Novak", "Murray, Jamie", 0, 1), at("Djokovic, Novak", "Murray, Andy", 1, 2)]) === "2s", String(nameScore("Murray, Andy", "Jamie Murray")));
  ok("#2448 of several that fit the best one is taken, wherever it stands", f([at("Murray", "Djokovic", 0, 1), at("Murray, Andy", "Djokovic, Novak", 3, 2), at("Murray", "Djokovic, Novak", 0, 3)]) === "2" && f([at("Murray, Andy", "Djokovic, Novak", 3, 2), at("Murray", "Djokovic", 0, 1)]) === "2"); }
{ /* 4. the routes: what is asked, of whom, with the key, and what is answered */
  const CB = "https://sports-api.cloudbet.com", asked = [], keep = globalThis.fetch, clear = () => { store.clear(); asked.length = 0; }; let down = null;
  globalThis.fetch = async (u, o) => { const url = new URL(u); asked.push(url.origin + url.pathname + " " + (url.searchParams.get("sport") || "-") + " " + (url.searchParams.get("date") || "-") + " " + ((o && o.headers && o.headers["X-API-Key"]) || "no key")); if (down) return down(); if (url.origin !== CB || url.pathname.endsWith("/fixtures") && url.searchParams.get("sport") !== "tennis") return new Response("{}", { status: 404 }); return keep(u, o); };
  const q = "/tn-cb/match?home=" + encodeURIComponent("Sinner, Jannik") + "&away=" + encodeURIComponent("Alcaraz, Carlos") + "&start=" + start, day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); clear(); const t0 = Date.now(), one = await call(q);
  ok("#1498 #1925 the key goes to Cloudbet and to nobody else, and tennis is what is asked for", one.body.found === true && asked.join("|") === ["2026-12-17", "2026-12-18", "2026-12-19"].map((d) => CB + "/pub/v2/odds/fixtures tennis " + d + " TESTKEY").concat(CB + "/pub/v2/odds/events/9001 - - TESTKEY").join("|"), asked.join("|"));
  ok("#1315 a fresh answer is from now and not old", one.body.stale === false && one.body.quoteFetchedAt >= t0 - 5 && one.body.quoteFetchedAt <= Date.now(), JSON.stringify([one.body.stale, Date.now() - one.body.quoteFetchedAt]));
  const nums = new Set(); for (const mk of Object.values(EV.markets)) for (const s of Object.values(mk.submarkets)) for (const x of s.selections) if (x.price > 1) nums.add(x.price); const lines = new Set((one.body.all || []).map((l) => Math.abs(l.line))), found = []; (function walk(v, p) { if (v && typeof v === "object") Object.keys(v).forEach((k) => walk(v[k], p + "." + k)); else if (nums.has(Number(v)) && !lines.has(Number(v)) && v !== "" && v !== null) found.push(p + "=" + v); })(one.body, "");
  ok("#1926 no price of Cloudbet stands anywhere in the answer, under any name", nums.size > 8 && found.length === 0, found.join()); ok("#2457 a side is open when it has a price", (one.body.all || []).filter((l) => !/suspended/.test(l.cbKey)).every((l) => l.s1.open === true && l.s2.open === true) && (one.body.all || []).filter((l) => /suspended/.test(l.cbKey)).length === 1 && (one.body.all || []).filter((l) => /suspended/.test(l.cbKey)).every((l) => l.s1.open === false && l.s2.open === false));
  const n = asked.length, two = await call(q); ok("#638 the second answer comes from the copy and says the same", asked.length === n && two.status === 200 && JSON.stringify([two.body.found, two.body.cloudbetId, two.body.main, two.body.all]) === JSON.stringify([true, "9001", one.body.main, one.body.all]));
  await age(50e3); await call(q); const a50 = asked.length - n; await age(70e3); await call(q); const a70 = asked.slice(n); await age(4.9 * 60e3); await call(q); const a290 = asked.slice(n + a70.length); await age(5.1 * 60e3); await call(q); const a306 = asked.slice(n + a70.length + a290.length), count = (l) => [l.filter((x) => /fixtures/.test(x)).length, l.filter((x) => /events/.test(x)).length].join("+");
  ok("#2449 the page of a match counts one minute, a list five", a50 === 0 && count(a70) === "0+1" && count(a290) === "0+1" && count(a306) === "3+1", [a50, count(a70), count(a290), count(a306)].join());
  for (const [name, fault] of [["503", () => new Response("busy", { status: 503 })], ["no network", () => { throw new TypeError("fetch failed"); }], ["no JSON", () => new Response("<html>", { status: 200 })]]) { down = null; clear(); await call(q); down = fault; const back = []; for (const min of [10, 29, 31]) { await age(min * 60e3); const x = await call(q); back.push(min + ":" + x.status + "," + x.body.ok + "," + !!x.body.found + "," + x.body.stale + "," + (x.body.quoteFetchedAt ? Math.round((Date.now() - x.body.quoteFetchedAt) / 60e3) : "-")); }
    ok("#1497 #2235 #2447 Cloudbet gives no answer (" + name + "): the copy of the last half hour is served and says how old it is, after that the fault is told", back.join(" ") === "10:200,true,true,true,10 29:200,true,true,true,29 31:502,false,false,undefined,-", back.join(" ")); }
  down = null; clear(); await call("/tn-cb/match?home=Nobody&away=Else"); ok("#2446 without a start time yesterday, today and tomorrow are asked for, each once", asked.map((x) => x.split(" ")[2]).join() === [-1, 0, 1].map(day).join(), asked.join("|"));
  clear(); const ev = await call("/tn-cb/event?id=9001&home=" + encodeURIComponent("Carlos Alcaraz") + "&away=" + encodeURIComponent("Jannik Sinner")), ev2 = await call("/tn-cb/event?id=9001"); ok("#827 #2456 the page of one match answers with its lines, turned to the player who was named first", ev.status === 200 && ev.body.ok === true && ev.body.swapped === true && ((ev.body.main || {}).gh || {}).line === 2.5 && ((ev.body.main || {}).pa || {}).line === 10.5 && ev.body.cloudbetId === "9001" && ev2.status === 200 && ev2.body.swapped === false && ((ev2.body.main || {}).gh || {}).line === -2.5 && ((ev2.body.main || {}).pa || {}).line === 12.5, JSON.stringify([ev.status, ev.body.main, ev2.body.main]).slice(0, 300));
  const fx = await call("/tn-cb/fixtures?date=2026-12-18"); ok("#827 #2455 the list of a day has its matches", fx.status === 200 && JSON.stringify([fx.body.ok, fx.body.date, fx.body.count, fx.body.events]) === JSON.stringify([true, "2026-12-18", 1, [{ cloudbetId: "9001", home: "Sinner, Jannik", away: "Alcaraz, Carlos", startTime: EV.startTime, status: "TRADING", competition: { key: "tennis-atp-test", name: "ATP Test", category: null } }]]), JSON.stringify(fx.body).slice(0, 300)); ok("#2455 a wrong day is said", (await call("/tn-cb/fixtures?date=2026-02-30")).status === 400);
  const ks = (await call("/tn-cb/keys?date=2026-12-18")).body; ok("#827 the list of the keys says how each one was read and whether it is proven", JSON.stringify((ks.keys["tennis.game_handicap"] || {}).classifiedAs) === '{"gh":2}' && (ks.keys["tennis.game_handicap"] || {}).verified === true && (ks.keys["tennis.winner"] || {}).verified === false && JSON.stringify((ks.keys["tennis.exact_score"] || {}).classifiedAs) === "{}" && !!(ks.keys["tennis.exact_score"] || {}).unclassified && ks.eventsChecked === 1, JSON.stringify(ks.keys).slice(0, 400));
  const h = async (env) => { const x = (await call("/health", env)).body; return [x.ok, x.cloudbetKey, x.store, x.locked].join(); }, B = { get: async () => null, head: async () => null, put: async () => ({}), list: async () => ({ objects: [] }) }; const hs = [await h({}), await h({ CLOUDBET_API_KEY: " " }), await h({ CLOUDBET_API_KEY: "TESTKEY", BRAIN_BUCKET: B }), await h({ BRAIN_BUCKET: B, TN_ENGINE_PIN: "0000" })]; ok("#2067 the health page tells the truth about the key, the storage and the lock: " + hs.join(" | "), hs.join(" | ") === "true,false,false,false | true,false,false,false | true,true,true,false | true,false,true,true");
  globalThis.fetch = keep; }
/* locked repairs */
{ const keepF = globalThis.fetch, at = async (ms, up) => { for (const [k, res] of [...store.entries()]) { const body = await res.clone().text(); store.set(k, new Response(body, { headers: { "Content-Type": "application/json", "X-At": String(Date.now() - ms) } })); } let n = 0; globalThis.fetch = async (u, o) => { n++; return up ? keepF(u, o) : new Response("busy", { status: 503 }); }; const x = await call("/tn-cb/match?home=Carlos+Alcaraz&away=Jannik+Sinner&start=" + start); return [x.body.found === true, n > 0]; };
  const out = []; for (const a of [[-2 * 3600e3, true], [1000, true], [-2 * 3600e3, false]]) out.push(await at(...a)); globalThis.fetch = keepF;
  ok("#1042 a saved answer with a time in the future is asked for again, and is not given when the source is down", JSON.stringify(out) === JSON.stringify([[true, true], [true, false], [false, true]]), JSON.stringify(out));
  store.clear(); const had = EV.markets["tennis.total_games"].submarkets["period=ft"].selections; had.push(sel("draw", "total=22.5", 3)); const x = await call("/tn-cb/match?home=Carlos+Alcaraz&away=Jannik+Sinner&start=" + start); had.pop(); store.clear();
  ok("#2082 lines of Cloudbet that are left out are shown, with the reason", x.body.dropped && x.body.dropped["tennis.total_games"] && Object.values(x.body.dropped["tennis.total_games"]).some((d) => d.n === 1), JSON.stringify(x.body.dropped)); }
console.log(`worker tests: ${pass} passed, ${fail} failed`);
if (fail) { failures.forEach((f) => console.log("  FAIL " + f)); process.exitCode = 1; }
