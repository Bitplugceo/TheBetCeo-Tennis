/* LOCKED NOTE #1933 (LOCKED #1933): issue 791, LOCKED NOTE #1951 (LOCKED #1951): issue 920, LOCKED NOTE #1993 (LOCKED #1993): issue 1425, LOCKED NOTE #2047 (LOCKED #2047): issue 2042, LOCKED NOTE #2068 (LOCKED #2068): issue 2314. Fixed for good, see LOCKED-NOTES.md. */
/* LOCK-RANK-V1 on the tennis page: the real tnV2RenderRows with the shared lock module and a synthetic tracker history.
   Synthetic numbers only; every non-file request is aborted. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(2500);
const R = await page.evaluate(() => {
  const now = Date.now(), day = 86400e3, lg = { key: "atp", name: "ATP", cat: "atp" };
  const row = (k, pS) => ({ marketKey: k, name: k, line: 21.5, pick: "OVER 21.5", side: "OVER", grade: "C", edge: 0.6, pSide: pS, push: 0, reason: "r", eval: { projection: 22.1 }, meta: {} });
  const none = { pick: "NO PLAY", side: "", reason: "made up" }, run = (hist, rows0) => {
    g_tracker.picks = hist; window.LockRankV1.resetCache();
    const rows = rows0 || [row("tg", 0.6), row("ft", 0.56)];
    const table = document.createElement("table"); document.body.appendChild(table);
    try { tnV2RenderRows(table, rows, lg, "A", "B", {}); } catch (e) { return { err: String(e && e.stack || e) }; }
    const out = { locks: rows.map((p) => [p.marketKey, !!p.isLock, !!p.lockOld, !!p.lockNew, p.lockRule]), text: table.textContent, was: rows.map((p) => p.pick), cells: [...table.rows].filter((r) => r.querySelector("td")).map((r) => { const c = r.cells, l = c[4].querySelector(".lock"); return [c[4].querySelector("span").textContent.replace(/\s+/g, " ").trim(), c[3].textContent.trim(), !!l && l.textContent === "🔒" && getComputedStyle(l).display !== "none"]; }) };
    table.remove(); return out;
  };
  const a = run([]);
  const hist = [];
  for (let g = 0; g < 400; g++) {
    const t = now - (500 - g) * day;
    hist.push({ signature: "e" + g + "|tg", eventId: "e" + g, leagueKey: "atp", marketKey: "tg", prob: 0.6, grade: "C", isLock: true, eventDate: t, resultStatus: g % 10 < 4 ? "win" : "loss" });
    hist.push({ signature: "e" + g + "|ft", eventId: "e" + g, leagueKey: "atp", marketKey: "ft", prob: 0.56, grade: "C", isLock: false, eventDate: t, resultStatus: g % 10 < 7 ? "win" : "loss" });
  }
  const b = run(hist);
  const wins = Array.from({ length: 400 }, (_, g) => Object.assign({}, hist[2 * g], { signature: "e" + g + "|pa", marketKey: "pa", prob: 0.9, isLock: false, resultStatus: "win" })), three = () => [Object.assign(row("tg", 0.56), { edge: 9, grade: "B" }), Object.assign(row("ft", 0.6), { edge: 1 }), Object.assign(row("pa", 0.9), none)], c = run([], three()), d = run(hist.concat(wins), three()), e = run([], [Object.assign(row("tg", 0.8), none)]);
  g_tracker.picks = [];
  return { a, b, c, d, e };
});
await browser.close();
if (R.a.err || R.b.err) { console.log("  FAIL " + (R.a.err || R.b.err)); process.exit(1); }
ok("no history: the current rule's lock (highest win chance)", JSON.stringify(R.a.locks[0]) === JSON.stringify(["tg", true, true, true, "current"]), JSON.stringify(R.a.locks));
ok("no history: one lock", R.a.locks.filter((x) => x[1]).length === 1);
ok("no history: the why list names the current rule", /Chosen by the current rule/.test(R.a.text));
ok("losing market history: the evidence rule takes the lock", R.b.locks[1][1] === true && R.b.locks[1][4] === "evidence", JSON.stringify(R.b.locks));
ok("the current rule's choice is still recorded", R.b.locks[0][2] === true && R.b.locks[0][1] === false);
ok("the why list names the evidence rule", /Chosen by the evidence rule/.test(R.b.text));
/* weak tests of the list, part 39 */
{ const J = JSON.stringify, two = (l) => J(l.map((x) => x.slice(1)));
  ok("#791 all four marks of both rows, without a history and with one", two(R.a.locks) === '[[true,true,true,"current"],[false,false,false,"current"]]' && two(R.b.locks) === '[[false,true,false,"evidence"],[true,false,true,"evidence"]]', J([R.a.locks, R.b.locks]));
  ok("#920 the lock sign stands on the screen, only at the chosen row", J(R.a.cells.map((c) => c[2])) === "[true,false]" && J(R.b.cells.map((c) => c[2])) === "[false,true]" && R.a.cells[0][0].endsWith(" 🔒") && !R.a.cells[1][0].includes("🔒"), J([R.a.cells, R.b.cells]));
  ok("#1425 the highest win chance is the lock, not the biggest edge or the best grade", two(R.c.locks) === '[[false,false,false,"current"],[true,true,true,"current"],[false,false,false,null]]' && J(R.c.cells.map((c) => c[2])) === "[false,true,false]", J(R.c.locks));
  ok("#2042 a NO PLAY never gets the lock, however high its number and however well its market did", R.d.locks[2][1] === false && R.d.locks[2][3] === false && R.d.locks.filter((x) => x[1]).length === 1 && R.d.cells[2][2] === false && !R.e.locks[0][1] && !R.e.cells[0][2] && !/Chosen by/.test(R.e.text), J([R.d.locks, R.e.locks]));
  ok("#2314 the screen shows the pick and the grade of each row itself", R.c.cells.every((c, i) => { const no = R.c.was[i] === "NO PLAY", n = (/[\d.]+/.exec(R.c.was[i]) || [""])[0]; return no ? /^NO PLAY/.test(c[0]) && c[1] === "NaN" : c[0].includes(n) && n !== "" && c[1] === ["B", "C"][i]; }), J([R.c.was, R.c.cells])); }
ok("no page errors", errors.length === 0, errors.join(" | "));
console.log("tennis lock-rank page tests: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
