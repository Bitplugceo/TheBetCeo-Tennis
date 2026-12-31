/* PART of worker/backend.js. */

export const FAST_MAX_AGE = 6 * 3600e3, FAST_MAX_BYTES = 24000, FAST_MAX_ROWS = 400;
export function fastValid(s) { return !!(s && typeof s === "object" && /^sr:match:\d+$/.test(String(s.id || "")) && Number(s.at) > 0 && Number(s.start) > 0 && typeof s.A === "string" && typeof s.B === "string" && s.inputs && typeof s.inputs === "object" && new TextEncoder().encode(JSON.stringify(s)).length <= FAST_MAX_BYTES); }
export function fastPrune(rows, now) { Object.keys(rows).forEach((k) => { const r = rows[k]; if (!r || Number(r.start) <= now || now - Number(r.at) > FAST_MAX_AGE) delete rows[k]; }); const ks = Object.keys(rows); if (ks.length > FAST_MAX_ROWS) ks.sort((a, b) => rows[a].at - rows[b].at).slice(0, ks.length - FAST_MAX_ROWS).forEach((k) => delete rows[k]); return rows; }
const fastKey = (id) => "fast/" + String(id).replace(/[^A-Za-z0-9:_-]/g, "_") + ".json";
const fastRows = (v) => (v && typeof v.rows === "object" && v.rows && !Array.isArray(v.rows) ? v.rows : {}); /* the list as it should be, whatever is stored */
async function fastRoute(request, url, env, json) {
  if (!hasStore(env)) return json({ ok: false, error: "no_store" }, 503);
  const now = Date.now();
  if (request.method === "GET") {
    const id = String(url.searchParams.get("id") || "");
    if (id) { const { value } = await getJson(env, fastKey(id), null); const rows = value ? fastPrune({ [id]: value }, now) : {}; return json({ ok: true, at: now, n: Object.keys(rows).length, rows }); }
    const { value } = await getJson(env, "fast-index.json", { rows: {} }); const rows = fastPrune(Object.assign({}, fastRows(value)), now);
    return json({ ok: true, at: now, n: Object.keys(rows).length, index: true, rows });
  }
  let body; try { body = await request.json(); } catch (_e) { return json({ ok: false, error: "bad_json" }, 400); }
  const snaps = Array.isArray(body && body.snaps) ? body.snaps : null;
  if (!snaps || !snaps.length || snaps.length > 200) return json({ ok: false, error: "snaps_array_required" }, 400);
  let saved = 0, refused = 0; const fresh = [];
  const { value: ix0 } = await getJson(env, "fast-index.json", { rows: {} }); const known = fastRows(ix0);
  for (const s of snaps) {
    if (!fastValid(s) || Number(s.start) <= now || Number(s.at) > now + 60e3 || now - Number(s.at) > FAST_MAX_AGE) { refused++; continue; }
    const ex = known[s.id]; if (ex && Number(ex.at) > Number(s.at) && (await getJson(env, fastKey(s.id), null)).value) continue; /* the list can name a file that was never written */
    await putJson(env, fastKey(s.id), s); known[s.id] = { at: Number(s.at), start: Number(s.start) }; /* two of one match in one batch: the newest stays */ fresh.push(s); saved++;
  }
  let dropped = [];
  await update(env, "fast-index.json", { rows: {} }, (v) => { v = v && typeof v === "object" && !Array.isArray(v) ? v : {}; v.rows = fastRows(v); fresh.forEach((s) => { v.rows[s.id] = { at: Number(s.at), start: Number(s.start) }; });
    const before = Object.keys(v.rows); fastPrune(v.rows, now); dropped = before.filter((k) => !v.rows[k]); });
  if (dropped.length) await remove(env, dropped.map(fastKey));
  return json({ ok: true, saved, refused });
}

