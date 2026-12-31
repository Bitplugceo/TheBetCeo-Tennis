/* PART of index.html. Inside , piece 6 of 11. */


  function slipStats(sel) {
    var combined = 1, raw = 1, groups = {};
    sel.forEach(function (g) {
      var c = g.cal || { p: g.best.win, raw: g.best.win, lg: g.league, dir: dirOfCand(g.best) };
      combined *= c.p; raw *= c.raw;
      var gk = String(c.lg || g.league) + "|" + String(c.dir || "");
      groups[gk] = (groups[gk] || 0) + 1;
    });
    var stress = sel.reduce(function (p, g) {
      var c = g.cal || { p: g.best.win, lg: g.league, dir: dirOfCand(g.best) }, k = groups[String(c.lg || g.league) + "|" + String(c.dir || "")] || 1;
      return p * Math.max(0, c.p - 0.02 - 0.01 * Math.min(k - 1, 3));
    }, 1);
    return { combined: combined, raw: raw, stress: stress };
  }
  function parlayText(sel, dk) {
    var st = slipStats(sel), lines = [];
    lines.push("AUTO PARLAY · " + (S && S.cfg && S.cfg.day === 1 ? "Tomorrow" : "Today") + " · " + sel.length + " leg" + (sel.length === 1 ? "" : "s"));
    sel.forEach(function (g, i) {
      var b = g.best;
      lines.push((i + 1) + ". " + fmtTime(g) + " · " + TableView.shown(g.leagueLabel || g.league) + " · " + TableView.shown(g.home) + " vs " + TableView.shown(g.away));
      lines.push("   " + marketLabel(b, g) + ": " + pickLabel(b) + " · " + (TableView.shown(b.grade) !== "NaN" ? "grade " + TableView.shown(b.grade) + " · " : "grade NaN · ") + (fin(b.win) ? Math.round(Number(b.win) * 100) + "%" : "NaN"));
    });
    lines.push("Product of legs ≈ " + fmtPct(st.combined) + " (assumes independent legs; model " + fmtPct(st.raw) + ", stress " + fmtPct(st.stress) + ")");
    return lines.join("\n");
  }
