/* Split part 5 of 5 of worker/live-learn.js (maximum-split pilot; behaviour unchanged). */
import { leagueGroup } from "./shadow-core.js";
import TNEngine from "../engine/tn-engine.js";
import { clamp, num } from "./live-learn-01.js";
export function settledLearnRows(records, closingRows) {
  const calibRows = [], marginRows = [], speedBy = new Map();
  for (const rec of Array.isArray(records) ? records : []) {
    const sets = rec && rec.result && Array.isArray(rec.result.sets) ? rec.result.sets : null;
    if (!sets || !sets.length) continue;
    const finalSets = sets.map((s, i) => [s[0], s[1], rec.result.mtb && i === sets.length - 1 ? "mtb" : ""]);
    const group = leagueGroup(rec.cat, rec.league);
    const actualTotal = sets.reduce((sum, s) => sum + (Number(s[0]) || 0) + (Number(s[1]) || 0), 0);
    for (const mk of rec.markets || []) {
      if (!mk || num(mk.line) === null) continue;
      let g; try { g = TNEngine.gradeMarket(mk.k, ["gh", "sh", "fh"].includes(mk.k) ? "A" : "OVER", mk.line, finalSets); } catch (_e) { continue; }
      if (g !== "win" && g !== "loss") continue;
      const y = g === "win" ? 1 : 0;
      const win = rec.windows && (rec.windows[rec.chosenModel] || rec.windows.x5 || rec.windows.q5 || rec.windows.p5 || rec.windows["5"]);
      const q = Array.isArray(win) ? win.find((x) => x.k === mk.k) : null;
      const p = q && num(q.s1) !== null ? clamp(q.s1 / Math.max(1e-9, 1 - (num(q.push) || 0)), 1e-6, 1 - 1e-6) : null;
      if (p !== null) calibRows.push({ market: mk.k, group, p, y });
      if (mk.k === "tg" && num(mk.proj) > 0 && rec.league) {
        const signal = clamp(-(actualTotal - mk.proj) / mk.proj, -0.5, 0.5);
        const o = speedBy.get(rec.league) || { sum: 0, n: 0 };
        o.sum += signal; o.n++; speedBy.set(rec.league, o);
      }
    }
  }
  const courtSpeed = {};
  speedBy.forEach((o, league) => {
    courtSpeed[league] = { speed: Math.round(clamp(o.sum / o.n, -0.5, 0.5) * (o.n / (o.n + 12)) * 1e4) / 1e4,
      n: o.n, provenance: "live_settled_totals_residual_placeholder" };
  });
  return { calibRows, marginRows, courtSpeed };
}
