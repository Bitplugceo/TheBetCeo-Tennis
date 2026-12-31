/* PART of index.html. Tennis last-5 only; shared/one-rule.js itself is not changed. */
/* Design: Hard: a pick stays only when the meetings (up to 5) AND the recent form (the last 5 matches) stand behind it, on the same market, the same line and the same side, 60% each.
   Fewer than two meetings that decide: the form decides alone. A market of both players asks the last five of both; a player market only that player's own.
   A match exactly on the line says nothing. Fewer than MIN deciding matches: no pick. Normal: both checks are shown, neither stops a pick. */
(function (root) {
  "use strict";
  var MEETINGS = 5, FORM = 5, MIN = 4, ID = "meetings-form-last5-1", mode = "hard";
  function num(v) { if (v && typeof v === "object" && !Array.isArray(v)) v = v.value; return typeof v === "number" && isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && isFinite(Number(v)) ? Number(v) : NaN; }
  /* 2 of 2, 2 of 3, 3 of 4, 3 of 5 */
  function need(n) { n = Math.floor(Number(n)); return !(n >= 2) ? NaN : Math.min(Math.max(n - 1, 2), 3); }
  function count(values, line, side, max) {
    var l = (Array.isArray(values) ? values : []).map(num).filter(isFinite).slice(0, max), hits = 0, pushes = 0;
    l.forEach(function (v) { if (Math.abs(v - line) < 1e-9) pushes++; else if ((v > line) === (side === "OVER")) hits++; });
    var decided = l.length - pushes; return { used: l.length, hits: hits, pushes: pushes, decided: decided, required: decided >= 2 ? need(decided) : null };
  }
  function form(teams, line, side) {
    line = num(line); side = String(side || "").toUpperCase(); var keys = Object.keys(teams || {}), out = { status: "UNAVAILABLE", A: null, B: null, text: "no line or side to check" };
    if (!isFinite(line) || side !== "OVER" && side !== "UNDER" || !keys.length) return out;
    var few = false, bad = false; keys.forEach(function (k) { var t = out[k] = count(teams[k], line, side, FORM); if (t.decided < MIN) few = true; else if (t.hits < t.required) bad = true; });
    out.status = few ? "UNAVAILABLE" : bad ? "FAIL" : "PASS";
    out.text = keys.map(function (k) { var t = out[k]; return "Team " + k + " " + t.hits + "/" + t.decided + (t.decided < MIN ? " (" + MIN + " games needed)" : " (needs " + t.required + ")"); }).join(", ");
    return out;
  }
  function agree(met, frm) { met = met || {}; return met.status === "GAP" ? "meetings" : String(met.status || "").toUpperCase() === "FAIL" && !(Number(met.decided) < 2) ? "meetings" : frm && frm.status === "PASS" ? "" : "form"; }
  function reach(line, ok) {
    var mid = Math.floor(num(line)) + 0.5; if (!isFinite(mid)) return null;
    var last = function (h) { if (!ok(mid - 60 * h, h > 0)) return mid - 61 * h; if (ok(mid + 60 * h, h > 0)) return mid + 60 * h; var a = -60, b = 60; while (b - a > 1) { var c = Math.floor((a + b) / 2); if (ok(mid + c * h, h > 0)) a = c; else b = c; } return mid + a * h; };
    return [last(1), last(-1)];
  }
  function hard() { return mode === "hard"; }
  function paint() {
    var b = typeof document !== "undefined" && document.getElementById("engineMode"); if (!b) return;
    b.dataset.mode = mode; b.textContent = hard() ? "Hard" : "Normal"; b.setAttribute("aria-pressed", hard() ? "false" : "true");
    b.title = hard() ? "Hard: the meetings and the last five matches must both back a pick, 60% each. Without meetings the form decides. Tap for Normal." : "Normal: both checks are only shown. Tap for Hard. The page always starts in Hard.";
    b.setAttribute("aria-label", b.title);
  }
  function setMode(m) { m = m === "normal" ? "normal" : "hard"; if (m === mode) return mode; mode = m; paint(); try { document.dispatchEvent(new CustomEvent("engine-mode", { detail: m })); } catch (_e) {} return mode; }
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("click", function (e) { if (e.target && e.target.id === "engineMode") setMode(hard() ? "normal" : "hard"); });
    document.addEventListener("DOMContentLoaded", paint);
  }
  root.engineRule = Object.freeze({ id: ID, MEETINGS: MEETINGS, FORM: FORM, MIN: MIN, need: need, count: count, form: form, agree: agree, reach: reach, hard: hard, mode: function () { return mode; }, setMode: setMode, paint: paint, tag: function () { return hard() ? ID : ID + "-n"; } });
  /* shared words for the same rule, said for tennis */
  var fix = function (s) { return String(s).replace(/last t[e]n/gi, "last five"); };
  if (root.TableView && root.TableView.why) { var why = root.TableView.why; root.TableView.why = function () { return why.apply(this, arguments).map(fix); }; }
})(typeof window !== "undefined" ? window : globalThis);
