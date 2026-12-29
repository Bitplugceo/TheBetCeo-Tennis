/* LOCKED NOTE #1517 (LOCKED #1517): issue 633, LOCKED NOTE #1524 (LOCKED #1524): issue 652, LOCKED NOTE #1525 (LOCKED #1525): issue 656, LOCKED NOTE #1526 (LOCKED #1526): issue 657, LOCKED NOTE #1536 (LOCKED #1536): issue 692, LOCKED NOTE #1537 (LOCKED #1537): issue 693, LOCKED NOTE #1539 (LOCKED #1539): issue 696, LOCKED NOTE #1563 (LOCKED #1563): issue 813, LOCKED NOTE #1565 (LOCKED #1565): issue 815, LOCKED NOTE #1589 (LOCKED #1589): issue 934, LOCKED NOTE #1590 (LOCKED #1590): issue 935, LOCKED NOTE #1622 (LOCKED #1622): issue 1228, LOCKED NOTE #1623 (LOCKED #1623): issue 1229, LOCKED NOTE #1624 (LOCKED #1624): issue 1230, LOCKED NOTE #1625 (LOCKED #1625): issue 1231, LOCKED NOTE #1642 (LOCKED #1642): issue 1295, LOCKED NOTE #1651 (LOCKED #1651): issue 1318, LOCKED NOTE #1652 (LOCKED #1652): issue 1319, LOCKED NOTE #1673 (LOCKED #1673): issue 1423, LOCKED NOTE #1701 (LOCKED #1701): issue 1746, LOCKED NOTE #1702 (LOCKED #1702): issue 1747, LOCKED NOTE #1703 (LOCKED #1703): issue 1748, LOCKED NOTE #1704 (LOCKED #1704): issue 1749, LOCKED NOTE #1705 (LOCKED #1705): issue 1750, LOCKED NOTE #1706 (LOCKED #1706): issue 1751, LOCKED NOTE #1707 (LOCKED #1707): issue 1752, LOCKED NOTE #1708 (LOCKED #1708): issue 1753, LOCKED NOTE #1709 (LOCKED #1709): issue 1754, LOCKED NOTE #1710 (LOCKED #1710): issue 1755, LOCKED NOTE #1711 (LOCKED #1711): issue 1756, LOCKED NOTE #1712 (LOCKED #1712): issue 1757, LOCKED NOTE #1713 (LOCKED #1713): issue 1758, LOCKED NOTE #1714 (LOCKED #1714): issue 1760, LOCKED NOTE #1734 (LOCKED #1734): issue 1821, LOCKED NOTE #1735 (LOCKED #1735): issue 1822, LOCKED NOTE #1736 (LOCKED #1736): issue 1823, LOCKED NOTE #1737 (LOCKED #1737): issue 1824, LOCKED NOTE #1738 (LOCKED #1738): issue 1825, LOCKED NOTE #1739 (LOCKED #1739): issue 1826, LOCKED NOTE #1740 (LOCKED #1740): issue 1827, LOCKED NOTE #1752 (LOCKED #1752): issue 1866, LOCKED NOTE #1753 (LOCKED #1753): issue 1870, LOCKED NOTE #1771 (LOCKED #1771): issue 1986, LOCKED NOTE #1772 (LOCKED #1772): issue 1988, LOCKED NOTE #1773 (LOCKED #1773): issue 1989, LOCKED NOTE #1774 (LOCKED #1774): issue 1990, LOCKED NOTE #1775 (LOCKED #1775): issue 1991, LOCKED NOTE #1776 (LOCKED #1776): issue 1994, LOCKED NOTE #1791 (LOCKED #1791): issue 2057, LOCKED NOTE #1792 (LOCKED #1792): issue 2058, LOCKED NOTE #1816 (LOCKED #1816): issue 2210, LOCKED NOTE #1831 (LOCKED #1831): issue 2340, LOCKED NOTE #1832 (LOCKED #1832): issue 2341, LOCKED NOTE #1833 (LOCKED #1833): issue 2342, LOCKED NOTE #1834 (LOCKED #1834): issue 2343, LOCKED NOTE #1835 (LOCKED #1835): issue 2344, LOCKED NOTE #1836 (LOCKED #1836): issue 2345, LOCKED NOTE #1837 (LOCKED #1837): issue 2346, LOCKED NOTE #1838 (LOCKED #1838): issue 2347, LOCKED NOTE #1839 (LOCKED #1839): issue 2348, LOCKED NOTE #1840 (LOCKED #1840): issue 2349, LOCKED NOTE #1841 (LOCKED #1841): issue 2357, LOCKED NOTE #1842 (LOCKED #1842): issue 2358, LOCKED NOTE #1843 (LOCKED #1843): issue 2359, LOCKED NOTE #1844 (LOCKED #1844): issue 2360, LOCKED NOTE #1845 (LOCKED #1845): issue 2361, LOCKED NOTE #1846 (LOCKED #1846): issue 2362, LOCKED NOTE #1847 (LOCKED #1847): issue 2363. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #2078 (LOCKED #2078): issue 2417. Fixed for good, see LOCKED-NOTES.md. */
/* Headless check of index.html: loads with every network request blocked (or mocked), then drives one
   prediction end to end through the v2 engine with SportyBet lines from a line snapshot built from a REAL
   SportyBet reply (tests/fixtures/sb-event-77651972.json, moved to today), and checks booking + Auto Parlay.
   node tests/page.test.js */
