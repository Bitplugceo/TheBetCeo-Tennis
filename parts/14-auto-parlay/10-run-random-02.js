/* PART of index.html. Inside , piece 9 of 11. */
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
    if (list && opts.showProgress !== false && !root.__tnSbSnap) list.innerHTML = '<div class="apMuted" style="padding:16px 8px">Loading the line list…</div>';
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
