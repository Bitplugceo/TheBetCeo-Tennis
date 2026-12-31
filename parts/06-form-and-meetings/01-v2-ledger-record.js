/* PART of index.html. */

const TN_V2_LEDGER_KEY = "TN_V2_LEDGER";
function tnV2LedgerLoad() { try { return tnV2LedgerKeep(JSON.parse(localStorage.getItem(TN_V2_LEDGER_KEY) || "[]") || []); } catch (_e) { return []; } }
function tnV2LedgerKeep(L) {
  const keep = (q) => q && typeof q === "object" && TN_V2_KEYS.has(q.k);
  const rows = (Array.isArray(L) ? L : []).filter((r) => r && typeof r === "object" && !Array.isArray(r) && typeof r.eventId === "string" && r.eventId && typeof r.start === "number" && r.start > 0 && Number.isFinite(r.start) /* without a start it would wait for ever */ && Array.isArray(r.markets));
  rows.forEach((r) => { const s = r.result; if (s !== null && s !== undefined && (typeof s !== "object" || Array.isArray(s) || s.sets !== undefined && !(Array.isArray(s.sets) && s.sets.length && s.sets.every((x) => Array.isArray(x) && x.length === 2 && x.every((g) => Number.isInteger(g) && g >= 0))))) r.result = null; }); /* a result that can not be read is asked for again */
  rows.forEach((r) => { r.markets = r.markets.filter(keep); if (!r.windows || typeof r.windows !== "object" || Array.isArray(r.windows)) delete r.windows; else Object.keys(r.windows).forEach((w) => { if (Array.isArray(r.windows[w])) r.windows[w] = r.windows[w].filter(keep); else delete r.windows[w]; }); });
  return rows;
}
const TN_V2_LEDGER_MAX_BYTES = 1800000;
function tnV2Round(x) { return JSON.parse(JSON.stringify(x, (k, v) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v))); }
function tnV2LedgerSave(a) {
  const cut = Date.now() - 180 * 864e5;
  a.forEach((x) => { if (x && x.fin && x.synced && Number(x.start) < Date.now()) delete x.fin; });
  let rows = a.filter((x) => !(Number(x && x.start) > 0 && Number(x.start) < cut)), txt = JSON.stringify(rows);
  if (txt.length > TN_V2_LEDGER_MAX_BYTES) {
    rows = rows.slice().sort((x, y) => (Number(x.start) || 0) - (Number(y.start) || 0)); /* the oldest goes first */ const size = rows.map((x) => JSON.stringify(x).length + 1), drop = new Set(); let total = txt.length;
    for (let i = 0; i < rows.length && total > TN_V2_LEDGER_MAX_BYTES; i++) if (rows[i].result && rows[i].synced) { drop.add(i); total -= size[i]; }
    rows = rows.filter((_x, i) => !drop.has(i)); txt = JSON.stringify(rows);
    if (txt.length > TN_V2_LEDGER_MAX_BYTES) window.__tnV2LedgerSaveErr = "ledger over the device cap: only open or unsynced rows are left";
  }
  try { localStorage.setItem(TN_V2_LEDGER_KEY, txt); if (txt.length <= TN_V2_LEDGER_MAX_BYTES) window.__tnV2LedgerSaveErr = ""; return true; }
  catch (_e) { const first = !/^not saved/.test(String(window.__tnV2LedgerSaveErr || "")); window.__tnV2LedgerSaveErr = "not saved: " + String(_e && _e.message || _e); if (first && typeof addIssue === "function") addIssue("Learning list", "This phone could not save the learning list (" + String(_e && _e.message || _e).slice(0, 120) + "). Its storage is full or closed."); }
  return false;
}
function tnV2LedgerRecord(lg, A, B, m, rows, inputs, fin) {
  const f = AppState.fixture; if (TN_TEST_MODE || !f || !f.eventId || Number(f.start) <= Date.now()) return;
  const L = tnV2LedgerLoad(); const i = L.findIndex((x) => x.eventId === String(f.eventId));
  const rec = { eventId: String(f.eventId), start: Number(f.start), at: Date.now(), build: TN_V2.build, league: lg.name, cat: lg.cat, gender: m.C.gender, surface: (AppState.historyContext || {}).surface || "", ground: (AppState.serve && AppState.serve.ground && AppState.serve.ground.g) || "", indoor: AppState.serve && AppState.serve.ground ? /indoor/i.test(AppState.serve.ground.g) : null, model: m.use, bo: AppState.bo, format: m.format.mix, players: [A, B], conf: m.conf.level, src: m.st.src,
    markets: rows.map((r) => [r, r.playedAs || r]).map(([r, q]) => ({ k: r.marketKey, line: r.line, chosenLine: Number(q.line) !== Number(r.line) ? q.line : undefined, s1: r.eval.model ? r.eval.model.s1 : null, qLo: q.qLo > 0 ? q.qLo : null, qHi: q.qHi > 0 ? q.qHi : null, nEff: q.nEff === undefined ? null : q.nEff, push: r.eval.model ? r.eval.model.push : null, proj: r.proj, paid: q.paid && Number(q.line) === Number(r.line) ? q.paid : undefined, pick: q.pick, side: r.side, heldPick: q.heldPick || null,
      pMarket: q.pMarket > 0 && q.pMarket < 1 ? q.pMarket : null, evLo: Number.isFinite(Number(q.evLo)) ? Number(q.evLo) : null, evMargin: Number(q.evMargin) || 0,
      d: Number.isFinite(Number(r.diff)) ? Number(r.diff) : null, me: Number.isFinite(Number(r.minEdge)) ? Number(r.minEdge) : null, xb: (q.xb || (q.pick === "NO PLAY" && !q.heldPick && q.blockedPick)) ? 1 : 0 })),     windows: Object.fromEntries(Object.entries(m.byWindow).map(([w, x]) => [w, x.probs])),
    candMeta: Object.fromEntries(Object.entries(m.byWindow).map(([w, x]) => [w, { c: x.c, d: x.d, sigR: x.sigR, nEff: x.nEff }])), context: m.context || null, chosenModel: m.use || null, result: null };
  if (fin) rec.fin = fin;
  if (typeof window !== "undefined" && window.TN_SHADOW) rec.bg = 1; /* made by the background run, which always has the newest page */
  const recR = tnV2Round(rec);
  const lined = (x) => (x.markets || []).some((k) => k && k.line !== null && k.line !== undefined);
  if (i >= 0 && !lined(recR) && lined(L[i])) return; /* the lines are gone from the board: what was predicted on them stays */
  if (i >= 0 && L[i].result) return; if (i >= 0) L[i] = recR; else L.push(recR); tnV2LedgerSave(L);
}
let g_tnV2SettleP = null;
/* one round at a time: whoever asks meanwhile waits for the round that runs */
function tnV2LedgerSettle() { return g_tnV2SettleP || (g_tnV2SettleP = tnV2SettleRound().finally(() => { g_tnV2SettleP = null; })); }
async function tnV2SettleRound() {
  const L = tnV2LedgerLoad(); let changed = false;
  const now = Date.now();
  const due = (x) => !x.result && now > x.start + 45 * 60e3 && now < x.start + 3 * 86400e3 && !(x.checkedAt > 0 && x.checkedAt <= now /* a clock that runs ahead holds nothing back */ && now - x.checkedAt < (now - x.start > 6 * 3600e3 ? 30 : 5) * 60e3 - 15e3);
  for (const rec of L.filter(due).sort((a, b) => (Number(a.checkedAt) || 0) - (Number(b.checkedAt) || 0)).slice(0, 15)) { /* the one that waited longest goes first */
    rec.checkedAt = now; changed = true;
    try { const f = await srFinal(rec.eventId); if (!f) continue; if (f.kind === "void") rec.result = { void: f.name }; else if (f.kind === "retired") rec.result = { retired: f.name }; else rec.result = { sets: f.r.sets, mtb: !!f.r.mtb, sa: f.r.sa, sb: f.r.sb }; changed = true; } catch (_e) {}
  }
  if (changed) { const done = new Map(L.filter((x) => x.checkedAt === now).map((x) => [x.eventId, x])); const L2 = tnV2LedgerLoad(); L2.forEach((x) => { const y = done.get(x.eventId); if (y && !x.result) { x.checkedAt = now; if (y.result) x.result = y.result; } }); tnV2LedgerSave(L2); }
}
function tnV2LedgerReport() {
  const L = tnV2LedgerLoad().filter((x) => x.result && x.result.sets);
  const out = {};
  L.forEach((rec) => {
    const sets = rec.result.sets.map((s, i) => [s[0], s[1], rec.result.mtb && i === rec.result.sets.length - 1 ? "mtb" : ""]);
    Object.entries(rec.windows || {}).forEach(([w, probs]) => probs.forEach((q) => {
      const mk = rec.markets.find((x) => x.k === q.k); if (!mk || ![q.s1, mk.line].every((v) => typeof v === "number" && Number.isFinite(v))) return;
      const side1 = TN_V2_AB.has(q.k) ? "A" : "OVER";
      const g = TNEngine.gradeMarket(q.k, side1, mk.line, sets); if (g === "push") return;
      const y = g === "win" ? 1 : 0, p = q.s1 / Math.max(1e-9, 1 - (q.push || 0));
      const key = q.k + "|" + w; const o = out[key] = out[key] || { k: q.k, w, ps: [], ys: [] };
      o.ps.push(p); o.ys.push(y);
    }));
  });
  return Object.values(out).map((o) => ({ market: o.k, window: o.w, n: o.ps.length, logLoss: TNEngine.metrics.logLoss(o.ps, o.ys), brier: TNEngine.metrics.brier(o.ps, o.ys) }));
}

