/* LEAGUE-TRUST-V1: leagues are judged on their own record (consistent / inconsistent), paused when they lose beyond bad
   luck or collapse, keep being scored in the background while paused, and come back after earning trust.
   Run: node tests/league-trust.test.mjs */
import { evaluateLeagues, releaseLeague, leagueStats, wilson, leaguePaused, LEAGUE_TRUST_RULES as R } from "../worker/league-trust.js";
import { sameFormula, leagueTrustPass, leagueTrustGet, trustRowsOfLedger } from "../worker/backend.js";
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const DAY = 864e5, now = Date.parse("2026-12-19T12:00:00Z");
const mk = (lg, pattern, t0, step) => pattern.split("").map((c, i) => ({ lg, t: t0 + i * (step || 3600e3), win: c === "W", play: true }));
const [lo, hi] = wilson(8, 25); ok(hi < 0.54 && lo > 0.15, "Wilson 80% range of 8/25: " + lo.toFixed(3) + "-" + hi.toFixed(3));
/* a league losing beyond bad luck: 9 of 25 */
const bad = mk("Bad League", "WLLLWLLLLWLLWLLLLWLLWLLWW".replace(/./g, (c, i) => (i % 3 === 0 ? "W" : "L")).slice(0, 25), now - 20 * DAY, 12 * 3600e3);
let st = evaluateLeagues(bad, null, now - 7 * DAY);
ok(st.leagues["Bad League"].state === "paused" && leaguePaused(st, "Bad League"), "9 of 25: paused (" + JSON.stringify(st.leagues["Bad League"]).slice(0, 200) + ")");
ok(st.log[0] && st.log[0].to === "paused" && /beyond bad luck/.test(st.log[0].why), "the pause is logged with its numbers: " + (st.log[0] && st.log[0].why));
/* shadow plays after the pause: 11 of 15 -> probation */
const shadow = mk("Bad League", "WWLWWWLWWLWWLWW", now - 6 * DAY, 6 * 3600e3);
st = evaluateLeagues(bad.concat(shadow), st, now - 2 * DAY);
ok(st.leagues["Bad League"].state === "probation", "15 shadow plays since the pause, 11 won: probation, picks come back (" + st.leagues["Bad League"].state + ")");
/* probation passed */
const after = mk("Bad League", "WLWWLWWLWWLWWLW", now - 2 * DAY + 3600e3, 3600e3);
st = evaluateLeagues(bad.concat(shadow, after), st, now);
ok(st.leagues["Bad League"].state === "ok", "probation passed after 15 more plays in profit (" + st.leagues["Bad League"].state + ")");
/* a consistent winner -> trusted */
const good = mk("Good League", "WWLWWLWLWW".repeat(4), now - 30 * DAY, 12 * 3600e3);
st = evaluateLeagues(good, null, now);
ok(st.leagues["Good League"].state === "trusted" && st.leagues["Good League"].consistency === "consistent", "40 plays, every 10-play block above break-even: trusted / consistent");
/* too few plays: not judged */
st = evaluateLeagues(mk("Small", "LLLLLLLLLLLLLLL", now - 5 * DAY), null, now);
ok(st.leagues["Small"].state === "new", "15 straight losses but under 20 plays: not judged yet");
/* inconsistent: alternating hot and cold blocks */
const swing = mk("Swing", "WWWWWWWWWL" + "LLLLLLLLWL" + "WWWWWWWWWL" + "LLLLLLLLLW", now - 30 * DAY, 12 * 3600e3);
const ss = leagueStats(swing.map((x) => ({ t: x.t, win: x.win })));
ok(ss.consistency === "inconsistent", "hot and cold blocks: inconsistent (" + ss.consistency + ", swing " + ss.swing + ")");
/* a collapse after a decent start */
const col = mk("Collapse", "WWLWWLWWLW" + "WLWWLWWLWL" + "LLLLWLLLLL" + "LLLLWLLLLL", now - 20 * DAY, 8 * 3600e3);
st = evaluateLeagues(col, null, now);
ok(st.leagues["Collapse"].state === "paused" && /collapse|bad luck/.test(st.log[0].why), "last 20 plays 2/20: paused (" + st.log[0].why + ")");
/* NO PLAY rows and old rows are not scored */
st = evaluateLeagues(mk("Old", "L".repeat(30), now - 100 * DAY).concat(mk("NoPlay", "L".repeat(30), now - 5 * DAY).map((x) => Object.assign(x, { play: false }))), null, now);
ok(!st.leagues["Old"] && !st.leagues["NoPlay"], "rows older than " + R.WINDOW_DAYS + " days and NO PLAY rows are not scored");
/* tennis: the settled prediction ledger (one row per match, its markets with the engine's pick) */
const recOf = (i, won) => ({ eventId: "sr:match:" + i, start: now - DAY + i * 60e3, at: now - DAY, league: "ATP Challenger Lima", result: { sets: [[6, 4], [6, 3]], mtb: false, sa: 2, sb: 0 },
  markets: [{ k: "tg", line: won ? 20.5 : 18.5, side: "UNDER", pick: "Under" }, { k: "gh", line: -3.5, side: "A", pick: "NO PLAY" }, { k: "ft", line: 9.5, side: "OVER", heldPick: "Over 9.5", pick: "NO PLAY" }] });
