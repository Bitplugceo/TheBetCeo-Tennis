/* PART of index.html. Inside , piece 5 of 11. */
  function renderAllGames(dk, c) {
    /* LOCKED NOTE #8: chosen by the owner, see LOCKED-NOTES.md. */
    function _moved(g) { try { return !!(apMoved(g)); } catch (_m) { return false; } } /* predicted at another line than the bookmaker has now: nothing is predicted again by itself, it is only said */
    var wrap = $("apAllWrap"); if (!wrap) return;
    var all = scopeGames(dk).slice();
    if (!all.length) { ctx.tableSel = []; wrap.innerHTML = '<div class="apEmpty">' + (!S.cfg.leagues.length ? "Choose a league. Its ready matches stand here at once." : S.run.forgot ? "All predictions are forgotten. Tap Predict to analyse the matches again." : ctx.filling || ctx.running ? "Looking for ready matches…" : "No ready matches for " + (S.cfg.day ? "tomorrow" : "today") + " in the chosen leagues. Tap Predict to check them.") + '</div>'; return; }

    function candidates(g) {
      var src = [];
      function addCandidate(v) {
        if (!v) return;
        var c = v.c && typeof v.c === "object" ? Object.assign({}, v.c) :
          (v.pick && typeof v === "object" ? Object.assign({}, v) : null);
        if (!c) return;
        if (!fin(c.win) && fin(v.p)) c.win = Number(v.p);
        var legacyGrade = String(c.grade || c.confidenceDisplay || c.confidence || c.confidenceGrade || "").trim();
        var normalizedLegacyGrade = String(legacyGrade).trim().toUpperCase();
        if (/^(?:A|B|C|D)[+-]?$/i.test(legacyGrade)) {
          c.grade = normalizedLegacyGrade; c.confidence = normalizedLegacyGrade;
          c.confidenceDisplay = normalizedLegacyGrade; c.confidenceGrade = normalizedLegacyGrade;
        }
        var pick = String(c.pick || "").trim();
        if (!pick || /^NO PLAY$/i.test(pick) || /^LEAN\b/i.test(pick) || !fin(c.win)) return;
        src.push(c);
      }
      if (Array.isArray(g.alts)) g.alts.forEach(addCandidate);
      addCandidate(g.best);
      var seen = {};
      src = src.filter(function (x) {
        if (gradeRank(x.grade) < gradeRank(S.cfg.minGrade || "B")) return false;
        var k = String(x.marketKey || "") + "|" + String(x.pick || "") + "|" + String(x.line == null ? "" : x.line);
        if (seen[k]) return false; seen[k] = 1; return true;
      });
      return src.sort(function (a, b) {
        return (Number(!!b.lock) - Number(!!a.lock))
          || (Number(b.win) - Number(a.win))
          || (gradeRank(b.grade) - gradeRank(a.grade));
      });
    }

    function apHasBook(x) { var k = x && x.book; return !!(k && k.eventId && k.marketId && k.outcomeId); }
    var groups = all.map(function (g) {
      var picks = g && g.status === "play" ? candidates(g) : [];
      var main = picks.filter(function (x) { return !!x.lock; })[0] || picks.filter(apHasBook)[0] || picks[0] || null;
      return { g: g, picks: picks, main: main, backups: main ? picks.filter(function (x) { return x !== main; }) : [] };
    }).filter(function (gr) { return !!gr.main; });

    groups.sort(function (a, b) {
      var al = !!(a.main && a.main.lock), bl = !!(b.main && b.main.lock);
      if (al !== bl && !(ctx.sortTime === true || S.cfg.rankBy === "TIME")) return al ? -1 : 1; /* Kickoff: by the start alone. Strongest: the LOCK games first, then by the chance */
      var ap = a.main && fin(a.main.win) ? Number(a.main.win) : -1;
      var bp = b.main && fin(b.main.win) ? Number(b.main.win) : -1;
      if (ctx.sortTime === true || S.cfg.rankBy === "TIME") return (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15) || (bp - ap);
      return (bp - ap) || ((startMs(a.g) || 9e15) - (startMs(b.g) || 9e15));
    });

    /* LOCKED NOTE #43: chosen by the owner, see LOCKED-NOTES.md. */
    if (typeof tnJointAdjust === "function") { try { tnJointAdjust(groups); } catch (_jE) {} } /* Batch 6 joint lower-bound EV ranking, tennis side */
    groups = SlipMix.table(groups, S.cfg.legs, ctx.sortTime === true || S.cfg.rankBy === "TIME"); var evOut = groups.filter(function (gr) { return gr.off; }).length;
    ctx.tableSel = groups.filter(function (gr) { return !gr.off; }).map(function (gr) {
      var lockPick = gr.main; /* the pick that carries the lock in the table goes into the parlay */
      var cal = { p: fin(lockPick.win) ? Number(lockPick.win) : 0, raw: fin(lockPick.win) ? Number(lockPick.win) : 0,
        adj: 0, pen: 0, n: 0, nDir: 0, tier: leagueTier(gr.g.league), lg: String(gr.g.league || ""),
        dir: dirOfCand(lockPick), ck: candKey(lockPick) };
      return Object.assign({}, gr.g, { best: lockPick, cal: cal });
    });

    function liveStatusRows() {
      if (ctx.fullView === true) return [];
      return all.filter(function (g) {
        return g && ["pending", "error", "nodata", "noline", "gone"].indexOf(g.status) >= 0 && (ctx.running || g.status !== "pending"); /* what failed stays in the table with its reason when the run is over */
      }).map(function (g) {
        var st = g.status === "pending" ? "PENDING" : g.status === "error" ? "ERROR" : g.status === "noline" ? "NO LINES — SKIPPED" : g.status === "gone" ? "DROPPED" : "NO DATA";
        return '<tr class="apStatusRow"><td>' + esc(fmtTime(g)) + '</td><td>' + esc(TableView.shown(g.leagueLabel || g.league)) + '</td><td>'
          + esc((g.home || '?') + ' vs ' + (g.away || '?')) + '</td><td colspan="4" style="opacity:.65">' + st
          + (g.err ? ' · ' + esc(g.err) : '') + '</td><td>NaN</td></tr>';
      });
    }
    ctx.shown = groups.length;
    var liveRows = liveStatusRows();
    if (!groups.length && !liveRows.length) {
      ctx.tableSel = [];
      wrap.innerHTML = '<div class="apEmpty">No picks available.</div>';
      return;
    }

