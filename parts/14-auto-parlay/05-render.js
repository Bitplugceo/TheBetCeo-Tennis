/* PART of index.html. Inside , piece 4 of 11. */

  function sigOfEvent(ev) { var main = tnSbLines(ev).main, o = {}, n = 0; Object.keys(main).forEach(function (k) { o[k] = [main[k].line == null ? 0 : Number(main[k].line)]; n++; }); return n ? o : null; }
  function sigChanged(a, b) { return !!a && !!b && Object.keys(Object.assign({}, a, b)).some(function (k) { return !a[k] || !b[k] || a[k][0] !== b[k][0]; }); } /* a market that is gone counts too */
  async function recheckSaved(dk) {
    var snap = await tnSbSnapshot(), changed = 0, reBook = 0;
    scopeGames(dk).forEach(function (g) {
      if (!g || (g.status !== "play" && g.status !== "noplay") || hasStarted(g)) return;
      if (g.status === "play" && g.best && !g.best.book && !g.bkTried) { g.status = "pending"; g.bkTried = 1; reBook++; return; }
      var ev = tnSbEvent(snap, g.sbId || g.value), sig = ev ? sigOfEvent(ev) : null; if (!sig) return;
      g.chk = Date.now();
      if (!g.sig) { if (g.noLines && g.status === "noplay") { g.status = "pending"; g.err = ""; g.noLines = 0; changed++; } g.sig = sig; }
      else if (sigChanged(g.sig, sig)) { g.status = "pending"; g.err = ""; changed++; }
    });
    var parts = [];
    if (changed) parts.push(changed + " to predict again (line moved)");
    if (reBook) parts.push(reBook + " older play" + (reBook === 1 ? "" : "s") + " to run once more for booking");
    ctx.chkDay = dayKeyOf(S.cfg.day); ctx.chkNote = parts.join(" · ");
  }

  async function runLoop(fresh) {
    if (ctx.running) return;
    ctx.running = true; ctx.want = true; S.run.forgot = 0; ctx.lastErr = "";
    var dk = dayKeyOf(S.cfg.day);
    if (fresh) {
      S.run.discovered = {};
      scopeGames(dk).forEach(function (g) { if (["error", "nodata", "noline", "gone"].indexOf(g.status) >= 0) { g.status = "pending"; g.err = ""; } });
    }
    S.run.active = true; save(); render(); acquireWake();
    try {
      for (var i = 0; i < S.cfg.leagues.length && ctx.want; i++) {
        var lg = S.cfg.leagues[i], dkey = lg + "|" + dk;
        if (S.run.discovered[dkey]) continue;
        try { var turn = ctx.clears; await discover(lg, dk); if (turn === ctx.clears) S.run.discovered[dkey] = 1; }
        catch (e) { S.run.info[dkey] = { n: 0, fresh: 0, err: String(e && e.message || e).slice(0, 100), at: Date.now() }; ctx.lastErr = (ctx.lastErr ? ctx.lastErr + "; " : "") + "Games of " + leagueLabel(lg) + " could not be loaded, tap Predict again"; }
        save(); render();
      }
      if (ctx.want) { try { await Promise.race([tnPullSaved(false), sleep(2500)]); } catch (_eSv) {} }
      if (ctx.want) { try { await recheckSaved(dk); } catch (eRc) { ctx.lastErr = ctx.lastErr || String(eRc && eRc.message || eRc); /* what was said about the match list stays */ } save(); render(); }
      var reused = 0;
      for (;;) {
        if (!ctx.want) break;
        var g = pendingFor(dk)[0]; if (!g) break;
        var turns = "";
        try { turns = await predictOne(g); } catch (e) { setErr(g, e && e.message || e); }
        if (g.status === "pending" && ctx.want && turns !== "again") { g.status = "error"; g.err = g.err || "Skipped"; }
        if (g.src === "saved" || g.src === "tracked") { if (++reused % 20 === 0) { save(); render(); await sleep(0); } }
        else { save(); render(); await sleep(0); }
      }
    } finally {
      var finished = ctx.want;
      ctx.running = false; if (S.run.forgot) S.games = {}; ctx.want = false; S.run.active = false; save(); releaseWake(); render();
      if (finished) { try { var _c = counts(dayKeyOf(S.cfg.day)); window.tnApDone && window.tnApDone(_c.total ? _c.play + " play" + (_c.play === 1 ? "" : "s") + " found from " + _c.total + " matches" : ctx.lastErr ? ctx.lastErr : "No matches found " + (S.cfg.day ? "tomorrow" : "today") + " in the chosen leagues"); } catch (eN) {} }
    }
  }
  function pauseRun() { ctx.want = false; S.run.active = false; save(); render(); }