const tr = trustRowsOfLedger([recOf(0, true), recOf(1, false), { eventId: "x", start: now, league: "L", result: { void: "cancelled" }, markets: [] }]);
ok(tr.length === 4 && tr[0].win === true && !("odds" in tr[0]) && tr[2].win === false && tr[1].win === true, "ledger -> graded plays: NO PLAY skipped, a held (paused) pick still graded, no price read (" + JSON.stringify(tr) + ")");
const store = new Map(); const env = { BRAIN_BUCKET: { get: async (k) => store.has(k) ? { text: async () => store.get(k), json: async () => JSON.parse(store.get(k)), etag: "e", httpEtag: "e" } : null, put: async (k, v) => { store.set(k, String(v)); return {}; }, list: async ({ prefix }) => ({ objects: [...store.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })), truncated: false }) } };
const rows = {}; for (let i = 0; i < 24; i++) { const r = recOf(i, i % 4 === 0); r.markets = [r.markets[0]]; rows[r.eventId] = r; }
store.set("tennis/v2/ledger/" + new Date(now - DAY).toISOString().slice(0, 10) + ".json", JSON.stringify({ rows }));
const pr = await leagueTrustPass(env, now), got = await leagueTrustGet(env);
ok(pr.rows === 24 && got.leagues["ATP Challenger Lima"] && got.leagues["ATP Challenger Lima"].state === "paused", "worker pass: 6/24 settled ledger picks -> league paused (" + JSON.stringify(pr) + ")");
/* a new formula starts with a clean record, and a phone still open on the old app does not bring the old one back */
{ const next = {}; for (let i = 100; i < 104; i++) next["sr:match:" + i] = Object.assign(recOf(i, true), { at: now - 3600e3, build: "new" }); const old = Object.assign(recOf(200, false), { at: now - 60e3, build: "old" }), first = Object.assign(recOf(201, false), { build: "old" });
  store.set("tennis/v2/ledger/" + new Date(now - DAY).toISOString().slice(0, 10) + ".json", JSON.stringify({ rows: Object.assign({ a: old, b: first }, next) })); const p2 = await leagueTrustPass(env, now), g2 = await leagueTrustGet(env), L = g2.leagues["ATP Challenger Lima"];
  ok((!L || L.state !== "paused") && p2.rows === 4 * tr.length / 2 && JSON.stringify(sameFormula([old, first, ...Object.values(next)]).mv) === '"new"', "a new formula is judged on its own predictions only (" + JSON.stringify([p2, L]) + ")"); }
