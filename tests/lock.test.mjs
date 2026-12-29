import "./no-pin-open.mjs";
/* LOCKED NOTE #1138 (LOCKED #1138): issue 680, LOCKED NOTE #1140 (LOCKED #1140): issue 794, LOCKED NOTE #1142 (LOCKED #1142): issue 919, LOCKED NOTE #1146 (LOCKED #1146): issue 1157, LOCKED NOTE #1148 (LOCKED #1148): issue 1287, LOCKED NOTE #1154 (LOCKED #1154): issue 1726, LOCKED NOTE #1160 (LOCKED #1160): issue 1855, LOCKED NOTE #1165 (LOCKED #1165): issue 2046, LOCKED NOTE #1166 (LOCKED #1166): issue 2047, LOCKED NOTE #1168 (LOCKED #1168): issue 2191, LOCKED NOTE #1173 (LOCKED #1173): issue 2315, LOCKED NOTE #1177 (LOCKED #1177): issue 2468, LOCKED NOTE #1178 (LOCKED #1178): issue 2469. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #1891 (LOCKED #1891): issue 236. Fixed for good, see LOCKED-NOTES.md. */
/* ENGINE-LOCK-V3 tests: atomic wrong-PIN counter (SbGate /lock-try) and the token key secret, each with its fallback
   while the binding or the secret is missing. Synthetic PIN and a random key only; nothing is sent anywhere.
   node tests/lock.test.mjs */
import crypto from "node:crypto";
import { createEngineLock } from "../worker/engine-lock.js";
import { SbGate } from "../worker/gate.js";

let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.log("FAIL: " + name); } };
let clock = 1766000000000; const realNow = Date.now; Date.now = () => clock;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mem = new Map();
const storage = { async get(k) { await sleep(3); return mem.get(k); }, async put(k, v) { await sleep(3); mem.set(k, v); }, async delete(k) { await sleep(3); mem.delete(k); } };
const gate = new SbGate({ storage }, {});
let chain = Promise.resolve(); /* one call at a time, as one Durable Object's input gate */
const stub = { fetch: (u, init) => { const p = chain.then(() => gate.fetch(new Request(u, init))); chain = p.catch(() => {}); return p; } };
/* a fake R2 bucket whose get/put interleave, as R2 does between requests */
const r2mem = new Map();
const bucket = { async get(k) { await sleep(3); return r2mem.has(k) ? { text: async () => r2mem.get(k) } : null; }, async put(k, v) { await sleep(3); r2mem.set(k, v); }, async delete(k) { await sleep(3); r2mem.delete(k); } };

const PIN = "7305", KEY = crypto.randomBytes(32).toString("hex");
const call = async (lock, env, p, init) => { const u = new URL("https://w.example" + p); const r = await lock.route(new Request(u, init), env, u); return { status: r.status, body: await r.json() }; };
const unlock = (lock, env, pin) => call(lock, env, "/lock/v1/unlock", { method: "POST", body: JSON.stringify({ pin }), headers: { "CF-Connecting-IP": "203.0.113.7" } });
const check = (lock, env, tok) => call(lock, env, "/lock/v1/check?token=" + encodeURIComponent(tok), { method: "GET" });
const wrong = (i) => String(1000 + i).padStart(4, "0");
const offline = (tok) => { const m = /^v3\.(\d+)\.([0-9a-f]{64})$/.exec(tok); for (let i = 0; i < 10000; i++) { const p = String(i).padStart(4, "0"); if (crypto.createHmac("sha256", p + "|tn-lock-v3").update("v3." + m[1]).digest("hex") === m[2]) return p; } return null; };

/* 1. counter bound and key secret set */
const env = { TN_ENGINE_PIN: PIN, TN_LOCK_KEY: KEY };
const L = createEngineLock({ pinVars: ["TN_ENGINE_PIN"], salt: "tn", keyVar: "TN_LOCK_KEY", tries: () => stub, bucket: () => bucket });
let res = await Promise.all(Array.from({ length: 12 }, (_, i) => unlock(L, env, wrong(i))));
ok("parallel wrong PINs cannot skip the counter: 4 free tries + 1, then 429", res.filter((r) => r.status === 403).length === 5 && res.filter((r) => r.status === 429).length === 7);
let r = await unlock(L, env, PIN); ok("right PIN during the wait is refused", r.status === 429);
clock += 3600e3 + 1000; r = await unlock(L, env, PIN);
ok("right PIN after the wait gives a token and clears the counter", r.status === 200 && !!r.body.token && mem.size === 0);
const tok = r.body.token;
ok("fresh token is valid", (await check(L, env, tok)).body.valid === true);
ok("with the key secret a token does not give the PIN away offline", offline(tok) === null);
ok("a PIN change signs the token out", (await check(L, Object.assign({}, env, { TN_ENGINE_PIN: "6150" }), tok)).body.valid === false);
ok("a key change signs the token out", (await check(L, Object.assign({}, env, { TN_LOCK_KEY: crypto.randomBytes(32).toString("hex") }), tok)).body.valid === false);
ok("the R2 counter is not used while the Durable Object counter answers", r2mem.size === 0);

