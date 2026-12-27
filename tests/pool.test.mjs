/* Ratings / category pool (tools/pool-fit.mjs): page history rows -> pool rows -> ratings, Elo, categories. */
/* LOCKED NOTE #1072 (LOCKED #1072): issue 707, LOCKED NOTE #1076 (LOCKED #1076): issue 938, LOCKED NOTE #1077 (LOCKED #1077): issue 939, LOCKED NOTE #1078 (LOCKED #1078): issue 940, LOCKED NOTE #1081 (LOCKED #1081): issue 1160, LOCKED NOTE #1083 (LOCKED #1083): issue 1289, LOCKED NOTE #1084 (LOCKED #1084): issue 1290, LOCKED NOTE #1086 (LOCKED #1086): issue 1434, LOCKED NOTE #1087 (LOCKED #1087): issue 1761, LOCKED NOTE #1088 (LOCKED #1088): issue 1762, LOCKED NOTE #1089 (LOCKED #1089): issue 1776, LOCKED NOTE #1091 (LOCKED #1091): issue 1867, LOCKED NOTE #1092 (LOCKED #1092): issue 1869, LOCKED NOTE #1097 (LOCKED #1097): issue 2061, LOCKED NOTE #1099 (LOCKED #1099): issue 2216, LOCKED NOTE #1101 (LOCKED #1101): issue 2320, LOCKED NOTE #1104 (LOCKED #1104): issue 2428. Fixed for good, see LOCKED-NOTES.md. */
import { poolRowOf, mergePool, fitPool, POOL_KEEP_DAYS } from "../tools/pool-fit.mjs";
let pass = 0, fail = 0; const failures = [];
const ok = (name, cond, detail) => { if (cond) pass++; else { fail++; failures.push(name + (detail ? " — " + detail : "")); } };
const D = 864e5, now = Date.UTC(2026, 11, 17);

/* a page history row as fromGismo / finishMatch leave it */
const pr = (id, daysAgo, h, a, sets, extra) => Object.assign({ id: "sr:match:" + id, t: now - daysAgo * D, h, a, hid: 100 + id, aid: 200 + id, sets, lg: "ATP Challenger Test, Country Men Singles", tourCat: "Challenger", gender: "men", ground: "Hardcourt outdoor" }, extra || {});
const r1 = poolRowOf(pr(1, 3, "Strong, Sam", "Weak, Will", [[6, 2], [6, 3]]));
ok("pool row: page row -> finals shape (Ended, set score, competitor ids)", r1 && r1.st === "Ended" && r1.ss === "2:0" && r1.hid === "sr:competitor:101" && r1.cat === "Challenger" && / men$/.test(r1.tn), JSON.stringify(r1));
ok("pool row: doubles, broken scores and rows without players are dropped", poolRowOf(pr(2, 3, "A / B", "C / D", [[6, 2], [6, 3]])) === null && poolRowOf(pr(3, 3, "X", "Y", [[6, 6]])) === null && poolRowOf({ id: "x" }) === null);

const merged = mergePool([Object.assign({}, r1, { ss: "old" }), poolRowOf(pr(4, POOL_KEEP_DAYS + 2, "Old, Ole", "Gone, Gus", [[6, 1], [6, 1]]))], [r1, poolRowOf(pr(5, 1, "New, Nia", "Weak, Will", [[6, 4], [3, 6], [6, 4]]))], now);
ok("merge: one row per match (newer copy wins), nothing older than a year, oldest first", merged.length === 2 && merged[0].id === "sr:match:1" && merged[0].ss === "2:0" && merged[1].id === "sr:match:5", JSON.stringify(merged.map((r) => r.id + r.ss)));

/* a small league: Strong beats everyone easily, Mid beats Weak, Weak loses to all; 6 rounds */
const rows = []; let id = 10;
for (let k = 0; k < 6; k++) {
  rows.push(poolRowOf(pr(id++, 5 + k, "Strong, Sam", "Mid, Max", [[6, 2], [6, 3]])));
  rows.push(poolRowOf(pr(id++, 5 + k, "Mid, Max", "Weak, Will", k === 0 ? [[6, 4], [4, 6], [6, 3]] : [[6, 4], [7, 5]])));
  rows.push(poolRowOf(pr(id++, 5 + k, "Strong, Sam", "Weak, Will", [[6, 0], [6, 1]])));
}
const F = fitPool(mergePool([], rows, now), now);
const r = (n) => F.ratings[n][0];
ok("fit: opponent-adjusted ratings order the players and count their matches", r("sam strong") > r("max mid") && r("max mid") > r("weak will") && F.ratings["sam strong"][1] === 12, JSON.stringify(F.ratings));
ok("fit: competitor ids point at the rated name", F.ids["sr:competitor:110"] === "sam strong" && F.ids["sr:competitor:210"] === "max mid");
ok("fit: Elo per gender, strongest on top", F.elo["sam strong"][0] > F.elo["weak will"][0] && F.elo["sam strong"][1] === 12, JSON.stringify(F.elo));
ok("fit: category stats from the last 60 days, labelled as the pool", F.cats.Challenger && F.cats.Challenger.n === 18 && F.cats.Challenger.src === "Sportradar pool" && F.matches === 18 && F.from === "2026-12-07", JSON.stringify(F.cats));

