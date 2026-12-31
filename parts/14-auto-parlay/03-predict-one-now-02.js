/* PART of index.html. Inside , piece 2 of 11. */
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
