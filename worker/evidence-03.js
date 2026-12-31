/* Split part 3 of 3 of worker/evidence.js (maximum-split pilot; behaviour unchanged). */
import TNEngine from "../engine/tn-engine.js";
import { numOrNull } from "./evidence-01.js";

/* Batch 3 interval coverage (owner decision 18): settled shadow/ledger records only,
   pushes and void/retired out, counted by category|market. Counts and sums only.
   An 80% interval is covering when the outcome rate of the cell stands between the
   mean lower and mean upper bound; the cell n says how much that is worth. */
export function intervalCoverageCounters(records) {
  const byCell = {};
  for (const rec of Array.isArray(records) ? records : []) {
    const sets = rec && rec.result && Array.isArray(rec.result.sets) ? rec.result.sets : null;
    if (!sets || !sets.length) continue;
    const finalSets = sets.map((s, i) => [s[0], s[1], rec.result.mtb && i === sets.length - 1 ? "mtb" : ""]);
    for (const m of Array.isArray(rec.markets) ? rec.markets : []) {
      const qLo = numOrNull(m.qLo), qHi = numOrNull(m.qHi), line = numOrNull(m.chosenLine !== undefined && m.chosenLine !== null ? m.chosenLine : m.line);
      if (qLo === null || qHi === null || line === null || !m.side || !m.k) continue;
      let g; try { g = TNEngine.gradeMarket(m.k, m.side, line, finalSets); } catch (_e) { continue; }
      if (g !== "win" && g !== "loss") continue;
      const key = String(rec.cat || rec.league || "unknown") + "|" + m.k;
      const c = byCell[key] || (byCell[key] = { n: 0, wins: 0, sumLo: 0, sumHi: 0 });
      c.n++; if (g === "win") c.wins++; c.sumLo += qLo; c.sumHi += qHi;
    }
  }
  for (const c of Object.values(byCell)) {
    c.meanLo = c.n ? c.sumLo / c.n : null; c.meanHi = c.n ? c.sumHi / c.n : null;
    c.outcomeRate = c.n ? c.wins / c.n : null;
    c.covered = c.n ? c.outcomeRate >= c.meanLo && c.outcomeRate <= c.meanHi : null;
    delete c.sumLo; delete c.sumHi;
  }
  return { v: 1, byCell };
}
