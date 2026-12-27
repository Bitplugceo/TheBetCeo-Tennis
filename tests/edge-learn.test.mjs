/* LOCKED NOTE #1071 (LOCKED #1071): issue 673, LOCKED NOTE #1073 (LOCKED #1073): issue 762, LOCKED NOTE #1074 (LOCKED #1074): issue 763, LOCKED NOTE #1075 (LOCKED #1075): issue 906, LOCKED NOTE #1079 (LOCKED #1079): issue 1139, LOCKED NOTE #1080 (LOCKED #1080): issue 1140, LOCKED NOTE #1082 (LOCKED #1082): issue 1281, LOCKED NOTE #1085 (LOCKED #1085): issue 1427, LOCKED NOTE #1090 (LOCKED #1090): issue 1838, LOCKED NOTE #1093 (LOCKED #1093): issue 2005, LOCKED NOTE #1094 (LOCKED #1094): issue 2006, LOCKED NOTE #1095 (LOCKED #1095): issue 2007, LOCKED NOTE #1096 (LOCKED #1096): issue 2008, LOCKED NOTE #1098 (LOCKED #1098): issue 2181, LOCKED NOTE #1100 (LOCKED #1100): issue 2302, LOCKED NOTE #1102 (LOCKED #1102): issue 2395, LOCKED NOTE #1103 (LOCKED #1103): issue 2396. Fixed for good, see LOCKED-NOTES.md. */
/* TN-EDGE-LM-V1 (owner order #111): the tennis minimum edge is learnt per league + market from the settled ledger. 120 rows
   in that league and market, 47 minimums tried, the best on the older 70% must beat the current one on the newest 30%.
   Synthetic rows only. Run: node tests/edge-learn.test.mjs */
import { EDGE_RULES as R, edgeRowsOfRecord, edgeGrid, tuneEdge, tuneAll, edgePublic, scoreAt } from "../worker/edge-learn.js";
import { edgeLearnPass, edgeLearnGet, edgeRowsOfLedger } from "../worker/backend.js";
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const DAY = 864e5, now = Date.parse("2026-12-21T12:00:00Z");
let seed = 11; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

/* the grid */
const G = edgeGrid();
ok(G.length === 47 && G[0] === 0.005 && G[46] === 0.12, "47 minimums from 0.5 to 12 points (" + G.length + ", " + G[0] + "-" + G[G.length - 1] + ")");

/* ledger -> learner rows */
const grade = (q) => q.res;
const rec = { league: "ATP Challenger Lima", start: now - DAY, eventId: "sr:match:1", conf: "High", markets: [
  { k: "tg", line: 20.5, side: "OVER", s1: 0.55, push: 0, pick: "Over 20.5", res: "win" },          /* played, edge 5 pts */
  { k: "gh", line: -2.5, side: "A", s1: 0.52, push: 0, pick: "NO PLAY", res: "win" },               /* NO PLAY on the edge (2 pts < 3) */
  { k: "pa", line: 11.5, side: "UNDER", s1: 0.40, push: 0, pick: "NO PLAY", res: "loss" },          /* NO PLAY with 10 pts: held back by something else */
  { k: "pb", line: 9.5, side: "OVER", s1: 0.60, push: 0, pick: "NO PLAY", res: "win" },            /* NO PLAY with 10 pts */
  { k: "sh", line: -1.5, side: "B", s1: 0.40, push: 0, pick: "B -1.5", res: "loss" },           /* side B: 60% */
  { k: "ft", line: 9.5, side: "OVER", s1: 0.51, push: 0, pick: "NO PLAY", xb: 1, res: "win" },       /* xb: mode / H2H */
  { k: "fh", line: -1.5, side: "A", s1: 0.6, push: 0, pick: "NO PLAY", heldPick: "A -1.5", res: "loss" } /* paused league: a play */
] };
const rows = edgeRowsOfRecord(rec, grade), by = Object.fromEntries(rows.map((r) => [r.mk, r]));
ok(by.tg && by.tg.play && Math.abs(by.tg.diff - 0.05) < 1e-9 && !("price" in by.tg), "a played pick: edge 5 pts over 50%, no price kept " + JSON.stringify(by.tg));
ok(by.gh && !by.gh.play && Math.abs(by.gh.diff - 0.02) < 1e-9 && by.gh.win, "a winning NO PLAY under the minimum counts (a lower minimum would have won it) " + JSON.stringify(by.gh));
ok(!by.pa, "NO PLAY with enough edge (held back by something else) is left out");
ok(by.sh && Math.abs(by.sh.diff - 0.1) < 1e-9, "side B: its own win chance against 50% " + JSON.stringify(by.sh));
ok(!by.ft, "held back by mode / H2H (xb) is left out");
ok(by.fh && by.fh.play, "a paused league's held pick counts as a play");
ok(edgeRowsOfRecord(Object.assign({}, rec, { conf: "Low" }), grade).length === 0, "low confidence: nothing counts (blocked at any minimum)");
const own = edgeRowsOfRecord({ league: "L", start: now, markets: [{ k: "tg", line: 20.5, side: "OVER", s1: 0.56, push: 0, d: 0.02, me: 0.03, xb: 0, pick: "NO PLAY", res: "win" }] }, grade);
ok(own.length === 1 && Math.abs(own[0].diff - 0.06) < 1e-9, "an older NO PLAY held back only by its own recorded edge counts, with the edge over 50% " + JSON.stringify(own));
ok(scoreAt([{ diff: 0.04, win: true }], 0.03).u === 0.82 && scoreAt([{ diff: 0.04, win: false }], 0.03).u === -1, "a win earns 0.82 and a loss costs 1, so a 55% win rate scores 0");

