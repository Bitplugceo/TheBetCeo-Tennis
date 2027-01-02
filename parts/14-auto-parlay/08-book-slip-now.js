/* PART of index.html. Inside , piece 7 of 11. */
/* Owner 2 Jan 2027: single tap on Book on SportyBet books SportyBet only;
   double tap (350ms) on the same button books Bangbet only instead. No
   automatic Bangbet backup, no duplicate code. Tennis is Sportradar sport 5
   (worker/books-sport.js SPORT = 5), verified in the Bangbet payload test. */
async function bangMake(legs, label, batch) {
  legs = (legs || []).slice(0, 50); /* one code holds at most 50 */
  var r = await root.BangBook.make(legs, { sport: 5, name: function (v) { return legName(v.game); } });
  ctx.bookOdds = Number(r.odds) > 1 ? Number(r.odds) : null;
  bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, r.out, r.moved, warnsOf(r.legs), r.odds);
  try { renderBook(); } catch (_r) {} /* header odds can land with the Bangbet code */
  return r;
}
/* Bangbet code only when Diana double-taps Book on SportyBet; a single tap
   shows SportyBet's own code alone, no Bangbet backup beside it. The code
   itself stands once, in Booked codes; the words here do not repeat it. */
async function bangCode(legs, label, batch) {
  try {
    var r = await bangMake(legs, label, batch);
    return "Bangbet code holds " + r.legs.length + " of " + Math.min(50, legs.length) + " game" + (legs.length === 1 ? "" : "s") + (r.checked ? "" : ", not opened again to check") + ": it is in Booked codes below";
  } catch (e) { return "No Bangbet code: " + String(e && e.message || e) + (e && e.out && e.out.length ? " · " + e.out.slice(0, 5).join(" · ") : ""); }
}
function bangHtml(t) { return t ? '<div class="apMuted" data-bang="1" style="padding:2px 0">' + esc(t) + "</div>" : ""; }
/* Header odds before booking (owner 2 Jan 2027): product of the legs' Bangbet
   odds of now, read six games at a time. Display only, never a decision; null
   when any leg has no odds, so no odds are ever invented. Nothing is booked. */
