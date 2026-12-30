/* PART of worker/backend.js. */

const SR_PER_PASS = 15, SETTLE_LOOKBACK_DAYS = 14;
/* Design: a match moved over midnight leaves its pick in two files. A deletion counts first, unless the pick was brought back after it; then a result, then the newest move, then the time of storing */
const goneNow = (x, y) => Number(x.del) > 0 && !(Number(y.del) >= Number(x.del)) && !(!y.del && y.p && aliveAt(y.p) > Number(x.del));
export const newerPick = (a, b) => (goneNow(a, b) - goneNow(b, a) || (Number(b.del) > 0) - (Number(a.del) > 0) || (Number(a.settled) > 0) - (Number(b.settled) > 0) || (Number(a.p && a.p.movedAt) || 0) - (Number(b.p && b.p.movedAt) || 0) || (Number(a.at) || 0) - (Number(b.at) || 0)) >= 0;
const SETTLE_CHECKS_KEY = "settle-checks.json";
export function settleTurn(due, checks, now, max) {
  const last = (id) => (checks[id] > 0 && checks[id] <= now + 60e3 ? checks[id] : 0); /* a time that is still to come says nothing */
  return new Set([...due].filter(([id, t]) => !last(id) || now - last(id) >= (now - t > DAY ? 6 * 3600e3 : 9 * 60e3)).sort((a, b) => last(a[0]) - last(b[0]) || a[1] - b[1]).slice(0, max).map((x) => x[0]));
}
/* a stored row that can not be graded (ended, with a score nobody can read) does not keep the second source away */
const usable = (row) => !!row && (isVoidStatus(row.st) || isRetiredStatus(row.st) || !!finalOf(row));
export async function settleStored(env) {
  const memo = new Map(); const now = Date.now(); const settled = new Map(), resultIds = new Set();
  const pending = (await readRange(env, PK.kind, now - (SETTLE_LOOKBACK_DAYS + 1) * DAY, now + 7 * DAY, PK.key, PK.at, newerPick)).filter((x) => x.status === "pending" && keptPick(x) && x.p.nowOff !== true && Number(x.p && x.p.eventDate) < now - 30 * 60e3 && Number(x.p.eventDate) > now - SETTLE_LOOKBACK_DAYS * DAY);
  const verdicts = new Map();
  let srUsed = 0; const srRows = new Map(), mute = [];
  const open = (await readRange(env, LG.kind, now - 7 * DAY, now, LG.key, LG.at)).filter((x) => !x.result && Number(x.start) < now - 45 * 60e3 && Number(x.start) > now - 7 * DAY);
  /* Design: the look-ups of a pass go to the matches not asked about for the longest time, and a match a day past its start
     is asked again every 6 h only, so matches with no final can never use up the look-ups of the others */
  const due = new Map(), checks = (await getJson(env, SETTLE_CHECKS_KEY, null)).value || {};
  for (const [id, t] of [...pending.map((x) => [x.p.eventId, Number(x.p.eventDate)]), ...open.map((x) => [x.eventId, Number(x.start)])]) { if (due.has(id) || !(t < now - 45 * 60e3)) continue; if (!usable((await loadDays(env, daysAround(t), memo)).get(id))) due.set(id, t); }
  const turn = settleTurn(due, checks, now, SR_PER_PASS), seen = {}; due.forEach((_t, id) => { if (checks[id]) seen[id] = checks[id]; }); turn.forEach((id) => { seen[id] = now; });
  if (turn.size || Object.keys(checks).length !== Object.keys(seen).length) await putJson(env, SETTLE_CHECKS_KEY, seen);
  const srRow = async (id) => { if (srRows.has(id)) return srRows.get(id); if (!turn.has(id)) return null; srUsed++; const m = await srMatch(id, 600); if (!m) mute.push(id); const r = srRowOf(m, id); srRows.set(id, r); return r; };
  let opt = null; const optOf = async () => opt || (opt = { mtbPossible: mtbPossibleOf(((await getJson(env, "derived.json", null)).value || {}).cats) });
  for (const x of pending) { const rows = await loadDays(env, daysAround(Number(x.p.eventDate)), memo); const own = rows.get(x.p.eventId), row = usable(own) ? own : Number(x.p.eventDate) < now - 45 * 60e3 ? await srRow(x.p.eventId) : null; const s = settleFromRow(x.p, row, row && isRetiredStatus(row.st) ? await optOf() : null); if (s) verdicts.set(x.sig, s); }
  if (verdicts.size) await writeRows(env, PK.kind, pending.filter((x) => verdicts.has(x.sig)), PK.key, PK.time, (r, x) => { const s = verdicts.get(x.sig); if (!r || !s || r.status !== "pending" || !sameBet(r.p, x.p)) { settled.delete(x.sig); return undefined; } /* the result of the old line never goes to a pick that was moved meanwhile */ r.status = s.status; r.actual = s.actual; if (s.score) r.score = s.score; r.settled = Date.now(); r.note = s.note; r.by = "worker"; settled.set(x.sig, pushItemOf(r.p, s.status, s.actual)); return r; });
  const results = new Map();
  for (const x of open) { const rows = await loadDays(env, daysAround(Number(x.start)), memo); const own = rows.get(x.eventId), r = ledgerResultOf(usable(own) ? own : await srRow(x.eventId)); if (r) results.set(x.eventId, r); }
  if (results.size) await writeRows(env, LG.kind, open.filter((x) => results.has(x.eventId)), LG.key, LG.time, (r, x) => { if (!r || r.result) { resultIds.delete(x.eventId); return undefined; } r.result = results.get(r.eventId); r.resAt = Date.now(); resultIds.add(x.eventId); return r; });
  /* the source gave no answer at all: it is asked again within the hour, not six hours later */
  if (mute.length) await putJson(env, SETTLE_CHECKS_KEY, Object.assign(seen, Object.fromEntries(mute.map((id) => [id, now - 5 * 3600e3]))));
  return { picks: settled.size, ledger: resultIds.size, pendingChecked: pending.length, ledgerChecked: open.length, sportradar: srUsed, notify: [...settled.values()] };
}

