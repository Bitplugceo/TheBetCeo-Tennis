/* PART of index.html. Inside , piece 10 of 11. */

  function clearAll() {
    ctx.want = false; ctx.clears = (ctx.clears || 0) + 1; S.cfg = freshCfg();
S.games = {}; ctx.tableSel = []; ctx.bookKey = ""; ctx.loadedKey = "";
var bo0 = $("apBookOut"); if (bo0) bo0.innerHTML = "";
S.run.active = false; S.run.discovered = {}; S.run.info = {}; S.run.available = {}; ctx.lastErr = "";
    if (multiMode) setMultiMode(multiMode); /* closes its panel */ /* a booking that is still running keeps its place until it is done */ ctx.valOk = {};
    var so = $("apSplitOut"); if (so) so.innerHTML = "";
    _probeToken++; save(); render();
  }
  function forgetAll() {
    if (!root.confirm("Delete ALL saved predictions? The table is empty then, and stays empty until you tap Predict or choose leagues. Your selected leagues, settings and booking codes stay. (Your tracker is not touched.)")) return;
    ctx.want = false;
    var keepCfg = JSON.parse(JSON.stringify(S.cfg));
    S.games = {}; S.run.discovered = {}; S.run.info = {}; S.run.available = {}; S.run.active = false;
    /* Design: The table stays empty until Predict is tapped or leagues are chosen; nothing else fills it. */
    S.run.forgot = 1;
    S.cfg = keepCfg;
    ctx.tableSel = []; ctx.chkNote = ""; ctx.bookKey = ""; ctx.loadedKey = ""; ctx.check = null;
    var bo = $("apBookOut"); if (bo) bo.innerHTML = "";
    if (multiMode) setMultiMode(multiMode); /* closes its panel */ /* a booking that is still running keeps its place until it is done */ ctx.valOk = {};
    var so = $("apSplitOut"); if (so) so.innerHTML = "";
    _probeToken++; save(); render();
  }
  function openPanel() {
    var m = $("apModal"); if (!m) return;
    m.classList.add("open"); m.setAttribute("aria-hidden", "false");
    try { render(); } catch (e1) {}
    
    fillSoon();
  }
  function closePanel() {
    var m = $("apModal"); if (!m) return;
    m.classList.remove("open"); m.setAttribute("aria-hidden", "true");
    try { render(); } catch (e3) {}
  }
  function bind() {
    var hb = $("trackerAutoParlayBtn"); if (hb) hb.addEventListener("click", openPanel);
    $("apClose").addEventListener("click", closePanel);
    $("apPill").addEventListener("click", openPanel);
    $("apPill").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPanel(); } });
    function setLegs(n) { S.cfg.legs = clampInt(n, 1, SlipMix.MAX, S.cfg.legs); S.cfg.noCap = 1; save(); render(); }
    $("apLegsMinus").addEventListener("click", function () { setLegs(SlipMix.step(S.cfg.legs, -1, (ctx.tableSel || []).length)); });
    $("apLegsPlus").addEventListener("click", function () { setLegs(SlipMix.step(S.cfg.legs, 1, (ctx.tableSel || []).length)); });
    $("apLegs").addEventListener("input", function () {
      var raw = String($("apLegs").value || "").trim();
      if (!/^\d{1,3}$/.test(raw)) return;
      var n = parseInt(raw, 10);
      if (n >= 1 && n <= SlipMix.MAX && n !== S.cfg.legs) setLegs(n);
    });
    $("apLegs").addEventListener("change", function () { setLegs(SlipMix.typed($("apLegs").value)); $("apLegs").value = SlipMix.box(S.cfg.legs); });
    function setDay(d) {
      if (ctx.running) { var st = $("apStatus"); if (st) st.textContent = "Wait until this run is finished, then change the day."; return; }
      S.cfg.day = d; save(); render();
      var modal = $("apLeagueModal");
      if (modal && modal.classList.contains("open")) {
        drawLeagues(($("apLeagueSearch") && $("apLeagueSearch").value) || "");
      }
      fillSoon();
    }
    $("apDayBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      var menu = $("apDayMenu");
      menu.classList.toggle("open"); $("apDayBtn").setAttribute("aria-expanded", menu.classList.contains("open") ? "true" : "false");
    });
    $("apDayMenu").addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("button");
      if (!b) return;
      setDay(Number(b.dataset.d) === 1 ? 1 : 0);
      $("apDayMenu").classList.remove("open"); $("apDayBtn").setAttribute("aria-expanded", "false");
    });
    document.addEventListener("click", function () {
      var menu = $("apDayMenu"); if (menu) menu.classList.remove("open"); $("apDayBtn").setAttribute("aria-expanded", "false");
    });
    $("apSettingsBtn").addEventListener("click", function () {
      var s = $("apSettings"); if (!s) return;
      s.classList.toggle("open");
      $("apSettingsBtn").classList.toggle("on", s.classList.contains("open")); $("apSettingsBtn").setAttribute("aria-expanded", s.classList.contains("open") ? "true" : "false");
    });
    function seg(id, fn) { $(id).addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("button"); if (!b) return; fn(b); save(); render(); }); }
    seg("apGradeSeg", function (b) { S.cfg.minGrade = b.dataset.g; });
    seg("apRankSeg", function (b) { S.cfg.rankBy = b.dataset.r === "TIME" ? "TIME" : "WIN" ; });
    $("apSortTime").addEventListener("click", function () {
      ctx.sortTime = ctx.sortTime !== true;
      $("apSortTime").classList.toggle("on", ctx.sortTime === true);
      $("apSortTime").setAttribute("aria-pressed", ctx.sortTime === true ? "true" : "false");
      render();
    });
    $("apLeaguesBtn").addEventListener("click", openLeagues);
    $("apLeagueDone").addEventListener("click", closeLeagues);
    $("apLeagueSearch").addEventListener("input", function () { drawLeagues($("apLeagueSearch").value); });
    $("apLeagueList").addEventListener("change", function (e) { var t = e.target; if (t && t.type === "checkbox") { setLeague(t.value, t.checked); save(); $("apLeagueCount").textContent = $("apLeagueList").querySelectorAll("input").length + " shown · " + S.cfg.leagues.length + " selected"; } });
    (function bindLeagueAZ() {
      var az = $("apLeagueAZ"), list = $("apLeagueList"); if (!az || !list) return;
      var dragging = false, lastJ = "";
      function jump(L) { var h = $("apLL_" + L); if (h) { h.style.position = "static"; var top = h.offsetTop; h.style.position = ""; list.scrollTop = top; } }
      function go(y) {
        if (!az.children.length) return;
        var letters = Array.prototype.map.call(az.children, function (b) { return b.dataset.l; }), r = az.getBoundingClientRect(), i = Math.floor((y - r.top) / (r.height / letters.length)); i = Math.max(0, Math.min(letters.length - 1, i));
        var L = letters[i], k;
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
