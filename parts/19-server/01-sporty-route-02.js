/* PART of worker/backend.js. */
async function gismoRoute(path, ctx) {
  if (!/^[a-z_]+(\/[A-Za-z0-9:_.-]+)*$/.test(path) || /(^|\/)\.+(\/|$)/.test(path)) return new Response(JSON.stringify({ doc: [{ event: "exception", data: { message: "bad path" } }] }), { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
  const ttl = /^(match_info|match_timeline|match_detailsextended|live)/.test(path) ? 30 : 600;
  const cache = caches.default, ck = new Request("https://tn-gismo-cache.local/" + path);
  let hit = null; try { hit = await cache.match(ck); } catch (_e) { /* without the cache the source is asked */ } if (hit) { const h = new Headers(hit.headers), left = ttl - Math.floor((Date.now() - Number(h.get("X-At"))) / 1000); h.set("Access-Control-Allow-Origin", "*"); h.set("Cache-Control", left > 0 ? "max-age=" + left : "no-store"); /* the browser keeps it only for the time that is left */ return new Response(hit.body, { status: 200, headers: h }); }
  let res; try { res = await fetch(GISMO + path, { headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0", Referer: "https://www.sportybet.com/" } }); } catch (e) { return new Response(JSON.stringify({ doc: [{ event: "exception", data: { message: "fetch failed: " + String(e && e.message || e) } }] }), { status: 502, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }); }
  const text = await res.text();
  const out = new Response(text, { status: res.status, headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "max-age=" + ttl, "X-At": String(Date.now()) } });
  let cacheable = false; if (res.ok) { try { const j = JSON.parse(text); cacheable = !!(j && Array.isArray(j.doc) && j.doc.length && !j.doc.some((d) => d && d.event === "exception")); } catch (_e) {} }
  if (cacheable) { const kept = (async () => cache.put(ck, out.clone()))().catch(() => null); /* the answer is good, also when it can not be kept */ if (ctx && ctx.waitUntil) ctx.waitUntil(kept); else await kept; }
  else out.headers.set("Cache-Control", "no-store"); /* a failed answer is never kept, by the browser neither */
  return out;
}

/* a pick can only be settled when its market is one of ours and its side belongs to that market */
const pickValid = (p) => p && typeof p === "object" && typeof p.signature === "string" && p.signature.length > 0 && p.signature.length <= 300 && typeof p.eventId === "string" && p.eventId.length > 0 && p.eventId.length <= 60 && Number(p.eventDate) > 0 && Number.isFinite(Number(p.eventDate)) && typeof p.marketKey === "string" && (REMOVED_MARKETS.has(p.marketKey) /* counted and dropped further on */ || sideFits(p.marketKey, p.side));
