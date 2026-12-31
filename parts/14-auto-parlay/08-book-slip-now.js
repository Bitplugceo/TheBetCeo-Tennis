/* PART of index.html. Inside , piece 7 of 11. */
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
async function bookSlip(sel, btn, out, expectedKey) {
/* the running booking is remembered here, not in its button: the button is made anew when the list changes */
if (!out) return;
if (ctx.bookBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
if (ctx.multiBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
ctx.bookBusy = true;
try { return await bookSlipNow(sel, btn, out, expectedKey); } finally { ctx.bookBusy = false; var nowBk = $("apBook"); if (nowBk && nowBk !== btn) { nowBk.disabled = false; nowBk.textContent = "🎫 Book on SportyBet"; } }
}
async function bookSlipNow(sel, btn, out, expectedKey) {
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
    out.innerHTML = '<div class="apNote">Nothing to book: none of the ' + snapshot.length + ' displayed games has a complete, not-started SportyBet selection.</div>' + skipHtmlOf(skipped);
    if (btn) { btn.disabled = false; btn.textContent = old; }
    return;
  }
  out.innerHTML = '<div class="apMuted">Checking each leg against the line list…</div>';
  try {
    var accepted = await validateLegs(pf.candidates, skipped);
    if (slipSnapshotKey(makeSlipSnapshot(slipSel())) !== snapshotKey) {
      out.innerHTML = '<div class="apNote">The displayed slip changed while SportyBet validation was running. Review it and tap Book again; nothing was submitted.</div>';
      return;
    }
    if (!accepted.length) {
      out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live SportyBet check.</div>' + skipHtmlOf(skipped);
      return;
    }
    btn && (btn.textContent = "Booking " + accepted.length + " valid leg" + (accepted.length === 1 ? "" : "s") + "…");
    var booked = await bookSafe(accepted, skipped, out), code = booked.code; accepted = booked.legs;
    bkAdd(code, "SportyBet booking code", sortByKickoff(accepted, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), null, skipped, booked.moved, warnsOf(booked.legs || accepted));
    out.innerHTML = '<div class="apMuted" style="padding:4px 0">Booked · ' + accepted.length + " leg" + (accepted.length === 1 ? "" : "s") + (skipped.length ? " · " + skipped.length + " skipped" : "") + " · code is in Booked codes below</div>" + movedHtmlOf(booked.moved) + warnHtmlOf(warnsOf(booked.legs || accepted)) + skipHtmlOf(skipped);
  } catch (e) {
    out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book: ' + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped);
  } finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
}

