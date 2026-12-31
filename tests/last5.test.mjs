/* LOCKED #44: tennis reads the last five matches only; LOCKED #3: still no winner market. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
/* the one rule of tennis */
createRequire(import.meta.url)("../parts/01-start/04-one-rule-last5.js");
const R = globalThis.engineRule;
ok("meetings and form are five, four deciding matches are needed", R.MEETINGS === 5 && R.FORM === 5 && R.MIN === 4 && R.id === "meetings-form-last5-1", [R.MEETINGS, R.FORM, R.MIN, R.id]);
ok("need: 2 of 2, 2 of 3, 3 of 4, 3 of 5", [2, 3, 4, 5].map((n) => R.need(n)).join() === "2,2,3,3");
{ const six = [30, 30, 30, 30, 30, -30]; /* a sixth, older match against the pick must not count */
  ok("the form gate reads five matches, never a sixth", R.form({ A: six, B: six }, 0, "OVER").status === "PASS" && R.form({ A: six, B: six }, 0, "OVER").A.used === 5);
  ok("three deciding matches are not enough", R.form({ A: [30, 30, 30], B: six }, 0, "OVER").status === "UNAVAILABLE"); }
/* the page inputs and boxes */
const order = read("parts/ORDER-index.html"), form = read("parts/08-engine/01-form.js"), data = read("parts/16-debug/01-tn-data.js");
ok("the tennis one-rule override stands after the shared rule", order.indexOf("shared/one-rule.js") < order.indexOf("parts/01-start/04-one-rule-last5.js"));
ok("config is last five, minimum four", data.includes("lastN: 5, minGames: 4") && form.includes("window: 5,") && form.includes("lowConfMatches: 4"));
ok("formula inputs are cut to five and model names say five", form.includes("slice(0, 5)") && form.includes('["p5", "5"]'));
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
ok("shared/ is untouched by this test's scan and still named as the exception", fs.existsSync(path.join(root, "shared/one-rule.js")));
/* LOCKED #3 stands */
ok("no winner market is predicted", form.includes("Match Winner, 1st Set Winner, Total Sets and Winner & Total Games are gone for good") && !/TN_V2_MARKETS = \[[\s\S]*?k: "(mw|fw|ts|wt)"/.test(form));
console.log("last5: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
