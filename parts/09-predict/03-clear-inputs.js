/* PART of index.html. */

function makeSectionsCollapsible() {
  document.querySelectorAll(".section").forEach((section) => {
    if (section.dataset.collapsibleReady === "1") return;
    const heading = section.querySelector("h3"); if (!heading) return;
    section.dataset.collapsibleReady = "1";
    const titleHTML = heading.innerHTML; const body = document.createElement("div"); body.className = "section-body";
    [...section.childNodes].forEach((node) => { if (node !== heading) body.appendChild(node); });
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "section-toggle"; btn.setAttribute("aria-expanded", "false");
    const ts = document.createElement("span"); ts.className = "toggle-title"; ts.innerHTML = titleHTML;
    const ic = document.createElement("span"); ic.className = "toggle-icon"; ic.innerHTML = "&#9662;";
    btn.appendChild(ts); btn.appendChild(ic);
    btn.addEventListener("click", (ev) => { const ae = document.activeElement; if (ae && section.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) { ev.preventDefault(); ev.stopPropagation(); return; } section.classList.toggle("collapsed"); btn.setAttribute("aria-expanded", section.classList.contains("collapsed") ? "false" : "true"); });
    section.innerHTML = ""; section.appendChild(btn); section.appendChild(body); section.classList.add("collapsed");
  });
}
function openSection(id) { const el = document.getElementById(id); if (el) el.classList.remove("collapsed"); }
function closeSection(id) { const el = document.getElementById(id); if (el) el.classList.add("collapsed"); }
function accordionOpen(id, keepMarketOpen) { ["leagueSection", "fixtureSection", "marketSection", "teamASection", "teamBSection", "h2hSection"].forEach((s) => { if (s !== id && !(keepMarketOpen && s === "marketSection")) closeSection(s); }); openSection(id); }

let g_tnFresh = null;
const TN_WIPE_KEEP = new Set(["leagueSelect", "fixtureSelect"]);
function tnFreshCapture() {
  const root = document.querySelector(".wrapper"); if (!root) return;
  const els = [];
  root.querySelectorAll("[id]").forEach((el) => {
    if (TN_WIPE_KEEP.has(el.id) || el.closest("#leagueSelect,#fixtureSelect") || el.classList.contains("section")) return;
    const leaf = !el.querySelector("[id]") && !/^(SELECT)$/.test(el.tagName);
    els.push({ el, v: "value" in el && !/^(BUTTON)$/.test(el.tagName) ? el.value : undefined, c: el.type === "checkbox" || el.type === "radio" ? el.checked : undefined, cls: el.className, st: el.getAttribute("style"), dis: el.disabled, h: leaf ? el.innerHTML : null, hid: el.hidden });
  });
  g_tnFresh = { root, els };
}
function tnFreshRestore() {
  if (!g_tnFresh) return;
  g_tnFresh.root.querySelectorAll("[data-tn-dyn]").forEach((el) => el.remove());
  g_tnFresh.els.forEach((x) => {
    const el = x.el;
    if (x.h != null && el.innerHTML !== x.h) el.innerHTML = x.h;
    if (x.v !== undefined && el.value !== x.v) el.value = x.v;
    if (x.c !== undefined) el.checked = x.c;
    if (el.className !== x.cls) el.className = x.cls;
    if (x.st == null) el.removeAttribute("style"); else if (el.getAttribute("style") !== x.st) el.setAttribute("style", x.st);
    el.disabled = x.dis; el.hidden = x.hid;
  });
  const fs = document.getElementById("fixtureSection"); if (fs) { fs.style.display = curLeague() ? "" : "none"; }
}
function clearInputs() {
  window.__tnMatchGen = (window.__tnMatchGen || 0) + 1;
  tnFreshRestore();
  ["teamAName", "teamBName", "aGH2H", "bGH2H", "aSetH2H", "bSetH2H"].concat(TN_V2_MARKETS.map((m) => m.line)).forEach((id) => setVal(id, "")); AppState.lineMeta = {}; TN_V2_MARKETS.forEach((m) => tnV2SetSrc(m.k));
  ["a", "b"].forEach((s) => PLAYER_FIELDS.forEach((f) => setVal(s + f, "")));
  ["aIntegrityTag", "bIntegrityTag"].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = ""; });
  ["aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag"].forEach((id) => { const el = document.getElementById(id); if (el) el.removeAttribute("style"); });
  ["aIntegrityTag", "bIntegrityTag"].forEach((id) => { const el = document.getElementById(id); if (el) el.setAttribute("style", "margin-left:4px"); });
  document.querySelectorAll(".section").forEach((sec) => { if (sec.id !== "leagueSection" && sec.id !== "fixtureSection") sec.classList.add("collapsed"); });
  ["fetchStatus", "marketAutoStatus"].forEach((id) => setStatus(id, ""));
  AppState.fetchNotes = []; AppState.historyContext = null;
  if (typeof tnRenderFetchNotes === "function") tnRenderFetchNotes([], "ok");
  const t = document.getElementById("results"); if (t) { t.style.display = "none"; t.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>"; }
  AppState.fixture = null; AppState.bo = NaNv; AppState.h2h = null; AppState.hist = null; AppState.ratings = null; AppState.eloS = null; AppState.lastFetch = null; AppState.sportyEvent = null; AppState.autoLines = {}; AppState.histFull = null; AppState.serve = null; tnShowGames(null);
}