function tnBookName(s) { return typeof tnNameKey === "function" ? tnNameKey(s) : String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
function tnValidateLiveSelection(g, data) {
  if (!g || !g.best || !g.best.book || !data || typeof data !== "object") return { ok: false, reason: "not in the line list (started or taken off)" };
  var b = g.best, k = b.book, wantId = String(k.eventId || "").replace(/^sr:match:/, "");
  var gotId = String(data.eventId || data.id || "").replace(/^sr:match:/, "");
  if (!wantId || !k.marketId || !k.outcomeId || k.specifier == null) return { ok: false, reason: "saved SportyBet selection identity is incomplete" };
  if (gotId !== wantId) return { ok: false, reason: "SportyBet event id changed" };
  if (data.status != null && Number(data.status) !== 0) return { ok: false, reason: "match is no longer pre-match" };
  var all = Array.isArray(data.sbAll) ? data.sbAll : [], L = null;
  for (var i = 0; i < all.length; i++) { if (String(all[i].marketId) === String(k.marketId) && String(all[i].specifier || "") === String(k.specifier || "")) { L = all[i]; break; } }
  if (!L) { var nowMain = data.sbMain && data.sbMain[b.marketKey]; return { ok: false, reason: "this exact line is no longer offered" + (nowMain && nowMain.line != null ? " (main line is now " + nowMain.line + "; re-predict to rebook)" : "") }; }
  var side = String(k.outcomeId) === String(L.s1.outcomeId) ? L.s1 : String(k.outcomeId) === String(L.s2.outcomeId) ? L.s2 : null;
  if (!side) return { ok: false, reason: "SportyBet outcome id changed" };
  var warn = []; if (!side.open) warn.push("suspended at the moment");
  return { ok: true, warn: warn.concat(tnNameWarn(g, data)) };
}
function tnNameWarn(g, data) { return data && (tnBookName(data.homeTeamName) !== tnBookName(g.home) || tnBookName(data.awayTeamName) !== tnBookName(g.away)) ? ["SportyBet now writes the names " + data.homeTeamName + " v " + data.awayTeamName] : []; }

function bookBaseUrl() { return TN_WORKER_URL; }
function legName(g) { return (g && g.home) + " vs " + (g && g.away); }
/* used in a random code: under the number of SportyBet, or under its own while that is not known yet */
function usedAlready(g) { return !!(g && (RND.used[bookIdOf(g)] || RND.used[g.key])); }
function bookIdOf(g) { var k = g && g.best && g.best.book; return String((k && k.eventId) || (g && g.key) || ""); }
function movedHtmlOf(moved) { return moved && moved.length ? '<div class="apMuted" style="padding:6px 0">Booked on the line of now: ' + moved.map(esc).join(" · ") + "</div>" : ""; }
function skipHtmlOf(skipped) { return skipped.length ? '<div class="apMuted" style="padding:6px 0">Not booked (skipped): ' + skipped.map(esc).join(" · ") + "</div>" : ""; }
/* a match that stands twice in the slip is booked once: SportyBet refuses a slip with two legs of one match */
function onceEach(list, skipped) {
  var seen = Object.create(null); return list.filter(function (g) {
    var k = g && g.best && g.best.book, id = String(k && k.eventId || g && g.value || "").trim().replace(/^sr:match:/i, ""); if (!/\d$/.test(id)) return true;
    if (seen[id]) { skipped.push(legName(g) + " (stands twice in the slip)"); return false; } seen[id] = 1; return true;
  });
}
function preflightLegs(snapshot) {
  var candidates = [], skipped = [];
  snapshot.forEach(function (g) {
    var b = g && g.best, k = b && b.book, name = legName(g);
    if ((!k || !k.eventId || !k.marketId || k.specifier == null || !k.outcomeId) && !/^sr:match:\d+$/.test(String(g && g.value || ""))) skipped.push(name + " (no SportyBet number)");
    else if (hasStarted(g)) skipped.push(name + " (already started)");
    else candidates.push(g);
  });
  return { candidates: onceEach(candidates, skipped), skipped: skipped };
}
/* the same game on the other lines SportyBet offers now for its market. A games handicap is written from Player A's side; Player B's text carries the other sign. */
function tnFindBook(g, data) {
  /* a pick without a saved selection gets it from the list of now */
  var b = g.best, all = (data && data.sbAll || []).filter(function (L) { return L && L.tnKey === b.marketKey; }), m = data && data.sbMain && data.sbMain[b.marketKey] || all[0], first = b.side === "OVER" || b.side === "A"; if (!m || !b.side || b.line == null) return g;
  var L = all.filter(function (x) { return Math.abs(Number(x.line) - Number(b.line)) < 1e-9; })[0] || Object.assign({}, m, { specifier: tnHalfSpec(m.specifier, b.line) });
  return Object.assign({}, g, { best: Object.assign({}, b, { book: { eventId: String(data.eventId), marketId: String(L.marketId), specifier: String(L.specifier), outcomeId: String((first ? L.s1 : L.s2).outcomeId) } }) });
}
/* what the bookmaker pays now for a leg, at its own line and side */
function tnPriceNow(v) { var k = v.book, L = (v.data && v.data.sbAll || []).filter(function (x) { return x && String(x.marketId) === String(k.marketId) && String(x.specifier || "") === String(k.specifier || ""); })[0], s = L && [L.s1, L.s2].filter(function (x) { return x && String(x.outcomeId) === String(k.outcomeId); })[0]; return s && s.open !== false ? PriceRule.price(s.paid) : null; }
/* SportyBet's own list shows this very line too */
function tnSportyShows(data, k) { return !!(data && k && data.sbAll || []).some(function (L) { return L && L.sporty === true && String(L.marketId) === String(k.marketId) && String(L.specifier) === String(k.specifier); }); }
function tnOtherLines(g, data) {
  var b = g.best, key = String(b.marketKey || ""), hcp = /^(gh|sh|fh)$/.test(key), main = data && data.sbMain && data.sbMain[key];
  var rows = (data && data.sbAll || []).filter(function (L) { return L && L.tnKey === key; }).map(function (L) { return { id: L.marketId, specifier: L.specifier, status: 0, favourite: main && main.specifier === L.specifier ? 1 : 0, outcomes: [L.s1, L.s2].map(function (s) { return { id: s.outcomeId, open: s.open }; }) }; });
  var own = b.projection == null ? NaN : Number(b.projection), leg = function (x) {
    var y = Object.assign({}, x, { best: Object.assign({}, x.best, { marketKey: key }) }), k = y.best.book, a = b.side === "A" ? 1 : b.side === "B" ? -1 : 0;
    if (hcp && a && isFinite(own) && a * (own + y.best.line) <= 0) return null;
    return { ok: true, game: y, data: data, sure: tnSportyShows(data, k), others: others, book: { eventId: k.eventId, marketId: k.marketId, specifier: k.specifier, outcomeId: k.outcomeId } };
  };
  function others() { return root.SlipBook.others(Object.assign({}, g, { best: Object.assign({}, b, hcp ? { marketKey: "handicap" } : null) }), rows, leg); }
  return others;
}
async function validateLegs(candidates, skipped) {
  try { await tnSbSnapshot(); } catch (e) { candidates.forEach(function (g) { skipped.push(legName(g) + " (line snapshot unavailable: " + String(e && e.message || e) + ")"); }); return []; }
  var accepted = [];
  for (var i = 0; i < candidates.length; i++) {
    try {
    var g = candidates[i], k = g.best.book, name = legName(g), none = !k || !k.eventId || !k.marketId || !k.outcomeId;
    var response = await fetchEvent(none ? g.value : k.eventId, false, g); if (none) { g = tnFindBook(g, response && response.data); k = g.best.book || {}; }
    var data = response && response.data;
    var check = tnValidateLiveSelection(g, data), others = tnOtherLines(g, data);
    /* Design (owner's order of 23 Dec 2026): a line that has moved is no reason to leave the game out. The leg goes to the bookmaker's line of now, and is named under the code. */
    var moved = !check.ok && !hasStarted(g) && others()[0]; if (moved) { moved.warn = tnNameWarn(g, data); accepted.push(moved); continue; }
    if (!check.ok) { skipped.push(name + " (" + check.reason + ")"); continue; }
    if (hasStarted(g)) { skipped.push(name + " (started)"); continue; }
    accepted.push({ ok: true, game: g, data: data, sure: tnSportyShows(data, k), warn: check.warn || [], others: others, book: { eventId: k.eventId, marketId: k.marketId, specifier: k.specifier, outcomeId: k.outcomeId } });
    } catch (e) { skipped.push(legName(candidates[i]) + " (its lines could not be read: " + String(e && e.message || e).slice(0, 80) + ")"); } /* one broken match does not stop the others */
  }
  return root.SlipBook.paying(accepted, tnPriceNow, function (v, why) { skipped.push(legName(v.game) + " (" + why + ")"); });
}
/* the warnings of the games that are on the code, and of no others */
function warnsOf(legs) { return (legs || []).filter(function (v) { return v && v.warn && v.warn.length; }).map(function (v) { return legName(v.game) + ": " + v.warn.join("; "); }); }
function warnHtmlOf(w) { return w && w.length ? '<div class="apMuted" style="padding:6px 0">Booked with a change (check these in the code): ' + w.map(esc).join(" · ") + "</div>" : ""; }
/* Design: SportyBet refuses a whole slip for one leg it does not take; that leg is looked for, left out and named, and the others are booked (SlipBook, the same in all engines). */
async function bookSafe(accepted, skipped, say) {
  try {
    var r = await root.SlipBook.run(accepted, { send: async function (part) { postBook.dropped = []; var c = await postBook(part); return { code: c, dropped: postBook.dropped }; }, name: function (v) { return v.label || legName(v.game); }, sure: function (v) { return v.sure === true; }, others: function (v) { return v.others ? v.others() : []; }, say: function (t) { if (say) say.innerHTML = '<div class="apMuted">' + esc(t) + "</div>"; } });
    r.out.forEach(function (t) { skipped.push(t); }); if (!r.legs.length) throw new Error("SportyBet left out every game; nothing is on a code"); r.moved = root.SlipBook.moved(r.legs, function (v) { return legName(v.game); }); return r;
  } catch (e) { (e && e.out || []).forEach(function (t) { skipped.push(t); }); throw e; }
}
