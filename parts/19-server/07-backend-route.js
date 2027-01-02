/* PART of worker/backend.js. */

export function cleanFatigue(f) {
  if (!f || typeof f !== "object") return null; const one = (x) => (x && Number.isFinite(x.b) && Number.isFinite(x.se) && x.se >= 0 ? { b: x.b, se: x.se, use: x.use === true } : null);
  return { n: Number(f.n) > 0 && Number.isFinite(Number(f.n)) ? Number(f.n) : 0, g: one(f.g), m: one(f.m) };
}

async function derived(env) { return (await getJson(env, "derived.json", null)).value; }

const BODY_MAX_BYTES = 8 * 1024 * 1024;
async function cappedBody(request, max = BODY_MAX_BYTES) { /* read no more than the cap: a body past it is refused while it arrives, not after it is all held */
  const reader = request.body && request.body.getReader ? request.body.getReader() : null; if (!reader) return request;
  const chunks = []; let total = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; total += value.byteLength; if (total > max) { try { await reader.cancel(); } catch (_e) {} return null; } chunks.push(value); }
  const buf = new Uint8Array(total); let off = 0; chunks.forEach((c) => { buf.set(c, off); off += c.byteLength; });
  return new Request(request.url, { method: request.method, headers: request.headers, body: buf });
}
export async function backendRoute(request, url, env, ctx, json) {
  const p = url.pathname;
  if (p.startsWith("/sporty/")) { if (request.method !== "GET" && p !== "/sporty/book") return json({ ok: false, error: "method_not_allowed" }, 405); return sportyRoute(p.slice(8), request, url, env, ctx, json); }
  if (p.startsWith("/sr/gismo/")) return gismoRoute(p.slice(10), ctx);
  if ((p === "/tn/picks" || p === "/tn/ledger" || p === "/tn/fast" || p === "/tn/pool") && request.method === "POST" && !(await writeAllowed(request, env))) return json({ ok: false, error: "locked", message: "PIN required" }, 401);
  if ((p === "/tn/picks" || p === "/tn/ledger" || p === "/tn/fast") && request.method === "POST") { request = await cappedBody(request); if (!request) return json({ ok: false, error: "too_large" }, 413); }
  if (p === "/tn/picks") return picksRoute(request, url, env, json);
  if (p === "/tn/ledger") return ledgerRoute(request, url, env, json);
  if (p === "/tn/predictions") return predictionsRoute(env, json);
  if (p === "/tn/evidence") return evidenceReportRoute(env, url, json); /* Batch 2 counts-only coverage report */
  if (p === "/tn/weather") return weatherRoute(env, url, json); /* Batch 5 MET Norway, cached/budgeted */
  if (p === "/tn/league-release") { /* manual Release (owner, all engines): PIN write, persists server-side */ if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405); if (!hasStore(env)) return json({ ok: false, error: "no_store" }, 503); if (!(await writeAllowed(request, env))) return json({ ok: false, error: "locked", message: "PIN required" }, 401); let body = null; try { body = await request.json(); } catch (_e) {} const kept = await getJson(env, TRUST_KEY, null); if (kept.unreadable) return json({ ok: false, error: "store_corrupt" }, 503); const next = releaseLeague(kept.value, body && body.league, Date.now()); if (!next) return json({ ok: false, error: "not_paused" }, 404); await putJson(env, TRUST_KEY, next); return json(Object.assign({ ok: true, released: String(body.league) }, next)); }
  if (p === "/tn/league-trust") return hasStore(env) ? json(Object.assign({}, await leagueTrustGet(env), { edges: await edgeLearnGet(env) /* both or none */ })) : json({ ok: false, error: "no_store" }, 503);
  if (p === "/tn/min-edge") return hasStore(env) ? json(await edgeLearnGet(env)) : json({ ok: false, error: "no_store" }, 503);
  if (p === "/tn/fast") return fastRoute(request, url, env, json);
  if (p === "/tn/pool") return poolRoute(request, url, env, json);
  if (p === "/tn/serve") {
    if (!hasStore(env)) return json({ ok: false, error: "no_store" }, 503);
    const ids = String(url.searchParams.get("ids") || "").split(",").map((x) => { const [id, t] = x.split("@"); return { id: String(id || "").replace(/^sr:match:/, ""), t: Number(t) }; }).filter((x) => /^\d{1,12}$/.test(x.id) && x.t > 0).slice(0, 40);
    const fq = String(url.searchParams.get("fixture") || "").split("@"), fixture = /^(sr:match:)?\d{1,12}$/.test(fq[0] || "") && Number(fq[1]) > 0 ? { id: fq[0].replace(/^sr:match:/, ""), t: Number(fq[1]) } : null;
    if (!ids.length && !fixture) return json({ ok: false, error: "ids_required" }, 400);
    return json(Object.assign({ ok: true }, await serveStats(env, ids, { fixture })));
  }
  if (p === "/tn/health") {
    const meta = hasStore(env) ? asObject((await getJson(env, "meta.json", {})).value) : {};
    const snap = await loadSnapshot(env); let gate = null; try { gate = await gateStatus(env); } catch (e) { gate = { error: String(e && e.message || e) }; }
    const SP = snap && snap.sporty || snap || {}, snapInfo = snap ? { at: snap.at, ageMs: Date.now() - snap.at, sportyAt: snap.sportyAt || null, provider: snap.provider || null, n: snap.n, withLines: snap.withLines || 0, pages: SP.pages, totalNum: SP.totalNum, partial: !!SP.partial, nPages: SP.nPages || null, pageSize: SP.pageSize || null, next: SP.next || null, newestAt: SP.newestAt || null, skipped: snap.skipped, issues: (snap.issues || []).length } : null;
    const books = hasStore(env) ? booksHealth(await booksMeta(env), Date.now()) : [];
    return json({ ok: true, store: hasStore(env), books, locked: TN_LOCK.configured(env), gateMode: gateMode(env), gate, snapshot: snapInfo, lastPass: meta.lastPass || null, lastJob: (meta.lastLog && meta.lastLog.job) || null, listPageSize: meta.snapSize || null, lastSnapshot: meta.lastSnapshot || null, lastSnapshotErr: meta.lastSnapshotErr || null, lastCollect: meta.lastCollect || null, lastCollectErr: meta.lastCollectErr || null, lastSettle: meta.lastSettle || null, derivedAt: meta.derivedAt || null, lastLog: meta.lastLog || null });
  }
  if (p === "/tn/cats") {
    const pc = hasStore(env) ? (await getJson(env, "pool-cats.json", null)).value : null;
    const good = (v) => !!v && Number.isFinite(v.n) && v.n >= CATS_MIN_N, some = (x) => !!x && !!x.cats && Object.values(x.cats).some(good), own = some(pc) || !hasStore(env) ? null : await derived(env), d = some(pc) || !some(own) && pc ? pc : own; const cats = {}; /* the pool leads only when at least one kind of tournament has enough matches in it */
    Object.entries((d && d.cats) || {}).forEach(([k, v]) => { if (good(v)) cats[k] = v; });
    return json({ ok: true, at: d && d.at || null, minN: CATS_MIN_N, cats, held: Object.keys((d && d.cats) || {}).length - Object.keys(cats).length, source: d === pc ? "Sportradar pool" : "worker finals" });
  }
  if (p === "/tn/form") {
    /* Design: the player ratings of the day (tools/ratings-job.mjs), handed on as they are stored: packed, so it costs the server nothing */
    if (request.method !== "GET") return json({ ok: false, error: "method_not_allowed" }, 405);
    /* ?brain=1: how far the private brain is with its own test, totals only */
    if (url.searchParams.get("brain") === "1") { const b = hasStore(env) ? await env.BRAIN_BUCKET.get("brain/v1/tennis/status.json") : null; return b ? new Response(b.body, { headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json", "Cache-Control": "private, max-age=300" } }) : json({ ok: false, error: "no_status_yet" }, 404); }
    const o = hasStore(env) ? await env.BRAIN_BUCKET.get(PREFIX + "form.json.gz") : null; if (!o) return json({ ok: false, error: "no_ratings_yet" }, 404);
    const plain = url.searchParams.get("plain") === "1"; return new Response(plain ? o.body.pipeThrough(new DecompressionStream("gzip")) : o.body, { headers: { "Access-Control-Allow-Origin": "*", "Content-Type": plain ? "application/json" : "application/gzip", "Cache-Control": "private, max-age=3600" } });
  }
  if (p === "/tn/ratings") {
    const names = String(url.searchParams.get("names") || "").split("|").map((x) => x.trim()).slice(0, 20);
    const ids = String(url.searchParams.get("ids") || "").split("|").map((x) => x.trim()).slice(0, 20);
    const d = hasStore(env) ? await derived(env) : null; const rows = {}, elo = {}, eloS = {}, shards = new Map(); let fromPool = 0; const fin = {}, finElo = {};
    const pm = hasStore(env) ? (await getJson(env, "pool-meta.json", null)).value : null;
    const shard = async (k) => { const n = shardOf(k); if (!shards.has(n)) shards.set(n, hasStore(env) ? (await getJson(env, "ratings/" + (pm && pm.gen ? pm.gen + "/" : "") + n + ".json", null)).value : null); return shards.get(n); };
    for (let i = 0; i < names.length; i++) {
      const nm = names[i]; if (!nm) continue;
      let k = null; if (pm && ids[i]) { const sh = await shard("id:" + ids[i]); k = sh && sh.id && sh.id["id:" + ids[i]] || null; }
      k = k || nameKey(nm); let sh = pm ? await shard(k) : null; if (sh && !(sh.r && sh.r[k]) && k !== nameKey(nm)) { const own = await shard(nameKey(nm)); if (own && own.r && own.r[nameKey(nm)]) { k = nameKey(nm); sh = own; } } /* the number points to a name without a rating: the name itself */
      if (sh && sh.r && sh.r[k]) { rows[nm] = sh.r[k]; if (sh.e && sh.e[k]) elo[nm] = sh.e[k]; if (sh.s && sh.s[k]) eloS[nm] = sh.s[k]; fromPool++; }
      const byId = ids[i] && d && d.ids && d.ids[ids[i]]; const k2 = byId && d.ratings && d.ratings[byId] ? byId : nameKey(nm); if (d && d.ratings && d.ratings[k2]) fin[nm] = d.ratings[k2]; if (d && d.elo && d.elo[k2]) finElo[nm] = d.elo[k2];
    }
    /* one player is not in the pool, but the stored matches know them all: then all numbers come from there. Numbers of two sources never stand beside each other */
    const real = names.filter(Boolean); if (fromPool && real.some((nm) => !(nm in rows)) && real.every((nm) => nm in fin)) { [rows, elo, eloS].forEach((o) => Object.keys(o).forEach((k) => { delete o[k]; })); fromPool = 0; }
    if (!fromPool) { Object.assign(rows, fin); Object.assign(elo, finElo); }
    return json({ ok: true, at: (fromPool || !d ? pm && pm.at : d.at) || null, rows, elo, eloS, fatigue: (fromPool && pm && pm.fatigue) || null, /* the numbers beside the ratings belong to the source of the ratings */ basis: fromPool ? "opponent-adjusted game-share log-odds from the Sportradar pool (365 days)" : "opponent-adjusted game-share log-odds from stored SportyBet finals", window: pm && (fromPool || !d) ? { matches: pm.matches, from: pm.from, players: pm.players } : d ? { days: d.days, from: d.from, matches: d.matches } : null });
  }
  if (p === "/tn/history") {
    const name = String(url.searchParams.get("name") || "").trim(), id = String(url.searchParams.get("id") || "").trim();
    if (!name && !id) return json({ ok: false, error: "name_required" }, 400);
    if (!hasStore(env)) return json({ ok: true, rows: [] });
    if (id) { const k = "id:" + id; const { value } = await getJson(env, "players/" + shardOf(k) + ".json", { p: {} }); const rows = (value.p && value.p[k]) || []; if (rows.length || !name) return json({ ok: true, by: "id", rows }); }
    const k = nameKey(name); const { value } = await getJson(env, "players/" + shardOf(k) + ".json", { p: {} });
    return json({ ok: true, by: "name", rows: (value.p && value.p[k]) || [] });
  }
  if (p === "/tn/cron" && request.method === "POST") {
    if (!(await writeAllowed(request, env))) return json({ ok: false, error: "locked" }, 401);
    const meta = hasStore(env) ? asObject((await getJson(env, "meta.json", {})).value) : {};
    if (meta.lastPass && Date.now() - meta.lastPass < 2 * 60e3) return json({ ok: false, error: "too_soon", lastPass: meta.lastPass }, 429);
    return json(await cronPass(env, ctx));
  }
  return null;
}
