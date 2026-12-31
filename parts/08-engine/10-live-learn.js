/* PART of index.html. */
/* Batch 6 (owner order 31 Dec 2026 12:13: everything wired goes LIVE, the
   engine learns and auto-corrects/demotes if wrong). Page mirror of
   worker/live-learn.js: hierarchical calibration + market prior, EV margin,
   parlay joint ranking, court-speed feed-back, profile inventory.
   Tennis-only. Prices are read for de-vig/EV maths and never shown; the
   market prior never overrides a NO PLAY gate. Placeholder constants are
   labelled simulated until live results fit them. */
function tnPowerDevig(price1, price2) {
  const a = Number(price1), b = Number(price2);
  if (!(a > 1 && a < 1000) || !(b > 1 && b < 1000)) return null;
  const x = 1 / a, y = 1 / b; let lo = 0.01, hi = 10;
  for (let i = 0; i < 80; i++) { const k = (lo + hi) / 2; if (Math.pow(x, k) + Math.pow(y, k) > 1) lo = k; else hi = k; }
  const k = (lo + hi) / 2, u = Math.pow(x, k), v = Math.pow(y, k);
  return [u / (u + v), v / (u + v)];
}
/* de-vigged fair chance of side 1 at the row's listed line, from the book
   stash already read. Null when no two-sided listed price: unknown, not 50%. */
function tnMarketPrior(row) {
  try {
    const raw = window.__bbSportyRaw, f = AppState.fixture;
    if (!raw || !f || String(raw.eventId) !== String(f.eventId) || !row) return null;
    const line = row.midLine !== undefined && Number.isFinite(Number(row.midLine)) ? Number(row.midLine) : Number(row.line);
    const L = (raw.sbAll || []).find((x) => x && x.tnKey === row.marketKey && !x.suspended && Number(x.line) === line);
    if (!L || !L.s1 || !L.s2) return null;
    const dv = tnPowerDevig(Number(L.s1.paid), Number(L.s2.paid));
    return dv ? dv[0] : null;
  } catch (_e) { return null; }
}
function tnFitLogistic3(rows, prior) {
  let a = prior.a, b = prior.b, g = prior.gamma; const W = prior.weight;
  const sigm = (x) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, x))));
  for (let it = 0; it < 60; it++) {
    let ga = -W * (a - prior.a), gb = -W * (b - prior.b), gg = -W * (g - prior.gamma);
    const H = [[W + 1e-6, 0, 0], [0, W + 1e-6, 0], [0, 0, W + 1e-6]];
    rows.forEach((r) => {
      const x = logit(r.p), z = r.pMarket !== null && r.pMarket !== undefined ? logit(r.pMarket) : 0;
      const q = sigm(a + b * x + g * z), w = q * (1 - q), d = r.y - q;
      ga += d; gb += d * x; gg += d * z;
      H[0][0] += w; H[0][1] += w * x; H[0][2] += w * z; H[1][1] += w * x * x; H[1][2] += w * x * z; H[2][2] += w * z * z;
    });
    H[1][0] = H[0][1]; H[2][0] = H[0][2]; H[2][1] = H[1][2];
    const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const det = det3(H); if (!(Math.abs(det) > 1e-12)) break;
    const rep = (col, v) => H.map((row, i) => row.map((c, j) => (j === col ? v[i] : c)));
    const gv = [ga, gb, gg];
    const da = det3(rep(0, gv)) / det, db = det3(rep(1, gv)) / det, dg = det3(rep(2, gv)) / det;
    a = Math.max(-3, Math.min(3, a + Math.max(-1, Math.min(1, da))));
    b = Math.max(0, Math.min(3, b + Math.max(-1, Math.min(1, db))));
    g = Math.max(-1, Math.min(1, g + Math.max(-1, Math.min(1, dg))));
    if (Math.abs(da) + Math.abs(db) + Math.abs(dg) < 1e-10) break;
  }
  return { a, b, gamma: g };
}
/* hierarchical calibration fitted live from settled ledger cases: pooled ->
   market -> league-group x market, shrunk n/(n+K). Cached per ledger state. */
