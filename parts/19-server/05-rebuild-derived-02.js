/* PART of worker/backend.js. */
export function watchAdd(watch, snap, now) {
  let added = 0; (snap && snap.events || []).forEach((c) => { if (!c || !c.id || !(c.t > now - WATCH_KEEP) || c.t > now + WATCH_AHEAD) return; if (watch[c.id]) { const w = watch[c.id]; w.t = c.t; /* the match was moved: the new start counts */ if (c.h && c.a) Object.assign(w, { h: c.h, a: c.a, hid: c.hid || null, aid: c.aid || null }); ["cat", "tn", "tid"].forEach((k) => { if (c[k]) w[k] = c[k]; }); /* names that were put right count too */ return; } watch[c.id] = { t: c.t, cat: c.cat, tn: c.tn, tid: c.tid, h: c.h, a: c.a, hid: c.hid || null, aid: c.aid || null }; added++; });
  return added;
}
/* since when a match waits for its question: an hour after its start, or since it was due again */
const dueAt = (w) => (w.c ? w.c + HARVEST_RECHECK : w.t + 3600e3);
export function watchDue(watch, now, max) {
  return Object.entries(watch).filter(([, w]) => w.t < now - 60 * 60e3 && !(w.c && now - w.c < HARVEST_RECHECK - 15e3)).sort((x, y) => dueAt(x[1]) - dueAt(y[1]) || x[1].t - y[1].t).slice(0, max);
}
export function harvestTournament(w, id, row) {
  return { id: w.tid, name: w.tn, categoryName: w.cat, events: [{ eventId: id, estimateStartTime: w.t, matchStatus: row.st, status: 3, setScore: row.ss, gameScore: (row.g || []).map((x) => x.join(":")),
    homeTeamName: w.h, awayTeamName: w.a, homeTeamId: w.hid, awayTeamId: w.aid, sport: { category: { name: w.cat, tournament: { id: w.tid, name: w.tn } } } }] };
}
/* a stored file of the wrong shape counts as empty, and is written new */
const asObject = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
async function harvest(env, snap, now) {
  const wj = await getJson(env, "watch.json", { m: {} }); const watch = asObject(asObject(wj.value).m);
  Object.keys(watch).forEach((id) => { const w = watch[id]; if (!w || typeof w !== "object" || !(w.t > now - WATCH_KEEP) || w.t > now + WATCH_AHEAD) delete watch[id]; });
  const added = watchAdd(watch, snap, now), tours = []; let asked = 0, done = 0;
  for (const [id, w] of watchDue(watch, now, HARVEST_PER_PASS)) {
    asked++; w.c = now;
    const row = srRowOf(await srMatch(id, 300), id);
    if (row && (row.st === "Ended" || isTerminal(row))) { tours.push(harvestTournament(w, id, row)); delete watch[id]; done++; }
  }
  const st = tours.length ? await storeRows(env, tours) : { days: 0, stored: 0, newFinals: 0 };
  await putJson(env, "watch.json", { at: now, m: watch });
  return Object.assign({ watching: Object.keys(watch).length, added, asked, finals: done }, st);
}