export function prunePlayers(p, now) { const cut = now - PLAYER_KEEP_DAYS * DAY; let n = 0; Object.keys(p).forEach((k) => { const a = p[k]; if (!Array.isArray(a) || !a.length || !(Math.max(...a.map((x) => Number(x && x.t) || 0)) >= cut)) { delete p[k]; n++; } }); return n; }
export function oldFinalsKeys(keys, now) { const cut = utcDay(now - FINALS_KEEP_DAYS * DAY); return keys.filter((k) => { const m = /finals\/(\d{4}-\d{2}-\d{2})\.json$/.exec(k); return m && m[1] < cut; }); }
const levelOf = (cat) => /^(atp|wta)$/i.test(cat) ? "main" : /challenger|125k/i.test(cat) ? "challenger" : "other";
/* Design: A league that performs poorly is paused by itself and reopened by itself when its shadow picks win again. */
export const TRUST_KEY = "league-trust.json", TRUST_EVERY = 3600e3;
function finalFromResult(res) {
  if (!res || res.void || !Array.isArray(res.sets) || !res.sets.length) return null; /* called off: never graded, also with sets */
  const sets = res.sets.map((x) => (Array.isArray(x) && x.length >= 2 ? [Number(x[0]), Number(x[1])] : [NaN, NaN])), n = sets.length, mtb = !!res.mtb;
  if (sets.some((x) => !x.every((y) => Number.isInteger(y) && y >= 0) || x[0] === x[1])) return null; /* one broken set never stops the learning */
  let gA = 0, gB = 0, sa = 0, sb = 0;
  sets.forEach((x, i) => { if (x[0] > x[1]) sa++; else sb++; if (mtb && i === n - 1) { if (x[0] > x[1]) gA++; else gB++; } else { gA += x[0]; gB += x[1]; } });
  return { sets, sa, sb, gA, gB, total: gA + gB, nsets: n, mtb };
}
/* Design: a whole-number line is played with the half point in the pick's favour (OVER 22 as 21.5, UNDER 22 as 22.5), so it is graded there */
export function playedLine(side, line) { const n = Number(line); return line !== null && line !== undefined && line !== "" && typeof line !== "boolean" && Number.isInteger(n) ? n + (side === "OVER" || side === "B" ? -0.5 : 0.5) : line; }
/* a market that stands twice in one match counts once */
export const onceEach = (list) => { const seen = new Set(); return list.filter((q) => { if (!q || seen.has(String(q.k))) return false; seen.add(String(q.k)); return true; }); };
export function trustRowsOfLedger(recs) {
  const out = [];
  (recs || []).forEach((r) => {
    const f = r && r.league && finalFromResult(r.result); if (!f || !Array.isArray(r.markets)) return;
    onceEach(r.markets).forEach((q) => {
      const pick = q && (q.heldPick || q.pick); if (!pick || pick === "NO PLAY" || !q.side || REMOVED_MARKETS.has(String(q.k))) return;
      const g = gradeOf({ marketKey: q.k, side: q.side, line: playedLine(q.side, q.line) }, actualOf(q.k, f)); if (g !== "win" && g !== "loss") return;
      out.push({ lg: r.league, t: Number(r.start), win: g === "win", play: true });
    });
  });
  return out;
}
/* the settled picks of all versions, each with the settings it was made under, for the Config lab */
const LAB_NAME = { tg: "Total match games", gh: "Game handicap", pa: "Player A games", pb: "Player B games", sh: "Set handicap", ft: "First set total games", fh: "First set handicap" };
export function labRows(recs) {
  const out = [];
  (recs || []).forEach((r) => {
    const f = r && r.league && finalFromResult(r.result); if (!f || !Array.isArray(r.markets)) return;
    onceEach(r.markets).forEach((q) => {
      if (!q || !LAB_NAME[q.k] || !q.pick || q.pick === "NO PLAY" || !q.side) return;
      const g = gradeOf({ marketKey: q.k, side: q.side, line: playedLine(q.side, q.line) }, actualOf(q.k, f)); if (g !== "win" && g !== "loss") return;
      out.push({ win: g === "win", set: { "Rule of the engine": ruleName(String((r.fin && r.fin.m) || "")), "Formula": r.build, "Strength model": r.model, ["Minimum edge, " + r.league + ", " + LAB_NAME[q.k]]: q.me === null || q.me === undefined ? "" : Math.round(1000 * Number(q.me)) / 10 } });
    });
  });
  return out;
}
export async function leagueTrustPass(env, now) {
  now = now || Date.now();
  const every = await readRange(env, LG.kind, now - LEAGUE_TRUST_RULES.WINDOW_DAYS * DAY, now, LG.key, LG.at);
  const kept = await getJson(env, TRUST_KEY, null); if (kept.unreadable) throw new Error("store_corrupt:" + TRUST_KEY); /* a pause is not forgotten because its file can not be read */
  let prev = kept.value; const { mv, recs } = sameFormula(every, prev && prev.mv), rows = trustRowsOfLedger(recs);
  if (prev && mv && prev.mv !== mv) prev = { leagues: {}, log: Object.keys(prev.leagues || {}).filter((lg) => ["paused", "probation"].includes((prev.leagues[lg] || {}).state)).map((lg) => ({ at: now, lg, from: prev.leagues[lg].state, to: "new", why: "new formula: the record starts again" })).concat(prev.log || []) };
  const next = Object.assign(evaluateLeagues(rows, prev, now), { mv: mv || (prev && prev.mv) || "", config: configLab(labRows(every)) });
  await putJson(env, TRUST_KEY, next);
  return { rows: rows.length, counts: next.counts };
}
