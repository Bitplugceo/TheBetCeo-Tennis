/* Split part 3 of 4 of worker/shadow-core.js (maximum-split pilot; behaviour unchanged). */
import TNEngine from "../engine/tn-engine.js";
import { closeOf } from "./closing.js";
import { PROMOTION_BAR, leagueGroup, num } from "./shadow-core-01.js";
import { calibrationFit, llOf, noPush } from "./shadow-core-02.js";
export function cellStats(rows) { /* rows: {match, gain, p, y, qLo, qHi, clv, start, league} */
  const n = rows.length, matches = new Set(rows.map((r) => r.match)).size;
  const mean = n ? rows.reduce((s, r) => s + r.gain, 0) / n : 0;
  const per = new Map();
  rows.forEach((r) => { const q = per.get(r.match) || [0, 0]; q[0] += r.gain; q[1]++; per.set(r.match, q); });
  const G = per.size;
  const se = G > 1 && n ? Math.sqrt([...per.values()].reduce((s, [sum, m]) => s + (sum - m * mean) ** 2, 0) * G / (G - 1)) / n : null;
  const covRows = rows.filter((r) => r.qLo !== null && r.qHi !== null);
  const coverage = covRows.length ? { n: covRows.length,
    rate: covRows.reduce((s, r) => s + r.y, 0) / covRows.length,
    meanLo: covRows.reduce((s, r) => s + r.qLo, 0) / covRows.length,
    meanHi: covRows.reduce((s, r) => s + r.qHi, 0) / covRows.length } : null;
  if (coverage) coverage.covered = coverage.rate >= coverage.meanLo && coverage.rate <= coverage.meanHi;
  const clvRows = rows.filter((r) => r.clv !== null);
  const clvMean = clvRows.length ? clvRows.reduce((s, r) => s + r.clv, 0) / clvRows.length : null;
  const clvSe = clvRows.length > 1 ? Math.sqrt(clvRows.reduce((s, r) => s + (r.clv - clvMean) ** 2, 0) / (clvRows.length - 1) / clvRows.length) : null;
  const starts = rows.map((r) => r.start).filter((t) => t > 0);
  return { rows: n, matches, gain: mean, se, calibration: calibrationFit(rows.map((r) => [r.p, r.y])),
    coverage, clv: { n: clvRows.length, mean: clvMean, lower95: clvMean !== null && clvSe !== null ? clvMean - 1.96 * clvSe : null },
    spanDays: starts.length ? (Math.max(...starts) - Math.min(...starts)) / 864e5 : 0,
    tournaments: new Set(rows.map((r) => r.league)).size };
}
export function promotionJudge(records, closingRows, flags) {
  const bar = PROMOTION_BAR, cells = new Map();
  const closes = new Map();
  for (const r of Array.isArray(closingRows) ? closingRows : []) {
    if (!r || r.missed) continue;
    const key = r.fixtureId + "|" + r.marketKey + "|" + r.line;
    if (!closes.has(key)) closes.set(key, []);
    closes.get(key).push(r);
  }
  for (const rec of Array.isArray(records) ? records : []) {
    const sets = rec && rec.result && Array.isArray(rec.result.sets) ? rec.result.sets : null;
    if (!sets || !sets.length || !rec.windows) continue;
    const finalSets = sets.map((s, i) => [s[0], s[1], rec.result.mtb && i === sets.length - 1 ? "mtb" : ""]);
    const group = leagueGroup(rec.cat, rec.league), incumbent = rec.windows.p5 ? "p5" : "5";
    for (const cand of ["x5", "q5", "v5", "t5", "l5", "y5", "z5"]) { /* Batch 5 context candidates judged on the same §9.3 cells */
      if (!Array.isArray(rec.windows[cand]) || !Array.isArray(rec.windows[incumbent])) continue;
      for (const qc of rec.windows[cand]) {
        const qi = rec.windows[incumbent].find((x) => x.k === qc.k);
        const mk = (rec.markets || []).find((x) => x.k === qc.k);
        if (!qi || !mk || num(mk.line) === null || num(qc.s1) === null || num(qi.s1) === null) continue;
        let g; try { g = TNEngine.gradeMarket(qc.k, ["gh", "sh", "fh"].includes(qc.k) ? "A" : "OVER", mk.line, finalSets); } catch (_e) { continue; }
        if (g !== "win" && g !== "loss") continue;
        const y = g === "win" ? 1 : 0, p = noPush(qc);
        /* CLV of the candidate's would-play rows only; taken price read, never output */
        let clv = null;
        const taken = num(mk.paid) > 1 ? num(mk.paid) : mk.shadowPrice && mk.shadowPrice.status === "PRICED" ? num(mk.shadowPrice.price) : null;
        const sideFirst = mk.side === "A" || mk.side === "OVER";
        const qSide = sideFirst ? p : 1 - p;
        if (taken && qSide * taken > 1) {
          const close = closeOf(closes.get(rec.eventId + "|" + qc.k + "|" + mk.line) || [], num(rec.start) || 0);
          if (close && num(close.priceSide) > 1 && num(close.priceOther) > 1) {
            const fairFirst = (1 / close.priceSide) / (1 / close.priceSide + 1 / close.priceOther);
            clv = taken * (sideFirst ? fairFirst : 1 - fairFirst) - 1;
          }
        }
        const key = cand + "|" + group + "|" + qc.k;
        if (!cells.has(key)) cells.set(key, { candidate: cand, leagueGroup: group, market: qc.k, rows: [] });
        cells.get(key).rows.push({ match: rec.eventId, gain: llOf(noPush(qi), y) - llOf(p, y), p, y,
          qLo: num(qc.qLo), qHi: num(qc.qHi), clv, start: num(rec.start) || 0, league: String(rec.league || rec.cat || "") });
      }
    }
  }
  const out = [];
  for (const cell of cells.values()) {
    const rows = cell.rows.slice().sort((a, b) => a.start - b.start);
    const st = cellStats(rows);
    const half = Math.floor(rows.length / 2);
    const windows = [cellStats(rows.slice(0, half)), cellStats(rows.slice(half))];
    const reasons = [], small = bar.smallGroups.includes(cell.leagueGroup);
    const minMatches = small ? bar.minMatchesSmall : bar.minMatches;
    if (st.matches < minMatches) reasons.push("n<" + minMatches + " matches (" + st.matches + ")");
    if (st.spanDays < bar.minSpanDays) reasons.push("span<" + bar.minSpanDays + "d");
    if (st.tournaments < bar.minTournaments) reasons.push("tournaments<" + bar.minTournaments);
    windows.forEach((w, i) => { if (!(w.se !== null && w.gain > Math.max(bar.z * w.se, bar.minGain))) reasons.push("window" + (i + 1) + " gain bar"); });
    if (!st.calibration) reasons.push("calibration unmeasured");
    else {
      if (st.calibration.slope < bar.slope[0] || st.calibration.slope > bar.slope[1]) reasons.push("calibration slope");
      if (Math.abs(st.calibration.intercept) > bar.interceptMax) reasons.push("calibration intercept");
    }
    if (!st.coverage || !st.coverage.covered) reasons.push("interval coverage");
    if (st.clv.n < bar.clvMinN || st.clv.lower95 === null || st.clv.lower95 <= bar.clvLowerMin) reasons.push("clv bar (n=" + st.clv.n + ")");
    const calibBreach = st.calibration && (st.calibration.slope < bar.slope[0] || st.calibration.slope > bar.slope[1] || Math.abs(st.calibration.intercept) > bar.interceptMax);
    const covBreach = st.coverage && st.coverage.n >= 100 && !st.coverage.covered;
    const harm = st.matches >= bar.demoteMinMatches && ((st.se !== null && st.gain < -bar.harmZ * st.se) || calibBreach || covBreach);
    out.push({ candidate: cell.candidate, leagueGroup: cell.leagueGroup, market: cell.market,
      flag: (flags && flags[cell.candidate + "|" + cell.leagueGroup + "|" + cell.market]) || (flags && flags[cell.candidate]) || "serve",
      rows: st.rows, matches: st.matches, gain: st.gain, se: st.se, spanDays: Math.round(st.spanDays),
      tournaments: st.tournaments, calibration: st.calibration, coverage: st.coverage, clv: st.clv,
      windows: windows.map((w) => ({ matches: w.matches, gain: w.gain, se: w.se })),
      verdict: reasons.length ? "shadow" : "pass", harm, reasons });
  }
  out.sort((a, b) => (a.candidate + a.leagueGroup + a.market).localeCompare(b.candidate + b.leagueGroup + b.market));
  return { v: 1, bar: { minMatches: bar.minMatches, minMatchesSmall: bar.minMatchesSmall, z: bar.z, ownerPreapproved: bar.ownerPreapproved },
    cells: out, actions: { promoted: 0, demoted: 0 } };
}
