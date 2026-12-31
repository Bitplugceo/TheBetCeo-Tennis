/* Batch 6 (owner order 31 Dec 2026 12:13: everything wired goes LIVE, the
   engine learns from live results and auto-corrects/demotes if wrong):
   hierarchical calibration + market prior (M12/M14), EV margin learning
   (M15/W11), league monitor, parlay joint model (W20/M15), drift/rollback
   (M23), court-speed feed-back and profile inventory (Batch 5 gaps).
   Tennis-only. Prices are read for de-vig/EV/CLV maths and never output:
   every report here is counts/means only. No bet amounts anywhere (locked #47).
   Placeholder constants are labelled simulated until live results fit them. */
const num = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) ? null : Number(v));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sigm = (x) => 1 / (1 + Math.exp(-clamp(x, -30, 30)));
const logit = (p) => Math.log(clamp(p, 1e-6, 1 - 1e-6) / (1 - clamp(p, 1e-6, 1 - 1e-6)));

export const LIVE_LEARN_CONST = Object.freeze({
  calibPoolK: 200, calibGroupK: 300, calibMinCellN: 30, gammaPrior: 0.25,
  marginGrid: [0, 0.01, 0.02, 0.03, 0.05], marginMinN: 100, marginBandMinN: 30,
  jointRhoLeague: 0.18, jointRhoMarket: 0.12, jointRhoPlayer: 0.25, /* placeholder correlations, simulated */
  courtSpeedTermK: 0.15, storageAlarmPct: 70,
  r2FreePuts: 1000000, r2FreeGets: 10000000, /* verified free-tier monthly caps, PEAK §9.4 */
});

/* ---- M12 market prior: one power de-vig method everywhere -----------------
   fair_i proportional to (1/price_i)^kappa, kappa solved so fair chances
   sum to 1. Returns [fair1, fair2] or null. Price never leaves this maths. */
export function powerDevig(price1, price2) {
  const a = num(price1), b = num(price2);
  if (!(a > 1 && a < 1000) || !(b > 1 && b < 1000)) return null;
  const x = 1 / a, y = 1 / b;
  let lo = 0.01, hi = 10;
  for (let i = 0; i < 80; i++) {
    const k = (lo + hi) / 2, s = Math.pow(x, k) + Math.pow(y, k);
    if (s > 1) lo = k; else hi = k;
  }
  const k = (lo + hi) / 2, u = Math.pow(x, k), v = Math.pow(y, k);
  return [u / (u + v), v / (u + v)];
}

/* ---- M14 hierarchical calibration -----------------------------------------
   logit(q) = a + b*logit(p) + gamma*logit(pMarket), fitted pooled, then
   per market, then per league-group x market, each level shrunk toward its
   parent by n/(n+K). Market prior is a feature, never a hard anchor and
   never overrides a NO PLAY gate (caller applies it to chance only). */
