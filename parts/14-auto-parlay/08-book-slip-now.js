/* PART of index.html. Inside , piece 7 of 11. */
/* Design (owner order 1 Jan 2027): the booking code is a Bangbet code of at
   most 50 games, which she converts to SportyBet herself. No SportyBet code
   is made. Odds are read transiently by BangBook for the booking payload
   only; they decide nothing. */
async function bangMake(legs, label, batch) {
  legs = (legs || []).slice(0, 50); /* one code holds at most 50 */
  var r = await root.BangBook.make(legs, { sport: 5, name: function (v) { return legName(v.game); } });
  if (!codesLost.bk) bkLoad(); BK.codes = BK.codes.filter(function (c) { return c.code !== r.code; }); bkSave();
  bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, r.out, r.moved);
  return r;
}
async function bangCode(legs, label, batch) {
  try {
    var r = await bangMake(legs, label, batch);
    return "Bangbet code " + r.code + " holds " + r.legs.length + " of " + Math.min(50, legs.length) + " game" + (legs.length === 1 ? "" : "s") + (r.checked ? "" : ", not opened again to check") + ": it is in Booked codes below, ready for the converter";
  } catch (e) { return "No Bangbet code: " + String(e && e.message || e) + (e && e.out && e.out.length ? " · " + e.out.slice(0, 5).join(" · ") : ""); }
}
function bangHtml(t) { return t ? '<div class="apMuted" data-bang="1" style="padding:2px 0">' + esc(t) + "</div>" : ""; }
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
try { return await bookSlipNow(sel, btn, out, expectedKey); } finally { ctx.bookBusy = false; var nowBk = $("apBook"); if (nowBk && nowBk !== btn) { nowBk.disabled = false; nowBk.textContent = "🎫 Bangbet code (max 50)"; } }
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
    out.innerHTML = '<div class="apNote">Nothing to book: none of the ' + snapshot.length + ' displayed games has a complete, not-started selection.</div>' + skipHtmlOf(skipped);
    if (btn) { btn.disabled = false; btn.textContent = old; }
    return;
  }
  var bang = null, batch = "";
  out.innerHTML = '<div class="apMuted">Checking each market is offered on SportyBet…</div>';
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
    btn && (btn.textContent = "Making Bangbet code of " + accepted.length + " leg" + (accepted.length === 1 ? "" : "s") + "…");
    batch = "b" + Date.now() + "_" + (++bkBatchSeq);
    var booked = await bangMake(accepted, "Bangbet code (convert to SportyBet)", batch);
    out.innerHTML = '<div class="apMuted" style="padding:4px 0">Bangbet code ' + esc(booked.code) + " · " + booked.legs.length + " leg" + (booked.legs.length === 1 ? "" : "s") + (skipped.length ? " · " + skipped.length + " skipped" : "") + " · convert it to SportyBet; code is in Booked codes below</div>" + movedHtmlOf(booked.moved) + warnHtmlOf(warnsOf(accepted)) + skipHtmlOf(skipped.concat(booked.out || []));
  } catch (e) {
    out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not make the Bangbet code: ' + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped.concat(e && e.out || []));
  } finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
}

