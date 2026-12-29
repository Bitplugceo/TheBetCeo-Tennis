import "./no-pin-open.mjs";
/* LOCKED NOTE #1510 (LOCKED #1510): issue 616, LOCKED NOTE #1527 (LOCKED #1527): issue 660, LOCKED NOTE #1528 (LOCKED #1528): issue 661, LOCKED NOTE #1529 (LOCKED #1529): issue 662, LOCKED NOTE #1547 (LOCKED #1547): issue 766, LOCKED NOTE #1548 (LOCKED #1548): issue 767, LOCKED NOTE #1549 (LOCKED #1549): issue 768, LOCKED NOTE #1567 (LOCKED #1567): issue 835, LOCKED NOTE #1568 (LOCKED #1568): issue 836, LOCKED NOTE #1569 (LOCKED #1569): issue 837, LOCKED NOTE #1570 (LOCKED #1570): issue 838, LOCKED NOTE #1571 (LOCKED #1571): issue 839, LOCKED NOTE #1572 (LOCKED #1572): issue 840, LOCKED NOTE #1573 (LOCKED #1573): issue 879, LOCKED NOTE #1574 (LOCKED #1574): issue 880, LOCKED NOTE #1580 (LOCKED #1580): issue 900, LOCKED NOTE #1600 (LOCKED #1600): issue 1100, LOCKED NOTE #1601 (LOCKED #1601): issue 1101, LOCKED NOTE #1626 (LOCKED #1626): issue 1254, LOCKED NOTE #1627 (LOCKED #1627): issue 1255, LOCKED NOTE #1628 (LOCKED #1628): issue 1256, LOCKED NOTE #1653 (LOCKED #1653): issue 1327, LOCKED NOTE #1654 (LOCKED #1654): issue 1328, LOCKED NOTE #1655 (LOCKED #1655): issue 1329, LOCKED NOTE #1665 (LOCKED #1665): issue 1404, LOCKED NOTE #1666 (LOCKED #1666): issue 1405, LOCKED NOTE #1671 (LOCKED #1671): issue 1417, LOCKED NOTE #1687 (LOCKED #1687): issue 1718, LOCKED NOTE #1777 (LOCKED #1777): issue 1996, LOCKED NOTE #1804 (LOCKED #1804): issue 2165, LOCKED NOTE #1861 (LOCKED #1861): issue 2380. Fixed for good, see LOCKED-NOTES.md. */
/* Regression checks for the audit fixes on the worker, engine and pool tools (Issues 11, 12, 16, 23, 46, 47, 51, 54, 64,
   65, 70), and on the texts, docs and workflows (Issues 13, 19, 25, 33, 42, 49, 50, 52, 57, 59, 62, 66, 72, 73).
   No network: every input is built here or read from tests/fixtures.   node tests/audit-fixes.test.mjs */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { finalOf } from "../worker/results.js";
import * as S from "../worker/sb-lines.js";
import * as P from "../tools/pool-fit.mjs";
import { writeRows, purgeRows, readRange } from "../worker/shards.js";
import { backendRoute } from "../worker/backend.js";
import { putJson } from "../worker/store.js";
import { nameKey, shardOf } from "../worker/results.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const E = createRequire(import.meta.url)("../engine/tn-engine.js");
let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.log("FAIL: " + name); } };

/* Issue 64: one rule for a final score (normal sets 6-0..6-4, 7-5, 7-6; only the deciding set may be longer) */
const fin = (c) => { const s = c.split(" ").map((x) => x.split("-").map(Number)), sa = s.filter((x) => x[0] > x[1]).length; return finalOf({ st: "Ended", g: s, ss: sa + ":" + (s.length - sa) }); };
for (const c of ["6-4 4-6 8-6", "6-4 4-6 1-0", "6-4 4-6 10-8", "6-3 4-6 6-4", "6-4 4-6 6-4 4-6 13-12"]) ok("final accepted: " + c, !!fin(c));
for (const c of ["6-0 6-0 10-8", "6-4 10-8", "6-4 6-4 4-6 8-6", "6-4 4-6 15-9", "6-0 6-0 8-6"]) ok("final refused: " + c, fin(c) === null);
ok("a match tiebreak decider counts as one game", fin("6-4 4-6 10-8") && fin("6-4 4-6 10-8").total === 21);

/* Issue 65: a quarter line is refused by the SportyBet parser; half and whole lines still map */
const mk = (spec) => { const L = spec.split("=")[1]; return { id: "189", specifier: spec, status: 0, outcomes: [{ id: "12", desc: "Over " + L, odds: "1.90", isActive: 1 }, { id: "13", desc: "Under " + L, odds: "1.90", isActive: 1 }] }; };
ok("quarter line total=22.25 is refused with a named issue", /quarter line/.test(String((S.mapMarket(mk("total=22.25")) || {}).issue)));
ok("total=22.5 still maps", (S.mapMarket(mk("total=22.5")) || {}).line === 22.5);
ok("total=22 still maps", (S.mapMarket(mk("total=22")) || {}).line === 22);

/* Issue 70: one outcome without a label gives an issue for that market only; the snapshot is still built */
const body = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "sb-list-186-187-189.json"), "utf8"));
const base = S.mergeSnapshotPage(null, body, 1, Date.now(), 100);
const b2 = JSON.parse(JSON.stringify(body)); let done = false;
for (const t of (Array.isArray(b2.data) ? b2.data : b2.data.tournaments)) for (const e of t.events || []) for (const m of e.markets || []) if (!done && String(m.id) === "189") { const o = (m.outcomes || []).find((x) => String(x.id) === "12"); if (o) { delete o.desc; done = true; } }
let snap = null, err = null; try { snap = S.mergeSnapshotPage(null, b2, 1, Date.now(), 100); } catch (e) { err = e; }
ok("an unlabelled outcome does not stop the snapshot", done && !err && snap && snap.n === base.n && snap.issues.length === base.issues.length + 1);

