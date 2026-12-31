/* LOCKED #46: tennis reads the last five matches only; LOCKED #3: still no winner market. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
import { readSplit } from "../tools/split-text.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };
const read = (f) => readSplit(f);
/* the one rule of tennis */
createRequire(import.meta.url)("../shared/one-rule.js");
const R = globalThis.engineRule;
ok("meetings and form are five, four deciding matches are needed", R.MEETINGS === 5 && R.FORM === 5 && R.MIN === 4 && R.id === "meetings-form-last5-1", [R.MEETINGS, R.FORM, R.MIN, R.id]);
ok("need: 2 of 2, 2 of 3, 3 of 4, 3 of 5, and no wider count is ever asked", [2, 3, 4, 5].map((n) => R.need(n)).join() === "2,2,3,3" && Number.isNaN(R.need(6)) && R.count([1, 1, 1, 1, 1, -1, -1, -1], 0, "OVER", 8).used === 5);
{ const six = [30, 30, 30, 30, 30, -30]; /* a sixth, older match against the pick must not count */
  ok("the form gate reads five matches, never a sixth", R.form({ A: six, B: six }, 0, "OVER").status === "PASS" && R.form({ A: six, B: six }, 0, "OVER").A.used === 5);
  ok("three deciding matches are not enough", R.form({ A: [30, 30, 30], B: six }, 0, "OVER").status === "UNAVAILABLE"); }
/* the page inputs and boxes */
const order = read("parts/ORDER-index.html"), form = read("parts/08-engine/01-form.js"), data = read("parts/16-debug/01-tn-data.js");
ok("the shared one rule stands alone, no local override or word rewrite after it", order.includes("shared/one-rule.js") && !/one-rule-last5|last5-words/.test(order) && !fs.existsSync(path.join(root, "parts/01-start/04-one-rule-last5.js")) && !fs.existsSync(path.join(root, "parts/01-start/05-last5-words.js")));
ok("config is last five, minimum four", data.includes("lastN: 5, minGames: 4") && form.includes("window: 5,") && form.includes("lowConfMatches: 4"));
ok("no dead rewrite of model names or words stands in the form part", !form.includes("replace(/" + "10$/") && !form.includes("last 1" + "[0]") && !form.includes("TNFormula.candidates ="));
{ const F = createRequire(import.meta.url)("../shared/tn-formula.js"), m = (gW, gL, t) => ({ gW, gL, t: t || Date.now() - 864e5 }), hist = { A: Array(8).fill(m(12, 8)), B: Array(8).fill(m(8, 12)) }, h2h = Array(8).fill(m(12, 8)), cal = { c: 1.2 };
  ok("the formula itself counts five meetings and five load matches, never a sixth", F.strength({ hist, h2h }, 5, cal).h2hN === 5 && F.strength({ hist, h2h }, 10, cal).a.n === 5 && F.load(Array.from({ length: 8 }, (_, i) => m(12, 8, Date.now() - (i + 1) * 36e5)), Date.now()).m3 === 5 && Object.keys(F.candidates({ hist, h2h, now: Date.now() }, cal, { mix: [{ fmt: "bo3-tb7", w: 1 }] }, { n: 500, avgTotal: 22, p3: 0.3, mtb: 0 })).includes("5")); }
{ const GU = createRequire(import.meta.url)("../shared/games-used.js");
  ok("games-used counts against five by default", GU.count({ n: 5, season: 3 }) === "3/5 THIS SEASON + 2 OLDER" && GU.count({ n: 5, season: 5 }) === ""); }
for (const f of ["parts/09-predict/01-page-league-section.html", "parts/09-predict/02-page-b-xt-section.html"]) {
  const t = read(f);
  ok(f + ": every sample box asks five", !/data-required="(?!5")/.test(t) && (t.match(/data-required="5"/g) || []).length >= 6);
}
/* no trace of the old sample outside shared/ (which this job must not edit) */
const trace = new RegExp("last[\\s_-]?1" + "0\\b|last t" + "en\\b|\\bl1" + "0\\b", "i"), hits = [];
const walk = (d) => { for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) { const f = d ? d + "/" + e.name : e.name;
  if (e.isDirectory()) { if (!["shared", ".git", "node_modules"].includes(e.name)) walk(f); }
  else if (/\.(js|mjs|cjs|html|css|md|json|yml|yaml|txt)$/.test(e.name) && !["index.html", "worker/backend.js", "worker/package-lock.json"].includes(f)) {
    fs.readFileSync(path.join(root, f), "utf8").split("\n").forEach((l, i) => { if (trace.test(l)) hits.push(f + ":" + (i + 1)); }); } } };
walk("");
ok("zero trace of the old sample outside shared/", hits.length === 0, hits.slice(0, 20));
{ const dbg = read("parts/16-debug/04-debug-panel.js");
  ok("the debug sweep caps inputs, history and meetings at five", dbg.includes("parts.length > 5") && dbg.includes("arr.length > 5") && dbg.includes("h2h.length > 5") && !new RegExp("te" + "n-(match|meeting)|te" + "n rows").test(dbg)); }
ok("shared/ is outside this test's scan; its own fingerprints are checked in shared-same", fs.existsSync(path.join(root, "shared/one-rule.js")));
{ const DQ = createRequire(import.meta.url)("../shared/data-quality.js");
  ok("the DQ badge counts five as full and four as few", DQ.count(5, true)[0] === "full" && DQ.count(4, true)[0] === "thin" && DQ.count(3, true)[0] === "insufficient" && DQ.level({ dq: DQ.count(5, true) }) === "HIGH"); }
/* LOCKED #3 stands */
ok("no winner market is predicted", form.includes("Match Winner, 1st Set Winner, Total Sets and Winner & Total Games are gone for good") && !/TN_V2_MARKETS = \[[\s\S]*?k: "(mw|fw|ts|wt)"/.test(form));
console.log("last5: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
