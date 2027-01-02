/* PART of index.html. Inside , piece 7 of 11. */
var BK = { codes: [] }, BK_KEY = "TN_AP_BOOKINGS_V1", BK_MAX = 60, bkBatchSeq = 0;
/* what the storage gives back is not trusted: texts are texts and lists are lists */
function bkClean(c) {
  var list = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }).slice(0, 51) : []; };
  return { code: c.code, ts: Number.isFinite(Number(c.ts)) ? Number(c.ts) : 0, batch: String(c.batch || c.ts || ""), label: typeof c.label === "string" ? c.label : "Booking code", legs: list(c.legs), out: list(c.out), moved: list(c.moved), warn: list(c.warn), odds: Number(c.odds) > 1 ? Number(c.odds) : null };
}
function bkLoad() {
  try {
    var raw = root.localStorage && root.localStorage.getItem(BK_KEY), o = raw ? JSON.parse(raw) : null;
    if (o && Array.isArray(o.codes)) BK.codes = bkKeep(o.codes.filter(function (c) { return c && typeof c.code === "string" && c.code; })).map(bkClean);
  } catch (_e) { BK.codes = []; }
}
/* a phone that is full cannot keep the codes: that is said above them */
var codesLost = {};
function codesLostHtml() { return codesLost.bk || codesLost.rnd ? '<div class="apNote" style="color:#d92d2a">This phone could not save the codes (its storage is full or closed). Copy them now: they are gone after a reload.</div>' : ""; }
function bkSave() { try { if (root.localStorage) root.localStorage.setItem(BK_KEY, JSON.stringify(BK)); codesLost.bk = false; } catch (_e) { codesLost.bk = true; } }
/* out: the games that are not on the code, with the reason; moved: the legs whose line has moved. Both stay with the code, also after a reload. */
/* only older codes make room: the codes of the newest split all stay, however many they are */
function bkKeep(list) { var b = list.length ? list[list.length - 1].batch : null, n = b ? list.filter(function (c) { return c.batch === b; }).length : 0; return list.slice(-Math.max(BK_MAX, n)); }
/* fifty names at most are kept with a code; the rest are counted, so nothing goes unsaid */
function bkCut(a) { return !Array.isArray(a) ? [] : a.length > 51 ? a.slice(0, 50).concat("+" + (a.length - 50) + " more") : a; }
function bkAdd(code, label, legs, batch, out, moved, warn, odds) {
  if (!codesLost.bk) bkLoad(); /* another tab may have booked since: its codes stay */
  BK.codes = BK.codes.filter(function (c) { return c.code !== String(code); }); /* owner: a booking code shows once, never twice */
  BK.codes.push({ code: String(code), ts: Date.now(), batch: batch || ("b" + Date.now() + "_" + (++bkBatchSeq)), label: String(label || "SportyBet booking code"), legs: bkCut(legs),
out: bkCut(out), moved: bkCut(moved), warn: bkCut(warn), odds: Number(odds) > 1 ? Number(odds) : null });
  BK.codes = bkKeep(BK.codes);
  bkSave(); renderBookings();
}
function bkReset() {
  BK.codes = []; bkSave(); renderBookings();
  var bo = $("apBookOut"); if (bo) bo.innerHTML = "";
  var so = $("apSplitOut"); if (so) so.innerHTML = "";
}
/* the codes whose games are open now: they stay open when the list is drawn again */
function openGames(el) { var o = Object.create(null); if (el && el.querySelectorAll) Array.prototype.forEach.call(el.querySelectorAll("details[data-games]"), function (d) { if (d.open) o[d.getAttribute("data-games")] = 1; }); return o; }
function renderBookings() {
  var el = $("apBookingsWrap"); if (!el) return; var open = openGames(el); bindCopyBox(el);
  if (!BK.codes.length) { el.innerHTML = ""; return; }
  var games = 0; BK.codes.forEach(function (c) { games += (c.legs || []).length; });
  var html = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 2px"><b style="color:var(--text,#111);font-size:13px">🎫 Booked codes</b><span class="apMuted">' + BK.codes.length + " code" + (BK.codes.length === 1 ? "" : "s") + " · " + games + ' games</span><button type="button" class="apTool warn" data-act="bk-clear" style="margin-left:auto;padding:5px 9px;font-size:11px">Clear bookings</button></div>';
  var batches = [], idx = Object.create(null);
  BK.codes.forEach(function (c) { var k = String(c.batch || c.ts); if (idx[k] == null) { idx[k] = batches.length; batches.push([]); } batches[idx[k]].push(c); });
  for (var b = batches.length - 1; b >= 0; b--) {
    batches[b].forEach(function (c) {
      var legs = (c.legs || []).map(function (l, j) { return (j + 1) + ". " + esc(l); }).join("<br>");
      html += '<div class="apNote apCodeCard" style="text-align:center"><div class="apMuted">' + esc(c.label || "Booking code") + " · " + (c.legs || []).length + ' games</div>'
        + '<div style="font-size:28px;font-weight:900;letter-spacing:3px;margin:6px 0">' + esc(c.code) + '</div>'
        + (legs ? '<details data-games="' + esc(c.code) + '"' + (open[c.code] ? " open" : "") + ' style="text-align:left;margin:4px 0"><summary class="apMuted" style="cursor:pointer">Show games</summary><div class="apMuted" style="line-height:1.6;margin:6px 0">' + legs + '</div></details>' : "") + (c.odds ? '<div class="apMuted">Odds ' + Number(c.odds).toFixed(2) + '</div>' : "") + movedHtmlOf(c.moved) + skipHtmlOf(c.out || []) + warnHtmlOf(c.warn)
        + '<button type="button" class="apTool pri" data-copy="' + esc(c.code) + '" style="justify-content:center">📋 Copy code</button></div>';
    });
  }
  el.innerHTML = codesLostHtml() + html;
}
