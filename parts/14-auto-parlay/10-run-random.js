/* PART of index.html. Inside , piece 9 of 11. */
async function runRandom(allowPartial) {
  var m = multiBegin(); if (!m) return;
  var n = multiN(), skipped = [];
  try {
    var pf = preflightLegs(m.snapshot); skipped = pf.skipped;
    m.out.innerHTML = '<div class="apMuted">Checking ' + pf.candidates.length + ' game' + (pf.candidates.length === 1 ? "" : "s") + ' on SportyBet…</div>';
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipChanged(m)) { m.out.innerHTML = '<div class="apNote">The displayed slip changed while SportyBet validation was running. Review it and tap again; nothing was submitted.</div>'; return; }
    var pool = accepted.filter(function (v) { return !usedAlready(v.game); });
    if (!accepted.length) { m.out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live SportyBet check.</div>' + skipHtmlOf(skipped); return; }
    if (!pool.length) { m.out.innerHTML = '<div class="apNote">All ' + accepted.length + ' valid games are already inside random codes. Tap <b>Clear random</b> to start over.</div>' + skipHtmlOf(skipped); return; }
    if (pool.length < n && !allowPartial) {
      m.out.innerHTML = '<div class="apNote">Only ' + pool.length + ' unused valid game' + (pool.length === 1 ? "" : "s") + ' left (you asked for ' + n + '). No code was booked.<div style="margin-top:8px"><button type="button" class="apTool pri" data-act="rand-partial" style="justify-content:center">🔀 Book the remaining ' + pool.length + '</button></div></div>' + skipHtmlOf(skipped);
      return;
    }
    var pick = shuffled(pool).slice(0, n);
    if (m.btn) m.btn.textContent = "Booking " + pick.length + " random leg" + (pick.length === 1 ? "" : "s") + "…";
    var asked = pick.length, booked = await bookSafe(pick, skipped, m.out), code = booked.code; pick = booked.legs;
    if (!codesLost.rnd) rndLoad(); /* another tab may have booked since: its codes stay */
    pick.forEach(function (v) { RND.used[bookIdOf(v.game)] = Date.now(); if (v.game && v.game.key) RND.used[v.game.key] = Date.now(); });
    RND.codes.push({ code: code, ts: Date.now(), legs: pick.map(function (v) { return legLine(v.game); }), out: skipped.slice(0, 50), moved: (booked.moved || []).slice(0, 50), warn: warnsOf(pick).slice(0, 50) });
    if (RND.codes.length > BK_MAX) RND.codes = RND.codes.slice(-BK_MAX);
    if (RND.codes.length > 60) RND.codes = RND.codes.slice(-60);
    rndSave(); renderRand();
    var left = pool.length - asked; /* a game that SportyBet refused is not left over */
    m.out.innerHTML = '<div class="apMuted" style="padding:4px 0">Random code booked · ' + pick.length + ' game' + (pick.length === 1 ? "" : "s") + ' · ' + left + ' unused valid game' + (left === 1 ? "" : "s") + ' left' + (skipped.length ? " · " + skipped.length + " skipped" : "") + "</div>" + goneOn(m) + movedHtmlOf(booked.moved) + warnHtmlOf(warnsOf(pick)) + skipHtmlOf(skipped);
    updateMultiHint();
  } catch (e) {
    m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book random picks: ' + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped);
  } finally { multiEnd(m); }
}
function bindMulti() {
  rndLoad(); renderRand(); bkLoad(); renderBookings();
  if (!ctx.codesHeard && root.addEventListener) { ctx.codesHeard = true; root.addEventListener("storage", function (e) { if (!e) return; if (e.key === BK_KEY) { bkLoad(); renderBookings(); } else if (e.key === RND_KEY) { rndLoad(); renderRand(); updateMultiHint(); } }); } /* booked or cleared in another tab */
  var bw = $("apBookingsWrap");
  if (bw) bw.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="bk-clear"]') : null; if (!b) return;
    if (ctx.bookBusy || ctx.multiBusy) { root.alert("A booking is running. Clear the list when it is done."); return; }
    if (root.confirm("Clear all booked codes from this list? The codes stay valid on SportyBet; this only removes them from here.")) bkReset();
  });
  var sp = $("apSplitBtn"), sh = $("apShuffleBtn"), go = $("apMultiGo"), x = $("apMultiX"), mi = $("apMultiMinus"), pl = $("apMultiPlus"), inp = $("apMultiN"), rw = $("apRandWrap"), out = $("apSplitOut");
  if (sp) sp.addEventListener("click", function () { setMultiMode("split"); });
  if (sh) sh.addEventListener("click", function () { setMultiMode("rand"); });
  if (x) x.addEventListener("click", function () { if (multiMode) setMultiMode(multiMode); });
  if (mi) mi.addEventListener("click", function () { setMultiN(multiN() - 1); });
  if (pl) pl.addEventListener("click", function () { setMultiN(multiN() + 1); });
  if (inp) {
    inp.addEventListener("input", function () { inp.value = inp.value.replace(/\D/g, "").slice(0, 2); if (inp.value) setMultiN(parseInt(inp.value, 10) || 1); });
    inp.addEventListener("blur", function () { setMultiN(multiN()); });
  }
  if (go) go.addEventListener("click", function () { if (multiMode === "rand") runRandom(false); else if (multiMode === "split") runSplit(); });
  if (out) out.addEventListener("click", function (e) { var b = e.target && e.target.closest ? e.target.closest('[data-act="rand-partial"]') : null; if (b) runRandom(true); });
  if (rw) rw.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="rand-clear"]') : null; if (!b) return;
    if (ctx.bookBusy || ctx.multiBusy) { root.alert("A booking is running. Clear the list when it is done."); return; }
    if (root.confirm("Clear all random codes? The games used in them become available to the next shuffle again.")) { rndReset(); var so = $("apSplitOut"); if (so) so.innerHTML = ""; }
  });
}

  function copyText(t, done) {
    function fallback() {
      try {
        var ta = document.createElement("textarea"), was = document.activeElement;
        ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.left = "-9999px";
        document.body.appendChild(ta); var ok = false;
        try { ta.select(); ok = document.execCommand("copy"); } catch (_c) {} finally { ta.remove(); try { if (was && was !== document.body) was.focus({ preventScroll: true }); } catch (_f) {} }
        done(!!ok);
      } catch (e) { done(false); }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { done(true); }, fallback); return; }
    } catch (e) { }
    fallback();
  }

  var _probeToken = 0;
  function availableMap(dk) {
    if (!S.run.available || typeof S.run.available !== "object" || Array.isArray(S.run.available)) S.run.available = {};
    if (!S.run.available[dk] || typeof S.run.available[dk] !== "object" || Array.isArray(S.run.available[dk])) S.run.available[dk] = {};
    return S.run.available[dk];
  }
  function leagueGameCount(dk, league) {
    var m = availableMap(dk);
    if (Object.prototype.hasOwnProperty.call(m, league)) return Number(m[league]) || 0;
    var info = S.run.info && S.run.info[league + "|" + dk];
    return info ? (Number(info.n) || 0) : -1;
  }
  async function probeAvailableLeagues(dk, opts) {
    opts = opts || {};
    var token = ++_probeToken;
    var off = keyToOffset(dk); if (!isFinite(off) || off < 0) return;
    var list = $("apLeagueList"), countEl = $("apLeagueCount");
    if (list && opts.showProgress !== false && !root.__tnSbSnap) list.innerHTML = '<div class="apMuted" style="padding:16px 8px">Loading the SportyBet line snapshot…</div>';
    var snap = null; try { snap = await tnSbSnapshot(!!opts.force); } catch (e) { if (token !== _probeToken) return; if (countEl) countEl.textContent = "Line snapshot unavailable"; if (list) list.innerHTML = '<div class="apMuted" style="padding:16px 8px">' + esc(String(e && e.message || e)) + "</div>"; return; }
    if (token !== _probeToken) return;
    var counts = tnSbDayLeagues(snap, off), map = availableMap(dk);
    Object.keys(map).forEach(function (k) { delete map[k]; });
    counts.forEach(function (n, k) { map[k] = n; S.run.info[k + "|" + dk] = Object.assign({}, S.run.info[k + "|" + dk] || {}, { n: n, at: Date.now() }); });
    save();
    try { drawLeagues(($("apLeagueSearch") && $("apLeagueSearch").value) || ""); } catch (e3) {}
  }
  function setLeague(v, on) {
    v = String(v == null ? "" : v); if (!v) return;
    if (!Array.isArray(S.cfg.leagues)) S.cfg.leagues = [];
    var i = S.cfg.leagues.indexOf(v);
    if (on && i < 0) S.cfg.leagues.push(v);
    else if (!on && i >= 0) S.cfg.leagues = S.cfg.leagues.filter(function (x) { return x !== v; });
  }
  function openLeagues() {
    ctx.readyCount = null;
    var m = $("apLeagueModal"), q = $("apLeagueSearch");
    ctx.leaguesWere = S.cfg.leagues.slice().sort().join("|"); q.value = "";
    m.classList.add("open"); m.setAttribute("aria-hidden", "false");
    drawLeagues("");
    probeAvailableLeagues(dayKeyOf(S.cfg.day)).catch(function () {});
    tnPullSaved(false).then(function () { ctx.savedDrawn = Date.now(); if (m.classList.contains("open")) drawLeagues(q.value); }, function () {});
  }
  function closeLeagues() {
    _probeToken++;
    var m = $("apLeagueModal");
    m.classList.remove("open"); m.setAttribute("aria-hidden", "true");
    S.cfg.leagues = S.cfg.leagues.filter(function (v, i, a) { return a.indexOf(v) === i; });
    if (ctx.leaguesWere !== S.cfg.leagues.slice().sort().join("|")) S.run.forgot = 0; /* looking at the list without a change does not fill a table that was emptied */ save(); render(); fillSoon();
  }
  /* the letter a league stands under: a letter with an accent goes with its own letter */
  function apLetter(t) { var c = String(t || "").trim().charAt(0).normalize("NFD").charAt(0).toUpperCase(); c = { "Ø": "O", "Ł": "L", "Đ": "D", "Æ": "A", "Þ": "T" }[c] || c; return /^[A-Z]$/.test(c) ? c : "#"; }
  /* Design (owner's order of 30 December 2026, as in basketball): the list says how many games of a league are ready, asked by the same check that fills the table. Counted once in ten seconds, not
     at every letter typed. */
  function readyCounts(dk) {
    var key = dk + "|" + engineRule.tag() + "|" + (root.__tnSbSnap && root.__tnSbSnap.at) + "|" + ctx.savedDrawn, was = ctx.readyCount; if (was && was.key === key && Date.now() - was.at < 10000) return was.n;
    var n = {};
    if (root.__tnSbSnap) tnSbDay(root.__tnSbSnap, S.cfg.day).forEach(function (c) {
      var lg = addLeague(c.tid, tnSbLeagueName(c), c.cat); if (!lg) return;
      var g = { league: lg.key, value: String(c.id), home: c.h, away: c.a, eventDate: new Date(c.t).toISOString() };
      try { if (savedResultFor(g) || trackedPicksFor(g)) n[lg.key] = (n[lg.key] || 0) + 1; } catch (_r) {}
    });
    ctx.readyCount = { key: key, at: Date.now(), n: n }; return n;
  }
  function drawLeagues(q) {
    q = String(q || "").toLowerCase().trim();
    var list = $("apLeagueList"), az = $("apLeagueAZ"); if (!list) return;
    list.innerHTML = ""; if (az) az.innerHTML = "";
    var dk = dayKeyOf(S.cfg.day), all = leagueOptions().filter(function (l) { return !q || l.t.toLowerCase().indexOf(q) >= 0 || l.v.toLowerCase().indexOf(q) >= 0; });
    var collator; try { collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }); } catch (_e) { collator = null; }
    all.sort(function (a, b) { var na = apLetter(a.t) === "#", nb = apLetter(b.t) === "#"; if (na !== nb) return na ? -1 : 1; /* numbers and signs stand together, first */ return collator ? collator.compare(a.t, b.t) : a.t.localeCompare(b.t); });
    var ready = readyCounts(dk);
    var have = {}, last = null;
    all.forEach(function (l) {
      var letter = apLetter(l.t);
      if (letter !== last) { var h = document.createElement("div"); h.className = "aplh"; h.textContent = letter; if (!have[letter]) h.id = "apLL_" + letter; list.appendChild(h); have[letter] = 1; last = letter; }
      var n = leagueGameCount(dk, l.v), lab = document.createElement("label"), cb = document.createElement("input");
      cb.type = "checkbox"; cb.value = l.v; cb.checked = S.cfg.leagues.indexOf(l.v) >= 0; lab.appendChild(cb);
      lab.appendChild(document.createTextNode(l.t + (n > 0 ? "  ·  " + n + " game" + (n === 1 ? "" : "s") : "") + (ready[l.v] ? "  ·  ⚡ " + ready[l.v] + " ready" : ""))); list.appendChild(lab);
    });
    if (!all.length) list.innerHTML = '<div class="apMuted" style="padding:18px 8px">' + (q ? "No leagues match your search." : "No league has a match that has not started on this day.") + "</div>";
    if (az) ((have["#"] ? "#" : "") + "ABCDEFGHIJKLMNOPQRSTUVWXYZ").split("").forEach(function (L) { var z = document.createElement("b"); z.textContent = L; z.dataset.l = L; if (!have[L]) z.className = "off"; az.appendChild(z); });
    var countEl = $("apLeagueCount"); if (countEl) countEl.textContent = all.length + " shown · " + S.cfg.leagues.length + " selected";
  }
