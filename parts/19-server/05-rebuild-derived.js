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

