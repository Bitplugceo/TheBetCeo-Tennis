/* PART of worker/backend.js. */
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