/* Issue 12: createEloPool uses the K settings it is given */
const m = { t: 1, a: "x", b: "y", winner: "a", surface: null, level: "main", slam: false, retired: false, walkover: false };
const step = (cfg) => { const pool = E.createEloPool(cfg); pool.update(Object.assign({}, m)); return pool.players.get("x").r - 1500; };
const d0 = step();
ok("Elo defaults unchanged (65.663195)", Math.abs(d0 - 65.663195) < 1e-6);
ok("Elo kNum is used", Math.abs(step({ kNum: 1000 }) - 4 * d0) < 1e-6);
ok("Elo kPow is used", Math.abs(step({ kPow: 0 }) - 125) < 1e-6);

/* Issue 54: ITF results never reach the pool ratings or Elo */
const D = 864e5, now = Date.UTC(2026, 11, 17);
const pr = (id, daysAgo, h, a, sets, itf) => ({ id: "sr:match:" + id, t: now - daysAgo * D, h, a, hid: 100 + id, aid: 200 + id, sets,
  lg: itf ? "ITF M15 Antalya" : "ATP Challenger Test, Country Men Singles", tourCat: itf ? "ITF" : "Challenger", gender: "men", ground: "Hardcourt outdoor" });
const tour = [], itf = []; let id = 10;
for (let k = 0; k < 6; k++) {
  tour.push(P.poolRowOf(pr(id++, 5 + k, "Strong, Sam", "Mid, Max", [[6, 2], [6, 3]])));
  tour.push(P.poolRowOf(pr(id++, 5 + k, "Mid, Max", "Weak, Will", [[6, 4], [7, 5]])));
  itf.push(P.poolRowOf(pr(id++, 5 + k, "Itfonly, Ivo", "Mid, Max", [[6, 0], [6, 0]], true)));
}
const A = P.fitPool(P.mergePool([], tour, now), now), B = P.fitPool(P.mergePool([], tour.concat(itf), now), now);
ok("ITF matches are not fitted", A.matches === B.matches);
ok("an ITF-only player gets no rating and no Elo", B.ratings["itfonly ivo"] === undefined && B.elo["itfonly ivo"] === undefined);
ok("tour ratings do not move when ITF rows are added", JSON.stringify(A.ratings["max mid"]) === JSON.stringify(B.ratings["max mid"]) && JSON.stringify(A.elo["max mid"]) === JSON.stringify(B.elo["max mid"]));

/* Issue 16: a Grand Slam match carries the Elo slam weight (1.1); a slam qualifying match does not */
const slamStep = (lg) => { const r = P.poolRowOf({ id: "sr:match:1601", t: now - 2 * D, h: "Slam, Sid", a: "Other, Oz", hid: 1, aid: 2, sets: [[6, 3], [6, 4]], lg, tourCat: "ATP", gender: "men", ground: "Grass" });
  const F = P.fitPool(P.mergePool([], [r], now), now), e = F.elo["sid slam"]; return (Array.isArray(e) ? e[0] : e && e.r) - 1500; };
const eN = slamStep("ATP Halle, Germany Men Singles"), eS = slamStep("Wimbledon, London, Great Britain Men Singles"), eQ = slamStep("Wimbledon, Qualification Men Singles");
ok("a Grand Slam win moves Elo by the slam weight 1.1 (Elo is stored to 0.1): " + [eN, eS, eQ].join(" "), eN > 0 && Math.abs(eS / eN - 1.1) < 0.01 && Math.abs(eQ - eN) < 1e-9);
const src = (f) => fs.readFileSync(path.join(here, "..", f), "utf8");
ok("the worker's Elo rebuild passes the slam flag too", /slam: \/\\b\(australian open\|french open\|roland garros\|us open\|wimbledon\)\\b\/i\.test/.test(src("worker/backend.js")));

/* a fake R2 bucket that honours onlyIf.etagMatches and takes 5 ms a call, so two requests overlap and update() retries */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* the first two readers of the same file wait for each other, so both write from the same copy */
const meeting = (re) => { let n = 0, go; const both = new Promise((r) => { go = r; }), late = setTimeout(() => go(), 3000); return async (k) => { if (!re.test(k) || n >= 2) return; if (++n === 2) { clearTimeout(late); go(); } await both; }; };
const fakeEnv = () => { let seq = 0; const store = new Map(); const env = { store, refused: 0, pages: 0, meet: null, BRAIN_BUCKET: {
  async get(k) { await sleep(5); if (env.meet) await env.meet(k); const o = store.get(k); return o ? { etag: o.etag, text: async () => o.body, json: async () => JSON.parse(o.body) } : null; },
  async put(k, body, opts) { await sleep(5); const cur = store.get(k), want = opts && opts.onlyIf && opts.onlyIf.etagMatches;
    if (cur && opts && opts.onlyIf && opts.onlyIf.etagDoesNotMatch === "*") return null; if (want !== undefined && want !== null && (!cur || cur.etag !== want)) { env.refused++; return null; } const o = { etag: "e" + (++seq), body: typeof body === "string" ? body : JSON.stringify(body) }; store.set(k, o); return o; },
  async list({ prefix, cursor }) { const all = [...store.keys()].filter((k) => k.startsWith(prefix)).sort(), at = Number(cursor) || 0, more = at + 2 < all.length; env.pages++; return { objects: all.slice(at, at + 2).map((key) => ({ key })), truncated: more, cursor: more ? String(at + 2) : undefined }; },
  async delete(ks) { [].concat(ks).forEach((k) => store.delete(k)); } } }; return env; };