/* weak tests of the list, part 1 */
{ const near = (a, b) => Math.abs(a - b) < 1e-3, w8 = wilson(8, 25); ok(near(w8[0], 0.2147) && near(w8[1], 0.4475) && JSON.stringify(wilson(0, 0)) === "[0,1]" && wilson(0, 10)[0] < 1e-9 && wilson(10, 10)[1] > 1 - 1e-9, "#786 the 80% range of 8 of 25 is 21.5% to 44.8% (" + w8 + ")");
  ok(bad.filter((x) => x.win).length === 9, "#787 the losing league of this test has 9 of 25");
  const at = (n, wins) => mk("L", "L".repeat(n - wins) + "W".repeat(wins), now - 20 * DAY, 3600e3), go = (rows, prev, t) => evaluateLeagues(rows, prev || null, t || now), L = (s, k) => s.leagues[k || "L"];
  /* a good start and then 2 of 20: only the collapse rule can see it */
  let s = go(mk("L", "WWWLW".repeat(14) + "LLLLWLLLLLLLLLWLLLLL", now - 40 * DAY, 6 * 3600e3)); ok(L(s).state === "paused" && L(s).score > 0 && /^collapse: last 20 plays hit 10% \(needs 55%\), -16\.36 points$/.test(s.log[0].why), "#915 #1350 a collapse after a good record pauses by itself (" + s.log[0].why + ")");
  ok(JSON.stringify([19, 20].map((n) => L(go(at(n, 0))).state)) === '["new","paused"]', "#1730 19 losses are not judged, 20 are");
  s = go(at(25, 15)); ok(L(s).state === "ok" && !s.log.length, "#1150 25 plays with 15 won: ok"); ok(JSON.stringify(Object.assign({}, s.counts)) === '{"ok":1}' && JSON.stringify(Object.assign({}, go(at(25, 9).concat(mk("M", "L".repeat(24), now - 9 * DAY))).counts)) === '{"paused":2}', "#1151 the leagues of each state are counted");
  ok(!L(go(mk("L", "L".repeat(30), now + 3600e3))), "#1149 plays that are still to come do not count");
  /* the whole road: paused, on trial, back; the plays before each step are not counted again */
  const t1 = now - 9 * DAY, t2 = now - 6 * DAY, a = mk("L", "LLWLLWLLWLLWLLWLLWLLWLLWL", now - 20 * DAY, 3600e3), b = mk("L", "WWLWWWLWWLWWLWW", t1 + 3600e3, 3600e3), p1 = go(a, null, t1), p2 = go(a.concat(b), p1, t2);
  ok(p1.log.length === 1 && p1.log[0].lg === "L" && p1.log[0].from === "new" && p1.log[0].at === t1 && /^losing beyond bad luck: 8\/25 \(32%, needs 55%\), -10\.45 points;/.test(p1.log[0].why), "#2031 the note of a pause has the league, the moment and the numbers (" + JSON.stringify(p1.log[0]) + ")");
  ok(p2.log[0].from === "paused" && p2.log[0].to === "probation" && p2.log[0].at === t2 && /15 plays since the pause, 11 won/.test(p2.log[0].why), "#2421 the way back is noted (" + p2.log[0].why + ")");
  const few = mk("L", "WWLWW", t2 + 3600e3, 3600e3), p3 = go(a.concat(b, few), p2, t2 + DAY); ok(L(p2).since === t2 && L(p2).sincePlays === 0 && L(p3).state === "probation" && L(p3).sincePlays === 5, "#2028 a trial counts only the plays since it began (" + JSON.stringify([L(p2).sincePlays, L(p3).state, L(p3).sincePlays]) + ")");
  const p4 = go(a.concat(b, mk("L", "L".repeat(15), t2 + 3600e3, 3600e3)), p2, t2 + DAY); ok(L(p4).state === "paused" && p4.log[0].from === "probation" && p4.log[0].why === "lost 15 points again on probation" && L(p4).since === t2 + DAY, "#1148 #1350 a league that loses on trial is paused again (" + p4.log[0].why + ")");
  const p5 = go(a.concat(b, mk("L", "WLWWLWWLWWLWWLW", t2 + 3600e3, 3600e3)), p2, t2 + DAY); ok(L(p5).state === "ok" && p5.log[0].to === "ok" && /^probation passed: 15 plays/.test(p5.log[0].why) && p5.log.length === 3, "#2421 the end of a trial is noted too");
  const tr1 = go(mk("L", "WWLWWLWLWW".repeat(4), now - 30 * DAY, 12 * 3600e3)); ok(L(tr1).state === "trusted" && tr1.log[0].to === "trusted" && /^consistent and winning: 28\/40/.test(tr1.log[0].why), "#2421 a league that is trusted now is noted");
  ok(leaguePaused(p1, "L") === true && [p2, p5, tr1, go(at(5, 0))].every((x) => leaguePaused(x, "L") === false) && leaguePaused(null, "L") === false, "#1848 only a paused league keeps its picks back");
  s = go(mk("L", ("W".repeat(10) + "WWWWLLLLLL" + "W".repeat(10)).repeat(2), now - 30 * DAY, 6 * 3600e3)); ok(L(s).state === "ok" && L(s).consistency === "inconsistent" && L(s).score > 0, "#2029 a league that wins in jumps is not trusted (" + L(s).state + ", " + L(s).consistency + ")");
  ok(L(go(mk("L", "L".repeat(5), now - 59 * DAY, 60e3))).plays === 5 && !L(go(mk("L", "L".repeat(5), now - 61 * DAY, 60e3))), "#2030 a play of 59 days ago counts, one of 61 days ago does not");
  ok(JSON.stringify(R) === '{"WINDOW_DAYS":60,"BLOCK":10,"MIN_JUDGE":20,"MIN_TRUST":30,"RECENT":20,"COLLAPSE":0.12,"RECENT_SCORE":5,"REGAIN_PLAYS":15,"PROBATION_PLAYS":15,"PROBATION_LOSS":4,"SWING":0.2,"Z":1.2816,"MIN_WIN_RATE":0.55,"LOG_KEEP":200,"DWELL_HOURS":24,"PROBATION_MIN_PLAYS":8,"REPAUSE_COOLDOWN_HOURS":48}', "#2030 the numbers of the rule, with the anti-flap hysteresis of 2 Jan 2027");
  const x = leagueStats([7, 5, 6, 8, 4, 6].flatMap((w) => Array.from({ length: 10 }, (_, i) => ({ t: 1, win: i < w })))), wl = wilson(36, 60); ok(JSON.stringify([x.plays, x.wins, x.hit, x.be, x.score, x.blocks, x.blockScore, x.swing, x.consistency, x.recent]) === '[60,36,0.6,0.55,5.45,6,0.667,0.141,"consistent",{"plays":20,"hit":0.5,"be":0.55,"score":-1.82}]' && near(x.lo, wl[0]) && near(x.hi, wl[1]), "#2189 every number of a league, worked out by hand (" + JSON.stringify(x) + ")"); }
