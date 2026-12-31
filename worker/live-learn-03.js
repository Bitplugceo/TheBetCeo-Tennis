/* Split part 3 of 5 of worker/live-learn.js (maximum-split pilot; behaviour unchanged). */
import { leagueGroup } from "./shadow-core.js";
import { LIVE_LEARN_CONST, clamp, num } from "./live-learn-01.js";

/* ---- league monitor: trust + cell harm wired to live flags ----------------
   Paused league holds, probation plays flagged, harmed cell pauses that
   cell. Permanent kill is never automatic: owner word only (decision 21). */
export function leagueMonitor(trustState, judgeCells) {
  const leagues = {}, cells = {};
  const src = (trustState && trustState.leagues) || {};
  for (const [lg, st] of Object.entries(src)) {
    const state = st && st.state || "new";
    leagues[lg] = { state, action: state === "paused" ? "hold" : state === "probation" ? "probation" : "play" };
  }
  (Array.isArray(judgeCells) ? judgeCells : []).forEach((c) => {
    if (c && c.harm) cells[c.candidate + "|" + c.leagueGroup + "|" + c.market] = "paused";
  });
  return { leagues, cells, permanentKill: "owner_word_only" };
}

/* ---- W20/M15 parlay joint model -------------------------------------------
   Correlated Gaussian copula: shared league/market/player factors
   (placeholder rhos, simulated). Joint chance and lower-bound joint EV are
   internal selection maths only — never shown (locked: no joint chance,
   price or return on the slip). One leg per game. */
export function normCdf(x) { return 0.5 * (1 + Math.tanh(x * 0.7978845608 * (1 + 0.044715 * x * x))); } /* approx, monotone */
export function normInv(p) { /* Acklam approximation */
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239e0];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838e0, -2.549732539343734e0, 4.374664141464968e0, 2.938163982698783e0];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996e0, 3.754408661907416e0];
  const plow = 0.02425, q = clamp(p, 1e-9, 1 - 1e-9);
  if (q < plow) { const r = Math.sqrt(-2 * Math.log(q)); return (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1); }
  if (q > 1 - plow) return -normInv(1 - q);
  const r = q - 0.5, s = r * r;
  return (((((a[0] * s + a[1]) * s + a[2]) * s + a[3]) * s + a[4]) * s + a[5]) * r / (((((b[0] * s + b[1]) * s + b[2]) * s + b[3]) * s + b[4]) * s + 1);
}
export function jointSlip(legsIn, opt) {
  const legs = (Array.isArray(legsIn) ? legsIn : []).filter((l) => l && num(l.p) !== null && l.p > 0 && l.p < 1);
  if (!legs.length) return { joint: null, jointLo: null, evLo: null, legs: 0 };
  const draws = Math.max(200, Math.min(20000, Math.round(num(opt && opt.draws) || 4000)));
  let s = (Math.round(num(opt && opt.seed) || 7) >>> 0) || 7;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return (s + 0.5) / 2147483648; };
  const gauss = () => normInv(rnd());
  const C = LIVE_LEARN_CONST;
  const factors = new Map();
  const factorOf = (kind, key) => kind + "|" + key;
  legs.forEach((l) => {
    [factorOf("league", l.league || ""), factorOf("market", l.market || "")].forEach((f) => { if (!factors.has(f)) factors.set(f, 0); });
    (Array.isArray(l.players) ? l.players : []).forEach((p) => { const f = factorOf("player", p); if (!factors.has(f)) factors.set(f, 0); });
  });
  const rhoOf = (l) => {
    const parts = [[C.jointRhoLeague, factorOf("league", l.league || "")], [C.jointRhoMarket, factorOf("market", l.market || "")]];
    (Array.isArray(l.players) ? l.players : []).forEach((p) => parts.push([C.jointRhoPlayer, factorOf("player", p)]));
    const tot = parts.reduce((sum, [r]) => sum + r, 0);
    return { parts, own: Math.sqrt(Math.max(0.05, 1 - tot)) };
  };
  const run = (getP) => {
    let wins = 0;
    for (let i = 0; i < draws; i++) {
      factors.forEach((_v, k) => factors.set(k, gauss()));
      let all = true;
      for (const l of legs) {
        const { parts, own } = rhoOf(l);
        let z = own * gauss();
        parts.forEach(([r, f]) => { z += Math.sqrt(r) * factors.get(f); });
        const push = num(l.push) || 0;
        if (!(normCdf(z) < getP(l) * (1 - push) + push)) { /* push counts as not-lost for joint win-or-push */ }
        if (!(normCdf(z) < getP(l))) { all = false; break; }
      }
      if (all) wins++;
    }
    return wins / draws;
  };
  const joint = run((l) => l.p);
  const jointLo = run((l) => clamp(num(l.qLo) !== null ? l.qLo : l.p, 0.001, 0.999));
  const priceProd = legs.every((l) => num(l.price) > 1) ? legs.reduce((prod, l) => prod * l.price, 1) : null;
  const pushProd = legs.reduce((prod, l) => prod * (1 - (num(l.push) || 0)), 1);
  return { joint, jointLo, evLo: priceProd ? pushProd * (jointLo / Math.max(1e-9, pushProd) * priceProd - 1) : null,
    legs: legs.length, draws, placeholderRho: true };
}
export const GRADE_RANK = { A: 3, B: 2, C: 1 };
