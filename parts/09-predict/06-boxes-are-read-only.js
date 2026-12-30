/* PART of index.html. */
(function () { function go() { ["teamASection", "teamBSection", "h2hSection"].forEach(function (id) { var sec = document.getElementById(id); if (!sec) return;
    sec.querySelectorAll("input, textarea").forEach(function (el) { el.readOnly = true; });
  }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go(); })();
