/* PART of index.html. */
/* an open pick: one that became NO PLAY waits for nothing */
const tnWaiting = (p) => p.nowOff !== true && String(p.resultStatus || "pending").toLowerCase() === "pending";
function configPageHtml() { return tnV2LearningHtml(); }
let g_tnRenderToken = 0; window.__tnRenderLimit = 50; window.__tnOpenSettle = {};
const tnEnc = (s) => encodeURIComponent(String(s == null ? "" : s));
const tnDec = (s) => { try { return decodeURIComponent(String(s || "")); } catch (_e) { return String(s || ""); } };
const tnHash = (s) => Array.from(String(s)).reduce((h, ch) => ((h << 5) - h + ch.charCodeAt(0)) | 0, 0).toString(36).replace("-", "n");
const tnStatus = (p) => String((p && p.resultStatus) || "pending").toLowerCase();
function tnFindPick(sig) { return sig ? g_tracker.picks.find((p) => p.signature === sig) || null : null; }
function tnPickLive(p) { return tnStatus(p) === "pending" && !!p.eventId && g_liveGameStatus.has(String(p.eventId)); }
function tnListGroup(p) { if (tnStatus(p) !== "pending") return 2; return tnPickLive(p) ? 1 : 0; }
function tnStartMs(p) { const v = Number(p && p.eventDate); return Number.isFinite(v) && v > 0 ? v : NaN; }
function tnSortTracked(picks) {
  /* Design: section (pending, live, settled), then kickoff newest first, then the picks of one match together */
  const gk = (p) => String((p && p.eventId) || ((p && p.homeTeam) + "|" + (p && p.awayTeam))), sameMatch = (a, b) => { const x = gk(a.pick), y = gk(b.pick); return x === y ? String(a.pick.marketKey || "").localeCompare(String(b.pick.marketKey || "")) : x < y ? -1 : 1; };
  return picks.map((pick, index) => ({ pick, index, group: tnListGroup(pick), start: tnStartMs(pick), settled: Number(pick.settledAt) || Number(pick.finalAt) || tnStartMs(pick) || 0 }))
    .sort((a, b) => {
      if (a.group !== b.group) return a.group - b.group;
      if (a.group === 2) { const av = Number.isFinite(a.start), bv = Number.isFinite(b.start); if (av !== bv) return av ? -1 : 1; if (av && bv && a.start !== b.start) return b.start - a.start; return sameMatch(a, b) || (b.settled - a.settled) || (a.index - b.index); }
      const av = Number.isFinite(a.start), bv = Number.isFinite(b.start); if (av !== bv) return av ? -1 : 1;
      if (av && bv && a.start !== b.start) return b.start - a.start;
      return sameMatch(a, b) || a.index - b.index;
    }).map((e) => e.pick);
}
function tnPickVisible(p, now) {
  /* Design (owner's order of 23 Dec 2026): a pick that turned to NO PLAY leaves the table at once. It stays saved until its game starts, so it is back when its line is playable again. */
  if (tnStatus(p) === "superseded" || p.nowOff === true) return false;
  const from = tnStartMs(p) || Number(p.createdAt) || Number(p.settledAt); return from > 0 && TableView.onPage(from, now); /* without any moment it could never leave */
}
function tnRowHtml(p) {
  const st = tnStatus(p), enc = tnEnc(p.signature), isLive = tnPickLive(p);
  const cls = st === "win" ? "track-win" : st === "loss" ? "track-loss" : st === "push" || st === "void" ? "track-push" : isLive ? "pred-noplay" : "track-pending";
  let sh;
  if (st === "pending") {
    const zombie = TableView.stale(p.eventDate), pId = "settle-" + tnHash(p.signature);
    sh = `<div class="tracker-disp-toggle" role="button" tabindex="0" data-pid="${pId}" data-sig="${enc}" style="font-weight:900; font-size:10px; cursor:pointer; text-decoration:underline dotted #ccc; ${zombie ? "color:#ff9800;" : ""}" title="${zombie ? "Match stale - manual check needed" : isLive ? "Live match — click to settle" : "Click to settle"}">${isLive ? tnLiveBlockHtml(p) : zombie ? "STALE" : "PENDING"}</div>
        <div id="act-${pId}" style="display:none; flex-direction:column; align-items:center; gap:2px; margin-top:-2px;"><div style="font-size:8px; font-weight:900; opacity:0.6; margin-bottom:1px; color:var(--text);">SETTLE</div>${["win", "loss", "push"].map((k) => `<button class="tracker-manual-btn tracker-settle-btn" data-manual-settle="${k}" data-sig="${enc}" style="padding:0 !important; width:28px !important; min-width:28px !important; height:16px !important; min-height:16px !important; font-size:9px !important; line-height:16px !important;">${k[0].toUpperCase()}</button>`).join("")}<div class="tracker-custom-settle-btn" role="button" tabindex="0" data-sig="${enc}" style="font-size:8px; text-decoration:underline; cursor:pointer; margin-top:8px; padding:8px 6px; font-weight:800; opacity:0.7;">CUSTOM</div></div>`;
  } else {
    sh = `<div class="tracker-settled-edit-btn" role="button" tabindex="0" data-sig="${enc}" style="cursor:pointer;" title="Click to edit or revert">${TableView.word(p)}</div>` + TableView.scoreHtml(tnResultText(p));
  }
  return `
      <tr>
        <td>${escapeHtml(fmtDT(p.eventDate))}</td>
        <td style="font-weight:800; font-size:10px;">${escapeHtml(TableView.shown(p.league) === "NaN" ? "NaN" : TableView.shown(p.league).toUpperCase())}</td>
        <td style="font-weight:900; text-transform:uppercase;">${MatchOpen.link({ league: p.leagueKey, id: p.eventId, home: p.homeTeam, away: p.awayTeam, start: p.eventDate }, (p.homeTeam || "A") + " vs " + (p.awayTeam || "B"))}</td>
        <td style="font-weight:800;">${escapeHtml(TableView.shown(p.market))}</td>
        <td>${isFiniteVal(p.line) ? escapeHtml(String(p.nowOff && isFiniteVal(p.nowLine) ? p.nowLine : p.line)) : "NaN"}</td>
        <td style="white-space: nowrap; font-size: 11px;"><span class="tracker-delete-pick-btn" role="button" tabindex="0" data-sig="${enc}" style="cursor:pointer;" title="Click to permanently delete this pick">${p.nowOff ? "NO PLAY" : escapeHtml(TableView.shown(p.pick))}</span>${tnOnePick.locked(p) ? ' <span class="lock">🔒</span>' : ""}${p.auto ? ' <span class="bb-auto-badge" title="Predicted automatically by the whole-slate job" style="font-size:9px;font-weight:900;padding:1px 5px;border-radius:8px;border:1px solid currentColor;opacity:0.8;">AUTO</span>' : ""}${p.lineSrc === "Manual" ? ' <span class="tn-typed-badge" title="Predicted on a line that was typed by hand" style="font-size:9px;font-weight:900;padding:1px 5px;border-radius:8px;border:1px solid currentColor;opacity:0.8;">TYPED</span>' : ""}${tnOnePick.html(p)}</td>
        <td class="conf-none">${escapeHtml(TableView.shown(p.grade) === "NaN" ? "NaN" : TableView.shown(p.grade).toUpperCase())}${DataQuality.html({ dq: tnDqOf(p) })}</td>
        <td class="${cls}"><div class="tracker-status-stack">${sh}</div></td>
      </tr>`;
}
function renderTracker() {
  const body = document.getElementById("trackedPicksBody"), empty = document.getElementById("trackerEmpty"), panel = document.getElementById("trackerAnalyticsPanel"), sumEl = document.getElementById("trackerSummary");
  if (!body) return;
  try { tnOnePick.changed(); tnOnePick.fresh(); } catch (_op) {}
  const all = g_tracker.picks.filter((p) => tnStatus(p) !== "superseded"), r = _rec(all), pend = all.filter((p) => tnStatus(p) === "pending" && p.nowOff !== true && !p.lean), live = pend.filter(tnPickLive).length, waiting = pend.filter((p) => !tnPickLive(p) && !tnPickVisible(p, Date.now())).length;
  const kept = document.activeElement && document.activeElement.dataset && sumEl.contains(document.activeElement) ? document.activeElement.dataset.tnSrc : "";
  sumEl.innerHTML = `<span id="trackerSummaryCounts">${TableView.counts({ live, waiting, pending: pend.length - live - waiting, wins: r.wins, losses: r.losses, pushes: r.pushes, voids: all.filter((p) => !p.lean && TableView.isVoid(p)).length }) + PriceReceipt.words(all.filter((p) => !p.lean))}</span>` + tnV2SrcFilterHtml();
  if (kept) { const again = sumEl.querySelector(`[data-tn-src="${kept}"]`); if (again) again.focus({ preventScroll: true }); } /* the keyboard keeps its place */
  tnPaintBadge(); const fill = document.getElementById("enginePerfFill"), pctEl = document.getElementById("enginePerfPct"); if (fill) fill.style.width = (isFinite(r.winPct) ? Math.round(r.winPct) : 0) + "%"; if (pctEl) pctEl.textContent = isFinite(r.winPct) ? Math.round(r.winPct) + "%" : "NaN"; { const bw = document.getElementById("engineHealthBatteryWrap"); if (bw) bw.style.display = r.wins + r.losses >= 10 ? "" : "none"; }
  syncTrackerModalView(); updateTrackerInsightsButton();
  if (!isTrackerPicksView()) {
    g_tnRenderToken++;
    empty.style.display = "none"; panel.classList.remove("tracker-hidden"); panel.style.display = "block";
    const openSecs = new Set(Array.from(panel.querySelectorAll("details[data-section][open]")).map((d) => d.getAttribute("data-section")));
    const infoOpen = !!panel.querySelector("#tnLearnInfoOverlay.open"), sy = panel.parentElement ? panel.parentElement.scrollTop : 0;
    if (infoOpen && isTrackerConfigsView()) return; /* another page was chosen: it comes in place of the help */
    panel.innerHTML = isTrackerReportView() ? reportHtml() : isTrackerConfigsView() ? configPageHtml() : isTrackerHealthView() ? healthHtml() : debugHtml();
    panel.querySelectorAll("details[data-section]").forEach((d) => { if (openSecs.has(d.getAttribute("data-section"))) d.open = true; }); if (panel.parentElement && sy) panel.parentElement.scrollTop = sy;
    return;
  }
  panel.classList.add("tracker-hidden"); panel.style.display = "none"; panel.innerHTML = "";
  const src = window.__tnTrkSrc || "all";
  const now = Date.now(), visible = all.filter((p) => tnPickVisible(p, now) && (src === "all" || (src === "auto") === !!p.auto));
  window.__tnRenderLimit = Math.max(window.__tnRenderLimit || 50, pend.length + 10);
  const sorted = tnSortTracked(visible), shown = sorted.slice(0, window.__tnRenderLimit);
  if (!shown.length) { g_tnRenderToken++; body.innerHTML = ""; empty.style.display = "block"; empty.textContent = TableView.empty(all.length, src); return; }
  empty.style.display = "none";
  const tok = ++g_tnRenderToken;
  requestAnimationFrame(() => {
    if (tok !== g_tnRenderToken) return;
    body.innerHTML = shown.map(tnRowHtml).join("") + (sorted.length > shown.length ? `<tr><td colspan="8" style="padding:10px; text-align:center;"><button type="button" data-load-more="1" style="background:#3a404c; color:#fff; border:none; padding:8px 16px; font-weight:bold; cursor:pointer;">Load More</button></td></tr>` : "");
    body.querySelectorAll(".tracker-disp-toggle[data-sig]").forEach((tog) => {
      if (!window.__tnOpenSettle[tnDec(tog.getAttribute("data-sig"))]) return; const act = document.getElementById("act-" + tog.dataset.pid); if (act) { act.style.display = "flex"; tog.style.display = "none"; } });
  });
}
