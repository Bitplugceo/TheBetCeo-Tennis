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
    lines.push("AUTO PARLAY · " + (S && S.cfg && S.cfg.day === 1 ? "Tomorrow" : "Today") + " · " + sel.length + " leg" + (sel.length === 1 ? "" : "s"));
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
  if (!g || !g.best || !g.best.book || !data || typeof data !== "object") return { ok: false, reason: "not in the line list (started or taken off)" };
  var b = g.best, k = b.book, wantId = String(k.eventId || "").replace(/^sr:match:/, "");
  var gotId = String(data.eventId || data.id || "").replace(/^sr:match:/, "");
  if (!wantId || !k.marketId || !k.outcomeId || k.specifier == null) return { ok: false, reason: "saved SportyBet selection identity is incomplete" };
  if (gotId !== wantId) return { ok: false, reason: "SportyBet event id changed" };
  if (data.status != null && Number(data.status) !== 0) return { ok: false, reason: "match is no longer pre-match" };
  var all = Array.isArray(data.sbAll) ? data.sbAll : [], L = null;
  for (var i = 0; i < all.length; i++) { if (String(all[i].marketId) === String(k.marketId) && String(all[i].specifier || "") === String(k.specifier || "")) { L = all[i]; break; } }
  if (!L) { var nowMain = data.sbMain && data.sbMain[b.marketKey]; return { ok: false, reason: "this exact line is no longer offered" + (nowMain && nowMain.line != null ? " (main line is now " + nowMain.line + "; re-predict to rebook)" : "") }; }
  var side = String(k.outcomeId) === String(L.s1.outcomeId) ? L.s1 : String(k.outcomeId) === String(L.s2.outcomeId) ? L.s2 : null;
  if (!side) return { ok: false, reason: "SportyBet outcome id changed" };
  var warn = []; if (!side.open) warn.push("suspended at the moment");
  return { ok: true, warn: warn.concat(tnNameWarn(g, data)) };
}
function tnNameWarn(g, data) { return data && (tnBookName(data.homeTeamName) !== tnBookName(g.home) || tnBookName(data.awayTeamName) !== tnBookName(g.away)) ? ["SportyBet now writes the names " + data.homeTeamName + " v " + data.awayTeamName] : []; }

