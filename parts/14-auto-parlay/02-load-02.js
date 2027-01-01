/* PART of index.html. Inside , piece 1 of 11. */
  var GRADE_RANK = { "A+": 9, "A": 8, "A-": 7, "B+": 6, "B": 5, "B-": 4, "C+": 3, "C": 2, "C-": 1, "D": 1 };
  function gradeRank(g) { var k = String(g || "").trim().toUpperCase(); return GRADE_RANK[k] != null ? GRADE_RANK[k] : (/^A[+-]?$/.test(k) ? 8 : /^B[+-]?$/.test(k) ? 5 : /^C[+-]?$/.test(k) ? 2 : 0); }
  function usedLine(p) { var strict = function (v) { return (typeof v === "number" || typeof v === "string" && v.trim() !== "") && isFinite(Number(v)); }; return strict(p.displayLineUsed) ? Number(p.displayLineUsed) : (strict(p.line) ? Number(p.line) : NaN); }
  function isFullPlay(p) {
    if (!p || typeof p !== "object") return false;
    var pk = String(p.pick || "").trim().toUpperCase();
    var dp = String(p.displayPick || p.pick || "").trim().toUpperCase();
    if (!pk || pk === "NO PLAY" || pk === "NAN") return false;
    if (TN_REMOVED_MARKETS.has(String(p.marketKey))) return false;
    if (!dp || dp === "NO PLAY" || dp === "NAN") return false;
    if (/^LEAN\b/.test(pk) || /^LEAN\b/.test(dp) || String(p.recommendationTier || "").toLowerCase() === "lean") return false;
    if (p.fullModel === false || p.projectionOnly === true || p.isShadow === true) return false;
    if (p.note) return false;
    if (String(p.validationStatus || "").toUpperCase() === "ERROR") return false;
    if (!fin(p.winProbability) || !(Number(p.winProbability) > 0 && Number(p.winProbability) <= 1) || fin(p.pushProbability) && !(Number(p.pushProbability) >= 0 && Number(p.pushProbability) < 1)) return false; /* a chance lies between 0 and 1 */
    if (String(p.marketKey || "").toLowerCase() === "winner") return false; /* a winner alone is never played here */ var ln = usedLine(p); if (!(isFinite(ln) && (/^(gh|sh|fh)$/.test(String(p.marketKey)) ? ln !== 0 : ln > 0))) return false;
    return true;
  }
  function strength(p) {
    var w = Number(p.winProbability), push = fin(p.pushProbability) ? Number(p.pushProbability) : 0;
    return push >= 0 && push < 1 ? Math.min(1, Math.max(0, w / (1 - push))) : w;
  }
  function edgeMult(p) { var e = Math.abs(Number(p.highEdgeMultiple)); return isFinite(e) ? e : 0; }
  function cmpPick(a, b) { return (Number(!!b.p.isLock) - Number(!!a.p.isLock)) || (b.s - a.s) || (gradeRank(b.p.confidence) - gradeRank(a.p.confidence)) || (edgeMult(b.p) - edgeMult(a.p)); }
  function marketName(p) {
    var n = String(p.name || ""), i = n.indexOf("<span"); if (i >= 0) n = n.slice(0, i);
    return n.replace(/<[^>]*>/g, "").trim() || String(p.marketKey || "").toUpperCase();
  }
  function pickText(p, meta) {
    var raw = p.displayPick || p.pick;
    return String(raw || "").trim();
  }
  function candFromPick(p, s, meta) {
    var ln = usedLine(p);
    return {
      market: marketName(p), marketKey: String(p.marketKey || ""), pick: pickText(p, meta),
      line: isFinite(ln) && (/^(gh|sh|fh)$/.test(String(p.marketKey)) ? ln !== 0 : ln > 0) ? ln : null,
      side: String(p.side || ""), projection: fin(p.proj) ? Number(p.proj) : null,
      grade: String(p.confidenceDisplay && !/^(nan%?|—|–|-)$/i.test(String(p.confidenceDisplay).trim()) ? p.confidenceDisplay : (/^(nan%?|—|–|-)$/i.test(String(p.confidence || "").trim()) ? "" : (p.confidence || ""))),
      win: s, qLo: fin(p.qLo) ? Number(p.qLo) : null, qHi: fin(p.qHi) ? Number(p.qHi) : null,
      players: [p.homeTeam, p.awayTeam].filter(Boolean), minEdge: fin(p.minEdge) ? Number(p.minEdge) : undefined, pPush: fin(p.pushProbability) ? Number(p.pushProbability) : 0, edge: fin(p.edge) ? Number(p.edge) : null, lock: !!p.isLock, reach: engineRule.hard() ? p.reach || null : undefined, dq: DataQuality.pack(p), lineNote: String(p.lineNote || ""), lineNoteLong: String(p.lineNoteLong || ""),
      book: p.sportyBook && p.sportyBook.eventId && p.sportyBook.marketId && p.sportyBook.outcomeId ? { eventId: p.sportyBook.eventId, marketId: p.sportyBook.marketId, specifier: p.sportyBook.specifier, outcomeId: p.sportyBook.outcomeId } : null
    };
  }
