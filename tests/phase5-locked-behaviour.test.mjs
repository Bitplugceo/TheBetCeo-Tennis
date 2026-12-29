import "./no-pin-open.mjs";
/* LOCKED NOTE #1540 (LOCKED #1540): issue 697, LOCKED NOTE #1559 (LOCKED #1559): issue 802, LOCKED NOTE #1591 (LOCKED #1591): issue 936, LOCKED NOTE #1598 (LOCKED #1598): issue 986, LOCKED NOTE #1715 (LOCKED #1715): issue 1763, LOCKED NOTE #1723 (LOCKED #1723): issue 1775, LOCKED NOTE #1750 (LOCKED #1750): issue 1864, LOCKED NOTE #1793 (LOCKED #1793): issue 2059, LOCKED NOTE #1817 (LOCKED #1817): issue 2213, LOCKED NOTE #1828 (LOCKED #1828): issue 2318, LOCKED NOTE #1859 (LOCKED #1859): issue 2375, LOCKED NOTE #1860 (LOCKED #1860): issue 2376. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #2189 (LOCKED #2189): issue 2135. Fixed for good, see LOCKED-NOTES.md. */
/* Phase 5 / audit issue 193: behaviour tests for locked notes, run on the real
   functions. Made-up data only, no live services. A locked note that names this
   file in its "test" field is guarded by the behaviour below, not only by a text
   snippet. Covers audit issues 2, 3, 4, 35, 42, 47, 90, 92, 158, 193, 249, 259,
   266, 273, 278, 293, 294 and the PREDICTIONS-button design choice (LOCKED #218).
   Run: node tests/phase5-locked-behaviour.test.mjs */
