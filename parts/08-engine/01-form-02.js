/* PART of index.html. */
function tnV2ReadInputs() {
  const out = {};
  TN_V2_MARKETS.forEach((m) => {
    const line = m.line ? tnV2Num(m.line, TN_V2_AB.has(m.k)) : null;
    out[m.k] = { line, meta: (AppState.lineMeta || {})[m.k] || null };
  });
  return out;
}
function tnV2Confidence(C) {
  const H = AppState.histFull || AppState.hist || {}, nA = (H.A || []).length, nB = (H.B || []).length;
  let level = "Medium";
  if (nA < 4 || nB < 4) level = "Very low";
  else if (nA < TN_V2.lowConfMatches || nB < TN_V2.lowConfMatches || C.n < 100) level = "Low";
  return { level };
}
function tnV2ApplyCalib(r, cb) {
  const pr = r.model; if (!pr || !cb) return r; const nv = 1 - pr.push; if (!(nv > 0)) return r;
  const p = Math.min(1 - 1e-6, Math.max(1e-6, pr.s1 / nv)), x = cb.a + cb.b * logit(p), top = logit(0.7), q = TNEngine.util.sigm(cb.t && Math.abs(x) > top ? Math.sign(x) * (top + cb.t * (Math.abs(x) - top)) : x);
  if (cb.past && Math.abs(q - p) < 1e-9) return r;
  r.calibrated = { from: p, to: q, n: cb.n, past: !!cb.past }; r.model = { s1: q * nv, s2: (1 - q) * nv, push: pr.push }; r.modelNoPush = { s1: q, s2: 1 - q };
  if (r.edge) {
    const side = (e, pm) => Object.assign({}, e, { pModel: pm, diff: pm - 0.5 });
    const e1 = side(r.edge.s1, q), e2 = side(r.edge.s2, 1 - q); r.edge = { s1: e1, s2: e2, best: q >= 0.5 ? e1 : e2 };
  }
  return r;
}
/* Design: a grade is the win chance of the pick at the played line, the same cuts in every engine */
const TN_GRADE_CUTS = Object.freeze({ A: 0.65, B: 0.58 });
function tnGradeOf(p) { return p >= TN_GRADE_CUTS.A ? "A" : p >= TN_GRADE_CUTS.B ? "B" : "C"; }