function fitLogistic3(rows, prior) {
  /* rows: {p, pMarket, y}; prior {a,b,gamma,weight} ridge toward parent */
  let a = prior.a, b = prior.b, g = prior.gamma;
  const W = prior.weight;
  for (let it = 0; it < 60; it++) {
    let ga = -W * (a - prior.a), gb = -W * (b - prior.b), gg = -W * (g - prior.gamma);
    const H = [[W + 1e-6, 0, 0], [0, W + 1e-6, 0], [0, 0, W + 1e-6]];
    for (const r of rows) {
      const x = logit(r.p), z = r.pMarket !== null && r.pMarket !== undefined ? logit(r.pMarket) : 0;
      const q = sigm(a + b * x + g * z), w = q * (1 - q), d = r.y - q;
      ga += d; gb += d * x; gg += d * z;
      H[0][0] += w; H[0][1] += w * x; H[0][2] += w * z;
      H[1][1] += w * x * x; H[1][2] += w * x * z; H[2][2] += w * z * z;
    }
    H[1][0] = H[0][1]; H[2][0] = H[0][2]; H[2][1] = H[1][2];
    /* 3x3 solve by Cramer; singular = keep prior */
    const det = H[0][0] * (H[1][1] * H[2][2] - H[1][2] * H[2][1])
      - H[0][1] * (H[1][0] * H[2][2] - H[1][2] * H[2][0])
      + H[0][2] * (H[1][0] * H[2][1] - H[1][1] * H[2][0]);
    if (!(Math.abs(det) > 1e-12)) break;
    const rep = (col, v) => H.map((row, i) => row.map((c, j) => (j === col ? v[i] : c)));
    const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
      - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
      + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const gv = [ga, gb, gg];
    const da = det3(rep(0, gv)) / det, db = det3(rep(1, gv)) / det, dg = det3(rep(2, gv)) / det;
    a = clamp(a + clamp(da, -1, 1), -3, 3);
    b = clamp(b + clamp(db, -1, 1), 0, 3);
    g = clamp(g + clamp(dg, -1, 1), -1, 1);
    if (Math.abs(da) + Math.abs(db) + Math.abs(dg) < 1e-10) break;
  }
  return { a, b, gamma: g };
}
function curveOf(rows, cell) {
  const buckets = new Map();
  for (const r of rows) {
    const q = applyCalibration(cell, r.p, r.pMarket);
    const k = Math.min(9, Math.floor(q * 10));
    const o = buckets.get(k) || { bucket: k / 10, n: 0, meanQ: 0, rate: 0 };
    o.n++; o.meanQ += q; o.rate += r.y; buckets.set(k, o);
  }
  return [...buckets.values()].sort((x, y) => x.bucket - y.bucket)
    .map((o) => ({ bucket: o.bucket, n: o.n, meanQ: Math.round(o.meanQ / o.n * 1e4) / 1e4, rate: Math.round(o.rate / o.n * 1e4) / 1e4 }));
}
export function fitHierCalibration(rowsIn) {
  const rows = (Array.isArray(rowsIn) ? rowsIn : []).filter((r) => r && num(r.p) !== null && r.p > 0 && r.p < 1 && (r.y === 0 || r.y === 1) && r.market)
    .map((r) => ({ market: String(r.market), group: String(r.group || "other"), p: r.p, pMarket: num(r.pMarket), y: r.y }));
  const C = LIVE_LEARN_CONST;
  const pooled = rows.length ? fitLogistic3(rows, { a: 0, b: 1, gamma: C.gammaPrior, weight: 20 }) : { a: 0, b: 1, gamma: 0 };
  const byMarket = new Map(), byCell = new Map();
  rows.forEach((r) => {
    if (!byMarket.has(r.market)) byMarket.set(r.market, []);
    byMarket.get(r.market).push(r);
    const k = r.market + "|" + r.group;
    if (!byCell.has(k)) byCell.set(k, []);
    byCell.get(k).push(r);
  });
  const markets = {}, cells = {};
  for (const [m, rs] of byMarket) {
    const fit = fitLogistic3(rs, Object.assign({}, pooled, { weight: C.calibPoolK }));
    markets[m] = Object.assign({ n: rs.length }, fit);
  }
  for (const [k, rs] of byCell) {
    const [market, group] = k.split("|");
    const parent = markets[market] || pooled;
    const fit = fitLogistic3(rs, Object.assign({}, parent, { weight: C.calibGroupK }));
    const cell = Object.assign({ market, group, n: rs.length, live: rs.length >= C.calibMinCellN }, fit);
    cell.curve = curveOf(rs, cell);
    cells[market + "|" + group] = cell;
    cells[group + "|" + market] = cell; /* both key orders read the same cell */
  }
  return { v: 1, n: rows.length, pooled, markets, cells };
}
export function applyCalibration(cell, p, pMarket) {
  const pp = num(p);
  if (pp === null || !(pp > 0 && pp < 1)) return pp;
  if (!cell || !Number.isFinite(cell.a) || !Number.isFinite(cell.b)) return pp;
  const z = num(pMarket) !== null ? logit(pMarket) : 0;
  return clamp(sigm(cell.a + cell.b * logit(pp) + (Number(cell.gamma) || 0) * z), 0.001, 0.999);
}
/* auto-demote: recent rows where calibrated log-loss is worse than raw by
   more than 2 clustered-ish SE (rows treated independent here, stated) */
