/* PART of index.html. */
window.AFDB = AFDB;
window.openVisualReportFromDebug = function () { AFDB.close(); if (typeof window.__tnOpenTracker === "function") window.__tnOpenTracker(); setTrackerModalView("report"); };

let g_trackerView = "picks";
const isTrackerPicksView = () => g_trackerView === "picks", isTrackerReportView = () => g_trackerView === "report", isTrackerConfigsView = () => g_trackerView === "config", isTrackerHealthView = () => g_trackerView === "health", isTrackerDebugView = () => g_trackerView === "debug";
function syncTrackerModalView() {
  const panel = document.querySelector(".tracker-panel"); if (!panel) return;
  panel.classList.toggle("analytics-view", g_trackerView !== "picks"); panel.classList.toggle("health-view", g_trackerView === "health");
  const w = document.getElementById("trackedPicksWrap"); if (w) w.style.display = "block";
}
function updateTrackerInsightsButton() {
  const copyBtn = document.getElementById("trackerCopyDataBtn"), configBtn = document.getElementById("trackerConfigBtn"), militaryBtn = document.getElementById("trackerMilitaryRaidBtn"), titleEl = document.getElementById("trackerHeadTitle");
  if (titleEl) { if (isTrackerPicksView()) titleEl.textContent = "Tracked Picks"; else if (isTrackerReportView()) titleEl.textContent = "Engine Report"; else if (isTrackerConfigsView()) titleEl.textContent = "Self-Learning Engine"; else if (isTrackerHealthView()) titleEl.textContent = "Engine Health"; else if (isTrackerDebugView()) titleEl.textContent = "System Logs"; }
  if (militaryBtn) militaryBtn.style.display = isTrackerConfigsView() || isTrackerHealthView() ? "none" : "";
  if (copyBtn) { copyBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none"; copyBtn.textContent = "📋"; copyBtn.title = isTrackerReportView() ? "Copy tracker report" : "Copy entire Learning page, including collapsed sections"; }
  if (configBtn) configBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none";
}
function setTrackerModalView(v) { g_trackerView = ["picks", "report", "debug", "config", "health"].includes(v) ? v : "picks"; renderTracker(); }
const _pct = (w, l) => (w + l ? (w / (w + l)) * 100 : NaN);
const formatPctTN = (v) => (isFinite(v) ? v.toFixed(1) + "%" : "NaN");
function _rec(list) { list = list.filter((p) => !p.lean); const w = list.filter((p) => p.resultStatus === "win").length, l = list.filter((p) => p.resultStatus === "loss").length, pu = list.filter((p) => p.resultStatus === "push" && !TableView.isVoid(p)).length; return { wins: w, losses: l, pushes: pu, settled: w + l + pu, winPct: _pct(w, l) }; }
function _groupRows(list, keyFn) { const g = Object.create(null); list.forEach((p) => { const k = keyFn(p); if (k == null) return; (g[k] = g[k] || []).push(p); }); return Object.keys(g).map((k) => Object.assign({ label: k }, _rec(g[k]))).sort((a, b) => b.settled - a.settled); }
function _table(head, rows, empty, cols) { return `<div class="table-wrap tracker-report-table-wrap"><table class="tracker-analytics-table"><thead><tr>${head}</tr></thead><tbody>${rows || `<tr><td colspan="${cols}" class="note">${empty}</td></tr>`}</tbody></table></div>`; }
function _card(title, meta, body) { return `<div class="tracker-analytics-card"><div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">${title}</div><div class="tracker-analytics-card-meta">${meta}</div></div><div class="tracker-analytics-card-body">${body}</div></div>`; }
const _wlHead = '<th class="num">Settled</th><th class="num">Wins</th><th class="num">Losses</th><th class="num">Pushes</th><th class="rate">Win rate</th>';
const _wlRow = (r) => `<tr><td>${escapeHtml(r.label)}</td><td class="num">${r.settled}</td><td class="num">${r.wins}</td><td class="num">${r.losses}</td><td class="num">${r.pushes}</td><td class="rate">${formatPctTN(r.winPct)}</td></tr>`;
/* the tables by league and by player, and the word beside a player, as in basketball */
const _wlpHead = _wlHead.replace('<th class="num">Settled</th>', "");
const _wlpRow = (r, word) => `<tr><td>${escapeHtml(r.label)}</td><td class="num">${r.wins}</td><td class="num">${r.losses}</td><td class="num">${r.pushes}</td><td class="rate">${formatPctTN(r.winPct)}</td>${word ? `<td>${word}</td>` : ""}</tr>`;
const _teamStatus = (r) => (r.wins + r.losses < 2 ? "Building" : r.winPct >= 70 ? "Strong" : !(r.winPct > 50) ? "Watch" : "Steady");
