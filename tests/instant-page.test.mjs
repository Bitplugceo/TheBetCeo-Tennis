/* LOCKED #38: A chosen match that is predicted already shows its table at once */
import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* Browser regression: nothing on the page waits for anything it does not need. Lines show while the stats are still
   loading, Run pressed early starts by itself once, a saved prediction (NO PLAY included) fills Auto Parlay without a
   request or a new prediction, it is dropped as soon as something it was made from changes, the page downloads only what is
   new, and the tracker keeps one match's picks together. Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
import * as L from "../worker/sb-lines.js";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "sb-event-77651972.json"), "utf8")), ev = raw.data || raw;
const endToday = (Math.floor((Date.now() + 36e5) / 864e5) + 1) * 864e5 - 36e5; /* the end of the app's day, Nigerian time */
const today = Object.assign({}, ev, { estimateStartTime: Date.now() + Math.min(3 * 3600e3, (endToday - Date.now()) / 2) });
const SNAP = L.buildSnapshot([{ bizCode: 10000, data: { totalNum: 1, tournaments: [{ events: [today] }] } }], { pages: 1, totalNum: 1 });
let calls = [], snapDelay = 0, snapNew = null, pickRows = [], ledgerRows = []; const asked = [];
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.addInitScript(() => { try { if (!localStorage.getItem("TN_LEAGUE_TRUST_V1")) localStorage.setItem("TN_LEAGUE_TRUST_V1", JSON.stringify({ ok: true, leagues: {}, fetchedAt: Date.now() })); } catch (_e) {} }); /* the league records are there, as on a phone that has asked the learner; without them every pick is held (tests/league-hold-page.test.mjs) */
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
const json = (r, b, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
await page.route("**/*", async (r) => {
  const u = r.request().url(); if (u.startsWith("file:")) return r.continue();
  const q = new URL(u), p = q.pathname; calls.push(p + q.search.replace(/[?&]lk=t(?=&|$)/, "")); /* without the unlock */ asked.push(q.origin + p);
  if (p.includes("/lock/v1/")) return json(r, { ok: true, configured: false });
  if (p === "/sporty/snapshot") { if (snapDelay) await new Promise((s) => setTimeout(s, snapDelay)); if (snapNew) return json(r, snapNew); return json(r, Number(q.searchParams.get("have")) >= SNAP.at ? { ok: true, same: true, at: SNAP.at } : SNAP); }
  if (p === "/tn/picks" || p === "/tn/ledger") return json(r, { ok: true, rows: p === "/tn/picks" ? pickRows : ledgerRows, stored: 1, at: Date.now() }); if (p === "/tn/predictions") return json(r, { ok: true, rows: [], stored: 1, at: Date.now() });
  if (p === "/tn/fast") return json(r, { ok: true, rows: {} });
  return r.abort();
});
await page.addInitScript(serverSaysUnlocked, true); await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForFunction(() => window.BBAutoParlay && window.tnRequestRun && AppState.fixtures && AppState.fixtures.length, { timeout: 40000 }).then(() => ok("the page came up and has its matches", true), () => ok("the page came up and has its matches", false)); { const t = Date.now(); while (!["picks", "ledger"].every((k) => calls.some((x) => x.startsWith("/tn/" + k + "?"))) && Date.now() - t < 15000) await page.waitForTimeout(50); await page.waitForTimeout(2500); /* and time for a call too many */ }
const firstPulls = calls.filter((x) => /^\/tn\/(picks|ledger)\?/.test(x));

/* 1. lines at once, stats still loading, Run queued */
const A = await page.evaluate(async () => {
  engineRule.setMode("normal");
  const mk = (w, l, i) => ({ gW: w, gL: l, t: Date.now() - (i + 1) * 5 * 864e5, home: true, m: { id: "h" + i } });
  window.__stats = 0; window.__slow = 2000;
  fetchStats = async function () { window.__stats++; const f = AppState.fixture, lg = curLeague(); await new Promise((r) => setTimeout(r, window.__slow)); if (AppState.fixture !== f) return;
    AppState.hist = { A: Array.from({ length: 5 }, (_, i) => mk(13, 7, i)), B: Array.from({ length: 5 }, (_, i) => mk(9, 12, i)) }; AppState.histFull = AppState.hist; AppState.h2h = []; AppState.ratings = null;
    AppState.lastFetch = { league: lg.key, A: f.home, B: f.away, nA: 5, nB: 5 }; };
  window.__runs = 0; const real = runEngine; runEngine = function () { window.__runs++; window.__hist = !!(AppState.hist && AppState.hist.A && AppState.hist.A.length); return real.apply(this, arguments); };
  await loadFixtures(0); const s = document.getElementById("fixtureSelect"); s.value = AppState.fixtures[0].eventId;
  document.getElementById("tgMarket").value = ""; const t0 = performance.now(); onFixtureSelect();
  while (!document.getElementById("tgMarket").value && performance.now() - t0 < 4000) await new Promise((r) => setTimeout(r, 10));
  const line = document.getElementById("tgMarket").value, lineMs = performance.now() - t0;
  const p = [tnRequestRun(), tnRequestRun(), tnRequestRun()], early = window.__runs, note = document.getElementById("results").textContent;
  const done = await Promise.all(p);
  return { n: AppState.fixtures.length, line, lineMs, early, note, runs: window.__runs, done, hist: window.__hist, text: document.getElementById("results").textContent };
});
ok("the line is on screen while the stats still load", A.line === "22.5" && A.lineMs < 800, A);
ok("Run pressed early is remembered, not refused", A.early === 0 && /Predicting as soon as/.test(A.note) && A.runs === 1 && A.hist === true, A);
ok("only the last press runs", JSON.stringify(A.done) === "[false,false,true]", A.done);
ok("the result is on screen", /Total Games/.test(A.text) && !/Predicting as soon/.test(A.text), A.text);

/* 2. Auto Parlay fills from the saved prediction */
calls = [];
const G = `(() => { const f = AppState.fixtures[0], T = BBAutoParlay._t; return { key: "k", value: f.eventId, home: f.home, away: f.away, eventDate: new Date(f.start).toISOString(), dayKey: T.dayKeyOf(0), league: f.lkey, status: "pending" }; })()`;
const one = (prep) => page.evaluate(async ({ G, prep }) => {
  const T = BBAutoParlay._t; T.load(); T.ctx.want = true; if (prep) (0, eval)(prep); const g = (0, eval)(G), s0 = window.__stats; await T.predictOne(g);
  return { status: g.status, src: g.src || "", err: g.err, best: g.best && { mk: g.best.marketKey, pick: g.best.pick, line: g.best.line, grade: g.best.grade, win: g.best.win, book: !!g.best.book }, n: (g.alts || []).length, sig: !!g.sig, stats: window.__stats - s0, keys: Object.keys(g.best || {}).filter((k) => /odds|price|^ev$/i.test(k)), bk: g.best && g.best.book, alts: (g.alts || []).map((a) => [a.marketKey, a.pick, a.line, a.grade, Math.round(a.win * 1000) / 1000, a.side || ""]), sg: g.sig, deep: (function d(v, p) { return v && typeof v === "object" ? Object.keys(v).flatMap((k) => (/odds|price|^ev$|stake|payout/i.test(k) ? [p + k] : []).concat(d(v[k], p + k + "."))) : []; })(g, "") };
}, { G, prep });
const wipe = "g_tracker.picks.length = 0; ";
const again = await one(wipe);
ok("it comes from the saved prediction, without stats, requests or a new run", again.src === "saved" && again.status === "play" && again.stats === 0 && calls.filter((x) => !/^\/tn\/(picks|ledger)|[?&]brain=1/.test(x)).length === 0, { again, calls });
ok("the leg can be booked and carries no price", again.best && again.best.book && again.keys.length === 0 && again.sig, again);
await page.evaluate(() => { window.__slow = 0; });
const saved = await page.evaluate(() => JSON.stringify(tnSavedMap()));
const drop = "g_tnSaved = {}; localStorage.removeItem(TN_SAVED_KEY); ";
const fresh = await one(wipe + drop), r3 = (b) => b && Object.assign({}, b, { win: Math.round(b.win * 100) / 100 });
ok("the same match predicted again gives the same leg", fresh.src === "" && fresh.stats === 1 && JSON.stringify(r3(fresh.best)) === JSON.stringify(r3(again.best)) && fresh.n === again.n, [again, fresh]);
const restore = "g_tnSaved = " + saved + "; " + wipe;
const np = await one(restore + "Object.values(g_tnSaved).forEach((x) => x.r.forEach((z) => { z.pk = ''; z.g = ''; }))");
ok("a match that is all NO PLAY is not predicted again either", np.src === "saved" && np.status === "noplay" && np.stats === 0, np);

/* 3. anything it was made from changed: predicted again */
const used = (prep) => page.evaluate(({ restore, prep }) => { (0, eval)(restore); (0, eval)(prep || "0"); const f = AppState.fixtures[0]; return !!tnSavedRows(tnSbEvent(__tnSbSnap, f.eventId), TN_LEAGUES[f.lkey]); }, { restore, prep });
const all = (s) => "Object.values(g_tnSaved).forEach((x) => { " + s + " })";
ok("unchanged: used", await used() === true);
ok("main line moved: not used", await used(all("x.r.find((z) => z.k === 'tg').ln = 23.5")) === false);
ok("other mode: not used", await used(all("x.m = 'meetings-form-last5-1'")) === false);
ok("other model build: not used", await used(all("x.b = 'old'")) === false);
ok("minimum edge changed: not used", await used(all("x.r.forEach((z) => { z.nd += 0.005; })")) === false);
ok("league pause changed: not used", await used(all("x.p = 1")) === false);
ok("a pick saved without its price: not used", await used(all("Object.assign(x.r.find((z) => z.k === 'tg'), { pk: 'OVER 22.5', g: 'B', pd: undefined })")) === false);
ok("too old: not used", await used(all("x.at = Date.now() - TN_SAVED_MAX_AGE_MS - 1")) === false);
ok("one listed market without a saved prediction: not used", await used(all("x.r = x.r.filter((z) => z.k !== 'gh')")) === false);

/* 4. a pick tracked earlier fills the table while its line is still listed */
const track = (line) => one(wipe + drop + "g_tracker.picks.push({ signature: 'auto|x', eventId: AppState.fixtures[0].eventId, eventDate: AppState.fixtures[0].start, createdAt: Date.now(), marketKey: 'tg', market: 'Total Games', side: 'UNDER', pick: 'UNDER " + line + "', line: " + line + ", displayLineUsed: " + line + ", grade: 'A', prob: 0.7, auto: true, resultStatus: 'pending' })");
const T1 = await track(22.5), T2 = await track(40.5);
ok("an automatic pick reaches Auto Parlay with its win chance", T1.src === "tracked" && T1.status === "play" && Math.abs(T1.best.win - 0.7) < 1e-9 && T1.stats === 0, T1);
ok("a pick on a line that is no longer listed is predicted again", T2.src === "" && T2.stats === 1, T2);

/* 5. a match that moved: only that one goes back to pending */
const M = await page.evaluate(async ({ G }) => { const T = BBAutoParlay._t, S = T.state(), g = (0, eval)(G), dk = g.dayKey; S.cfg.leagues = [g.league]; S.games = { k: g }; T.ctx.want = true; await T.predictOne(g); const a = g.status; await T.recheckSaved(dk); const b = g.status; g.sig.tg = [99]; await T.recheckSaved(dk); return [a, b, g.status]; }, { G });
ok("an unmoved line keeps the saved result, a moved line predicts again", JSON.stringify(M) === '["play","play","pending"]', M);

/* 6. the line list answers from memory while it is renewed */
snapDelay = 1500; calls = [];
const R = await page.evaluate(async () => { g_sbSnapAt = Date.now() - 5 * 60000; const t0 = performance.now(), s = await tnSbSnapshot(); const ms = performance.now() - t0; await new Promise((r) => setTimeout(r, 2200)); return { ms, n: s.events.length }; });
ok("a renewal never makes the page wait", R.ms < 200 && R.n === 1, R);
ok("the list is asked for once, and only whether anything is newer", JSON.stringify(calls.filter((x) => x.startsWith("/sporty/snapshot"))) === JSON.stringify(["/sporty/snapshot?have=" + SNAP.at]), calls);
snapDelay = 0;

/* 7. small downloads: everything once, then only what is new */
ok("the first sync reads the whole range", firstPulls.length > 0 && firstPulls.filter((x) => !/after=/.test(x)).length > 0, firstPulls);
calls = []; await page.evaluate(async () => { g_tracker.picks = [{ signature: "z", eventId: "sr:match:1", eventDate: Date.now() + 36e5, createdAt: Date.now(), marketKey: "tg", side: "OVER", line: 20.5, pick: "OVER 20.5", resultStatus: "pending", synced: true }]; await pullWorkerPicks(); await pullWorkerPicks(); });
const later = calls.filter((x) => x.startsWith("/tn/picks?"));
ok("later syncs ask only for what was stored or settled since", later.length === 2 && /after=\d+/.test(later[1]), later);

/* 8. tracker: picks of one match stay together, newest kickoff first in each group; a pick with no result after a week goes */
const K = await page.evaluate(async () => { const H = 36e5, now = Date.now(), mk = (id, mkk, t, st, at) => ({ signature: id + mkk, eventId: "sr:match:" + id, homeTeam: "H" + id, awayTeam: "A" + id, league: "L", marketKey: mkk, market: mkk, side: "OVER", line: 20.5, pick: "OVER 20.5", grade: "B", prob: 0.6, eventDate: t, createdAt: at, resultStatus: st });
  g_tracker.picks = [mk(1, "tg", now + H, "pending", 1), mk(2, "tg", now + 2 * H, "pending", 2), mk(1, "ft", now + H, "pending", 3), mk(2, "pa", now + 2 * H, "pending", 4), mk(3, "tg", now - 8 * 24 * H, "pending", 5)];
  const n = tnPruneOldPicks(); document.getElementById("trackerToggleBtn").click(); renderTracker(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50))); const txt = document.getElementById("trackerModal").innerText; const ids = (txt.match(/\bH[12]\b/g) || []).join(""); document.getElementById("trackerCloseBtn").click();
  return { n, left: g_tracker.picks.length, ids, icon: getComputedStyle(document.getElementById("trackerResultsBtn")).fontSize }; });
