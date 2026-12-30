/* PART of worker/backend.js. */
/* Design: only the formula that plays now is judged. A new version starts with a clean record; a pause or a learnt edge belongs to the version that earned it. */
export function sameFormula(recs, prevMv) {
  recs = (recs || []).filter((r) => r && !(Number(r.at) > Date.now() + 36e5)); /* a phone whose clock is ahead does not name the formula */
  /* the background run always opens the newest page; a phone may still hold an older one */
  const bg = (recs || []).reduce((a, r) => (r && r.bg && r.build && Number(r.at) > 0 && (!a || Number(r.at) > Number(a.at)) ? r : a), null); if (bg) return { mv: String(bg.build), recs: recs.filter((r) => r && String(r.build || "") === String(bg.build)) };
  /* the version that appeared last: a phone still open on the old app must not bring the old one back */
  const first = new Map(); (recs || []).forEach((r) => { if (r && r.build && Number(r.at) > 0) { const b = String(r.build), at = Number(r.at); if (!first.has(b) || at < first.get(b)) first.set(b, at); } });
  let mv = [...first].sort((a, b) => b[1] - a[1]).map((x) => x[0])[0] || "";
  /* without a background run a new version has to show itself first: until it has 20 results of its own, the version that is judged stays */
  if (prevMv && mv && mv !== prevMv && recs.filter((r) => r && r.result && String(r.build || "") === mv).length < 20) mv = String(prevMv);
  return { mv, recs: mv ? recs.filter((r) => r && String(r.build || "") === mv) : recs || [] };
}
export const EDGE_KEY = "edge-learn.json", EDGE_EVERY = 12 * 3600e3;
export function edgeRowsOfLedger(recs) {
  const out = [];
  (recs || []).forEach((r) => {
    const f = r && r.league && finalFromResult(r.result); if (!f) return;
    out.push(...edgeRowsOfRecord(r, (q) => REMOVED_MARKETS.has(String(q.k)) ? null : gradeOf({ marketKey: q.k, side: q.side, line: playedLine(q.side, q.line) }, actualOf(q.k, f))));
  });
  return out;
}
export async function edgeLearnPass(env, now) {
  now = now || Date.now();
  const kept = await getJson(env, EDGE_KEY, null); if (kept.unreadable) throw new Error("store_corrupt:" + EDGE_KEY); let prev = kept.value;
  const { mv, recs } = sameFormula(await readRange(env, LG.kind, now - EDGE_RULES.windowDays * DAY, now, LG.key, LG.at), prev && prev.mv), rows = edgeRowsOfLedger(recs).filter((r) => r.t <= now && r.t >= now - EDGE_RULES.windowDays * DAY);
  if (prev && mv && prev.mv !== mv) prev = { changelog: prev.changelog || [] };
  const next = Object.assign(tuneAll(rows, prev, now), { mv: mv || (prev && prev.mv) || "" });
  await putJson(env, EDGE_KEY, next);
  return { rows: rows.length, changes: next.changelog.filter((x) => x.at === now).length };
}
export async function edgeLearnGet(env) {
  const got = await getJson(env, EDGE_KEY, null), d = got.value; if (got.unreadable) return { ok: false, error: "store_corrupt" };
  if (!d) return { ok: true, at: 0, minEdge: {}, counts: {}, changelog: [], rules: EDGE_RULES, note: "first check runs within 12 hours" };
  return { ok: true, at: d.at, minEdge: edgePublic(d), counts: d.counts || {}, changelog: d.changelog || [], rules: EDGE_RULES };
}
export async function leagueTrustGet(env) {
  const got = await getJson(env, TRUST_KEY, null), d = got.value; if (got.unreadable) return { ok: false, error: "store_corrupt" };
  return d ? Object.assign({ ok: true }, d) : { ok: true, at: 0, leagues: {}, log: [], counts: {}, rules: LEAGUE_TRUST_RULES, note: "first check runs within the hour" };
}
export async function rebuildDerived(env) {
  const all = (await list(env, "finals/")).filter((k) => /finals\/\d{4}-\d{2}-\d{2}\.json$/.test(k)).sort();
  const old = oldFinalsKeys(all, Date.now()); await remove(env, old);
  const firstDay = utcDay(Date.now() - BACKFILL_DAYS * DAY), keys = all.slice(old.length).filter((k) => k.slice(-15, -5) > firstDay); /* the last days, not the last files */
  await pruneShards(env, PK.kind, PICKS_KEEP_DAYS); await pruneShards(env, LG.kind, LEDGER_KEEP_DAYS); await pruneShards(env, "serve", FINALS_KEEP_DAYS);
  const one = new Map();
  for (const k of keys) { const { value } = await getJson(env, k, { rows: {} }); Object.values(value.rows || {}).forEach((r) => { if (!leagueAllowed(r.cat, r.tn, r.h, r.a)) return; const ex = one.get(r.id); if (!ex || (Number(r.sa) || 0) >= (Number(ex.sa) || 0)) one.set(r.id, r); }); }
  const rows = [...one.values()];
  const catCut = Date.now() - 60 * DAY;
  const cats = catStats(rows.filter((r) => r.t >= catCut));
  const ratingsRaw = fitRatings(rows);
  const ratings = {}; Object.entries(ratingsRaw).forEach(([nm, v]) => { const k = nameKey(nm); if (!ratings[k] || v[1] > ratings[k][1]) ratings[k] = v; });
  const ids = {}; rows.forEach((r) => { if (r.hid) ids[r.hid] = nameKey(r.h); if (r.aid) ids[r.aid] = nameKey(r.a); });
  const elo = {}; const pools = new Map();
  rows.filter((r) => !isDoubles(r.h, r.a) && !isSimulated(r.cat)).map((r) => ({ r, f: finalOf(r) })).filter((x) => x.f).sort((a, b) => a.r.t - b.r.t).forEach(({ r, f }) => {
    const g = genderOf(r.cat, r.tn) || "x"; if (!pools.has(g)) pools.set(g, TNEngine.createEloPool()); const P = pools.get(g);
    try { P.update({ t: r.t, a: nameKey(r.h), b: nameKey(r.a), winner: f.sa > f.sb ? "a" : "b", level: levelOf(r.cat), slam: /\b(australian open|french open|roland garros|us open|wimbledon)\b/i.test(String(r.tn || "")) && !/qualif/i.test(String(r.tn || "")), walkover: false }); } catch (_e) { }
  });
  pools.forEach((P) => P.players.forEach((pl, id) => { if (!elo[id] || pl.n > elo[id][1]) elo[id] = [Math.round(pl.r * 10) / 10, pl.n]; }));
  const derived = { at: Date.now(), days: keys.length, from: keys.length ? keys[0].slice(7, 17) : null, matches: rows.length, cats, ratings, elo, ids };
  await putJson(env, "derived.json", derived);
  return { days: keys.length, matches: rows.length, cats: Object.keys(cats).length, players: Object.keys(ratings).length };
}

