/* PART of index.html. */

(function () {
  "use strict";
  if (typeof window.installResultsView !== "function") return;
  /* Design: Results read "label : value". */
  function actualText(p, A, B) {
    var a = Number(p.actual), k = String(p.marketKey || ""), sc = p.actualScore ? String(p.actualScore) : p.score ? TableView.score(p.score) : "";
    if (p.actual == null || typeof p.actual === "boolean" || String(p.actual).trim() === "" || !Number.isFinite(a)) return sc;
    var br = sc ? " (" + sc + ")" : "";
    if (k === "pa") return A + " games : " + a + br;
    if (k === "pb") return B + " games : " + a + br;
    if (k === "gh" || k === "fh" || k === "sh") {
      var unit = k === "sh" ? " sets" : " games", what = k === "fh" ? " in set 1" : "";
      return (a === 0 ? "Level" + what : (a > 0 ? A : B) + " won by " + Math.abs(a) + unit + what) + " : " + (TableView.score(p.score) || sc || (a > 0 ? "+" : "") + a);
    }
    if (k === "ft") return "Set 1 games : " + a + br;
    return (k === "tg" ? "Total games : " : "Result : ") + a + br;
  }
  function winPct(p) { var w = Number(p.prob); return Number.isFinite(w) && w > 0 && w <= 1 ? w : null; }
  function rows() {
    var list = (typeof g_tracker !== "undefined" && g_tracker && Array.isArray(g_tracker.picks)) ? g_tracker.picks : [];
    return list.filter(function (p) {
      var st = String((p && p.resultStatus) || "pending").toLowerCase();
      return p && p.nowOff !== true && !p.lean && st !== "superseded" && st.indexOf("lean") !== 0 && !/^\s*(NO PLAY|NAN)?\s*$/i.test(String(p.pick || ""));
    }).map(function (p) {
      var A = p.homeTeam || "Player A", B = p.awayTeam || "Player B";
      var st = String(p.resultStatus || "pending").toLowerCase();
      var lv = null; try { lv = st === "pending" && p.eventId && typeof g_liveGameStatus !== "undefined" ? g_liveGameStatus.get(String(p.eventId)) : null; } catch (_e) { lv = null; }
      var t = Number(p.eventDate) || Number(p.createdAt) || 0;
      var act = actualText(p, A, B);
      if (!act && lv) act = "Live :" + (Array.isArray(lv.sets) ? " sets " + lv.sets.join(" - ") : "") + (Array.isArray(lv.games) && lv.games.length ? " (" + lv.games.map(function (x) { return Array.isArray(x) ? x.join("-") : String(x); }).join(", ") + ")" : "");
      return {
        matchKey: String(p.eventId || (A + "|" + B + "|" + (Math.abs(Number(t) || 0) < 8e15 ? new Date(Number(t) || 0).toISOString().slice(0, 10) : ""))),
        t: t, league: String(p.leagueKey || p.league || ""), leagueLabel: String(p.league || p.leagueKey || "Other"),
        match: A + " vs " + B, pick: (p.market ? p.market + " · " : "") + String(p.pick || ""), actual: act,
        status: TableView.isVoid(p) ? "void" : /^(win|loss|push|void)$/.test(st) ? st : lv ? "live" : "pending",
        grade: p.grade, edge: p.edge, isLock: !!(window.tnOnePick && window.tnOnePick.locked(p)), win: winPct(p)
      };
    });
  }
  window.installResultsView({ storageKey: "tn_results_leagues_v1", rows: rows });
})();
