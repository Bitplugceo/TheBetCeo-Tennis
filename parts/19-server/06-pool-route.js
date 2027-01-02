/* PART of worker/backend.js. */
/* the list the app reads is written anew in every pass (match-list.js), whatever SportyBet does. memo: what was read of the bookmakers' kept copies in this pass */
export async function serveStep(env, meta, snap, now, memo) {
  const age = snapshotAgeMs(snap, now), out = { snapshotAgeMin: Number.isFinite(age) ? Math.round(age / 60e3) : null }, served = await servedList(env.BRAIN_BUCKET, snap, now, memo);
  if (!served) return Object.assign(out, { served: "nothing yet" });
  const text = JSON.stringify(served); await env.BRAIN_BUCKET.put(PREFIX + SERVED_KEY, text, { httpMetadata: { contentType: "application/json" } }); await edgePutText("snapshot", text, 300);
  meta.served = { at: now, n: served.n, withLines: served.withLines };
  return Object.assign(out, { served: served.n, withLines: served.withLines, _snap: served });
}

/* one pass at a time: a second one that starts meanwhile leaves again. A pass that broke off holds the place for eight minutes at most */
export async function cronPass(env, ctx, cb) {
  if (!hasStore(env)) return { ok: false, error: "no_store" };
  const CLAIM = "cron-claim.json", now = Date.now(), id = now.toString(36) + Math.random().toString(36).slice(2), got = await update(env, CLAIM, { at: 0 }, (v) => (now - Number(v.at) < 8 * 60e3 && Number(v.at) <= now + 60e3 ? false : { at: now, id }));
  if (got.id !== id) return { ok: false, error: "already_running" };
  try { return await onePass(env, ctx, cb); } finally { await update(env, CLAIM, { at: 0 }, (v) => (v.id === id ? { at: 0, id: "" } : false)).catch(() => {}); }
}
async function onePass(env, ctx, cb) {
  const meta = asObject((await getJson(env, "meta.json", {})).value); const now = Date.now(); const log = {};
  const snap = (await getJson(env, SNAPSHOT_KEY, null)).value;
  let gs = null; try { gs = await gateStatus(env); } catch (_e) { gs = null; }
  const waitUntil = gs ? Math.max(Number(gs.pausedUntil) || 0, Number(gs.nextAt) || 0) : 0;
  const essentialOnly = !!(cb && cb.essentialOnly); /* capped pass: settlement, learning and owed pushes only */
  const job = essentialOnly || waitUntil > now + 110e3 ? null : pickJob(meta, snap, now, slotOf(gs && gs.gapMs)); log.job = job; if (essentialOnly) log.essentialOnly = true;
  if (waitUntil > now + 110e3) log.wait = { until: waitUntil, gapMs: gs.gapMs, paused: (Number(gs.pausedUntil) || 0) > now };
  let snapNow = snap;
  /* Design: the list goes out first, whatever SportyBet does; its page, when one is due, is merged in afterwards */
  const memo = new Map(), serve = async () => { try { log.list = Object.assign({}, log.list, await serveStep(env, meta, snapNow, now, memo)); } catch (e) { log.list = { error: String(e && e.message || e) }; } };
  await serve();
  if (job === "snapshot") {
    try { const r = await refreshSnapshot(env, meta, snap, cb && cb.onPage); log.snapshot = r; if (r.ok) { meta.lastSnapshot = now; snapNow = (await getJson(env, SNAPSHOT_KEY, null)).value || snap; } meta.lastSnapshotErr = r.ok ? (r.partial ? "partial" : null) : (r.error || "failed"); }
    catch (e) { log.snapshot = { error: String(e && e.message || e) }; meta.lastSnapshotErr = log.snapshot.error; }
  }
  if (snapNow !== snap) await serve();
  if (log.list && log.list._snap) { snapNow = log.list._snap; delete log.list._snap; }
  if (!essentialOnly) try { log.harvest = await harvest(env, snapNow, now); if (log.harvest.finals) meta.lastCollect = now; meta.lastCollectErr = null; } catch (e) { log.harvest = { error: String(e && e.message || e) }; meta.lastCollectErr = log.harvest.error; }
  if (!meta.sharded) { try { log.migrate = await migrateStores(env); meta.sharded = now; } catch (e) { log.migrate = { error: String(e && e.message || e) }; } }
  if (meta.purged !== PURGE_VERSION) { try { log.purge = await purgeRemovedMarkets(env); meta.purged = PURGE_VERSION; } catch (e) { log.purge = { error: String(e && e.message || e) }; } }
  if (!meta.lastSettle || now - meta.lastSettle >= SETTLE_EVERY || (log.harvest && log.harvest.newFinals)) { try { log.settle = await settleStored(env); meta.lastSettle = now; } catch (e) { log.settle = { error: String(e && e.message || e) }; } }
  if (log.settle && Array.isArray(log.settle.notify)) { const items = log.settle.notify; delete log.settle.notify; if (items.length) log.push = await pushSettled(env, TN_PUSH_CFG, items); }
  const fresh = (log.harvest && log.harvest.newFinals) || 0;
  if (!essentialOnly && (!meta.derivedAt || now - meta.derivedAt > DERIVED_EVERY || (fresh && !(meta.derivedN > 0)))) { try { log.derived = await rebuildDerived(env); meta.derivedAt = now; meta.derivedN = log.derived.matches || 0; } catch (e) { log.derived = { error: String(e && e.message || e) }; } }
  if (!meta.trustAt || now - meta.trustAt >= TRUST_EVERY) { try { log.trust = await leagueTrustPass(env, now); meta.trustAt = now; } catch (e) { log.trust = { error: String(e && e.message || e) }; } }
  if (!meta.edgeAt || now - meta.edgeAt >= EDGE_EVERY) { try { log.edge = await edgeLearnPass(env, now); meta.edgeAt = now; } catch (e) { log.edge = { error: String(e && e.message || e) }; } }
  if (!essentialOnly) try { log.evidence = await evidencePass(env, snapNow, now); } catch (e) { log.evidence = { error: String(e && e.message || e) }; } /* Batch 2 recording only; a failure here changes no pick */
  meta.lastPass = now; meta.lastLog = log; await putJson(env, "meta.json", meta);
  return { ok: true, log };
}