/* 2. a lock with no key secret and no key store (local only): the PIN-only key */
const envNoKey = { TN_ENGINE_PIN: PIN };
r = await unlock(L, envNoKey, PIN);
ok("without TN_LOCK_KEY unlock still works", r.status === 200 && !!r.body.token);
ok("without TN_LOCK_KEY the token is valid", (await check(L, envNoKey, r.body.token)).body.valid === true);
ok("a short key is not used (PIN-only key until a real secret is set)", (await check(L, Object.assign({}, envNoKey, { TN_LOCK_KEY: "short" }), r.body.token)).body.valid === true);
ok("a token made without the key is refused once the key is set", (await check(L, env, r.body.token)).body.valid === false);

/* 2b. no key secret, key store bound (the deployed worker): a random key made once in the Durable Object (audit Issue 6) */
const LK = createEngineLock({ pinVars: ["TN_ENGINE_PIN"], salt: "tn", keyVar: "TN_LOCK_KEY", tries: () => stub, keyStore: () => stub, bucket: () => bucket });
r = await unlock(LK, envNoKey, PIN);
ok("key store: unlock works without TN_LOCK_KEY", r.status === 200 && !!r.body.token);
const tokK = r.body.token;
ok("key store: the token is valid", (await check(LK, envNoKey, tokK)).body.valid === true);
ok("key store: the token does not give the PIN away offline", offline(tokK) === null);
ok("key store: the key is kept in the Durable Object", /^[0-9a-f]{64}$/.test(String(mem.get("lock-key"))));
const LK2 = createEngineLock({ pinVars: ["TN_ENGINE_PIN"], salt: "tn", keyVar: "TN_LOCK_KEY", keyStore: () => stub });
ok("key store: another worker copy accepts the same token", (await check(LK2, envNoKey, tokK)).body.valid === true);
ok("key store: a PIN change signs the token out", (await check(LK2, { TN_ENGINE_PIN: "6150" }, tokK)).body.valid === false);
const keyBefore = mem.get("lock-key"); await Promise.all([1, 2, 3].map(() => stub.fetch("https://gate/lock-key", { method: "POST" })));
ok("key store: the key is made once and never replaced", mem.get("lock-key") === keyBefore);
const LKdown = createEngineLock({ pinVars: ["TN_ENGINE_PIN"], salt: "tn", keyVar: "TN_LOCK_KEY", keyStore: () => ({ fetch: async () => { throw new Error("down"); } }), bucket: () => bucket });
r = await unlock(LKdown, envNoKey, PIN);
ok("key store unreachable: unlock fails closed (503), never a PIN-only token", r.status === 503 && r.body.error === "lock_key_unavailable");
ok("key store unreachable: no token is valid", (await check(LKdown, envNoKey, tokK)).body.valid === false);
mem.delete("lock-key");

/* 3. fallback: no Durable Object counter -> the R2 counter as before */
clock += 3600e3 * 2; mem.clear();
const L2 = createEngineLock({ pinVars: ["TN_ENGINE_PIN"], salt: "tn", keyVar: "TN_LOCK_KEY", bucket: () => bucket });
for (let i = 0; i < 5; i++) r = await unlock(L2, env, wrong(i));
ok("without the counter binding wrong PINs are still counted in R2", r.status === 403 && r.body.triesLeft === 0 && r2mem.size === 2 && r2mem.has("lock/v1/fails/all")) /* this caller, and all callers together */;
r = await unlock(L2, env, wrong(9)); ok("without the counter binding the R2 back-off still applies", r.status === 429);
clock += 3600e3 + 1000; r = await unlock(L2, env, PIN);
ok("without the counter binding the right PIN still unlocks and clears R2", r.status === 200 && [...r2mem.keys()].join() === "lock/v1/fails/all");
/* a counter that throws falls back to R2 instead of failing the unlock */
const L3 = createEngineLock({ pinVars: ["TN_ENGINE_PIN"], salt: "tn", keyVar: "TN_LOCK_KEY", tries: () => ({ fetch: async () => { throw new Error("down"); } }), bucket: () => bucket });
r = await unlock(L3, env, PIN); ok("a failing counter falls back to R2 and the right PIN unlocks", r.status === 200);

