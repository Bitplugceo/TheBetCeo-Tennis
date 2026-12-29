/* LOCKED NOTE #1535 (LOCKED #1535): issue 691, LOCKED NOTE #1558 (LOCKED #1558): issue 800, LOCKED NOTE #1586 (LOCKED #1586): issue 929, LOCKED NOTE #1587 (LOCKED #1587): issue 930, LOCKED NOTE #1588 (LOCKED #1588): issue 931, LOCKED NOTE #1618 (LOCKED #1618): issue 1162, LOCKED NOTE #1643 (LOCKED #1643): issue 1298, LOCKED NOTE #1648 (LOCKED #1648): issue 1309, LOCKED NOTE #1662 (LOCKED #1662): issue 1364, LOCKED NOTE #1697 (LOCKED #1697): issue 1740, LOCKED NOTE #1698 (LOCKED #1698): issue 1741, LOCKED NOTE #1699 (LOCKED #1699): issue 1742, LOCKED NOTE #1700 (LOCKED #1700): issue 1745, LOCKED NOTE #1749 (LOCKED #1749): issue 1862, LOCKED NOTE #1789 (LOCKED #1789): issue 2055, LOCKED NOTE #1790 (LOCKED #1790): issue 2056, LOCKED NOTE #1814 (LOCKED #1814): issue 2207, LOCKED NOTE #1815 (LOCKED #1815): issue 2208, LOCKED NOTE #1848 (LOCKED #1848): issue 2364, LOCKED NOTE #1849 (LOCKED #1849): issue 2365, LOCKED NOTE #1850 (LOCKED #1850): issue 2366, LOCKED NOTE #1851 (LOCKED #1851): issue 2367, LOCKED NOTE #1852 (LOCKED #1852): issue 2368, LOCKED NOTE #1853 (LOCKED #1853): issue 2369, LOCKED NOTE #1854 (LOCKED #1854): issue 2370, LOCKED NOTE #1855 (LOCKED #1855): issue 2371, LOCKED NOTE #1856 (LOCKED #1856): issue 2372, LOCKED NOTE #1857 (LOCKED #1857): issue 2373, LOCKED NOTE #1858 (LOCKED #1858): issue 2374. Fixed for good, see LOCKED-NOTES.md. */
/* Regression checks for the audit fixes that need the loaded page (Issues 3, 4, 5, 7, 10, 20, 25, 28, 29, 30, 32, 39, 43,
   45, 63, 67, 68, 69, 71, 74). Every network request is blocked or answered here; test rows only, the page's own
   storage is a fresh profile. Each check drives the real page function and fails on the code before the fix.
   node tests/page-audit.test.js */