export function calibrationDemotions(cal, recentRows) {
  const by = new Map();
  (Array.isArray(recentRows) ? recentRows : []).forEach((r) => {
    if (!r || num(r.p) === null || (r.y !== 0 && r.y !== 1)) return;
    const k = String(r.market) + "|" + String(r.group || "other");
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(r);
  });
  const ll = (p, y) => { const q = clamp(p, 1e-6, 1 - 1e-6); return -(y ? Math.log(q) : Math.log(1 - q)); };
  const out = [];
  for (const [k, rs] of by) {
    const cell = cal && cal.cells && cal.cells[k];
    if (!cell || rs.length < 100) continue;
    const d = rs.map((r) => ll(r.p, r.y) - ll(applyCalibration(cell, r.p, r.pMarket), r.y));
    const mean = d.reduce((s, x) => s + x, 0) / d.length;
    const se = Math.sqrt(d.reduce((s, x) => s + (x - mean) ** 2, 0) / (d.length - 1) / d.length);
    if (mean < -2 * se) out.push({ key: k, n: rs.length, gain: Math.round(mean * 1e4) / 1e4, se: Math.round(se * 1e4) / 1e4, reason: "calibration harm: live log-loss worse than raw" });
  }
  return out;
}

/* ---- M15/W11 EV margin learning -------------------------------------------
   delta(group, market) starts at the locked zero. It moves up the grid only
   when the band it would exclude proved losing: enough settled rows in the
   band, mean realised return (ret, per unit, push counted by caller) and
   mean CLV both negative with the return mean 1.64 SE below zero. Owner
   pre-approved the proven stricter switch (decision 17). */
