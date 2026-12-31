/* PART of worker/backend.js. */
/* Batch 2 evidence pass (31 Dec 2026): registries, closing capture and daily coverage from
   payloads/copies already read in this cron pass. Zero added upstream requests, recording
   only, counts only in every log/report. Runs inside cronPass, before the books reader's
   turn deletes ended games' copies. Rollback: EVIDENCE_FLAGS off in worker/registry.js. */
import { buildIdentityRegistry, buildTournamentRegistry, identityCounts, tournamentCounts, hashOf, EVIDENCE_FLAGS, EVIDENCE_RETENTION_DAYS } from "./registry.js";
import { closingRowsFor, closingCounts } from "./closing.js";
import { predictionEvidenceRow, writeEvidenceRows, dailyCoverageReport, mergeCounters, intervalCoverageCounters } from "./evidence.js";
import { promotionJudge, applyPromotion, LIVE_FLAGS } from "./shadow-core.js";
import { metFetch } from "./context.js";
import { fitHierCalibration, calibrationDemotions, learnEvMargins, leagueMonitor, driftReport, storageBudget, settledLearnRows } from "./live-learn.js";
import { booksRead } from "./books.js";

const EVIDENCE_DAY = (t) => new Date(t).toISOString().slice(0, 10);
export async function recordPredictionEvidence(env, records) {
  if (EVIDENCE_FLAGS.predictions !== "shadow" || !hasStore(env)) return { written: 0, refused: 0, off: true };
  return writeEvidenceRows(env, (records || []).map(predictionEvidenceRow).filter(Boolean), "evidence/predictions");
}

async function registryStep(env, events, now) {
  const idObs = [], tnObs = [];
  for (const e of events) {
    if (e.h) idObs.push({ id: e.hid, name: e.h, source: "fixture", at: now });
    if (e.a) idObs.push({ id: e.aid, name: e.a, source: "fixture", at: now });
    if (e.tid) tnObs.push({ tid: e.tid, name: (e.cat ? e.cat + " - " : "") + (e.tn || ""), cat: e.cat, qualifying: e.ql === 1 ? true : undefined,
      surface: e.kept && e.kept.surface || undefined, indoor: e.kept && typeof e.kept.indoor === "boolean" ? e.kept.indoor : undefined,
      bestOf: e.kept && e.kept.bestOf || undefined, source: "fixture", at: now });
  }
  const out = {};
  for (const [key, build, obs, counts] of [
    ["registry/players.json", buildIdentityRegistry, idObs, identityCounts],
    ["registry/tournaments.json", buildTournamentRegistry, tnObs, tournamentCounts],
  ]) {
    const before = (await getJson(env, key, null)).value;
    const next = build(obs, before, now);
    /* rewritten only when the content changed (the timestamp alone is no change) */
    const strip = (v) => { const c = JSON.parse(JSON.stringify(v || {})); delete c.at; return hashOf(c); };
    if (!before || strip(before) !== strip(next)) await putJson(env, key, next);
    out[key.includes("players") ? "identity" : "tournaments"] = counts(next);
  }
  return out;
}

async function closingStep(env, events, now) {
  if (EVIDENCE_FLAGS.closing !== "shadow") return { off: true };
  const soon = events.filter((e) => e.t > now && e.t - now <= 75 * 60e3).sort((a, b) => a.t - b.t).slice(0, 60);
  const rows = [];
  for (const e of soon) {
    const main = {};
    for (const [k, v] of Object.entries(e.M || {})) { const x = Array.isArray(e.L) && e.L[v[0]]; if (x) main[k + "|" + x[1]] = 1; }
    const copies = await booksRead(env, e.id, now); /* R2 copies already read; no book is asked */
    if (Array.isArray(e.L) && e.L.length) copies.push({ book: "sportybet", at: Number(e.la) || now, start: e.t, L: e.L });
    rows.push(...closingRowsFor({ id: e.id, t: e.t, cat: e.cat, tn: e.tn, main }, copies, now));
  }
  const written = await writeEvidenceRows(env, rows, "evidence/closing");
  return Object.assign(closingCounts(rows), written);
}

export async function evidencePass(env, snap, now) {
  if (!hasStore(env)) return { ok: false, error: "no_store" };
  const events = snap && Array.isArray(snap.events) ? snap.events : [];
  const out = { flags: Object.assign({}, EVIDENCE_FLAGS) };
  out.registry = await registryStep(env, events, now);
  out.closing = await closingStep(env, events, now);
  /* daily coverage: this pass's served-list counters summed into the day file (counts only) */
  if (snap && snap.coverage) {
    const day = EVIDENCE_DAY(now);
    await update(env, "evidence/coverage/" + day + ".json", { v: 1, day, passes: 0, counters: null }, (v) => {
      v.passes = (Number(v.passes) || 0) + 1;
      const cov = Object.assign({}, snap.coverage); delete cov.at; v.counters = v.counters ? mergeCounters(v.counters, cov) : cov;
      v.registry = out.registry; v.closing = out.closing; v.at = now;
    });
    out.coverageDay = day;
  }
  /* retention prune once a day, first pass of the UTC day: evidence 730d, coverage 400d */
  const d = new Date(now);
  if (d.getUTCHours() === 0 && d.getUTCMinutes() < 5) {
    out.pruned = {
      predictions: await pruneShards(env, "evidence/predictions", EVIDENCE_RETENTION_DAYS.predictions, now),
      closing: await pruneShards(env, "evidence/closing", EVIDENCE_RETENTION_DAYS.closing, now),
      coverage: await pruneShards(env, "evidence/coverage", EVIDENCE_RETENTION_DAYS.coverage, now),
    };
  }
  return out;
}