/* 4. the lock instance binds the counter and the key */
const { TN_LOCK } = await import("../worker/lock-instance.js");
r = await unlock(TN_LOCK, { TN_ENGINE_PIN: PIN, TN_LOCK_KEY: KEY, SB_GATE: { idFromName: (n) => n, get: () => stub } }, PIN);
ok("TN_LOCK unlocks through the SB_GATE counter", r.status === 200);
ok("TN_LOCK keys tokens with TN_LOCK_KEY", offline(r.body.token) === null);
r = await unlock(TN_LOCK, { TN_ENGINE_PIN: PIN, SB_GATE: { idFromName: (n) => n, get: () => stub } }, PIN);
ok("TN_LOCK without TN_LOCK_KEY keys tokens with the Durable Object key", r.status === 200 && offline(r.body.token) === null);

Date.now = realNow;
/* weak tests of the list, part 4 */
{ const { createEngineLock: mk } = await import("../worker/engine-lock.js"), C = await import("node:crypto"), say = (n, c, x) => ok(n + (c || x === undefined ? "" : " " + JSON.stringify(x)), c), str = JSON.stringify, real = Date.now, PIN = "7305"; let now = 1766000000000; Date.now = () => now;
  const box = (slow) => { const m = new Map(); let n = 0; return { m, async get(k) { const o = m.get(k); await (slow ? new Promise((d) => setTimeout(d, slow)) : 0); return o ? { etag: o.etag, text: async () => o.v } : null; }, async put(k, v, o) { await 0; const c = o && o.onlyIf, have = m.get(k); if (c && (c.etagDoesNotMatch === "*" ? !!have : c.etagMatches !== (have && have.etag))) return null; m.set(k, { v: String(v), etag: "e" + ++n }); return {}; }, async delete(k) { m.delete(k); } }; };
  const KEY = "a1".repeat(32), E = { X_PIN: PIN, X_KEY: KEY }, make = (o, B = box()) => { const L = mk(Object.assign({ pinVars: ["X_PIN"], salt: "aa", keyVar: "X_KEY", bucket: () => B }, o)); return { L, B, ask: async (p, init, env = E) => { const u = new URL("https://w.example" + p), r = await L.route(new Request(u, init), env, u); return r && { status: r.status, h: r.headers, b: await r.json() }; } }; };
  const un = (a, pin, ip, env) => a.ask("/lock/v1/unlock", { method: "POST", body: str({ pin }), headers: { "CF-Connecting-IP": ip || "203.0.113.7" } }, env), chk = async (a, tok, env) => (await a.ask("/lock/v1/check?token=" + encodeURIComponent(tok), {}, env)).b;
  try { const a = make(), down = make({ tries: () => ({ fetch: async () => { throw new Error("down"); } }) }), left = [], left2 = []; let r; for (let i = 0; i < 5; i++) { r = await un(a, "100" + i); left.push([r.status, r.b.triesLeft]); r = await un(down, "100" + i); left2.push([r.status, r.b.triesLeft]); }
    say("#794 the tries left are counted down", str(left) === "[[403,4],[403,3],[403,2],[403,1],[403,0]]", left); say("#680 also when the counter is down, wrong PINs are counted", str(left2) === str(left) && (await un(down, PIN)).status === 429, left2); say("#794 the first wait is 30 seconds, and says so", r.b.retryInMs === 30e3, r.b);
    const w1 = await un(a, PIN), other = await un(a, PIN, "198.51.100.9"); say("#1157 another caller is not shut out by the wrong PINs of the first", w1.status === 429 && other.status === 200, [w1.status, other.status]); now += 29e3; const w2 = await un(a, PIN); now += 2e3; const w3 = await un(a, PIN); say("#794 a second before the end it is still shut, then it opens", w1.b.retryInMs === 30e3 && w2.status === 429 && w2.b.retryInMs === 1e3 && w3.status === 200, [w1.b, w2.b, w3.status]);
    const good = w3.b, tok = good.token, t0 = now; say("#919 the unlock holds for 12 hours", good.exp === t0 + 12 * 36e5 && (await chk(a, tok)).valid === true, good.exp - t0); now = t0 + 12 * 36e5 - 1; const last = (await chk(a, tok)).valid; now = t0 + 12 * 36e5 + 1; say("#236 #919 and not longer", last === true && (await chk(a, tok)).valid === false); now = t0;
    say("#2046 a token with one other character is refused", (await Promise.all([3, 8, 30, 63].map((i) => { const at = tok.lastIndexOf(".") + 1 + i; return chk(a, tok.slice(0, at) + (tok[at] === "0" ? "1" : "0") + tok.slice(at + 1)); }))).every((x) => x.valid === false) && (await chk(a, tok.replace(/^v3\.(\d+)/, (_, n) => "v3." + (Number(n) + 1)))).valid === false && (await chk(a, "")).valid === false);
    say("#1855 an unlock of one engine opens no other engine", (await chk(make({ salt: "bb" }, a.B), tok)).valid === false && (await chk(make({}, a.B), tok)).valid === true);
    const p = make({}, box(4)); r = await Promise.all(Array.from({ length: 12 }, (_, i) => un(p, String(2000 + i)))); say("#1726 twelve wrong PINs at the same moment: five are looked at, no more", r.filter((x) => x.status === 403).length <= 5 && r.filter((x) => x.status === 429).length >= 7, r.map((x) => x.status));
    const S0 = (await a.ask("/lock/v1/check", {}, {})).b, N = (await un(a, PIN, "", {})), g = await a.ask("/lock/v1/unlock", {}), q = await a.ask("/lock/v1/other", {}), z = make(), j = await z.ask("/lock/v1/unlock", { method: "POST", body: "no json" }); say("#2191 no PIN on the server, a wrong way to ask, an unknown address, a body that is no JSON", str(S0) === '{"ok":true,"configured":false}' && str(N.b) === '{"ok":false,"configured":false}' && g.status === 404 && q.status === 404 && j.status === 403 && j.b.wrong === true && j.b.triesLeft === 4 && await a.L.route(new Request("https://w.example/x"), E, new URL("https://w.example/x")) === null, [S0, N.b, g.status, q.status, j]);
    say("#2315 every answer says ok and configured", str(await chk(a, tok)) === '{"ok":true,"configured":true,"valid":true}' && good.ok === true && good.configured === true && j.b.ok === false && j.b.configured === true && w1.b.ok === false && w1.b.locked === true && w1.b.configured === true, [good, j.b, w1.b]);
    for (const x of [await a.ask("/lock/v1/check?token=" + tok, {}), await un(a, PIN)]) say("#2468 an answer of the lock is never kept, and is JSON", x.h.get("cache-control") === "no-store" && /json/.test(x.h.get("content-type")), [...x.h]);
    const K32 = "k".repeat(32), Ek = { X_PIN: PIN, X_KEY: K32 }, k = make(), kt = (await un(k, PIN, "", Ek)).b.token, exp = kt.split(".")[1], byPin = "v3." + exp + "." + C.createHmac("sha256", PIN + "|aa-lock-v3").update("v3." + exp).digest("hex"); say("#2047 a secret of exactly 32 characters is used", kt !== byPin && (await chk(k, byPin, Ek)).valid === false && (await chk(k, kt, Ek)).valid === true);
    const store = (key) => make({ keyStore: () => ({ fetch: async () => new Response(str({ key })) }) }), one = await un(store("x"), PIN, "", { X_PIN: PIN }), full = await un(store("b".repeat(64)), PIN, "", { X_PIN: PIN }); say("#2469 a stored secret that is none is not used: the lock stays shut", one.status === 503 && one.b.error === "lock_key_unavailable" && !one.b.token && full.status === 200, [one, full.status]);
    { const names = [], { TN_LOCK } = await import("../worker/lock-instance.js"), u = new URL("https://w.example/lock/v1/unlock"); await TN_LOCK.route(new Request(u, { method: "POST", body: str({ pin: "1111" }) }), { TN_ENGINE_PIN: PIN, SB_GATE: { idFromName: (n) => { names.push(n); return n; }, get: () => ({ fetch: async () => new Response('{"allow":true,"n":1,"until":0}') }) } }, u); say("#1287 the PIN has a counter of its own", names.length > 0 && names.every((n) => n === "lock"), names); }
  } finally { Date.now = real; } }
console.log(`lock tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