let tnHierCalibCache = { raw: null, use: null, out: null };
function tnHierCalibration(useKey) {
  let raw = null; try { raw = localStorage.getItem(TN_V2_LEDGER_KEY); } catch (_e) {}
  if (tnHierCalibCache.raw === raw && tnHierCalibCache.use === useKey && tnHierCalibCache.out) return tnHierCalibCache.out;
  const rows = [];
  tnV2SettledCases().forEach((c) => {
    const p = c.probs[useKey] !== undefined ? c.probs[useKey] : c.probs[TN_V2_FIRST] !== undefined ? c.probs[TN_V2_FIRST] : c.probs["5"];
    if (!(p > 0 && p < 1)) return;
    rows.push({ market: c.k, group: typeof tnLeagueGroup === "function" ? tnLeagueGroup(c.rec.cat, c.rec.league) : "other",
      p, pMarket: c.mk && Number(c.mk.pMarket) > 0 && Number(c.mk.pMarket) < 1 ? Number(c.mk.pMarket) : null, y: c.y });
  });
  const pooled = rows.length ? tnFitLogistic3(rows, { a: 0, b: 1, gamma: 0.25, weight: 20 }) : { a: 0, b: 1, gamma: 0 };
  const byMarket = {}, byCell = {};
  rows.forEach((r) => { (byMarket[r.market] = byMarket[r.market] || []).push(r);
    const k = r.market + "|" + r.group; (byCell[k] = byCell[k] || []).push(r); });
  const markets = {}, cells = {};
  Object.entries(byMarket).forEach(([m, rs]) => { markets[m] = Object.assign({ n: rs.length }, tnFitLogistic3(rs, Object.assign({}, pooled, { weight: 200 }))); });
  Object.entries(byCell).forEach(([k, rs]) => {
    const market = k.split("|")[0];
    cells[k] = Object.assign({ n: rs.length, live: rs.length >= 30 }, tnFitLogistic3(rs, Object.assign({}, markets[market] || pooled, { weight: 300 })));
  });
  const out = { n: rows.length, pooled, markets, cells };
  tnHierCalibCache = { raw, use: useKey, out };
  return out;
}
function tnApplyCalibCell(cell, p, pMarket) {
  if (!cell || !(p > 0 && p < 1)) return p;
  const z = pMarket !== null && pMarket !== undefined && pMarket > 0 && pMarket < 1 ? logit(pMarket) : 0;
  return Math.max(0.001, Math.min(0.999, 1 / (1 + Math.exp(-(cell.a + cell.b * logit(p) + (Number(cell.gamma) || 0) * z)))));
}
/* LIVE calibration replaces the honest/Platt flip for markets with a proven
   cell (n>=30 settled): chance, interval ends and grade recompute from q.
   NO PLAY rows keep their reason; the prior never resurrects a pick. */
function tnApplyLiveCalibration(rows, group, useKey) {
  const cal = tnHierCalibration(useKey);
  (rows || []).forEach((row) => {
    if (!row || !row.side || !(row.pSide > 0 && row.pSide < 1)) return;
    row.pMarket = tnMarketPrior(row);
    const cell = cal.cells[row.marketKey + "|" + group] || (cal.markets[row.marketKey] && cal.markets[row.marketKey].n >= 100 ? cal.markets[row.marketKey] : null);
    if (!cell || !(cell.n >= 30)) return;
    const first = row.side === "OVER" || row.side === "A";
    const of = (p) => (first ? p : 1 - p);
    const q1 = tnApplyCalibCell(cell, of(row.pSide), row.pMarket);
    const q = first ? q1 : 1 - q1;
    if (row.qLo > 0 && row.qHi > 0) {
      const eLo = tnApplyCalibCell(cell, of(row.qLo), row.pMarket), eHi = tnApplyCalibCell(cell, of(row.qHi), row.pMarket);
      const a = first ? eLo : 1 - eLo, b = first ? eHi : 1 - eHi;
      row.qLo = Math.max(0.001, Math.min(q, a, b)); row.qHi = Math.min(0.999, Math.max(q, a, b));
    }
    row.pRawLive = row.pSide; row.pSide = q; row.calibLive = { n: cell.n, group };
    if (row.pick !== "NO PLAY") row.grade = tnGradeOf(row.qLo > 0 ? row.qLo : q);
    row.reason = String(row.reason || "") + ` Calibrated live on ${cell.n} settled predictions.`;
  });
  return rows;
}
/* EV margin learned live from settled ledger rows that carried a price:
   starts at locked zero, moves only on the proven band rule (worker mirror). */
let tnMarginCache = { raw: null, out: null };
function tnEvMargins() {
  let raw = null; try { raw = localStorage.getItem(TN_V2_LEDGER_KEY); } catch (_e) {}
  if (tnMarginCache.raw === raw && tnMarginCache.out) return tnMarginCache.out;
  const by = {};
  tnV2SettledCases().forEach((c) => {
    const mk = c.mk; if (!mk || !(Number(mk.paid) > 1) || !(Number(mk.qLo) > 0)) return;
    const sideFirst = mk.side === "A" || mk.side === "OVER";
    const qLoSide = sideFirst ? Number(mk.qLo) : 1 - Number(mk.qHi > 0 ? mk.qHi : mk.qLo);
    const push = Number(mk.push) || 0;
    const evLo = (1 - push) * (qLoSide * Number(mk.paid) - 1);
    const ySide = sideFirst ? c.y : 1 - c.y;
    const ret = ySide ? (1 - push) * (Number(mk.paid) - 1) : -(1 - push);
    const group = typeof tnLeagueGroup === "function" ? tnLeagueGroup(c.rec.cat, c.rec.league) : "other";
    const k = group + "|" + c.k; (by[k] = by[k] || []).push({ evLo, ret });
  });
  const cells = {};
  Object.entries(by).forEach(([k, rs]) => {
    let delta = 0;
    if (rs.length >= 100) [0.01, 0.02, 0.03, 0.05].forEach((g) => {
      const band = rs.filter((r) => r.evLo > 0 && r.evLo <= g);
      if (band.length < 30) return;
      const mean = band.reduce((s, r) => s + r.ret, 0) / band.length;
      const se = Math.sqrt(band.reduce((s, r) => s + (r.ret - mean) ** 2, 0) / (band.length - 1) / band.length);
      if (mean + 1.64 * se < 0) delta = g;
    });
    cells[k] = { delta, n: rs.length };
  });
  const out = { cells };
  tnMarginCache = { raw, out };
  return out;
}
function tnEvMarginFor(group, market) {
  try { const c = tnEvMargins().cells[String(group || "other") + "|" + String(market || "")];
    return c && Number.isFinite(c.delta) ? Math.max(0, Math.min(0.05, c.delta)) : 0; } catch (_e) { return 0; }
}
/* parlay joint ranking (tennis side of shared SlipMix): evp becomes the
   correlation-haircut lower-bound chance, so SlipMix worth/EV rank on joint
   lower-bound EV. Joint chance/price/return are never shown. */
