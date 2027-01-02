/* PART of index.html. Inside , piece 6 of 11. */


  function slipStats(sel) {
    var combined = 1, raw = 1, groups = {};
    sel.forEach(function (g) {
      var c = g.cal || { p: g.best.win, raw: g.best.win, lg: g.league, dir: dirOfCand(g.best) };
      combined *= c.p; raw *= c.raw;
      var gk = String(c.lg || g.league) + "|" + String(c.dir || "");
      groups[gk] = (groups[gk] || 0) + 1;
    });
    var stress = sel.reduce(function (p, g) {
      var c = g.cal || { p: g.best.win, lg: g.league, dir: dirOfCand(g.best) }, k = groups[String(c.lg || g.league) + "|" + String(c.dir || "")] || 1;
      return p * Math.max(0, c.p - 0.02 - 0.01 * Math.min(k - 1, 3));
    }, 1);
    return { combined: combined, raw: raw, stress: stress };
  }
  function parlayText(sel, dk) {
    var st = slipStats(sel), lines = [];
    lines.push("Slip · " + sel.length + " Leg" + (sel.length === 1 ? "" : "s") + (typeof ctx !== "undefined" && Number(ctx.slipOdds) > 1 ? " · Odds " + Number(ctx.slipOdds).toFixed(2) : "")); /* copy header exactly as the slip header (owner) */
    sel.forEach(function (g, i) {
      var b = g.best;
      lines.push((i + 1) + ". " + fmtTime(g) + " · " + TableView.shown(g.leagueLabel || g.league) + " · " + TableView.shown(g.home) + " vs " + TableView.shown(g.away));
      lines.push("   " + marketLabel(b, g) + ": " + pickLabel(b) + " · " + (TableView.shown(b.grade) !== "NaN" ? "grade " + TableView.shown(b.grade) + " · " : "grade NaN · ") + (fin(b.win) ? Math.round(Number(b.win) * 100) + "%" : "NaN"));
    });
    lines.push("Product of legs ≈ " + fmtPct(st.combined) + " (assumes independent legs; model " + fmtPct(st.raw) + ", stress " + fmtPct(st.stress) + ")");
    return lines.join("\n");
  }
function tnBookName(s) { return typeof tnNameKey === "function" ? tnNameKey(s) : String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
function tnValidateLiveSelection(g, data) {
  /* market level only (owner, 1 Jan 2027): the Bangbet line may differ from
     SportyBet's line; only a market SportyBet does not offer at all stops
     this leg, and only this leg. Winner never. */
  if (!g || !g.best || !data || typeof data !== "object") return { ok: false, reason: "not in the line list (started or taken off)" };
  var b = g.best, k = b.book || {};
  if (/^(mw|fw|ts|wt)$/.test(String(b.marketKey || ""))) return { ok: false, reason: "winner market is never played" };
  if (data.status != null && Number(data.status) !== 0) return { ok: false, reason: "match is no longer pre-match" };
  var all = Array.isArray(data.sbAll) ? data.sbAll : [], known = all.some(function (L) { return L && typeof L.sporty === "boolean"; });
  if (known && !all.some(function (L) { return L && L.sporty === true && L.tnKey === b.marketKey; }))
    return { ok: false, reason: "SportyBet does not offer this market" };
  return { ok: true, warn: tnNameWarn(g, data) };
}
function tnNameWarn(g, data) { return data && (tnBookName(data.homeTeamName) !== tnBookName(g.home) || tnBookName(data.awayTeamName) !== tnBookName(g.away)) ? ["SportyBet now writes the names " + data.homeTeamName + " v " + data.awayTeamName] : []; }