"use strict";
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
process.env.TZ = "Africa/Lagos"; /* the app counts its days on Lagos time, so the test does too (at 23:00 UTC the next day has begun) */
(async () => {
  /* the snapshot the worker would serve: built by the worker's own code from the real event reply */
  const L = await import(path.join(__dirname, "..", "worker", "sb-lines.js"));
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "sb-event-77651972.json"), "utf8")); const ev = raw.data || raw;
  const endToday = (Math.floor((Date.now() + 36e5) / 864e5) + 1) * 864e5 - 36e5; /* the end of the app's day, Nigerian time */
  const today = Object.assign({}, ev, { estimateStartTime: Date.now() + Math.min(3 * 3600e3, (endToday - Date.now()) / 2) }); /* stays today late in the evening */ const tomorrowNoon = endToday + 12 * 36e5;
  const tomorrow = Object.assign(JSON.parse(JSON.stringify(ev)), { eventId: "sr:match:500", estimateStartTime: tomorrowNoon, homeTeamName: "Gamma, Gus", awayTeamName: "Delta, Dan" });
  tomorrow.sport.category = { id: "sr:category:3", name: "ATP", tournament: { id: "sr:tournament:3085", name: "ATP Shanghai, China Men Singles" } };
  const SNAP = L.buildSnapshot([{ bizCode: 10000, data: { totalNum: 2, tournaments: [{ events: [today, tomorrow] }] } }], { pages: 1, totalNum: 2 });
  SNAP.at = Date.now() - 2 * 60000;
  /* a blocked league that slipped into the file must still never reach the page */
  /* a match with winner lines only (77 of 94 live on 17 Dec, mostly UTR) is never listed */
  SNAP.events.push(Object.assign({}, SNAP.events[0], { id: "sr:match:901", h: "Winneronly, Ann", a: "Winneronly, Bea", L: [["mw", null, "186", "", "4", 3.5, "5", 1.27, 1, null], ["fw", null, "202", "setnr=1", "4", 2.9, "5", 1.36, 1, null]], M: {} })); /* winner prices as an older snapshot stored them */
  SNAP.events.push(Object.assign({}, SNAP.events[0], { id: "sr:match:900", cat: "ITF", tn: "ITF M15 Antalya", tid: "sr:tournament:9", h: "Itf, One", a: "Itf, Two" }));
  globalThis.__books = []; let bookReply = null;
  const browser = await chromium.launch(); const page = await browser.newPage(); await page.exposeFunction("__lockOnPage", (v) => { globalThis.__lockOn = !!v; });
  await page.addInitScript(() => { try { if (!localStorage.getItem("TN_LEAGUE_TRUST_V1")) localStorage.setItem("TN_LEAGUE_TRUST_V1", JSON.stringify({ ok: true, leagues: {}, fetchedAt: Date.now() })); } catch (_e) {} }); /* the league records are there, as on a phone that has asked the learner; without them every pick is held (tests/league-hold-page.test.mjs) */
  const hosts = new Set(), asked = [], liveAsked = [], sentRows = []; let fastKeep = {}; const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  await page.route("**/*", (r) => { const u = r.request().url();
    if (u.startsWith("file:")) return r.continue(); { const h = new URL(u); hosts.add(h.host); asked.push(r.request().method() + " " + h.host + h.pathname); if (h.host === "other.example") return r.fulfill({ status: h.pathname === "/busy" ? 429 : 200, contentType: "application/json", body: "{\"n\":1}" }); if (h.host === "x.workers.dev" && h.pathname === "/fine") return r.fulfill({ status: 200, contentType: "application/json", body: "{\"n\":2}" }); }
    if (u.includes("/sporty/snapshot")) { globalThis.__snapCalls = (globalThis.__snapCalls || 0) + 1; return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SNAP) }); }
    if (u.includes("/sporty/book")) { globalThis.__books.push({ lock: new URL(r.request().url()).searchParams.get("lk") || "", body: JSON.parse(r.request().postData()) }); return r.fulfill({ status: bookReply ? (bookReply.bizCode ? 200 : 429) : 200, contentType: "application/json", body: JSON.stringify(bookReply || { ok: true, bizCode: 10000, data: { shareCode: "TN7Q2X", shareURL: "" } }) }); }
    if (/(^|\.)sportybet\.com$/.test(new URL(u).host) || u.includes("thebetceo-engine")) { globalThis.__direct = (globalThis.__direct || 0) + 1; return r.abort(); }
    if (u.includes("/tn/fast")) { globalThis.__fastCalls = (globalThis.__fastCalls || 0) + 1; return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, rows: globalThis.__fastRows || {} }) }); }
    if (u.includes("/sporty/live")) { const ids = (new URL(u).searchParams.get("ids") || "").split(","); liveAsked.push(ids); return r.fulfill({ status: globalThis.__liveDown ? 500 : 200, contentType: "application/json", body: JSON.stringify(globalThis.__liveDown ? { error: "down" } : { bizCode: 10000, data: { tournaments: globalThis.__liveEvents ? [{ id: "sportradar", events: globalThis.__liveEvents.filter((x) => ids.includes(x.eventId)) }] : [] } }) }); }
    if (u.includes("/sr/gismo") || u.includes("sportradar")) { globalThis.__gismoCalls = (globalThis.__gismoCalls || 0) + 1; }
    if (u.includes("/rate-limited")) return r.fulfill({ status: 429, contentType: "application/json", body: "{}" });
    if (u.includes("/lock/v1/check")) { const q = new URL(u).searchParams; return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, configured: true, valid: globalThis.__lockOn ? q.get("token") === globalThis.__lockTok : !!q.get("token") }) }); }
    if (u.includes("/lock/v1/unlock")) { const pin = JSON.parse(r.request().postData() || "{}").pin; globalThis.__lockTok = "v3." + (Date.now() + 864e5) + "." + "a".repeat(64); return r.fulfill({ status: pin === "1234" ? 200 : 403, contentType: "application/json", body: JSON.stringify(pin === "1234" ? { ok: true, configured: true, token: globalThis.__lockTok, exp: Date.now() + 864e5 } : { ok: false, configured: true, wrong: true, triesLeft: 3 }) }); }
    if (u.includes("/tn/ledger")) { const req = r.request(); if (req.method() === "POST") { sentRows.push(...JSON.parse(req.postData()).rows); if (!sentRows.length) return r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ ok: false, error: "rows_array_required" }) }); globalThis.__ledgerPosts = (globalThis.__ledgerPosts || []).concat([{ lock: new URL(req.url()).searchParams.get("lk") || "", n: JSON.parse(req.postData()).rows.length }]); return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, stored: 1 }) }); }
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, rows: [{ eventId: "led-1", start: Date.now() - 5 * 3600e3, at: 1, markets: [], result: { sets: [[6, 2], [6, 4]], mtb: false, sa: 2, sb: 0, by: "worker" } }, { eventId: "led-2", start: Date.now() - 4 * 3600e3, at: 1, markets: [], result: null, auto: true }] }) }); }
    return r.abort(); });
  await page.addInitScript(() => { if (sessionStorage.getItem("__given")) return; sessionStorage.setItem("__given", "1"); localStorage.setItem("TN_LOCK_TOKEN_V3", JSON.stringify({ token: "t", exp: Date.now() + 36e5 })); }); /* the phone holds an unlock, and the server says that it counts */
  await page.goto("file://" + path.join(__dirname, "..", "index.html"));
  await page.evaluate(() => window.Look.view("hand")); /* the boxes stand under "Predict by hand" since 29 December 2026 */
  await page.waitForTimeout(2500);
  ok(errors.length === 0, "page errors on load: " + errors.join(" | "));
  ok(await page.evaluate(() => typeof TNEngine === "object" && typeof tnV2RunEngine === "function" && runEngine.toString().includes("tnV2RunEngine")), "engine v2 wired");
  ok(await page.evaluate(() => document.querySelectorAll("#marketCoreGrid input").length === 7 && !document.getElementById("tsMarket") && !document.getElementById("tsO1") && !document.getElementById("mwO1") && !document.getElementById("fwO1")), "7 market inputs, lines only; Total Sets, Match Winner and 1st Set Winner inputs removed");
  ok(await page.evaluate(() => { const g = document.getElementById("marketCoreGrid"), wrap = g.closest(".wrapper"); wrap.classList.remove("v4-park"); accordionOpen("marketSection"); /* as when a match is opened */ const shown = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === "none" || c.visibility === "hidden" || Number(c.opacity) === 0) return false; } const b = el.getBoundingClientRect(); return b.width > 20 && b.height > 10; }; const vis = Array.from(g.querySelectorAll("input")).filter(shown); return vis.map((i) => i.id).join() === "tgMarket,ftMarket,paMarket,pbMarket" /* the keyboard walks them as the eye does */ && getComputedStyle(g).gridTemplateAreas.replace(/\s+/g, " ") === '"tg ft" "pa pb"' && !document.getElementById("tnFetchNotes"); }), "#696 market lines: four line boxes (Game Handicap hidden), no prices, basketball order; no fetch notes box");

  /* league dropdown: only leagues with matches on the chosen day; ITF never */
  const lgs = await page.evaluate(async () => {
    await loadFixtures(0); const t = Array.from(document.getElementById("leagueSelect").options).map((o) => o.textContent).filter((x) => !/Select League/.test(x));
    const fx0 = AppState.fixtures.map((f) => [f.eventId, f.home, f.away]);
    await loadFixtures(1); const m = Array.from(document.getElementById("leagueSelect").options).map((o) => o.textContent).filter((x) => !/Select League/.test(x));
    const fx1 = AppState.fixtures.map((f) => [f.eventId, f.home, f.away]);
    await loadFixtures(0);
    return { t, m, fx0, fx1, vals: Array.from(document.getElementById("leagueSelect").options).filter((o) => o.value).map((o) => [o.value, TN_LEAGUES[o.value] && TN_LEAGUES[o.value].name]), key: AppState.fixtures[0].lkey, blocked: Object.values(TN_LEAGUES).filter((l) => tnLeagueBlock(l.cat, l.name) || /^itf$|simulated|\bsrl\b|doubles/i.test(l.cat + " " + l.name) || /^itf\b/i.test(l.name.split(" - ")[1] || "")).map((l) => l.name), refused: [["ITF", "ITF - M15 Antalya"], ["SRL", "SRL - Virtual Open"], ["ATP", "ATP - Doubles Masters"], ["ATP", "ATP - Paris"]].map(([c, n]) => { const was = Object.keys(TN_LEAGUES), l = addLeague("sr:tournament:0", n, c); Object.keys(TN_LEAGUES).filter((k) => !was.includes(k)).forEach((k) => { delete TN_LEAGUES[k]; }); return !l; }), n: Object.keys(TN_LEAGUES).length, itf: Object.values(TN_LEAGUES).filter((l) => /^ITF/i.test(l.name) || /doubles/i.test(l.name) || /simulated/i.test(l.name)).length };
  });
  ok(JSON.stringify(lgs.t) === JSON.stringify(["Challenger - ATP Challenger La Paz 2, Bolivia Men Singles"]), "today: only the league with a match today, exact SportyBet name: " + JSON.stringify(lgs.t));
  ok(JSON.stringify(lgs.m) === JSON.stringify(["ATP - ATP Shanghai, China Men Singles"]), "tomorrow: only tomorrow's league: " + JSON.stringify(lgs.m));
  ok(JSON.stringify(lgs.fx0) === JSON.stringify([["sr:match:77651972", "Fernandez, Bruno", "Ambrogi, Luciano Emanuel"]]) && lgs.fx1.length === 1 && lgs.fx1[0][0] === "sr:match:500", "fixtures per day with exact SportyBet names: " + JSON.stringify(lgs));
  ok(JSON.stringify(lgs.fx1) === JSON.stringify([["sr:match:500", "Gamma, Gus", "Delta, Dan"]]) && JSON.stringify(lgs.vals) === JSON.stringify([[lgs.key, "Challenger - ATP Challenger La Paz 2, Bolivia Men Singles"]]), "#1747 tomorrow's match with its own names, and the value of the choice belongs to the league it shows: " + JSON.stringify([lgs.fx1, lgs.vals, lgs.key]));
  ok(lgs.n > 20 && !lgs.blocked.length && JSON.stringify(lgs.refused) === "[true,true,true,false]", "#1991 no league of a kind that is left out stands in the list, by its kind or by its name, and none gets in: " + JSON.stringify([lgs.n, lgs.blocked, lgs.refused]));
  ok(lgs.itf === 0, "no ITF / doubles / simulated league anywhere (seeds included)");

  /* fast predict: stats saved by the whole-slate run are reused (no stats fetch), like basketball */
  { const f0 = await page.evaluate(() => { const f = AppState.fixtures[0]; return { id: f.eventId, start: f.start, h: f.home, a: f.away, lkey: f.lkey, ids: tnFastIds(), gone: tnFastIds().filter((x) => !document.getElementById(x)) }; });
    ok(f0.ids.length === 20 && !f0.gone.length, "every box of a saved row stands on the page: " + JSON.stringify(f0.gone));
    globalThis.__fastRows = { [f0.id]: { v: 1, id: f0.id, at: Date.now() - 20 * 60e3, start: f0.start, lg: f0.lkey, A: f0.h, B: f0.a, nA: 10, nB: 8, inputs: Object.assign(Object.fromEntries(f0.ids.map((x) => [x, ""])), { aGWon: "6,7,6", bGWon: "4,6,3" }), h2h: [], hist: { A: [], B: [] }, lastFetch: { league: f0.lkey, A: f0.h, B: f0.a, nA: 10, nB: 8 } } };
    globalThis.__gismoCalls = 0;
    const fr = await page.evaluate(async (id) => { const sel = document.getElementById("fixtureSelect"); sel.value = id; await onFixtureSelect(); try { await window.__bbFixtureFetchP; } catch (_e) {} return { lines: [document.getElementById("fetchStatus").textContent, tnFastIds().filter((x) => !/^[ab]GWon$/.test(x) && document.getElementById(x).value !== ""), AppState.hist && [AppState.hist.A.length, AppState.hist.B.length], AppState.h2h, AppState.lastFetch, await (async () => { await new Promise((r) => setTimeout(r, 60)); const b = document.getElementById("tnFastRefreshBtn"); const sec = b && b.closest(".section"); if (!sec) return "none"; sec.classList.remove("collapsed"); sec.style.display = "block"; const on = !b.disabled && b.getBoundingClientRect().width > 20 && getComputedStyle(b).visibility === "visible"; sec.style.display = ""; return on && typeof b.onclick; })()], a: document.getElementById("aGWon").value, b: document.getElementById("bGWon").value, status: document.getElementById("fetchStatus").textContent, fast: !!(AppState.lastFetch && AppState.lastFetch.fast), btn: !!document.getElementById("tnFastRefreshBtn") }; }, f0.id);
    ok(fr.fast && fr.a === "6,7,6" && fr.b === "4,6,3" && /automatic prediction 20 min ago/.test(fr.status) && fr.btn && globalThis.__gismoCalls === 0, "fast predict: saved stats applied, no stats fetch: " + JSON.stringify(fr) + " gismo " + globalThis.__gismoCalls);
    { const [st, more, hist, h2h, lf, btn] = fr.lines; ok(/Fernandez, Bruno 10\/10 • Ambrogi, Luciano Emanuel 8\/10/.test(st) && !more.length && JSON.stringify(hist) === "[0,0]" && JSON.stringify(h2h) === "[]" && lf.A === f0.h && lf.B === f0.a && lf.nA === 10 && lf.nB === 8 && btn === "function", "#1748 #2345 all that belongs to the saved stats is on the page, nothing else is left over, and the button for new stats can be tapped: " + JSON.stringify(fr.lines)); }
    fastKeep = globalThis.__fastRows; globalThis.__fastRows = {}; await page.evaluate(() => { g_tnFast.rows = null; g_tnFast.at = 0; clearInputs(); AppState.fixture = null; }); }

  /* drive one prediction with synthetic history (test data only, never stored) and SportyBet lines from the snapshot */
  const res = await page.evaluate(async () => {
    const sel = document.getElementById("leagueSelect"); sel.value = sel.options[1].value; const lg = curLeague();
    await loadFixtures(0); const f = AppState.fixtures[0];
    AppState.fixture = f; AppState.bo = 3; setVal("teamAName", f.home); setVal("teamBName", f.away);
    /* real matches with their sets: the form check looks at them (#652) */ const mk = (sets, i) => playerView(finishMatch({ id: "h" + i, t: Date.now() - (i + 1) * 5 * 864e5, lg: "Challenger - ATP Challenger X", h: "Me, M", a: "Other, " + i, sets }), "Me, M");
    AppState.hist = { A: Array.from({ length: 10 }, (_, i) => mk([[7, 5], [6, 4]], i)), B: Array.from({ length: 10 }, (_, i) => mk([[6, 4], [3, 6], [2, 6]], i)) };
    AppState.histFull = { A: Array.from({ length: 20 }, (_, i) => mk([[7, 5], [6, 4]], i)), B: Array.from({ length: 20 }, (_, i) => mk([[6, 4], [3, 6], [2, 6]], i)) };
    AppState.lastFetch = { league: lg.key, A: f.home, B: f.away }; AppState.h2h = []; AppState.ratings = null;
    await tnV2FetchLines();
    const v = (id) => { const el = document.getElementById(id); return el ? el.value : null; };
    const filled = { tg: v("tgMarket"), gh: v("ghMarket"), sh: v("shMarket"), pa: v("paMarket"), pb: v("pbMarket"), ft: v("ftMarket"), fh: v("fhMarket"), ts: v("tsMarket"), src: (AppState.lineMeta.tg || {}).source || "", under: document.getElementById("tgSrc").textContent };
    const t0 = performance.now(); runEngine(); const ms = performance.now() - t0;
    const rows = Array.from(document.querySelectorAll("#results tr")).map((tr) => Array.from(tr.cells).map((c) => c.textContent));
    return { filled, ms, rows, picks: window.__lastRunFinalPicks, srcs: ["tg", "gh", "pa", "pb", "sh", "ft", "fh"].map((k) => (AppState.lineMeta[k] || {}).source || ""), kept: g_tracker.picks.filter((p) => p.eventId === "sr:match:77651972").map((p) => [p.marketKey, p.lineSrc]), at: Date.now(), status: document.getElementById("marketAutoStatus").textContent, meta: AppState.lineMeta };
  });
  ok(errors.length === 0, "page errors during run: " + errors.join(" | "));
  ok(JSON.stringify(res.filled).includes('"tg":"22.5","gh":"3.5","sh":"1.5","pa":"9.5","pb":"12.5","ft":"9.5","fh":"1.5","ts":null'), "all 7 SportyBet markets filled from the snapshot (no Total Sets box): " + JSON.stringify(res.filled));
  const age = Number((/read (\d+) min ago/.exec(res.status) || [])[1]); ok(res.filled.src === "SportyBet" && res.filled.under === "", "the line comes from SportyBet, and nothing stands under an open line: " + JSON.stringify([res.filled.src, res.filled.under]));
  ok(Math.abs(age - (res.at - SNAP.at) / 6e4) <= 1 /* #1759: a slow computer may need more than a moment */ && /Total Games 22.5/.test(res.status) && !/Game Handicap|Total Sets|Match winner|odds|price/i.test(res.status), "status shows snapshot age and only the four visible lines: " + res.status);
  const SEL = { tg: ["189", "total=22.5", 22.5, "12", "13"], gh: ["187", "hcp=3.5", 3.5, "1714", "1715"], pa: ["190", "total=9.5", 9.5, "12", "13"], pb: ["191", "total=12.5", 12.5, "12", "13"], sh: ["188", "hcp=1.5", 1.5, "1714", "1715"], ft: ["204", "setnr=1|total=9.5", 9.5, "12", "13"], fh: ["203", "setnr=1|hcp=1.5", 1.5, "1714", "1715"] } /* read off SportyBet's own answer, by hand */, K7 = Object.keys(SEL);
  ok(K7.every((k) => { const m = res.meta[k]; return m && m.source === "SportyBet" && m.verified === true && m.suspended === false && m.at === SNAP.at && JSON.stringify([m.sb.eventId, m.sb.marketId, m.sb.specifier, m.sb.line, m.sb.o1, m.sb.o2]) === JSON.stringify(["sr:match:77651972", ...SEL[k]]); }) && Object.keys(res.meta).length === 7, "#1986 #1749 #2349 each of the seven lines has SportyBet's own numbers, is checked and is open: " + JSON.stringify(res.meta));
  ok(res.srcs.every((x) => /^SportyBet/.test(x)) && res.kept.length === 4 && res.kept.every((x) => x[1] === "SportyBet"), "#2363 all seven boxes and all kept picks name SportyBet as their source: " + JSON.stringify([res.srcs, res.kept]));
  ok(res.status.replace(/read \d+ min/, "read N min") === "Lines loaded (SportyBet, read N min ago): Total Games 22.5, Player A Games 9.5, Player B Games 12.5, 1st Set Total Games 9.5.", "#1751 the four lines of the page, and no hidden one: " + res.status);
  ok(res.meta.gh.sb.marketId === "187" && res.meta.gh.sb.specifier === "hcp=3.5" && res.meta.gh.sb.o1 === "1714" && res.meta.gh.sb.o2 === "1715", "selection ids kept for booking");
  ok(res.rows.length === 8 && res.rows[0].join("|") === "Pick|Projection|Edge|Model Grade|Prediction" && !res.rows.some((r) => /^(Match Winner|1st Set Winner|Winner & Total|Total Sets)$/.test(r[0])) && res.rows.some((r) => r[0] === "Game Handicap"), "basketball table: 5 columns, 7 markets (no winner, Winner & Total or Total Sets rows; Game Handicap still predicted), no notes row, got " + res.rows.length + " " + res.rows[0].join("|"));
  const by = Object.fromEntries(res.rows.slice(1, 11).map((r) => [r[0], r]));
  ok(by["Player A Games"] === undefined && Object.keys(by).some((k) => /Fernandez Games/.test(k)), "player names in market labels");
  ok(!res.picks.some((p) => p.marketKey === "ts"), "no Total Sets pick");
  ok(res.rows[1][0] === "Total Games", "first row is Total Games: " + res.rows[1].join(" | "));
  ok(!res.picks.some((p) => p.marketKey === "mw" || p.marketKey === "fw"), "no plain winner pick is published or tracked");
  ok(res.picks.every((p) => !Object.keys(p).some((k) => /odds|price|^ev$|vig/i.test(k))), "no pick carries a price");
  const played = res.picks.filter((p) => p.pick !== "NO PLAY"); { const odd = [], walk = (o, at) => { for (const [k, v] of Object.entries(o || {})) { if (/odds|price|vig|fair|expected|kelly|stake|cloudbet|^ev$|^cb/i.test(k)) odd.push(at + k); if (v && typeof v === "object") walk(v, at + k + "."); } }; walk(res.picks, ""); ok(!odd.length && res.picks.every((p) => Object.keys(p.sportyBook || {}).sort().join() === "eventId,marketId,outcomeId,specifier"), "#1228 no price under any name, at any depth: " + odd); }
  ok(res.picks.map((p) => p.marketKey).sort().join() === "fh,ft,gh,pa,pb,sh,tg", "#2340 all seven markets are among the picks: " + res.picks.map((p) => p.marketKey));
  ok(played.map((p) => p.marketKey + " " + p.pick).join() === "gh Fernandez +3.5,pa OVER 9.5,pb UNDER 12.5,sh Fernandez +1.5", "#633 #652 four of them are played, with the form of real sets behind them: " + played.map((p) => p.marketKey + " " + p.pick));
  ok(res.picks.every((p) => { const s = SEL[p.marketKey], b = p.sportyBook; return b.eventId === "sr:match:77651972" && b.marketId === s[0] && b.specifier === s[1] && b.outcomeId === (p.side === "OVER" || p.side === "A" ? s[3] : s[4]); }), "#1749 the choice at SportyBet that goes with each pick, by SportyBet's own list: " + JSON.stringify(res.picks.map((p) => [p.marketKey, p.side, p.sportyBook])));
  const LB = ["Total Games", "Game Handicap", "Fernandez Games", "Ambrogi Games", "Set Handicap", "1st Set Total Games", "1st Set Handicap"]; ok(JSON.stringify(res.rows.slice(1).map((r) => r[0])) === JSON.stringify(LB), "#1295 the table has each of the seven markets once: " + res.rows.map((r) => r[0]));
  ok(res.rows.slice(1).every((r, i) => { const p = res.picks[i], ab = /^(gh|sh|fh)$/.test(p.marketKey), num = (v) => (v > 0 ? "+" : "") + v.toFixed(1); return r[1] === (ab ? (p.marketKey === "fh" ? "(Fernandez)" : "Fernandez") : p.proj.toFixed(1)) && r[2] === num(p.edge) && r[3] === (p.confidence || "NaN") && r[4].startsWith(p.pick) && r[4].includes("this pick " + (100 * p.winProbability).toFixed(1) + "%"); }), "#1750 each row of the table says what the pick itself says: " + JSON.stringify(res.rows.slice(1).map((r) => r.slice(0, 4))));
  ok(played.every((p) => p.sportyBook && p.sportyBook.eventId === "sr:match:77651972" && p.sportyBook.marketId === res.meta[p.marketKey].sb.marketId && p.sportyBook.outcomeId === ((p.side === "OVER" || p.side === "A") ? res.meta[p.marketKey].sb.o1 : res.meta[p.marketKey].sb.o2)), "every pick carries its exact SportyBet selection: " + JSON.stringify(played.map((p) => [p.marketKey, p.side, p.sportyBook])));
  ok(res.ms < 2000, "run time " + res.ms.toFixed(0) + " ms");

  /* a typed line is a "Manual" source: a pick can be made, tracked and then settled from a validated final */
  const r2 = await page.evaluate(() => {
    const put = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
    /* the pick made first stays, so the one of the run above is taken away before another line is tried */
    g_tracker.picks = g_tracker.picks.filter((p) => p.marketKey !== "gh");
    engineRule.setMode("normal"); put("ghMarket", "-1.5");
    const ghBook = () => (window.__lastRunFinalPicks || []).find((p) => p.marketKey === "gh");
    const src = (AppState.lineMeta.gh || {}).source || "";
    runEngine(); engineRule.setMode("hard");
    const picks = window.__lastRunFinalPicks.filter((p) => p.pick !== "NO PLAY" && p.marketKey === "gh");
    const tracked = g_tracker.picks.filter((p) => p.eventId === "sr:match:77651972" && p.lineSrc === "Manual");
    const r = finishMatch({ sets: [[6, 3], [4, 6], [6, 4]] }); /* A wins 2-1, games 16-13 */
    const out = tracked.map((p) => { const q = Object.assign({}, p, { resultStatus: "pending" }); settlePick(q, r); return [q.marketKey, q.side, q.line, q.actual, q.resultStatus]; });
    const r3 = finishMatch({ sets: [[3, 6], [6, 3], [10, 8]] }); /* match tiebreak decider: 10-8 counts as one game */
    const g = [tnV2Grade({ marketKey: "gh", side: "A", line: -1.5 }, tnV2Actual("gh", r3)), tnV2Actual("tg", r3), tnV2Actual("ft", r3), tnV2Grade({ marketKey: "sh", side: "B", line: -1.5 }, tnV2Actual("sh", r3)), tnV2Grade({ marketKey: "ts", side: "OVER", line: 2.5 }, 3), tnV2Grade({ marketKey: "mw", side: "A", line: null }, 1)];
    return { src, picks: picks.map((p) => [p.marketKey, p.pick, p.line, p.winProbability, p.pushProbability]), out, g, ghBook: ghBook() && ghBook().sportyBook || null };
  });
  console.log("manual picks", JSON.stringify(r2.picks), "settled", JSON.stringify(r2.out));
  ok(/^Manual/.test(r2.src), "typed line becomes source Manual: " + r2.src);
  ok(!r2.ghBook, "a typed line is never booked as the SportyBet selection: " + JSON.stringify(r2.ghBook));
  ok(r2.picks.length >= 1 && r2.picks.every((p) => p[2] === -1.5), "a typed line can produce a pick: " + JSON.stringify(r2.picks));
  ok(r2.picks.every((p) => p[3] > 0 && p[3] < 1), "published win probability is unconditional");
  ok(r2.out.length === r2.picks.length && r2.out.every((x) => ["win", "loss", "push"].includes(x[4])), "tracked A/B picks settle from the final: " + JSON.stringify(r2.out));
  const ghRow = r2.out.find((x) => x[0] === "gh"); ok(!!ghRow && ghRow[2] === -1.5, "#656 #2348 the typed handicap is kept with its own line: " + JSON.stringify(r2.out)); ok(!!ghRow && ghRow[3] === 3 && ghRow[4] === (ghRow[1] === "A" ? "win" : "loss"), "game handicap A -1.5 with margin +3 graded correctly: " + JSON.stringify(ghRow));
  ok(JSON.stringify(r2.g) === JSON.stringify(["loss", 19, 9, "win", null, null]), "MTB decider grading (gh A-1.5 loses at a +1 margin, total 19, first set 9, sets B +1.5 (A line -1.5) wins; removed markets Total Sets and Match Winner are never graded): " + JSON.stringify(r2.g));
  ok(errors.length === 0, "page errors after manual run: " + errors.join(" | "));

  /* basketball-parity pages: win-rate report, v2 learning page, health, error page, Auto Parlay grade C, 429 cool-down */
  const r5 = await page.evaluate(async () => {
    const gh = g_tracker.picks.find((p) => p.marketKey === "gh" && p.eventId === "sr:match:77651972" && p.lineSrc === "Manual");
    const fields = gh ? [gh.lineSrc, gh.build === TN_BUILD, Object.keys(gh).some((k) => /odds|price|^ev$|pFair|cbId/i.test(k))] : null;
    if (gh) gh.resultStatus = "win";
    const row = tnV2WinRow([gh, Object.assign({}, gh, { resultStatus: "win" }), Object.assign({}, gh, { resultStatus: "loss" }), Object.assign({}, gh, { resultStatus: "push" })]);
    document.getElementById("trackerToggleBtn").click();
    setTrackerModalView("report"); const rep = document.getElementById("trackerModal").innerText;
    setTrackerModalView("config"); const learn = document.getElementById("trackerModal").innerText;
    setTrackerModalView("health"); const health = document.getElementById("trackerModal").innerText;
    document.getElementById("trackerCloseBtn").click();
    let e429 = ""; try { await fetchJson("https://x.workers.dev/rate-limited", "t", 1, 5000); } catch (e) { } try { await fetchJson("https://x.workers.dev/other", "t", 1, 5000); } catch (e) { e429 = e.message; }
    const pause = { until: window.__tnRate429Until - Date.now(), ms: window.__tnRate429Ms, other: "" }; try { pause.other = JSON.stringify(await fetchJson("https://other.example/free", "t", 1, 5000)); } catch (e) { pause.other = e.message; }
    const calm = () => { window.__tnRate429Until = 0; window.__tnRate429Ms = 0; window.__tnRate429At = 0; }; calm(); try { await fetchJson("https://other.example/busy", "t", 1, 5000); } catch (_e) {} pause.fromOther = window.__tnRate429Until; try { pause.after = JSON.stringify(await fetchJson("https://x.workers.dev/fine", "t", 1, 5000)); } catch (e) { pause.after = e.message; } calm();
    return { fields, row, rep, learn, health, pause, gradeC: !!document.querySelector('#apGradeSeg button[data-g="C"]'), god: typeof window.TennisGOD, e429 };
  });
  ok(r5.fields && r5.fields[0] === "Manual" && r5.fields[1] && r5.fields[2] === false, "tracked pick keeps its source and build, and no price: " + JSON.stringify(r5.fields));
  ok(r5.row.n === 4 && r5.row.w === 2 && r5.row.l === 1 && Math.abs(r5.row.winRate - 2 / 3) < 1e-9, "win rate leaves pushes out: " + JSON.stringify(r5.row));
  ok(/WIN RATE/i.test(r5.rep) && !/PROFIT|CLOSING|\bROI\b|\bodds\b|price/i.test(r5.rep), "report shows win rates and nothing about prices: " + (r5.rep.match(/PROFIT|CLOSING|\bROI\b|\bodds\b|price/i) || [""])[0]);
  ok(/Forward test of engine tn-engine-v2/.test(r5.learn) && /At a glance/i.test(r5.learn) && !/7\/10\/H2H/.test(r5.learn), "learning page is the v2 forward test");
  ok(/PREDICTION LEDGER/i.test(r5.health) && !/TENNIS GOD LEARNING/i.test(r5.health), "health shows the ledger, not the retired learner");
  ok(r5.god === "undefined", "Tennis GOD learner no longer installed");
  ok(r5.gradeC, "Auto Parlay grade C present");
  ok(Math.abs(r5.pause.until - 15000) < 4000 && r5.pause.ms === 15000, "#1994 the first pause lasts 15 seconds: " + JSON.stringify(r5.pause)); ok(r5.pause.other === '{"n":1}' && r5.pause.fromOther === 0 && r5.pause.after === '{"n":2}', "#2342 only the own server is spared: another address is still asked, and its refusal pauses nothing: " + JSON.stringify(r5.pause));
  ok(/HTTP 429/.test(r5.e429), "a worker 429 pauses the next worker call: " + r5.e429);

  /* worker backend wiring: A/B settlement from worker rows, AUTO filter, margin text, Elo cross-check, ledger sync, PIN gate */
  const r6 = await page.evaluate(async () => {
    const mk = (o) => Object.assign({ signature: "t|" + Math.random(), eventId: "sr:match:77", eventDate: Date.now() - 4 * 3600e3, createdAt: Date.now(), resultStatus: "pending", actual: NaN, homeTeam: "Alpha, A", awayTeam: "Beta, B", league: "Test", market: "Game handicap", pick: "A -1.5" }, o);
    const a = mk({ marketKey: "gh", side: "A", line: -1.5 }), b = mk({ marketKey: "gh", side: "A", line: -1.5 }), c = mk({ marketKey: "sh", side: "A", line: -1.5 }), d = mk({ marketKey: "tg", side: "OVER", line: 22.5 });
    const ap = [tnApplyWorkerRow(a, { status: "win", actual: 3 }, 1), tnApplyWorkerRow(b, { status: "loss", actual: 1 }, 1), tnApplyWorkerRow(c, { status: "loss", actual: 1 }, 1), tnApplyWorkerRow(d, { status: "pending", actual: null })];
    const acts = [a, b, c, d].map((p) => Number.isFinite(p.actual) ? p.actual : null), odd = [["gh", "A", -1.5, "win", 1], ["gh", "B", -1.5, "win", 3], ["tg", "OVER", 22.5, "loss", 28], ["tg", "UNDER", 22.5, "win", 28], ["gh", "A", 2, "win", -2]].map(([marketKey, side, line, status, actual]) => { const p = mk({ marketKey, side, line }); return [tnApplyWorkerRow(p, { status, actual }, 1), p.resultStatus, p.actual].join(" "); }), more = [mk({ marketKey: "fh", actual: -2, resultStatus: "loss" }), mk({ marketKey: "gh", actual: 0, resultStatus: "loss" }), mk({ marketKey: "sh", actual: 1, resultStatus: "win" }), mk({ marketKey: "gh", actual: 3, resultStatus: "void" }), mk({ marketKey: "gh", actual: 3 }), mk({ marketKey: "gh", resultStatus: "win" })].map(tnResultText);
    const st = [a.resultStatus, a.actual, b.resultStatus, c.resultStatus, d.resultStatus];
    const txt = [tnResultText(a), tnResultText(Object.assign({}, c, { actual: -2 })), tnResultText({ marketKey: "tg", actual: 21, resultStatus: "loss" }), tnResultText(Object.assign({}, a, { score: "13-10" }))];
    AppState.elo = null;
    const auto = mk({ marketKey: "tg", side: "OVER", line: 20.5, auto: true, signature: "auto|sr:match:78|tg", eventDate: Date.now() + 3600e3, eventId: "sr:match:78" });
    g_tracker.picks.unshift(auto);
    document.getElementById("trackerToggleBtn").click(); setTrackerModalView("picks"); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50)));
    const allRows = document.querySelectorAll("#trackedPicksBody tr").length;
    document.querySelector('[data-tn-src="auto"]').click(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50)));
    const autoRows = document.querySelectorAll("#trackedPicksBody tr").length, badge = !!document.querySelector("#trackedPicksBody .bb-auto-badge");
    document.querySelector('[data-tn-src="my"]').click(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50)));
    const myRows = document.querySelectorAll("#trackedPicksBody tr").length, myBadge = !!document.querySelector("#trackedPicksBody .bb-auto-badge"); window.__tnTrkSrc = "all";
    document.getElementById("trackerCloseBtn").click(); g_tracker.picks = g_tracker.picks.filter((p) => p !== auto);
    /* PIN gate: locked worker -> gate shown -> right PIN stores the token -> writes carry it */
    const ovUp = () => { const o = document.getElementById("engineLockOverlay"); return !!o && !o.classList.contains("hidden"); };
    window.__lockOnPage(true); localStorage.removeItem("TN_LOCK_TOKEN_V3"); window.__engineLock.check(); await new Promise((r) => setTimeout(r, 300)); const gate = ovUp();
    /* a request made while locked waits instead of failing */
    let held = "waiting"; fetch(TN_WORKER_URL + "/rate-limited").then(() => { held = "done"; }, () => { held = "failed"; }); await new Promise((r) => setTimeout(r, 600)); const heldBefore = held;
    document.getElementById("engineLockInput").value = "12"; window.__engineLock.show("Your unlock expired — enter your PIN"); const keptTyping = document.getElementById("engineLockInput").value === "12";
    document.getElementById("engineLockInput").value = "9999"; document.getElementById("engineLockBtn").click(); await new Promise((r) => setTimeout(r, 700)); const wrong = [ovUp(), localStorage.getItem("TN_LOCK_TOKEN_V3"), held, (document.getElementById("engineLockError") || {}).textContent];
    document.getElementById("engineLockInput").value = "1234"; document.getElementById("engineLockBtn").click(); await new Promise((r) => setTimeout(r, 1200));
    const tokNow = JSON.parse(localStorage.getItem("TN_LOCK_TOKEN_V3") || "null");
    const unlocked = !ovUp() && tokNow && /^v3\./.test(tokNow.token) && heldBefore === "waiting" && held === "done" && keptTyping;
    const lockDbg = { ov: ovUp(), tok: !!tokNow, heldBefore, held, keptTyping, mode: window.__engineLock.mode() };
    /* ledger sync: local row pushed, worker result merged, a worker-only (AUTO) row added */
    const L0 = [{ eventId: "led-1", start: Date.now() - 5 * 3600e3, at: 2, markets: [], result: null }]; localStorage.setItem("TN_V2_LEDGER", JSON.stringify(L0));
    const sync = await tnV2LedgerSync(); const L1 = tnV2LedgerLoad(); localStorage.removeItem("TN_V2_LEDGER");
    return { ap, st, txt, acts, odd, more, wrong, full: L1, myRows, allRows, autoRows, badge, myBadge, gate, unlocked, lockDbg, sync, L1: L1.map((x) => [x.eventId, !!x.result, !!x.synced]) };
  });
  const posts = globalThis.__ledgerPosts || [];
  ok(JSON.stringify(r6.ap) === "[true,true,true,false]" && JSON.stringify(r6.st) === JSON.stringify(["win", 3, "loss", "loss", "pending"]), "worker rows settle A/B markets with the local line and side: " + JSON.stringify(r6));
  ok(r6.txt.join("|") === "Alpha, A by 3|Beta, B by 2|21|13 - 10", "settled score text: " + JSON.stringify(r6.txt));
    /* (the Elo cross-check text was removed: Elo is a learner candidate, e10 and u10) */
  ok(r6.autoRows === 1 && r6.badge && !r6.myBadge && r6.allRows >= 1, "All / My picks / Auto filter and AUTO badge: " + JSON.stringify([r6.allRows, r6.autoRows, r6.badge, r6.myBadge]));
  ok(r6.wrong[0] === true && !r6.wrong[1] && r6.wrong[2] === "waiting" && /3/.test(r6.wrong[3]), "#1990 a wrong PIN opens nothing, keeps nothing, lets no request through and says how many tries are left: " + JSON.stringify(r6.wrong));
  ok(JSON.stringify(r6.acts) === "[3,1,1,null]", "#2343 the number of every settled pick: " + JSON.stringify(r6.acts)); ok(r6.odd.join() === "true loss 1,true loss 3,true win 28,true loss 28,true push -2", "#1989 the phone works out win or loss itself from the number, whatever the word beside it says: " + r6.odd);
  ok(r6.more.join("|") === "Beta, B by 2|level|Alpha, A by 1|||", "#2344 the first set, a level score, a void, an open and an empty one: " + r6.more.join("|")); ok(r6.allRows > 1 && r6.myRows === r6.allRows - 1, "#692 My shows all but the automatic one: " + [r6.allRows, r6.myRows, r6.autoRows]);
  { const by = Object.fromEntries(r6.full.map((x) => [x.eventId, x])); ok(sentRows.length === 1 && sentRows[0].eventId === "led-1" && sentRows[0].at === 2 && Array.isArray(sentRows[0].markets) && JSON.stringify(by["led-1"].result.sets) === "[[6,2],[6,4]]" && by["led-1"].at === 2 && by["led-2"].auto === true && by["led-2"].result === null, "#1752 #1822 #1988 the one row of this phone went up, whole, and the result that came back is the server's: " + JSON.stringify([sentRows, r6.full])); }
  ok(r6.gate && r6.unlocked, "PIN lock (basketball lock): shown when the worker is locked, held requests wait and run after the unlock, typing is never cleared, the token is stored: " + JSON.stringify({ gate: r6.gate, d: r6.lockDbg }));
  ok(r6.sync.pushed === 1 && r6.sync.results === 1 && r6.sync.pulled === 1 && !r6.sync.err, "ledger sync pushes, merges results, adds worker rows: " + JSON.stringify(r6.sync));
  ok(posts.length === 1 && /^v3\..*a{64}$/.test(posts[0].lock), "ledger write carries the PIN token (lk=): " + JSON.stringify(posts));
  ok(JSON.stringify(r6.L1) === JSON.stringify([["led-1", true, true], ["led-2", false, true]]), "local ledger after sync: " + JSON.stringify(r6.L1));
  ok(errors.length === 0, "page errors after backend wiring checks: " + errors.join(" | "));

  /* Auto Parlay on the snapshot: day leagues without loading each league, booking check, one booking POST */
  const snaps = globalThis.__snapCalls; const r7 = await page.evaluate(async () => {
    const T = window.BBAutoParlay._t; T.load(); const S = T.state();
    const lo = T.leagueOptions().map((x) => [x.t, x.n]);
    const dk = T.dayKeyOf(S.cfg.day); await T.probeAvailableLeagues(dk, { showProgress: false }); const avail = Object.assign({}, T.availableMap(dk));
    const g = (o) => Object.assign({ home: "Fernandez, Bruno", away: "Ambrogi, Luciano Emanuel", eventDate: new Date(Date.now() + 3 * 3600e3).toISOString(), key: "k" + Math.random() }, o);
    const legOk = g({ best: { marketKey: "tg", side: "OVER", pick: "OVER 22.5", line: 22.5, book: { eventId: "sr:match:77651972", marketId: "189", specifier: "total=22.5", outcomeId: "12" } } });
    const legMoved = g({ best: { marketKey: "gh", side: "B", pick: "Ambrogi -3.5", line: 3.5, book: { eventId: "sr:match:77651972", marketId: "187", specifier: "hcp=3.5", outcomeId: "1715" } } });
    const legGone = g({ best: { marketKey: "tg", side: "OVER", pick: "OVER 30.5", line: 30.5, book: { eventId: "sr:match:77651972", marketId: "189", specifier: "total=30.5", outcomeId: "12" } } });
    const legNeg = g({ best: { marketKey: "sh", side: "A", pick: "Fernandez -1.5", line: -1.5, book: { eventId: "sr:match:77651972", marketId: "188", specifier: "hcp=-1.5", outcomeId: "1714" } } });
    const legStarted = g({ best: { marketKey: "tg", side: "OVER", pick: "X", line: 20.5, book: { eventId: "sr:match:404", marketId: "189", specifier: "total=20.5", outcomeId: "12" } } });
    /* the legs are of one match, and a match is booked once: each is a slip of its own here */
    const once = T.preflightLegs([legOk, legGone]), both = once.candidates.length + "|" + once.skipped.length;
    const skipped = [], acc = []; for (const l of [legOk, legMoved, legGone, legNeg, legStarted]) { const pf = T.preflightLegs([l]); skipped.push(...pf.skipped); acc.push(...await T.validateLegs(pf.candidates, skipped)); }
    const warn = (T.ctx.bookWarn || []).slice();
    const tokNow = window.__engineLock && window.__engineLock.token();
    const code = await T.postBook(acc);
    return { lo, avail, acc: acc.map((v) => v.book), moved: acc.filter((v) => v.game && v.game.best.movedFrom).map((v) => v.game.best.movedFrom + " > " + v.game.best.pick), skipped, warn, code, tokNow, both };
  });
  ok(JSON.stringify(r7.lo) === JSON.stringify([["Challenger - ATP Challenger La Paz 2, Bolivia Men Singles", 1]]), "Auto Parlay league list = today's leagues with counts: " + JSON.stringify(r7.lo));
  ok(Object.keys(r7.avail).length === 1, "available-league scan comes from the snapshot: " + JSON.stringify(r7.avail));
  ok(r7.both === "1|1", "a match that stands twice in the slip is booked once and named: " + r7.both);
  ok(r7.acc.length === 4 && r7.acc.some((b) => b.specifier === "hcp=-1.5"), "valid legs kept (negative set handicap included): " + JSON.stringify(r7.acc));
  /* (all legs of this check stand on one match, so the moved leg meets the first one; a real slip has one leg per match) */
  ok(JSON.stringify(r7.moved) === JSON.stringify(["OVER 30.5 > OVER 22.5"]), "a line that is gone is booked on the line of now: " + JSON.stringify(r7.moved));
  ok(r7.skipped.length === 1 && /not in the line list/.test(r7.skipped[0]), "only the match that is not on the list is left out, with the reason: " + JSON.stringify(r7.skipped));
  ok(r7.warn.length === 0, "no price is compared or reported when booking: " + JSON.stringify(r7.warn));
  ok(snaps >= 1 && globalThis.__snapCalls === snaps, "#1824 the check and the booking use the lines that are there: " + [snaps, globalThis.__snapCalls]); ok(JSON.stringify(r7.avail) === JSON.stringify({ [lgs.key]: 1 }), "#1747 #1823 the league with a match and how many: " + JSON.stringify(r7.avail));
  ok(JSON.stringify(r7.acc.map((b) => [b.eventId, b.marketId, b.specifier, b.outcomeId])) === JSON.stringify([["189", "total=22.5", "12"], ["187", "hcp=3.5", "1715"], ["189", "total=22.5", "12"], ["188", "hcp=-1.5", "1714"]].map((x) => ["sr:match:77651972", ...x])), "#693 which four bets are kept: " + JSON.stringify(r7.acc));
  const bk = globalThis.__books; ok(bk.length === 1 && JSON.stringify(bk[0].body) === JSON.stringify({ selections: r7.acc }), "#693 and exactly those are sent: " + JSON.stringify(bk));
  ok(r7.code === "TN7Q2X" && bk.length === 1 && bk[0].body.selections.length === 4 && /^v3\./.test(String(r7.tokNow)) && bk[0].lock === r7.tokNow, "one booking POST to the tennis worker with the PIN token: " + JSON.stringify(bk));
  ok(!globalThis.__direct, "the page never called SportyBet or another worker directly");
  /* a play whose engine lock was filtered out still gets a slip leg and the Book on SportyBet button (phone report 17 Dec) */
  const r9 = await page.evaluate(() => { const T = window.BBAutoParlay._t, S = T.state(), dk = T.dayKeyOf(S.cfg.day), lg = "test-league";
    const keepLg = S.cfg.leagues.slice(); S.cfg.leagues = [lg];
    S.games.tbook = { key: "tbook", league: lg, leagueLabel: lg, home: "Boscardin Dias, Pedro", away: "Schenekenberg, Gabriel", eventDate: new Date(Date.now() + 3 * 3600e3).toISOString(), dayKey: dk, status: "play", at: Date.now(),
      best: { marketKey: "pb", market: "Player B Games", pick: "OVER 5.5", line: 5.5, grade: "A", win: 0.95, lock: false, book: { eventId: "sr:match:1", marketId: "191", specifier: "total=5.5", outcomeId: "12" } } };
    S.games.tbook.alts = [S.games.tbook.best];
    window.BBAutoParlay.open(); const out = { key: T.ctx.tableSel.map((x) => x.key || (x.game && x.game.key)), live: (() => { const b = document.getElementById("apBook"), r = b && b.getBoundingClientRect(); return !!b && !b.disabled && getComputedStyle(b).visibility === "visible" && r.width > 40 && r.height > 15; })(), sel: T.ctx.tableSel.length, btn: !!document.getElementById("apBook"), txt: (document.getElementById("apBookBar") || {}).textContent || "" };
    delete S.games.tbook; S.cfg.leagues = keepLg; document.getElementById("apClose").click(); return out; });
  ok(r9.live && r9.key.join() === "tbook", "#1753 #2345 the slip holds that game, and the button can be seen and tapped: " + JSON.stringify(r9));
  ok(r9.sel === 1 && r9.btn && /Book on SportyBet/.test(r9.txt), "a play without the engine lock is still a slip leg with the Book on SportyBet button: " + JSON.stringify(r9));
  ok(globalThis.__snapCalls >= 1 && globalThis.__snapCalls <= 3, "#1229 snapshot downloaded at most 3 times in the whole run (shared 4-minute copy): " + globalThis.__snapCalls);
  ok(errors.length === 0, "page errors after Auto Parlay checks: " + errors.join(" | "));

  /* [TN-START-MOVED] start time passed but Sportradar says "Not started": no LIVE, the new start is followed, Run stays open */
  { const T = Date.now();
    globalThis.__liveEvents = [{ eventId: "sr:match:777001", status: 0, matchStatus: "Not started", setScore: "", gameScore: [], startTime: T + 15 * 60e3 }];
    const m1 = await page.evaluate(async () => { const f = { eventId: "sr:match:777001", home: "Hannig, A", away: "Shirur, B", start: Date.now() - 4 * 60e3 };
      const before = tnStartedNow(f), r = await tnConfirmStart(f); return { before, started: r.started, after: tnStartedNow(f), start: f.start, startAhead: f.start - Date.now() }; });
    ok(m1.start === T + 15 * 60e3 && liveAsked.length >= 1 && JSON.stringify(liveAsked[liveAsked.length - 1]) === '["sr:match:777001"]', "#1231 #1825 #2347 the new start is Sportradar's own, and this match was asked for: " + JSON.stringify([m1.start - T, liveAsked]));
    ok(m1.before === true && m1.started === false && m1.after === false && m1.startAhead > 14 * 60e3, "moved start: Sportradar 'Not started' keeps the match open and takes the new start: " + JSON.stringify(m1));
    globalThis.__liveEvents = [{ eventId: "sr:match:777001", status: 1, matchStatus: "1st set", setScore: "0:0", gameScore: ["1:0"] }];
    const m2 = await page.evaluate(async () => { const f = { eventId: "sr:match:777001", home: "Hannig, A", away: "Shirur, B", start: Date.now() - 4 * 60e3 }; const r = await tnConfirmStart(f); return { started: r.started, why: r.why, now: tnStartedNow(f) }; });
    ok(m2.started === true && /1st set/.test(m2.why) && m2.now === true, "really started: Run stays refused: " + JSON.stringify(m2));
    globalThis.__liveEvents = [{ eventId: "sr:match:777001", status: 0, matchStatus: "Not started", setScore: "", gameScore: [], startTime: T + 10 * 60e3 }];
    const m3 = await page.evaluate(async () => { const keep = g_tracker.picks.slice();
      g_tracker.picks.unshift({ signature: "t-moved", eventId: "sr:match:777001", homeTeam: "Hannig, A", awayTeam: "Shirur, B", league: "x", marketKey: "tg", side: "OVER", line: 20.5, resultStatus: "pending", eventDate: Date.now() - 4 * 60e3, createdAt: Date.now() - 3600e3 });
      await _pollLiveGameClocksImpl(); const p = g_tracker.picks[0]; const out = { start: p.eventDate, ahead: p.eventDate - Date.now(), live: g_liveGameStatus.has("sr:match:777001"), status: p.resultStatus };
      g_tracker.picks = keep; trackerSave(); g_liveGameStatus.clear(); return out; });
    ok(m3.start === T + 10 * 60e3, "#1231 the pick has exactly the new start: " + (m3.start - T));
    ok(m3.live === false && m3.ahead > 9 * 60e3 && m3.status === "pending", "tracked pick before kickoff: no LIVE, pick follows the new start time: " + JSON.stringify(m3));
    const shut = async (id) => page.evaluate(async (id) => { const s = Date.now() - 4 * 60e3, f = { eventId: id, home: "A", away: "B", start: s }, r = await tnConfirmStart(f); return [r.started, f.start === s]; }, id); globalThis.__liveEvents = [{ eventId: "sr:match:5", status: 0, startTime: T + 6e5 }]; const c1 = await shut("sr:match:777001"), c2 = await shut("999"); globalThis.__liveDown = true; const c3 = await shut("sr:match:777001"); globalThis.__liveDown = false;
    ok(JSON.stringify([c1, c2, c3]) === "[[true,true],[true,true],[true,true]]", "#1825 without word of Sportradar about this very match it counts as started: " + JSON.stringify([c1, c2, c3]));
    globalThis.__liveEvents = null; }
  ok(await page.evaluate(() => { const keep = g_tracker.picks.slice(); const mk = (k, sig) => ({ signature: sig, eventId: "sr:match:5", marketKey: k, side: "A", line: k === "mw" || k === "fw" ? null : 2.5, resultStatus: "loss", eventDate: Date.now() - 864e5, createdAt: Date.now() - 864e5 });
    g_tracker.picks = [mk("mw", "r1"), mk("fw", "r2"), mk("wt", "r3"), mk("ts", "r4"), mk("gh", "r5")]; const n = tnPruneOldPicks(); const left = g_tracker.picks.map((p) => p.signature).join(); g_tracker.picks = keep;
    const notGraded = ["mw", "fw", "ts", "wt"].every((k) => tnV2Grade({ marketKey: k, side: "A", line: 2.5 }, 1) === null && !TN_V2_MARKETS.some((m) => m.k === k));
    localStorage.setItem("TN_V2_LEDGER", JSON.stringify([{ eventId: "lx", start: 1, at: 1, markets: [{ k: "mw" }, { k: "tg", line: 20.5 }], windows: { 10: [{ k: "fw", s1: 0.5 }, { k: "tg", s1: 0.5 }] }, result: null }]));
    const L = tnV2LedgerLoad(); localStorage.removeItem("TN_V2_LEDGER");
    return n === 4 && left === "r5" && notGraded && L[0].markets.map((m) => m.k).join() === "tg" && L[0].windows["10"].map((m) => m.k).join() === "tg"; }), "#1230 #2058 Match Winner, 1st Set Winner, Total Sets and Winner & Total are deleted from this device and never graded or scored");
  ok(errors.length === 0, "page errors after moved-start checks: " + errors.join(" | "));

  /* model learner on a synthetic settled ledger (test data only; the key is cleared afterwards): the player ratings "p10" (the way that plays) vs serve & return "s10" */
  const r4 = await page.evaluate(() => {
    const mk = (sG, sS, n) => { const L = []; for (let i = 0; i < n; i++) { const aWins = i % 10 < 7;
      L.push({ eventId: "t" + i, start: Date.now() - 5 * 864e5, result: { sets: aWins ? [[6, 3], [6, 4]] : [[3, 6], [4, 6]], mtb: false }, markets: [{ k: "gh", line: -0.5 }],
        windows: { p10: [{ k: "gh", s1: sG, push: 0 }], s10: [{ k: "gh", s1: sS, push: 0 }] } }); } return L; };
    const run = (L) => { localStorage.setItem("TN_V2_LEDGER", JSON.stringify(L)); const w = tnV2PickWindow(), rep = tnV2LedgerReport(); localStorage.removeItem("TN_V2_LEDGER"); return { w, rep }; };
    return { better: run(mk(0.55, 0.69, 400)), /* 400: clearly above the 2.77 x match-clustered standard error bar */ worse: run(mk(0.69, 0.9, 220)), few: run(mk(0.55, 0.69, 150)), at200: run(mk(0.4, 0.69, 200)), at199: run(mk(0.4, 0.69, 199)) };
  });
  ok(r4.better.w.window === 10 && r4.better.w.use === "s10" && r4.better.w.paired.s10.n === 400 && r4.better.w.paired.s10.passes, "learner switches to serve & return when it is clearly better on the same matches: " + JSON.stringify(r4.better.w.paired.s10));
  ok(r4.worse.w.use === "p10" && r4.few.w.use === "p10" && /150 of 200/.test(r4.few.w.why), "learner keeps the default when the candidate is worse or has too few: " + r4.worse.w.why + " | " + r4.few.w.why);
  ok(r4.at200.w.use === "s10" && r4.at200.w.paired.s10.n === 200 && r4.at199.w.use === "p10" && r4.at199.w.paired.s10.n === 199, "#2362 200 games are enough, 199 are not: " + [r4.at200.w.use, r4.at199.w.use]);
  ok(r4.better.rep.map((r) => r.market + " " + r.window).sort().join() === "gh p10,gh s10", "#935 each model has a row of its own: " + JSON.stringify(r4.better.rep));
  ok(r4.better.rep.length === 2 && r4.better.rep.every((r) => r.n === 400 && !("bookN" in r)), "report has a row per model, without a bookmaker baseline");
  /* noise must not switch: the candidate is the default plus +-1.2 pt noise that does not depend on the result */
  const r4n = await page.evaluate(() => { const L = []; for (let i = 0; i < 400; i++) { const aWins = i % 10 < 7; const j = (i * 7919) % 13 / 1000;
      L.push({ eventId: "n" + i, start: Date.now() - 5 * 864e5, result: { sets: aWins ? [[6, 3], [6, 4]] : [[3, 6], [4, 6]], mtb: false }, markets: [{ k: "gh", line: -0.5 }], windows: { p10: [{ k: "gh", s1: 0.69, push: 0 }], r10: [{ k: "gh", s1: 0.69 + (((i * 2654435761) >>> 0) % 1000 < 500 ? 1 : -1) * j, push: 0 }] } }); }
    localStorage.setItem("TN_V2_LEDGER", JSON.stringify(L)); const w = tnV2PickWindow(); localStorage.removeItem("TN_V2_LEDGER"); return w; });
  ok(r4n.use === "p10" && r4n.paired.r10.n === 400 && !r4n.paired.r10.passes, "a tiny lucky gain within the noise does not switch the model: " + JSON.stringify(r4n.paired.r10));
  /* audit fixes: strength in share units converted exactly; 7 matches is enough; surface and recency candidates */
  const au = await page.evaluate(() => { const keep = { h: AppState.hist, hf: AppState.histFull, r: AppState.ratings, h2: AppState.h2h, sv: AppState.serve };
    const D = 864e5, now = Date.now(), mk = (gW, gL, i, surface, ground) => ({ gW, gL, t: now - (i + 1) * 20 * D, home: true, m: { id: "x" + i, surface, ground } });
    AppState.hist = AppState.histFull = { A: Array.from({ length: 10 }, (_, i) => i < 5 ? mk(12, 6, i, "clay", "Red clay") : mk(7, 11, i, "hard", "Hardcourt outdoor")), B: Array.from({ length: 8 }, (_, i) => mk(9, 9, i, "clay", "Red clay")) };
    AppState.ratings = null; AppState.h2h = []; AppState.serve = { rows: {}, ground: { g: "Red clay", main: "Clay" } };
    const cal = tnV2Calibrate({ cat: "ATP", avgTotal: 23.95, p3: 0.375 }), st = TNFormula.strength(tnV2X(), 10, cal);
    const back = TNEngine.shareLogitFromGap(cal.c, st.d), C = tnV2Candidates(cal);
    const conf8 = tnV2Confidence({ n: 500 }).level;
    AppState.ratings = { A: [0.3, 30], B: [-0.1, 30] }; const sr = TNFormula.strength(tnV2X(), 10, cal);
    AppState.hist = keep.h; AppState.histFull = keep.hf; AppState.ratings = keep.r; AppState.h2h = keep.h2; AppState.serve = keep.sv;
    return { x: st.x, d: st.d, back, keys: Object.keys(C).sort().join(","), f: C.f10.d, r: C.r10.d, base: C["10"].d, conf8, rx: sr.x, rd: sr.d, rback: TNEngine.shareLogitFromGap(cal.c, sr.d) }; });
  ok(Math.abs(au.back - au.x) < 0.003 && au.d > au.x, "strength: the game-share gap is converted to the hold-logit gap that reproduces it (" + JSON.stringify(au) + ")");
  ok(Math.abs(au.rx - 0.4) < 1e-9 && Math.abs(au.rback - 0.4) < 0.003 && au.rd > 0.55, "strength: a 0.40 rating gap becomes the ATP gap that predicts 0.40 game-share log-odds");
  ok(au.conf8 === "Medium", "confidence: a player with 8 of 10 eligible matches is not low confidence (the 7/10 rule)");
  ok(au.keys === "10,f10,r10" && au.f > au.base && au.r > au.base, "candidates: clay fixture weights A's clay wins up (f10) and recent clay wins count more (r10): " + [au.base, au.f, au.r].map((x) => x.toFixed(3)).join(" / "));
  /* serve & return model from stored Sportradar serve statistics (real 17 Dec 2026 figures of match 77653320, both sides) */
  const sv = await page.evaluate(() => { const keepH = AppState.hist, keepS = AppState.serve;
    const row = (id, home) => ({ home, m: { id: "sr:match:" + id } });
    AppState.hist = { A: [1, 2, 3, 4].map((i) => row(i, true)), B: [5, 6, 7].map((i) => row(i, false)).concat([{ m: { id: "sr:match:8" } }]) };
    const st = { h: [49, 78, 52, 108, 53, 78, 37, 53, 12, 25, 9, 12], a: [56, 108, 29, 78, 58, 108, 39, 58, 17, 50, 7, 13] };
    AppState.serve = { rows: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((i) => [String(i), st])), ground: { g: "Hardcourt outdoor", main: "Hardcourt" } };
    const cal = { c: 1.2 }; const m = TNFormula.serveModel(AppState, cal);
    const h = TNFormula.holdModel(AppState, cal);
    AppState.serve = { rows: { 1: st, 2: st, 5: st } }; const few = TNFormula.serveModel(AppState, cal), hFew = TNFormula.holdModel(AppState, cal);
    const keepE = AppState.elo; AppState.elo = { A: [1600, 30], B: [1500, 25] }; const e = TNFormula.eloModel(AppState, cal, 0.45, "bo3-tb7"); const eWin = e && TNEngine.matchWinFromGap(1.2, e.d, 0.45, "bo3-tb7");
    AppState.elo = { A: [1600, 30], B: [1500, 4] }; const eFew = TNFormula.eloModel(AppState, cal, 0.45, "bo3-tb7"); AppState.elo = keepE;
    AppState.hist = keepH; AppState.serve = keepS; return { m, few, h, hFew, e, eWin, eFew }; });
  /* A (home side) won 49/78 on serve and 52/108 on return in each of 4 matches; B (away side) 56/108 and 29/78 in each of 3, so A is stronger; the untagged 4th row is skipped */
  ok(sv.m && sv.m.n[0] === 4 && sv.m.n[1] === 3 && sv.m.pA > sv.m.pB && sv.m.rates.sA > sv.m.rates.sB && sv.m.rates.rA > sv.m.rates.rB && Number.isFinite(sv.m.c) && sv.m.d > 0, "serve & return model reads each player's own side of the stored statistics: " + JSON.stringify(sv.m));
  ok(sv.few === null, "serve & return model needs 3 matches with statistics per player");
  /* hold / break: A held 9/12 and broke 6/13 in each of 4 matches; B held 7/13 and broke 3/12 in each of 3 */
  ok(sv.h && sv.h.raw.a.hw === 36 && sv.h.raw.a.hp === 48 && sv.h.raw.a.bw === 24 && sv.h.raw.a.bp === 52 && sv.h.raw.b.hw === 21 && sv.h.raw.b.hp === 39 && sv.h.raw.b.bw === 9 && sv.h.raw.b.bp === 36 && sv.h.d > 0 && sv.h.holdA > sv.h.holdB, "hold / break model (h10) counts own service games and the opponents' service games: " + JSON.stringify(sv.h));
  ok(sv.hFew === null, "hold / break model needs 3 matches with statistics per player");
  ok(sv.e && sv.e.d > 0 && Math.abs(sv.eWin - sv.e.p) < 1e-4 && Math.abs(sv.e.p - 1 / (1 + Math.pow(10, -100 / 400))) < 1e-9, "pool Elo model (e10): the gap reproduces the Elo match-win probability: " + JSON.stringify([sv.e && sv.e.p, sv.eWin]));
  ok(sv.eFew === null, "pool Elo model needs 10 rated matches per player");
  /* upgrades 1-6 (18 Dec 2026) */
  const up = await page.evaluate(() => { const keep = { elo: AppState.elo, eloS: AppState.eloS, serve: AppState.serve, fatigue: AppState.fatigue, params: AppState.params, histFull: AppState.histFull, fixture: AppState.fixture };
    const cal = { c: 1.2 }, out = {};
    AppState.elo = { A: [1500, 30], B: [1500, 30] }; AppState.eloS = { A: [1500, 10, 1600, 12, 1350, 0], B: [1500, 10, 1400, 12, 1350, 0] };
    AppState.serve = { ground: { g: "Clay", main: "Clay" } }; out.u = TNFormula.surfaceElo(AppState, cal, 0.45, "bo3-tb7");
    AppState.serve = { ground: { g: "Grass", main: "Grass" } }; out.uGrass = TNFormula.surfaceElo(AppState, cal, 0.45, "bo3-tb7");
    AppState.serve = { ground: { g: "Clay", main: "Clay" } };
    const t = Date.now() + 3600e3; AppState.fixture = { start: t };
    AppState.histFull = { A: [{ t: t - 1 * 864e5, gW: 12, gL: 10 }, { t: t - 2 * 864e5, gW: 13, gL: 11 }, { t: t - 10 * 864e5, gW: 12, gL: 3 }], B: [{ t: t - 9 * 864e5, gW: 12, gL: 10 }] };
    AppState.fatigue = { n: 400, g: { b: -0.2, se: 0.05, use: false }, m: { b: 0.1, se: 0.2, use: false } }; out.kOff = TNFormula.fatigueModel(AppState, cal, 0.45, "bo3-tb7");
    AppState.fatigue = { n: 400, g: { b: -0.2, se: 0.05, use: true }, m: { b: 0.1, se: 0.2, use: false } }; out.k = TNFormula.fatigueModel(AppState, cal, 0.45, "bo3-tb7");
    AppState.params = { tau: 0.5, n0: 99, h2hK: 16 }; out.P = [tnV2P("tau"), tnV2P("n0"), tnV2P("h2hK")]; AppState.params = null; out.P0 = [tnV2P("tau"), tnV2P("n0"), tnV2P("h2hK")];
    const D = TNEngine.gapDistribution(1.2, 0.2, 0.45, "bo3-tb7", null), M = TNEngine.marginals(D), r0 = TNEngine.evaluateMarket("tg", M, 22.5), r1 = tnV2ApplyCalib(TNEngine.evaluateMarket("tg", M, 22.5), { a: 0.3, b: 0.8, n: 250 });
    const q = TNEngine.util.sigm(0.3 + 0.8 * logit(r0.modelNoPush.s1)), nv = 1 - r0.model.push;
    out.cal = { a: r1.modelNoPush.s1 - q, b: r1.model.s1 + r1.model.s2 + r1.model.push - 1, c: r1.edge.s1.diff - (q - 0.5), d: r1.calibrated, ok: Math.abs(r1.modelNoPush.s1 - q) < 1e-12 && Math.abs(r1.model.s1 + r1.model.s2 + r1.model.push - 1) < 1e-12 && Math.abs(r1.edge.s1.diff - (q - 0.5)) < 1e-12 && r1.calibrated.n === 250 };
    out.ident = (() => { const r2 = tnV2ApplyCalib(TNEngine.evaluateMarket("tg", M, 22.5), { a: 0, b: 1, n: 1 }); return [r2.edge.best.diff, r0.edge.best.diff, r2.edge.best.side, r0.edge.best.side]; })();
    out.platt = (() => { const R = []; for (let i = 0; i < 2000; i++) { const x = (i / 2000 - 0.5) * 4; R.push([x, TNEngine.util.sigm(0.5 + 0.5 * x) > ((i * 7919) % 2000) / 2000 ? 1 : 0]); } return tnV2FitPlatt(R); })();
    const bw = tnV2BlendWeights(); out.blend = { n: bw.n, keys: Object.keys(bw.w).length, sum: Object.values(bw.w).reduce((s, x) => s + x, 0) };
    out.cb = tnV2Calibration("10"); out.dog = tnV2UnderdogLean();
    Object.assign(AppState, keep); return out; });
  ok(up.u && up.u.d > 0 && up.u.surface === "clay" && Math.abs(up.u.rA - 1550) < 1e-9 && Math.abs(up.u.rB - 1450) < 1e-9, "surface Elo (u10): half overall, half this court's Elo: " + JSON.stringify(up.u));
  ok(up.uGrass === null, "surface Elo needs 5 matches on the match's surface for both players");
  ok(up.kOff === null, "fatigue (k10): no candidate when the pool fit marked no coefficient usable");
  ok(up.k && up.k.load.A.g7 === 46 && up.k.load.A.m3 === 2 && up.k.load.B.g7 === 0 && up.k.p < up.k.pElo && Math.abs(up.k.p - 1 / (1 + Math.exp(0.92))) < 1e-9, "fatigue (k10): A played 46 games in 7 days, B none, so A's chance drops by the fitted coefficient: " + JSON.stringify(up.k));
  ok(JSON.stringify(up.P) === JSON.stringify([0.5, 4, 16]) && JSON.stringify(up.P0) === JSON.stringify([0.35, 4, 8]), "backtest constants: in-bounds values used, an out-of-bounds one falls back, none = starting values: " + JSON.stringify([up.P, up.P0]));
  ok(up.cal.ok && Math.abs(up.ident[0] - up.ident[1]) < 1e-5 && up.ident[2] === up.ident[3] && up.ident[2] === "Under" /* #1319 the side stays too */, JSON.stringify([up.cal, up.ident]) + " calibration: side probabilities, push and edge recomputed with evaluateMarket's formula; identity calibration changes nothing (beyond the distribution's truncated mass, about 1e-6)");
  ok(up.platt && Math.abs(up.platt.a - 0.5) < 0.2 && Math.abs(up.platt.b - 0.5) < 0.2, "calibration fit recovers a known logistic: " + JSON.stringify(up.platt));
  ok(up.blend.keys === 9 && Math.abs(up.blend.sum - 1) < 1e-9, "blend: weights over the default and the 8 other models sum to 1: " + JSON.stringify(up.blend));
  ok(up.cb && up.cb.report && Object.keys(up.cb.use).length === 0, "calibration is not used without 200 settled predictions");
  ok(up.dog && Number.isFinite(up.dog.n) && up.dog.dog <= up.dog.n, "underdog check counts handicap picks: " + JSON.stringify(up.dog));
  console.log("run time", res.ms.toFixed(0), "ms");
  console.log(res.rows.map((r) => r.join(" | ")).join("\n"));
  /* Sportradar stats_team_lastx (REAL reply, 17 Dec 2026, trimmed): matches carry only ids; the join must
     give them category, tournament, gender and surface, or the context filter keeps none (live bug: 0/10) */
  const SRX = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "sr-lastx-389114.json"), "utf8")).doc[0].data;
  const r8 = await page.evaluate((d) => {
    const raw = d.matches.map(fromGismo).filter(Boolean);
    const joined = tnGismoEnrich(d).map(fromGismo).filter(Boolean);
    const target = tnHistoryTargetContext({ name: "Challenger - ATP Challenger Blumenau, Brazil Men Singles", cat: "Challenger" }, {});
    const kept = tnFilterRecentContext(joined, target).list, one = d.matches.find((m) => m._id === Number(String(kept[0].id).slice(9)) || "sr:match:" + m._id === kept[0].id), twist = (o) => { const x = JSON.parse(JSON.stringify(one)); Object.assign(x, o); return fromGismo(tnGismoEnrich(Object.assign({}, d, { matches: [x] }))[0]); }, P = (...s) => Object.assign(Object.fromEntries(s.map((x, i) => ["p" + (i + 1), { home: x[0], away: x[1] }])), { ft: { home: s.filter((x) => x[0] > x[1]).length, away: s.filter((x) => x[1] > x[0]).length } }); return { ids: kept.map((m) => m.id), ts: kept.map((m) => m.t), all: d.matches.map((m) => "sr:match:" + m._id), lgs: [...new Set(kept.map((m) => m.lg + "|" + m.surface + "|" + m.gender))], odd: [twist({ retired: true }), twist({ walkover: true }), twist({ canceled: true }), twist({ postponed: true })].map((x) => x === null), five: ((r) => r && [r.sa, r.sb, r.total, r.bo])(twist({ result: { winner: "home" }, bestof: 5, periods: P([6, 4], [3, 6], [6, 3], [6, 4]) })), tie: ((r) => r && [r.sa, r.sb, !!r.mtb, r.total])(twist({ result: { winner: "home" }, periods: P([6, 4], [4, 6], [10, 8]) })), raw: tnFilterRecentContext(raw, target).list.length, joined: tnFilterRecentContext(joined, target).list.length, lg: joined[0] && joined[0].lg, surface: joined[0] && joined[0].surface };
  }, SRX);
  ok(r8.raw === 0, "without the join no match passes the context filter (" + JSON.stringify(r8) + ")");
  ok(r8.ids.length === 11 && new Set(r8.ids).size === 11 && r8.ids.every((x) => r8.all.includes(x)) && r8.ts.every((t, i) => !i || t <= r8.ts[i - 1]) && r8.ts.every((t) => t > 16e11) && r8.lgs.every((x) => /^Challenger - .+\|clay\|men$/.test(x)), "#1757 eleven different matches of Sportradar's list, the newest first, each with its own data: " + JSON.stringify(r8));
  ok(JSON.stringify(r8.odd) === "[true,true,true,true]" && JSON.stringify(r8.five) === "[3,1,38,5]" && JSON.stringify(r8.tie) === "[2,1,true,21]", "#1821 a match in the same shape that was given up, not played or put off is left out; five sets and a match tie-break are read as such: " + JSON.stringify([r8.odd, r8.five, r8.tie]));
  ok(r8.joined === 11 && r8.lg === "Challenger - ATP Challenger Blumenau, Brazil Men Singles" && r8.surface === "clay", "Sportradar join: all 11 context matches with category, tournament and surface (loadPlayerHistory keeps the newest 10 after the time filter) " + JSON.stringify(r8));