/* our market -> its number at the bookmaker and, for the first set, the set */
const SHADOW_IDS = { tg: ["189"], gh: ["187"], pa: ["190"], pb: ["191"], sh: ["188"], ft: ["204", 1], fh: ["203", 1] };
const noShadow = (r) => { (r.markets || []).forEach((m) => { if (m && typeof m === "object") delete m.shadowPrice; }); return r; }; /* for the measurement only: no phone gets it and none hands one in */
export const shadowAsks = (r) => (Array.isArray(r.markets) ? r.markets : []).filter((m) => m && Object.prototype.hasOwnProperty.call(SHADOW_IDS, m.k) && m.side && !(Number(m.paid) > 1)).map((m) => ({ id: r.eventId, at: Number(r.at), market: SHADOW_IDS[m.k][0], part: SHADOW_IDS[m.k][1], line: m.line, side: m.side === "OVER" || m.side === "A" ? 0 : 1, home: (r.players || [])[0], away: (r.players || [])[1], put: (v) => { m.shadowPrice = v; } }));
async function ledgerRoute(request, url, env, json) {
  if (!hasStore(env)) return json({ ok: false, error: "no_store" }, 503);
  if (request.method === "GET") {
    const since = sinceOf(url, LEDGER_KEEP_DAYS), after = afterOf(url);
    return json({ ok: true, rows: (await readRange(env, LG.kind, since, Date.now() + 7 * DAY, LG.key, LG.at)).filter((x) => Number(x.start) >= since && (!after || Math.max(Number(x.rx) || Number(x.at) || 0, Number(x.resAt) || 0) > after)).map((x) => { const c = stripLedgerRow(x); delete c.fin; delete c.rx; return noShadow(c); }) });
  }
  let body; try { body = await request.json(); } catch (_e) { return json({ ok: false, error: "bad_json" }, 400); }
  const rows = Array.isArray(body && body.rows) ? body.rows : null;
  if (!rows || !rows.length || rows.length > 500) return json({ ok: false, error: "rows_array_required" }, 400);
  if (rows.some((r) => !r || typeof r.eventId !== "string" || !Number.isFinite(Number(r.start)) || !Array.isArray(r.markets))) return json({ ok: false, error: "invalid_row" }, 400);
  const clean1 = rows.map((r) => { const clean = stripLedgerRow(JSON.parse(JSON.stringify(r))); delete clean.synced; if (!(Number(clean.at) > 0)) clean.at = 0; if (Number(clean.at) > Date.now() + 60e3) clean.at = Date.now(); /* without a time it never takes the place of one with a time */ clean.rx = Date.now(); noShadow(clean); return clean; });
  /* a prediction without a price of its own gets the price of another bookmaker at the same line, for the shadow measurement only (worker/books.js) */
  await shadowPrices(env.BRAIN_BUCKET, clean1.flatMap(shadowAsks));
  const stored = new Set(), newer = new Map(); /* the rows that were taken, each on its own: an older double does not take the newer one out of the count. newer: what stands here in the place of a refused one goes back to the phone */
  await writeRows(env, LG.kind, clean1, LG.key, LG.time, (ex, clean) => {
    if (ex && ex.result) { if (!clean.result) clean.result = ex.result; }
    if (ex && Number(ex.at) === Number(clean.at)) (clean.markets || []).forEach((m) => { const o = (ex.markets || []).find((x) => x && m && x.k === m.k); if (o && o.shadowPrice) m.shadowPrice = o.shadowPrice; }); /* the same prediction sent twice: its first look stays */
    /* Design: the last prediction before the match counts; an older copy hands over its result and nothing else */
    if (ex && (Number(ex.at) > Number(clean.at) || Number(clean.at) >= Number(ex.start) && Number(ex.at) < Number(ex.start))) { /* one made after the start never takes the place of one made before it */
      const c = stripLedgerRow(JSON.parse(JSON.stringify(ex))); delete c.fin; delete c.rx; noShadow(c); if (clean.result && !c.result) c.result = clean.result; newer.set(ex.eventId, c); if (!clean.result || ex.result) { stored.delete(clean); return undefined; }
      stored.add(clean); return Object.assign({}, ex, { result: clean.result, rx: clean.rx });
    }
    stored.add(clean); return clean;
  });
  let evidence = { written: 0, refused: 0 }; try { evidence = await recordPredictionEvidence(env, clean1); } catch (_e) { evidence = { written: 0, refused: 0, failed: 1 }; } /* immutable evidence beside the mutable ledger; counts only */
  return json({ ok: true, stored: stored.size, newer: [...newer.values()], evidence });
}

async function predictionsRoute(env, json) {
  if (!hasStore(env)) return json({ ok: false, error: "no_store" }, 503);
  const now = Date.now(), rows = (await readRange(env, LG.kind, now, now + 2 * DAY, LG.key, LG.at)).filter((x) => x && x.fin && Array.isArray(x.fin.r) && Number(x.start) > now).map((x) => Object.assign({}, x.fin, { id: x.eventId, t: Number(x.start), at: Number(x.at) })); /* which match it is, is said by the row, never by what is packed in it */
  return json({ ok: true, at: now, n: rows.length, rows });
}

