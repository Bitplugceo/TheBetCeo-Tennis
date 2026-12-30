/* PART of index.html. */

/* can a match that was played to its end give these two totals? Every way the sets can go is tried; the last set may be a match tiebreak (one game) or go on without a tiebreak */
function tnGamesCan(a, b, bo) {
  const need = bo === 5 ? 3 : 2, won = [[6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 5], [7, 6]];
  const go = (x, y, sx, sy) => {
    if (x < 0 || y < 0) return false; if (sx === need || sy === need) return x === 0 && y === 0;
    const last = sx + sy === 2 * need - 2; if (last && Math.abs(x - y) === 2 && Math.min(x, y) >= 6) return true;
    return (last ? won.concat([[1, 0]]) : won).some(([w, l]) => go(x - w, y - l, sx + 1, sy) || go(x - l, y - w, sx, sy + 1));
  };
  return go(a, b, 0, 0);
}
function tnManualScoreActual(p, aText, bText, singleText) {
  const mk = String(p && p.marketKey || "");
  const hasA = String(aText || "").trim() !== "", hasB = String(bText || "").trim() !== "";
  const a = hasA ? Number(aText) : NaN, b = hasB ? Number(bText) : NaN;
  const single = String(singleText || "").trim().toUpperCase();
  if ((hasA && (!Number.isSafeInteger(a) || a < 0)) || (hasB && (!Number.isSafeInteger(b) || b < 0))) return { ok: false, message: "Player totals must be non-negative whole numbers." };
  if (["PENDING", "VOID"].includes(single)) return { ok: true, statusOnly: single.toLowerCase() };
  if (single && !["WIN", "LOSS", "PUSH"].includes(single)) return { ok: false, message: "Status must be WIN, LOSS, PUSH, PENDING or VOID." };
  const setsUnit = mk === "ts" || mk === "sh", firstSet = mk === "ft" || mk === "fh";
  if (!hasA || !hasB) return { ok: false, message: setsUnit ? "Enter both players' sets won." : firstSet ? "Enter both players' first-set games." : "Enter both players' final total games. A single number cannot validate a tennis score." };
  const bo = Number(p && p.bo) === 5 ? 5 : 3, need = bo === 5 ? 3 : 2;
  if (setsUnit) {
    const totalSets = a + b;
    if (Math.max(a, b) !== need || Math.min(a, b) >= need || totalSets < need || totalSets > bo) return { ok: false, message: "Set totals must form a completed best-of-" + bo + " result (e.g. " + need + "–0, " + need + "–1 or " + need + "–" + (need - 1) + ")." };
    return { ok: true, actual: mk === "sh" ? a - b : totalSets, a, b, source: "paired-set-score" };
  }
  if (firstSet) {
    const w = Math.max(a, b), l = Math.min(a, b);
    if (!((w === 6 && l <= 4) || (w === 7 && (l === 5 || l === 6)))) return { ok: false, message: "First-set games must form a completed set (6–0 to 6–4, 7–5 or 7–6)." };
    return { ok: true, actual: mk === "fh" ? a - b : a + b, a, b, source: "paired-first-set-score" };
  }
  if (!["tg", "pa", "pb", "gh"].includes(mk)) return { ok: false, message: "Unknown tennis market; this pick cannot be settled manually." };
  const totalGames = a + b, minGames = bo === 5 ? 18 : 12; if (!tnGamesCan(a, b, bo)) return { ok: false, message: "No completed best-of-" + bo + " match can end with " + a + " and " + b + " games." };
  if (a > 60 || b > 60 || totalGames < minGames || totalGames > 80) return { ok: false, message: "Player game totals do not look like a completed best-of-" + bo + " match (combined range " + minGames + "–80)." };
  const actual = mk === "pa" ? a : mk === "pb" ? b : mk === "gh" ? a - b : totalGames;
  return { ok: true, actual, a, b, source: "paired-game-score" };
}
