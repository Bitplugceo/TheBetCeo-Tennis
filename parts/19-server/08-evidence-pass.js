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
  const due = events.filter((e) => e.t - now <= 75 * 60e3 && e.t >= now - 15 * 60e3).sort((a, b) => a.t - b.t);
  const soon = due.slice(0, 60), dropped = Math.max(0, due.length - soon.length); /* cap drop is reported, never silent */
  const rows = [];
  for (const e of soon) {
    const main = {};
    for (const [k, v] of Object.entries(e.M || {})) { const x = Array.isArray(e.L) && e.L[v[0]]; if (x) main[k + "|" + x[1]] = 1; }
    const copies = await booksRead(env, e.id, now); /* R2 copies already read; no book is asked */
    if (Array.isArray(e.L) && e.L.length) copies.push({ book: "sportybet", at: Number(e.la) || now, start: e.t, L: e.L });
    rows.push(...closingRowsFor({ id: e.id, t: e.t, cat: e.cat, tn: e.tn, main }, copies, now));
  }
  const written = await writeEvidenceRows(env, rows, "evidence/closing");
  return Object.assign(closingCounts(rows), written, { dropped });
}

