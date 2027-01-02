/* Design: the lines come from Bangbet, SportyBet is checked at market level only (match-list.js, books.js); no page shows a price. Every SportyBet request goes through one gate (gate.js, Durable Object
   SbGate) and nothing waits for it. Fixtures, live scores, results, stored finals, player history, ratings, picks, booking and the prediction ledger: backend.js. A cron settles picks 24/7.
   Routes (GET, JSON, CORS *): /health build; every route listed in backend.js (/sporty/*, /sr/gismo/*, /tn/*); /lock/v1/check, /lock/v1/unlock (worker/engine-lock.js).
   Secrets: optional TN_ENGINE_PIN. Bindings: BRAIN_BUCKET (R2 bucket thebetceo-tennis on the tennis-only Cloudflare account, keys under tennis/v2/), SB_GATE (Durable Object SbGate). */
import { backendRoute, cronPass, TN_PUSH_CFG } from "./backend.js";
import { linesPage, linesBooks } from "./lines.js"; import { booksLast } from "./books.js";
import { pushRoute, pushRenew, pushRetry } from "./push.js";
import { usageRoute, backgroundAllowed } from "./usage.js";
import { TN_LOCK } from "./lock-instance.js";
export { SbGate } from "./gate.js";

const BUILD = "tn-backend-v2.1.0";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, X-TN-Lock, X-Engine-Proxy-Token" };

function json(body, status, extra) { return new Response(JSON.stringify(body), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, CORS, extra || {}) }); }
/* in a browser only the engines' own pages may read the answers; the public copy of the app stays open to all */
const OWN_PAGE = /^https:\/\/(([a-z0-9-]+\.)?thebetceo-(basketball|ice-hockey|american-football|tennis|baseball|football)\.pages\.dev|bitplugceo\.github\.io)$|^http:\/\/127\.0\.0\.1(:\d+)?$/; /* 127.0.0.1: the hourly robots open the page on their own machine */
export function ownPagesOnly(request, res) {
  const from = request.headers.get("Origin");
  if (!from || res.headers.get("Access-Control-Allow-Origin") !== "*") return res;
  const own = OWN_PAGE.test(from) || from === new URL(request.url).origin;
  const put = (r) => { if (own) r.headers.set("Access-Control-Allow-Origin", from); else r.headers.delete("Access-Control-Allow-Origin"); r.headers.append("Vary", "Origin"); return r; };
  try { return put(res); } catch (_e) { return put(new Response(res.body, res)); } /* an answer of another server can not be changed itself */
}
export default {
  async fetch(request, env, ctx) { const res = await engine.fetch(request, env, ctx); return new URL(request.url).pathname.startsWith("/app-mirror/") ? res : ownPagesOnly(request, res); },
  scheduled: (event, env, ctx) => engine.scheduled(event, env, ctx),
};
const engine = {
  async fetch(request, env, ctx) {
    { const _mu = new URL(request.url); if (_mu.pathname.startsWith("/app-mirror/")) return await appMirrorRoute(request, _mu, "/TheBetCeo-Tennis/", "/Tennis/"); }
    let url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method !== "GET" && request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
    try {
      const lr = await TN_LOCK.route(request, env, url); if (lr) return lr;
      const rn = await pushRenew(request, url, env); if (rn) return rn; /* a phone with a new address: tells it with the app closed, proves itself with its old one */
      const g = await TN_LOCK.gate(request, env, url); if (g.response) return g.response; request = g.request; url = g.url;
      { const pr = await pushRoute(request, url, env, TN_PUSH_CFG); if (pr) return pr; }
      const b = await backendRoute(request, url, env, ctx, json); if (b) return b;
      if (request.method !== "GET") return json({ ok: false, error: "method_not_allowed" }, 405);
      if (url.pathname === "/usage/v1") return await usageRoute(env, json);
      if (url.pathname === "/health") return json({ ok: true, build: BUILD, store: !!(env && env.BRAIN_BUCKET), locked: TN_LOCK.configured(env) });
      return json({ ok: false, error: "not_found" }, 404);
    } catch (e) {
      return json({ ok: false, error: "worker_exception", detail: String(e && e.message || e) }, 500);
    }
  },
  async scheduled(event, env, ctx) {
    /* Design: Bangbet is read (worker/books.js) after everything else of this run */
    const last = booksLast(ctx); ctx = last.ctx;
    const bg = await backgroundAllowed(env).catch(() => ({ ok: true }));
    /* the usage cap rests only the heavy reading (snapshot, books, evidence): settlement, learning and owed notifications run with the app closed whatever the count says */
    if (!bg.ok) console.log("background heavy work paused: account used " + bg.used + " of the " + bg.cap + " background share today; settlement, learning and notifications still run");
    ctx.waitUntil(pushRetry(env, TN_PUSH_CFG).then((r) => { if (r) console.log("push again", JSON.stringify(r)); }));
    ctx.waitUntil(cronPass(env, ctx, { essentialOnly: !bg.ok, onPage: (page) => linesPage(env.BRAIN_BUCKET, page) }).catch((e) => console.log("tennis cron failed", String(e && e.message || e))));
    if (bg.ok) try { /* the line recorder puts away what they answer */ const at = Date.now(); last.run(env.BRAIN_BUCKET, at, (got) => linesBooks(env.BRAIN_BUCKET, got, at)); } catch (_b) {}
  },
};