/* weak tests of the list, part 41 */
  { const s = await page.evaluate((d) => { const one = d.matches.find((m) => m.ground), T = d.tournaments || {}, how = (ground, tour) => { const x = JSON.parse(JSON.stringify(one)), tt = JSON.parse(JSON.stringify(T)); x.ground = ground; if (tt[x._tid]) tt[x._tid].ground = tour || null; const y = tnGismoEnrich(Object.assign({}, d, { tournaments: tt, matches: [x] })).map(fromGismo).filter(Boolean), t = (sf) => tnFilterRecentContext(y, Object.assign(tnHistoryTargetContext({ name: "Challenger - ATP Challenger Blumenau, Brazil Men Singles", cat: "Challenger" }, {}), { surface: sf })).list.length; return [y[0] && y[0].surface, t("clay"), t("hard"), t("grass")].join(); }, g = (name, main) => ({ name, main });
      return [how(g("Hardcourt outdoor", "Hardcourt")), how(g("Hardcourt indoor", "Hardcourt")), how(g("Grass", "Grass")), how(g("Clay", "Clay")), how(null, g("Grass", "Grass")), how(null, null)]; }, SRX);
    ok(s.slice(0, 5).join(" ") === "hard,0,1,0 hard,0,1,0 grass,0,0,1 clay,1,0,0 grass,0,0,1" && /,0,0,0$/.test(s[5]), "#2417 a match on hard ground or grass counts only for a match on the same, also when only the tournament says it; one without a word counts for none: " + JSON.stringify(s)); }
  /* picks are not kept forever: older than 120 days -> dropped (the worker drops its copy by the same rule) */
  const kp = await page.evaluate(() => { const keep = g_tracker.picks; const D = 864e5, now = Date.now();
    g_tracker.picks = [{ signature: "k1", eventDate: now - 121 * D }, { signature: "k2", eventDate: now - 119 * D }, { signature: "k3", createdAt: now - 200 * D }, { signature: "k4" }];
    const n = tnPruneOldPicks(), left = g_tracker.picks.map((p) => p.signature).join(); g_tracker.picks = keep; return { n, left }; });
  ok(kp.n === 2 && kp.left === "k2,k4", "tracker drops picks whose match is over 120 days old: " + JSON.stringify(kp));
  /* audit fixes (Issues 1, 60, 21, 22, 41, 27, 56, 57, 72): regression checks on the loaded page */
  const rx = await page.evaluate(() => {
    const out = {};
    const pk = (mk, side, line) => ({ marketKey: mk, side, line, bo: 3, league: "ATP Doha", cat: "ATP", resultStatus: "pending" });
    const ret = (p, sets) => { settleRetired(p, tnCountSets(sets.map((s) => s.slice()))); return p.resultStatus; };
    out.ret = [
      ret(pk("ft", "OVER", 9.5), [[7, 6], [1, 0]]), ret(pk("ft", "UNDER", 9.5), [[6, 2], [1, 0]]), ret(pk("ft", "OVER", 9.5), [[6, 2], [1, 0]]),
      ret(pk("ft", "OVER", 9.5), [[5, 5]]), ret(pk("ft", "UNDER", 9.5), [[3, 2]]),
      ret(pk("fh", "A", -1.5), [[6, 2], [1, 0]]), ret(pk("fh", "B", -1.5), [[6, 2], [1, 0]]), ret(pk("fh", "A", 2.5), [[7, 5], [0, 1]]),
      ret(pk("fh", "A", -1.5), [[3, 2]]), ret(pk("sh", "A", 1.5), [[6, 3], [2, 1]]), ret(pk("sh", "A", -1.5), [[6, 3], [2, 1]]),
      ret(pk("tg", "OVER", 20.5), [[6, 4], [6, 4], [1, 0]])];
    const ms = (mk, a, b) => { const r = tnManualScoreActual({ marketKey: mk, bo: 3 }, a, b, ""); return r.ok ? r.actual : "refused"; };
    out.man = [ms("gh", "13", "8"), ms("sh", "1", "2"), ms("ft", "7", "6"), ms("fh", "4", "6"), ms("ft", "5", "3"), ms("tg", "12", "9"), ms("pa", "12", "9"), ms("pb", "12", "9")];
    out.manVal = tnValidateManualSettlement({ marketKey: "fh", bo: 3, line: 2.5, side: "A" }, "win", -2).ok;
    const P = window.BBAutoParlay, base = { pick: "B +3.5", displayPick: "B +3.5", winProbability: 0.6 };
    out.full = [P.isFullPlay(Object.assign({ marketKey: "gh", line: -3.5, displayLineUsed: -3.5 }, base)), P.isFullPlay(Object.assign({ marketKey: "gh", line: 3.5, displayLineUsed: 3.5 }, base)), P.isFullPlay(Object.assign({ marketKey: "tg", line: -1, displayLineUsed: -1 }, base))];
    const fm = (c) => { const s = c.split(" ").map((x) => x.split("-").map(Number)); const r = finishMatch({ sets: s }); return r ? r.total : null; };
    out.fin = ["6-4 4-6 8-6", "6-4 4-6 1-0", "6-4 4-6 10-8", "6-0 6-0 10-8", "6-4 10-8", "6-4 6-4 4-6 8-6", "6-4 4-6 15-9"].map(fm);
    out.gone = ["runEngineV1", "computeModel", "evaluate", "sigm", "erf", "normCdf", "parseSeries", "TN_LOCK_REGISTRY", "configText", "TN_GOD_RETIRED", "TennisGOD",
      "lockSection", "tnOutcomeIds", "trackerCorrelationBlock", "tnV2EloText", "tnV2Pct", "relabel", "tnPricesFor"].filter((n) => { let t = "undefined"; try { t = (0, eval)("typeof " + n); } catch (_e) { t = "there"; } return t !== "undefined"; }); /* #1866: also a name made with const, let or class */
    return out;
  });
  ok(JSON.stringify(rx.ret) === JSON.stringify(["win", "win", "loss", "win", "void", "win", "loss", "win", "void", "win", "void", "win"]), "retirement settles decided first-set and handicap picks and voids undecided ones (Issues 1, 60): " + JSON.stringify(rx.ret));
  ok(JSON.stringify(rx.man) === JSON.stringify([5, -1, 13, -2, "refused", 21, 12, 9]) && rx.manVal === true, "manual settlement accepts gh, sh, ft and fh with their actuals (Issue 21): " + JSON.stringify(rx.man) + " " + rx.manVal);
  ok(JSON.stringify(rx.full) === JSON.stringify([true, true, false]), "Auto Parlay keeps negative handicap lines and still refuses a non-positive total (Issue 22): " + JSON.stringify(rx.full));
  ok(JSON.stringify(rx.fin) === JSON.stringify([34, 21, 21, null, null, null, null]), "page final-score rule matches the worker's (Issue 64): " + JSON.stringify(rx.fin));
  ok(await page.evaluate(() => (0, eval)("typeof AppState") === "object" && typeof window.AppState === "undefined"), "#1866 such a name is not on the window, and is seen this way");
  ok(rx.gone.length === 0, "#1866 retired v1, Tennis GOD and unused helpers are gone (Issues 27, 56, 72): " + rx.gone.join(","));