import fs from "fs"; import vm from "vm"; import { createRequire } from "module";
import { check } from "../tools/locked-notes.mjs";
const req = createRequire(import.meta.url);
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
const names = new Set(); const ok = (name, c, x) => { names.add(name.split(" ")[0]); if (c) pass++; else { fail++; console.log("  FAIL " + name + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };

/* issue 2 + issue 3 + issue 4: shared helpers on made-up data */
{
  const TV = req("../shared/table-view.js"), MO = req("../shared/match-open.js"), DQ = req("../shared/data-quality.js");
  ok("2 why box: unavailable form is 'not enough games', not 'failed'",
    TV.why({ grade: "A", chance: .7, h2h: "NONE", form: { status: "UNAVAILABLE", text: "Player A 3/3" }, required: "x" }).join(" ").includes("not enough games"));
  ok("3 link of a missing match does not throw", MO.link(null) === "NaN vs NaN" && MO.link(null, "A vs B") === "A vs B");
  ok("4 data-quality tier refuses inherited names", DQ.make("constructor", 1) === null && DQ.make("full", 1)[0] === "full");
}
/* issue 42 + issue 158: formula guards */
{
  const FM = req("../shared/tn-formula.js");
  ok("42 serve/hold rows refuse impossible counts",
    FM.serveSide([{ home: true, m: { id: "sr:match:1" } }], { rows: { 1: { h: [30, 20, 5, 10] } } }) === null
    && FM.serveSide([{ home: true, m: { id: "sr:match:1" } }], { rows: { 1: { h: [12, 20, 5, 10] } } }).serveWon === 12);
  const sh = FM.share({ params: null }, [null, { gW: 12, gL: 6 }], 10);
  ok("158 a null history row does not abort share()", sh && sh.n === 1 && sh.games === 18, sh);
}
/* issue 35 + issue 47: page functions cut out of index.html */
{
  const grab = (name) => { const i = html.indexOf("\nfunction " + name + "(") + 1; if (!i) throw new Error("#1763 no function " + name); let d = 0; for (let k = html.indexOf("{", i); k < html.length; k++) { if (html[k] === "{") d++; if (html[k] === "}" && --d === 0) return html.slice(i, k + 1); } };
  const cx = { TableView: req("../shared/table-view.js"), _pct: (w, l) => w + l ? w / (w + l) * 100 : NaN, isFiniteVal: (v) => typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)), TN_V2_KEYS: new Set(["tg", "gh", "pa", "pb", "sh", "ft", "fh"]), TN_V2_AB: new Set(["gh", "sh", "fh"]) };
  vm.createContext(cx); vm.runInContext(grab("tnV2Grade") + ";" + grab("gradeActual") + ";" + grab("_rec") + ";" + grab("tnValidateManualSettlement") + ";this._rec=_rec;this.val=tnValidateManualSettlement", cx);
  const rec = cx._rec([{ resultStatus: "push", actualScore: "VOID" }]);
  ok("35 a void push is not a settled push", rec.pushes === 0 && rec.settled === 0, rec);
  ok("47 manual settlement needs the stored line", !cx.val({ marketKey: "tg", side: "OVER", bo: 3 }, "loss", 22).ok
    && cx.val({ marketKey: "tg", side: "OVER", bo: 3, line: 21.5 }, "win", 22).ok);
  const man = (o, s, a) => cx.val(Object.assign({ marketKey: "gh", side: "A", bo: 3, line: -3.5 }, o), s, a).ok; ok("#697 a handicap is graded by hand as the engine grades it", JSON.stringify([man({}, "win", 5), man({}, "loss", 5), man({}, "loss", 3), man({ side: "B" }, "win", 3), man({ side: "B" }, "loss", 5), man({ line: 4 }, "push", -4), man({ line: 4 }, "win", -4), man({ marketKey: "tg", side: "UNDER", line: 21.5 }, "win", 20)]) === "[true,false,true,true,true,true,false,true]", [man({}, "win", 5), man({}, "loss", 5), man({}, "loss", 3), man({ side: "B" }, "win", 3), man({ side: "B" }, "loss", 5), man({ line: 4 }, "push", -4), man({ line: 4 }, "win", -4), man({ marketKey: "tg", side: "UNDER", line: 21.5 }, "win", 20)]);
}
/* issue 90 + issue 92: worker helpers */
{
  const { compactSbEvent, buildSnapshot } = await import("../worker/sb-lines.js");
  const ev = { eventId: "sr:match:9", status: 0, estimateStartTime: Date.now() + 9e7, homeTeamName: "", awayTeamName: "  ",
    sport: { category: { name: "ATP", tournament: { name: "ATP Doha Men Singles" } } },
    markets: [{ id: "189", specifier: "total=21.5", status: 0, outcomes: [{ id: "12", desc: "Over (21.5)", odds: 1.9, isActive: 1 }, { id: "13", desc: "Under (21.5)", odds: 1.9, isActive: 1 }] }] };
  ok("90 a fixture with no player names is not listed",
    compactSbEvent(ev, null).skip === "no name" && buildSnapshot([{ data: { tournaments: [{ events: [ev] }] } }], {}).events.length === 0);
  const { srSets } = await import("../worker/sr.js");
  ok("92 a missing middle set gives no sets, not shifted sets",
    JSON.stringify(srSets({ periods: { p1: { home: 6, away: 4 }, p3: { home: 6, away: 3 } } })) === "[]");
}
/* issue 249 + issue 259 + issue 266 + issue 273 + issue 278: absence/order facts
   the behaviour rests on (full behaviour in tests/phase5-tn-f.test.mjs) */
{
  const { WAYS } = await import("../tools/settings-core.mjs");
  ok("249 no --injury-title anywhere", !html.includes("--injury-title"));
  const at = html.indexOf('$("apStart").addEventListener("click"');
  ok("259 Predict click has no unreachable openLeagues branch", at >= 0 && !html.slice(at, html.indexOf('$("apPause")', at)).includes("openLeagues"));
  ok("266 no unused slope in honest-core", !/\bslope\b/.test(fs.readFileSync(new URL("../tools/honest-core.mjs", import.meta.url), "utf8")));
  ok("273 WAYS order: ratings + best settings is 6", WAYS[6] === "ratings + best settings", WAYS);
  ok("278 raid finish uses a per-step let open", fs.readFileSync(new URL("../shared/raid.js", import.meta.url), "utf8").includes("let open = true"));
}
/* issue 293: unknown league trust is not "unpaused" */
{
  const src = fs.readFileSync(new URL("../engine/tn-app-v2.js", import.meta.url), "utf8");
  const seg = src.slice(src.indexOf("const TN_TRUST_KEY"), src.indexOf("function tnLeagueTrustHtml"));
  const cx = vm.createContext({ console, localStorage: { getItem: () => null, setItem: () => {} },
    TN_WORKER_URL: "x", fetch: async () => { throw new Error("offline"); }, setTimeout, setInterval });
  vm.runInContext(seg + "\nglobalThis.__={set trust(v){g_tnTrust=v},why:tnLeaguePausedWhy,pause:tnLeaguePauseRows};", cx);
  let rows = [{ pick: "Over 20.5", grade: "A", reason: "" }];
  cx.__.pause(rows, { name: "ATP Doha" });
  ok("293 trust not loaded: pick held as NO PLAY shadow, held pick kept",
    rows[0].pick === "NO PLAY" && rows[0].heldPick === "Over 20.5" && /NOT LOADED/.test(rows[0].reason), rows[0]);
  cx.__.trust = { leagues: { "ATP Doha": { state: "paused", wins: 2, plays: 20, hit: .1, be: .55, score: -9, sincePlays: 0, sinceScore: 0 } } };
  rows = [{ pick: "Over 20.5", grade: "A", reason: "" }]; cx.__.pause(rows, { name: "ATP Doha" });
  { const two = [{ pick: "Over 20.5", grade: "A", reason: "71% to win." }]; cx.__.pause(two, { name: "ATP Doha" }); ok("#2135 a paused league says so first, and the chance of the held pick stays behind it", /^LEAGUE PAUSED/.test(two[0].reason) && two[0].reason.endsWith(" 71% to win.") && !/undefined| $/.test(rows[0].reason), [two[0].reason, rows[0].reason]); }
  ok("293 trust loaded, league paused: NO PLAY", rows[0].pick === "NO PLAY" && /LEAGUE PAUSED/.test(rows[0].reason), rows[0]);
  cx.__.trust = { leagues: {} };
  rows = [{ pick: "Over 20.5", grade: "A", reason: "" }]; cx.__.pause(rows, { name: "ATP Doha" });
  ok("293 trust loaded, league not paused: pick stands", rows[0].pick === "Over 20.5", rows[0]);
}
/* issue 294: a test that checked nothing must not exit green */
{
  for (const f of ["same-look-page", "slip-size-page", "match-open-page"]) {
    const t = fs.readFileSync(new URL(`./${f}.test.mjs`, import.meta.url), "utf8");
    /* LOCKED NOTE #217: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    ok(`294 ${f}: missing playwright fails, never skips green`,
      !/skipped: no playwright/.test(t) && /no playwright here/.test(t) && /process\.exit\(1\)/.test(t));
  }
}
/* issue 193: the guard itself rejects signature-only guards and missing
   behaviour tests/markers (the deepening, exercised not just present) */
{
  const base = { n: 1, title: "Audit issue 999: x", was: "w", now: "n", file: "index.html", has: ["PREDICTIONS"] };
  ok("193 a sound note passes check()", check([base]).length === 0, check([base]));
  ok("193 a signature-only guard is rejected",
    check([Object.assign({}, base, { has: ["function tnLeaguePausedWhy(name) {"] })]).some((b) => /signature/.test(b)));
  ok("193 a missing behaviour-test file is rejected",
    check([Object.assign({}, base, { test: "tests/no-such-test.test.mjs" })]).some((b) => /behaviour test/.test(b)));
  ok("193 a behaviour test without this note's marker is rejected",
    check([Object.assign({}, base, { test: "tests/locked-notes.test.mjs" })]).some((b) => /no longer names/.test(b)));
  ok("193 this file satisfies its own marker rule",
    check([Object.assign({}, base, { title: "Audit issue 193: x", test: "tests/phase5-locked-behaviour.test.mjs" })]).length === 0);
}
/* PREDICTIONS design choice */
ok("PREDICTIONS button is the lock button on purpose",
  html.includes('id="engineRelockBtn"') && /Design: The header word PREDICTIONS is the lock button/.test(html));

/* weak tests of the list, part 26 */
{ /* the same places again, with what has to be right beside what is refused */
  const TV = req("../shared/table-view.js"), FM = req("../shared/tn-formula.js"), box = TV.why({ grade: "A", chance: .7, h2h: "NONE", form: { status: "UNAVAILABLE", text: "Player A 3/3" }, required: "x" }).join(" "), no = TV.why({ grade: "A", chance: .7, h2h: "NONE", form: { status: "FAIL", text: "Player A 3/9" }, required: "x" }).join(" ");
  ok("#1864 form that can not be counted never says failed, form that failed does", !/fail/i.test(box) && /not enough games/.test(box) && /fail/i.test(no) && !/not enough games/.test(no), [box, no]);
  const one = (r, away) => ({ rows: { 1: away ? { a: r } : { h: r } } }), v = (home) => [{ home, m: { id: "sr:match:1" } }], S = (r) => FM.serveSide(v(true), one(r)), good = S([12, 20, 5, 10]);
  ok("#2376 service counts: whole, never below nothing, never more won than played, on both halves", JSON.stringify(good) === '{"serveWon":12,"servePlayed":20,"returnWon":5,"returnPlayed":10,"n":1}' && [[12, 20, 11, 10], [30, 20, 5, 10], [12.5, 20, 5, 10], [12, 20, 5, 10.5], [-1, 20, 5, 10], [12, 20, -5, 10], [12, 0, 5, 10], ["12", 20, 5, 10], [null, 20, 5, 10]].every((r) => S(r) === null) && FM.serveSide(v(false), one([7, 9, 2, 3], true)).serveWon === 7, good);
  const H = (x, o) => { const row = (y) => Object.assign(Array(12).fill(0), { 10: y[0], 11: y[1] }); return FM.holdSide(v(true), { rows: { 1: { h: row(x), a: row(o) } } }); }; ok("#2376 service games held: the same rules", JSON.stringify(H([8, 10], [6, 9])) === '{"hw":8,"hp":10,"bw":3,"bp":9,"n":1}' && [[[-2, 10], [6, 9]], [[8, 10], [10, 9]], [[8.5, 10], [6, 9]], [[8, 0], [6, 9]], [[8, 10], [6, null]]].every(([x, o]) => H(x, o) === null), H([8, 10], [6, 9]));
  const sh = (h) => FM.share({ params: null }, h, 10).s, base = sh([{ gW: 12, gL: 6 }]); ok("#1775 the share of the games itself: a little under two thirds, the same with an empty row, turned round for the other side", Math.abs(base - 0.5454545) < 1e-6 && sh([null, { gW: 12, gL: 6 }]) === base && Math.abs(sh([null, { gW: 6, gL: 12 }]) + base - 1) < 1e-12 && sh([null, { gW: 1200, gL: 600 }]) > 0.65, base);
  const { srSets } = await import("../worker/sr.js"), p = (x) => JSON.stringify(srSets({ periods: x })); ok("#2213 the sets that are there are read, in their order, and a blank one ends it all", p({ p1: { home: 6, away: 4 }, p2: { home: "3", away: 6 }, p3: { home: 7, away: 6 } }) === "[[6,4],[3,6],[7,6]]" && p({ p2: { home: 1, away: 0 }, p1: { home: 0, away: 6 } }) === "[[0,6],[1,0]]" && p({ p1: { home: 6, away: 4 }, p2: { home: "", away: 3 }, p3: { home: 6, away: 3 } }) === "[]" && p({ p1: { home: 6, away: 4 }, p2: { home: null, away: null } }) === "[[6,4]]" && p({}) === "[]"); }
{ /* a pick that is held: everything on it, and records that are too old */
  const src = fs.readFileSync(new URL("../engine/tn-app-v2.js", import.meta.url), "utf8"), seg = src.slice(src.indexOf("const TN_TRUST_KEY"), src.indexOf("function tnLeagueTrustHtml")), go = (saved, later) => { const now = Date.now(), cx = vm.createContext({ console, Date: class extends Date { static now() { return now + (cx.late || 0); } }, localStorage: { getItem: (k) => (k === "TN_LEAGUE_TRUST_V1" ? saved(now) : null), setItem() {} }, TN_WORKER_URL: "x", fetch: async () => { throw new Error("offline"); }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0 }); vm.runInContext(seg + "\nglobalThis.__ = { pause: tnLeaguePauseRows };", cx); cx.late = later || 0; const r = [{ pick: "OVER 20.5", grade: "A", reason: "why", prob: 0.7 }, { pick: "NO PLAY", grade: "", reason: "own" }]; cx.__.pause(r, { name: "ATP Doha" }); return JSON.stringify([r[0].pick, r[0].grade, r[0].heldPick || "", r[0].blockedPick || "", r[0].leaguePaused === true, r[0].prob, r[0].reason === "why" ? "" : /NOT LOADED/.test(r[0].reason) ? "old" : /LEAGUE PAUSED/.test(r[0].reason) ? "paused" : r[0].reason, r[1].reason, "heldPick" in r[1]]); };
  const book = (age, leagues, raw) => (now) => raw || JSON.stringify({ ok: true, fetchedAt: now - age, leagues }), H = 36e5, stands = '["OVER 20.5","A","","",false,0.7,"","own",false]', held = (w) => '["NO PLAY","","OVER 20.5","OVER 20.5",true,0.7,"' + w + '","own",false]', bad = { "ATP Doha": { state: "paused", wins: 2, plays: 20, hit: .1, be: .55, score: -9, sincePlays: 0, sinceScore: 0 } };
  const got = [go(book(5.9 * H, {})), go(book(6.1 * H, {})), go(book(5.9 * H, {}), 0.2 * H), go(book(H, bad)), go(book(0, null)), go(book(0, 0, "{broken")), go(() => null)]; ok("#2375 records of the leagues count for six hours, on the phone and in a page that stays open; without them every pick is held", got.join() === [stands, held("old"), held("old"), held("paused"), held("old"), held("old"), held("old")].join(), got); ok("#2318 a held pick has no grade, says it is held and what it was, and keeps its chance", got[3] === held("paused"), got[3]); }
{ /* a page test on a computer without the browser ends red, and that is tried */
  const { spawnSync } = await import("node:child_process"), hook = "data:text/javascript," + encodeURIComponent('import M from "node:module"; const was = M._load; M._load = function (n) { if (/playwright/.test(n)) { const e = new Error("Cannot find module"); e.code = "MODULE_NOT_FOUND"; throw e; } return was.apply(this, arguments); };'); const out = ["same-look-page", "slip-size-page", "match-open-page", "refresh-open-page"].map((f) => { const r = spawnSync(process.execPath, ["--import", hook, new URL("./" + f + ".test.mjs", import.meta.url).pathname], { encoding: "utf8", timeout: 20000 }); return [f, r.status, /no playwright here/.test(r.stdout)].join(); }); ok("#802 without a browser a page test ends red and says why", out.join(" ") === "same-look-page,1,true slip-size-page,1,true match-open-page,1,true refresh-open-page,1,true", out); }
{ /* the button PREDICTIONS */
  const tags = html.match(/<button[^>]*id="engineRelockBtn"[^>]*>[^<]*/g) || [], t = tags[0] || "", code = (t.match(/onclick="([^"]*)"/) || [])[1] || "", calls = []; vm.runInNewContext(code, { window: { engineRelock: () => calls.push("lock") } }); const css = (html.replace(/=== LOOK CSS BEGIN ===[\s\S]*?=== LOOK CSS END ===/, "").match(/#engineRelockBtn[^{}]*\{[^}]*\}/g) || []).join(" "); ok("#2059 #986 one press on PREDICTIONS locks the engine; there is one such button, to be seen and to be pressed: since 29 December 2026 as Lock now under More", tags.length === 1 && /lock: function \(\) \{[^\n]*click\("engineRelockBtn"\); \}/.test(html) && /act="lock"|"lock"/.test(html) && />\s*PREDICTIONS\s*$/.test(t) && calls.join() === "lock" && !/\bhidden\b|disabled|display:\s*none|visibility:\s*hidden/.test(t + css), [t, css, calls]);
  const line = (html.match(/window\.engineRelock = (function \(\) \{[^\n]*\});/) || [])[1], press = (mode) => { const shown = [], c = { mode, show: (x) => shown.push(x), out: null }; vm.runInNewContext("(" + (line || "function(){}") + ")(); out = mode;", c); return c.out + ":" + shown.length; }; ok("#986 it opens the PIN screen, also on a server that has no PIN", press("worker") === "worker:1" && press("") === "worker:1" && press("nopin") === "worker:1", [press("worker"), press(""), press("nopin")]); }
ok("#1763 the functions that were cut out are the ones that were meant", ["_rec", "tnV2Grade", "gradeActual", "tnValidateManualSettlement"].every((n) => html.split("\nfunction " + n + "(").length === 2));
{ const own = fs.readFileSync(new URL(import.meta.url), "utf8"), want = (/Covers audit issues ([\s\S]*?) and the PREDICTIONS/.exec(own) || ["", ""])[1].match(/\d+/g) || []; ok("#936 every issue that this file names has a check that really ran", want.length === 17 && want.every((n) => names.has(n)) && names.has("PREDICTIONS"), want.filter((n) => !names.has(n))); }
console.log(`phase5-locked-behaviour: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