/* upgrade 3: surface Elo from the pool's court; upgrade 4: the fatigue fit finds a planted effect and refuses thin data */
{ const PF = await import("../tools/pool-fit.mjs");
  ok("surface: Sportradar grounds map to hard / clay / grass", PF.surfaceOf("Clay") === "clay" && PF.surfaceOf("Hardcourt indoor") === "hard" && PF.surfaceOf("Grass") === "grass" && PF.surfaceOf("") === null);
  const sr = []; let q = 5000; for (let k = 0; k < 8; k++) { sr.push(poolRowOf(pr(q++, 40 - k, "Clay, Carl", "Hard, Hank", [[6, 2], [6, 2]], { ground: "Clay" }))); sr.push(poolRowOf(pr(q++, 40 - k, "Hard, Hank", "Clay, Carl", [[6, 2], [6, 2]], { ground: "Hardcourt outdoor" }))); }
  const S = fitPool(mergePool([], sr, now), now).eloS, c = S["carl clay"], h = S["hank hard"];
  ok("surface Elo: each player is stronger on the surface he wins on, with his match counts per surface", c && h && c[2] > h[2] && h[0] > c[0] && c[3] === 8 && c[1] === 8 && c[5] === 0, JSON.stringify(S));
  ok("fatigue: games and matches before a match are counted from the days before it only", JSON.stringify(PF.loadOf([{ t: now - 2 * D, games: 20 }, { t: now - 5 * D, games: 30 }, { t: now - 9 * D, games: 25 }, { t: now + D, games: 99 }], now)) === JSON.stringify({ g7: 50, m3: 1 }) && PF.gamesOf([[6, 4], [4, 6], [10, 8]]) === 20);
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const sim = []; for (let i = 0; i < 4000; i++) { const off = (rnd() - 0.5) * 2, g = Math.round((rnd() - 0.5) * 8), m = Math.round((rnd() - 0.5) * 3), z = off - 0.3 * g; sim.push({ off, g, m, y: rnd() < 1 / (1 + Math.exp(-z)) ? 1 : 0 }); }
  const Fg = PF.fitFatigue(sim);
  ok("fatigue fit: recovers a planted -0.3 per 10 games (used) and no match-count effect (not used)", Fg.g && Math.abs(Fg.g.b + 0.3) < 3 * Fg.g.se && Fg.g.use === true && Fg.m && Fg.m.use === false, JSON.stringify(Fg));
  const thin = PF.fitFatigue(sim.slice(0, 120));
  ok("fatigue fit: under 300 matches nothing is marked usable", thin.n === 120 && !(thin.g && thin.g.use) && !(thin.m && thin.m.use), JSON.stringify(thin)); }