/* Issue 46: a retried update() does not count a row twice */
{
  const env = fakeEnv(), t = Date.now() + 864e5, row = (sig, mk) => ({ sig, p: { signature: sig, eventId: "sr:match:46", eventDate: t, marketKey: mk } });
  const key = (r) => r.sig, time = (r) => r.p.eventDate;
  await writeRows(env, "picks46", [row("a|ts", "ts"), row("b|tg", "tg")], key, time, (_ex, r) => r);
  env.meet = meeting(/picks46\/\d/); const [res] = await Promise.all([sleep(1).then(() => purgeRows(env, "picks46", (r) => (r.p.marketKey === "ts" ? null : r))), writeRows(env, "picks46", [row("c|gh", "gh")], key, time, (_ex, r) => r)]);
  const left = await readRange(env, "picks46", t - 864e5, t + 864e5, key, () => 0);
  ok("purgeRows reports each removed row once after a retry: " + JSON.stringify(res), res && res.removed === 1 && left.length === 2);
  ok("#767 #837 the two really met, and the row that was to go is the one that went: " + env.refused + " " + left.map((x) => x.sig).sort().join(), env.refused >= 1 && left.map((x) => x.sig).sort().join() === "b|tg,c|gh" && left.every((x) => x.p && x.p.signature === x.sig && x.p.eventId === "sr:match:46"));
  const json = (b, st) => new Response(JSON.stringify(b), { status: st || 200, headers: { "content-type": "application/json" } });
  const pick = (sig) => ({ signature: sig, eventId: "sr:match:4601", eventDate: Date.now() + 2 * 3600e3, marketKey: "tg", side: "OVER", line: 20.5, createdAt: Date.now() });
  const post = async (sig) => { const u = new URL("https://worker.invalid/tn/picks"); const r = await backendRoute(new Request(u, { method: "POST", body: JSON.stringify({ picks: [pick(sig)] }) }), u, env, { waitUntil() {} }, json); return r.json(); };
  await post("seed|tg"); env.meet = meeting(/picks\/\d/); const r0 = env.refused; const [a, b] = await Promise.all([post("devA|tg"), sleep(1).then(() => post("devB|tg"))]);
  ok("two overlapping pick uploads each report one added row: " + JSON.stringify([a, b]), a.added === 1 && b.added === 1 && a.updated === 0 && b.updated === 0);
  { const seen = await readRange(env, "picks", Date.now() - 864e5, Date.now() + 2 * 864e5, (r) => r.sig || r.p.signature, () => 0), of = (s) => seen.find((x) => x.p.signature === s); ok("#837 #1100 the two uploads met, and both picks are stored with what was sent: " + (env.refused - r0) + " " + seen.length, env.refused > r0 && seen.length === 3 && ["seed|tg", "devA|tg", "devB|tg"].every((s) => { const x = of(s); return x && x.p.eventId === "sr:match:4601" && x.p.side === "OVER" && x.p.line === 20.5 && x.p.marketKey === "tg"; })); }
  /* more files than fit on one page of the list */
  { const e2 = fakeEnv(), { list, remove } = await import("../worker/store.js"), d0 = Date.now(), rw = (i) => ({ sig: "s" + i, p: { eventDate: d0 + i * 864e5, marketKey: i % 2 ? "ts" : "tg" } }); await writeRows(e2, "many", [0, 1, 2, 3, 4].map(rw), (r) => r.sig, (r) => r.p.eventDate, (_x, r) => r); const files = await list(e2, "many/"), gone = await purgeRows(e2, "many", (r) => (r.p.marketKey === "ts" ? null : r)); const n = await remove(e2, files.slice(0, 1)), rest = await list(e2, "many/");
    ok("#1329 every page of the list is read, and what is deleted is gone: " + [files.length, e2.pages, gone.removed, n, rest.length], files.length === 5 && e2.pages >= 6 && gone.removed === 2 && n === 1 && rest.length === 4 && !rest.includes(files[0])); }
}

/* the very first write of a file too: two at once must both stay */
{ const { update, getJson } = await import("../worker/store.js"), env = fakeEnv(); await Promise.all(["a", "b", "c"].map((x) => update(env, "new.json", { n: [] }, (v) => { v.n.push(x); }))); const v = (await getJson(env, "new.json", null)).value; ok("three first writes at once: none is lost " + JSON.stringify(v), v.n.slice().sort().join("") === "abc"); }

/* Issue 47: one ratings answer never mixes the pool fit with the finals fit */
{
  const env = fakeEnv(), kA = nameKey("Pool, Pat"), kB = nameKey("Finals, Fay");
  await putJson(env, "pool-meta.json", { at: 1 }); await putJson(env, "ratings/" + shardOf(kA) + ".json", { r: { [kA]: [0.5, 12] }, e: { [kA]: [1888, 12] }, s: { [kA]: [1900, 5, 1800, 4, 1700, 3] } });
  await putJson(env, "derived.json", { at: 1, ratings: { [kB]: [0.2, 12] }, elo: { [kB]: [1777, 12] } });
  const json = (b, st) => new Response(JSON.stringify(b), { status: st || 200, headers: { "content-type": "application/json" } });
  const ask = async (names) => { const u = new URL("https://worker.invalid/tn/ratings?names=" + encodeURIComponent(names)); return (await backendRoute(new Request(u), u, env, { waitUntil() {} }, json)).json(); };
  const both = await ask("Pool, Pat|Finals, Fay"), fin = await ask("Finals, Fay");
  ok("a pool rating is never paired with a finals rating: " + JSON.stringify(both.rows), both.rows && both.rows["Pool, Pat"] && !both.rows["Finals, Fay"]);
  ok("#768 the numbers of the pool are given as they stand, the Elo of the other source is not beside them: " + JSON.stringify([both.rows, both.elo, both.eloS, fin.elo]), JSON.stringify([both.rows, both.elo, both.eloS]) === JSON.stringify([{ "Pool, Pat": [0.5, 12] }, { "Pool, Pat": [1888, 12] }, { "Pool, Pat": [1900, 5, 1800, 4, 1700, 3] }]) && JSON.stringify(fin.elo) === JSON.stringify({ "Finals, Fay": [1777, 12] }) && both.basis !== fin.basis);
  ok("with no pool rating the finals fit answers", fin.rows && fin.rows["Finals, Fay"] && fin.rows["Finals, Fay"][0] === 0.2);
}