/* the tuner on synthetic rows: edge 0-10 pts; below 5 pts the pick wins 30%, from 5 pts 75% */
const mkRows = (n, lg, mk, fn, t0) => Array.from({ length: n }, (_, i) => { const diff = Math.round(rnd() * 0.10 * 10000) / 10000; return { lg, mk, id: lg + mk + i, t: (t0 || now - 100 * DAY) + i * 3600e3, diff, play: diff >= 0.03, win: fn(diff) }; });
const real = (d) => rnd() < (d < 0.05 ? 0.30 : 0.75), noise = () => rnd() < 0.55; /* noise: exactly 55%, no minimum helps */
seed = 3; let res = tuneEdge(mkRows(119, "A", "tg", real), null, now);
ok(/^waiting 119\/120/.test(res.state.status) && res.state.v === 0.03 && !res.log, "119 rows: waiting, 3 pts kept (" + res.state.status + ")");
seed = 3; res = tuneEdge(mkRows(120, "A", "tg", real), null, now);
ok(!/^waiting/.test(res.state.status) && res.state.searched === 47, "120 rows: all 47 minimums tried (" + res.state.status + ")");
seed = 4; res = tuneEdge(mkRows(500, "A", "tg", real), null, now);
ok(res.log && res.log.action === "raised" && res.state.v >= 0.045 && res.state.v <= 0.055, "a real pattern: raised to about 5 pts (" + res.state.v + ", " + (res.log && res.log.reason) + ")");
/* lowering: winning NO PLAYs between 1 and 3 pts */
const low = (d) => rnd() < (d < 0.01 ? 0.3 : 0.72);
seed = 5; const resL = tuneEdge(mkRows(500, "A", "gh", low), null, now);
ok(resL.log && resL.log.action === "lowered" && resL.state.v <= 0.0125, "winning NO PLAYs at 1-3 pts: lowered (" + resL.state.v + ")");
/* noise never proven */
let noisy = 0; for (let s = 1; s <= 20; s++) { seed = s * 977; if (tuneEdge(mkRows(300, "A", "tg", noise), null, now).log) noisy++; }
ok(noisy <= 1, "pure noise (break-even): at most 1 change in 20 seeds (" + noisy + ")");
/* rollback: the next 20+ plays at the new value lose and the old value did better */
const prev = { v: 0.05, prev: 0.03, changedAt: now - 10 * DAY, rolledBack: false };
seed = 6; const base = mkRows(200, "A", "tg", real, now - 110 * DAY), lose = Array.from({ length: 40 }, (_, i) => ({ lg: "A", mk: "tg", id: "x" + i, t: now - 9 * DAY + i * 3600e3, diff: i % 2 ? 0.06 : 0.035, play: true, win: i % 2 === 0 || i % 4 === 1 }));
res = tuneEdge(base.concat(lose), prev, now);
ok(res.log && res.log.action === "rollback" && res.state.v === 0.03, "a losing change is rolled back (" + JSON.stringify(res.log) + ")");