/* Design: The page is also served by this worker, so the Home Screen app updates without a VPN. */
const APP_MIRROR_ORIGIN = "https://bitplugceo.github.io";
const APP_MIRROR_TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", css: "text/css; charset=utf-8" };
/* Design: GitHub sends no visitor on from the page address of a renamed repository. An app that was put on the home screen under the old name gets its new versions here, from the new
   address; before is the old one, asked only while the new one does not have the file. */
async function appMirrorRoute(request, url, repoPath, before) {
  if (!url.pathname.startsWith("/app-mirror/")) return null;
  const H = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", "X-App-Mirror": "1" };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({ "Access-Control-Allow-Methods": "GET", "Access-Control-Allow-Headers": "*" }, H) });
  if (request.method !== "GET") return new Response("method not allowed", { status: 405, headers: H });
  let rel = ""; try { rel = decodeURIComponent(url.pathname.slice("/app-mirror/".length)); } catch (_d) { return new Response("bad path", { status: 400, headers: H }); }
  if (!/^[A-Za-z0-9._\/-]{0,200}$/.test(rel) || rel.indexOf("..") >= 0 || rel.indexOf("//") >= 0) return new Response("bad path", { status: 400, headers: H });
  const file = rel === "" || rel.endsWith("/") ? rel + "index.html" : rel;
  const ext = (/\.([a-z0-9]+)$/i.exec(file) || [])[1] || "";
  if (!Object.prototype.hasOwnProperty.call(APP_MIRROR_TYPES, ext.toLowerCase())) return new Response("not served", { status: 404, headers: H });
  let r;
  const get = (from) => fetch(APP_MIRROR_ORIGIN + from + file, { signal: AbortSignal.timeout(15000), cf: { cacheTtl: 20, cacheEverything: true } });
  try { r = await get(repoPath).catch((x) => { if (before) return null; throw x; }); if (before && (!r || !r.ok)) { const old = await get(before).catch(() => null); if (old && old.ok || !r) r = old; } if (!r) throw new Error("no answer"); /* any trouble at the new address asks the old one */ }
  catch (_e) { return new Response("github unreachable", { status: 502, headers: H }); }
  if (!r.ok) return new Response("github " + r.status, { status: r.status === 404 ? 404 : 502, headers: H });
  const tag = String(r.headers.get("ETag") || "").replace(/^W\//, "");
  if (tag && url.searchParams.get("have") === tag) { try { await r.body.cancel(); } catch (_c) {} return new Response(null, { status: 204, headers: H }); }
  H["X-App-Tag"] = tag; H["Access-Control-Expose-Headers"] = "X-App-Tag";
  return new Response(r.body, { status: 200, headers: Object.assign({ "Content-Type": APP_MIRROR_TYPES[ext.toLowerCase()] }, H) });
}