"use strict";
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const json = (r, o, status) => r.fulfill({ status: status || 200, contentType: "application/json", body: JSON.stringify(o) });
const AWAY = ["https://fonts.googleapis.com" /* the letters */, "https://stats.fn.sportradar.com" /* the results */];
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
(async () => {
  const L = await import(path.join(__dirname, "..", "worker", "sb-lines.js"));
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "sb-event-77651972.json"), "utf8")); const ev = raw.data || raw;
  const endToday = (Math.floor((Date.now() + 36e5) / 864e5) + 1) * 864e5 - 36e5; /* the end of the app's day, Nigerian time */
  const today = Object.assign({}, ev, { estimateStartTime: Date.now() + Math.min(3 * 3600e3, (endToday - Date.now()) / 2) });
  const SNAP = L.buildSnapshot([{ bizCode: 10000, data: { totalNum: 1, tournaments: [{ events: [today] }] } }], { pages: 1, totalNum: 1 });
  SNAP.at = Date.now() - 2 * 60000;
  /* Issue 71: an event id with markup in it */
  const BAD_ID = 'sr:match:71"><img id="x71" src="x">';
  const BAD_NAME = 'Quote"><img id="x72" src="x">, Quinn';
  SNAP.events.push(Object.assign({}, SNAP.events[0], { id: BAD_ID, h: BAD_NAME, a: "Mark \" data-away=\"x, Up" }));

  /* the worker as far as these checks need it */
  const W = { picksRows: [], picksPosts: [], picksDelay: 0, ledger: new Map(), ledgerDelay: 0, liveReqs: [], liveEvents: new Map(), history: [], urls: [] };
  const { serverSaysUnlocked } = await import("./page-unlocked.mjs");
  const browser = await chromium.launch(); const page = await browser.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  await page.route("**/*", async (r) => { const u = r.request().url(), m = r.request().method();
    if (u.startsWith("file:")) return r.continue();
    W.urls.push(u);
    if (u.includes("/sporty/snapshot")) return json(r, SNAP);
    if (u.includes("/lock/v1/check")) return json(r, { ok: true, configured: false });
    if (u.includes("/sporty/live")) { const ids = (new URL(u).searchParams.get("ids") || "").split(",").filter(Boolean); W.liveReqs.push(ids.length);
      return json(r, { bizCode: 10000, data: { tournaments: [{ id: "sportradar", events: ids.map((x) => W.liveEvents.get(x)).filter(Boolean) }] } }); }
    if (u.includes("/tn/picks")) {
      if (m === "POST") { const body = JSON.parse(r.request().postData() || "{}"); W.picksPosts.push(body.picks || []); if (W.picksDelay) await sleep(W.picksDelay); return json(r, { ok: true, stored: (body.picks || []).length }); }
      return json(r, { ok: true, rows: W.picksRows }); }
    if (u.includes("/tn/ledger")) {
      if (m === "POST") { const body = JSON.parse(r.request().postData() || "{}"); if (W.ledgerDelay) await sleep(W.ledgerDelay); (body.rows || []).forEach((x) => W.ledger.set(x.eventId, x)); return json(r, { ok: true, stored: (body.rows || []).length }); }
      return json(r, { ok: true, rows: [...W.ledger.values()] }); }
    if (u.includes("/tn/history")) return json(r, { ok: true, rows: W.history });
    return r.abort(); });
  await page.addInitScript(serverSaysUnlocked, true); await page.goto("file://" + path.join(__dirname, "..", "index.html"));
  await page.waitForTimeout(2500);
  /* waits until something is no longer busy, twenty seconds at the most: a flag that stays up is a fault with a name, not a test that never ends */
  await page.evaluate(() => { window.__idle = async (busy, what) => { const end = Date.now() + 20000; while (busy()) { if (Date.now() > end) throw new Error("#2372 " + what + " is still busy after 20 seconds"); await new Promise((r) => setTimeout(r, 50)); } }; });
  ok(errors.length === 0, "page errors on load: " + errors.join(" | "));
  /* the background timers must not touch the test rows while a check runs */
  await page.evaluate(() => { window.__keepTracker = g_tracker.picks.slice(); window.__keepLedger = localStorage.getItem(TN_V2_LEDGER_KEY); });

  /* Issue 3: 220 rows that look better are not enough to switch the model (they passed the old per-row bar) */
  const r3 = await page.evaluate(() => {
    const mk = (sG, sS, n, per) => { const L = []; for (let i = 0; i < n; i++) { const aWins = i % 10 < 7;
      L.push({ eventId: "t" + Math.floor(i / (per || 1)), start: Date.now() - 5 * 864e5, result: { sets: aWins ? [[6, 3], [6, 4]] : [[3, 6], [4, 6]], mtb: false }, markets: [{ k: "gh", line: -0.5, fair1: 0.6 }],
        windows: { p10: [{ k: "gh", s1: sG, push: 0 }], s10: [{ k: "gh", s1: sS, push: 0 }] } }); } return L; };
    const run = (L) => { localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify(L)); const w = tnV2PickWindow(); return w; };
    const out = { n220: run(mk(0.55, 0.69, 220)), n400: run(mk(0.55, 0.69, 400)) };
    localStorage.setItem(TN_V2_LEDGER_KEY, window.__keepLedger || "[]"); return out;
  });
  ok(r3.n220.use === "p10" && r3.n220.paired.s10.n === 220 && !r3.n220.paired.s10.passes && r3.n400.use === "s10", "the learner needs the clustered 2.77 SE bar: 220 rows keep the default, 400 switch (Issue 3): " + JSON.stringify([r3.n220.use, r3.n220.paired.s10, r3.n400.use]));

  /* Issue 4: no bookmaker price is left in the comparison: the model is scored on every settled line, against a coin flip */
  const r4 = await page.evaluate(() => {
    const L = []; for (let i = 0; i < 80; i++) { const aWins = i % 10 < 7;
      L.push({ eventId: "b" + i, start: Date.now() - 5 * 864e5, result: { sets: aWins ? [[6, 3], [6, 4]] : [[3, 6], [4, 6]], mtb: false }, markets: [{ k: "gh", line: -0.5 }], windows: { 10: [{ k: "gh", s1: 0.62, push: 0 }] } }); }
    localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify(L)); const rep = tnV2LedgerReport().find((x) => String(x.window) === "10" && x.market === "gh"), html = tnV2LearningHtml();
    localStorage.setItem(TN_V2_LEDGER_KEY, window.__keepLedger || "[]");
    const ys = L.map((x) => (x.result.sets[0][0] > 3 ? 1 : 0)), want = TNEngine.metrics.logLoss(ys.map(() => 0.62), ys);
    return { rep, want, text: /bookmaker'?s? fair|both prices|no-vig|closing/i.test(html) };
  });
  ok(r4.rep && r4.rep.n === 80 && Math.abs(r4.rep.logLoss - r4.want) < 1e-9 && !Object.keys(r4.rep).some((k) => /book/i.test(k)) && !r4.text,
    "the model is scored on every settled line and no bookmaker price is used (Issue 4): " + JSON.stringify([r4.rep, r4.want, r4.text]));

  /* Issue 5: over the device cap, only settled AND synced rows are dropped; open or unsynced rows stay */
  const r5 = await page.evaluate(() => {
    const pad = "x".repeat(20000), now = Date.now(), rows = [];
    for (let i = 0; i < 100; i++) rows.push({ eventId: "c" + i, start: now - (100 - i) * 3600e3, markets: [], pad, result: i % 2 ? { sets: [[6, 3], [6, 4]] } : null, synced: i % 4 === 1 });
    delete window.__tnV2LedgerSaveErr; tnV2LedgerSave(rows); const kept = JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY) || "[]");
    const out = { n: kept.length, size: JSON.stringify(kept).length, lostOpen: rows.filter((x) => !(x.result && x.synced) && !kept.some((k) => k.eventId === x.eventId)).length };
    const open = []; for (let i = 0; i < 100; i++) open.push({ eventId: "o" + i, start: now + i * 3600e3, markets: [], pad });
    delete window.__tnV2LedgerSaveErr; tnV2LedgerSave(open); out.openKept = JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY) || "[]").length; out.err = window.__tnV2LedgerSaveErr || "";
    localStorage.setItem(TN_V2_LEDGER_KEY, window.__keepLedger || "[]"); delete window.__tnV2LedgerSaveErr; return out;
  });
  ok(r5.lostOpen === 0 && r5.size <= 1800000 && r5.n < 100, "ledger cap drops only settled and synced rows (Issue 5): " + JSON.stringify(r5));
  ok(r5.openKept === 100 && /device cap/.test(r5.err), "ledger cap never drops open rows and says so (Issue 5): " + JSON.stringify(r5));

  /* Issue 68: a prediction recorded while the settle pass waits on Sportradar is kept */
  const r68 = await page.evaluate(async () => {
    const now = Date.now(), keep = window.srFinal;
    localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify([{ eventId: "sr:match:6801", start: now - 2 * 3600e3, markets: [] }]));
    window.srFinal = async () => { const L = JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY)); L.push({ eventId: "sr:match:6802", start: now + 3600e3, markets: [] }); localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify(L));
      return { kind: "final", r: { sets: [[6, 3], [6, 4]], mtb: false, sa: 2, sb: 0 }, name: "Ended" }; };
    try { await tnV2LedgerSettle(); } finally { window.srFinal = keep; }
    const L = JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY)); localStorage.setItem(TN_V2_LEDGER_KEY, window.__keepLedger || "[]");
    return { ids: L.map((x) => x.eventId), once: L.length === 2, settled: !!(L.find((x) => x.eventId === "sr:match:6801") || {}).result };
  });
  ok(r68.ids.includes("sr:match:6802") && r68.once && r68.settled, "the ledger settle pass keeps rows recorded while it waited, every row once (Issue 68, #2207): " + JSON.stringify(r68));

  /* Issue 69: a ledger row recorded again while its upload is open stays unsent; Issue 45: a synced row the worker lost is sent again */
  W.ledger.clear(); W.ledgerDelay = 400;
  const r69 = await page.evaluate(async () => {
    const now = Date.now(); await __idle(() => g_tnV2LedgerSyncBusy, "the ledger");
    localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify([{ eventId: "sr:match:6901", start: now + 3 * 3600e3, markets: [], v: 1 }, { eventId: "sr:match:6902", start: now + 3 * 3600e3, markets: [], v: 1 }]));
    window.__tnV2LedgerFull = false; const p = tnV2LedgerSync();
    await new Promise((r) => setTimeout(r, 150));
    const L = JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY)); L[0] = { eventId: "sr:match:6901", start: now + 3 * 3600e3, markets: [], v: 2 }; localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify(L));
    await p; return JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY)).map((x) => [x.eventId, x.v, !!x.synced]);
  });
  W.ledgerDelay = 0;
  ok(JSON.stringify(r69) === JSON.stringify([["sr:match:6901", 2, false], ["sr:match:6902", 1, true]]), "a ledger row changed during its upload is not marked as sent (Issue 69): " + JSON.stringify(r69));
  W.ledger.delete("sr:match:6902");
  const r45l = await page.evaluate(async () => { await new Promise((r) => setTimeout(r, 60)); await __idle(() => g_tnV2LedgerSyncBusy, "the ledger"); /* the row that changed on its way is sent again by itself first */ const s = tnSyncState("ledger"); tnSyncState("ledger", { full: s.full, day: 0, at: s.at }); /* the daily comparison is due */ await tnV2LedgerSync(); const L = JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY));
    localStorage.setItem(TN_V2_LEDGER_KEY, window.__keepLedger || "[]"); return L.map((x) => [x.eventId, !!x.synced]); });
  ok(JSON.stringify(r45l.find((x) => x[0] === "sr:match:6902")) === JSON.stringify(["sr:match:6902", false]), "a synced ledger row the worker does not hold is sent again (Issue 45): " + JSON.stringify(r45l));

  /* Issue 67: a pick changed while its POST is open keeps synced false and is sent again */
  W.picksPosts = []; W.picksDelay = 400;
  const r67 = await page.evaluate(async () => {
    await __idle(() => g_tnPushBusy, "the upload of the picks");
    const now = Date.now(), pk = { signature: "sig67", eventId: "sr:match:6701", marketKey: "tg", side: "OVER", line: 20.5, eventDate: now + 3 * 3600e3, createdAt: now, resultStatus: "pending", synced: false };
    g_tracker.picks = [pk]; const p = syncPicksToWorker();
    await new Promise((r) => setTimeout(r, 150)); pk.line = 21.5; pk.synced = false;
    await p; const after = pk.synced; await new Promise((r) => setTimeout(r, 900));
    return { after, later: pk.synced };
  });
  W.picksDelay = 0;
  ok(r67.after === false && W.picksPosts.length === 2 && W.picksPosts.every((x) => x.length === 1) && W.picksPosts[1][0] && W.picksPosts[1][0].line === 21.5 && r67.later === true, "a pick changed during its upload stays unsynced and is sent once more, not oftener (Issue 67, #1862): " + JSON.stringify([r67, W.picksPosts.map((x) => x.map((p) => p.line))]));

  /* Issue 45: a synced pick the worker does not hold is sent again on the full pull */
  W.picksRows = [];
  const r45 = await page.evaluate(async () => {
    await __idle(() => g_tnPushBusy, "the upload of the picks");
    const now = Date.now(), mk = (sig, id) => ({ signature: sig, eventId: id, marketKey: "tg", side: "OVER", line: 20.5, eventDate: now - 864e5, createdAt: now - 2 * 864e5, resultStatus: "pending", synced: true });
    g_tracker.picks = [mk("sig45a", "sr:match:4501"), mk("sig45b", "sr:match:4502")];
    window.__holdSync = syncPicksToWorker; window.syncPicksToWorker = async () => {}; /* only the pull is under test */
    tnSyncState("picks", { full: 0, day: 0, at: 0 }); await pullWorkerPicks(); const out = g_tracker.picks.map((p) => [p.signature, !!p.synced]);
    window.syncPicksToWorker = window.__holdSync; return out;
  }).catch((e) => "error " + e.message);
  W.picksRows = [];
  ok(Array.isArray(r45) && JSON.stringify(r45.filter((x) => /^sig45/.test(x[0]))) === JSON.stringify([["sig45a", false], ["sig45b", false]]), "synced picks missing from a full pull are marked to send again (Issue 45): " + JSON.stringify(r45));
  W.picksRows = [{ sig: "sig45c", p: { signature: "sig45c", eventId: "sr:match:4503", marketKey: "tg", side: "OVER", line: 20.5, eventDate: Date.now() - 864e5, createdAt: Date.now() - 2 * 864e5 }, status: "pending" }];
  const r45c = await page.evaluate(async () => { const now = Date.now();
    g_tracker.picks = [{ signature: "sig45c", eventId: "sr:match:4503", marketKey: "tg", side: "OVER", line: 20.5, eventDate: now - 864e5, createdAt: now - 2 * 864e5, resultStatus: "pending", synced: true }];
    window.syncPicksToWorker = async () => {}; tnSyncState("picks", { full: 0, day: 0, at: 0 }); await pullWorkerPicks(); window.syncPicksToWorker = window.__holdSync; return g_tracker.picks.map((p) => [p.signature, !!p.synced]); });
  W.picksRows = [];
  ok(JSON.stringify(r45c) === JSON.stringify([["sig45c", true]]), "a synced pick the worker holds stays synced (Issue 45): " + JSON.stringify(r45c));

  /* Issue 20: a pick more than 7 days past its start is not retried by autoSettle */
  const r20 = await page.evaluate(() => {
    const now = Date.now(), mk = (age) => ({ signature: "s20" + age, eventId: "sr:match:20" + age, marketKey: "tg", side: "OVER", line: 20.5, eventDate: now - age * 864e5, createdAt: now - age * 864e5, resultStatus: "pending", synced: true });
    const keepFetch = window.fetch, calls = []; window.fetch = function (u) { calls.push(String(u)); return Promise.reject(new Error("test")); };
    const count = (age) => { g_tracker.picks = [mk(age)]; calls.length = 0; autoSettle(true).catch(() => {}); return calls.length; };
    let out; try { out = { old: count(8), recent: count(2) }; } finally { window.fetch = keepFetch; }
    return out;
  });
  ok(r20.old === 0 && r20.recent > 0, "autoSettle leaves picks older than 7 days for a manual check (Issue 20): " + JSON.stringify(r20));
  await page.waitForTimeout(200);

  /* Issue 32: 30 live picks are asked for in batches of 25, and all 30 get a status */
  W.liveReqs = []; W.liveEvents.clear();
  const ids32 = Array.from({ length: 30 }, (_x, i) => "sr:match:32" + String(i).padStart(3, "0"));
  ids32.forEach((id) => W.liveEvents.set(id, { eventId: id, status: 1, matchStatus: "1st set", setScore: "0:0", gameScore: ["1:0"] }));
  const r32 = await page.evaluate(async (ids) => {
    const now = Date.now(); g_tracker.picks = ids.map((id, i) => ({ signature: "s32" + i, eventId: id, marketKey: "tg", side: "OVER", line: 20.5, eventDate: now - 30 * 60e3, createdAt: now - 864e5, resultStatus: "pending", synced: true }));
    await __idle(() => _liveClockPollInFlight, "the live poll");
    g_liveGameStatus.clear(); await _pollLiveGameClocksImpl(); return ids.filter((id) => g_liveGameStatus.has(id)).length;
  }, ids32);
  ok(r32 === 30 && W.liveReqs.length === 2 && W.liveReqs[0] === 25 && W.liveReqs[1] === 5, "the live poll asks for every pending event in batches of 25 (Issue 32): " + JSON.stringify([r32, W.liveReqs]));
  W.liveEvents.clear();
  await page.evaluate(() => { g_tracker.picks = window.__keepTracker; g_liveGameStatus.clear(); });

  /* Issue 28: a future row does not take one of the ten history slots */
  const now = Date.now();
  W.history = Array.from({ length: 12 }, (_x, i) => ({ id: "sr:match:28" + i, t: i === 0 ? now + 3600e3 : now - i * 864e5, lg: "ATP Doha", tourCategory: "ATP", bo: 3, h: "Twenty, Eight", a: "Other " + i, s: [[6, 3], [6, 4]] }));
  const r28 = await page.evaluate(async () => { const r = await loadPlayerHistory("Twenty, Eight", "", { bo: 3, cat: "ATP", gender: "", surface: "" }); return { n: r.list.length, future: r.list.filter((m) => !(m.t < Date.now())).length, raw: r.rawCount, el: r.eligibleCount, errs: r.errs, src: r.src, ex: r.excluded }; });
  W.history = [];
  ok(r28.n === 10 && r28.future === 0, "the ten history rows are all finished matches, even with a future row in the feed (Issue 28): " + JSON.stringify(r28));

  /* Issue 29: H2H finds meetings with the names in either word order */
  const r29 = await page.evaluate(async () => {
    const m = finishMatch({ id: "sr:match:2901", t: Date.now() - 864e5, lg: "ATP Doha", tourCat: "ATP", h: "Djokovic, Novak", a: "Nadal, Rafael", sets: [[6, 3], [6, 4]], bo: 3 }); m.bo = 3;
    const r = await loadH2H(null, "Novak Djokovic", "Rafael Nadal", { list: [m] }, { list: [] }, { bo: 3, cat: "ATP", gender: "", surface: "" });
    return { n: r.length, won: r[0] && r[0].won };
  });
  ok(r29.n === 1 && r29.won === 2, "H2H matches names in either order, like the history lookup (Issue 29): " + JSON.stringify(r29));

  /* Issue 63: the fetch notes reach the Debug view without the removed notes panel */
  const r63 = await page.evaluate(() => { AppState.fetchNotes = []; tnRenderFetchNotes(["note 63"], "warning"); return { panel: !!document.getElementById("tnFetchNotes"), notes: AppState.fetchNotes }; });
  ok(!r63.panel && JSON.stringify(r63.notes) === JSON.stringify(["note 63"]), "fetch notes are stored for the Debug view (Issue 63): " + JSON.stringify(r63));

  /* Issue 25: an H2H box with one meeting reads USED (engine v2 uses H2H from the first meeting) */
  await page.evaluate(() => { const el = document.getElementById("aGH2H"); el.value = "7"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.waitForTimeout(300);
  const r25 = await page.evaluate(() => { const t = document.querySelector('.last5-label-note[data-count-for="aGH2H"]').textContent; const el = document.getElementById("aGH2H"); el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true })); return t; });
  ok(r25 === "1/10 USED", "one H2H meeting reads 1/10 USED (Issue 25): " + r25);

  /* Issue 10: the Policy tag names the model in use */
  const r10 = await page.evaluate(() => {
    const keep = window.tnV2PickWindow, logKeep = localStorage.getItem(TN_LEARN_LOG_KEY);
    window.tnV2PickWindow = () => Object.assign(keep(), { use: "e10" });
    let html = ""; try { html = tnV2LearningHtml(); } finally { window.tnV2PickWindow = keep; if (logKeep === null) localStorage.removeItem(TN_LEARN_LOG_KEY); else localStorage.setItem(TN_LEARN_LOG_KEY, logKeep); }
    const tag = (html.match(/<span class="k-label">Policy<\/span><b><span class="tag [^"]*">([^<]*)</) || [])[1];
    return { tag, want: TN_V2_CANDIDATES.find((c) => c[0] === "e")[1].toUpperCase() };
  });
  ok(r10.tag === r10.want, "the Policy tag names the model in use, not always the serve model (Issue 10): " + JSON.stringify(r10));

  /* Issue 7: typing a player name after choosing a fixture clears that fixture's lines */
  const r7 = await page.evaluate(() => {
    const ids = TN_V2_MARKETS.flatMap((m) => [m.line]).filter(Boolean).filter((id) => document.getElementById(id));
    ids.forEach((id) => setVal(id, "1.5")); AppState.fixture = { eventId: "sr:match:7001", home: "A", away: "B" }; AppState.lineMeta = { gh: { src: "test" } };
    const el = document.getElementById("teamAName"), keepName = el.value; el.value = "Someone Else"; el.dispatchEvent(new Event("input", { bubbles: true }));
    const out = { n: ids.length, left: ids.filter((id) => document.getElementById(id).value !== "").length, meta: Object.keys(AppState.lineMeta || {}).length };
    el.value = keepName; el.dispatchEvent(new Event("input", { bubbles: true })); return out;
  });
  ok(r7.n === 7 && r7.left === 0 && r7.meta === 0, "editing a player name clears the chosen fixture's lines (Issue 7): " + JSON.stringify(r7));

  /* Issue 43: Auto Parlay drops old per-day scan data on load */
  const r43 = await page.evaluate(() => {
    const P = window.BBAutoParlay, keep = localStorage.getItem("TN_AUTOPARLAY_V1"), old = "20200101", cur = P._t.dayKeyOf(0);
    const s = JSON.parse(keep || "null") || { v: 1 }; s.v = 1;
    s.run = { info: { ["ATP Doha|" + old]: "x", ["ATP Doha|" + cur]: "y" }, available: { [old]: {}, [cur]: {} }, discovered: { ["ATP Doha|" + old]: true, ["ATP Doha|" + cur]: true } };
    localStorage.setItem("TN_AUTOPARLAY_V1", JSON.stringify(s)); const S = P._t.load();
    const out = { info: Object.keys(S.run.info), available: Object.keys(S.run.available), discovered: Object.keys(S.run.discovered), cur };
    if (keep === null) localStorage.removeItem("TN_AUTOPARLAY_V1"); else localStorage.setItem("TN_AUTOPARLAY_V1", keep); P._t.load(); return out;
  });
  ok(JSON.stringify([r43.info, r43.available, r43.discovered]) === JSON.stringify([["ATP Doha|" + r43.cur], [r43.cur], ["ATP Doha|" + r43.cur]]), "Auto Parlay trims old scan notes, scans and flags on load (Issue 43): " + JSON.stringify(r43));

  /* Issue 74: a refused clipboard write falls back to the textarea copy */
  const r74 = await page.evaluate(async () => {
    const keepExec = document.execCommand, keepAlert = window.alert, used = [];
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new DOMException("denied", "NotAllowedError")) } });
    document.execCommand = (c) => { used.push(c); return true; }; window.alert = () => used.push("alert");
    try { copyText("issue 74"); await new Promise((r) => setTimeout(r, 100)); } finally { document.execCommand = keepExec; window.alert = keepAlert; delete navigator.clipboard; }
    return used;
  });
  ok(JSON.stringify(r74) === JSON.stringify(["copy"]), "copyText falls back when writeText rejects (Issue 74): " + JSON.stringify(r74));

  /* Issue 71: an event id with markup stays text in the match list */
  const r71 = await page.evaluate(async (bad) => { await loadFixtures(0); const sel = document.getElementById("fixtureSelect") || document.querySelector("select option[data-home]").parentElement;
    const o = Array.from(sel.options).find((x) => x.value === bad); return { injected: !!document.getElementById("x71"), listed: !!o, named: !!document.getElementById("x72"), home: o && o.dataset.home, away: o && o.dataset.away, text: o && o.textContent }; }, BAD_ID);
  ok(!r71.injected && r71.listed, "the match list escapes the event id (Issue 71): " + JSON.stringify(r71));

  ok(!r71.named && r71.home === BAD_NAME && r71.away === 'Mark " data-away="x, Up' && String(r71.text).endsWith(BAD_NAME + ' vs Mark " data-away="x, Up'), "#2374 a player's name with markup stays text too, in the list and beside it: " + JSON.stringify(r71));
  ok(errors.length === 0, "#929 #1364 not one page error during all the checks up to here: " + errors.join(" | "));

  /* Issue 39: a ReferenceError after start-up is logged, not shown as the fatal screen */
  errors.length = 0;
  await page.evaluate(() => { setTimeout(() => { window.__issue39NotDefined(); }, 0); setTimeout(() => { undefinedNameForIssue39 + 1; }, 0); });
  await page.waitForTimeout(500);
  const r39 = await page.evaluate(() => ({ boot: window.__BETCEO_ENGINE_BOOT_SEEN === true, fatal: !!document.getElementById("fatalGodModeTerminal"), log: g_engineDebugLog.filter((l) => /issue39/i.test(l)).length }));
  ok(r39.boot && !r39.fatal && errors.length === 2 && /__issue39NotDefined/.test(errors[0]) && /undefinedNameForIssue39/.test(errors[1]) && r39.log === 2, "a ReferenceError after start-up does not lock the page, and both stand in the log (Issue 39, #1742): " + JSON.stringify(r39) + " " + errors.length);

  /* Issue 30: "today (WAT)" is the WAT day (UTC+1) on a device in another time zone */
  const ctx2 = await browser.newContext({ timezoneId: "America/New_York" }); const p2 = await ctx2.newPage();
  await p2.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.abort()));
  await p2.addInitScript(serverSaysUnlocked, true); await p2.goto("file://" + path.join(__dirname, "..", "index.html")); await p2.waitForTimeout(1500);
  const r30 = await p2.evaluate(() => { const [s, e] = watDayBounds(0), d = new Date(s + 3600000);
    return { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, wat: (s + 3600000) % 864e5 === 0 && e - s === 864e5 && Date.now() >= s && Date.now() < e,
      ap: window.BBAutoParlay._t.dayKeyOf(0) === "" + d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, "0") + String(d.getUTCDate()).padStart(2, "0") }; });
  await ctx2.close();
  ok(r30.tz === "America/New_York" && r30.wat && r30.ap, "the fixture day and the Auto Parlay day are the WAT day in any device time zone (Issue 30): " + JSON.stringify(r30));
