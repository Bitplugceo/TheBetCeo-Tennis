/* PART of index.html. Inside , piece 5 of 11. */
    /* the lock of the game; when a setting hides that pick, the pick that is shown first carries it */
    function isLocked(b, g) { var gr = groups.filter(function (x) { return x.g === g; })[0]; if (!gr) return false; var real = gr.picks.filter(function (x) { return x.lock; })[0]; return real ? b === real : b === gr.main && [].concat(g.alts || [], g.best || []).some(function (x) { return x && !!(x.lock || x.c && x.c.lock); }); } /* a game without a lock shows none */
    function row(it, g, isBackup, rank, pickCount) {
      var b = it;
      var match = MatchOpen.link({ league: g.league, id: g.value, home: g.home, away: g.away, start: startMs(g) });
      if (!isBackup && ctx.fullView !== true && Number(pickCount) > 1) {
        match += '<span class="apMk">' + Number(pickCount) + ' markets qualified</span>';
      }
      var first = isBackup
        ? '<td>↳ Backup<br>' + esc(fmtTime(g)) + '</td><td>' + esc(TableView.shown(g.leagueLabel || g.league)) + '</td><td>' + MatchOpen.link({ league: g.league, id: g.value, home: g.home, away: g.away, start: startMs(g) }) + '</td>'
        : '<td>' + (rank ? '<b>#' + Number(rank) + '</b><br>' : '') + esc(fmtTime(g)) + '</td><td>' + esc(TableView.shown(g.leagueLabel || g.league)) + '</td><td>' + match + '</td>';
      return '<tr' + (isBackup ? ' class="apSub"' : (b.lock ? ' class="apTop apMain"' : ' class="apMain"')) + '>'
        + first
        + '<td>' + esc(marketLabel(b, g)) + '</td>'
        + '<td>' + esc(lineOf(b)) + '</td>'
        + '<td>' + esc(pickLabel(b)) + (isLocked(b, g) ? ' <span class="lock">🔒</span>' : "") + (b.lineNote ? '<div class="line-note" style="font-size:9px;font-weight:600;opacity:.75;white-space:normal">' + esc(b.lineNote) + '</div>' : '') + (!b.lineNote && !isBackup && _moved(g) ? '<div class="line-note" style="font-size:9px;font-weight:600;opacity:.75;white-space:normal">The line moved, tap Predict</div>' : '') + '</td>'
        + '<td>' + esc(TableView.shown(b.grade)) + DataQuality.html(b) + '</td>'
        + '<td class="apWin">' + (fin(b.win) ? Math.round(Number(b.win) * 100) + '%' : 'NaN') + '</td></tr>';
    }

    var rows = [];
    groups.forEach(function (gr, i) {
      rows.push(row(gr.main, gr.g, false, i + 1, new Set(gr.picks.map(function(p) { return String(p && p.marketKey || ""); })).size));
      if (ctx.fullView === true) {
        gr.backups.forEach(function (b) { rows.push(row(b, gr.g, true, 0, 0)); });
      }
    });
    if (ctx.fullView !== true && liveRows.length) rows.push.apply(rows, liveRows);
    var countHead = (ctx.fullView !== true && groups.length) ? '<div class="apSectionTitle">' + "Qualifying plays · " + groups.length + " · Selected legs · " + slipSel().length + " (" + (ctx.sortTime === true || S.cfg.rankBy === "TIME" ? "TIME" : "WIN") + SlipMix.said(evOut) + ")" + '</div>' : '';
    wrap.innerHTML = countHead + '<div class="apTblWrap"><table id="apAllTbl"' + (ctx.fullView === true ? ' class="apFull"' : '') + '><thead><tr>'
      + '<th>Time</th><th>League</th><th>Match</th><th>Market</th><th>Line</th><th>Pick</th><th>Grade</th><th>Win%</th>'
      + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function makeSlipSnapshot(sel) {
    return Object.freeze((Array.isArray(sel) ? sel : []).map(function (g) {
      g = g || {}; var b = g.best || {}, k = b.book || {};
      var bk = Object.freeze({ eventId: String(k.eventId || ""), marketId: String(k.marketId || ""), specifier: k.specifier == null ? null : String(k.specifier), outcomeId: String(k.outcomeId || "") });
      var best = Object.freeze({ evp: Number(b.evp != null ? b.evp : b.pAdj != null ? b.pAdj : b.win), market: b.market, marketKey: String(b.marketKey || ""), pick: String(b.pick || ""), side: String(b.side || ""), line: b.line, reach: b.reach, dq: b.dq || null, grade: b.grade, win: b.win, projection: b.projection == null ? null : b.projection, book: bk });
      return Object.freeze({ key: String(g.key || ""), value: String(g.value || ""), league: String(g.league || ""), leagueLabel: String(g.leagueLabel || g.league || ""), home: String(g.home || ""), away: String(g.away || ""), eventDate: String(g.eventDate || ""), best: best });
    }));
  }
  function slipSnapshotKey(sel) {
    return JSON.stringify((Array.isArray(sel) ? sel : []).map(function (g) {
      var b = g && g.best || {}, k = b.book || {};
      return [String(g && g.key || ""), String(g && g.home || ""), String(g && g.away || ""), String(g && g.eventDate || ""), String(b.marketKey || ""), String(b.pick || ""), String(b.line == null ? "" : b.line), String(k.eventId || ""), String(k.marketId || ""), String(k.specifier || ""), String(k.outcomeId || ""), String(b.market || ""), String(b.side || ""), String(b.grade || ""), b.win == null ? "" : Number(b.win).toFixed(4), String(b.reach == null ? "" : JSON.stringify(b.reach)), String(b.projection == null ? "" : b.projection)];
    }));
  }

  /* the slip holds as many games as "Parlay legs" says, from the top of the table; the split and random codes keep all of them */