ok("a pick with no result a week after its match is dropped", K.n === 1 && K.left === 4, K);
ok("the picks of one match are listed together, the newest kickoff first", K.ids === "H2H2H1H1", K);
ok("the results icon is smaller than the others", K.icon === "15px", K);
/* weak tests of the list, part 22 */
{ /* what the table is filled with, to the last value */
  const want = [["fh", "Fernandez +1.5", 1.5, "C", 0.74, "A"], ["ft", "UNDER 9.5", 9.5, "C", 0.64, "UNDER"], ["gh", "Fernandez +3.5", 3.5, "C", 0.80, "A"], ["pa", "OVER 9.5", 9.5, "C", 0.83, "OVER"], ["pb", "UNDER 12.5", 12.5, "C", 0.76, "UNDER"], ["sh", "Fernandez +1.5", 1.5, "C", 0.81, "A"], ["tg", "UNDER 22.5", 22.5, "B", 0.71, "UNDER"]] /* owner 31 Dec 2026: serve/return+bridge live, grade on interval low end */, by = (l) => JSON.stringify(l.map((x) => [x[0], x[1], x[2], x[3], Math.floor(x[4] * 100) / 100, x[5]]).sort((x, y) => (x[0] < y[0] ? -1 : 1))), lines = { sh: [1.5], gh: [3.5], tg: [22.5], pa: [9.5], pb: [12.5], fh: [1.5], ft: [9.5] }, sg = (g) => Object.keys(lines).every((k) => g.sg && JSON.stringify(g.sg[k]) === JSON.stringify(lines[k])) && Object.keys(g.sg).length === 7;
  ok("every other pick is the same too, saved or predicted again, and not only as many", by(again.alts) === by(want) && by(fresh.alts) === by(want), [again.alts, fresh.alts]); ok("the lines the leg was made on are kept with it, all seven", [again, fresh, np, T1].every(sg), [again.sg, np.sg]); ok("no price anywhere in the match, however deep", [again, fresh, np, T1, T2].every((g) => g.deep.length === 0), again.deep);
  ok("the leg names the match, the market, the line and the side of SportyBet", [again, fresh, T2].every((g) => JSON.stringify(g.bk) === JSON.stringify({ eventId: ev.eventId, marketId: "189", specifier: "total=22.5", outcomeId: "13" }) && g.best.mk === "tg" && g.best.pick === "UNDER 22.5") && JSON.stringify([T1.best.mk, T1.best.pick, T1.best.line, T1.n]) === '["tg","UNDER 22.5",22.5,1]', [again.bk, T1.best]);
  ok("a match that is all NO PLAY has no leg and no other picks", np.best === null && np.n === 0, np); ok("no fault stays on a match that was filled", [again, fresh, np, T1, T2].every((g) => g.err === ""), [again.err, fresh.err, np.err]);
  ok("the result is the pick of every market, with its grade and chance", /Total Games20\.4-2\.1BUNDER 22\.5/.test(A.text) && (A.text.match(/Required: win chance/g) || []).length === 7 && !/NO PLAY|error/i.test(A.text), A.text);
  const moved = {}; for (const [k, v] of [["sh", 2.5], ["gh", 4.5], ["tg", 23.5], ["pa", 10.5], ["pb", 11.5], ["fh", 2.5], ["ft", 10.5]]) moved[k] = [await used(all("x.r.find((z) => z.k === '" + k + "').ln = x.r.find((z) => z.k === '" + k + "').pl = " + v)), await used(all("x.r = x.r.filter((z) => z.k !== '" + k + "')"))];
  ok("a moved line of any market, or one that is missing, and it is predicted again", JSON.stringify(Object.values(moved)) === JSON.stringify(Array(7).fill([false, false])) && await used() === true, moved);
  /* the app sends the learner's rows by itself 25 s after it opened: on a slow computer that falls in here. It comes once, so a second look tells it from a request of the fill */ let quiet; for (let look = 0; look < 2; look++) { await page.waitForFunction(() => !g_tnV2LedgerSyncBusy); calls = []; quiet = await one(restore); if (!calls.length) break; } ok("a saved prediction fills without one request, of any kind", quiet.src === "saved" && calls.length === 0, calls); }
{ /* which tracked picks may fill */
  const base = "{ signature: 'S' + Math.random(), eventId: AppState.fixtures[0].eventId, homeTeam: AppState.fixtures[0].home, awayTeam: AppState.fixtures[0].away, eventDate: AppState.fixtures[0].start, createdAt: 5000, marketKey: 'tg', market: 'Total Games', side: 'UNDER', pick: 'UNDER 22.5', line: 22.5, displayLineUsed: 22.5, grade: 'A', prob: 0.7, auto: true, resultStatus: 'pending' }";
  const put = (list, mode) => one(wipe + drop + "engineRule.setMode('" + (mode || "normal") + "'); g_tracker.picks.push(" + list.map((x) => "Object.assign(" + base + ", " + x + ")").join(", ") + ")"), src = {};
  for (const [k, v, m] of [["plain", "{}"], ["lean", "{ lean: true }"], ["settled", "{ resultStatus: 'won' }"], ["other match", "{ eventId: 'sr:match:1', homeTeam: 'Else, One' }"], ["by name", "{ eventId: 'x1', homeTeam: 'FERNÁNDEZ Bruno' }"], ["by name, another day", "{ eventId: 'x1', eventDate: AppState.fixtures[0].start + 7 * 3600e3 }"], ["Normal pick under the hard rule", "{ autoPick: true }", "hard"], ["pick of another rule", "{ rule: engineRule.id + '-n' }", "hard"], ["pick of the hard rule", "{ rule: engineRule.id }", "hard"]]) src[k] = (await put([v], m)).src;
  const two = await put(["{ pick: 'UNDER 21.5', line: 21.5, displayLineUsed: 21.5, prob: 0.9, createdAt: 9000 }", "{ createdAt: 5000 }", "{ pick: 'UNDER 23.5', line: 23.5, displayLineUsed: 23.5, prob: 0.8, createdAt: 7000 }", "{ marketKey: 'pb', market: 'Player B', pick: 'UNDER 12.5', line: 12.5, displayLineUsed: 12.5, prob: 0.6 }"]);
  ok("only an open pick of this match, made under the rule of now, fills the table", JSON.stringify(src) === JSON.stringify({ plain: "tracked", lean: "", settled: "", "other match": "", "by name": "tracked", "by name, another day": "", "Normal pick under the hard rule": "", "pick of another rule": "", "pick of the hard rule": "tracked" }), src); ok("of several on one market the first one counts", two.src === "tracked" && JSON.stringify(two.alts.map((x) => [x[0], x[2], x[4]])) === '[["tg",22.5,0.7],["pb",12.5,0.6]]', two.alts); await page.evaluate(() => { engineRule.setMode("normal"); }); }
{ /* a list that did change lands, and a Run that waits belongs to its own match */
  const now = await page.evaluate(() => Date.now() - g_sbSnapAt), other = Object.assign({}, SNAP.events[0], { id: "sr:match:555", h: "Second, Sam", a: "Third, Tom", hid: "sr:competitor:1", aid: "sr:competitor:2" }); ok("the same answer makes the list fresh again", now >= 0 && now < 60e3, now);
  snapNew = { ...SNAP, at: SNAP.at + 1000, events: [SNAP.events[0], other] }; const N = await page.evaluate(async () => { g_sbSnapAt = Date.now() - 5 * 60000; const a = (await tnSbSnapshot()).events.length; await new Promise((r) => setTimeout(r, 400)); const s = await tnSbSnapshot(); return [a, s.events.length, s.at, window.__tnSbSnap === s, Date.now() - g_sbSnapAt < 60e3]; }); ok("a newer list takes its place, without anyone waiting for it", JSON.stringify(N) === JSON.stringify([1, 2, SNAP.at + 1000, true, true]), N);
  const Q = await page.evaluate(async ({ saved }) => { await loadFixtures(0); const s = document.getElementById("fixtureSelect"), go = (id) => { s.value = id; onFixtureSelect(); }, txt = () => document.getElementById("results").textContent, by = {}; AppState.fixtures.forEach((f) => { by[f.eventId] = f; }); const one = Object.keys(by).find((x) => x !== "sr:match:555"), seen = []; const real = runEngine; runEngine = function () { seen.push(AppState.fixture.eventId); return real.apply(this, arguments); };
    g_tnSaved = {}; window.__slow = 900; go(one); await new Promise((r) => setTimeout(r, 100)); const p1 = tnRequestRun(); await new Promise((r) => setTimeout(r, 100)); go("sr:match:555"); const first = await p1; await new Promise((r) => setTimeout(r, 1300)); const left = seen.slice(); go(one); await new Promise((r) => setTimeout(r, 1300)); seen.length = 0;
    g_tnSaved = JSON.parse(saved); go("sr:match:555"); await new Promise((r) => setTimeout(r, 1300)); seen.length = 0; go(one); await new Promise((r) => setTimeout(r, 100)); const p2 = tnRequestRun(), early = [seen.length, /UNDER 22\.5/.test(txt()), /Predicting as soon/.test(txt())], done = await p2; window.__slow = 0; runEngine = real; return { n: AppState.fixtures.length, first, left, early, done, seen, own: one }; }, { saved });
  ok("another match was chosen while Run waited: nothing is predicted for the first one", Q.n === 2 && Q.first === false && Q.left.length === 0, Q); ok("with a saved prediction Run shows it at once and predicts when the matches are in", JSON.stringify(Q.early) === "[0,true,false]" && Q.done === true && JSON.stringify(Q.seen) === JSON.stringify([Q.own]), Q); snapNew = null; }
{ /* what is asked for later: only what is new, and the point from which moves on */
  const P = (x) => Object.fromEntries(new URL("https://x" + x).searchParams), row = { eventId: "sr:match:9", start: Date.now() - 864e5, at: Date.now() - 2 * 864e5, league: "L", home: "A", away: "B", markets: [] }; ledgerRows = [row]; calls = [];
  const T = await page.evaluate(async () => { ["picks", "ledger"].forEach((k) => localStorage.removeItem("TN_SYNC_AT_" + k)); tnV2LedgerSave([]); g_tracker.picks = []; const t = []; for (let i = 0; i < 3; i++) { t.push(Date.now()); await pullWorkerPicks(); if (!i) g_tracker.picks = [{ signature: "z", eventId: "sr:match:1", eventDate: Date.now() + 36e5, createdAt: Date.now(), marketKey: "tg", side: "OVER", line: 20.5, pick: "OVER 20.5", resultStatus: "pending", synced: true }]; await tnV2LedgerSync(); await new Promise((r) => setTimeout(r, 60)); } return { t, rows: tnV2LedgerLoad().map((x) => x.eventId) }; });
  for (const [path, days, n] of [["/tn/picks?", 120, 1146], ["/tn/ledger?", 45, 1146]]) { const l = calls.filter((x) => x.startsWith(path)).map(P), near = (v, w) => Math.abs(Number(v) - w) < 50; ok("#" + n + " #914 " + path + " the whole range once, then only what is new since the pull before", l.length === 3 && near(l[0].since, T.t[0] - days * 864e5) && l[0].after === undefined && near(l[1].after, T.t[0] - 2 * 3600e3) && near(l[2].after, T.t[1] - 2 * 3600e3) && Number(l[2].after) > Number(l[1].after), [l, T.t]); }
  ok("the rows of the server stand in the list", JSON.stringify(T.rows) === '["sr:match:9"]', T.rows); ledgerRows = [];
  const old = await page.evaluate(() => { const D = 864e5, now = Date.now(), mk = (id, days, st) => ({ signature: id, eventId: id, marketKey: "tg", side: "OVER", line: 20.5, pick: "OVER 20.5", eventDate: now - days * D, createdAt: now - days * D, resultStatus: st }); g_tracker.picks = [mk("w8", 8, "won"), mk("l100", 100, "lost"), mk("v119", 119, "void"), mk("p6", 6.9, "pending"), mk("p8", 7.1, "pending"), mk("w121", 121, "won")]; const n = tnPruneOldPicks(); return n + ":" + g_tracker.picks.map((p) => p.signature).join(); }); ok("a settled pick stays 120 days; only one without a result goes after a week", old === "2:w8,l100,v119,p6", old);
  const size = await page.evaluate(() => [...document.querySelectorAll("#trackerModal .tracker-insights-btn, #trackerCloseBtn")].map((b) => [b.id, parseFloat(getComputedStyle(b).fontSize)])), mine = size.find((x) => x[0] === "trackerResultsBtn"); ok("the results icon is smaller than every other one beside it", size.length > 4 && size.every((x) => x === mine || x[1] > mine[1]), size);
  const W = await page.evaluate(() => TN_WORKER_URL), stray = [...new Set(asked)].filter((x) => !x.startsWith(W + "/") && !/^https:\/\/(fonts\.googleapis\.com|stats\.fn\.sportradar\.com)\//.test(x)); ok("everything is asked of the engine's own server", asked.filter((x) => x.startsWith(W + "/")).length > 10 && stray.length === 0, stray); }
/* found on 30 Dec 2026 (owner: "choosing a match that is predicted already must show its table at once, as if Run was pressed; Run reads only the new lines"): the table came only after Run */
const V = await page.evaluate(async () => {
  const wait = async (f) => { for (let i = 0; i < 300 && !f(); i++) await new Promise((r) => setTimeout(r, 20)); return !!f(); }, t = document.getElementById("results"), s = document.getElementById("fixtureSelect"); window.__slow = 50; await loadFixtures(0); const id = AppState.fixtures[0].eventId;
  let tracked = 0, ledger = 0, forced = 0; const T0 = trackPicks, L0 = tnV2LedgerRecord, S0 = tnSbSnapshot; trackPicks = function () { tracked++; }; tnV2LedgerRecord = function () { ledger++; }; tnSbSnapshot = function (f) { if (f) forced++; return S0.apply(this, arguments); };
  const choose = async () => { s.value = ""; await onFixtureSelect(); t.style.display = "none"; t.innerHTML = ""; s.value = id; await onFixtureSelect(); await new Promise((r) => setTimeout(r, 500)); return t.style.display === "table" && t.rows.length > 2; };
  delete tnSavedMap()[id]; const none = await choose(); document.getElementById("runBtn").click(); await wait(() => tracked); await new Promise((r) => setTimeout(r, 200)); const ran = [tracked, ledger], has = !!tnSavedMap()[id]; tracked = ledger = 0;
  const shown = await choose(), quiet = [tracked, ledger], status = document.getElementById("fetchStatus").textContent; g_sbSnapAt = Date.now() - 9e4; forced = 0; document.getElementById("runBtn").click(); await wait(() => tracked); const again = [tracked, forced];
  trackPicks = T0; tnV2LedgerRecord = L0; tnSbSnapshot = S0; return { none, ran, has, shown, quiet, again, status };
});
ok("a match without a prediction waits for Run, and Run saves", V.none === false && V.ran[0] === 1 && V.ran[1] === 1 && V.has, V);
ok("a chosen match that is predicted already shows its table by itself; nothing is saved and nothing learnt from it", V.shown && V.quiet.join() === "0,0" && !/Using the stats|Refresh stats/.test(V.status), V);
ok("Run asks for the lines of now and saves", V.again[0] >= 1 && V.again[1] === 1, V);
ok("no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " tennis instant page: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