const POOL_MAX_BYTES = 40 * 1024 * 1024;
async function poolRoute(request, url, env, json) {
  if (!hasStore(env)) return json({ ok: false, error: "no_store" }, 503);
  if (request.method === "GET") { const o = await env.BRAIN_BUCKET.get(PREFIX + "pool.json"); return new Response(o ? await o.text() : '{"rows":[]}', { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }); }
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  const part = url.searchParams.get("part");
  if (part === "rows") {
    const chunks = []; let total = 0; const reader = request.body && request.body.getReader ? request.body.getReader() : null;
    if (reader) { for (;;) { const { done, value } = await reader.read(); if (done) break; total += value.byteLength; if (total > POOL_MAX_BYTES) { try { await reader.cancel(); } catch (_e) {} return json({ ok: false, error: "too_large" }, 413); } chunks.push(value); } }
    else { const b = new Uint8Array(await request.arrayBuffer()); if (b.byteLength > POOL_MAX_BYTES) return json({ ok: false, error: "too_large" }, 413); chunks.push(b); total = b.byteLength; }
    const buf = new Uint8Array(total); let off = 0; chunks.forEach((c) => { buf.set(c, off); off += c.byteLength; });
    const head = new TextDecoder().decode(buf.subarray(0, 40)); const tail = new TextDecoder().decode(buf.subarray(Math.max(0, total - 40))); if (!/^\s*\{\s*"rows"\s*:\s*\[/.test(head) || !/\]\s*\}\s*$/.test(tail)) return json({ ok: false, error: "bad_pool" }, 400); /* a file that broke off on the way has no end */
    await env.BRAIN_BUCKET.put(PREFIX + "pool.json", buf.buffer, { httpMetadata: { contentType: "application/json" } });
    return json({ ok: true, bytes: total });
  }
  if (part === "derived") {
    const body = await cappedBody(request, POOL_MAX_BYTES); if (!body) return json({ ok: false, error: "too_large" }, 413); let b; try { b = await body.json(); } catch (_e) { return json({ ok: false, error: "bad_json" }, 400); }
    const okPair = (v) => Array.isArray(v) && v.length === 2 && v.every((x) => Number.isFinite(x));
    const plain = (v) => !!v && typeof v === "object" && !Array.isArray(v); if (!plain(b) || !plain(b.ratings) || !plain(b.ids)) return json({ ok: false, error: "bad_derived" }, 400);
    const sh = Array.from({ length: 32 }, () => ({ r: {}, e: {}, id: {} })), at = Date.now(); let players = 0;
    Object.entries(b.ratings).forEach(([k, v]) => { if (!okPair(v)) return; sh[Number(shardOf(k))].r[k] = v; players++; });
    Object.entries(b.elo || {}).forEach(([k, v]) => { if (okPair(v)) sh[Number(shardOf(k))].e[k] = v; });
    Object.entries(b.eloS || {}).forEach(([k, v]) => { if (Array.isArray(v) && v.length === 6 && v.every((x) => Number.isFinite(x))) { const o = sh[Number(shardOf(k))]; (o.s || (o.s = {}))[k] = v.map(Number); } });
    Object.entries(b.ids).forEach(([cid, k]) => { if (/^sr:competitor:\d{1,12}$/.test(cid) && typeof k === "string") sh[Number(shardOf("id:" + cid))].id["id:" + cid] = k; });
    const had = Number(((await getJson(env, "pool-meta.json", null)).value || {}).players) || 0; if (b.force !== true && (!players || players < had / 2)) return json({ ok: false, error: "too_few_players", players, had }, 409); /* a part never wipes the ratings of everybody */
    const was = (await getJson(env, "pool-meta.json", null)).value || {}, gen = at.toString(36); /* a set of its own: until all of it is there, the old set is served whole */
    for (let i = 0; i < 32; i++) await putJson(env, "ratings/" + gen + "/" + String(i).padStart(2, "0") + ".json", sh[i]);
    const cats = {}; Object.entries(b.cats || {}).forEach(([k, v]) => { const part = (x) => Number.isFinite(x) && x >= 0 && x <= 1; if (v && Number.isFinite(v.n) && v.n >= 0 && v.avgTotal >= 8 && v.avgTotal <= 80 && part(v.p3) && part(v.mtb)) cats[k] = v; }); /* no match has fewer than 12 games, and a share lies between 0 and 1 */
    await putJson(env, "pool-cats.json", { at, cats });
    await putJson(env, "pool-meta.json", { at, matches: Number(b.matches) || 0, from: b.from || null, players, fatigue: cleanFatigue(b.fatigue), gen, before: was.gen || "" });
    if (was.before) for (let i = 0; i < 32; i++) await env.BRAIN_BUCKET.delete(PREFIX + "ratings/" + was.before + "/" + String(i).padStart(2, "0") + ".json").catch(() => {}); /* the set before the last one goes */
    return json({ ok: true, players, cats: Object.keys(cats).length });
  }
  return json({ ok: false, error: "part_required" }, 400);
}