const SETTLE_EVERY = 10 * 60e3, RUN_MS = 5 * 60e3, HARVEST_PER_PASS = 15, HARVEST_RECHECK = 15 * 60e3, WATCH_KEEP = 2 * DAY, WATCH_AHEAD = 30 * DAY /* a start a year away is a slip of the source */;
export function snapshotDue(snap, now, slot, meta) {
  if (!snap || !snap.pageAt || snap.partial) return true;
  const read = Object.values(snap.pageAt).map(Number).filter((t) => t > 0 && t < now + 864e5); if (!read.length) return true; /* no time that can be read: it is read anew */
  const n = Number(snap.nPages) > 0 ? Number(snap.nPages) : 1, round = Math.max(slot ? 30 * 60e3 : 0, n * (slot || RUN_MS)); /* no page more often than every 30 minutes */
  return soonMay(n, meta, now) ? now - Math.max(...read, Number(snap.soonAt) || 0) >= round / n - 30e3 /* as many reads as when every page is read once in a round */ : now - Math.min(...read) >= round - 30e3;
}
export function slotOf(gapMs) { return Math.max(RUN_MS, Math.ceil((Number(gapMs) || 0) / RUN_MS) * RUN_MS); }
export function pickJob(meta, snap, now, slot) { return snapshotDue(snap, now, slot, meta) ? "snapshot" : null; }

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

async function srDayCompact(env, date) {
  const k = "srid/day-5-" + date + ".json", now = Date.now();
  const got = (await getJson(env, k, null)).value;
  if (got && Array.isArray(got.games) && now - Number(got.at || 0) < 3 * 3600e3) return got.games;
  try {
    const r = await fetch(GISMO + "sport_matches/5/" + date + "/1", { headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0", Referer: "https://www.sportybet.com/" } });
    /* an empty day counts only when the list itself came: a broken answer is empty too */
    if (r.ok) { const j = await r.json(), games = srCompactDay(j); if (games.length || Array.isArray(j && j.doc && j.doc[0] && j.doc[0].data && j.doc[0].data.sport && j.doc[0].data.sport.realcategories)) { await putJson(env, k, { at: now, games }); return games; } }
  } catch (_e) {}
  return got && Array.isArray(got.games) && now - Number(got.at || 0) < 24 * 3600e3 ? got.games : [];
}