export async function storeRows(env, tournaments) {
  const byDay = new Map();
  (tournaments || []).forEach((t) => { if (!t || !Array.isArray(t.events)) return; t.events.forEach((e) => { if (!e || typeof e !== "object") return; const row = compactEvent(e, t); if (!row.id || !row.t || !isTerminal(row)) return; if (!leagueAllowed(row.cat, row.tn, row.h, row.a)) row.out = true; const d = utcDay(row.t); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(row); }); });
  const fresh = []; let stored = 0; const same = (x) => JSON.stringify([x.st, x.ss, x.g, x.h, x.a, x.hid, x.aid, x.cat, x.tn, x.tid, x.t, x.code]);
  for (const [d, rows] of byDay) {
    let moved = [], turn = [];
    await update(env, "finals/" + d + ".json", () => ({ day: d, rows: {} }), (v) => {
      let changed = false, n = 0; moved = []; turn = []; v.rows = v.rows || {};
      rows.forEach((r) => { const ex = v.rows[r.id];
        /* a match whose kind of event is not ours any more goes out again */
        if (r.out) { if (ex) { turn.push({ r: ex, ex, gone: true }); delete v.rows[r.id]; changed = true; } return; }
        if (ex && same(ex) === same(r)) { if (isEnded(r) && ex.nf > 0) { ex.nf--; changed = true; turn.push({ r: ex, ex, again: true }); } return; } if (!ex) moved.push(r.id); if (isEnded(r)) turn.push({ r, ex: ex || null }); else if (isEnded(ex)) turn.push({ r: ex, ex, gone: true }); v.rows[r.id] = Object.assign(r, { sa: Date.now(), nf: 2 /* filed again when it comes again: the history may have failed after this was written */ }); changed = true; n++; });
      turn.n = n; if (!changed) return false; v.at = Date.now();
    });
    stored += turn.n || 0;
    /* a match that was moved leaves the days beside it, so it never counts twice */
    if (moved.length) for (const step of [-2, -1, 1, 2]) { const key = "finals/" + utcDay(Date.parse(d) + step * DAY) + ".json", { value } = await getJson(env, key, null), left = moved.filter((id) => value && value.rows && value.rows[id]); if (!left.length) continue;
      left.forEach((id) => { const was = value.rows[id], x = turn.find((y) => y.r.id === id); if (x) x.ex = x.ex || was; else if (isEnded(was)) turn.push({ r: was, ex: was, gone: true }); });
      await update(env, key, { rows: {} }, (v) => { let n = 0; left.forEach((id) => { if (v.rows && v.rows[id]) { delete v.rows[id]; n++; } }); return n ? v : false; }); }
    fresh.push(...turn);
  }
  const shards = new Map();
  const file = (k, hr) => { const s = shardOf(k); if (!shards.has(s)) shards.set(s, []); shards.get(s).push([k, hr]); };
  fresh.forEach(({ r, ex, gone }) => { let hr = historyRow(r); if (!hr) { hr = ex && historyRow(ex); if (!hr) return; gone = true; } /* corrected to something that is no played match any more: the old one goes out */
    /* a final taken back, or one that turns out to be a doubles match, leaves the last matches of the players */
    if (gone || isDoubles(r.h, r.a) || isSimulated(r.cat)) { if (ex) [[ex.h, ex.hid], [ex.a, ex.aid]].forEach(([nm, id]) => { if (nm) file(nameKey(nm), Object.assign({ gone: true }, hr)); if (id) file("id:" + id, Object.assign({ gone: true }, hr)); }); return; }
    const nowKeys = new Set(); [[r.h, r.hid], [r.a, r.aid]].forEach(([nm, id]) => { nowKeys.add(nameKey(nm)); file(nameKey(nm), hr); if (id) { nowKeys.add("id:" + id); file("id:" + id, hr); } });
    if (ex) [[ex.h, ex.hid], [ex.a, ex.aid]].forEach(([nm, id]) => { const k = nameKey(nm); if (nm && !nowKeys.has(k)) file(k, Object.assign({ gone: true }, hr)); if (id && !nowKeys.has("id:" + id)) file("id:" + id, Object.assign({ gone: true }, hr)); }); });
  for (const [s, items] of shards) {
    await update(env, "players/" + s + ".json", { p: {} }, (v) => {
      v.p = v.p || {};
      items.forEach(([k, hr]) => { const a = (v.p[k] || []).filter((x) => x && x.id !== hr.id); if (!hr.gone) a.push(hr); a.sort((x, y) => y.t - x.t); v.p[k] = a.slice(0, HISTORY_KEEP); });
      prunePlayers(v.p, Date.now());
    });
  }
  return { days: byDay.size, stored, newFinals: fresh.filter((x) => !x.gone && !x.again).length };
}

async function loadDays(env, days, memo) {
  const out = new Map();
  for (const d of days) { if (!memo.has(d)) memo.set(d, ((await getJson(env, "finals/" + d + ".json", { rows: {} })).value || {}).rows || {}); Object.entries(memo.get(d)).forEach(([k, v]) => { if (!v || typeof v !== "object") return; /* one broken row does not stop the day */ const ex = out.get(k); if (!ex || (Number(v.sa) || 0) >= (Number(ex.sa) || 0)) out.set(k, v); }); }
  return out;
}
const daysAround = (t) => [utcDay(t - DAY), utcDay(t), utcDay(t + DAY)];
