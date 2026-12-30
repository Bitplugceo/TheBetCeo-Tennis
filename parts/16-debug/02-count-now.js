/* PART of index.html. */
/* Design: a bet that was decided while the match ran is checked against the final score, and corrected when the live score was wrong. A match that was stopped keeps
   the win only when the line really was passed. */
function finalizeEarly(p, actual, how, score) {
  const g = isFiniteVal(actual) ? gradeActual(p, Number(actual)) : null, was = p.resultStatus;
  if (g && g !== was) {
    if (/^stoppage/.test(String(how))) { p.resultStatus = "void"; p.actual = NaNv; p.awaitFinal = false; p.finalAt = p.settledAt = Date.now(); p.finalBy = p.settledBy = "stoppage: the line was not passed"; delete p.score; p.synced = false; return true; }
    p.resultStatus = g; p.settledAt = Date.now(); p.settledBy = "final (live score was wrong)"; p.synced = false;
    trackerDebug("early result corrected by the final", { eventId: p.eventId, market: p.marketKey, was, now: g, actual });
  }
  if (isFiniteVal(actual) && (TN_V2_AB.has(p.marketKey) || Number(actual) >= 0 && ((p.marketKey === "pa" || p.marketKey === "pb") || Number(actual) > 0))) p.actual = Number(actual); if (tnScoreOk(score)) p.score = score; else if (p.score) p.score = p.score.replace(" so far", ""); p.awaitFinal = false; p.finalAt = Date.now(); p.finalBy = how; return true; }
/* Design: what a running match says about a bet already: { st: "" while it is open, now: the count or margin so far, past: the line was passed, firm: the next set is on }.
   Games only go up, so a passed line is decided for OVER and for UNDER; the first set's bets are decided when that set is over; a set handicap when neither the best nor the worst
   way to the end can change it. A game handicap waits for the final. null when it can not be said for sure. */
function tnCountNow(p, info) {
  if (!p || !info || !Array.isArray(info.games) || !info.games.length || p.nowOff === true || /interrupt|suspend|delay|postpon|cancel|abandon|retire|walkover|defaulted/i.test(String(info.statusName || ""))) return null;
  const S = info.games, k = p.marketKey, fin = (x) => isFiniteVal(x) && Number.isInteger(Number(x)) && Number(x) >= 0; if (!S.every((x) => Array.isArray(x) && fin(x[0]) && fin(x[1])) || !isFiniteVal(p.line)) return null;
  /* the count of sets must say the same as the games */
  const setsSay = (n) => !info.sets || info.sets[0] === n.filter((x) => x[0] > x[1]).length && info.sets[1] === n.filter((x) => x[1] > x[0]).length;
  const done = (x) => !!x && ((Math.max(x[0], x[1]) === 6 && Math.min(x[0], x[1]) <= 4) || (Math.max(x[0], x[1]) === 7 && Math.min(x[0], x[1]) >= 5 && Math.min(x[0], x[1]) <= 6)), begun = (x) => !!x && x[0] + x[1] > 0;
  if (k === "tg" || k === "pa" || k === "pb") { const part = tnLivePart(info, p), n = actualOf(k, part); return isFiniteVal(n) ? { st: window.Decided.grade(p.side, p.line, Number(n), false), now: Number(n), text: tnScoreOf(k, part) + " so far", past: true, firm: false } : null; }
  if (k === "ft") { const n = S[0][0] + S[0][1], over = done(S[0]); return S.length > 1 && !over ? null : { st: window.Decided.grade(p.side, p.line, n, over), now: n, text: S[0][0] + " - " + S[0][1] + (over ? "" : " so far"), past: n > Number(p.line), firm: over && begun(S[1]) && setsSay(S.filter(done)) }; }
  if (k === "fh") return done(S[0]) ? { st: gradeActual(p, S[0][0] - S[0][1]) || "", now: S[0][0] - S[0][1], text: S[0][0] + " - " + S[0][1], past: false, firm: begun(S[1]) && setsSay(S.filter(done)) } : S.length > 1 ? null : { st: "", now: S[0][0] - S[0][1], past: false, firm: false };
  if (k === "sh" && (Number(p.bo) === 3 || Number(p.bo) === 5)) {
    const need = (Number(p.bo) + 1) / 2, full = S.filter(done), wa = full.filter((x) => x[0] > x[1]).length, wb = full.length - wa;
    if (S.slice(0, -1).some((x) => !done(x)) || wa >= need || wb >= need || (info.sets && (info.sets[0] !== wa || info.sets[1] !== wb))) return null;
    const lo = gradeActual(p, wa - need), hi = gradeActual(p, need - wb);
    return { st: lo && lo === hi && lo !== "push" ? lo : "", now: wa - wb, text: wa + " - " + wb, past: false, firm: full.length < S.length && begun(S[S.length - 1]), sets: full };
  }
  return null;
}
/* Design: a bet is settled as soon as it is decided. It takes two looks at least a minute apart that say the same; only a set that is over, with games in the next one already, counts at
   the first look. The final checks it once more (awaitFinal), and when the score is taken back while the match runs the pick is open again. */
function tnSettleLiveDecided(p, info) {
  const D = window.Decided, c = tnCountNow(p, info), key = [p.eventId, p.marketKey, p.line, p.side].join("|"); if (!c) return false;
  if (p.awaitFinal) {
    if (p.resultStatus !== "win" && p.resultStatus !== "loss" && p.resultStatus !== "push") return false;
    if (c.st === p.resultStatus) { D.forget("back|" + key); if (c.now === p.actual || (c.past && c.now < p.actual)) return false; p.actual = c.now; p.score = c.text; return true; }
    if (!D.sure("back|" + key, "wrong", 0)) return false;
    D.forget("back|" + key); D.forget(key); trackerDebug("early result taken back: the score of the running match changed", { eventId: p.eventId, market: p.marketKey, was: p.resultStatus });
    p.resultStatus = "pending"; p.actual = NaNv; delete p.score; delete p.settledAt; delete p.settledBy; p.awaitFinal = false; return true;
  }
  if (p.resultStatus !== "pending") return false;
  if (!c.st) { D.forget(key); return false; }
  if (!c.firm && !D.sure(key, c.past ? "past" : "over " + JSON.stringify(c.sets || info.games[0]), c.past ? c.now : 0)) return false;
  p.resultStatus = c.st; p.actual = c.now; p.score = c.text; p.settledAt = Date.now(); p.settledBy = c.past ? "live (line passed)" : p.marketKey === "sh" ? "live (set handicap decided)" : "live (1st set over)"; p.awaitFinal = true; return true;
}