/* audit of the 19 Dec commits: the old sw.js keeps other engines' caches; /app-mirror/ refuses a malformed escape;
   a league paused on this pass shows 0 plays since the pause */
{
  const vm = await import("node:vm"), deleted = [], handlers = {};
  const ctx = { self: { addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting() {}, clients: { claim: async () => {} } },
    caches: { keys: async () => ["tn-shell-v2", "tn-shell-v3", "tn-app-v2", "bb-app-v2", "tt-shell-v1"], delete: async (k) => { deleted.push(k); return true; }, open: async () => ({ addAll: async () => {} }) } };
  vm.runInNewContext(src("sw.js"), ctx); let done = null; handlers.activate({ waitUntil: (p) => { done = p; } }); await done;
  ok("the old sw.js deletes only its own old shell caches: " + deleted.join(","), JSON.stringify(deleted) === JSON.stringify(["tn-shell-v2", "tn-shell-v3"]));
  /* LOCKED NOTE #246 (LOCKED #246) */ ok("the old sw.js answers no request and saves nothing", Object.keys(handlers).sort().join() === "activate,install");
  const TW = (await import("../worker/tennis-worker.js")).default;
  const r = await TW.fetch(new Request("https://worker.invalid/app-mirror/%E0%A4%A.html"), {}, { waitUntil() {} }).catch((e) => ({ status: "threw " + e.message }));
  ok("/app-mirror/ answers 400 to a malformed escape (got " + r.status + ")", r.status === 400);
  const LT = await import("../worker/league-trust.js"), t0 = Date.UTC(2026, 11, 10);
  const plays = Array.from({ length: 25 }, (_x, i) => ({ lg: "L", t: t0 + i * 6 * 3600e3, win: i % 3 === 0, play: true }));
  const st = LT.evaluateLeagues(plays, null, t0 + 8 * 864e5).leagues.L;
  ok("a league paused on this pass has 0 plays since the pause: " + JSON.stringify([st.state, st.sincePlays, st.sinceScore]), st.state === "paused" && st.sincePlays === 0 && st.sinceScore === 0);
}

