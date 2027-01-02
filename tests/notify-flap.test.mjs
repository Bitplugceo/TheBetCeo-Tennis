/* Owner 2 Jan 2027: pause/reopen must not flap, opening the app must not flood
   notifications, settled news waits in one batch for a closed/offline phone,
   and every tennis notification carries tennis's own name 🎾 (never reads as
   basketball under the shared app). node tests/notify-flap.test.mjs */
import fs from "node:fs"; import vm from "node:vm";
import { evaluateLeagues } from "../worker/league-trust.js";
import { pushSettled, pushSettledMessage, pushItemOf } from "../worker/push.js";
let pass = 0, fail = 0; const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log("FAIL:", m, x === undefined ? "" : JSON.stringify(x)); } };
const DAY = 864e5, H = 36e5, now = Date.parse("2027-01-02T12:00:00Z");
const plays = (lg, pattern, t0, step) => pattern.split("").map((c, i) => ({ lg, t: t0 + i * (step || H), win: c === "W", play: true }));

/* 1. hysteresis: a pause cannot reopen the same hour on backfilled shadow plays */
{ const bad = plays("L", "LLWLLWLLWLLWLLWLLWLLWLLWL", now - 20 * DAY, 12 * H);
  const p1 = evaluateLeagues(bad, null, now - 2 * H);
  ok(p1.leagues.L.state === "paused", "losing league pauses", p1.leagues.L.state);
  const shadow = plays("L", "WWLWWWLWWLWWLWW", now - H, 60e3); /* 15 plays, 11 won, all since the pause */
  const soon = evaluateLeagues(bad.concat(shadow), p1, now);
  ok(soon.leagues.L.state === "paused", "15 good shadow plays inside a day do not reopen it at once", soon.leagues.L.state);
  const later = evaluateLeagues(bad.concat(shadow), p1, now + 25 * H);
  ok(later.leagues.L.state === "probation", "after a full day paused, the same record reopens to probation", later.leagues.L.state);
  /* probation: four straight losses are not a re-pause; a real collapse over 8+ plays is */
  const four = evaluateLeagues(bad.concat(shadow, plays("L", "LLLL", now + 26 * H)), later, now + 31 * H);
  ok(four.leagues.L.state === "probation", "4 losses at the start of probation do not flap it back to paused", four.leagues.L.state);
  const eight = evaluateLeagues(bad.concat(shadow, plays("L", "LLLLLLLL", now + 26 * H)), later, now + 35 * H);
  ok(eight.leagues.L.state === "paused", "8 probation plays losing 8 points pause it again", eight.leagues.L.state);
  /* cooldown after probation is passed: no instant re-pause */
  const passed = evaluateLeagues(bad.concat(shadow, plays("L", "WLWWLWWLWWLWWLW", now + 26 * H)), later, now + 50 * H);
  ok(passed.leagues.L.state === "ok", "probation passed", passed.leagues.L.state);
  const crash = plays("L", "L".repeat(25), now + 51 * H, 60e3);
  const cooled = evaluateLeagues(bad.concat(shadow, plays("L", "WLWWLWWLWWLWWLW", now + 26 * H), crash), passed, now + 52 * H);
  ok(cooled.leagues.L.state !== "paused", "within the cooldown after earning its way back it is not re-paused at once", cooled.leagues.L.state);
  const afterCool = evaluateLeagues(bad.concat(shadow, plays("L", "WLWWLWWLWWLWWLW", now + 26 * H), crash), passed, now + 50 * H + 49 * H);
  ok(afterCool.leagues.L.state === "paused", "after the cooldown a real collapse pauses it again", afterCool.leagues.L.state); }

