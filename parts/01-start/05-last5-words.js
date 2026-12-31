/* PART of index.html. Tennis last-5 words for shared line watching; shared/ itself is not changed. */
(function (root) {
  "use strict";
  var fix = function (s) { return typeof s === "string" ? s.replace(/last t[e]n/gi, "last five") : s; };
  if (root.LineWatch) {
    if (root.LineWatch.text) { var text = root.LineWatch.text; root.LineWatch.text = function () { return fix(text.apply(this, arguments)); }; }
    if (root.LineWatch.page) {
      var page = root.LineWatch.page;
      root.LineWatch.page = function () {
        var out = page.apply(this, arguments);
        ["text", "short", "boxLine", "html"].forEach(function (k) { if (out && typeof out[k] === "function") { var fn = out[k]; out[k] = function () { return fix(fn.apply(this, arguments)); }; } });
        return out;
      };
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