/* never pooled: league B (noise) is not moved by league A's pattern; 60 + 60 rows of one market do not reach 120 */
seed = 8; const all = mkRows(600, "League A", "tg", real).concat(mkRows(500, "League B", "tg", noise)).concat(mkRows(60, "League C", "ft", real)).concat(mkRows(60, "League D", "ft", real));
const doc = tuneAll(all, null, now), pub = edgePublic(doc);
ok(pub["League A"] && pub["League A"].tg && pub["League A"].tg.v >= 0.045, "League A tg learnt on its own rows (" + JSON.stringify(pub["League A"]) + ")");
ok(!(pub["League B"] && pub["League B"].tg), "League B tg is not moved by League A (" + JSON.stringify(doc.counts["League B"]) + ")");
ok(/waiting 60\/120/.test(doc.counts["League C"].ft.status) && /waiting 60\/120/.test(doc.counts["League D"].ft.status), "60 + 60 rows of one market in two leagues: both still waiting");
ok(doc.changelog[0] && doc.changelog[0].league === "League A" && doc.changelog[0].market === "tg", "the change is logged with its league and market");
/* a second pass with no new rows changes nothing */
const doc2 = tuneAll(all, doc, now + DAY);
ok(doc2.leagues["League A"].tg.v === doc.leagues["League A"].tg.v, "a second pass keeps the learnt value");

/* the worker pass on the stored ledger */
const store = new Map(); const env = { BRAIN_BUCKET: { get: async (k) => store.has(k) ? { text: async () => store.get(k), json: async () => JSON.parse(store.get(k)), etag: "e", httpEtag: "e" } : null, put: async (k, v) => { store.set(k, String(v)); return {}; }, list: async ({ prefix }) => ({ objects: [...store.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })), truncated: false }) } };
const recOf = (i) => ({ eventId: "sr:match:" + i, start: now - DAY + i * 60e3, at: now - DAY, league: "ATP Challenger Lima", conf: "High", result: { sets: [[6, 4], [6, 3]], mtb: false, sa: 2, sb: 0 },
  markets: [{ k: "tg", line: 18.5, side: "UNDER", s1: 0.46, push: 0, pick: "NO PLAY" }] }); /* 19 games: Under 18.5 loses; edge 4 pts, NO PLAY held back by something else -> left out */
