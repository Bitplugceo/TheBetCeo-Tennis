/* PART of index.html. Inside , piece 1 of 11. */
(function (root) {
  "use strict";
  var LS_KEY = "TN_AUTOPARLAY_V1";
  var S = null;
  var ctx = { want: false, running: false, wake: null, loadedKey: "", lastErr: "", fullView: false, sortTime: false, multiBusy: false, valOk: {} };
  root.__apRunning = function () { return !!ctx.running; };

  function $(id) { return document.getElementById(id); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fin(x) { return (typeof x === "number" && isFinite(x)) || (typeof x === "string" && x.trim() !== "" && isFinite(Number(x))); }
  function clampInt(v, lo, hi, d) { var n = parseInt(v, 10); if (!isFinite(n)) return d; return Math.max(lo, Math.min(hi, n)); }
  async function waitFor(fn, timeoutMs, stepMs) {
    var t0 = Date.now();
    for (;;) {
      var v = null; try { v = fn(); } catch (e) { v = null; }
      if (v) return true;
      if (Date.now() - t0 > timeoutMs) return false;
      await sleep(stepMs || 150);
    }
  }
  function withTimeout(p, ms) { return Promise.race([Promise.resolve(p), sleep(ms).then(function () { return "__timeout__"; })]); }

  function dayKeyOf(offset) {
    var d = new Date((watDayKey(Date.now()) + offset) * 86400000);
    return "" + d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, "0") + String(d.getUTCDate()).padStart(2, "0");
  }
  function keyToOffset(key) {
    var m = String(key || "").match(/^(\d{4})(\d{2})(\d{2})$/); if (!m) return NaN;
    var day = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))); if (day.getUTCMonth() !== Number(m[2]) - 1 || day.getUTCDate() !== Number(m[3])) return NaN;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000 - watDayKey(Date.now());
  }
  function startMs(g) { var t = Date.parse(g && g.eventDate || ""); return isFinite(t) ? t : NaN; }
  function hasStarted(g) { var t = startMs(g); return isFinite(t) && t <= Date.now(); }
  function fmtTime(g) {
    var t = startMs(g); if (!isFinite(t)) return "NaN";
    var d = new Date(t), h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
    return (h % 12 || 12) + ":" + m + (h >= 12 ? " PM" : " AM");
  }

/* LOCKED NOTE #23: chosen by the owner, see LOCKED-NOTES.md. */
  function freshCfg() { return { legs: 8, day: 0, leagues: [], minGrade: "B", rankBy: "WIN" }; }
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch (e) { s = null; }
    if (!s || typeof s !== "object" || s.v !== 1) s = { v: 1 };
    s.cfg = Object.assign(freshCfg(), s.cfg && typeof s.cfg === "object" ? s.cfg : {});
    s.cfg.legs = SlipMix.keep(s.cfg); s.cfg.noCap = 1;
    s.cfg.day = s.cfg.day === 1 ? 1 : 0;
    if (!Array.isArray(s.cfg.leagues)) s.cfg.leagues = [];
    s.cfg.leagues = s.cfg.leagues.filter(function (v, i, a) { return typeof v === "string" && v && a.indexOf(v) === i; });
    s.cfg.minGrade = s.cfg.minGrade === "B+" ? "B" : ( ["C", "B", "A"].indexOf(s.cfg.minGrade) >= 0 ? s.cfg.minGrade : "B" );
    /* Design: saved predictions have no age limit here (a saved game is re-run only when its lines change), no spread caps,
       ranked by calibrated win chance. */
    delete s.cfg.ttlH; delete s.cfg.diversify; delete s.cfg.skipNegEv; delete s.cfg.onlyPriced; delete s.odds;
    s.cfg.rankBy = [ "WIN", "TIME" ].indexOf(String(s.cfg.rankBy || "WIN").toUpperCase()) >= 0 ? String(s.cfg.rankBy || "WIN").toUpperCase() : "WIN";
    delete s.cfg.ev;
    if (s.finalEligibilityVersion !== 2) {
      Object.keys(s.games || {}).forEach(function (k) { var g = s.games[k]; if (g && (g.status === "play" || g.status === "noplay")) { g.status = "pending"; g.best = null; g.alts = []; g.err = "Re-run once: last-5 + H2H verification has been upgraded."; } });
      s.finalEligibilityVersion = 2;
    }
    if (!s.games || typeof s.games !== "object" || Array.isArray(s.games)) s.games = {};
    forMode(s);
    s.run = Object.assign({ active: false, discovered: {}, info: {}, available: {} }, s.run && typeof s.run === "object" ? s.run : {});
    s.run.active = false;
    if (!s.run.discovered || typeof s.run.discovered !== "object" || Array.isArray(s.run.discovered)) s.run.discovered = {};
    if (!s.run.available || typeof s.run.available !== "object" || Array.isArray(s.run.available)) s.run.available = {};
    if (!s.run.info || typeof s.run.info !== "object" || Array.isArray(s.run.info)) s.run.info = {};
    var cutoff = dayKeyOf(-1);
    Object.keys(s.games).forEach(function (k) { var g = s.games[k]; if (!g || !g.dayKey || String(g.dayKey) < cutoff || String(g.dayKey) > dayKeyOf(1)) delete s.games[k]; else if (["pending", "play", "noplay", "projection", "nodata", "noline", "error", "gone", "started"].indexOf(g.status) < 0) waitAgain(g); });
    Object.keys(s.run.info).forEach(function (k) { if (String(k).split("|").pop() < cutoff) delete s.run.info[k]; });
    Object.keys(s.run.available).forEach(function (k) { if (String(k) < cutoff) delete s.run.available[k]; });
    Object.keys(s.run.discovered).forEach(function (k) { if (String(k).split("|").pop() < cutoff) delete s.run.discovered[k]; });
    return s;
  }
  /* Design: games filled in the other mode, or before this rule, are filled again: what the table shows always belongs to the mode on the button. Started games stay. */
  /* a game made in the other mode is an ordinary game that waits again, with none of the old fill's identity left */ 
  function waitAgain(g) { g.status = "pending"; g.err = ""; g.best = null; g.alts = []; ["src", "nPlays", "pub", "svAt", "sig", "sbId", "chk", "noLines", "bkTried", "held"].forEach(function (k) { delete g[k]; }); }
  function forMode(s) {
    if (s.rule === engineRule.tag()) return false;
    Object.keys(s.games).forEach(function (k) { var g = s.games[k]; if (!g || ["play", "noplay", "projection"].indexOf(g.status) < 0 || hasStarted(g)) return; waitAgain(g); });
    s.rule = engineRule.tag(); return true;
  }
  /* the league records arrived, or a pause is over: what was held for it is predicted again */
  document.addEventListener("league-trust", function () {
    try {
      if (!S || !S.games) return; var n = 0;
      Object.keys(S.games).forEach(function (k) { var g = S.games[k], L = g && TN_LEAGUES[g.league]; if (!g || g.status !== "noplay" || !g.held || hasStarted(g) || !tnHoldOver(g.held, L && L.name)) return; waitAgain(g); n++; });
      if (n) { save(); if ($("apModal")) { render(); fillSoon(); } }
    } catch (_t) {}
  });
  document.addEventListener("engine-mode", function () { try { if (S && S.games && forMode(S)) save(); if ($("apModal")) { render(); fillSoon(); } } catch (_m) {} });
  function save() { var full = "Could not save memory (storage full?)"; try { localStorage.setItem(LS_KEY, JSON.stringify(S)); if (ctx.lastErr === full) ctx.lastErr = ""; } catch (e) { ctx.lastErr = full; } }

