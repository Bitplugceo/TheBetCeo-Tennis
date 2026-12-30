/* PART of index.html. */
if (typeof document !== "undefined") setTimeout(() => { tnLoadLeagueTrust(true); setInterval(() => { if (!document.hidden) tnLoadLeagueTrust(false); }, 20 * 60e3); }, 1500);
/* Design: The minimum edge is learnt per league and market from 120 settled games, never pooled. */
const TN_MIN_EDGE_KEY = "TN_MIN_EDGE_V1";
const tnCleanMinEdge = (o) => { const out = {}; Object.keys(tnCleanEntries(o)).forEach((lg) => { out[lg] = tnCleanEntries(o[lg]); }); return out; };
let g_tnMinEdge = (() => { try { const v = JSON.parse(localStorage.getItem(TN_MIN_EDGE_KEY) || "null"); if (v && v.minEdge) v.minEdge = tnCleanMinEdge(v.minEdge); return v && v.minEdge && Date.now() - Number(v.fetchedAt || 0) < 24 * 3600e3 ? v : null; } catch (_e) { return null; } })(), g_tnMinEdgeAt = 0;
let g_tnEvalLeague = "";
function tnTakeMinEdge(j) { if (!(j && j.ok && j.minEdge)) return; j.minEdge = tnCleanMinEdge(j.minEdge); g_tnMinEdge = Object.assign({}, j, { fetchedAt: Date.now() }); try { localStorage.setItem(TN_MIN_EDGE_KEY, JSON.stringify(g_tnMinEdge)); } catch (_s) {} }
let g_tnMinEdgeTurn = 0;
async function tnLoadMinEdge(force) {
  if (!force && Date.now() - g_tnMinEdgeAt < 15 * 60e3) return g_tnMinEdge;
  g_tnMinEdgeAt = Date.now();
  const turn = ++g_tnMinEdgeTurn;
  try {
    const j = await tnSoon(fetch(TN_WORKER_URL + "/tn/min-edge", { cache: "no-store" }).then((r) => r.json())); if (turn === g_tnMinEdgeTurn) tnTakeMinEdge(j); /* an answer that comes after a newer question is not taken */
  } catch (_e) {}
  return g_tnMinEdge;
}
/* the learnt edges that really play: the ones the engine itself takes */
function tnLiveEdges() { const E = (g_tnMinEdge && g_tnMinEdge.minEdge) || {}; return Object.keys(E).flatMap((l) => Object.keys(E[l] || {}).filter((m) => E[l][m] && tnMinEdgeFor(l, m) === Number(E[l][m].v)).map((m) => ({ l, m, v: Number(E[l][m].v) }))); }
function tnMinEdgeFor(league, k) {
  const x = g_tnMinEdge && !(Date.now() - Number(g_tnMinEdge.fetchedAt) > 24 * 3600e3) && g_tnMinEdge.minEdge && league && g_tnMinEdge.minEdge[league] && g_tnMinEdge.minEdge[league][k];
  const v = x ? Number(x.v) : NaN;
  return Number.isFinite(v) && v >= 0.005 - 1e-9 && v <= 0.12 + 1e-9 ? v : TN_V2.minEdge;
}
function tnEdgePts(v) { return String(Math.round(v * 1e4) / 100); }
function tnEdgeBelow(diff, need) { const n = tnEdgePts(need); for (let d = 1; d <= 6; d++) { const s = (diff * 100).toFixed(d); if (Number(s) !== Number(n) || d === 6) return `edge ${s} pts is below ${n} pts`; } }
function tnMinEdgeHtml(row, muted) {
  const T = g_tnMinEdge, E = tnV2Esc;
  if (!T) return muted("Not loaded yet. The worker checks every league + market twice a day.");
  const R = T.rules || {}, live = [], prog = [];
  Object.keys(T.counts || {}).forEach((lg) => Object.keys(T.counts[lg] || {}).forEach((mk) => { const c = T.counts[lg][mk]; if (c && typeof c === "object") prog.push({ lg, mk, n: Number(c.n) || 0, st: c.status || "" }); }));
  Object.keys(T.minEdge || {}).forEach((lg) => Object.keys(T.minEdge[lg] || {}).filter((mk) => T.minEdge[lg][mk] && tnMinEdgeFor(lg, mk) === Number(T.minEdge[lg][mk].v) /* only what the engine really uses */).forEach((mk) => live.push(row(E(lg) + " · " + E(TN_V2_LABEL[mk] || mk), tnEdgePts(Number(T.minEdge[lg][mk].v)) + " pts (n " + Number(T.minEdge[lg][mk].n || 0) + ")"))));
  prog.sort((a, b) => b.n - a.n);
  const log = (Array.isArray(T.changelog) ? T.changelog : []).filter((e) => e && typeof e === "object").slice(0, 20).map((e) => row(fmtDT(e.at) + " · " + E(e.league) + " · " + E(TN_V2_LABEL[e.market] || e.market), E(e.action) + " " + tnEdgePts(Number(e.from)) + " → " + tnEdgePts(Number(e.to)) + " pts: " + E(e.reason || ""))).join("");
  return muted("Automatic. Each league + market learns its own minimum edge from its own settled games: " + (R.minRows || 120) + " needed in that league and market (never pooled across leagues), NO PLAY rows included. Every minimum from 0.5 to 12 points in 0.25-point steps is replayed on every game; the best on the older 70% must beat the current value on the newest 30% (at least 0.02 points a game, p ≤ 0.05), otherwise nothing changes. After a change the next 20 plays are checked and a losing change is rolled back. Starting value everywhere: " + tnEdgePts(TN_V2.minEdge) + " pts.")
    + muted("<b>Live learnt minimums</b>") + (live.join("") || muted("None yet: every league + market still uses " + tnEdgePts(TN_V2.minEdge) + " pts."))
    + muted("<b>Progress (games per league + market)</b>") + (prog.slice(0, 30).map((x) => row(E(x.lg) + " · " + E(TN_V2_LABEL[x.mk] || x.mk), Math.min(x.n, R.minRows || 120) + " / " + (R.minRows || 120) + " · " + E(x.st))).join("") || muted("No settled league + market games yet."))
    + muted("<b>Changes</b>") + (log || muted("No changes yet."));
}
if (typeof document !== "undefined") setTimeout(() => { tnLoadMinEdge(true); setInterval(() => { if (!document.hidden) tnLoadMinEdge(false); }, 20 * 60e3); }, 1800);
function tnV2ApplyRules(rows, rowsMain, lg) {
  const own = (rowsMain || []).filter((r) => r && (rows || []).indexOf(r) < 0);
  [rows, own].forEach((list) => { tnApplyPredMode(list); tnLeaguePauseRows(list, lg); });
  return rows;
}
