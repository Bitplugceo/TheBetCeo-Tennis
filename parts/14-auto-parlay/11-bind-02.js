/* PART of index.html. Inside , piece 10 of 11. */
        if (!$("apLL_" + L)) { for (k = i; k < letters.length && !$("apLL_" + letters[k]); k++); if (k >= letters.length) for (k = i; k >= 0 && !$("apLL_" + letters[k]); k--); L = letters[k]; }
        if (L && L !== lastJ) { lastJ = L; jump(L); }
      }
      az.addEventListener("click", function (e) { var b = e.target && e.target.closest ? e.target.closest("b[data-l]") : null; if (b && !b.classList.contains("off")) jump(b.dataset.l); });
      az.addEventListener("touchstart", function (e) { var x = e.touches && e.touches[0]; if (x) { dragging = true; lastJ = ""; go(x.clientY); } }, { passive: true });
      az.addEventListener("touchmove", function (e) { var x = e.touches && e.touches[0]; if (x && dragging) go(x.clientY); }, { passive: true });
      az.addEventListener("touchend", function () { dragging = false; lastJ = ""; }, { passive: true });
      az.addEventListener("touchcancel", function () { dragging = false; lastJ = ""; }, { passive: true });
      if (window.PointerEvent) { az.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") return; dragging = true; lastJ = ""; try { az.setPointerCapture(e.pointerId); } catch (_e) {} go(e.clientY); }, { passive: true }); az.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch" && dragging) go(e.clientY); }, { passive: true }); az.addEventListener("pointerup", function () { dragging = false; lastJ = ""; }, { passive: true });
 az.addEventListener("pointercancel", function () { dragging = false; lastJ = ""; }, { passive: true }); }
    })();
    $("apLeagueAll").addEventListener("click", function () {
      var boxes = $("apLeagueList").querySelectorAll("input"); if (!boxes.length) return;
      Array.prototype.forEach.call(boxes, function (cb) { cb.checked = true; setLeague(cb.value, true); }); save(); $("apLeagueCount").textContent = boxes.length + " shown · " + S.cfg.leagues.length + " selected";
    });
    $("apLeagueNone").addEventListener("click", function () {
Array.prototype.forEach.call($("apLeagueList").querySelectorAll("input[value]"), function(cb) {
cb.checked = false;
setLeague(cb.value, false);
}); save(); $("apLeagueCount").textContent = $("apLeagueList").querySelectorAll("input").length + " shown · 0 selected";
    });
    $("apStart").addEventListener("click", function () { try { if (window.Notification && Notification.permission === "default" && !localStorage.getItem("TN_AP_NOTIF_ASKED")) { localStorage.setItem("TN_AP_NOTIF_ASKED", "1"); Notification.requestPermission().catch(function () {}); } } catch (_n) {} runLoop(true).catch(function (e) { ctx.lastErr = String(e && e.message || e); render(); }); });
    $("apPause").addEventListener("click", pauseRun);
    bindMulti();
    $("apClear").addEventListener("click", clearAll);
    $("apForget").addEventListener("click", forgetAll);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && ctx.running) acquireWake(); });
  }
  function init() {
    if (!$("apModal") || S) return;
    S = load(); S.run.active = false; save();
    bind(); render();
  }
/* Design: a tap on a match name opens its full prediction page (shared/match-open.js). */
MatchOpen.start({
  leave: function () { var on = !!(ctx.running || ctx.want); if (on) pauseRun(); var m = $("apModal"), t = $("trackerModal"); if (m && m.classList.contains("open")) closePanel(); if (t && t.classList.contains("open")) $("trackerCloseBtn").click(); return on; },
  busy: function () { return !!ctx.running; },
  load: function (x, day) { return ensureFixtures(x.league, day, !(x.id && hasFixture(x.league, x.id))); },
  run: function () { $("runBtn").click(); }
});
  root.BBAutoParlay = { _dayKey: dayKeyOf, _fetchEvent: fetchEvent, _ensureFixtures: ensureFixtures, _render: function () { render(); }, _book: { preflightLegs: preflightLegs, validateLegs: validateLegs, bookSafe: bookSafe, bookSlip: bookSlip, snapKey: function () { return slipSnapshotKey(makeSlipSnapshot(slipSel())); } }, fillReady: fillReady, leagueTier: leagueTier, candKey: candKey, parlayText: parlayText, slipStats: slipStats, open: openPanel, isFullPlay: isFullPlay, bestOfGame: bestOfGame, pickLabel: pickLabel, marketLabel: marketLabel, _t: { load: function () { S = load(); return S; }, state: function () { return S; }, runLoop: runLoop, ctx: ctx, predictOne: predictOne, discover: discover, pendingFor: pendingFor, dayKeyOf: dayKeyOf, clearAll: clearAll, forgetAll: forgetAll, recheckSaved: recheckSaved, sigOfEvent: sigOfEvent, savedResultFor: savedResultFor, finishGame: finishGame, sigChanged: sigChanged, renderBook: renderBook, fetchEvent: fetchEvent, preflightLegs: preflightLegs, validateLegs: validateLegs, postBook: postBook, validateSel: tnValidateLiveSelection, leagueOptions: leagueOptions, probeAvailableLeagues: probeAvailableLeagues, availableMap: availableMap } };
  if (typeof document !== "undefined" && document.addEventListener) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init(); }
})(typeof window !== "undefined" ? window : globalThis);