function tnJointAdjust(groups) {
  const legs = [];
  (groups || []).forEach((gr, gi) => (gr.picks || []).forEach((x) => legs.push({ gr, gi, x,
    game: gi, league: String(gr.g && gr.g.league || ""), market: String(x.marketKey || ""),
    players: [gr.g && gr.g.home, gr.g && gr.g.away].filter(Boolean),
    qLo: Number(x.qLo) > 0 ? Number(x.qLo) : Number(x.win) })));
  const evLo = (l) => Number(l.x.paid) > 1 ? (1 - (Number(l.x.pPush) || 0)) * (l.qLo * Number(l.x.paid) - 1) : -Infinity;
  legs.sort((a, b) => evLo(b) - evLo(a));
  const chosen = [], games = new Set();
  legs.forEach((l) => {
    if (games.has(l.game)) { l.x.evp = Math.min(l.qLo, Number(l.x.evp) > 0 ? Number(l.x.evp) : l.qLo); return; }
    games.add(l.game);
    let hair = 0;
    chosen.forEach((c) => {
      if (c.league && c.league === l.league) hair += 0.18;
      if (c.market && c.market === l.market) hair += 0.12;
      l.players.forEach((p) => { if (c.players.includes(p)) hair += 0.25; });
    });
    l.x.evp = Math.max(0.001, Math.min(l.qLo, l.qLo * (1 - Math.min(0.6, hair))));
    l.x.jointHaircut = Math.round(hair * 1e4) / 1e4;
    chosen.push(l);
  });
  return groups;
}
/* court-speed edition state fed back from the worker evidence report */
let tnCourtSpeedCache = null, tnCourtSpeedAsked = false;
function tnCourtSpeedFor(league) {
  if (!tnCourtSpeedAsked && typeof fetch === "function" && typeof TN_WORKER_URL !== "undefined") {
    tnCourtSpeedAsked = true;
    try { const raw = typeof localStorage !== "undefined" && localStorage.getItem("tnCourtSpeed");
      if (raw) tnCourtSpeedCache = JSON.parse(raw); } catch (_e) {}
    fetch(TN_WORKER_URL + "/tn/evidence", { credentials: "omit", signal: AbortSignal.timeout(15000) }).then((r) => r.ok ? r.json() : null)
      .then((j) => { const cs = j && j.report && j.report.liveLearn && j.report.liveLearn.courtSpeed;
        if (cs) { tnCourtSpeedCache = cs; try { localStorage.setItem("tnCourtSpeed", JSON.stringify(cs)); } catch (_e) {} } })
      .catch(() => {});
  }
  if (!tnCourtSpeedCache || !league) return null;
  return tnCourtSpeedCache[league] || null;
}
function tnCourtSpeedTermC(state) {
  if (!state || !Number.isFinite(Number(state.speed)) || !(Number(state.n) > 0)) return 0;
  const shrink = Number(state.n) / (Number(state.n) + 12);
  return Math.max(-0.08, Math.min(0.08, 0.15 * Math.max(-0.5, Math.min(0.5, Number(state.speed))) * shrink));
}
/* profile inventory: presence counts only, values never stored/shown */
function tnProfileInventory(payloads) {
  const fields = ["height", "heightCm", "weight", "birthDate", "dateOfBirth", "age", "hand", "plays", "backhand", "turnedPro"];
  const seen = {}; fields.forEach((f) => { seen[f] = 0; });
  const walk = (v, depth) => {
    if (!v || typeof v !== "object" || depth > 4) return;
    Object.entries(v).forEach(([k, val]) => {
      if (fields.includes(k) && val !== null && val !== undefined && val !== "") seen[k]++;
      if (val && typeof val === "object") walk(val, depth + 1);
    });
  };
  (Array.isArray(payloads) ? payloads : []).forEach((p) => walk(p, 0));
  return { payloads: Array.isArray(payloads) ? payloads.length : 0, seen, known: fields.filter((f) => seen[f] > 0) };
}