if (typeof document !== "undefined") { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tnV2BindInputs); else tnV2BindInputs(); }

/* the way that plays: the player ratings (proven on past matches); where a player has none, the last five matches. The others have to beat it */
const TN_V2_FIRST = "p" + TN_V2.window, TN_V2_FIRST_NAME = "Player ratings";
const TN_V2_CANDIDATES = [["", "Game share, last 5"], ["s", "Serve & return points"], ["f", "Surface-weighted game share"], ["r", "Recency-weighted game share"], ["h", "Service games held / broken"], ["e", "Pool Elo"], ["u", "Overall + surface Elo"], ["k", "Elo with fatigue"], ["b", "Blend of all models"], ["x", "Serve/return core (live)"], ["q", "Bridge/repaired ratings (live)"], ["v", "Venue/court-speed (live)"], ["t", "Weather/altitude (live)"], ["l", "Load/rest/absence (live)"], ["y", "Bio/style/H2H (live)"], ["z", "Tournament/tie (live)"]];
let g_tnV2Cases = { raw: null, out: null };
function tnV2SettledCases() {
  let raw = null; try { raw = localStorage.getItem(TN_V2_LEDGER_KEY); } catch (_e) { raw = null; }
  if (raw !== null && g_tnV2Cases.raw === raw) return g_tnV2Cases.out;
  const out = []; g_tnV2Cases = { raw, out };
  /* only what the formula of now has predicted teaches it, like on the server */
  tnV2LedgerLoad().filter((rec) => rec.result && rec.result.sets && rec.windows && String(rec.build || "") === TN_V2.build).sort((a, b) => a.start - b.start).forEach((rec) => {
    const sets = rec.result.sets.map((x, i) => [x[0], x[1], rec.result.mtb && i === rec.result.sets.length - 1 ? "mtb" : ""]);
    (rec.markets || []).forEach((mk) => {
      if (!TN_V2_KEYS.has(mk.k) || mk.line === null || mk.line === undefined) return;
      let res; try { res = TNEngine.gradeMarket(mk.k, TN_V2_AB.has(mk.k) ? "A" : "OVER", mk.line, sets); } catch (_e) { return; } if (res === "push") return;
      const probs = {}; Object.entries(rec.windows).forEach(([key, list]) => { const q = (list || []).find((x) => x.k === mk.k); if (q && Number.isFinite(q.s1)) probs[key] = Math.min(1 - 1e-6, Math.max(1e-6, q.s1 / Math.max(1e-9, 1 - (q.push || 0)))); });
      out.push({ rec, k: mk.k, mk, y: res === "win" ? 1 : 0, probs });
    });
  });
  return out;
}
