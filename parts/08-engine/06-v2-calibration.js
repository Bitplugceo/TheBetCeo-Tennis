/* PART of index.html. */
function tnV2BlendWeights() {
  const w = TN_V2.window, keys = [TN_V2_FIRST].concat(TN_V2_CANDIDATES.filter(([p]) => !["b", "v", "t", "l", "y", "z"].includes(p)).map(([p]) => p + w)), eta = 0.5;
  const W = Object.fromEntries(keys.map((k) => [k, 1 / keys.length])), seen = Object.fromEntries(keys.map((k) => [k, 0])); let n = 0;
  tnV2SettledCases().forEach((c) => {
    const ks = keys.filter((k) => c.probs[k] !== undefined); if (ks.length < 2) return;
    const pk = Object.fromEntries(ks.map((k) => [k, c.y ? c.probs[k] : 1 - c.probs[k]])), mass = ks.reduce((s, k) => s + W[k], 0), mix = ks.reduce((s, k) => s + W[k] * pk[k], 0) / mass;
    ks.forEach((k) => { W[k] *= Math.exp(Math.min(50, eta * pk[k] / mix)); /* a jump that has no end is none */ }); const m2 = ks.reduce((s, k) => s + W[k], 0); ks.forEach((k) => { W[k] *= mass / m2; seen[k]++; }); n++;
  });
  /* each model is held back by its own number of matches */
  const out = {}; keys.forEach((k) => { const lam = seen[k] / (seen[k] + TN_V2.blendShrinkN); out[k] = lam * W[k] + (1 - lam) / keys.length; }); const sum = keys.reduce((s, k) => s + out[k], 0); keys.forEach((k) => { out[k] /= sum; });
  return { w: out, n };
}
function tnV2FitPlatt(rows) {
  let a = 0, b = 1;
  for (let it = 0; it < 50; it++) {
    let ga = 0, gb = 0, haa = 1e-6, hab = 0, hbb = 1e-6;
    rows.forEach(([x, y]) => { const p = TNEngine.util.sigm(a + b * x), w = p * (1 - p); ga += y - p; gb += (y - p) * x; haa += w; hab += w * x; hbb += w * x * x; });
    const det = haa * hbb - hab * hab; if (!(det > 1e-12)) break;
    const da = (hbb * ga - hab * gb) / det, db = (haa * gb - hab * ga) / det; a += da; b += db; if (Math.abs(da) + Math.abs(db) < 1e-9) break;
  }
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const B = Math.min(3, Math.max(0, b)); if (B === b && Math.abs(a) <= 3) return { a, b };
  /* a few matches that fall apart by chance would make 51% a certainty: the slope stays between 0 and 3, the shift within 3 */
  a = 0; for (let it = 0; it < 100; it++) { let g = 0, h = 1e-6; rows.forEach(([x, y]) => { const p = TNEngine.util.sigm(a + B * x); g += y - p; h += p * (1 - p); }); const d = Math.max(-1, Math.min(1, g / h)); a = Math.max(-3, Math.min(3, a + d)); if (Math.abs(d) < 1e-9) break; }
  return { a, b: B };
}
function tnV2Calibration(useKey) {
  const key = useKey || TN_V2_FIRST, by = {}, report = {}, use = {};
  tnV2SettledCases().forEach((c) => { if (c.probs[key] === undefined) return; (by[c.k] = by[c.k] || []).push([logit(c.probs[key]), c.y]); });
  TN_V2_MARKETS.forEach((m) => {
    const R = by[m.k] || [], n = R.length, r = { n, gain: null, se: null, passes: false }; report[m.k] = r; if (n < TN_V2.calibMinN) return;
    const cut = Math.floor(n * 0.7), fit = tnV2FitPlatt(R.slice(0, cut)); if (!fit) return;
    const ll = (p, y) => -(y ? Math.log(p) : Math.log(1 - p)), d = R.slice(cut).map(([x, y]) => ll(TNEngine.util.sigm(x), y) - ll(Math.min(1 - 1e-9, Math.max(1e-9, TNEngine.util.sigm(fit.a + fit.b * x))), y));
    const k = d.length, mean = d.reduce((s, x) => s + x, 0) / k, se = k > 1 ? Math.sqrt(d.reduce((s, x) => s + (x - mean) * (x - mean), 0) / (k - 1) / k) : null;
    Object.assign(r, { gain: mean, se, test: k, passes: se !== null && mean > 2 * se });
    if (r.passes) { const all = tnV2FitPlatt(R); if (all) { use[m.k] = Object.assign({ n }, all); Object.assign(r, all); } else r.passes = false; }
  });
  /* Design: until a market has its own proof, chances above 70% are pulled back by what the replayed past matches have shown (bendOf in tools/scoreboard.mjs). Once the honest win chance is
     live it does this itself, and nothing is taken off twice */
  const H = tnForm.honest(), F = !(H && H.state === "LIVE") && key === TN_V2_FIRST && tnForm.state.file && tnForm.state.file.past, t = F ? Number(F.bend) : 0;
  if (t >= 0.7 && t <= 1.2) TN_V2_MARKETS.forEach((m) => { if (!use[m.k]) { use[m.k] = { a: 0, b: 1, t, n: F.games, past: true }; report[m.k].bend = t; } });
  return { key, use, report };
}
const TN_COIN_LL = Math.LN2;
function tnV2UnderdogLean() {
  const picks = { n: 0, dog: 0, won: 0, lost: 0, push: 0, dogWon: 0, dogLost: 0, dogPush: 0 }, mdl = [];
  tnV2LedgerLoad().forEach((rec) => (rec.markets || []).forEach((mk) => {
    if (!TN_V2_AB.has(mk.k) || !Number.isFinite(Number(mk.line)) || Number(mk.line) === 0) return;
    const sets = rec.result && rec.result.sets ? rec.result.sets.map((x, i) => [x[0], x[1], rec.result.mtb && i === rec.result.sets.length - 1 ? "mtb" : ""]) : null;
    let res = null; if (sets) { try { res = TNEngine.gradeMarket(mk.k, "A", mk.line, sets); } catch (_e) { res = null; } }
    if (mk.pick && mk.pick !== "NO PLAY" && (mk.side === "A" || mk.side === "B")) {
      const dog = (mk.side === "A") === (Number(mk.line) > 0); picks.n++; if (dog) picks.dog++;
      if (res) { const g = res === "push" ? "push" : (res === "win") === (mk.side === "A") ? "won" : "lost"; picks[g]++; if (dog && g === "won") picks.dogWon++; if (dog && g === "lost") picks.dogLost++; if (dog && g === "push") picks.dogPush++; }
    }
    if (res && res !== "push" && Number.isFinite(mk.s1)) { const y = res === "win" ? 1 : 0, p = mk.s1 / Math.max(1e-9, 1 - (mk.push || 0)); mdl.push([p, y]); }
  }));
  const ll = (L) => (L.length ? TNEngine.metrics.logLoss(L.map((x) => x[0]), L.map((x) => x[1])) : null);
  return Object.assign(picks, { lines: mdl.length, modelLogLoss: ll(mdl) });
}
function tnV2Paired(key) {
  const TN_V2_PASS_Z = 2.77;
  const g = TN_V2_FIRST, diffs = [], per = new Map(); let llG = 0, llC = 0;
  tnV2LedgerLoad().forEach((rec) => {
    if (!rec.result || !rec.result.sets || !rec.windows || !rec.windows[g] || !rec.windows[key]) return;
    const sets = rec.result.sets.map((x, i) => [x[0], x[1], rec.result.mtb && i === rec.result.sets.length - 1 ? "mtb" : ""]);
    rec.windows[key].forEach((qc) => {
      const qg = rec.windows[g].find((x) => x.k === qc.k), mk = (rec.markets || []).find((x) => x.k === qc.k);
      if (!qg || !mk || ![qc.s1, qg.s1, mk.line].every((v) => typeof v === "number" && Number.isFinite(v))) return;
      let res; try { res = TNEngine.gradeMarket(qc.k, TN_V2_AB.has(qc.k) ? "A" : "OVER", mk.line, sets); } catch (_e) { return; } if (res === "push") return;
      const y = res === "win" ? 1 : 0, ll = (q) => { const p = Math.min(1 - 1e-6, Math.max(1e-6, q.s1 / Math.max(1e-9, 1 - (q.push || 0)))); return -(y ? Math.log(p) : Math.log(1 - p)); };
      const a = ll(qg), c = ll(qc); llG += a; llC += c; diffs.push(a - c);
      const q = per.get(rec.eventId) || [0, 0]; q[0] += a - c; q[1] += 1; per.set(rec.eventId, q);
    });
  });
  const n = diffs.length, mean = n ? diffs.reduce((s, x) => s + x, 0) / n : 0, G = per.size;
  const se = G > 1 ? Math.sqrt([...per.values()].reduce((s, [sum, m]) => s + (sum - m * mean) ** 2, 0) * G / (G - 1)) / n : null;
  return { key, n, matches: G, llG: n ? llG / n : null, llC: n ? llC / n : null, gain: mean, se, passes: n >= TN_V2.windowMinN && se !== null && mean > TN_V2_PASS_Z * se };
}