function slipSel() { return (Array.isArray(ctx.tableSel) ? ctx.tableSel : []).slice(0, S.cfg.legs); }
function renderBook() {
    var bar = $("apBookBar"), out = $("apBookOut"), sum = $("apBookSum"); if (!bar) return;
    var sel = slipSel();
    var snapshot = makeSlipSnapshot(sel), key = slipSnapshotKey(snapshot);
    if (ctx.bookKey !== key) { ctx.bookKey = key; if (out) out.innerHTML = ""; var so = $("apSplitOut"); if (so) so.innerHTML = ""; }
    renderMultiTools((ctx.tableSel || []).length);
    var anyPlay = false;
    try { anyPlay = ctx.shown > 0 && scopeGames(dayKeyOf(S.cfg.day)).some(function (g) { return g && g.status === "play" && (g.best || (Array.isArray(g.alts) && g.alts.length)); }); } catch (_e) { anyPlay = false; }
    var layout = "sportybet-single-double-bangbet-v4|" + (sel.length ? "slip" : "none") + "|" + (anyPlay ? "t" : "-");
    if (bar.dataset.h !== layout) {
      bar.dataset.h = layout;
      var toggle = anyPlay ? '<button type="button" class="apTool" id="apAllToggle" title="All predictions and backups" aria-label="All predictions and backups" aria-pressed="false"><span>☰</span><small>C</small></button>' : "";
      bar.innerHTML = (sel.length ? '<button type="button" class="apTool pri" id="apBook">🎫 Book on SportyBet</button>' + toggle + '<button type="button" class="apTool" id="apCopySlip">📋 Copy slip</button>' : toggle);
    }
    var tg = $("apAllToggle");
    if (tg) {
      var onNow = ctx.fullView === true;
      tg.className = "apTool" + (onNow ? " on" : "");
      tg.setAttribute("aria-pressed", onNow ? "true" : "false");
      tg.onclick = function () { ctx.fullView = ctx.fullView !== true; render(); };
    }
    if (!sel.length) { if (sum) sum.textContent = ""; return; }
    /* Owner 2 Jan 2027: Odds show before booking, from Bangbet leg odds, display only. Header: Slip · 3 Legs · Odds 5.29 */
    if (ctx.slipOddsKey !== key) {
      ctx.slipOddsKey = key; ctx.slipOdds = null; ctx.bookOdds = null;
      try {
        var quoteLegs = snapshot.map(function (g) { return { game: g, book: g.best && g.best.book }; });
        if (typeof slipQuoteOdds === "function" && quoteLegs.every(function (v) { return v.book && v.book.eventId && v.book.marketId && v.book.outcomeId; })) {
          slipQuoteOdds(quoteLegs).then(function (odds) { if (ctx.slipOddsKey === key && Number(odds) > 1) { ctx.slipOdds = Number(odds); renderBook(); } }).catch(function () {});
        }
      } catch (_e) {}
    }
    var slipOddsNow = Number(ctx.slipOdds) > 1 ? Number(ctx.slipOdds) : Number(ctx.bookOdds) > 1 && ctx.bookKey === key ? Number(ctx.bookOdds) : null;
    if (sum) sum.textContent = "Slip · " + snapshot.length + " Leg" + (snapshot.length === 1 ? "" : "s") + (slipOddsNow ? " · Odds " + slipOddsNow.toFixed(2) : "");
    var bk = $("apBook");
    if (bk && ctx.bookBusy && !bk.disabled) { bk.disabled = true; bk.textContent = "Checking the legs…"; } /* made anew while a booking runs */
    if (bk) bk.onclick = function () {
      /* Owner 2 Jan 2027: single tap = SportyBet only; double tap same button = Bangbet only. */
      if (ctx.bookBusy || ctx.multiBusy) return;
      if (ctx.bookTapTimer && ctx.bookTapKey === key) {
        clearTimeout(ctx.bookTapTimer); ctx.bookTapTimer = null; ctx.bookTapKey = "";
        bookSlip(snapshot, bk, $("apBookOut"), key, "bangbet");
        return;
      }
      ctx.bookTapKey = key;
      ctx.bookTapTimer = setTimeout(function () {
        ctx.bookTapTimer = null; ctx.bookTapKey = "";
        bookSlip(snapshot, $("apBook") || bk, $("apBookOut"), key, "sportybet");
      }, 350);
    };
    var cp = $("apCopySlip");
    if (cp) cp.onclick = function () { copyText(parlayText(sel, dayKeyOf(S.cfg.day)), function (ok) { cp.textContent = ok ? "✅ Copied" : "Copy not available"; clearTimeout(cp._back); cp._back = setTimeout(function () { cp.textContent = "📋 Copy slip"; }, 1800); /* only the newest tap turns the words back */ }); };
  }
