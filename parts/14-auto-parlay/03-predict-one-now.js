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

  function hasFixture(league, value) {
    var ls = $("leagueSelect"), fs = $("fixtureSelect"); if (!ls || !fs || ls.value !== league) return false;
    return Array.prototype.some.call(fs.options, function (o) { return o.value === value; });
  }
  /* LOCKED INPUT ensureFixtures: owner order, do not change. */
  async function ensureFixtures(league, offset, force) {
    var ls = $("leagueSelect"); if (!ls) throw new Error("League list not found");
    var key = league + "|" + offset;
    if (!force && ctx.loadedKey === key && ls.value === league && g_fixtureDay === offset) return; /* the main screen may have loaded another day since */
    if (typeof g_fixtureDay !== "undefined" && (g_fixtureDay !== offset || !Array.prototype.some.call(ls.options, function (o) { return o.value === league; }))) {
      var r0 = await withTimeout(loadFixtures(offset), 20000);
      if (r0 === "__timeout__") throw new Error("Match list timed out");
    }
    if (ls.value !== league) {
      ls.value = league;
      if (ls.value !== league) throw new Error("League has no matches on this day");
      ls.dispatchEvent(new Event("input", { bubbles: true }));
      ls.dispatchEvent(new Event("change", { bubbles: true }));
      await waitFor(function () { return !root.__tnLeagueBusy; }, 20000, 25);
    }
    var r = await withTimeout(loadFixtures(offset), 20000);
    if (r === "__timeout__") throw new Error("Match list timed out");
    if (r === "__superseded__") throw new Error("Match list was replaced by a newer request while loading");
    ctx.loadedKey = key;
  }
  /* END LOCKED INPUT */
  /* a game that was moved to another day goes to the list of that day and is predicted anew */
  function apToDay(g, dk) { if (g.dayKey === dk) return false; waitAgain(g); g.dayKey = dk; g.at = 0; return true; }
  async function discover(league, dk) {
    var off = keyToOffset(dk); if (!isFinite(off) || off < 0) return 0;
    /* Design: the games of a league come straight from the line list in memory, without driving the home page */
    var turn = ctx.clears, snap = await tnSbSnapshot(); if (turn !== ctx.clears) return 0; /* the list was cleared while this was loading */
    var found = tnSbDay(snap, off).filter(function (c) { return leagueKeyOf(tnSbLeagueName(c)) === league; }).map(function (c) { return { value: c.id, home: c.h, away: c.a, eventDate: new Date(c.t).toISOString() }; }), fresh = 0;
    found.forEach(function (f) {
      var key = league + "|" + f.value;
      if (S.games[key]) { if (f.eventDate) S.games[key].eventDate = f.eventDate; if (apToDay(S.games[key], dk)) fresh++; return; }
      S.games[key] = { key: key, league: league, leagueLabel: leagueLabel(league), value: f.value, home: f.home, away: f.away, eventDate: f.eventDate, dayKey: dk, status: "pending", at: 0 };
      fresh++;
    });
    S.run.info[league + "|" + dk] = { n: found.length, fresh: fresh, at: Date.now() };
    try { availableMap(dk)[league] = found.length; } catch (e) {}
    return found.length;
  }
  function setErr(g, msg) { g.status = "error"; g.err = String(msg || "failed").slice(0, 160); g.at = Date.now(); }
  async function predictOne(g) {
    var tag = engineRule.tag();
    for (var turn = 0; turn < 3; turn++) { await predictOneNow(g); if (tag === engineRule.tag() || ["play", "noplay", "projection"].indexOf(g.status) < 0) return; tag = engineRule.tag(); waitAgain(g); }
    return "again"; /* the mode was changed three times under this game: it waits for its next turn */
  }
  async function predictOneNow(g) {
    var off = keyToOffset(g.dayKey);
    if (!isFinite(off) || off < 0) { g.status = "gone"; g.err = "Match day already passed"; g.at = Date.now(); return; }
    if (hasStarted(g)) { g.status = "gone"; g.err = "Already started"; g.at = Date.now(); return; }
    await root.tnTrustReady();
    /* Design: the table fills from saved predictions first, NO PLAY included, then from Tracked Picks; only a match with
       neither is predicted */
    var _saved = null; try { _saved = savedResultFor(g); } catch (_eSv) { _saved = null; }
    if (_saved) { g.src = "saved"; finishGame(g, _saved.picks, _saved.meta); return; }
    var _tracked = null; try { _tracked = trackedPicksFor(g); } catch (_eTr) { _tracked = null; }
    if (_tracked) { g.src = "tracked"; finishGame(g, _tracked.picks, _tracked.meta); return; }
    g.src = "";
    if (!hasFixture(g.league, g.value)) {
      await ensureFixtures(g.league, off, true);
      if (!hasFixture(g.league, g.value)) { g.status = "gone"; g.err = "Not in the match list right now"; g.at = Date.now(); return; }
    }
    if (!ctx.want) return;
    var fs = $("fixtureSelect");
    root.__bbFixtureFetchP = null; root.__lastRunFinalPicks = null; root.__lastRunFixtureMeta = null;
    fs.value = g.value;
    if (fs.value !== g.value) { g.status = "gone"; g.err = "Match could not be selected in the match list"; g.at = Date.now(); return; }
    fs.dispatchEvent(new Event("change", { bubbles: true }));
    var started = await waitFor(function () { return !!root.__bbFixtureFetchP; }, 3000, 25);
    var fp = started ? root.__bbFixtureFetchP : null;
    if (!fp) { setErr(g, "Fetch did not start"); return; }
    var fr = await withTimeout(fp, 45000);
    if (fr === "__timeout__") { setErr(g, "Fetch timed out"); return; }
    await tnForm.ready();
    if (!ctx.want) { return; }
    var hv = AppState.hist, hOk = !!(hv && hv.A && hv.A.length && hv.B && hv.B.length);
    if (!hOk) {
      var st = $("fetchStatus"); g.status = "nodata"; g.err = (st && st.textContent ? st.textContent.trim() : "No recent stats found").slice(0, 160); g.at = Date.now(); return;
    }
    if (!sameSelection(g)) { setErr(g, "Interrupted: the main screen was changed during the run. Tap Build my slip to retry."); return; }
    var linesOk = true;
    try { linesOk = await withTimeout(ensureMarketLines(g, root.__tnMatchGen || 0, 2), 20000); } catch (eL) { linesOk = false; }
    if (linesOk === "__timeout__") linesOk = false;
    if (!ctx.want) { return; }
    if (!sameSelection(g)) { setErr(g, "Interrupted: the main screen was changed during the run. Tap Build my slip to retry."); return; }
    if (!linesOk) {
      var mst = $("marketAutoStatus"), why = (mst && mst.textContent ? mst.textContent.replace(/^\s*Market lines:\s*NaN\s*[—-]\s*/, "").replace(/\s+/g, " ").trim() : "").slice(0, 100);
      g.status = "nodata"; g.err = ("Market lines did not load" + (why ? " (" + why + ")" : "") + " - tap Build my slip to retry").slice(0, 160); g.at = Date.now(); return;
    }
    var rr = await withTimeout(runEngine(), 70000);
    if (rr === "__timeout__") { setErr(g, "Run timed out"); return; }
    if (!sameSelection(g)) { setErr(g, "Interrupted: the main screen was changed during the run. Tap Build my slip to retry."); return; }
    var picks = root.__lastRunFinalPicks, meta = root.__lastRunFixtureMeta || {};
    if (!Array.isArray(picks) || !picks.length) {
      var rt = $("results"), txt = rt && rt.textContent ? rt.textContent.replace(/\s+/g, " ").trim().slice(0, 160) : "";
      g.status = "nodata"; g.err = txt || "Engine returned no result"; g.at = Date.now(); return;
    }
    finishGame(g, picks, meta);
  }