/* weak tests of the list, part 14 */
  /* ---- what the checks above did not see ---- */
  const J = JSON.stringify, near = (a, b, e) => Math.abs(a - b) <= (e || 1e-9);
  { const f = await page.evaluate(() => { const keep = {}; ["hist", "histFull", "ratings", "h2h", "serve", "elo", "eloS", "fatigue", "params", "fixture"].forEach((k) => { keep[k] = AppState[k]; }); const F = TNFormula, cal = { c: 1.2 }, out = {}, D = 864e5, now = Date.now(), n = (k, v) => Array.from({ length: k }, () => v), row = (id, home) => ({ home, m: { id: "sr:match:" + id } });
      out.conf = [[10, 10], [7, 7], [7, 6], [6, 7], [5, 5], [5, 4], [4, 5], [0, 9]].map(([a, b]) => { AppState.histFull = { A: n(a, {}), B: n(b, {}) }; return tnV2Confidence({ n: 500 }).level; }); AppState.histFull = { A: n(10, {}), B: n(10, {}) }; out.confCat = [tnV2Confidence({ n: 99 }).level, tnV2Confidence({ n: 100 }).level];
      const st = { h: [49, 78, 52, 108, 53, 78, 37, 53, 12, 25, 9, 12], a: [56, 108, 29, 78, 58, 108, 39, 58, 17, 50, 7, 13] }, X = (a, b, rows) => ({ hist: { A: a.map((i) => row(i, true)), B: b.map((i) => row(i, false)) }, serve: { rows: Object.fromEntries((rows || [1, 2, 3, 4, 5, 6, 7, 8]).map((i) => [String(i), st])) } });
      out.short = [X([1, 2], [5, 6, 7]), X([1, 2, 3], [5, 6]), X([1, 2, 3], [5, 6, 7])].map((x) => [!!F.serveModel(x, cal), !!F.holdModel(x, cal)]); const x43 = X([1, 2, 3, 4], [5, 6, 7]); out.sv = F.serveModel(x43, cal); out.hd = F.holdModel(x43, cal); out.base = TNEngine.pointFromHold(1 / (1 + Math.exp(-1.2))); out.hp = [out.sv.pA, out.sv.pB].map((p) => TNEngine.holdProb(p));
      out.elo = [[9, 30], [30, 9], [10, 10]].map(([a, b]) => !!F.eloModel({ elo: { A: [1600, a], B: [1500, b] } }, cal, 0.45, "bo3-tb7")); const E = (a, b) => ({ elo: { A: [1500, 30], B: [1500, 30] }, eloS: { A: [1, 0, 1600, a, 1, 0], B: [1, 0, 1400, b, 1, 0] }, serve: { ground: { g: "Clay" } } }); out.surf = [[5, 5], [4, 5], [5, 4], [12, 4]].map(([a, b]) => !!F.surfaceElo(E(a, b), cal, 0.45, "bo3-tb7")); const u = F.surfaceElo(E(12, 12), cal, 0.45, "bo3-tb7"); out.u = [u.p, TNEngine.matchWinFromGap(1.2, u.d, 0.45, "bo3-tb7")];
      const v = (d, a, b) => ({ t: now + 36e5 - d * D, gW: a, gL: b }), fx = (g, m) => ({ elo: { A: [1500, 30], B: [1500, 30] }, fixture: { start: now + 36e5 }, histFull: { A: [v(1, 12, 10), v(2, 13, 11), v(10, 12, 3)], B: [v(9, 12, 10)] }, fatigue: { g: { b: -0.2, use: g }, m: { b: 0.5, use: m } } }); out.fat = [[false, true], [true, true], [true, false]].map(([g, m]) => F.fatigueModel(fx(g, m), cal, 0.45, "bo3-tb7").p); const e7 = fx(true, true); e7.histFull = { A: [v(7, 6, 4), v(7.001, 60, 40), v(3, 1, 1), v(3.001, 1, 1)], B: [v(-1, 50, 50)] }; out.edge = F.fatigueModel(e7, cal, 0.45, "bo3-tb7").load;
      out.par = [["tau", 0.05, 1, 0.35], ["n0", 0.5, 20, 4], ["h2hK", 1, 50, 8]].map(([k, lo, hi, d]) => [lo, hi, lo - 0.001, hi + 0.001, -1, NaN, "x", null].map((v) => { AppState.params = { [k]: v }; return tnV2P(k); }).join() === [lo, hi, d, d, d, d, d, d].join()); AppState.params = null;
      const mk = (gW, gL, i, surface, ground) => ({ gW, gL, t: now - (i + 1) * 20 * D, home: true, m: { id: "x" + i, surface, ground } }), XX = { now, hist: { A: Array.from({ length: 10 }, (_, i) => i < 5 ? mk(12, 6, i, "clay", "Red clay") : mk(7, 11, i, "hard", "Hardcourt outdoor")), B: Array.from({ length: 8 }, (_, i) => mk(9, 9, i, "clay", "Red clay")) }, h2h: [], serve: { rows: {}, ground: { g: "Red clay", main: "Clay" } } }; const C = F.candidates(XX, cal); out.w = [C["10"].st.x, C.f10.st.x, C.r10.st.x];
      const M = TNEngine.marginals(TNEngine.gapDistribution(1.2, 0.2, 0.45, "bo3-tb7", null)), ev = [21.5, 22, 22.5].map((l) => TNEngine.evaluateMarket("tg", M, l).model); out.push = ev.map((m) => [m.s1, m.s2, m.push]);
      const R = []; for (let i = 0; i < 4000; i++) { const x = (i / 4000 - 0.5) * 4; R.push([x, TNEngine.util.sigm(-0.8 + 1.6 * x) > ((i * 7919) % 4000) / 4000 ? 1 : 0]); } out.platt = tnV2FitPlatt(R);
      Object.assign(AppState, keep); return out; });
    ok(J(f.conf) === J(["Medium", "Medium", "Low", "Low", "Low", "Very low", "Very low", "Very low"]) && J(f.confCat) === J(["Low", "Medium"]), "#1754 #1827 seven matches of each are enough, five or six are low, fewer very low: " + J([f.conf, f.confCat]));
    ok(J(f.short) === J([[false, false], [false, false], [true, true]]), "#1423 #1827 two matches of one player alone are too few, three of each are enough: " + J(f.short)); ok(J(f.elo) === "[false,false,true]", "#2360 ten rated matches of each, not nine: " + J(f.elo)); ok(J(f.surf) === "[true,false,false,false]", "#1870 #1827 five matches of each on this court, not four: " + J(f.surf));
    const sig = (x) => 1 / (1 + Math.exp(-x)), lg = (p) => Math.log(p / (1 - p)), sh = (w, n, b, k) => (w + k * b) / (n + k); { const b = f.base, sA = sh(4 * 49, 4 * 78, b, 300), rA = sh(4 * 52, 4 * 108, 1 - b, 300), sB = sh(3 * 56, 3 * 108, b, 300), rB = sh(3 * 29, 3 * 78, 1 - b, 300), pA = sA - rB + 1 - b, pB = sB - rA + 1 - b; ok(near(f.sv.rates.sA, sA) && near(f.sv.rates.rA, rA) && near(f.sv.rates.sB, sB) && near(f.sv.rates.rB, rB) && near(f.sv.pA, pA) && near(f.sv.pB, pB) && near(f.sv.d, (lg(f.hp[0]) - lg(f.hp[1])) / 2) && near(f.sv.c, (lg(f.hp[0]) + lg(f.hp[1])) / 2), "#1755 serve and return worked out by hand: " + J([f.sv, sA, rA, sB, rB, pA, pB]));
      const h0 = sig(1.2), aS = lg(sh(36, 48, h0, 30)) - 1.2, bS = lg(sh(21, 39, h0, 30)) - 1.2, aR = lg(sh(24, 52, 1 - h0, 30)) + 1.2, bR = lg(sh(9, 36, 1 - h0, 30)) + 1.2, lA = 1.2 + aS - bR, lB = 1.2 + bS - aR; ok(near(f.hd.d, (lA - lB) / 2) && near(f.hd.c, (lA + lB) / 2) && near(f.hd.holdA, sig(lA)), "#1755 games held and broken worked out by hand: " + J([f.hd, lA, lB])); ok(near(f.u[0], 1 / (1 + Math.pow(10, -0.25))) && near(f.u[1], f.u[0], 1e-4), "#1755 the Elo of this court gives the chance that goes with 100 points: " + J(f.u)); }
    ok(near(f.fat[0], sig(1)) && near(f.fat[1], sig(0.08)) && near(f.fat[2], sig(-0.92)), "#2358 the number of matches counts as well as the games, each by itself and together: " + J(f.fat)); ok(J(f.edge) === J({ A: { g7: 14, m3: 1 }, B: { g7: 0, m3: 0 } }), "#2358 seven days and three days, to the moment, and nothing after the start: " + J(f.edge));
    ok(f.par.every(Boolean), "#1756 #2359 each number of the backtest is taken up to its limits and not beyond: " + J(f.par));
    { const s = (l, w) => { let a = 0, b = 0; l.forEach((m, i) => { a += w[i] * m[0]; b += w[i] * m[1]; }); return lg((a + 24) / (a + b + 48)); }, A = Array.from({ length: 10 }, (_, i) => i < 5 ? [12, 6] : [7, 11]), B = Array.from({ length: 8 }, () => [9, 9]), h = (l) => l.map((_, i) => Math.pow(0.5, (i + 1) * 20 / 90)), one = (l) => l.map(() => 1), want = [s(A, one(A)) - s(B, one(B)), s(A, A.map((_, i) => i < 5 ? 1 : 0.5)) - s(B, one(B)), s(A, h(A)) - s(B, h(B))]; ok(f.w.every((x, i) => near(x, want[i], 1e-6)), "#1754 another court counts for half, 90 days ago too, worked out by hand: " + J([f.w, want])); }
    { const [a, b, c] = f.push; ok(b[2] > 0.01 && near(b[0], c[0]) && near(b[1], a[1], 1e-6) && near(b[2], a[0] - c[0], 1e-6) && near(b[0] + b[1] + b[2], 1, 1e-5), "#657 on a whole line over, under and the push share the chance, as the two half lines beside it say: " + J(f.push)); }
    ok(near(f.platt.a, -0.8, 0.06) && near(f.platt.b, 1.6, 0.06), "#2057 another bend is found too: " + J(f.platt)); }
  /* a whole line as the page publishes it */
  { const w = await page.evaluate(() => { const put = (v) => { const el = document.getElementById("tgMarket"); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); runEngine(); return window.__lastRunFinalPicks.find((p) => p.marketKey === "tg"); }; engineRule.setMode("normal"); const r = ["21.5", "22", "22.5"].map(put).map((p) => [p.side, p.line, p.winProbability, p.pushProbability]); engineRule.setMode("hard"); return r; }); ok(w.every((x) => x[0] === "UNDER" && x[3] === 0) && w[1][1] === 22.5 && w[1][2] === w[2][2] && w[0][2] < w[1][2], "#657 a typed whole line is played on the half line beside it, so no push is left in the published chance: " + J(w)); }
  /* a learner's file with known results */
  { const g = await page.evaluate(() => { const set = (l) => localStorage.setItem("TN_V2_LEDGER", JSON.stringify(l)), row = (i, line, side, sets, pick) => ({ eventId: "u" + i, start: Date.now() - (9 - i) * 864e5, at: 1, build: TN_V2.build, markets: [{ k: "gh", line, side, pick: pick || side + " " + line, s1: 0.6, push: 0 }], windows: {}, result: sets ? { sets, mtb: false } : null });
      set([row(1, -3.5, "A", [[6, 3], [6, 4]]), row(2, 3.5, "A", [[3, 6], [4, 6]]), row(3, -3.5, "B", [[6, 4], [6, 4]]), row(4, -3.5, "B", [[7, 6], [6, 4]]), row(5, -3, "A", [[7, 6], [6, 4]]), row(6, 2.5, "A", null), row(7, -3.5, "A", [[6, 3], [6, 4]], "NO PLAY")]); const dog = tnV2UnderdogLean();
      const L = Array.from({ length: 300 }, (_, i) => Object.assign(row(1, -0.5, "A", i % 10 < 9 ? [[6, 3], [6, 4]] : [[3, 6], [4, 6]]), { eventId: "c" + i, start: Date.now() - 9 * 864e5 + i, windows: { p10: [{ k: "gh", s1: 0.5, push: 0 }], s10: [{ k: "gh", s1: 0.7, push: 0 }], h10: [{ k: "gh", s1: 0.3, push: 0 }] } })); set(L); const b = tnV2BlendWeights(), c = tnV2Calibration("p10"); set(L.slice(0, 199)); const c199 = tnV2Calibration("p10"); localStorage.removeItem("TN_V2_LEDGER"); return { dog, b, c, c199, none: tnV2BlendWeights() }; });
    const ll = -(3 * Math.log(0.6) + 2 * Math.log(0.4)) / 5; ok(J([g.dog.n, g.dog.dog, g.dog.won, g.dog.lost, g.dog.push, g.dog.dogWon, g.dog.dogLost, g.dog.dogPush, g.dog.lines]) === "[6,4,2,2,1,1,2,0,5]" && near(g.dog.modelLogLoss, ll), "#1318 #1826 underdogs counted by hand: " + J(g.dog));
    ok(Object.values(g.none.w).every((x) => near(x, 1 / 9)) && g.none.n === 0 && Object.values(g.b.w).every((x) => x > 0 && x < 1) && g.b.n === 300 && g.b.w.s10 > g.b.w.p10 && g.b.w.p10 > g.b.w.h10 && near(Object.values(g.b.w).reduce((s, x) => s + x, 0), 1), "#813 #1826 with no games all weigh the same; with 300 the better weighs more, none below nought: " + J(g.b)); ok(g.c.use.gh && g.c.report.gh.n === 300 && g.c.report.gh.passes && !g.c199.use.gh && g.c199.report.gh.n === 199, "#1826 the calibration plays with enough games, not with 199: " + J([g.c, g.c199.report.gh])); }
  /* the win row and the report, in words */
  { const w = await page.evaluate(() => { const keep = g_tracker.picks, P = (r, prob, i) => ({ signature: "rep" + i, eventId: "sr:match:6" + i, marketKey: "tg", side: "OVER", pick: "OVER 20.5", line: 20.5, prob, grade: "B", resultStatus: r, actual: 22, eventDate: Date.now() - 864e5 - i, createdAt: Date.now() - 864e5 - i, homeTeam: "A" + i, awayTeam: "B" + i, league: "x", build: TN_BUILD }); const l = [P("win", 0.6, 1), P("win", 0.7, 2), P("loss", 0.65, 3), P("push", 0.9, 4), P("void", 0.9, 5), P("pending", 0.9, 6)], row = tnV2WinRow(l), t = document.createElement("div"); t.innerHTML = tnV2WinTable([["all", l]], "Market"); const cells = Array.from(t.querySelectorAll("tbody td")).map((c) => c.textContent); g_tracker.picks = l; document.getElementById("trackerToggleBtn").click(); setTrackerModalView("report"); const text = document.getElementById("trackerModal").innerText; document.getElementById("trackerCloseBtn").click(); g_tracker.picks = keep; return { row, cells, text: text.replace(/\s+/g, " ") }; });
    ok(near(w.row.said, 0.65) && J([w.row.n, w.row.w, w.row.l, w.row.pu]) === "[4,2,1,1]" && near(w.row.winRate, 2 / 3), "#2361 pushes and what the model said: " + J(w.row)); ok(J(w.cells) === J(["all", "4", "2-1-1", "65.0%", "66.7%"]) && /Losses 1 • Pushes 1 • Win rate 66\.7% • 4 settled picks/.test(w.text) && /2W-1L-1P/.test(w.text), "#2341 the table and the report show the same numbers: " + J([w.cells, w.text.slice(150, 700)])); }
  /* Auto Parlay: what is a play, grade C, a refused booking, a match that has begun */
  { const z = await page.evaluate(async () => { const P = window.BBAutoParlay, T = P._t, S = T.state(), out = {}, b = { marketKey: "tg", line: 22.5, displayLineUsed: 22.5, pick: "OVER 22.5", displayPick: "OVER 22.5", winProbability: 0.6 };
      out.full = [{}, { pick: "NO PLAY" }, { displayPick: "NO PLAY" }, { pick: "LEAN OVER" }, { recommendationTier: "lean" }, { fullModel: false }, { projectionOnly: true }, { isShadow: true }, { note: "x" }, { validationStatus: "ERROR" }, { winProbability: NaN }, { winProbability: 0 }, { winProbability: 1.2 }, { marketKey: "mw" }, { marketKey: "fw" }, { marketKey: "ts" }].map((o) => P.isFullPlay(Object.assign({}, b, o)));
      const dk = T.dayKeyOf(S.cfg.day), lg = "test-league", keep = [S.cfg.leagues.slice(), S.cfg.minGrade]; S.cfg.leagues = [lg]; S.games.gc = { key: "gc", league: lg, leagueLabel: lg, home: "Cee, One", away: "Cee, Two", eventDate: new Date(Date.now() + 3 * 3600e3).toISOString(), dayKey: dk, status: "play", at: Date.now(), best: { marketKey: "tg", market: "Total Games", pick: "OVER 20.5", line: 20.5, grade: "C", win: 0.56, lock: false, book: { eventId: "sr:match:2", marketId: "189", specifier: "total=20.5", outcomeId: "12" } } }; S.games.gc.alts = [S.games.gc.best]; P.open(); const tap = async (g) => { document.querySelector('#apGradeSeg button[data-g="' + g + '"]').click(); await new Promise((r) => setTimeout(r, 150)); return [S.cfg.minGrade, T.ctx.tableSel.length, /Cee/.test((document.getElementById("apAllTbl") || {}).textContent)]; }; out.grade = [await tap("C"), await tap("B"), await tap("C")]; delete S.games.gc; S.cfg.leagues = keep[0]; S.cfg.minGrade = keep[1]; document.getElementById("apClose").click();
      const snap = await tnSbSnapshot(), ev = snap.events[0], was = ev.t; ev.t = Date.now() - 60e3; const leg = { home: ev.h, away: ev.a, eventDate: new Date(Date.now() - 60e3).toISOString(), key: "begun", best: { marketKey: "tg", side: "OVER", pick: "OVER 22.5", line: 22.5, book: { eventId: ev.id, marketId: "189", specifier: "total=22.5", outcomeId: "12" } } }, why = [], pf = T.preflightLegs([leg]); why.push(...pf.skipped); out.begun = [(await T.validateLegs([leg], why)).length, why]; ev.t = was; return out; });
    ok(J(z.full) === J([true].concat(Array(15).fill(false))), "#2357 what is no play: " + J(z.full)); ok(J(z.grade) === J([["C", 1, true], ["B", 0, false], ["C", 1, true]]), "#2210 with C a grade C game stands in the table, with B it does not: " + J(z.grade)); ok(z.begun[0] === 0 && z.begun[1].length >= 1 && /started/i.test(z.begun[1].join()), "#1760 a match of the list that has begun is not booked: " + J(z.begun));
    bookReply = { ok: false, error: "too_many_requests", message: "Too many bookings" }; const n0 = bk.length, no = await page.evaluate(async (leg) => { try { return "code " + await window.BBAutoParlay._t.postBook([{ book: leg, game: { best: { book: leg } } }]); } catch (e) { return "no: " + e.refused + " " + e.message; } }, r7.acc[0]); bookReply = { ok: false, error: "booking_refused", bizCode: 19999, reason: "selection_closed" }; const gone = await page.evaluate(async (leg) => { try { return "code " + await window.BBAutoParlay._t.postBook([{ book: leg, game: { best: { book: leg } } }]); } catch (e) { return "no: " + e.refused; } }, r7.acc[0]); bookReply = null; ok(/^no: false ./.test(no) && gone === "no: true" && bk.length === n0 + 2, "#815 a refused booking gives no code, says why, is not sent twice, and only a refusal of the selection itself lets the engine look which one it is: " + no + " | " + gone); }
  /* how long a pick is kept */
  { const k = await page.evaluate(() => { const keep = g_tracker.picks, D = 864e5, now = Date.now(), M = 6e4, p = (signature, o) => Object.assign({ signature, marketKey: "tg", resultStatus: "win" }, o); g_tracker.picks = [p("in", { eventDate: now - 120 * D + M }), p("out", { eventDate: now - 120 * D - M }), p("lately", { eventDate: now - D, createdAt: now - 300 * D }), p("long ago", { eventDate: now - 300 * D, createdAt: now - D }), p("open in", { eventDate: now - 7 * D + M, resultStatus: "pending" }), p("open out", { eventDate: now - 7 * D - M, resultStatus: "pending" })]; tnPruneOldPicks(); const l = g_tracker.picks.map((x) => x.signature); g_tracker.picks = keep; return l; }); ok(k.join() === "in,lately,open in", "#1758 120 days to the minute, by the day of the match, and an open pick seven days: " + k); }
  /* the button for new stats, last of all: it changes the match on the page */
  { globalThis.__fastRows = fastKeep; await page.evaluate(async () => { g_tnFast.rows = null; g_tnFast.seen = {}; g_tnFast.at = 0; await loadFixtures(0); const sel = document.getElementById("fixtureSelect"); sel.value = AppState.fixtures[0].eventId; await onFixtureSelect(); try { await window.__bbFixtureFetchP; } catch (_e) {} }); globalThis.__gismoCalls = 0; const had = await page.evaluate(() => { const b = document.getElementById("tnFastRefreshBtn"); if (b) b.click(); return !!b; }); await page.waitForTimeout(1500); const still = await page.evaluate(() => /saved by the automatic prediction/.test(document.getElementById("fetchStatus").textContent)); ok(had && !still && globalThis.__gismoCalls > 0, "#2345 a tap on the button asks for new stats: " + had + " " + still + " " + globalThis.__gismoCalls); globalThis.__fastRows = {}; }
  /* whom the page asked */
  { const own = await page.evaluate(() => new URL(TN_WORKER_URL).host), known = /^(\/(sporty|tn|sr|lock|usage|push|clock|health|app|errlog)\/|\/$)/, odd = asked.filter((x) => { const m = /^\w+ ([^/]+)(\/.*)$/.exec(x); return !(m[1] === own && known.test(m[2]) || /^(x\.workers\.dev|other\.example|fonts\.googleapis\.com)$/.test(m[1]) || x === "GET " + own + "/rate-limited"); }).filter((x) => !/ (sh\.dynamicyield|[a-z.]*fn\.sportradar\.com|[a-z.]*sportradar\.com)\//.test(x)); ok(/tennis/.test(own) && [...new Set(odd)].length === 0, "#1746 #2346 only the tennis server and Sportradar are asked, nobody else: " + own + " " + J([...new Set(odd)])); ok(!asked.some((x) => /\/tn-cb\//.test(x)), "#1746 no price is asked for"); }
  ok(errors.length === 0, "#934 no error on the page, to the very end: " + errors.join(" | "));
  await browser.close();
  console.log(`page tests: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
