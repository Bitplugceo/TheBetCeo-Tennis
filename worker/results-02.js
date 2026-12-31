/* Split part 2 of 3 of worker/results.js (maximum-split pilot; behaviour unchanged). */
import { AB, REMOVED_MARKETS, actualOf, finalOf, genderOf, gradeOf, isRetiredStatus, isVoidStatus, scoreOf, wonText } from "./results-01.js";
/* the smallest and the largest games difference a match that was given up could still have ended with, counted with the rules of a set */
export function gamesLeft(S, bo, mtb) {
  const need = (bo + 1) / 2, ENDS = [[6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 5], [7, 6]], full = (x) => ENDS.some((e) => (e[0] === x[0] && e[1] === x[1]) || (e[0] === x[1] && e[1] === x[0])); if (bo !== 3 && bo !== 5) return null;
  let wa = 0, wb = 0, d = 0, i = 0; const last = (n) => n === bo - 1;
  for (; i < S.length && full(S[i]) && !(last(i) && mtb); i++) { d += S[i][0] - S[i][1]; if (S[i][0] > S[i][1]) wa++; else wb++; }
  if (i < S.length - 1) return null; /* a set that is not over with another one after it: the score is not to be trusted */
  if (wa >= need || wb >= need) return [d, d];
  let lo = Infinity, hi = -Infinity; const cur = S[i] || null, any = [[6, 0], [7, 6], [6, 7], [0, 6]];
  const open = cur ? ENDS.concat(ENDS.map((e) => [e[1], e[0]])).filter((e) => e[0] >= cur[0] && e[1] >= cur[1]) : any, ends = last(i) && mtb ? open.concat([[1, 0], [0, 1]]) : open; if (!ends.length) return null;
  const go = (a, b, x, first) => { if (a >= need || b >= need) { lo = Math.min(lo, x); hi = Math.max(hi, x); return; } (first ? ends : any).forEach((e) => go(a + (e[0] > e[1] ? 1 : 0), b + (e[0] < e[1] ? 1 : 0), x + e[0] - e[1], false)); };
  go(wa, wb, d, true); return Number.isFinite(lo) ? [lo, hi] : null;
}
export function settleRetiredRow(p, row, opt) {
  if (!p || !row || REMOVED_MARKETS.has(p.marketKey)) return null;
  const _rawS = (row.g || []).map((s) => (Array.isArray(s) ? [Number(s[0]), Number(s[1])] : [NaN, NaN])), _okS = (s) => s.length === 2 && s.every((x) => Number.isInteger(x) && x >= 0) && !(s[0] === 0 && s[1] === 0), _badS = _rawS.findIndex((s) => !_okS(s)); const S = _badS < 0 ? _rawS : _rawS.slice(_badS + 1).some(_okS) ? [] : _rawS.slice(0, _badS);
  if (!_rawS.length) return null; /* without a score nothing can be said yet: the second source is asked, and a pick without any result is dropped after seven days */
  const score = S.map((s) => s.join("-")).join(" ") || "no games";
  const voidIt = (why) => ({ status: "void", actual: null, note: "retired (" + score + "): " + why });
  if (AB.has(p.marketKey)) {
    if (p.side !== "A" && p.side !== "B") return null;
    const bo = Number(p.bo || p.bestOf);
    const done = (x) => !!x && ((Math.max(x[0], x[1]) === 6 && Math.min(x[0], x[1]) <= 4) || (Math.max(x[0], x[1]) === 7 && (Math.min(x[0], x[1]) === 5 || Math.min(x[0], x[1]) === 6))), sound = S.every((x, i) => i === S.length - 1 || done(x)); /* a set that can not be over with another one after it: the score is not to be trusted */
    let lo = NaN, hi = NaN, now = NaN, whole = "";
    if (p.marketKey === "fh" && sound && S[0] && done(S[0])) { lo = hi = now = S[0][0] - S[0][1]; }
    if (p.marketKey === "sh" && sound && (bo === 3 || bo === 5)) {
      const need = (bo + 1) / 2, full = S.filter((x, i) => i < S.length - 1 || done(x));
      const wa = full.filter((x) => x[0] > x[1]).length, wb = full.filter((x) => x[1] > x[0]).length;
      lo = wa - need; hi = need - wb; now = wa - wb; if (wa >= need || wb >= need) lo = hi = now; /* already won: nothing is left open */
    }
    if (p.marketKey === "gh") { const mtb = !!(opt && typeof opt.mtbPossible === "function" && opt.mtbPossible(p)), r = S.length ? gamesLeft(S, bo, mtb) : null; const C = mtb && bo === 3 ? S.slice(0, 2) : S; /* points are not games */ if (r) { lo = r[0]; hi = r[1]; now = C.reduce((t, x) => t + x[0] - x[1], 0); whole = C.reduce((t, x) => t + x[0], 0) + " - " + C.reduce((t, x) => t + x[1], 0); } }
    const g = Number.isFinite(lo) ? gradeOf(p, lo) : null;
    if (g && g !== "push" && g === gradeOf(p, hi)) return { status: g, actual: now, score: p.marketKey === "gh" ? whole : p.marketKey === "fh" ? S[0].join(" - ") : wonText(S.filter((x, i) => i < S.length - 1 || done(x))), note: "retired (" + score + "): handicap already decided" };
    return voidIt("handicap not decided");
  }
  if (p.side !== "OVER" && p.side !== "UNDER") return null;
  const line = Number(p.line); if (!Number.isFinite(line)) return null;
  let a, decided;
  if (p.marketKey === "ft") {
    const s = S[0] || null, w = s ? Math.max(s[0], s[1]) : 0, l = s ? Math.min(s[0], s[1]) : 0;
    const done = !!s && ((w === 6 && l <= 4) || (w === 7 && (l === 5 || l === 6)));
    a = s ? s[0] + s[1] : NaN; decided = Number.isFinite(a) && (done || a > line);
  } else if (p.marketKey === "tg" || p.marketKey === "pa" || p.marketKey === "pb") {
    const dec = Number(p.bo || p.bestOf) || 3, mtbPossible = !!(opt && typeof opt.mtbPossible === "function" && opt.mtbPossible(p));
    const g = S.filter((x, i) => !(mtbPossible && dec === 3 && i === 2)); /* only the third set of a best of three can be a match tiebreak */
    const gA = g.reduce((t, x) => t + x[0], 0), gB = g.reduce((t, x) => t + x[1], 0);
    a = p.marketKey === "tg" ? gA + gB : p.marketKey === "pa" ? gA : gB; decided = a > line;
  } else return null;
  if (!decided) return voidIt("line not passed");
  const status = gradeOf(p, a); if (!status) return null;
  return { status, actual: a, score: p.marketKey === "ft" ? S[0].join(" - ") : S.reduce((t, x) => t + x[0], 0) + " - " + S.reduce((t, x) => t + x[1], 0), note: "retired (" + score + "): line already passed" };
}
export const STATIC_MTB_CATS = { "ITF": 0.2158, "Davis Cup": 0.0345, "ITF Men": 0.2941 };
export function mtbPossibleOf(derivedCats) {
  return (p) => { if (!p) return false; const d = derivedCats && derivedCats[p.cat]; return Number(d && d.mtb) > 0 || STATIC_MTB_CATS[p.cat] > 0; }; /* a small sample without one does not prove that there are none */
}