/* weak tests of the list, part 2 */
{ const PF = await import("../tools/pool-fit.mjs"), str = JSON.stringify, near = (a, b, d) => Math.abs(a - b) <= (d || 1e-9), r5 = poolRowOf(pr(5, 1, "New, Nia", "Weak, Will", [[6, 4], [3, 6], [6, 4]])), at = (days, o) => Object.assign({}, r1, { id: "sr:match:9" + days, t: now - days * D }, o);
  ok("#707 the pool is put in the order of time", str(mergePool([r5], [r1], now).map((r) => r.id)) === '["sr:match:1","sr:match:5"]');
  ok("#1434 a match of exactly 365 days ago is kept, one millisecond more is not", mergePool([at(POOL_KEEP_DAYS)], [], now).length === 1 && mergePool([at(POOL_KEEP_DAYS, { t: now - POOL_KEEP_DAYS * D - 1 })], [], now).length === 0 && POOL_KEEP_DAYS === 365);
  ok("#940 a pool row has everything of its match", str(r1) === str({ id: "sr:match:1", t: now - 3 * D, cat: "Challenger", tn: "ATP Challenger Test, Country Men Singles men", h: "Strong, Sam", a: "Weak, Will", hid: "sr:competitor:101", aid: "sr:competitor:201", g: [[6, 2], [6, 3]], st: "Ended", ss: "2:0", ground: "Hardcourt outdoor" }), str(r1));
  const oldCopy = Object.assign({}, r1, { h: "Old Name", ground: "Clay", ss: "old" }), M1 = mergePool([oldCopy], [r1], now)[0]; ok("#2061 the newer copy gives the name and the court too", str(M1) === str(r1), str(M1)); const M2 = mergePool([r1], [Object.assign({}, r1, { hid: null, ground: "", h: undefined, ss: "2:1" })], now)[0]; ok("#1290 what is empty in the newer copy comes from the older one", M2.hid === "sr:competitor:101" && M2.ground === "Hardcourt outdoor" && M2.h === "Strong, Sam" && M2.ss === "2:1", str(M2));
  ok("#1776 doubles on one side, an unfinished and a tied match are no pool rows", poolRowOf(pr(6, 3, "A / B", "C, D", [[6, 2], [6, 3]])) === null && poolRowOf(pr(6, 3, "C, D", "A / B", [[6, 2], [6, 3]])) === null && poolRowOf(pr(6, 3, "X, A", "Y, B", [[6, 2]])) === null && poolRowOf(pr(6, 3, "X, A", "Y, B", [[6, 4], [4, 6]])) === null);
  const lo = (days) => PF.loadOf([{ t: now - days * D, games: 30 }], now); ok("#939 exactly 7 days and exactly 3 days still count", str([lo(7), lo(7.001), lo(3), lo(3.001)]) === '[{"g7":30,"m3":0},{"g7":0,"m3":0},{"g7":30,"m3":1},{"g7":30,"m3":0}]');
  ok("#1762 the games of a third set count, a match tie-break does not", str([[[6, 4], [4, 6], [6, 3]], [[6, 4], [6, 4]], [[6, 4], [4, 6], [10, 8]], [[6, 4], [4, 6], [7, 6]]].map(PF.gamesOf)) === "[29,20,20,33]"); ok("#1160 carpet counts as a hard court", PF.surfaceOf("Carpet indoor") === "hard");
  const far = fitPool(mergePool([], rows.concat(poolRowOf(pr(900, 61, "Strong, Sam", "Mid, Max", [[6, 2], [6, 3]]))), now), now); ok("#938 the averages look back 60 days, the ratings a year", far.matches === 19 && far.cats.Challenger.n === 18, str([far.matches, far.cats]));
  const C = F.cats.Challenger; ok("#1289 the averages of the 18 matches, worked out by hand", near(C.avgTotal, 319 / 18, 0.06) && near(C.p3, 1 / 18, 0.006) && Number(C.mtb || 0) === 0, str(C));
  const flip = fitPool(mergePool([], rows.map((r) => Object.assign({}, r, { h: r.a, a: r.h, hid: r.aid, aid: r.hid, g: r.g.map(([x, y]) => [y, x]), ss: r.ss.split(":").reverse().join(":") })), now), now); ok("#1761 who wins is read from the score, not from who stands first", ["sam strong", "max mid", "weak will"].every((n) => near(flip.ratings[n][0], F.ratings[n][0], 0.05) && near(flip.elo[n][0], F.elo[n][0], 0.11)), str([flip.elo, F.elo]));
  const g3 = []; let q = 7000; const play = (h, a, win) => g3.push(poolRowOf(pr(q++, 50 - g3.length / 4, h, a, win ? [[6, 4], [6, 4]] : [[4, 6], [4, 6]]))); for (let k = 0; k < 12; k++) { play("Top, One", "Low, Two", true); play("Hero, Hal", "Top, One", k % 3 !== 0); play("Easy, Ed", "Low, Two", k % 6 !== 0); } const R3 = fitPool(mergePool([], g3, now), now); ok("#2216 eight wins against a strong player are worth more than ten against a weak one", R3.ratings["hal hero"][0] > R3.ratings["easy ed"][0] && R3.elo["hal hero"][0] > R3.elo["easy ed"][0], str(R3.elo));
  ok("#2320 the ratings also bring the fit of rest and load", F.fatigue && F.fatigue.n === 3 && fitPool(mergePool([], Array.from({ length: 40 }, (_, k) => poolRowOf(pr(8000 + k, 45 - k, "Top, One", "Low, Two", k % 3 ? [[6, 4], [6, 4]] : [[4, 6], [4, 6]]))), now), now).fatigue.n === 30, str([F.fatigue, now]));
  const sr = []; for (let k = 0; k < 8; k++) { sr.push(poolRowOf(pr(6000 + 2 * k, 40 - k, "Clay, Carl", "Hard, Hank", [[6, 2], [6, 2]], { ground: "Clay" }))); sr.push(poolRowOf(pr(6001 + 2 * k, 40 - k, "Hard, Hank", "Clay, Carl", [[6, 2], [6, 2]], { ground: "Hardcourt outdoor" }))); } const h = fitPool(mergePool([], sr, now), now).eloS["hank hard"]; ok("#1867 both players have their count of each surface", h[1] === 8 && h[3] === 8 && h[5] === 0, str(h));
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, sim = Array.from({ length: 300 }, () => { const g = Math.round((rnd() - 0.5) * 8), z = -0.9 * g; return { off: 0, g, m: Math.round((rnd() - 0.5) * 3), y: rnd() < 1 / (1 + Math.exp(-z)) ? 1 : 0 }; }); ok("#1869 299 matches are not enough for the load, 300 are", PF.fitFatigue(sim.slice(0, 299)).g.use === false && PF.fitFatigue(sim).g.use === true, str(PF.fitFatigue(sim)));
  const lv = (cat) => fitPool([Object.assign({}, r1, { cat, tn: "X men" })], now).elo["sam strong"][0]; ok("#2428 a new player of the main tour starts higher", lv("ATP") > lv("Challenger") + 50, str([lv("ATP"), lv("Challenger")])); }
console.log(`pool tests: ${pass} passed, ${fail} failed`);
if (fail) { failures.forEach((f) => console.log("  FAIL " + f)); process.exitCode = 1; }