/* texts, docs and workflows */
const page = src("index.html"), app = src("engine/tn-app-v2.js"), wf = (f) => src(".github/workflows/" + f).replace(/^[ \t]*#.*$/gm, ""); /* a line that is switched off does not count (#1718) */
ok("no text gives 10 engine markets (Issue 13)", ![page, app, src("engine/tn-engine.js")].some((x) => /all 10 markets|none of the 10 markets/.test(x)));
ok("the ledger help gives the settle timing and Sportradar finals (Issue 13)", /rechecked every 5 minutes/.test(app) && /stored Sportradar finals/.test(app));
const dep = wf("deploy-tennis-worker.yml");
ok("the post-deploy check fails on a bad /health (Issue 19)", /curl -fsS[^\n]*\/health/.test(dep) && /grep -q '"ok":true'[^\n]*exit 1/.test(dep));
ok("the retired v1 final gate is not stated as a rule (Issue 25)", !/Final gate: each required player needs at least 7\/10/.test(page) && /There is no 7\/10 form gate/.test(page));
ok("the 70/30 snapshot note says 31+ (Issue 33)", /Needs 31\+ settled picks/.test(page) && !/Needs 30\+ settled picks/.test(page));
ok("Auto Parlay has no dead spread-cap or age-limit code (Issue 42)", !/dropCap|dropStale|relaxHtml|function legOf\(x, stage\)/.test(page));
ok("deploys pin wrangler (Issue 49)", !/wrangler@latest/.test(dep) && !/npx --yes/.test(dep) && /npm ci/.test(dep) && /"wrangler": "\d+\.\d+\.\d+"/.test(src("worker/package.json")));
ok("the deploy runs every worker-side suite first (Issue 50)", ["usage", "engine", "pool", "lock", "audit-fixes"].every((t) => new RegExp("tests/" + t + "\\.test\\.").test(dep)));
ok("the reports give the hourly whole-slate run (Issue 52)", !/every 3 hours|every 3 h;/.test(src("docs/ENGINE-V2-REPORT.md") + src("docs/PARITY-AUDIT.md")));
ok("Auto Parlay calls no basketball-app helpers (Issue 57)", !/typeof (getLocalDateKey|bbFmt12Time|bbConditionalWinProbability|formatMarginPickForDisplay|normalizeLeagueKey|isAutoFetchLeague|getCurrentModelVersion|renderTrackedPicks) ===/.test(page));
ok("deploy, tests and usage workflows read-only (Issue 59)", ["deploy-tennis-worker.yml", "tests.yml", "cf-usage.yml"].every((f) => /\npermissions:\s*\n\s+contents: read/.test(wf(f))));
const bud = src("docs/CLOUDFLARE-BUDGET.md");
ok("the budget doc does not promise the guard can never push the day over (Issue 62)", !/can never be what pushes the day over/.test(bud));
ok("the budget doc's worst day uses the hourly run's own figure (Issue 66)", !/288 \+ 4,200/.test(bud));
ok("no empty relabel function (Issue 72)", !/function relabel\(/.test(page) && !/relabel\(\)/.test(page));
ok("no EV gate leftovers (NO-EV-V1): no minEV setting and no EV table", !/minEV|tnV2EvBucket/.test(app + page) && !/EV 2-4%\) is the floor/.test(page));
ok("no live code for the removed Total Sets and Winner & Total markets (Issue 73)", !/marketKey [!=]== "wt"|mk [!=]== "wt"|k [!=]== "wt"/.test(page + app));


/* Cross-engine fixes from the basketball audit, issues 2-6, 9, 10, 26, 35, 42, 47 (made-up data only) */
{
  const req2 = createRequire(import.meta.url), vm = await import("node:vm");
  const TV = req2("../shared/table-view.js"), MO = req2("../shared/match-open.js"), DQ = req2("../shared/data-quality.js"), FM = req2("../shared/tn-formula.js");
  ok("why box names an unavailable form check (2)", TV.why({ grade: "A", chance: .7, h2h: "NONE", form: { status: "UNAVAILABLE", text: "Player A 3/3" }, required: "x" }).join(" ").includes("not enough games"));
  ok("match link of a missing match is plain text (3)", MO.link(null) === "NaN vs NaN" && MO.link(null, "A vs B") === "A vs B");
  ok("data-quality tier refuses inherited names (4)", DQ.make("constructor", 1) === null && DQ.html({ dq: ["constructor", 1] }) === "" && DQ.make("full", 1)[0] === "full");
  ok("serve/hold rows refuse impossible counts (42)", FM.serveSide([{ home: true, m: { id: "sr:match:1" } }], { rows: { 1: { h: [30, 20, 5, 10] } } }) === null
    && FM.holdSide([{ home: true, m: { id: "sr:match:1" } }], { rows: { 1: { h: [...Array(10).fill(0), -2, 5], a: [...Array(10).fill(0), 3, 5] } } }) === null
    && FM.serveSide([{ home: true, m: { id: "sr:match:1" } }], { rows: { 1: { h: [12, 20, 5, 10] } } }).serveWon === 12);
  const grab = (name) => { const i = page.indexOf("function " + name); let d = 0; for (let k = page.indexOf("{", i); k < page.length; k++) { if (page[k] === "{") d++; if (page[k] === "}" && --d === 0) return page.slice(i, k + 1); } };
  const cx = { TableView: TV, _pct: (w, l) => w + l ? w / (w + l) * 100 : NaN, isFiniteVal: (v) => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)),
    gradeActual: (p, a) => Math.abs(a - p.line) < 1e-9 ? "push" : (a > p.line) === (p.side === "OVER") ? "win" : "loss" };
  vm.createContext(cx); vm.runInContext(grab("_rec") + ";" + grab("tnValidateManualSettlement") + ";this._rec=_rec;this.val=tnValidateManualSettlement", cx);
  const rec = cx._rec([{ resultStatus: "push", actualScore: "VOID" }]);
  ok("a void push is not a settled push (35)", rec.pushes === 0 && rec.settled === 0);
  ok("manual settlement needs the stored line, lineAtPick first (47)", !cx.val({ marketKey: "tg", side: "OVER", bo: 3 }, "loss", 22).ok
    && !cx.val({ marketKey: "tg", side: "OVER", bo: 3, lineAtPick: 21.5 }, "loss", 22).ok && cx.val({ marketKey: "tg", side: "OVER", bo: 3, line: 21.5 }, "win", 22).ok);
  /* phone-room on a fake phone: quota, a fake large storage, fake timers */
  const phone = ({ idbRows = {}, note = null, quota = 1e9, failTx = false, holdTx = false } = {}) => {
    class Storage { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; }
      getItem(k) { return this.m.has(String(k)) ? this.m.get(String(k)) : null; }
      setItem(k, v) { k = String(k); v = String(v); let n = k.length + v.length; for (const [a, b] of this.m) if (a !== k) n += a.length + b.length; if (n > quota) throw new Error("quota"); this.m.set(k, v); }
      removeItem(k) { this.m.delete(String(k)); } clear() { this.m.clear(); } }
    const ls = new Storage(), ss = new Storage(), idb = new Map(Object.entries(idbRows)), timers = []; let release = null;
    if (note !== null) ls.m.set("TN_PHONE_ROOM_V1", note);
    const db = { createObjectStore() {}, close() {}, transaction() { const t = { error: new Error("idb fail"), objectStore: () => ({
        openCursor() { t._cur = true; const c = {}, L = [...idb]; let i = 0; const next = () => queueMicrotask(() => { let on = false; const x = L[i++]; c.result = x ? { key: x[0], value: x[1], continue() { if (!on) { on = true; next(); } } } : null; c.onsuccess && c.onsuccess(); if (!on) queueMicrotask(() => t.oncomplete && t.oncomplete()); }); next(); return c; },
        put(v, k) { (t._put = t._put || []).push(() => idb.set(k, v)); }, delete(k) { (t._put = t._put || []).push(() => idb.delete(k)); } }) };
      queueMicrotask(() => { if (t._cur) return; const done = () => { if (failTx) t.onerror && t.onerror(); else { (t._put || []).forEach((f) => f()); t.oncomplete && t.oncomplete(); } }; if (holdTx) release = done; else done(); }); return t; } };
    const sb = { console, Storage, Promise, Object, Array, JSON, Math, Date, String, Number, Error, queueMicrotask,
      setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; }, clearTimeout: () => {}, document: { cookie: "", addEventListener() {} }, window: null };
    sb.window = { localStorage: ls, sessionStorage: ss, PHONE_ROOM_CFG: { name: "TN" }, location: { pathname: "/", reload() {} }, stop() {}, addEventListener() {},
      indexedDB: { open() { const rq = { result: db }; queueMicrotask(() => { rq.onupgradeneeded && rq.onupgradeneeded(); rq.onsuccess && rq.onsuccess(); }); return rq; } } };
    vm.createContext(sb); vm.runInContext(src("shared/phone-room.js"), sb);
    return { ls, idb, timers, fail: (v) => { failTx = v; }, hold: (v) => { holdTx = v; }, pr: sb.window.phoneRoom, release: () => release && release() };
  };
  const tick = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  { const p = phone({ idbRows: { TN_LOCK_TOKEN_V3: "tok", OLDKEY: "gone" }, note: '{"k":{},"d":{},"r":0}' + " ".repeat(1478) }); await p.pr.ready; await tick();
    p.timers.splice(0).forEach((t) => t.f()); await tick();
    ok("deleted large-storage copies do not come back, the unlock key least of all (6, 10)", p.ls.getItem("TN_LOCK_TOKEN_V3") === null && p.ls.getItem("OLDKEY") === null && p.idb.size === 0); }
  { const p = phone({ quota: 2000, holdTx: true }); await p.pr.ready; await tick(); p.ls.setItem("BIGKEY", "x".repeat(3000));
    const f1 = p.pr.flush(); await tick(); let second = "pending"; p.pr.flush().then((v) => second = v); await tick();
    ok("a second flush waits for the first (9)", second === "pending"); p.release(); const firstOk = await f1; await tick(); ok("both flushes then say saved (9)", firstOk === true && second === true); ok("#661 saved means that the value stands in the large storage", p.idb.get("BIGKEY") === "x".repeat(3000)); }
  /* a value written while the first write is still running */
  { const p = phone({ quota: 2000, holdTx: true }); await p.pr.ready; await tick(); p.ls.setItem("BIGKEY", "x".repeat(3000)); const f1 = p.pr.flush(); await tick(); p.ls.setItem("BIGKEY2", "y".repeat(3000)); const f2 = p.pr.flush(); await tick(); const early = p.idb.has("BIGKEY2"); p.release(); await f1; p.hold(false); await tick(); p.release(); const said = await f2; await tick();
    ok("#838 what is written during a write is written after it, before anyone is told it is saved", !early && said === true && p.idb.get("BIGKEY") === "x".repeat(3000) && p.idb.get("BIGKEY2") === "y".repeat(3000)); }
  /* a phone without a note: the copies in the large storage are all that is left */
  { const p = phone({ idbRows: { KEEP1: "one", KEEP2: "two", KEEP3: "three" } }); await p.pr.ready; await tick(); ok("#1255 #1404 copies that were not deleted come back, every one of them", ["one", "two", "three"].every((v, i) => p.ls.getItem("KEEP" + (i + 1)) === v)); }
  { const p = phone({ quota: 2000, failTx: true }); await p.pr.ready; await tick(); p.ls.setItem("BIGKEY", "x".repeat(3000));
    let retries = 0; for (let i = 0; i < 8; i++) { await p.pr.flush(); await tick(); retries += p.timers.splice(0).filter((t) => t.ms >= 2000 && t.ms !== 7000 /* the wait for the storage to open */).length; }
    ok("a failed large-storage write keeps being retried (5)", retries >= 8);
    ok("#661 each failed write asks for exactly one new try: " + retries, retries === 8 && !p.idb.has("BIGKEY")); p.fail(false); await p.pr.flush(); await tick(); ok("#661 and once the storage works again the value is really there", p.idb.get("BIGKEY") === "x".repeat(3000)); }
  { const store = new Map([["TN_LOCK_TOKEN_V3", JSON.stringify({ token: "madeup", exp: Date.now() + 3600e3 })]]);
    const sb = { console, JSON, Math, Date, String, Number, Promise, Object, TypeError, Error, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1,
      document: { addEventListener() {}, getElementById: () => null, body: null, head: null, createElement: () => ({ style: {}, querySelector: () => null }) },
      localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: () => { throw new Error("remove failed"); } }, window: null };
    sb.window = { ENGINE_LOCK_CFG: { base: "https://example.invalid", key: "TN_LOCK_TOKEN_V3", title: "T" }, addEventListener() {},
      fetch: async () => ({ status: 200, ok: true, json: async () => ({ ok: true, configured: true, valid: true }) }) };
    vm.createContext(sb); vm.runInContext(src("tools/engine-lock.client.js"), sb);
    sb.window.__engineLock.show("expired"); await tick();
    ok("a failed token delete does not bring the stale token back (26)", sb.window.__engineLock.token() === "");
    /* the app is opened again: the old unlock is still in the storage, and the server says that it is over */
    let asked = 0; sb.window = { ENGINE_LOCK_CFG: sb.window.ENGINE_LOCK_CFG, addEventListener() {}, fetch: async () => { asked++; return { status: 200, ok: true, json: async () => ({ ok: true, configured: true, valid: false }) }; } }; const s2 = Object.assign({}, sb, { window: sb.window }); vm.createContext(s2); vm.runInContext(src("tools/engine-lock.client.js"), s2); s2.window.__engineLock.check(); await tick(); await tick();
    ok("#662 #1329 a stale unlock that could not be deleted is asked about at the next start, and then it opens nothing: " + asked, asked > 0 && s2.window.__engineLock.token() === "" && store.has("TN_LOCK_TOKEN_V3")); store.delete("TN_LOCK_TOKEN_V3"); }
  { let written = null; const taken = [];
    const cx2 = { console, TN_TEST_MODE: false, TRACKER_KEY: "TN_TRACKER_V1", TN_TRACKER_BAK_KEY: "B", TN_TRACKER_CORRUPT_KEY: "C",
      g_tracker: { picks: [{ signature: "old", resultStatus: "pending" }] }, g_tnPersist: {}, window: {},
      leanFix() {}, trackerDebug() {}, tnStampRevs() {}, tnTombReload() {}, tnParseSnap: (v) => { try { const j = JSON.parse(v || "null"); return j && j.picks; } catch { return null; } },
      tnMergeInto: () => ({ added: 0, replaced: 0 }), engineDebug() {}, tnPruneOldPicks() {}, tnSyncFp() {}, tnIdbSave() {}, tnIdbHydrate() {}, tnPaintBadge() {}, tnScheduleRetry() {}, setEngineAlert() {},
      localStorage: { getItem(k) { if (k === "TN_TRACKER_V1") throw new Error("read failed"); return written; }, setItem(k, v) { written = v; }, removeItem(k) { taken.push(k); } } };
    vm.createContext(cx2); vm.runInContext(grab("trackerSave") + ";trackerSave()", cx2);
    ok("a tracker copy that could not be read is not overwritten (34)", written === null); ok("#880 and it is not deleted either: " + taken.join(), !taken.includes("TN_TRACKER_V1")); }
