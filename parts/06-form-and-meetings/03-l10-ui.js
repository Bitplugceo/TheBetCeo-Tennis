/* PART of index.html. */
(function (root) {
  "use strict";
  function parseCount(raw) { return raw == null ? 0 : String(raw).split(/[,;\s]+/).filter(function (x) { return /^\d+$/.test(x); }).length; }
  /* what the engine would refuse: a word, a sign, a broken number, or more numbers than it reads */
  function badCount(raw, req) { var p = String(raw == null ? "" : raw).split(/[,;\s]+/).filter(Boolean); return p.length > req || p.some(function (x) { return !/^\d+$/.test(x); }); }
  function updateLabels() {
    var doc = root.document; if (!doc || !doc.querySelectorAll) return 0;
    var nodes = doc.querySelectorAll(".last5-label-note[data-count-for]"), updated = 0;
    for (var i = 0; i < nodes.length; i++) {
      var span = nodes[i], input = doc.getElementById(span.getAttribute("data-count-for")); if (!input) continue;
      var n = parseCount(input.value), req = parseInt(span.getAttribute("data-required"), 10) || 10, h2h = span.getAttribute("data-h2h") === "1";
      var label = h2h ? (n + "/" + req + " USED") : badCount(input.value, req) ? n + "/" + req + " CHECK THE NUMBERS" : n >= req ? n + "/" + req + " VERIFIED" : n + "/" + req + " INCOMPLETE";
      var short = !h2h && n > 0 && n < req && !badCount(input.value, req);
      if (span.textContent !== label) { if (short) span.innerHTML = '<span class="l10-count-short">' + n + "</span>/" + req + " INCOMPLETE"; else span.textContent = label; updated++; }
    }
    return updated;
  }
  function updateAll() { try { updateLabels(); } catch (_e) {} }
  root.tnUpdateSampleCountLabels = updateLabels;
  if (root.document && root.document.addEventListener) {
    root.document.addEventListener("input", updateAll, true);
    root.document.addEventListener("change", updateAll, true);
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", updateAll); else updateAll();
    setInterval(function () { if (!document.hidden) updateAll(); }, 1500);
  }
})(typeof window !== "undefined" ? window : globalThis);
