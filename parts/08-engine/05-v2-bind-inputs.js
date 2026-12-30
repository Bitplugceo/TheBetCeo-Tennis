/* PART of index.html. */

/* a line of the user: marked as typed, or standing in a box while the bookmaker gave no such line */
function tnTypedLine() {
  return TN_V2_MARKETS.some((m) => { const x = (AppState.lineMeta || {})[m.k]; if (x) return x.source === "Manual"; const v = m.line ? tnV2Num(m.line, TN_V2_AB.has(m.k)) : null; return v !== null && Number.isFinite(v) && Number((AppState.autoLines || {})[m.k]) !== v; });
}
function tnV2SetSrc(k) {
  const el = tnV2El(k + "Src"); if (!el) return; const m = (AppState.lineMeta || {})[k];
  el.textContent = m && m.suspended && m.source !== "Manual" ? "suspended" : ""; /* Owner's choice of 27 Dec 2026: only this word stands under a line */
}
function tnV2BindInputs() {
  TN_V2_MARKETS.forEach((m) => {
    const el = tnV2El(m.line); if (!el || el.dataset.v2Bound) return; el.dataset.v2Bound = "1";
    el.addEventListener("input", () => {
      AppState.lineMeta = AppState.lineMeta || {};
      const typed = tnV2Num(m.line, TN_V2_AB.has(m.k)), had = AppState.lineMeta[m.k];
      if (had && had.source !== "Manual") el.__own = had; /* the bookmaker's own line, for when it is put back */
      if (!Number.isFinite(typed)) delete AppState.lineMeta[m.k];
      else if (!(AppState.autoLines && AppState.autoLines[m.k] !== undefined && Number(AppState.autoLines[m.k]) === typed)) AppState.lineMeta[m.k] = { source: "Manual", at: Date.now(), verified: true };
      else if (el.__own && Number(el.__own.sb ? el.__own.sb.line : typed) === typed) AppState.lineMeta[m.k] = el.__own;
      tnV2SetSrc(m.k);
    });
  });
}

function tnV2Actual(mk, r) {
  if (!r) return NaNv;
  if (mk === "tg") return r.total; if (mk === "pa") return r.gA; if (mk === "pb") return r.gB;
  if (!Array.isArray(r.sets) || !r.sets.length) return NaNv;
  if (mk === "sh") return Number.isFinite(r.sa) ? r.sa - r.sb : NaNv;
  if (mk === "gh") return r.gA - r.gB;
  const f = r.sets[0]; if (!f || (r.mtb && r.sets.length === 1)) return NaNv;
  if (mk === "ft") return f[0] + f[1]; if (mk === "fh") return f[0] - f[1];
  return NaNv;
}
function tnV2Grade(p, actual) {
  if (!p || !TN_V2_KEYS.has(p.marketKey)) return null;
  const num = (x) => (typeof x === "number" ? Number.isFinite(x) : typeof x === "string" && x.trim() !== "" && Number.isFinite(Number(x))); if (!num(actual)) return null; /* spaces, a list or a true are no number */
  const a = Number(actual), ab = TN_V2_AB.has(p.marketKey); if (!Number.isInteger(a) || !num(p.line) || !(ab ? ["A", "B"] : ["OVER", "UNDER"]).includes(p.side)) return null; /* a bet that can not be read is not graded */
  if (p.side === "OVER" || p.side === "UNDER") return Math.abs(a - p.line) < 1e-9 ? "push" : (a > p.line) === (p.side === "OVER") ? "win" : "loss";
  const x = a + Number(p.line); if (Math.abs(x) < 1e-9) return "push"; return (x > 0) === (p.side === "A") ? "win" : "loss";
}