async function slipQuoteOdds(list) {
  if (!list || !list.length || list.length > 50 || !root.BangBook) return null;
  var idOf = function (v) { return (/(\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || ""; };
  var ids = list.map(function (v) { return idOf(v.book && v.book.eventId); });
  if (ids.some(function (v) { return !v; })) return null;
  var uniq = ids.filter(function (v, i) { return ids.indexOf(v) === i; }), read = {}, next = 0;
  await Promise.all(Array.from({ length: Math.min(6, uniq.length) }, async function () {
    while (next < uniq.length) {
      var n = uniq[next++];
      try {
        var r = await root.fetch("https://bet-api.bangbet.com/api/bet/match/odds", { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ sportId: "sr:sport:5", matchId: "sr:match:" + n, producer: 3 }) });
        var js = await r.json().catch(function () { return null; }), d = js && js.data;
        read[n] = d && idOf(d.betradarId || d.id) === n ? root.BangBook.lines(js) : null;
      } catch (_e) { read[n] = null; }
    }
  }));
  var total = 1;
  for (var i = 0; i < list.length; i++) {
    var rows = read[ids[i]], hit = rows && root.BangBook.find(rows, list[i].book);
    if (!hit || hit.why || !(Number(hit.odds) > 1)) return null;
    total *= Number(hit.odds);
  }
  return total > 1 ? total : null;
}
async function postBook(accepted) {
  var legs = accepted.map(function (v) { return v.book; });
  var want = accepted.map(function (v) { var k = v.game.best.book; return [String(k.eventId), String(k.marketId), String(k.specifier), String(k.outcomeId)]; });
  var got = legs.map(function (k) { return [String(k.eventId), String(k.marketId), String(k.specifier), String(k.outcomeId)]; });
  if (JSON.stringify(want) !== JSON.stringify(got)) throw new Error("booking payload did not match the validated tennis selections exactly");
  var lastErr = "", refused = false;
  try {
    var res = await fetchT(bookBaseUrl() + "/sporty/book", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ selections: legs }), cache: "no-store" }, 45000);
    var js = await res.json().catch(function () { return null; });
    var code = js && js.ok && js.data && js.data.shareCode;
    if (res.ok && code) { postBook.dropped = Array.isArray(js.dropped) ? js.dropped : []; return String(code); }
    refused = root.SlipBook.refused(js, res.status);
    lastErr = root.SlipBook.why(js, res.status);
  } catch (e) { lastErr = e && e.message ? e.message : String(e); }
  var err = new Error(lastErr || "booking failed"); err.refused = refused; throw err;
}
function sortByKickoff(items, gameOf) {
  return items.map(function (x, i) { var t = startMs(gameOf(x)); return { x: x, i: i, t: isFinite(t) ? t : 9e15 }; })
    .sort(function (a, b) { return (a.t - b.t) || (a.i - b.i); }).map(function (o) { return o.x; });
}
function splitIsCorrect(chunks, total, n) {
  var count = 0, prev = -1, seen = {};
  for (var c = 0; c < chunks.length; c++) {
    if (!chunks[c].length || chunks[c].length > n || (c < chunks.length - 1 && chunks[c].length !== n)) return false;
    for (var j = 0; j < chunks[c].length; j++) {
      var g = chunks[c][j].game, t = startMs(g), id = bookIdOf(g) + "|" + (g.best && g.best.book ? g.best.book.marketId + "|" + g.best.book.specifier + "|" + g.best.book.outcomeId : "");
      t = isFinite(t) ? t : 9e15;
      if (t < prev || seen[id]) return false;
      seen[id] = 1; prev = t; count++;
    }
  }
  return count === total;
}
function legLine(g) { return fmtTime(g) + " · " + legName(g) + " — " + marketLabel(g.best, g) + " " + pickLabel(g.best, g); }
function bindCopyBox(el) {
  if (!el || el._bbCopyBound) return; el._bbCopyBound = true;
  el.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-copy]") : null; if (!b) return;
    var code = b.getAttribute("data-copy"), label = "📋 Copy code";
    copyText(code, function (ok) { b.textContent = ok ? "✅ Copied" : "Copy not available"; clearTimeout(b._back); b._back = setTimeout(function () { b.textContent = label; }, 1800); });
  });
}
async function bookSlip(sel, btn, out, expectedKey, mode) {
/* the running booking is remembered here, not in its button: the button is made anew when the list changes */
if (!out) return;
if (ctx.bookBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
if (ctx.multiBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
ctx.bookBusy = true;
try { return await bookSlipNow(sel, btn, out, expectedKey, mode); } finally { ctx.bookBusy = false; var nowBk = $("apBook"); if (nowBk && nowBk !== btn) { nowBk.disabled = false; nowBk.textContent = "🎫 Book on SportyBet"; } }
}
async function bookSlipNow(sel, btn, out, expectedKey, mode) {
  var bangbetOnly = mode === "bangbet"; /* single tap SportyBet only, double tap Bangbet only (owner 2 Jan 2027) */
  if (!out) return;
  var snapshot = Object.freeze((Array.isArray(sel) ? sel : []).slice());
  var snapshotKey = expectedKey || slipSnapshotKey(snapshot);
  if (slipSnapshotKey(makeSlipSnapshot(slipSel())) !== snapshotKey) {
    out.innerHTML = '<div class="apNote">The displayed slip changed before validation. Review it and tap Book again; nothing was submitted.</div>'; return;
  }
  bindCopyBox(out);
  var old = btn ? btn.textContent : ""; if (btn) { btn.disabled = true; btn.textContent = "Validating live lines…"; }
  var pf = preflightLegs(snapshot), skipped = pf.skipped;
  if (!pf.candidates.length) {
    out.innerHTML = '<div class="apNote">Nothing to book: none of the ' + snapshot.length + ' displayed games has a complete, not-started selection.</div>' + skipHtmlOf(skipped);
    if (btn) { btn.disabled = false; btn.textContent = old; }
    return;
  }
  var bang = null, batch = "";
  out.innerHTML = '<div class="apMuted">Checking current ' + (bangbetOnly ? "Bangbet" : "SportyBet") + ' fixture, market, line and outcome for each leg…</div>';
  try {
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipSnapshotKey(makeSlipSnapshot(slipSel())) !== snapshotKey) {
      out.innerHTML = '<div class="apNote">The displayed slip changed while SportyBet validation was running. Review it and tap Book again; nothing was submitted.</div>';
      return;
    }
    if (!accepted.length) {
      out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live market check.</div>' + skipHtmlOf(skipped);
      return;
    }
    if (accepted.length > 50) { skipped.push((accepted.length - 50) + " games over the 50 in one code: use Split into codes"); accepted = accepted.slice(0, 50); }
    btn && (btn.textContent = "Booking " + accepted.length + " valid leg" + (accepted.length === 1 ? "" : "s") + "…");
    batch = "b" + Date.now() + "_" + (++bkBatchSeq);
    var t0 = Date.now();
    if (bangbetOnly) {
      bang = await bangCode(accepted, "Bangbet code", batch);
      if (/^No Bangbet code:/.test(bang)) throw new Error(bang.replace(/^No Bangbet code: /, ""));
      renderBookings();
      out.innerHTML = '<div class="apMuted" style="padding:4px 0">Booked on Bangbet in ' + ((Date.now() - t0) / 1000).toFixed(1) + "s · code is in Booked codes below</div>" + bangHtml(bang) + skipHtmlOf(skipped);
      return;
    }
    var booked = await bookSafe(accepted, skipped, out), code = booked.code; accepted = booked.legs;
    bkAdd(code, "SportyBet booking code", sortByKickoff(accepted, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, skipped, booked.moved, warnsOf(accepted));
    renderBookings();
    out.innerHTML = '<div class="apMuted" style="padding:4px 0">Booked on SportyBet in ' + ((Date.now() - t0) / 1000).toFixed(1) + "s · " + accepted.length + " validated leg" + (accepted.length === 1 ? "" : "s") + (skipped.length ? " · " + skipped.length + " skipped" : "") + " · code is in Booked codes below</div>" + movedHtmlOf(booked.moved) + warnHtmlOf(warnsOf(accepted)) + skipHtmlOf(skipped);
  } catch (e) {
    out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book on ' + (bangbetOnly ? "Bangbet" : "SportyBet") + ": " + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped.concat(e && e.out || []));
  } finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
}