/* weak tests of the list, part 20 */
  errors.length = 0;
  /* #691: 400 settled rows are not 400 matches: four rows to a match count as one group, and then the same numbers are not enough */
  const g691 = await page.evaluate(() => {
    const keep = localStorage.getItem(TN_V2_LEDGER_KEY), run = (per) => { const L = []; for (let i = 0; i < 400; i++) { const m = Math.floor(i / per), aWins = m % 10 < 7; L.push({ eventId: "g" + m, build: TN_V2.build, start: Date.now() - 5 * 864e5 + i, result: { sets: aWins ? [[6, 3], [6, 4]] : [[3, 6], [4, 6]], mtb: false }, markets: [{ k: "gh", line: -0.5 }], windows: { p10: [{ k: "gh", s1: 0.55, push: 0 }], s10: [{ k: "gh", s1: 0.69, push: 0 }] } }); } localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify(L)); const w = tnV2PickWindow(); return [w.use, w.paired.s10.n, +w.paired.s10.se.toFixed(4), +w.paired.s10.gain.toFixed(4)]; };
    try { return [run(1), run(4)]; } finally { if (keep === null) localStorage.removeItem(TN_V2_LEDGER_KEY); else localStorage.setItem(TN_V2_LEDGER_KEY, keep); }
  });
  ok(g691[0][0] === "s10" && g691[1][0] === "p10" && g691[0][1] === 400 && g691[1][1] === 400 && g691[0][3] === g691[1][3] && Math.abs(g691[1][2] / g691[0][2] - 2) < 0.03, "#691 the same rows four to a match are twice as unsure, and the model stays: " + JSON.stringify(g691));
  /* #2370: the share of the model is taken without the push, a push says nothing, and a price in an old row is not read */
  const r2370 = await page.evaluate(() => {
    const keep = localStorage.getItem(TN_V2_LEDGER_KEY), L = [], sets = [[[6, 3], [6, 4]], [[3, 6], [4, 6]], [[6, 4], [4, 6], [6, 4]]]; for (let i = 0; i < 90; i++) L.push({ eventId: "f" + i, build: TN_V2.build, start: Date.now() - 5 * 864e5, result: { sets: sets[i % 3], mtb: false }, markets: [{ k: "gh", line: -2, fair1: 0.9, s1: 0.1, price: 1.5 }], windows: { 10: [{ k: "gh", s1: 0.48, push: 0.2 }] } });
    localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify(L)); try { return tnV2LedgerReport().filter((x) => String(x.window) === "10"); } finally { if (keep === null) localStorage.removeItem(TN_V2_LEDGER_KEY); else localStorage.setItem(TN_V2_LEDGER_KEY, keep); }
  });
  ok(r2370.length === 1 && r2370[0].n === 60 && Math.abs(r2370[0].logLoss + (Math.log(0.6) + Math.log(0.4)) / 2) < 1e-9, "#2370 the report judges 0.48 with a push of 0.2 as 0.6, leaves out what ended on the line and reads no price: " + JSON.stringify(r2370));
  /* #931: over the size of the device the oldest settled rows go, never the newest */
  const r931 = await page.evaluate(() => { const keep = localStorage.getItem(TN_V2_LEDGER_KEY), now = Date.now(), rows = []; for (let i = 0; i < 100; i++) { const k = (i * 37) % 100; rows.push({ eventId: "d" + k, start: now - (100 - k) * 3600e3, markets: [], pad: "x".repeat(20000), result: { sets: [[6, 3], [6, 4]] }, synced: true }); } try { tnV2LedgerSave(rows); return JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY)).map((x) => Number(x.eventId.slice(1))).sort((a, b) => a - b); } finally { if (keep === null) localStorage.removeItem(TN_V2_LEDGER_KEY); else localStorage.setItem(TN_V2_LEDGER_KEY, keep); delete window.__tnV2LedgerSaveErr; } });
  ok(r931.length > 70 && r931.length < 100 && r931.every((k, i) => k === 100 - r931.length + i), "#931 the newest settled rows are kept, without a gap: " + r931[0] + " to " + r931[r931.length - 1] + ", " + r931.length);
  /* #2371: what happened to the ledger during the wait counts: a row that was taken away stays away, a row that was written again keeps its new words and gets its result */
  const r2371 = await page.evaluate(async () => { const now = Date.now(), keepF = window.srFinal, keep = localStorage.getItem(TN_V2_LEDGER_KEY), at = (id, h, v) => ({ eventId: "sr:match:" + id, start: now + h * 3600e3, markets: [], v }); localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify([at(7101, -3, 1), at(7102, -2, 1), at(7103, 5, 1), at(7104, 6, 1)])); let n = 0;
    window.srFinal = async (id) => { if (!n++) { const L = JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY)).filter((x) => !/710[24]$/.test(x.eventId)); L[0].v = 9; L.push(at(7105, 7, 1)); localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify(L)); } return { kind: "final", r: { sets: [[6, 3], [6, 4]], mtb: false, sa: 2, sb: 0 }, name: "Ended" }; };
    try { await tnV2LedgerSettle(); return JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY)).map((x) => [Number(x.eventId.slice(-4)), x.v, x.result ? x.result.sa : null]); } finally { window.srFinal = keepF; if (keep === null) localStorage.removeItem(TN_V2_LEDGER_KEY); else localStorage.setItem(TN_V2_LEDGER_KEY, keep); } });
  ok(JSON.stringify(r2371) === JSON.stringify([[7101, 9, 2], [7103, 1, null], [7105, 1, null]]), "#2371 a row deleted or changed during the wait stays deleted or changed: " + JSON.stringify(r2371));
  /* #1740: a row that the server lost really goes up again */
  W.ledger.clear(); const r1740 = await page.evaluate(async () => { const keep = localStorage.getItem(TN_V2_LEDGER_KEY); await __idle(() => g_tnV2LedgerSyncBusy, "the ledger"); localStorage.setItem(TN_V2_LEDGER_KEY, JSON.stringify([{ eventId: "sr:match:7401", start: Date.now() + 3 * 3600e3, markets: [], v: 4, synced: true }])); const s = tnSyncState("ledger"); tnSyncState("ledger", { full: s.full, day: 0, at: s.at });
    try { await tnV2LedgerSync(); const marked = !!JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY))[0].synced; await __idle(() => g_tnV2LedgerSyncBusy, "the ledger"); await tnV2LedgerSync(); return [marked, !!JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY))[0].synced]; } finally { if (keep === null) localStorage.removeItem(TN_V2_LEDGER_KEY); else localStorage.setItem(TN_V2_LEDGER_KEY, keep); } });
  ok(r1740.join() === "false,true" && W.ledger.has("sr:match:7401") && W.ledger.get("sr:match:7401").v === 4, "#1740 the row the server lost is there again: " + JSON.stringify([r1740, [...W.ledger.keys()]])); W.ledger.clear();
  /* #1741: seven days, not three and not eight */
  const r1741 = await page.evaluate(async () => { const keepP = g_tracker.picks, keepFetch = window.fetch, calls = []; window.fetch = (u) => { calls.push(String(u)); return Promise.reject(new Error("test")); }; const out = {}; try { for (const age of [3, 5, 6.95, 7.05, 9]) { const t = Date.now() - age * 864e5; g_tracker.picks = [{ signature: "s17" + age, eventId: "sr:match:17" + Math.round(age * 100), marketKey: "tg", side: "OVER", line: 20.5, eventDate: t, createdAt: t, resultStatus: "pending", synced: true }]; calls.length = 0; await Promise.resolve(autoSettle(true)).catch(() => {}); out[age] = calls.length > 0; } } finally { window.fetch = keepFetch; g_tracker.picks = keepP; } return out; });
  ok(JSON.stringify(r1741) === JSON.stringify({ 3: true, 5: true, 9: false, 6.95: true, 7.05: false }), "#1741 a waiting pick is asked for during seven days: " + JSON.stringify(r1741));
  /* #1298: what the live poll writes down is what the source said, for each match its own */
  W.liveReqs = []; W.liveEvents.clear(); const ids13 = Array.from({ length: 27 }, (_x, i) => "sr:match:13" + String(i).padStart(3, "0")); ids13.forEach((id, i) => W.liveEvents.set(id, { eventId: id, status: i === 26 ? 0 : 1, startTime: i === 26 ? Date.now() + 36e5 : undefined, matchStatus: i % 2 ? "2nd set" : "1st set", setScore: i % 2 ? "1:0" : "0:0", gameScore: i % 2 ? ["6:3", "2:" + (i % 5)] : ["1:" + (i % 5)] }));
  const r1298 = await page.evaluate(async (ids) => { const keepP = g_tracker.picks, now = Date.now(); try { await __idle(() => _liveClockPollInFlight, "the live poll"); g_tracker.picks = ids.map((id, i) => ({ signature: "s13" + i, eventId: id, marketKey: "tg", side: "OVER", line: 40.5, eventDate: now - 30 * 60e3, createdAt: now - 864e5, resultStatus: "pending", synced: true })); g_liveGameStatus.clear(); await _pollLiveGameClocksImpl(); return { map: ids.map((id) => { const x = g_liveGameStatus.get(id); return x ? [x.sets.join(":"), (x.games || []).map((g) => g.join(":")).join(" "), String(x.statusName)] : null; }), head: tnLiveBlockHtml({ eventId: ids[1] }), moved: g_tracker.picks[26].eventDate > now }; } finally { g_tracker.picks = keepP; g_liveGameStatus.clear(); } }, ids13);
  ok(r1298.map.slice(0, 26).every((x, i) => x && x[0] === (i % 2 ? "1:0" : "0:0") && x[1] === (i % 2 ? "6:3 2:" + (i % 5) : "1:" + (i % 5)) && x[2] === (i % 2 ? "2nd set" : "1st set")) && r1298.map[26] === null && r1298.moved && />LIVE</.test(r1298.head) && /1 : 0/.test(r1298.head), "#1298 every live match carries its own sets, games and words, and one that has not begun gets its new time: " + JSON.stringify([r1298.map.slice(0, 3), r1298.map[26], r1298.moved]));
  W.liveEvents.clear();
  /* #930: which ten */
  { const at = Date.now(), order = [3, 11, 0, 7, 14, 1, 9, 5, 13, 2, 10, 6, 12, 4, 8]; W.history = order.map((i) => ({ id: "sr:match:93" + i, t: i === 0 ? at + 3600e3 : at - i * 864e5, lg: "ATP Doha", tourCategory: "ATP", bo: 3, h: i % 2 ? "Thirty, Nine" : "Other " + i, a: i % 2 ? "Other " + i : "Thirty, Nine", s: [[6, 3], [6, 4]] }));
    const r = await page.evaluate(async () => { const x = await loadPlayerHistory("Thirty, Nine", "", { bo: 3, cat: "ATP", gender: "", surface: "" }); return { ids: x.list.map((m) => Number(String(m.id).slice(11))), raw: x.rawCount, el: x.eligibleCount, src: x.src, errs: x.errs }; }); W.history = [];
    ok(r.ids.join() === "1,2,3,4,5,6,7,8,9,10" && r.raw === 15 && r.el === 15 && r.src.join() === "Worker results 15" && r.errs.length === 0, "#930 the ten newest matches that are over, newest first: " + JSON.stringify(r)); }
  /* #2364: a meeting stands in the lists of both players and counts once; another opponent or best of five does not count */
  const r2364 = await page.evaluate(async () => { const D = "Djokovic, Novak", N = "Nadal, Rafael", mk = (id, d, h, a, sets, bo) => { const m = finishMatch({ id: "sr:match:236" + id, t: Date.now() - d * 864e5, lg: "ATP Doha", tourCat: "ATP", h, a, sets, bo: bo || 3 }); m.bo = bo || 3; return m; }, one = mk(1, 1, D, N, [[6, 3], [6, 4]]), turned = mk(2, 3, N, D, [[6, 1], [6, 2]]), third = mk(3, 5, N, D, [[4, 6], [6, 7]]), other = mk(4, 2, D, "Federer, Roger", [[6, 3], [6, 4]]), five = mk(5, 4, D, N, [[6, 3], [6, 4], [6, 4]], 5);
    const r = await loadH2H(null, "Novak Djokovic", "Rafael Nadal", { list: [other, one, turned, five] }, { list: [third, turned, one, five] }, { bo: 3, cat: "ATP", gender: "", surface: "" }); return r.map((x) => [Number(String(x.m.id).slice(-1)), x.won, x.lost, x.own, x.oppG, x.home]); });
  ok(JSON.stringify(r2364) === JSON.stringify([[1, 2, 0, 12, 7, true], [2, 0, 2, 3, 12, false], [3, 2, 0, 13, 10, false]]), "#2364 three meetings, each once, seen from the first player: " + JSON.stringify(r2364));
  /* #2365: the notes are in the Debug view, as text */
  const r2365 = await page.evaluate(() => { const keep = AppState.fetchNotes; tnRenderFetchNotes(["note <img id=\"x65\" src=x> & Co", "second note"], "warning"); const d = document.createElement("div"); d.innerHTML = debugHtml(); const li = [...d.querySelectorAll("li")].map((x) => x.textContent); AppState.fetchNotes = keep; return { first: li.includes("note <img id=\"x65\" src=x> & Co"), second: li.includes("second note"), img: !!d.querySelector("#x65") }; });
  ok(r2365.first && r2365.second && !r2365.img, "#2365 the Debug view shows the notes, markup as text: " + JSON.stringify(r2365));
  /* #2366: every one of the four boxes counts what is in it */
  const r2366 = []; for (const id of ["aGH2H", "bGH2H", "aSetH2H", "bSetH2H"]) for (const n of [1, 3, 10, 0]) { await page.evaluate(([i, v]) => { const el = document.getElementById(i); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }, [id, Array.from({ length: n }, (_x, i) => (id[1] === "S" ? 1 : 5 + i)).join(",")]); await page.waitForTimeout(60); r2366.push(await page.evaluate((i) => document.querySelector('.last5-label-note[data-count-for="' + i + '"]').textContent, id)); }
  ok(r2366.join("|") === Array(4).fill("1/10 USED|3/10 USED|10/10 USED|0/10 USED").join("|"), "#2366 the label of every meetings box says how many there are: " + r2366.join("|"));
  /* #2367: each model by its own name, written down here once more */
  const r2367 = await page.evaluate(() => { const keep = window.tnV2PickWindow, log = localStorage.getItem(TN_LEARN_LOG_KEY), out = {}; try { ["p", "", "s", "f", "r", "h", "e", "u", "k", "b"].forEach((p) => { window.tnV2PickWindow = () => Object.assign(keep(), { use: p + "10" }); const d = document.createElement("div"); d.innerHTML = tnV2LearningHtml(); const k = [...d.querySelectorAll(".k")].map((x) => [x.querySelector(".k-label"), x.querySelector("b")]).filter((x) => x[0] && x[1]).map((x) => [x[0].textContent, x[1].textContent]), of = (n) => (k.find((x) => x[0] === n) || [])[1]; out[p + "10"] = [of("Strength model"), of("Policy")]; }); } finally { window.tnV2PickWindow = keep; if (log === null) localStorage.removeItem(TN_LEARN_LOG_KEY); else localStorage.setItem(TN_LEARN_LOG_KEY, log); } return out; });
  { const N = { 10: "Game share, last 10", s10: "Serve & return points", f10: "Surface-weighted game share", r10: "Recency-weighted game share", h10: "Service games held / broken", e10: "Pool Elo", u10: "Overall + surface Elo", k10: "Elo with fatigue", b10: "Blend of all models" }; ok(Object.keys(N).every((k) => r2367[k][0] === N[k].toLowerCase() && r2367[k][1] === N[k].toUpperCase()) && r2367.p10[1] === "DEFAULTS" && r2367.p10[0] === "player ratings", "#2367 every model is called by its own name: " + JSON.stringify(r2367)); }
  /* #1309 #2055: another name in either box: nothing of the chosen match is left */
  const r1309 = await page.evaluate(() => ["teamAName", "teamBName"].map((box) => { const ids = TN_V2_MARKETS.map((m) => m.line); ids.forEach((id) => setVal(id, "1.5")); const full = { fixture: { eventId: "sr:match:7001", home: "A", away: "B" }, lineMeta: { gh: { src: "test" } }, hist: { A: [1], B: [1] }, histFull: { A: [1], B: [1] }, serve: { x: 1 }, h2h: [1], ratings: { A: [1, 1] }, eloS: { A: 1 }, elo: AppState.elo, lastFetch: 1, sportyEvent: { x: 1 }, autoLines: { gh: 1 } }; Object.assign(AppState, full); setVal("aGWon", "12,9"); setVal("bGWon", "12,9");
    const el = document.getElementById(box), was = el.value; el.value = "Someone Else"; el.dispatchEvent(new Event("input", { bubbles: true })); const left = ["fixture", "hist", "histFull", "serve", "h2h", "ratings", "eloS", "lastFetch", "sportyEvent"].filter((k) => AppState[k] !== null).concat(Object.keys(AppState.lineMeta || {}), Object.keys(AppState.autoLines || {}), ids.filter((id) => document.getElementById(id).value !== ""), ["aGWon", "bGWon"].filter((id) => document.getElementById(id).value !== "")); el.value = was; el.dispatchEvent(new Event("input", { bubbles: true })); return left; }));
  ok(JSON.stringify(r1309) === "[[],[]]", "#1309 #2055 after another name in the first or the second box the chosen match, its past and its lines are gone: " + JSON.stringify(r1309));
  /* #2368 #2369: Auto Parlay keeps yesterday, today and tomorrow, the games too */
  const r2368 = await page.evaluate(() => { const P = window.BBAutoParlay, K = "TN_AUTOPARLAY_V1", keep = localStorage.getItem(K), k = [-3, -2, -1, 0, 1].map((d) => P._t.dayKeyOf(d)), by = (f) => Object.fromEntries(k.map((x) => f(x))), s = { v: 1, rule: engineRule.tag(), run: { info: by((x) => ["ATP Doha|" + x, "n" + x]), available: by((x) => [x, { a: x }]), discovered: by((x) => ["ATP Doha|" + x, true]) }, games: Object.assign(by((x) => ["g" + x, { dayKey: x, status: "pending", id: "g" + x }]), { none: { status: "pending" } }) };
    localStorage.setItem(K, JSON.stringify(s)); const S = P._t.load(), out = [Object.keys(S.run.info).map((x) => x.split("|")[1]), Object.keys(S.run.available), Object.keys(S.run.discovered).map((x) => x.split("|")[1]), Object.keys(S.games).map((x) => x.slice(1))].map((l) => l.sort().map((x) => k.indexOf(x) - 3).join()), values = S.run.info["ATP Doha|" + k[2]] === "n" + k[2] && S.run.available[k[4]].a === k[4]; if (keep === null) localStorage.removeItem(K); else localStorage.setItem(K, keep); P._t.load(); return { out, values }; });
  ok(r2368.out.join("|") === "-1,0,1|-1,0,1|-1,0,1|-1,0,1" && r2368.values, "#2368 #2369 notes, scans, flags and games of yesterday, today and tomorrow stay, older ones go: " + JSON.stringify(r2368));
  /* #1162 #2056: the text itself is copied, and the reader is told when it can not be */
  const r1162 = await page.evaluate(async () => { const keepExec = document.execCommand, keepAlert = window.alert, out = []; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new DOMException("denied", "NotAllowedError")) } });
    try { for (const works of [true, false]) { const got = []; document.execCommand = (c) => { const a = document.activeElement; got.push(c + ":" + (a && a.tagName === "TEXTAREA" ? a.value.slice(a.selectionStart, a.selectionEnd) : "nothing")); return works; }; window.alert = (t) => got.push("alert:" + t); const said = await copyText("line one\nline two"); out.push([got, said, document.querySelectorAll("body > textarea").length]); } } finally { document.execCommand = keepExec; window.alert = keepAlert; delete navigator.clipboard; } return out; });
  ok(JSON.stringify(r1162) === JSON.stringify([[["copy:line one\nline two"], true, 0], [["copy:line one\nline two", "alert:Copy is blocked in this browser."], false, 0]]), "#1162 #2056 the whole text is copied; a refusal is told, by a message and by the answer: " + JSON.stringify(r1162));
  /* #800: the page asks nobody but the engine's own server */
  { const own = await page.evaluate(() => TN_WORKER_URL), away = [...new Set(W.urls.filter((u) => !u.startsWith(own + "/")).map((u) => u.split("/").slice(0, 3).join("/")))]; ok(W.urls.length > 20 && away.every((u) => AWAY.includes(u)), "#800 every request goes to the engine's own server: " + JSON.stringify(away)); }
  ok(errors.length === 0, "#929 nor in the checks after it: " + errors.join(" | "));
  /* #1745 #2208: tomorrow, on a phone in New York: the matches of the Nigerian day, the first half hour and the last */
  { const [s1] = await page.evaluate(() => watDayBounds(1)), HOUR = 36e5, late = Object.assign({}, SNAP, { events: [-0.5, 0.5, 12, 23.5, 24.5].map((h, i) => Object.assign({}, SNAP.events[0], { id: "sr:match:4550" + i, t: s1 + h * HOUR, h: "Player" + i + ", A", a: "Player" + i + ", B" })) }), days = {};
    for (const tz of ["America/New_York", "Asia/Tokyo"]) { const c3 = await browser.newContext({ timezoneId: tz }), p3 = await c3.newPage(); await p3.route("**/*", (r) => { const u = r.request().url(); return u.startsWith("file:") ? r.continue() : u.includes("/sporty/snapshot") ? json(r, late) : u.includes("/lock/v1/check") ? json(r, { ok: true, configured: false }) : r.abort(); }); await p3.addInitScript(serverSaysUnlocked, true); await p3.goto("file://" + path.join(__dirname, "..", "index.html")); await p3.waitForTimeout(1500);
      days[tz] = await p3.evaluate(async () => { const k = (n) => window.BBAutoParlay._t.dayKeyOf(n), b = [-1, 0, 1].map((n) => watDayBounds(n)[0]); await loadFixtures(1); return { list: AppState.fixtures.map((f) => Number(String(f.eventId).slice(-1))).join(), step: [b[1] - b[0], b[2] - b[1]].join(), keys: [-1, 0, 1].map(k), want: b.map((x) => new Date(x + 36e5).toISOString().slice(0, 10).replace(/-/g, "")) }; }); await c3.close(); }
    ok(Object.values(days).every((d) => d.step === "86400000,86400000" && d.keys.join() === d.want.join()), "#1745 yesterday and tomorrow are one day away, for the match list and for Auto Parlay: " + JSON.stringify(days)); ok(Object.values(days).every((d) => d.list === "1,2,3"), "#2208 the list of tomorrow holds the matches of the Nigerian day, wherever the phone is: " + JSON.stringify(Object.values(days).map((d) => d.list))); }
  /* #2373: before the engine is ready a fault does show the screen, with its words and its place */
  { const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), at = html.indexOf("</script>", html.indexOf("__BETCEO_WATCHDOG_LOADED = true")) + 9, c4 = await browser.newContext(), p4 = await c4.newPage(); await p4.route("**/*", (r) => (r.request().url() === "http://start.test/" ? r.fulfill({ contentType: "text/html", body: html.slice(0, at) + '\n<script>notThereBeforeStart("<b id=x73>");</script>' + html.slice(at) }) : r.abort())); await p4.goto("http://start.test/"); await p4.waitForTimeout(800);
    const r = await p4.evaluate(() => { const t = document.getElementById("fatalGodModeTerminal"); return { shown: !!t && getComputedStyle(t).position === "fixed", said: t ? /notThereBeforeStart is not defined/.test(t.textContent) : false, n: document.querySelectorAll("#fatalGodModeTerminal").length }; }); await c4.close(); ok(at > 100 && r.shown && r.said && r.n === 1, "#2373 a fault before the engine is ready shows the crash screen once: " + JSON.stringify(r)); }

  await browser.close();
  console.log(`page audit tests: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