/* counts-only daily report; no price value can stand in it (dailyCoverageReport) */
export async function evidenceReportRoute(env, url, json) {
  if (!hasStore(env)) return json({ ok: false, error: "no_store" }, 503);
  const day = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("day") || "") ? url.searchParams.get("day") : EVIDENCE_DAY(Date.now());
  const cov = (await getJson(env, "evidence/coverage/" + day + ".json", null)).value;
  const players = (await getJson(env, "registry/players.json", null)).value;
  const tours = (await getJson(env, "registry/tournaments.json", null)).value;
  const closing = await readRange(env, "evidence/closing", Date.parse(day + "T00:00:00Z"), Date.parse(day + "T23:59:59Z"), (r) => r.closeId, (r) => r.capturedAt).catch(() => []);
  const predictions = await readRange(env, "evidence/predictions", Date.parse(day + "T00:00:00Z"), Date.parse(day + "T23:59:59Z"), (r) => r.predId, (r) => r.madeAt).catch(() => []);
  /* Batch 4: settled ledger (180d) + closing rows feed interval coverage and the
     §9.3 promotion judge; counts/means only, flags reported, nothing serves */
  const dayEnd = Date.parse(day + "T23:59:59Z");
  const settled = await readRange(env, "ledger", dayEnd - 180 * 864e5, dayEnd, (r) => r.eventId, (r) => Number(r.at) || 0).catch(() => []);
  const closingAll = await readRange(env, "evidence/closing", dayEnd - 180 * 864e5, dayEnd, (r) => r.closeId, (r) => r.capturedAt).catch(() => []);
  const stored = (await getJson(env, "evidence/live-flags.json", null)).value;
  const judge = promotionJudge(settled, closingAll, (stored && stored.flags) || LIVE_FLAGS);
  const applied = applyPromotion((stored && stored.flags) || LIVE_FLAGS, judge);
  await putJson(env, "evidence/live-flags.json", { v: 1, at: Date.now(), flags: applied.flags, actions: applied.actions });
  /* Batch 6 live learning report: calibration cells/curves, EV margins, league
     monitor, drift alarms, storage budget estimate, court-speed editions.
     Counts/means only; no price value stands in it. */
  const learn = settledLearnRows(settled, closingAll);
  const calib = fitHierCalibration(learn.calibRows);
  const trust = (await getJson(env, "league-trust.json", null)).value;
  const budget = storageBudget({ putsEstimate: predictions.length + closingAll.length, getsEstimate: null });
  const liveLearn = { calibration: { n: calib.n, cells: Object.fromEntries(Object.entries(calib.cells)
      .filter(([k]) => k.includes("|")).map(([k, c]) => [k, { n: c.n, live: c.live, curve: c.curve }])) ,
      demotions: calibrationDemotions(calib, learn.calibRows.slice(-400)) },
    margins: learnEvMargins(learn.marginRows), monitor: leagueMonitor(trust, judge.cells),
    drift: driftReport(judge, { intervalCoverage: intervalCoverageCounters(settled) }),
    storage: budget, courtSpeed: learn.courtSpeed };
  return json({ ok: true, passes: cov && cov.passes || 0, report: dailyCoverageReport({ day, coverage: cov && cov.counters,
    intervalCoverage: intervalCoverageCounters(settled),
    shadow: { settledRecords: settled.filter((r) => r.result && r.result.sets).length, cells: judge.cells, actions: applied.actions, flags: applied.flags },
    identity: identityCounts(players), tournaments: tournamentCounts(tours),
    predictions: { rows: predictions.length, shadowRows: predictions.filter((r) => r.qualityFlags && r.qualityFlags.includes("background")).length },
    closing: closingCounts(closing), liveLearn, puts: { day: budget.putsPct, budgetPct: budget.budgetPct, estimate: true } }) });
}

export async function weatherRoute(env, url, json) {
  const lat = Number(url.searchParams.get("lat")), lon = Number(url.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
    return json({ ok: false, error: "coords_required", weather: null }, 400);
  const key = "evidence/weather/" + lat.toFixed(2) + "_" + lon.toFixed(2) + ".json";
  const cache = hasStore(env) ? (await getJson(env, key, null)).value : null;
  const day = EVIDENCE_DAY(Date.now());
  const budgetCache = cache && cache.day === day ? cache : Object.assign({}, cache, { callsToday: 0, day });
  const out = await metFetch({ lat, lon }, budgetCache, Date.now());
  if (hasStore(env) && out.cache) await putJson(env, key, Object.assign({}, out.cache, { day }));
  return json({ ok: true, weather: out.weather, reason: out.reason, calls: out.calls });
}
