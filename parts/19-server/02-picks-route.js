/* PART of worker/backend.js. */
const sameBet = (a, b) => a && b && a.marketKey === b.marketKey && a.side === b.side && Number(a.line) === Number(b.line);

const PK = { kind: "picks", key: (r) => r.sig, time: (r) => Number(r.p && r.p.eventDate), at: (r) => Number(r.settled) || Number(r.at) || 0 };
const LG = { kind: "ledger", key: (r) => r.eventId, time: (r) => Number(r.start), at: (r) => Number(r.at) || 0 };
const afterOf = (url) => { const a = Number(url.searchParams.get("after")); return a > 0 ? a : 0; };
const STALE_PENDING_MS = 7 * DAY; /* Design: a pick with no result 7 days after its match is dropped, never left hanging */
const sinceOf = (url, keepDays) => { const s = Number(url.searchParams.get("since")); const floor = Date.now() - keepDays * DAY; return Number.isFinite(s) && s > floor ? s : floor; };
/* Design: Lines only; no price is stored. The removed markets are never accepted, served or settled. */
/* LOCKED NOTE #52: the price receipt is deleted entirely; an old one sent by a phone is dropped, never stored or served. */
const PRICE_FIELDS = ["priceReceipt", "odds", "marketPrice", "ev", "pFair", "noVig", "mEdge", "oddsUsed", "midOdds", "bufferPrice", "priced", "noPrice", "closeOdds", "closeFair", "closeAt", "closeNote", "closeCheckedAt", "o1", "o2", "fair1"];
const dropPrices = (o) => { if (o && typeof o === "object") PRICE_FIELDS.forEach((k) => { delete o[k]; }); return o; };
const keptPick = (r) => !!(r && r.p && !r.del && !REMOVED_MARKETS.has(String(r.p.marketKey)));
export function stripLedgerRow(r) {
  if (!r || typeof r !== "object") return r;
  delete r.priceReceipt;
  const keep = (q) => !(q && REMOVED_MARKETS.has(String(q.k)));
  if (Array.isArray(r.markets)) r.markets = r.markets.filter(keep).map(dropPrices);
  if (r.windows && typeof r.windows === "object") Object.keys(r.windows).forEach((w) => { if (Array.isArray(r.windows[w])) r.windows[w] = r.windows[w].filter(keep).map(dropPrices); });
  if (r.fin && Array.isArray(r.fin.r)) r.fin.r = r.fin.r.filter(keep).map(dropPrices);
  return r;
}
export const PURGE_VERSION = "2027-01-02-no-price-receipt";
export async function purgeRemovedMarkets(env) {
  const picks = await purgeRows(env, PK.kind, (r) => (keptPick(r) ? Object.assign(r, { p: dropPrices(r.p) }) : r && r.del ? { sig: r.sig, del: true, at: r.at, p: { eventDate: r.p && r.p.eventDate } } /* of a deleted pick only the mark stays */ : null));
  const ledger = await purgeRows(env, LG.kind, stripLedgerRow);
  return { picks, ledger };
}
export async function migrateStores(env) {
  const a = await migrateLegacy(env, PK.kind, "picks.json", PK.key, PK.time), b = await migrateLegacy(env, LG.kind, "ledger.json", LG.key, LG.time);
  await remove(env, ["fast.json"]);
  return { picks: a, ledger: b };
}
/* Design: Your pick and the auto pick on the same bet are one pick, on every device. */
export function dedupeSameBet(rows) {
  const slot = (x) => [x.p.eventId, x.p.marketKey, String(x.p.side || "").toLowerCase(), Number(x.p.line)].join("|"), first = new Map();
  rows.forEach((x) => { if (!x || !x.p || !x.p.eventId) return; const k = slot(x), o = first.get(k), lean = (y) => (y.p.lean === true ? 1 : 0); if (!o || lean(x) < lean(o) || lean(x) === lean(o) && (Number(x.p.createdAt) || 0) < (Number(o.p.createdAt) || 0)) first.set(k, x); }); /* a hidden lean never stands in the place of a real pick */
  return rows.filter((x) => !x || !x.p || !x.p.eventId || first.get(slot(x)) === x);
}
/* when the owner last wanted this pick: made, or brought back from a backup */
const made = (p) => { const t = Number(p.createdAt) || 0; return t > Date.now() + 60e3 ? 0 : t; }; /* a time that is still to come says nothing */
const aliveAt = (p) => Math.max(made(p), Math.min(Number(p.back) || 0, Date.now() + 60e3));
/* the deletions of the last 30 days, of matches of any day: a phone asks for a few days only, and still hears of an old pick that was deleted */
const GONE_KEY = "picks-gone.json";
export const keepGone = (rows, list, now) => { list.forEach((x) => { if (Number(x.at) > (Number(rows[x.sig]) || 0)) rows[x.sig] = Number(x.at); }); Object.keys(rows).forEach((k) => { if (!(rows[k] > now - 30 * DAY)) delete rows[k]; }); return rows; };
async function picksRoute(request, url, env, json) {
  if (!hasStore(env)) return json({ ok: false, error: "no_store", message: "R2 binding BRAIN_BUCKET is not configured" }, 503);
  if (request.method === "GET") {
    const since = sinceOf(url, PICKS_KEEP_DAYS), after = afterOf(url), dead = Date.now() - STALE_PENDING_MS;
    const all = await readRange(env, PK.kind, since, Date.now() + 7 * DAY, PK.key, PK.at, newerPick), late = Object.entries((await getJson(env, GONE_KEY, { rows: {} })).value.rows || {}).map(([sig, at]) => ({ sig, at: Number(at) })).filter((x) => !all.some((y) => y.sig === x.sig)), deleted = late.concat(all.filter((x) => x.del > 0 && (!after || Number(x.at) > after)).map((x) => ({ sig: x.sig, at: x.del })));
    const rows = dedupeSameBet(all.filter((x) => Number(x.p && x.p.eventDate) >= since && keptPick(x) && !(x.p.nowOff === true && x.status === "pending" && Number(x.p.eventDate) <= Date.now()) && !(x.status === "pending" && Number(x.p.eventDate) < dead)
      && (!after || Math.max(Number(x.settled) || 0, Number(x.at) || 0) > after))).map((x) => Object.assign({}, x, { p: dropPrices(x.p) }));
    return json({ ok: true, n: rows.length, rows, deleted });
  }
  let body; try { body = await request.json(); } catch (_e) { return json({ ok: false, error: "bad_json" }, 400); }
  /* Design: a pick deleted on one phone is gone on every phone. The row keeps the time of the delete, so no copy brings it back */
  if (Array.isArray(body && body.deleted)) {
    const gone = body.deleted.slice(0, 200).filter((x) => x && typeof x.sig === "string" && x.sig.length > 0 && x.sig.length <= 300 && Number(x.at) > 0 && Number(x.eventDate) > 0).map((x) => ({ sig: x.sig, del: Math.min(Number(x.at), Date.now()) /* a phone whose clock is ahead */, p: { eventDate: Number(x.eventDate) } }));
    let n = 0;
    await writeRows(env, PK.kind, gone, PK.key, PK.time, (ex, r) => { /* a pick that never came here: the deletion is kept, so that no other phone brings it */ if (!ex || !ex.p) { n++; return { sig: r.sig, status: "deleted", actual: null, settled: 0, del: r.del, at: Date.now(), p: { eventDate: r.p.eventDate, signature: r.sig } }; } if (aliveAt(ex.p) > r.del || ex.del >= r.del) return undefined; n++; ex.del = r.del; ex.at = Date.now(); return ex; });
    if (gone.length) await update(env, GONE_KEY, { rows: {} }, (v) => { v.rows = keepGone(v.rows || {}, gone.map((x) => ({ sig: x.sig, at: x.del })), Date.now()); });
    return json({ ok: true, deleted: n });
  }
  /* Design: a result typed in by the owner is kept here too, and taken back when it is taken back */
  const byHand = (row) => { const q = row.p, st = String(q.resultStatus || "");
    if (q.manual === true && /^(win|loss|push|void)$/.test(st) && (st === "void" || Number.isFinite(Number(q.actual)) && q.actual !== null && q.actual !== "" && typeof q.actual !== "boolean")) { row.status = st; if (st === "void") delete row.score; /* a void pick has no final score */ row.actual = st === "void" ? null : Number(q.actual); row.settled = Math.min(Math.max(1, Number(q.settledAt) || Date.now()), Date.now() + 60e3) /* never later than the clock of the server */; row.by = "manual"; delete row.note; }
    else if (row.by === "manual" && st === "pending") { row.status = "pending"; row.actual = null; row.settled = 0; delete row.by; delete row.score; }
    return row; };
  /* a result typed in by hand reaches the stored pick also when that one has moved to another line since: the score that was typed decides it again */
  const handOnly = (ex, q) => { const st = String(q.resultStatus || ""); if (st === "pending" && q.manual !== true && ex.by === "manual" && Number(q.handBackAt) > Number(ex.settled)) { ex.p = Object.assign({}, ex.p, { resultStatus: "pending", handBackAt: q.handBackAt }); ["manual", "actual", "settledAt"].forEach((k) => { delete ex.p[k]; }); ex.at = Date.now(); return byHand(ex); } /* taken back by hand */ if (q.manual !== true || !/^(win|loss|push|void)$/.test(st) || ex.by === "manual" && !(Number(q.settledAt) > Number(ex.settled))) return undefined; const same = sameBet(ex.p, q), now = same || st === "void" ? st : ex.p.marketKey === q.marketKey ? gradeOf(ex.p, q.actual) : null; if (!now) return undefined;
    ex.p = Object.assign({}, ex.p, { manual: true, resultStatus: now, actual: q.actual, settledAt: q.settledAt }); ex.at = Date.now(); return byHand(ex); };
  const picks = Array.isArray(body && body.picks) ? body.picks : null;
  if (!picks || !picks.length || picks.length > 200) return json({ ok: false, error: "picks_array_required" }, 400);
  const bad = picks.findIndex((p) => !pickValid(p)); if (bad >= 0) return json({ ok: false, error: "invalid_pick", index: bad }, 400);
  const outcome = { map: new Map(), set(k, v) { if (!this.map.has(k)) this.map.set(k, v); } }; /* a pick that stands twice in one post is counted as what it was the first time */
  const cut = Date.now() - PICKS_KEEP_DAYS * DAY;
  const dropped = picks.filter((p) => REMOVED_MARKETS.has(p.marketKey)).length;
  const incoming = picks.filter((p) => Number(p.eventDate) >= cut && !REMOVED_MARKETS.has(p.marketKey)).map((p) => { const clean = dropPrices(JSON.parse(JSON.stringify(p))); if (Number(clean.createdAt) > Date.now() + 60e3) clean.createdAt = Date.now(); if (Number(clean.movedAt) > Date.now() + 60e3 && Number(clean.movedAt) < Number(clean.eventDate)) clean.movedAt = Date.now(); /* a phone whose clock is ahead */ delete clean.synced; delete clean.syncFail; return { sig: p.signature, p: clean }; });
  const take = (ex, r) => {
    if (!ex) { outcome.set(r.sig, "added"); return byHand({ sig: r.sig, status: "pending", actual: null, settled: 0, p: r.p, at: Date.now() }); }
    if (ex.del) { outcome.set(r.sig, "updated"); if (!(aliveAt(r.p) > ex.del) || (r.p.src === "shadow" || r.sig.startsWith("auto|")) && !(Number(r.p.back) > ex.del)) return undefined; return byHand({ sig: r.sig, status: "pending", actual: null, settled: 0, p: r.p, at: Date.now() }); }
    /* Design: a pick moves with the bookmaker's line until the match starts, or is NO PLAY. The newest move counts, and only one made before the start; an older copy changes nothing */
    const was = Number(ex.p && ex.p.movedAt) || 0, now = Number(r.p.movedAt) || 0; if (was > now || now > was && !(now < Number(ex.p.eventDate) && ex.status === "pending")) { outcome.set(r.sig, "updated"); return handOnly(ex, r.p); }
    /* a copy made before the stored one, from a phone that was offline, changes nothing but a result typed in by the owner */
    if (was === now && Math.max(aliveAt(r.p), Number(r.p.updatedAt) || 0) < Math.max(aliveAt(ex.p), Number(ex.p.updatedAt) || 0)) { outcome.set(r.sig, "updated");
      if (r.p.manual !== true && r.p.handBackAt) return handOnly(ex, r.p); if (r.p.manual !== true || !sameBet(ex.p, r.p)) return undefined; const q = r.p; ex.p = Object.assign({}, ex.p, { manual: true, resultStatus: q.resultStatus, actual: q.actual, settledAt: q.settledAt }); ex.at = Date.now(); return byHand(ex); }
    /* a bet does not change any more once the match has begun or the pick is settled */
    if (!sameBet(ex.p, r.p) && (ex.status !== "pending" || !(Date.now() < Number(ex.p.eventDate)))) { outcome.set(r.sig, "updated"); return handOnly(ex, r.p); }
    if (!sameBet(ex.p, r.p)) { ex.status = "pending"; ex.actual = null; ex.settled = 0; delete ex.score; ex.note = "re-run changed the bet"; }
    ex.p = r.p; ex.at = Date.now(); outcome.set(r.sig, "updated"); return byHand(ex);
  };
  /* a copy that changed nothing here is counted as kept, not as updated */
  await writeRows(env, PK.kind, incoming, PK.key, PK.time, (ex, r) => { const first = !outcome.map.has(r.sig), x = take(ex, r); if (first && x === undefined) outcome.map.set(r.sig, "kept"); return x; });
  const count = (w) => [...outcome.map.values()].filter((v) => v === w).length;
  return json({ ok: true, added: count("added"), updated: count("updated"), kept: count("kept"), dropped });
}
