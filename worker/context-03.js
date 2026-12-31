/* Split part 3 of 4 of worker/context.js (maximum-split pilot; behaviour unchanged). */
import { CONTEXT_CONST, clamp, num } from "./context-01.js";
import { feat, haversineKm, histStats } from "./context-02.js";
export function contextFeatures(input) {
  const inp = input || {}, start = Number(inp.start) > 0 ? Number(inp.start) : Date.now(), C = CONTEXT_CONST;
  const A = inp.A || {}, B = inp.B || {}, hA = histStats(A.hist, start), hB = histStats(B.hist, start);
  const shrink = (n) => n / (n + C.shrinkK);
  /* load / rest: same definition fit and serve (games7 + matches3, minutes when kept) */
  const load = hA && hB ? feat(true, (C.loadPerGame7 * (hA.games7 - hB.games7) + C.loadPerMatch3 * (hA.matches3 - hB.matches3)
      + C.restRustPerDay * (Math.min(hA.restDays, 21) - Math.min(hB.restDays, 21))) * shrink(Math.min(hA.n, hB.n)),
    { n: Math.min(hA.n, hB.n), games7: [hA.games7, hB.games7], minutesKnown: hA.minutesKnown && hB.minutesKnown })
    : feat(false, 0, { n: 0 });
  /* travel: last venue -> this venue, only when both coords are known */
  const venue = inp.venue || null, kmA = venue && hA ? haversineKm(hA.lastVenue, venue) : null,
    kmB = venue && hB ? haversineKm(hB.lastVenue, venue) : null;
  const travel = kmA !== null && kmB !== null
    ? feat(true, C.travelPer1000km * (kmA - kmB) / 1000, { km: [Math.round(kmA), Math.round(kmB)] })
    : feat(false, 0, { km: [kmA === null ? null : Math.round(kmA), kmB === null ? null : Math.round(kmB)] });
  /* absence / comeback: gap before this match, decaying over first matches back */
  const absOf = (p, h) => num(p.absenceDays) !== null ? num(p.absenceDays) : h ? h.restDays : null;
  const absA = absOf(A, hA), absB = absOf(B, hB);
  const absence = absA !== null && absB !== null ? feat(true,
    C.absencePer30d * (clamp(absA, 0, 365) - clamp(absB, 0, 365)) / 30, { days: [Math.round(absA), Math.round(absB)] })
    : feat(false, 0, { days: [absA === null ? null : Math.round(absA), absB === null ? null : Math.round(absB)] });
  /* retirement hazard per player (priced through in truncation, decision 14) */
  const hazard = (p, h) => { const prior = num(p.retirements12m) !== null ? num(p.retirements12m) : h ? h.retirements : null;
    return prior === null ? null : clamp(C.retirementBase + C.retirementPerPrior * Math.min(prior, 6), 0.002, 0.15); };
  const hzA = hazard(A, hA), hzB = hazard(B, hB);
  const retirement = feat(hzA !== null && hzB !== null, hzA !== null && hzB !== null ? (hzB - hzA) * 0.5 : 0,
    { hazardA: hzA, hazardB: hzB });
  /* bio: age curve / height / handedness, only from present profile fields */
  const pA = A.profile || {}, pB = B.profile || {};
  const bioKnown = num(pA.ageYears) !== null && num(pB.ageYears) !== null;
  const bio = bioKnown ? feat(true, C.ageCurve * ((Math.abs(pB.ageYears - 26) ** 1.5) - (Math.abs(pA.ageYears - 26) ** 1.5)) / 10
      + (num(pA.heightCm) !== null && num(pB.heightCm) !== null ? C.heightPer10cm * (pA.heightCm - pB.heightCm) / 10 : 0)
      + (pA.hand === "L" && pB.hand === "R" ? C.leftyVsRight : pA.hand === "R" && pB.hand === "L" ? -C.leftyVsRight : 0),
    { age: [pA.ageYears, pB.ageYears], heightKnown: num(pA.heightCm) !== null && num(pB.heightCm) !== null })
    : feat(false, 0, { age: [num(pA.ageYears), num(pB.ageYears)] });
  /* style: serve/return profile deviation interaction, only if supplied */
  const sA = A.style || {}, sB = B.style || {};
  const styleKnown = num(sA.serveDev) !== null && num(sB.serveDev) !== null && num(sA.returnDev) !== null && num(sB.returnDev) !== null;
  const style = styleKnown ? feat(true, 0.25 * ((sA.serveDev - sB.returnDev) - (sB.serveDev - sA.returnDev)) * shrink(num(sA.n) || 0),
    { n: num(sA.n) || 0 }) : feat(false, 0, { n: 0 });
  /* H2H surface residual: same-surface meetings weigh full, others half, n/(n+k) */
  const meetings = (Array.isArray(inp.h2h) ? inp.h2h : []).filter((m) => m && num(m.gW) !== null && num(m.gL) !== null).slice(0, 5);
  let h2hTerm = 0, h2hW = 0;
  for (const m of meetings) { const w = inp.surface && m.surface === inp.surface ? 1 : 0.5;
    h2hTerm += w * Math.log((num(m.gW) + 0.5) / (num(m.gL) + 0.5)); h2hW += w; }
  const h2h = meetings.length ? feat(true, (h2hTerm / (h2hW + C.h2hK)) * 0.5, { n: meetings.length })
    : feat(false, 0, { n: 0 });
  /* tournament / tie context: qualifier, home, dead rubber flag (scope: NO PLAY) */
  const tie = inp.tie || {}, qual = Array.isArray(inp.qualifier) ? inp.qualifier : [null, null];
  const home = Array.isArray(inp.home) ? inp.home : [null, null];
  const tournKnown = qual.some((q) => typeof q === "boolean") || home.some((q) => typeof q === "boolean")
    || typeof tie.deadRubber === "boolean" || !!inp.round;
  const tournament = feat(tournKnown, (qual[0] === true ? C.qualifier : 0) - (qual[1] === true ? C.qualifier : 0)
    + (home[0] === true ? C.homeCrowd : 0) - (home[1] === true ? C.homeCrowd : 0),
    { deadRubber: tie.deadRubber === true, round: inp.round || null, rubber: num(tie.rubber) });
  /* first-set / set-transition: carry placeholder, shrunk hard to zero (M28) */
  const fsA = num(A.firstSetWinRate), fsB = num(B.firstSetWinRate);
  const firstSet = fsA !== null && fsB !== null
    ? feat(true, C.firstSetCarry * (fsA - fsB) * shrink(Math.min(num(A.firstSetN) || 0, num(B.firstSetN) || 0)),
      { n: Math.min(num(A.firstSetN) || 0, num(B.firstSetN) || 0) })
    : feat(false, 0, { n: 0 });
  return { load, travel, absence, retirement, bio, style, h2h, tournament, firstSet };
}

