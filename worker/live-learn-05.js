/* Split part 5 of 5 of worker/live-learn.js (maximum-split pilot; behaviour unchanged). */
import { leagueGroup } from "./shadow-core.js";
import TNEngine from "../engine/tn-engine.js";
import { closeOf } from "./closing.js";
import { clamp, num, powerDevig } from "./live-learn-01.js";
export function settledLearnRows(records, closingRows) {
  const closes = new Map();
  (Array.isArray(closingRows) ? closingRows : []).forEach((r) => {
    if (!r || r.missed) return;
    const k = r.fixtureId + "|" + r.marketKey + "|" + r.line;
    if (!closes.has(k)) closes.set(k, []);
    closes.get(k).push(r);
  });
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
      if (p !== null) calibRows.push({ market: mk.k, group, p, pMarket: num(mk.pMarket), y });
      const sideFirst = mk.side === "A" || mk.side === "OVER";
      if (num(mk.paid) > 1 && num(mk.qLo) !== null) {
        const qLoSide = sideFirst ? mk.qLo : 1 - (num(mk.qHi) !== null ? mk.qHi : mk.qLo);
        const push = num(mk.push) || 0, ySide = sideFirst ? y : 1 - y;
        let clv = null;
        const close = closeOf(closes.get(rec.eventId + "|" + mk.k + "|" + (num(mk.chosenLine) !== null ? mk.chosenLine : mk.line)) || [], num(rec.start) || 0);
        if (close && num(close.priceSide) > 1 && num(close.priceOther) > 1) {
          const fairFirst = powerDevig(close.priceSide, close.priceOther)[0];
          clv = mk.paid * (sideFirst ? fairFirst : 1 - fairFirst) - 1;
        }
        marginRows.push({ group, market: mk.k, evLo: (1 - push) * (qLoSide * mk.paid - 1),
          ret: ySide ? (1 - push) * (mk.paid - 1) : -(1 - push), clv });
      }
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