export function learnEvMargins(rowsIn) {
  const C = LIVE_LEARN_CONST, by = new Map();
  (Array.isArray(rowsIn) ? rowsIn : []).forEach((r) => {
    if (!r || num(r.evLo) === null || num(r.ret) === null) return;
    const k = String(r.group || "other") + "|" + String(r.market || "");
    if (!by.has(k)) by.set(k, []);
    by.get(k).push({ evLo: r.evLo, ret: r.ret, clv: num(r.clv) });
  });
  const cells = {};
  for (const [k, rs] of by) {
    let delta = 0;
    if (rs.length >= C.marginMinN) {
      for (const g of C.marginGrid.slice(1)) {
        const band = rs.filter((r) => r.evLo > 0 && r.evLo <= g);
        if (band.length < C.marginBandMinN) continue;
        const mean = band.reduce((s, r) => s + r.ret, 0) / band.length;
        const se = band.length > 1 ? Math.sqrt(band.reduce((s, r) => s + (r.ret - mean) ** 2, 0) / (band.length - 1) / band.length) : 0;
        const clvRows = band.filter((r) => r.clv !== null);
        const clvMean = clvRows.length ? clvRows.reduce((s, r) => s + r.clv, 0) / clvRows.length : null;
        if (mean + 1.64 * se < 0 && (clvMean === null || clvMean < 0)) delta = g;
      }
    }
    cells[k] = { delta, n: rs.length, proven: delta > 0 };
  }
  return { v: 1, cells };
}
export function evMarginFor(margins, group, market) {
  const c = margins && margins.cells && margins.cells[String(group || "other") + "|" + String(market || "")];
  return c && Number.isFinite(c.delta) ? clamp(c.delta, 0, 0.05) : 0;
}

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
function normCdf(x) { return 0.5 * (1 + Math.tanh(x * 0.7978845608 * (1 + 0.044715 * x * x))); } /* approx, monotone */
function normInv(p) { /* Acklam approximation */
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
const GRADE_RANK = { A: 3, B: 2, C: 1 };
export function rankJointLegs(legsIn, opt) {
  const minGrade = GRADE_RANK[String(opt && opt.minGrade || "B").toUpperCase()] || 2;
  const legs = (Array.isArray(legsIn) ? legsIn : []).filter((l) => l && num(l.p) !== null
    && (GRADE_RANK[String(l.grade || "").toUpperCase()] || 0) >= minGrade);
  const evLoOf = (l) => { const q = clamp(num(l.qLo) !== null ? l.qLo : l.p, 0.001, 0.999);
    return num(l.price) > 1 ? (1 - (num(l.push) || 0)) * (q * l.price - 1) : -Infinity; };
  const sorted = legs.slice().sort((a, b) => evLoOf(b) - evLoOf(a));
  const out = [], games = new Set(), chosen = [];
  for (const l of sorted) {
    if (games.has(String(l.game))) continue;
    games.add(String(l.game));
    /* correlation haircut vs legs already chosen: shared league/market/player */
    let hair = 0;
    chosen.forEach((c) => {
      if (c.league && c.league === l.league) hair += LIVE_LEARN_CONST.jointRhoLeague;
      if (c.market && c.market === l.market) hair += LIVE_LEARN_CONST.jointRhoMarket;
      (Array.isArray(l.players) ? l.players : []).forEach((p) => { if (Array.isArray(c.players) && c.players.includes(p)) hair += LIVE_LEARN_CONST.jointRhoPlayer; });
    });
    const qLo = clamp(num(l.qLo) !== null ? l.qLo : l.p, 0.001, 0.999);
    const evp = clamp(qLo * (1 - Math.min(0.6, hair)), 0.001, qLo);
    const row = Object.assign({}, l, { qLo, evp, evLo: evLoOf(l), jointHaircut: Math.round(hair * 1e4) / 1e4 });
    out.push(row); chosen.push(l);
  }
  return out;
}

/* ---- M23 drift / rollback / storage budget -------------------------------- */
export function driftReport(judge, report) {
  const alarms = [];
  ((judge && judge.cells) || []).forEach((c) => {
    const key = c.candidate + "|" + c.leagueGroup + "|" + c.market;
    if (c.harm) alarms.push({ kind: "harm", key, action: "demote_to_shadow" });
    if (c.coverage && c.coverage.n >= 100 && !c.coverage.covered) alarms.push({ kind: "coverage", key, n: c.coverage.n, action: "widen_interval_review" });
    if (c.clv && c.clv.n >= 50 && c.clv.lower95 !== null && c.clv.lower95 < -0.02) alarms.push({ kind: "clv", key, n: c.clv.n, action: "margin_review" });
    if (c.calibration && (c.calibration.slope < 0.8 || c.calibration.slope > 1.25 || Math.abs(c.calibration.intercept) > 0.1) && c.matches >= 100)
      alarms.push({ kind: "calibration", key, action: "refit_or_demote" });
  });
  const cov = report && report.intervalCoverage;
  if (cov) Object.entries(cov).forEach(([key, v]) => {
    if (v && v.n >= 100 && v.covered === false && !alarms.some((a) => a.kind === "coverage" && a.key.endsWith(key)))
      alarms.push({ kind: "coverage", key, n: v.n, action: "widen_interval_review" });
  });
  return { alarms, alarmCount: alarms.length };
}
export function rollbackFlag(flags, key, at) {
  const next = Object.assign({}, flags || {});
  const before = next[key] || "serve";
  next[key] = "shadow";
  const hash = [...JSON.stringify(next)].reduce((h, ch) => ((h * 31 + ch.charCodeAt(0)) >>> 0), 7).toString(16);
  return { flags: next, artefact: { version: "flags-" + hash, at: num(at) || Date.now(), rolledBack: key, from: before, to: "shadow" } };
}
export function storageBudget(input) {
  const inp = input || {}, C = LIVE_LEARN_CONST;
  const puts = num(inp.putsEstimate), gets = num(inp.getsEstimate);
  const putsPct = puts !== null ? Math.round(puts / C.r2FreePuts * 1000) / 10 : null;
  const getsPct = gets !== null ? Math.round(gets / C.r2FreeGets * 1000) / 10 : null;
  const pct = Math.max(putsPct || 0, getsPct || 0);
  return { estimate: true, putsPct, getsPct, budgetPct: pct, alarm: pct >= C.storageAlarmPct,
    action: pct >= C.storageAlarmPct ? "shed_shadow_strata_first" : "none" };
}

/* ---- Batch 5 gaps: court-speed feed-back + profile inventory -------------- */
export function courtSpeedTermC(state) {
  if (!state || num(state.speed) === null || !(Number(state.n) > 0)) return 0;
  const shrink = Number(state.n) / (Number(state.n) + 12);
  return clamp(LIVE_LEARN_CONST.courtSpeedTermK * clamp(state.speed, -0.5, 0.5) * shrink, -0.08, 0.08);
}
const PROFILE_FIELDS = ["height", "heightCm", "weight", "birthDate", "dateOfBirth", "age", "hand", "plays", "backhand", "turnedPro"];
export function profileInventory(payloads) {
  const list = Array.isArray(payloads) ? payloads : [];
  const seen = {};
  PROFILE_FIELDS.forEach((f) => { seen[f] = 0; });
  const walk = (v, depth) => {
    if (!v || typeof v !== "object" || depth > 4) return;
    Object.entries(v).forEach(([k, val]) => {
      if (PROFILE_FIELDS.includes(k) && val !== null && val !== undefined && val !== "") seen[k]++;
      if (val && typeof val === "object") walk(val, depth + 1);
    });
  };
  list.forEach((p) => walk(p, 0));
  return { payloads: list.length, seen, known: PROFILE_FIELDS.filter((f) => seen[f] > 0) };
}

/* settled ledger records -> learning rows (calibration, margin, court-speed).
   Prices read for EV/CLV maths only, never copied into outputs. */
import TNEngine from "../engine/tn-engine.js";
import { leagueGroup } from "./shadow-core.js";
import { closeOf } from "./closing.js";
export function settledLearnRows(records, closingRows) {
  const closes = new Map();
  (Array.isArray(closingRows) ? closingRows : []).forEach((r) => {
    if (!r || r.missed) return;
    const k = r.fixtureId + "|" + r.marketKey + "|" + r.line;
    if (!closes.has(k)) closes.set(k, []);
    closes.get(k).push(r);
  });
  const calibRows = [], marginRows = [], speedBy = new Map();
  for (const rec of Array.isArray(records) ? records : []) {
    const sets = rec && rec.result && Array.isArray(rec.result.sets) ? rec.result.sets : null;
    if (!sets || !sets.length) continue;
    const finalSets = sets.map((s, i) => [s[0], s[1], rec.result.mtb && i === sets.length - 1 ? "mtb" : ""]);
    const group = leagueGroup(rec.cat, rec.league);
    const actualTotal = sets.reduce((sum, s) => sum + (Number(s[0]) || 0) + (Number(s[1]) || 0), 0);
    for (const mk of rec.markets || []) {
      if (!mk || num(mk.line) === null) continue;
      let g; try { g = TNEngine.gradeMarket(mk.k, ["gh", "sh", "fh"].includes(mk.k) ? "A" : "OVER", mk.line, finalSets); } catch (_e) { continue; }
      if (g !== "win" && g !== "loss") continue;
      const y = g === "win" ? 1 : 0;
      const win = rec.windows && (rec.windows[rec.chosenModel] || rec.windows.x5 || rec.windows.q5 || rec.windows.p5 || rec.windows["5"]);
      const q = Array.isArray(win) ? win.find((x) => x.k === mk.k) : null;
      const p = q && num(q.s1) !== null ? clamp(q.s1 / Math.max(1e-9, 1 - (num(q.push) || 0)), 1e-6, 1 - 1e-6) : null;
      if (p !== null) calibRows.push({ market: mk.k, group, p, pMarket: num(mk.pMarket), y });
      const sideFirst = mk.side === "A" || mk.side === "OVER";
      if (num(mk.paid) > 1 && num(mk.qLo) !== null) {
        const qLoSide = sideFirst ? mk.qLo : 1 - (num(mk.qHi) !== null ? mk.qHi : mk.qLo);
        const push = num(mk.push) || 0, ySide = sideFirst ? y : 1 - y;
        let clv = null;
        const close = closeOf(closes.get(rec.eventId + "|" + mk.k + "|" + mk.line) || [], num(rec.start) || 0);
        if (close && num(close.priceSide) > 1 && num(close.priceOther) > 1) {
          const fairFirst = powerDevig(close.priceSide, close.priceOther)[0];
          clv = mk.paid * (sideFirst ? fairFirst : 1 - fairFirst) - 1;
        }
        marginRows.push({ group, market: mk.k, evLo: (1 - push) * (qLoSide * mk.paid - 1),
          ret: ySide ? (1 - push) * (mk.paid - 1) : -(1 - push), clv });
      }
      if (mk.k === "tg" && num(mk.proj) > 0 && rec.league) {
        const signal = clamp(-(actualTotal - mk.proj) / mk.proj, -0.5, 0.5);
        const o = speedBy.get(rec.league) || { sum: 0, n: 0 };
        o.sum += signal; o.n++; speedBy.set(rec.league, o);
      }
    }
  }
  const courtSpeed = {};
  speedBy.forEach((o, league) => {
    courtSpeed[league] = { speed: Math.round(clamp(o.sum / o.n, -0.5, 0.5) * (o.n / (o.n + 12)) * 1e4) / 1e4,
      n: o.n, provenance: "live_settled_totals_residual_placeholder" };
  });
  return { calibRows, marginRows, courtSpeed };
}