/* weak tests of the list, part 1 */
{ const s0 = now - DAY, row = (win, i) => ({ lg: "ATP Challenger Lima", t: s0 + i * 60e3, win, play: true }); ok(JSON.stringify(tr) === JSON.stringify([row(true, 0), row(true, 0), row(false, 1), row(true, 1)]), "#679 #1849 every graded play has its league, its start and its result (" + JSON.stringify(tr) + ")");
  ok(trustRowsOfLedger([Object.assign(recOf(0, true), { result: { void: "cancelled", sets: [[6, 4], [6, 3]] } })]).length === 0, "#2190 a match that was called off is not graded, also when it has sets");
  const g3 = await leagueTrustGet(env); ok(g3.mv === "new" && g3.log.some((l) => l.lg === "ATP Challenger Lima" && l.from === "paused" && l.to === "new" && /new formula/.test(l.why)), "#1286 the stored record names its formula and notes the new start (" + JSON.stringify([g3.mv, g3.log.slice(0, 2)]) + ")");
  store.clear(); for (let d = 1; d <= 30; d++) { const r = Object.assign(recOf(d, true), { start: now - d * DAY, at: now - d * DAY }); r.markets = [r.markets[0]]; store.set("tennis/v2/ledger/" + new Date(now - d * DAY).toISOString().slice(0, 10) + ".json", JSON.stringify({ rows: { [r.eventId]: r } })); }
  const p30 = await leagueTrustPass(env, now); ok(p30.rows === 30, "#2308 thirty days of results are all read (" + p30.rows + ")"); }
{ /* LOCKED #55 manual Release (owner, all engines): reopen at once, fresh judging, re-pause only on new evidence */
  const paused = evaluateLeagues(bad, null, now - 7 * DAY), rel = releaseLeague(paused, "Bad League", now);
  ok(rel && rel.leagues["Bad League"].state === "ok" && rel.leagues["Bad League"].releasedAt === now && /released by the owner/.test(rel.log[0].why), "Release reopens a paused league at once and logs it");
  ok(releaseLeague(rel, "Bad League", now) === null && releaseLeague(paused, "Nope", now) === null, "Release of a league that is not paused does nothing");
  const judged = evaluateLeagues(bad, rel, now + DAY); ok(judged.leagues["Bad League"].state !== "paused", "old losses before the release do not re-pause it (" + judged.leagues["Bad League"].state + ")");
  const freshBad = mk("Bad League", "L".repeat(25), now + 3600e3, 3600e3), again = evaluateLeagues(bad.concat(freshBad), rel, now + 3 * DAY);
  ok(again.leagues["Bad League"].state === "paused", "new post-release losses pause it again (" + again.leagues["Bad League"].state + ")");
  const html = await import("node:fs").then((fs) => fs.readFileSync(new URL("../parts/12-learner/01-league-trust-html.js", import.meta.url), "utf8"));
  ok(/data-release/.test(html) && />Release</.test(html) && /tn\/league-release/.test(html), "Learning page shows a Release button wired to the worker route");
}
console.log("league trust tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
