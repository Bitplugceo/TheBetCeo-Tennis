import "./no-pin-open.mjs";
/* LOCKED #50: shadow prices deleted; no odds beside a prediction. */
import { BOOKS_PREFIX } from "../worker/books.js"; const W = (await import("../worker/tennis-worker.js")).default;
const now = Date.now(), H = 36e5, M = 6e4, kept = (id, p, o) => JSON.stringify(Object.assign({ v: 1, book: "bangbet", id: String(id), at: now - 12 * M, start: now + 2 * H, home: "Red Lions", away: "Blue Tigers", p }, o));
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d !== undefined ? " | " + JSON.stringify(d).slice(0, 500) : "")); } };
let asked = 0; globalThis.fetch = async () => { asked++; throw new Error("nobody is asked"); };
const mem = () => { const m = new Map(); let n = 0; return { m, get: async (k) => { const o = m.get(k); return o ? { etag: o.etag, uploaded: new Date(), text: async () => o.body } : null; }, put: async (k, b, o) => { const c = m.get(k), i = o && o.onlyIf; if (i && (i.etagDoesNotMatch === "*" && c || i.etagMatches && (!c || c.etag !== i.etagMatches))) return null; m.set(k, { body: String(b), etag: "e" + ++n }); return { etag: "e" + n }; }, delete: async (k) => { for (const x of [].concat(k)) m.delete(x); }, list: async ({ prefix }) => ({ objects: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, uploaded: new Date() })), truncated: false }) }; };
const store = mem(), env = { BRAIN_BUCKET: store }, call = async (body) => { const r = await W.fetch(new Request("https://x/tn/ledger", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}), env, { waitUntil() {} }); return await r.json(); };
store.m.set(BOOKS_PREFIX + "bangbet/9.json", { body: kept(9, { "189|21.5": [1.85, 2.02], "187|-3.5": [1.95, 1.9], "204:1|9.5": [1.72, 2.2] }) });
const m = (k, line, side, o) => Object.assign({ k, line, side, s1: 0.55, push: 0, proj: 1, pick: side + " " + line, d: 1, me: 1, xb: 0 }, o), rec = (o) => Object.assign({ eventId: "sr:match:9", start: now + 2 * H, at: now, build: "b", league: "x", cat: "ATP", players: ["Red Lions", "Blue Tigers"], markets: [m("tg", 21.5, "UNDER"), m("gh", -3.5, "A"), m("ft", 9.5, "OVER"), m("pa", 12.5, "OVER", { paid: 1.75 }), m("sh", 1.5, "B", { shadowPrice: { price: 99 } })], windows: {}, result: null }, o);
const all = () => [...store.m].filter(([k]) => k.includes("ledger/")).flatMap(([, v]) => Object.values(JSON.parse(v.body).rows || {})), of = (k) => all().find((r) => r.eventId === "sr:match:9").markets.find((x) => x.k === k);
const a = await call({ rows: [rec()] }); ok("the match is saved", a.ok && a.stored === 1, a);
ok("no shadow price is looked up or kept", !("shadowPrice" in of("tg")) && !("paid" in of("tg")), of("tg"));
ok("no market gets a price", ["gh","ft","pa","sh"].every((k) => !("shadowPrice" in of(k)) && !("paid" in of(k))));
const g = await call(); ok("no phone gets it", g.rows.length === 1 && !JSON.stringify(g).includes("shadowPrice"), g.rows);
ok("no bookmaker was asked", asked === 0, asked);
console.log(`shadow price tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