/* 2. server push: own name, one stable tag, dedupe, coalesced outbox */
{ const cfg = { engine: "tn", name: "🎾 Tennis", subject: "https://example.com/" };
  const one = pushSettledMessage(cfg, [{ st: "win", pk: "Over 22.5", mt: "A vs B" }]);
  ok(one.title.startsWith("🎾 Tennis") && /WIN/.test(one.title), "a single settled push names tennis first", one.title);
  const many = pushSettledMessage(cfg, [{ st: "win", pk: "a" }, { st: "loss", pk: "b" }]);
  ok(many.title.startsWith("🎾 Tennis") && one.tag === many.tag && one.tag === "tn-settled", "settled pushes share one tag so they replace, not stack", [one.tag, many.tag]);
  ok(pushItemOf({ eventId: "e1", marketKey: "tg", side: "OVER", line: 22.5 }, "win", 24).id === "e1|tg|over|22.5", "a settled item carries its identity for dedupe");
  const m = new Map(); let n = 0;
  const B = { get: async (k) => m.has(k) ? { etag: m.get(k).e, text: async () => m.get(k).b } : null,
    put: async (k, v, o) => { const x = m.get(k), c = o && o.onlyIf; if (c && (c.etagMatches && (!x || x.e !== c.etagMatches) || c.etagDoesNotMatch === "*" && x)) return null; m.set(k, { b: String(v), e: "e" + ++n }); return { etag: "e" + n }; } };
  const env = { BRAIN_BUCKET: B };
  await pushSettled(env, cfg, [{ id: "a", st: "win", pk: "Over 22.5", mt: "A vs B" }]); /* no phone yet: waits */
  await pushSettled(env, cfg, [{ id: "a", st: "win", pk: "Over 22.5", mt: "A vs B" }, { id: "b", st: "loss", pk: "Under 20.5", mt: "C vs D" }]);
  const st = JSON.parse(m.get("push-v1/state.json").b);
  ok(st.out.length === 1, "unsent settled news coalesces into one waiting message, not a queue of floods", st.out.length);
  ok(/2 settled/.test(st.out[0].msg.title) && st.out[0].msg.title.startsWith("🎾 Tennis"), "the waiting message is one tennis summary of both, deduped", st.out[0].msg.title); }

/* 3. the page: many picks settling on open = ONE notification, and never again on reopen */
{ const src = fs.readFileSync(new URL("../parts/17-phone-app/02-app-notify.js", import.meta.url), "utf8").split("\n").slice(1).join("\n")
    + fs.readFileSync(new URL("../parts/17-phone-app/02-app-notify-02.js", import.meta.url), "utf8").split("\n").slice(1).join("\n");
  const notes = [], timers = [], ls = new Map();
  const picks = Array.from({ length: 12 }, (_, i) => ({ signature: "s" + i, status: "pending", predictionText: "Over 22.5", homeTeam: "A" + i, awayTeam: "B" + i }));
  const ctx = { console, setTimeout: (f, ms) => { timers.push([f, ms]); return 1; }, setInterval: (f, ms) => { timers.push([f, ms]); return 2; },
    localStorage: { getItem: (k) => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, String(v)) },
    Notification: Object.assign(function (t, o) { notes.push([t, o && o.body]); }, { permission: "granted" }),
    fetch: async () => ({ json: async () => ({ ok: false, error: "off" }) }), AbortController, g_tracker: { picks } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx);
  const watch = timers.find(([, ms]) => ms === 30000)[0];
  watch(); /* baseline: all pending */
  picks.forEach((p, i) => { p.status = i % 3 ? "win" : "loss"; });
  watch(); await new Promise((r) => setTimeout(r, 20));
  ok(notes.length === 1, "12 picks settling on open show one notification, not twelve", notes.length);
  ok(notes[0] && notes[0][0].startsWith("🎾 Tennis") && /12 settled/.test(notes[0][0]), "the one notification names tennis and counts them", notes[0]);
  /* reopen: same picks flip back to pending in a sync, then settle again — already told, stays quiet */
  picks.forEach((p) => { p.status = "pending"; }); watch();
  picks.forEach((p, i) => { p.status = i % 3 ? "win" : "loss"; }); watch(); await new Promise((r) => setTimeout(r, 20));
  ok(notes.length === 1, "the same settlements are never notified twice", notes.length); }

/* 4. background: settlement/learning/push are not starved by the usage cap */
{ const worker = fs.readFileSync(new URL("../worker/tennis-worker.js", import.meta.url), "utf8");
  ok(!/if \(!bg\.ok\) \{[^}]*return;/.test(worker), "the usage cap no longer stops the whole background pass");
  ok(/essentialOnly/.test(worker), "the capped pass still runs settlement, learning and push retry");
  const cfgSrc = fs.readFileSync(new URL("../parts/19-server/01-sporty-route.js", import.meta.url), "utf8");
  ok(/TN_PUSH_CFG = \{ engine: "tn", name: "🎾 Tennis"/.test(cfgSrc), "the server sends as 🎾 Tennis");
  const sw = fs.readFileSync(new URL("../sw-app.js", import.meta.url), "utf8");
  ok(sw.includes('"🎾 Tennis"') && !/showNotification\(String\(d\.title \|\| "TheBetCeo"\)/.test(sw), "the app worker falls back to 🎾 Tennis, never a bare shared name"); }

console.log((fail ? "FAIL" : "PASS") + " notify/flap: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
