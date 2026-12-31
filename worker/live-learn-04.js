/* Split part 4 of 5 of worker/live-learn.js (maximum-split pilot; behaviour unchanged). */
import { leagueGroup } from "./shadow-core.js";
import { LIVE_LEARN_CONST, clamp, num } from "./live-learn-01.js";
import { GRADE_RANK } from "./live-learn-03.js";
export function rankJointLegs(legsIn, opt) {
  const minGrade = GRADE_RANK[String(opt && opt.minGrade || "B").toUpperCase()] || 2;
  const legs = (Array.isArray(legsIn) ? legsIn : []).filter((l) => l && num(l.p) !== null
    && (GRADE_RANK[String(l.grade || "").toUpperCase()] || 0) >= minGrade);
  const evLoOf = (l) => { const q = clamp(num(l.qLo) !== null ? l.qLo : l.p, 0.001, 0.999);
    return num(l.price) > 1 ? (1 - (num(l.push) || 0)) * (q * l.price - 1) : -Infinity; };
  const sorted = legs.slice().sort((a, b) => evLoOf(b) - evLoOf(a));
  const out = [], games = new Set(), chosen = [];
  for (const l of sorted) {
    if (games.has(String(l.game))) continue;
    games.add(String(l.game));
    /* correlation haircut vs legs already chosen: shared league/market/player */
    let hair = 0;
    chosen.forEach((c) => {
      if (c.league && c.league === l.league) hair += LIVE_LEARN_CONST.jointRhoLeague;
      if (c.market && c.market === l.market) hair += LIVE_LEARN_CONST.jointRhoMarket;
      (Array.isArray(l.players) ? l.players : []).forEach((p) => { if (Array.isArray(c.players) && c.players.includes(p)) hair += LIVE_LEARN_CONST.jointRhoPlayer; });
    });
    const qLo = clamp(num(l.qLo) !== null ? l.qLo : l.p, 0.001, 0.999);
    /* evp is the marginal lower bound: correlation moves the joint chance,
       not a leg's own EV, so the haircut lives in jointEvp only and can
       never throw a paying leg off the slip (page mirror: tnJointAdjust) */
    const evp = qLo;
    const jointEvp = clamp(qLo * (1 - Math.min(0.6, hair)), 0.001, qLo);
    const row = Object.assign({}, l, { qLo, evp, jointEvp, evLo: evLoOf(l), jointHaircut: Math.round(hair * 1e4) / 1e4 });
    out.push(row); chosen.push(l);
  }
  return out;
}

/* ---- M23 drift / rollback / storage budget -------------------------------- */
export function driftReport(judge, report) {
  const alarms = [];
  ((judge && judge.cells) || []).forEach((c) => {
    const key = c.candidate + "|" + c.leagueGroup + "|" + c.market;
    if (c.harm) alarms.push({ kind: "harm", key, action: "demote_to_shadow" });
    if (c.coverage && c.coverage.n >= 100 && !c.coverage.covered) alarms.push({ kind: "coverage", key, n: c.coverage.n, action: "widen_interval_review" });
    if (c.clv && c.clv.n >= 50 && c.clv.lower95 !== null && c.clv.lower95 < -0.02) alarms.push({ kind: "clv", key, n: c.clv.n, action: "margin_review" });
    if (c.calibration && (c.calibration.slope < 0.8 || c.calibration.slope > 1.25 || Math.abs(c.calibration.intercept) > 0.1) && c.matches >= 100)
      alarms.push({ kind: "calibration", key, action: "refit_or_demote" });
  });
  const cov = report && report.intervalCoverage;
  if (cov) Object.entries(cov).forEach(([key, v]) => {
    if (v && v.n >= 100 && v.covered === false && !alarms.some((a) => a.kind === "coverage" && a.key.endsWith(key)))
      alarms.push({ kind: "coverage", key, n: v.n, action: "widen_interval_review" });
  });
  return { alarms, alarmCount: alarms.length };
}
export function rollbackFlag(flags, key, at) {
  const next = Object.assign({}, flags || {});
  const before = next[key] || "serve";
  next[key] = "shadow";
  const hash = [...JSON.stringify(next)].reduce((h, ch) => ((h * 31 + ch.charCodeAt(0)) >>> 0), 7).toString(16);
  return { flags: next, artefact: { version: "flags-" + hash, at: num(at) || Date.now(), rolledBack: key, from: before, to: "shadow" } };
}
export function storageBudget(input) {
  const inp = input || {}, C = LIVE_LEARN_CONST;
  const puts = num(inp.putsEstimate), gets = num(inp.getsEstimate);
  const putsPct = puts !== null ? Math.round(puts / C.r2FreePuts * 1000) / 10 : null;
  const getsPct = gets !== null ? Math.round(gets / C.r2FreeGets * 1000) / 10 : null;
  const pct = Math.max(putsPct || 0, getsPct || 0);
  return { estimate: true, putsPct, getsPct, budgetPct: pct, alarm: pct >= C.storageAlarmPct,
    action: pct >= C.storageAlarmPct ? "shed_shadow_strata_first" : "none" };
}

/* ---- Batch 5 gaps: court-speed feed-back + profile inventory -------------- */
export function courtSpeedTermC(state) {
  if (!state || num(state.speed) === null || !(Number(state.n) > 0)) return 0;
  const shrink = Number(state.n) / (Number(state.n) + 12);
  return clamp(LIVE_LEARN_CONST.courtSpeedTermK * clamp(state.speed, -0.5, 0.5) * shrink, -0.08, 0.08);
}
export const PROFILE_FIELDS = ["height", "heightCm", "weight", "birthDate", "dateOfBirth", "age", "hand", "plays", "backhand", "turnedPro"];
export function profileInventory(payloads) {
  const list = Array.isArray(payloads) ? payloads : [];
  const seen = {};
  PROFILE_FIELDS.forEach((f) => { seen[f] = 0; });
  const walk = (v, depth) => {
    if (!v || typeof v !== "object" || depth > 4) return;
    Object.entries(v).forEach(([k, val]) => {
      if (PROFILE_FIELDS.includes(k) && val !== null && val !== undefined && val !== "") seen[k]++;
      if (val && typeof val === "object") walk(val, depth + 1);
    });
  };
  list.forEach((p) => walk(p, 0));
  return { payloads: list.length, seen, known: PROFILE_FIELDS.filter((f) => seen[f] > 0) };
}

/* settled ledger records -> learning rows (calibration, margin, court-speed).
   Prices read for EV/CLV maths only, never copied into outputs. */