/* retirement truncation (M29): win/loss/push/void priced through. q is the
   no-retirement win chance for the side, push its push chance; hazardA/B are
   per-player retirement probabilities, decidedShare the fraction of retirements
   where the market is already decided (placeholder until shadow measures it). */
export function truncationProbs(input) {
  const inp = input || {}, q = clamp(num(inp.q) ?? 0.5, 0.001, 0.999), push = clamp(num(inp.push) ?? 0, 0, 0.9);
  const hzA = clamp(num(inp.hazardA) ?? 0, 0, 0.5), hzB = clamp(num(inp.hazardB) ?? 0, 0, 0.5);
  const decided = clamp(num(inp.decidedShare) ?? 0.5, 0, 1);
  const retire = clamp(hzA + hzB - hzA * hzB, 0, 0.9), voidP = retire * (1 - decided);
  const live = 1 - voidP;
  return { win: q * (1 - push) * live, loss: (1 - q) * (1 - push) * live, push: push * live, void: voidP,
    placeholder: true };
}
/* market grading under retirement: decided markets stand, undecided void.
   Totals: line already passed stands; handicaps need both extremes same grade. */
export function retirementGrade(input) {
  const inp = input || {}, sets = Array.isArray(inp.sets) ? inp.sets : [], line = num(inp.line);
  if (!sets.length || line === null || !inp.retired) return "void";
  const games = sets.reduce((s, x) => [s[0] + (num(x[0]) || 0), s[1] + (num(x[1]) || 0)], [0, 0]);
  const total = games[0] + games[1];
  if (inp.market === "tg" || inp.market === "ft") {
    if (total > line) return "win"; /* over already decided; under is the mirror loss */
    return "void";
  }
  if (inp.market === "gh" || inp.market === "fh") {
    const margin = games[0] - games[1];
    if (margin + line > 6) return "win"; if (margin + line < -6) return "loss"; /* beyond any finish */
    return "void";
  }
  return "void";
}