const recs = {}; for (let i = 0; i < 5; i++) { const r = recOf(i); if (i % 2) { r.markets[0].s1 = 0.48; } recs[r.eventId] = r; }
ok(edgeRowsOfLedger(Object.values(recs)).length === 2, "ledger rows: NO PLAY with 2 pts counted (graded loss), with 4 pts left out (" + edgeRowsOfLedger(Object.values(recs)).length + ")");
store.set("tennis/v2/ledger/" + new Date(now - DAY).toISOString().slice(0, 10) + ".json", JSON.stringify({ rows: recs }));
const before = await edgeLearnGet(env);
ok(before.ok && before.at === 0 && Object.keys(before.minEdge).length === 0, "before the first pass: no learnt values, the page keeps 3 pts");
const pr = await edgeLearnPass(env, now), got = await edgeLearnGet(env);
ok(pr.rows === 2 && got.ok && got.counts["ATP Challenger Lima"].tg.n === 2 && Object.keys(got.minEdge).length === 0, "worker pass: counts per league + market, nothing learnt below 120 (" + JSON.stringify(pr) + ")");
/* weak tests of the list, part 2 */
{ const str = JSON.stringify, near = (a, b) => Math.abs(a - b) < 1e-9, one = (q, more) => edgeRowsOfRecord(Object.assign({ league: "L", start: now, eventId: "e", markets: [Object.assign({ k: "tg", line: 20.5, side: "OVER", s1: 0.55, push: 0, pick: "Over 20.5", res: "win" }, q)] }, more), grade);
  ok(!by.pb && str(Object.keys(by).sort()) === '["fh","gh","sh","tg"]', "#673 a NO PLAY held back by something else is left out on the side OVER too");
  ok(G.every((c, i) => near(c, 0.005 + i * 0.0025)), "#762 the 47 minimums stand 0.25 points apart (" + G.slice(20, 25) + ")");
  ok(by.tg.win === true && by.sh.win === false && by.fh.win === false && by.gh.win === true && near(by.fh.diff, 0.1) && by.gh.play === false, "#1281 won and lost of every row");
  ok(rows.every((r) => r.lg === "ATP Challenger Lima" && r.t === now - DAY && r.id === "sr:match:1") && str(Object.keys(by.tg).sort()) === '["diff","id","lg","mk","play","t","win"]', "#2302 every row has its league, its time and the number of its match");
  const p = one({ s1: 0.52, push: 0.1 }), p0 = one({ s1: 0.46, push: 0.08, pick: "NO PLAY" }); ok(p.length === 1 && near(p[0].diff, 0.52 / 0.9 - 0.5) && one({ s1: 0.52, push: 0.1, pick: "NO PLAY" }).length === 0 && p0.length === 1 && near(p0[0].diff, 0), "#1139 a line that can push: the push is taken out of the chance first");
  ok(["Low", "Very low"].every((conf) => one({}, { conf }).length === 0) && one({}, { conf: "Medium" }).length === 1, "#1427 very low confidence teaches nothing either"); ok(["push", "void", "pending", undefined].every((res) => one({ res }).length === 0), "#1838 a push, a void and an open pick teach nothing");
  const L2 = edgeRowsOfLedger(Object.values(recs)); ok(str(L2.map((r) => [r.id, r.lg, r.mk, Math.round(r.diff * 1000), r.win, r.play])) === '[["sr:match:1","ATP Challenger Lima","tg",20,false,false],["sr:match:3","ATP Challenger Lima","tg",20,false,false]]', "#763 it is the two rows with 2 points that count (" + str(L2) + ")");
  const A1 = doc.leagues["League A"].tg, A2 = doc2.leagues["League A"].tg; ok(A2.prev === A1.prev && A2.changedAt === now && A2.checkedAt === now + DAY && doc2.changelog.length === doc.changelog.length && A2.status === "checking the last change (0/20 plays)", "#906 a second pass changes nothing else (" + str([A2.prev, A2.status, doc2.changelog.length]) + ")");
  seed = 9; const sixty = mkRows(60, "D", "tg", real), d2 = tuneAll(sixty.concat(sixty.map((r) => Object.assign({}, r))), null, now); ok(d2.counts.D.tg.n === 60 && d2.counts.D.tg.status === "waiting 60/120", "#1140 a row that comes twice counts once (" + str(d2.counts.D) + ")");
  ok(resL.state.v >= 0.0075 && resL.state.prev === 0.03 && resL.log.from === 0.03 && resL.log.to === resL.state.v, "#2005 lowered to where winning begins, not to the bottom (" + resL.state.v + ")");
  { let kept = 0; for (const n of [1, 2, 3, 4, 5, 6]) { seed = n * 977; const k = tuneEdge(mkRows(300, "A", "tg", noise), null, now); if (!k.log && /^kept \(/.test(k.state.status)) kept++; if (!k.log && k.state.v !== 0.03) kept = -99; } ok(kept >= 3, "#2006 rows that prove nothing leave the minimum where it was (" + kept + ")"); }
  seed = 3; const b120 = tuneEdge(mkRows(120, "A", "tg", real), null, now); ok(b120.log ? b120.log.from === 0.03 && b120.log.to === b120.state.v && /^(raised|lowered)$/.test(b120.state.status) && b120.state.v >= 0.04 && b120.state.v <= 0.06 : b120.state.v === 0.03 && /^kept \(/.test(b120.state.status), "#2006 what 120 rows give (" + str([b120.state.v, b120.state.status]) + ")");
  ok(res.state.rolledBack === true && res.state.prev === 0.05 && res.state.changedAt === now && res.state.status === "rolled back" && res.log.from === 0.05 && res.log.to === 0.03, "#2007 a change that was taken back is marked (" + str(res.state) + ")"); const next = tuneEdge(base.concat(lose), res.state, now + DAY); ok(next.state.v !== 0.05 && !/checking/.test(next.state.status), "#2007 and it is not tried again on the same games (" + next.state.status + ")");
  ok(got.counts["ATP Challenger Lima"].tg.status === "waiting 2/120" && got.changelog.length === 0, "#2008 the answer says how many games are still missing");
  seed = 4; const fw = mkRows(500, "A", "tg", real), x1 = tuneEdge(fw, null, now), x2 = tuneEdge(fw.slice().reverse(), null, now); ok(str(x1) === str(x2), "#2395 the order of the rows changes nothing");
  const lot = (list) => { let i = 0; return list.flatMap(([n, diff, win]) => Array.from({ length: n }, () => ({ lg: "A", mk: "tg", id: "g" + i, t: now - 50 * DAY + i++ * 3600e3, diff, play: true, win }))); }, few1 = tuneEdge(lot([[70, 0.04, false], [14, 0.06, true], [18, 0.04, false], [18, 0.06, true]]), null, now), few2 = tuneEdge(lot([[60, 0.04, false], [24, 0.06, true], [29, 0.04, false], [7, 0.06, true]]), null, now), en = tuneEdge(lot([[60, 0.04, false], [24, 0.06, true], [28, 0.04, false], [8, 0.06, true]]), null, now);
  ok(!few1.log && few1.state.v === 0.03, "#2396 fourteen older plays are too few to learn from (" + few1.state.status + ")"); ok(!few2.log && few2.state.v === 0.03 && !!en.log, "#2396 seven new plays are too few to prove it, eight can (" + str([few2.state.status, en.state.status]) + ")");
  const key = [...store.keys()].find((k) => /edge-learn/.test(k)), was = JSON.parse(store.get(key)); store.set(key, str(Object.assign({}, was, { mv: "an older formula", leagues: { "ATP Challenger Lima": { tg: { v: 0.05, n: 300, checkedAt: now - DAY } }, Old: { tg: { v: 0.07, n: 300, checkedAt: now - DAY } } }, changelog: [{ at: 1, league: "Old", market: "tg", action: "raised" }] })));
  store.set("tennis/v2/ledger/" + new Date(now - DAY).toISOString().slice(0, 10) + ".json", str({ rows: Object.fromEntries(Object.entries(recs).map(([k, r]) => [k, Object.assign({}, r, { build: "new formula" })])) })); await edgeLearnPass(env, now); ok(JSON.parse(store.get(key)).leagues.Old.tg.v === 0.07, "#1983 a new version without 20 results of its own does not take over yet"); store.set("tennis/v2/ledger/" + new Date(now - DAY).toISOString().slice(0, 10) + ".json", str({ rows: Object.fromEntries(Array.from({ length: 7 }, (_x, i) => Object.entries(recs).map(([k, r]) => [k + "_" + i, Object.assign({}, r, { build: "new formula", eventId: r.eventId + "_" + i, result: r.result || {} })])).flat()) })); await edgeLearnPass(env, now); const g2 = await edgeLearnGet(env), raw = JSON.parse(store.get(key)); ok(!raw.leagues.Old && !Object.keys(g2.minEdge).length && !(raw.leagues["ATP Challenger Lima"] || {}).tg && g2.changelog.some((c) => c.at === 1 && c.league === "Old"), "#2181 what another formula learnt is not used, its history is kept (" + str([raw.leagues, g2.changelog]) + ")"); }
console.log("edge learner tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
