/* PART of index.html. Inside , piece 3 of 11. */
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
