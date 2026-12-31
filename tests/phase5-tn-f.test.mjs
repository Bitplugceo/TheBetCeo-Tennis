/* Phase 5 cross-engine fixes, tennis, basketball audit issues 244-296 (the ones present here).
   Made-up data only. Run: node tests/phase5-tn-f.test.mjs */
import fs from "fs";
import { readSplit } from "../tools/split-text.mjs";
import { WAYS } from "../tools/settings-core.mjs";
let pass = 0, fail = 0;
const ok = (name, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 300))); } };
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const raid = fs.readFileSync(new URL("../shared/raid.js", import.meta.url), "utf8");
const settings = readSplit("tools/settings-core.mjs");
const honest = fs.readFileSync(new URL("../tools/honest-core.mjs", import.meta.url), "utf8");

/* no injury-box colour left behind (there are no injury boxes in tennis) */
ok("no --injury-title anywhere", !html.includes("--injury-title") && !/injuryBox|injury-box/.test(html));

/* Predict is disabled with no league chosen, so its click has no league-list branch */
{
  const at = html.indexOf('$("apStart").addEventListener("click"');
  const seg = html.slice(at, html.indexOf('$("apPause")', at));
  ok("Predict click has no unreachable openLeagues branch", at >= 0 && !seg.includes("openLeagues"), seg.slice(0, 200));
  ok("Predict still disabled with no league", html.includes('$("apStart").disabled = running || !S.cfg.leagues.length'));
}

/* the unused slope helper is gone from the honest-chance core */
ok("no unused slope in honest-core", !/\bslope\b/.test(honest));

/* 273: "ratings + best settings" is WAYS[6], and the report takes that one, not the league's-own-weights way */
ok("WAYS order", WAYS[6] === "ratings + best settings" && WAYS[7] === "same, league's own weights", WAYS);
ok("report uses index 6 for ratings + best settings", settings.includes('["ratings + best settings", 6]') && !settings.includes('["ratings + best settings", 7]'));

/* each late raid step has its own flag, so a step ending during the next one cannot clear it */
ok("raid finish uses let open", raid.includes("let open = true") && !raid.includes("var open = true"));
{
  const slow = (ms) => () => new Promise((r) => setTimeout(r, ms));
  const finish = async (last) => { const rep = { late: [] }; for (let i = 0; i < last.length; i++) { let open = true; const one = last[i]; await Promise.race([one[1]().then(() => { open = false; }), new Promise((r) => setTimeout(r, 50))]); if (open) rep.late.push(one[0]); } return rep.late; };
  const late = await finish([["a", slow(80)], ["b", slow(80)]]);
  ok("two slow steps are both named late", late.join(",") === "a,b", late);
}

/* weak tests of the list, part 26 */
{ /* the real raid, with its waits made short */
  const vm = await import("node:vm"), run = async (steps, jobs = [["job", async () => 1]]) => { const c = vm.createContext({ window: {}, document: { getElementById: () => null }, navigator: { onLine: true }, setTimeout, clearTimeout, console }); vm.runInContext(raid.replace("LIMIT = 6000, SAVE_LIMIT = 4000, SHOW = 2400", "LIMIT = 400, SAVE_LIMIT = 60, SHOW = 10"), c); const done = []; const nap = (n, ms) => [n, () => new Promise((r) => setTimeout(() => { done.push(n); r(); }, ms))]; const rep = await c.window.engineRaid.run({ log() {}, open: () => [], first: [], jobs, last: steps.map(([n, ms]) => nap(n, ms)) }); const late = rep && rep.late.join(); await new Promise((r) => setTimeout(r, 260)); return [late, done.join()].join(" / "); };
  const r = [await run([["a", 90], ["b", 90]]), await run([["a", 1], ["b", 150], ["c", 1]]), await run([["a", 1], ["b", 1]])]; ok("a step at the end that is slow is named, each one for itself, and still done, in its order", r[0] === "a,b / a,b" && /^b(,c)? \/ a,b,c$/.test(r[1]) && r[2] === " / a,b", r); }
{ const line = settings.replace(/\/\*[\s\S]*?\*\//g, "").match(/for \(const \[name, i\] of \[((?:\["[^"]+", \d+\](?:, )?)+)\]\)/), pairs = line ? JSON.parse("[" + line[1] + "]") : []; ok("every way the report shows is the way it is called", pairs.length === 3 && pairs.every(([n, i]) => WAYS[i] === n) && /const d = v\[i\] \+/.test(settings), pairs); }
ok("no injury box under any spelling", !/injury[\s_-]*(box|title)/i.test(html));
{ const x = (html.match(/\$\("apStart"\)\.disabled = ([^;]*);/g) || []), says = (running, n) => new Function("running", "S", "return " + x[0].replace(/^.*?= |;$/g, ""))(running, { cfg: { leagues: Array(n).fill("a") } }); ok("Predict can be pressed when a league is chosen and nothing runs, and only then", x.length === 1 && [says(false, 1), says(false, 0), says(true, 1), says(true, 0)].join() === "false,true,true,true", x); }
console.log("phase5-tn-f: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
