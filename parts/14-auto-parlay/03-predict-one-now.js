/* PART of index.html. Inside , piece 2 of 11. */
  function bestOfGame(picks, meta) {
    var ok = (Array.isArray(picks) ? picks : []).filter(isFullPlay).map(function (p) { return { p: p, s: strength(p) }; }).filter(function (x) { return isFinite(x.s); });
    if (!ok.length) return { best: null, alts: [], n: 0 };
    ok.sort(cmpPick);
    var alts = ok.map(function (x) { return candFromPick(x.p, x.s, meta); });
    var seen = {}, uniq = [];
    alts.forEach(function (c) {
      var k = String(c.marketKey || "") + "|" + String(c.pick || "") + "|" + String(c.line);
      if (seen[k]) return; seen[k] = 1; uniq.push(c);
    });
    return { n: uniq.length, best: uniq[0], alts: uniq };
  }
  function dirOfCand(c) {
    var m = /^(OVER|UNDER)\b/i.exec(String(c && c.pick || "").trim());
    return m ? m[1].toUpperCase() : "";
  }
  var TIER_EXPLICIT = { "ATP": 3, "WTA": 3, "CHALLENGER": 2, "WTA 125K": 2, "ITF": 1, "UTR": 1 };
  var TIER0_RE = /simulated/i;
  function leagueTier(lk) {
    var l = (typeof TN_LEAGUES !== "undefined" && TN_LEAGUES[lk]) || null, c = l ? String(l.cat || "") : "", s = c.toUpperCase().trim();
    if (!l) return 0; /* a league that is not registered says nothing about its level */
    if (Object.prototype.hasOwnProperty.call(TIER_EXPLICIT, s)) return TIER_EXPLICIT[s];
    if (TIER0_RE.test(c)) return 0;
    return 1;
  }

  function candKey(c) {
    var b = c && c.book || {};
    return String(c && c.marketKey || "") + "|" + String(c && c.pick || "") + "|" + String(c && c.line) + "|" +
      [b.eventId, b.marketId, b.specifier, b.outcomeId].map(function (x) { return String(x == null ? "" : x).trim(); }).join("|");
  }


  function pickLabel(b) {
    var t = String(b && b.pick || "").trim(), ln = b && b.line;
    if (ln == null || !isFinite(Number(ln))) return t;
    var nums = t.match(/-?\d+(?:\.\d+)?/g) || [];
    var has = nums.some(function (x) { return Math.abs(Math.abs(Number(x)) - Math.abs(Number(ln))) < 1e-9; });
    return has ? t : (t + " " + ln).trim();
  }
  function marketLabel(b, g) {
    var m = String(b && b.market || ""), mk = String(b && b.marketKey || "").toLowerCase(), h = (g && g.home) || "Home", a = (g && g.away) || "Away";
    if (mk === "pa") return String(h).split(",")[0] + " Games";
    if (mk === "pb") return String(a).split(",")[0] + " Games";
    return m.replace(/\bTeam A\b/g, h).replace(/\bTeam B\b/g, a);
  }
  function sameSelection(g) {
    var ls = $("leagueSelect"), fs = $("fixtureSelect");
    return !!ls && !!fs && ls.value === g.league && (!fs.value || fs.value === g.value);
  }
  function fmtPct(x) { return (x * 100 < 10 ? (x * 100).toFixed(1) : String(Math.round(x * 100))) + "%"; }

  function leagueOptions() {
    var snap = root.__tnSbSnap; if (snap && typeof tnSbDayLeagues === "function") {
      var off0 = keyToOffset(dayKeyOf(S.cfg.day)); if (!isFinite(off0) || off0 < 0) return [];
      var m0 = tnSbDayLeagues(snap, off0), out0 = [];
      m0.forEach(function (n, k) { var L = TN_LEAGUES[k]; if (L) out0.push({ v: k, t: L.name, n: n }); });
      return out0;
    }
    var sel = $("leagueSelect"); if (!sel) return [];
    var out = [];
    Array.prototype.forEach.call(sel.options, function (o) {
      if (!o.value || o.value === "unknown") return;
      out.push({ v: o.value, t: String(o.textContent || o.value).trim() });
    });
    return out;
  }
  function leagueLabel(v) { var l = leagueOptions().filter(function (x) { return x.v === v; })[0]; return l ? l.t : v; }

