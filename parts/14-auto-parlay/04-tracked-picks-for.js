/* PART of index.html. Inside , piece 3 of 11. */
  /* Design: Auto Parlay fills from picks that were already predicted; it never predicts them again. */
  function finishGame(g, picks, meta) {
    /* the published pick stands, with the line of now beside it */
    try { var A1 = {}, ids1 = [g.value, g.eventId].filter(Boolean), W1 = root.tnOnePick; if (!g.src) (picks || []).forEach(function (p) { if (p && p.fromTracked !== true) A1[p.marketKey] = W1.answer(Object.assign({}, p, { chance: W1.chanceOf(p) }), Date.now()); });
      g.pub = W1.stamp(ids1); g.svAt = savedAtOf(g); picks = W1.publish(picks, ids1, Object.keys(A1).length ? function (mk) { return A1[mk]; } : null); } catch (_pub) {}
    var res = bestOfGame(picks, meta);
    g.at = Date.now(); g.err = ""; g.eventId = String(meta.eventId || g.value || "");
    if (meta.eventDate && !g.eventDate) g.eventDate = String(meta.eventDate);
    
    g.sig = null;
    try {
      var ev2 = tnSbEvent(root.__tnSbSnap, g.value);
      if (ev2) { var sg = sigOfEvent(ev2); g.sbId = String(ev2.id); g.chk = Date.now(); g.noLines = sg ? 0 : 1; if (sg) g.sig = sg; }
    } catch (eSg) {}
    if (res.best) {
      g.status = "play";
      g.best = res.best;
      g.alts = res.alts && res.alts.length ? res.alts : [res.best];
    } else {
      g.status = "noplay";
      g.best = null;
      g.alts = [];
      g.held = (picks || []).map(function (p) { return String(p && p.reason || ""); }).filter(function (w) { return /^LEAGUE (TRUST NOT LOADED|PAUSED)/.test(w); })[0] || "";
    }
  }
  function savedResultFor(g) {
    var ev = tnSbEvent(root.__tnSbSnap, g.value), lg = TN_LEAGUES[g.league]; if (!ev || !lg) return null;
    var rows = tnSavedRows(ev, lg); if (!rows) return null;
    return { picks: tnFinalPicks(rows, { eventId: ev.id }), meta: { eventId: String(ev.id), homeTeam: ev.h, awayTeam: ev.a, eventDate: new Date(ev.t).toISOString() } };
  }
  function trackedPicksFor(g) {
    var rows = typeof g_tracker !== "undefined" && g_tracker && Array.isArray(g_tracker.picks) ? g_tracker.picks : []; if (!rows.length || !g) return null;
    var tn = function (v) { return String(v == null ? "" : v).toLowerCase().replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); };
    var ids = [g.value, g.eventId, g.sbId].map(function (v) { return String(v == null ? "" : v).trim(); }).filter(Boolean);
    var ko = startMs(g), h = tn(g.home), a = tn(g.away), byMk = {}, ev = tnSbEvent(root.__tnSbSnap, g.value), listed = ev ? tnSbLines(ev).all : null;
    rows.forEach(function (p) {
      if (!p || p.lean || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
      if (engineRule.hard() && (p.rule ? p.rule !== engineRule.tag() : p.autoPick === true || p.src === "shadow")) return; /* made in Normal, or by the background run before this rule */
      var same = ids.indexOf(String(p.eventId || "")) >= 0;
      if (!same && h && a) { var t = Number(p.eventDate) || Date.parse(String(p.eventDate || "")); same = tn(p.homeTeam) === h && tn(p.awayTeam) === a && isFinite(ko) && isFinite(t) && Math.abs(t - ko) < 6 * 3600e3; }
      if (!same) return;
      if (listed && !listed.some(function (L) { return L.tnKey === p.marketKey && Number(L.line) === Number(p.line); })) return; /* its line is gone: another pick on this market may still be good */
      var at = Number(p.createdAt) || Date.parse(String(p.createdAt || "")) || 0, mk = String(p.marketKey || "");
      if (!byMk[mk] || (at || Infinity) < (byMk[mk].at || Infinity)) /* one without a time is not the first */ byMk[mk] = { p: p, at: at }; /* the pick made first counts */
    });
    var keys = Object.keys(byMk); if (!keys.length) return null;
    var first = byMk[keys[0]].p, t0 = Number(first.eventDate) || Date.parse(String(first.eventDate || ""));
    if (isFinite(t0) && t0 <= Date.now()) return null;
    var picks = keys.map(function (k) {
      var t = byMk[k].p, txt = String(t.displayPick || t.pick || "").trim();
      return Object.assign({}, t, { paidOf: function (line, side) { var L = (listed || []).filter(function (y) { return y.tnKey === t.marketKey && !y.suspended && Number(y.line) === line; })[0], s = L && (side === "OVER" || side === "A" ? L.s1 : L.s2); return s ? s.paid : null; }, dq: tnDqOf(t), name: t.marketName || t.market || t.name || String(t.marketKey || "").toUpperCase(), pick: txt, displayPick: txt,
        winProbability: fin(t.winProbability) ? Number(t.winProbability) : fin(t.prob) ? Number(t.prob) * (1 - (fin(t.pushProbability) ? Number(t.pushProbability) : 0)) : NaN,
        confidenceDisplay: t.confidenceDisplay || t.grade || t.confidence || "", fromTracked: true });
    });
    if (!picks.some(isFullPlay)) return null;
    return { picks: picks, meta: { eventId: String(g.value || first.eventId || ""), homeTeam: first.homeTeam || g.home, awayTeam: first.awayTeam || g.away, eventDate: first.eventDate } };
  }

  function savedAtOf(g) { var x = tnSavedMap()[g.value]; return x ? Number(x.at) || 0 : 0; }
  function apMoved(g) { var ev = tnSbEvent(root.__tnSbSnap, g.sbId || g.value), sig = ev ? sigOfEvent(ev) : null; return !!sig && (!g.sig || sigChanged(g.sig, sig)); }
  /* Design: a chosen league fills the table by itself with what is ready: the background run's predictions and the open picks. Nothing is predicted here, and a match without
     anything ready waits for Predict without being shown as unfinished. */
  var fillTurn = 0; document.addEventListener("engine-mode", function () { fillTurn++; });
  async function fillReady() {
    if (!S || S.run.forgot || ctx.running || ctx.filling || !S.cfg.leagues.length || !$("apModal").classList.contains("open")) return 0;
    ctx.filling = true; var dk = dayKeyOf(S.cfg.day), n = 0, had = {}, fillTag = engineRule.tag(), wish = function () { return [dayKeyOf(S.cfg.day), S.cfg.leagues.join(), engineRule.tag(), fillTurn].join("|"); }, asked = wish(), stop = function () { return ctx.running || S.run.forgot || dk !== dayKeyOf(S.cfg.day); };
    try {
      await Promise.race([Promise.all([tnPullSaved(false).catch(function () {}), tnSbSnapshot().catch(function () {})]), sleep(8000)]);
      Object.keys(S.games).forEach(function (k) { had[k] = 1; });
      for (var i = 0; i < S.cfg.leagues.length && !stop(); i++) { try { await discover(S.cfg.leagues[i], dk); } catch (_d) { var _say = "Games of " + leagueLabel(S.cfg.leagues[i]) + " could not be loaded, tap Predict again"; if (String(ctx.lastErr).indexOf(_say) < 0) ctx.lastErr = (ctx.lastErr ? ctx.lastErr + "; " : "") + _say; } }
      var list = stop() ? [] : scopeGames(dk);
      for (var j = 0; j < list.length && !stop(); j++) {
        var g = list[j]; if (hasStarted(g)) { if (!had[g.key]) delete S.games[g.key]; continue; }
        var again = g.status !== "play" && g.status !== "noplay" || (g.src === "saved" || g.src === "tracked") && (Date.now() - Number(g.at) > 6e5 || savedAtOf(g) !== Number(g.svAt || 0) || apMoved(g) || g.pub !== root.tnOnePick.stamp([g.value, g.eventId].filter(Boolean)));
        if (!again) continue;
        var x = null, src = "saved"; try { x = savedResultFor(g); if (!x) { src = "tracked"; x = trackedPicksFor(g); } } catch (_g) { engineDebug("ready list: a match could not be read " + g.key, { e: String(_g && _g.message || _g) }); continue; } /* one match that can not be read does not stop the others */
        if (x) { var tag = engineRule.tag(); g.src = src; finishGame(g, x.picks, x.meta); if (tag !== engineRule.tag()) waitAgain(g); else n++; } else if (g.status === "pending" && !had[g.key]) delete S.games[g.key];
        if (j % 20 === 19) await sleep(0);
      }
      if (!S.run.forgot) save(); /* also what only went out or was brought up to date */ if (n) render();
    } finally { ctx.filling = false; if (S && S.run.forgot) S.games = {}; if (S) render(); }
    if (fillTag !== engineRule.tag() && S && !S.run.forgot) fillSoon(); /* the mode changed while filling: what it reset waits to be filled in the new mode */
    else if (S && !S.run.forgot && asked !== wish()) fillSoon(); /* another day, other leagues or a mode that went there and back while filling: the new choice is filled too */
    return n;
  }
  function fillSoon() { fillReady().catch(function (e) { ctx.lastErr = String(e && e.message || e); }); }

  function pendingFor(dk) {
    var order = S.cfg.leagues;
    return Object.keys(S.games).map(function (k) { return S.games[k]; }).filter(function (g) {
      return g.status === "pending" && g.dayKey === dk && order.indexOf(g.league) >= 0;
    }).sort(function (a, b) { return (order.indexOf(a.league) - order.indexOf(b.league)) || ((startMs(a) || 9e15) - (startMs(b) || 9e15)); });
  }
  function scopeGames(dk) {
    return Object.keys(S.games).map(function (k) { return S.games[k]; }).filter(function (g) { return g.dayKey === dk && S.cfg.leagues.indexOf(g.league) >= 0; });
  }

  var _wakeTurn = 0, _wakeP = null;
  function acquireWake() {
    if (!navigator.wakeLock || ctx.wake) return Promise.resolve();
    if (_wakeP) return _wakeP;
    var turn = _wakeTurn, own = _wakeP = navigator.wakeLock.request("screen").then(function (w) {
      if (_wakeP === own) _wakeP = null;
      if (turn !== _wakeTurn) { try { w.release(); } catch (e) {} return; }
      ctx.wake = w; w.addEventListener && w.addEventListener("release", function () { if (ctx.wake === w) ctx.wake = null; });
    }, function () { if (_wakeP === own) _wakeP = null; });
    return own;
  }
  function releaseWake() { _wakeTurn++; _wakeP = null; try { if (ctx.wake) ctx.wake.release(); } catch (e) {} ctx.wake = null; }

  function fetchT(url, opts, ms) {
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null, to = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, ms || 15000) : null;
    opts = Object.assign({}, opts || {}); if (ctl) opts.signal = ctl.signal;
    return fetch(url, opts).finally(function () { if (to) clearTimeout(to); });
  }
  /* LOCKED INPUT fetchEvent: owner order, do not change. */
  async function fetchEvent(id, retry, g) {
    var snap = null; try { snap = await tnSbSnapshot(); } catch (e) { return null; }
    var c = tnSbEvent(snap, String(id || "").indexOf("sr:match:") === 0 ? id : "sr:match:" + String(id || "").replace(/^sr:match:/, ""));
    if (!c) return null;
    var L = tnSbLines(c);
    return { data: { eventId: c.id, homeTeamName: c.h, awayTeamName: c.a, status: Number(c.t) > Date.now() ? 0 : 1 /* a match that has begun is not before the match */, sbMain: L.main, sbAll: L.all, at: snap.at, markets: [] } };
  }
  /* END LOCKED INPUT */
  /* LOCKED INPUT ensureMarketLines: owner order, do not change. */
  async function ensureMarketLines(g, gen, tries) {
    for (var i = 0; i < tries; i++) {
      var fx = AppState.fixture;
      if ((root.__tnMatchGen || 0) !== gen || !fx || String(fx.eventId) !== String(g.value)) return false;
      if (AppState.sportyEvent) return true;
      try { await fetchLines(); } catch (e) { }
    }
    var f2 = AppState.fixture;
    return !!(AppState.sportyEvent && f2 && String(f2.eventId) === String(g.value) && (root.__tnMatchGen || 0) === gen);
  }
  /* END LOCKED INPUT */