/* weak tests of the list, part 17 */
  { /* the why box, the links, the badge, the served and held games, the record and the settling by hand: also when all is well */
    const say = (o) => TV.why(Object.assign({ grade: "A", chance: .7, h2h: "NONE", required: "x" }, o)).join(" | "); ok("#1328 the why box says passed and failed", /Player A 8\/10 — passed/.test(say({ form: { status: "PASS", text: "Player A 8/10" } })) && /Player A 3\/10 — failed/.test(say({ form: { status: "FAIL", text: "Player A 3/10" } })) && /win chance 70\.0%/.test(say({})) && /2\/3 same-market meetings/.test(say({ h2h: { hits: 2, used: 3, result: "passed" } })));
    const L = MO.link({ league: "ATP|x", id: "sr:match:1", home: 'A "x" <b>', away: "B & C", start: 5 }); ok("#1328 a match with a league is a link, and its names are only text: " + L, /^<span class="match-open" role="link"/.test(L) && L.includes("A &quot;x&quot; &lt;b&gt; vs B &amp; C") && !L.includes("<b>") && JSON.parse(/data-match-open="([^"]*)"/.exec(L)[1].replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")).id === "sr:match:1");
    ok("#1328 the badge says high, medium and low", [["full", 1, "H"], ["full", 0, "M"], ["thin", 1, "M"], ["thin", 0, "L"], ["insufficient", 1, "L"]].every(([t, n, w]) => DQ.html({ dq: DQ.make(t, n) }).includes(">DQ " + w + "</span>")));
    const cnt = (hw, hp, sw) => [sw, 20, 5, 10, 0, 0, 0, 0, 0, 0, hw, hp], rw = { rows: { 1: { h: cnt(8, 10, 12), a: cnt(3, 5, 9) }, 2: { h: cnt(7, 9, 11), a: [14, 30, 6, 21, 0, 0, 0, 0, 0, 0, 6, 8] } } }, mm = (id, home) => ({ home, m: { id: "sr:match:" + id } });
    const s1 = FM.serveSide([mm(1, true)], rw), s2 = FM.serveSide([mm(2, false)], rw), sb2 = FM.serveSide([mm(1, true), mm(2, false)], rw), h1 = FM.holdSide([mm(1, true)], rw), h2 = FM.holdSide([mm(2, false)], rw);
    ok("#1254 the served points of the player at home and away: " + JSON.stringify([s1, s2, sb2]), JSON.stringify(s1) === JSON.stringify({ serveWon: 12, servePlayed: 20, returnWon: 5, returnPlayed: 10, n: 1 }) && JSON.stringify(s2) === JSON.stringify({ serveWon: 14, servePlayed: 30, returnWon: 6, returnPlayed: 21, n: 1 }) && JSON.stringify(sb2) === JSON.stringify({ serveWon: 26, servePlayed: 50, returnWon: 11, returnPlayed: 31, n: 2 }));
    ok("#879 the games held and broken: " + JSON.stringify([h1, h2]), JSON.stringify(h1) === JSON.stringify({ hw: 8, hp: 10, bw: 2, bp: 5, n: 1 }) && JSON.stringify(h2) === JSON.stringify({ hw: 6, hp: 8, bw: 2, bp: 9, n: 1 }));
    const R = cx._rec([{ resultStatus: "win" }, { resultStatus: "win" }, { resultStatus: "win" }, { resultStatus: "loss" }, { resultStatus: "push", actualScore: "22" }, { resultStatus: "push", actualScore: "VOID" }, { resultStatus: "pending" }, { resultStatus: "win", lean: true }]); ok("#1256 the record counts wins, losses and real pushes: " + JSON.stringify(R), R.wins === 3 && R.losses === 1 && R.pushes === 1 && R.settled === 5 && R.winPct === 75);
    ok("#616 with two lines the one of the time of the pick decides", cx.val({ marketKey: "tg", side: "OVER", bo: 3, lineAtPick: 21.5, line: 30.5 }, "win", 22).ok && !cx.val({ marketKey: "tg", side: "OVER", bo: 3, lineAtPick: 21.5, line: 30.5 }, "loss", 22).ok); }
  { const now2 = Date.now(), m = P.mergePool([{ id: "1", t: now2, hid: "sr:competitor:5", ground: "Clay", cat: "ATP" }], [{ id: "1", t: now2, hid: null, ground: "", cat: "" }], now2)[0];
    ok("a duplicate pool row keeps the fields the later copy lacks (50)", m.hid === "sr:competitor:5" && m.ground === "Clay" && m.cat === "ATP"); }
}

