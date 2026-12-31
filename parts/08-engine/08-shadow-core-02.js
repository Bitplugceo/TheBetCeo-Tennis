/* PART of index.html. */
function tnShadowCandidates(cal, C, cands) {
  const out = {};
  try { const X = Object.assign({}, tnV2X(), { form: tnForm.of(tnV2X().fixture) });
    const x5 = tnShadowServeCore(cal, X); if (x5) { x5.live = true; out.x5 = x5; }
    const q5 = tnShadowBridgeRating(cal, C, X); if (q5) { q5.live = true; out.q5 = q5; }
    if (typeof tnContextCandidates === "function") { const cc = tnContextCandidates(cal, C, Object.assign({}, cands, out));
      window.__tnContext = cc.__ctx || null; delete cc.__ctx; Object.assign(out, cc); }
  } catch (_e) { /* shadow recording never breaks a prediction */ }
  return out;
}