export function settleFromRow(p, row, opt) {
  if (!p || !row || REMOVED_MARKETS.has(p.marketKey)) return null; /* a market that is gone is not settled any more, not even as void */
  if (isVoidStatus(row.st)) return { status: "void", actual: null, note: row.st };
  if (isRetiredStatus(row.st)) return settleRetiredRow(p, row, opt);
  const f = finalOf(row); if (!f) return null;
  const bo = Number(p.bo || p.bestOf); if ((bo === 3 || bo === 5) && bo !== f.bestOf) return null;
  const actual = actualOf(p.marketKey, f); if (actual === null) return { status: "void", actual: null, note: "market not defined for this score" };
  const status = gradeOf(p, actual); if (!status) return null;
  return { status, actual, score: scoreOf(p.marketKey, f), note: "final " + f.sets.map((s) => s.join("-")).join(" ") };
}
export function ledgerResultOf(row) {
  if (!row) return null;
  if (isVoidStatus(row.st)) return { void: row.st, by: "worker" };
  if (isRetiredStatus(row.st)) return { retired: row.st, by: "worker" };
  const f = finalOf(row); if (!f) return null;
  return { sets: f.sets, mtb: f.mtb, sa: f.sa, sb: f.sb, by: "worker" };
}

export function historyRow(row) {
  const f = finalOf(row); if (!f) return null;
  const ground = String(row.ground || "");
  return { id: row.id, t: row.t, lg: row.cat + " - " + row.tn, category: row.cat, h: row.h, a: row.a, hid: row.hid || null, aid: row.aid || null, s: f.sets, gender: genderOf(row.cat, row.tn), bestOf: f.bestOf,
    surface: /clay|terre battue/i.test(ground) ? "clay" : /grass|lawn/i.test(ground) ? "grass" : /carpet/i.test(ground) ? "carpet" : /hard|acrylic|plexi|decoturf|laykold/i.test(ground) ? "hard" : null,
    indoor: typeof row.indoor === "boolean" ? row.indoor : ground ? /indoor/i.test(ground) : null, tid: String(row.tid || ""), level: String(row.level || "") };
}