/* weak tests of the list, part 17 */
{ /* final scores: what the long last sets count for */
  const want = { "6-4 4-6 8-6": [34, 18, 16, 2, 1, 3, false], "6-4 4-6 12-10": [21, 11, 10, 2, 1, 3, true], "4-6 6-4 10-8": [21, 11, 10, 2, 1, 3, true], "6-4 4-6 1-0": [21, 11, 10, 2, 1, 3, true], "6-4 4-6 6-4 4-6 13-12": [65, 33, 32, 3, 2, 5, false], "6-4 4-6 6-4 4-6 12-10": [62, 32, 30, 3, 2, 5, false], "6-3 4-6 6-4": [29, 16, 13, 2, 1, 3, false] };
  Object.keys(want).forEach((c) => { const f = fin(c), got = f && [f.total, f.gA, f.gB, f.sa, f.sb, f.bestOf, !!f.mtb]; ok("#1101 #2165 the games of " + c + ": " + JSON.stringify(got), JSON.stringify(got) === JSON.stringify(want[c])); });
  /* the SportyBet reader: which side is which, and no quarter lines anywhere */
  const o = S.mapMarket(mk("total=22.5")), w = S.mapMarket(mk("total=22")); ok("#766 over is over and under is under: " + JSON.stringify([o.tnKey, o.s1, o.s2]), [o, w].every((x, i) => x.tnKey === "tg" && x.marketId === "189" && x.s1.outcomeId === "12" && x.s1.desc === "Over " + (i ? "22" : "22.5") && x.s2.outcomeId === "13" && x.s2.desc === "Under " + (i ? "22" : "22.5") && x.s1.odds === 1.9));
  const hc = (id, l, set) => ({ id, specifier: (set ? "setnr=1|" : "") + "hcp=" + l, status: 0, outcomes: [{ id: "1714", desc: `Home (${l})`, odds: "1.90", isActive: 1 }, { id: "1715", desc: `Away (${-l > 0 ? "+" : ""}${-l})`, odds: "1.90", isActive: 1 }] });
  [mk("total=22.25"), mk("total=22.75"), Object.assign(mk("total=9.75"), { id: "204", specifier: "setnr=1|total=9.75" }), hc("187", -3.25), hc("187", -3.75), hc("188", -1.25), hc("203", -1.75, true)].forEach((x) => { const r = S.mapMarket(x) || {}; ok("#840 #900 a quarter line gives a reason and nothing that can be played: " + x.id + " " + x.specifier + " " + JSON.stringify(r), /quarter line/.test(String(r.issue)) && Object.keys(r).join() === "issue"); });
  ok("#840 a half handicap is read", (S.mapMarket(hc("187", -3.5)) || {}).line === -3.5 && (S.mapMarket(hc("203", -1.5, true)) || {}).tnKey === "fh");
  /* the outcome without a label: only its own line goes */
  const all = (s) => s.events.flatMap((x) => (x.L || []).map((l) => x.id + " " + l[2] + " " + l[3])).sort(), lost = all(base).filter((x) => !all(snap).includes(x)); ok("#836 only the line with the missing label is gone: " + lost.join(), lost.length === 1 && / 189 /.test(lost[0]) && all(snap).length === all(base).length - 1 && snap.issues.some((x) => !base.issues.includes(x) && x.includes(lost[0].split(" ")[0])));
}
{ /* Elo: every setting, both players, the ground */
  const run = (cfg, o) => { const p = E.createEloPool(cfg); p.update(Object.assign({}, m, o)); return p; }, d = (p, x) => p.players.get(x).r - 1500, by = (a, b) => Math.abs(a - b) < 1e-9, k = (off, n) => 250 / Math.pow(n + off, 0.4) / 2;
  ok("#1327 the settings of the Elo each do what they say", by(d(run({ kOff: 100 }), "x"), k(100, 0)) && by(d(run(), "x"), k(5, 0)) && by(d(run(), "y"), -k(5, 0)) && by(d(run({ slamWeight: 2 }, { slam: true }), "x"), 2 * k(5, 0)) && by(d(run({ retiredWeight: 0.25 }, { retired: true }), "x"), k(5, 0) / 4) && by(d(run({ slamWeight: 2 }), "x"), k(5, 0)) && by(E.eloK(30), 250 / Math.pow(35, 0.4)));
  { const p = run({}, { surface: "clay" }), x = p.players.get("x"), y = p.players.get("y"); ok("#1327 and the ground of the match moves for both", by(x.surf.clay, 1500 + k(5, 0)) && by(y.surf.clay, 1500 - k(5, 0)) && x.surf.hard === 1500 && x.ns.clay === 1); }
  ok("#660 the pool of the tour really is fitted: " + JSON.stringify([A.matches, A.ratings["max mid"], A.elo["max mid"]]), A.matches === 12 && ["max mid", "sam strong", "weak will"].every((n) => Array.isArray(A.ratings[n]) && Number.isFinite(A.ratings[n][0]) && A.ratings[n][1] === (n === "max mid" ? 12 : 6) && A.elo[n][1] === A.ratings[n][1]) && A.ratings["sam strong"][0] > A.ratings["max mid"][0] && A.ratings["max mid"][0] > A.ratings["weak will"][0]);
  ["US Open, New York, USA Men Singles", "Australian Open, Melbourne, Australia Men Singles", "French Open, Paris, France Men Singles", "Roland Garros Men Singles"].forEach((lg) => { const s = slamStep(lg), q = slamStep(lg.replace(/ Men Singles/, ", Qualification Men Singles")); ok("#835 the pool gives this Grand Slam its weight, its qualifying not: " + lg + " " + [s, q], Math.abs(s / eN - 1.1) < 0.01 && Math.abs(q - eN) < 1e-9); });
  /* the worker works out the same from its stored finals */
  const { rebuildDerived } = await import("../worker/backend.js"), day = new Date(Date.now() - 2 * D).toISOString().slice(0, 10), out = {};
  for (const tn of ["Halle, Germany Men Singles", "Wimbledon, London, Great Britain Men Singles", "US Open, New York, USA Men Singles", "Australian Open, Melbourne, Australia Men Singles", "French Open, Paris, France Men Singles", "Wimbledon, Qualification Men Singles", "US Open, New York, USA, Qualification Men Singles"]) { const env = fakeEnv(); await putJson(env, "finals/" + day + ".json", { rows: { 1: { id: "sr:match:1", t: Date.now() - 2 * D, st: "Ended", cat: "ATP", tn, h: "Slam, Sid", a: "Other, Oz", g: [[6, 3], [6, 4]], ss: "2:0" } } }); await rebuildDerived(env); const j = JSON.parse(env.store.get("tennis/v2/derived.json").body); out[tn] = j.elo[nameKey("Slam, Sid")][0] - 1500; }
  const n = out["Halle, Germany Men Singles"]; ok("#835 the worker gives the Grand Slams their weight, the qualifying not: " + JSON.stringify(out), n > 0 && Object.keys(out).every((t) => Math.abs(out[t] / n - (/Halle|Qualif/.test(t) ? 1 : 1.1)) < 0.01)); }
{ /* texts, documents and workflows: what must be there, and in any form what must not */
  ok("#839 the reports say that the whole slate runs every hour", /whole-slate run \(headless page, every hour/.test(src("docs/ENGINE-V2-REPORT.md")) && /shadow-run\.yml` \(hourly/.test(src("docs/PARITY-AUDIT.md"))); { const row = /Hourly whole-slate run \|[^\n]*?= \*\*([\d,]+)\*\*/.exec(bud), worst = /\*\*Worst day:\*\*[^\n]*/.exec(bud); ok("#839 the worst day is counted with the figure of the hourly run: " + (row && row[1]), !!row && row[1] === "14,808" && 24 * (17 + 120 * 5) === 14808 && !!worst && worst[0].includes(row[1])); }
  const every = (dep.match(/(?:npx|npm exec|pnpm|yarn)[^\n|;&]*?wrangler\S*/g) || []); ok("#1405 only the installed wrangler is used: " + [...new Set(every)].join(), every.length >= 5 && every.every((x) => x === "npx --no wrangler") && !/wrangler@/.test(dep));
  ok("#1718 a check that is switched off is not there", !/curl -fsS[^\n]*\/health/.test(dep.replace(/^.*curl -fsS.*$/gm, "")) && dep.split("\n").every((l) => !/^\s*#/.test(l)) && /\n {10}[^\n]*curl -fsS[^\n]*\/health/.test(dep) && ["usage", "engine", "pool", "lock", "audit-fixes"].every((t) => new RegExp("\\n\\s+(?:run: |- )?node tests/" + t + "\\.test\\.").test(dep)));
  ["deploy-tennis-worker.yml", "tests.yml", "cf-usage.yml"].forEach((f) => { const b = wf(f).split(/\n(?=[ \t]*permissions:)/).slice(1).map((x) => { const L = x.split("\n"), ind = /^\s*/.exec(L[0])[0].length, r = [L[0].trim()]; for (const l of L.slice(1)) { if (!l.trim()) continue; if (/^\s*/.exec(l)[0].length <= ind) break; r.push(l.trim()); } return r.join(" "); }); ok("#1996 this workflow may read and nothing else: " + f + " " + b.join(" / "), b.length >= 1 && b.every((x) => x === "permissions: contents: read")); });
  const wt = (page + app).split("\n").filter((l) => /["'`]wt["'`]|\bwt\s*:/.test(l)); ok("#1417 the removed market is named only in the list of removed markets: " + wt.length, wt.length === 1 && /^const TN_REMOVED_MARKETS = new Set\(\["mw", "fw", "ts", "wt"\]\);/.test(wt[0].trim()));
  const alien = (page + app).match(/\b(getLocalDateKey|bbFmt12Time|bbConditionalWinProbability|formatMarginPickForDisplay|normalizeLeagueKey|isAutoFetchLeague|getCurrentModelVersion|renderTrackedPicks)\b/g); ok("#2380 no helper of the basketball app is named in any form: " + (alien || []).join(), !alien); }
console.log(`audit-fix tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
