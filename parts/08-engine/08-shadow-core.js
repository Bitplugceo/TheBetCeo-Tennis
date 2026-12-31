/* PART of index.html. */
/* Batch 4 shadow candidates (owner decisions 10, 11, 12, 21 of 31 Dec 2026):
   x5 = serve/return point core, q5 = cross-level bridge + repaired ratings.
   SHADOW ONLY: they are recorded in byWindow/ledger/evidence for the promotion
   judge and are in no selection, blend or learner list, so they cannot serve
   until a cell passes the proof bar. Tennis-only. Mirrors worker/shadow-core.js
   constants (placeholder, simulated until shadow fits them). */
const TN_SHADOW = Object.freeze({ serveK: 400, bridgeStep: -0.18, bridgeVarPerStep: 0.06, debutVarCap: 0.25, surfaceVarFloor: 0.02, fileAgeVarPerDay: 0.002 });
function tnServeCoreAgg(list, S, base) {
  const k = TN_SHADOW.serveK, logit = TNEngine.util.logit;
  const agg = { matches: 0, svW: 0, svP: 0, rtW: 0, rtP: 0, fsIn: 0, fsTot: 0, fsW: 0, fsP: 0, ssW: 0, ssP: 0, oppReturnDev: 0, oppServeDev: 0 };
  let oppW = 0;
  (list || []).slice(0, 5).forEach((v) => {
    if (!v || typeof v.home !== "boolean") return;
    const id = String((v.m && v.m.id) || "").replace(/^sr:match:/, ""), r = S && S.rows && S.rows[id];
    const x = r && (v.home ? r.h : r.a), o = r && (v.home ? r.a : r.h);
    if (!x || ![x[0], x[1], x[2], x[3]].every((y) => Number.isSafeInteger(y) && y >= 0) || !(x[1] > 0 && x[3] > 0) || x[0] > x[1] || x[2] > x[3]) return;
    agg.matches++; agg.svW += x[0]; agg.svP += x[1]; agg.rtW += x[2]; agg.rtP += x[3];
    if ([x[4], x[5], x[6], x[7], x[8], x[9]].every((y) => Number.isSafeInteger(y) && y >= 0) && x[4] <= x[5] && x[6] <= x[7] && x[8] <= x[9]) {
      agg.fsIn += x[4]; agg.fsTot += x[5]; agg.fsW += x[6]; agg.fsP += x[7]; agg.ssW += x[8]; agg.ssP += x[9];
    }
    if (o && o[1] > 0 && o[3] > 0 && o[0] <= o[1] && o[2] <= o[3]) { /* opponent adjustment from the other side of the same box */
      const w = Math.min(o[1], o[3]); oppW += w;
      agg.oppReturnDev += w * (logit((o[2] + k * (1 - base)) / (o[3] + k)) - logit(1 - base));
      agg.oppServeDev += w * (logit((o[0] + k * base) / (o[1] + k)) - logit(base));
    }
  });
  if (oppW > 0) { agg.oppReturnDev /= oppW; agg.oppServeDev /= oppW; }
  return agg.matches ? agg : null;
}
function tnShadowServeCore(cal, X) {
  const S = X.serve; if (!S || !S.rows || !cal || !Number.isFinite(cal.c)) return null;
  const base = TNEngine.pointFromHold(TNEngine.util.sigm(cal.c)), k = TN_SHADOW.serveK;
  const H = X.hist || {}, a = tnServeCoreAgg(H.A, S, base), b = tnServeCoreAgg(H.B, S, base);
  if (!a || !b || a.matches < 3 || b.matches < 3) return null;
  const logit = TNEngine.util.logit, sigm = TNEngine.util.sigm, clamp = TNEngine.util.clamp;
  const side = (g) => {
    const shrunk = (w, p, prior) => (w + k * prior) / (p + k);
    let pServe = shrunk(g.svW, g.svP, base), split = false;
    if (g.fsTot >= 50 && g.fsP > 0 && g.ssP > 0) {
      pServe = 0.5 * pServe + 0.5 * (shrunk(g.fsIn, g.fsTot, 0.6) * shrunk(g.fsW, g.fsP, Math.min(0.95, base + 0.12))
        + (1 - shrunk(g.fsIn, g.fsTot, 0.6)) * shrunk(g.ssW, g.ssP, Math.max(0.05, base - 0.14)));
      split = true;
    }
    return { serveDev: logit(clamp(pServe, 0.05, 0.97)) - logit(base) + (g.svP / (g.svP + k)) * g.oppReturnDev,
      returnDev: logit(clamp(shrunk(g.rtW, g.rtP, 1 - base), 0.03, 0.95)) - logit(1 - base) + (g.rtP / (g.rtP + k)) * g.oppServeDev,
      pts: Math.min(g.svP, g.rtP), split };
  };
  const A = side(a), B = side(b), mu = logit(base);
  const pA = sigm(mu + A.serveDev - B.returnDev), pB = sigm(mu + B.serveDev - A.returnDev);
  if (!(pA > 0.2 && pA < 0.97 && pB > 0.2 && pB < 0.97)) return null;
  const lA = logit(TNEngine.holdProb(pA)), lB = logit(TNEngine.holdProb(pB));
  const varL = (p, pts) => { const e = 1e-4, d = (logit(TNEngine.holdProb(p + e)) - logit(TNEngine.holdProb(p - e))) / (2 * e);
    return d * d * p * (1 - p) / (pts + k); };
  const pts = Math.min(A.pts, B.pts);
  return { c: (lA + lB) / 2, d: (lA - lB) / 2, sigR: clamp(Math.sqrt(varL(pA, A.pts) + varL(pB, B.pts)) / 2, 0.03, 1.2),
    n: [a.matches, b.matches], nEff: Math.round(pts * k / (pts + k)), pts: { pA, pB }, shadow: true,
    src: `LIVE serve/return core, last 5 (${a.matches} / ${b.matches} matches with statistics)` };
}
function tnShadowBridgeRating(cal, C, X) {
  /* q5: repaired ratings — no 4-day cliff, debut variance capped, surface variance
     floored; a player with no rating gets a bridge prior from their last-5 share
     (cross-level evidence, level-shifted, wide variance) instead of a family switch. */
  const R = TNFormula.RATING, now = X.now || Date.now();
  const F = tnForm.of(X.fixture);
  const ground = X.serve && X.serve.ground, text = ground ? ground.g || ground.main || "" : "";
  const k = TNFormula.groundKind(TNFormula.surfaceKey(text));
  const shareM = (list) => { const s = TNFormula.share(X, list, 5); return s.n ? { m: TNEngine.util.logit(s.s) * 0.7 + TN_SHADOW.bridgeStep, v: 0.16, n: s.n } : null; };
  const H = X.histFull || X.hist || {};
  const player = (packed, list) => {
    const p = packed ? TNFormula.openPlayer(packed) : null;
    if (p) return { p, bridged: false };
    const br = shareM(list); if (!br) return null;
    return { p: { m: br.m, v: br.v, at: now / 1000, n: br.n, c: 0, cv: 0.02, s: [0, 0, 0, 0], sv: [0, 0, 0, 0], sat: [now / 1000, now / 1000, now / 1000, now / 1000] }, bridged: true };
  };
  const A = player(F && F.A, H.A), B = player(F && F.B, H.B);
  if (!A || !B || !C || (C.gender !== "men" && C.gender !== "women")) return null;
  const sex = C.gender === "women" ? 2 : 1;
  const base = F && F.base ? TNFormula.baseKeys(sex, C.cat, k, /indoor/i.test(text)).map((q) => F.base[q]).find((v) => Number.isFinite(v)) : undefined;
  const c0 = base !== undefined ? base : cal && Number.isFinite(cal.c) ? cal.c : null;
  if (c0 === null) return null;
  const t = (X.fixture && Number(X.fixture.start) > 0 ? Number(X.fixture.start) : now) / 1000, YEAR = 86400 * 365;
  const agedV = (p) => Math.min(p.v, TN_SHADOW.debutVarCap) + R.grow * Math.max(0, t - p.at) / YEAR
    + Math.max(TN_SHADOW.surfaceVarFloor, p.sv[k] + R.surfGrow * Math.max(0, t - p.sat[k]) / YEAR);
  const fileAgeDays = F && Number(F.at) > 0 ? Math.max(0, (now - Number(F.at)) / 864e5) : 0;
  const v = agedV(A.p) + agedV(B.p) + TN_SHADOW.fileAgeVarPerDay * Math.max(0, fileAgeDays - 1);
  const c = TNFormula.level(c0 + A.p.c + B.p.c);
  const x = A.p.m + A.p.s[k] - B.p.m - B.p.s[k];
  const d = TNEngine.gapForShareLogit(c, x);
  const sigR = TNEngine.util.clamp(Math.sqrt(v + (sex === 2 ? R.tauW : R.tau)) / Math.max(0.2, TNEngine.shareSlope(c, d)), 0.03, 1.5);
  return { c, d, sigR, n: [A.p.n, B.p.n], nEff: Math.min(A.p.n, B.p.n), shadow: true,
    src: `LIVE bridge/repaired ratings (${A.p.n} / ${B.p.n} matches${A.bridged || B.bridged ? ", bridge prior" : ""})` };
}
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
