/* PART of index.html. */
function tnV2HalfRows(rows, M, inputs, conf, calib) {
  const at = (key, line) => tnV2Evaluate(M, Object.assign({}, inputs, { [key]: Object.assign({}, inputs[key], { line, half: true }) }), conf, calib).find((x) => x.marketKey === key);
  (rows || []).forEach((row, idx) => {
    if (!row || row.pick === "NO PLAY" || !row.side || !Number.isInteger(Number(row.line))) return;
    const found = tnMainLadder(row.marketKey), L = found && Number(found.sb.line) === Number(row.line) ? found : null, line = tnHalfLine(row.line, row.side), r2 = at(row.marketKey, line); if (!r2) return;
    const listed = L && L.ladder.find((x) => Number(x.line) === line), own = L && (L.ladder.find((x) => Number(x.line) === Number(row.line)) || (L.sb.o1 && L.sb.o2 ? { specifier: String(L.sb.specifier || ""), oid1: String(L.sb.o1), oid2: String(L.sb.o2) } : null)) /* a main line that is suspended is not in the ladder; its own numbers are known */, c = Object.assign({}, listed || own, { line }, L && !listed ? { specifier: tnHalfSpec((own || L.sb).specifier, line) } : {});
    rows[idx] = Object.assign(r2, { midLine: row.line, midPick: row.pick, midDiff: row.diff, bufferSteps: 0, bufferVersion: "TN-BUFFER-LINE-V1" }, L ? { bufferSb: { marketId: String(L.sb.marketId), specifier: c.specifier, line, o1: c.oid1, o2: c.oid2 } } : {});
  });
  return rows;
}

/* Design: every match is predicted once. The final decision of each market, NO PLAY included, is kept on this device and
   (with the ledger row) on the worker, where the whole-slate run puts them too. It is shown again without predicting
   while nothing it was made from has changed: same main lines, mode, model build, minimum edge and league-pause state,
   under TN_SAVED_MAX_AGE_MS old, and the match has not started. */
const TN_SAVED_KEY = "TN_SAVED_PRED_V1", TN_SAVED_MAX_AGE_MS = 6 * 3600e3, TN_SAVED_PULL_MS = 10 * 60e3;
let g_tnSaved = null, g_tnSavedPullAt = 0;
function tnSavedMap() { if (!g_tnSaved) { try { const v = JSON.parse(localStorage.getItem(TN_SAVED_KEY) || "{}"); g_tnSaved = v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (_e) { g_tnSaved = {}; } } return g_tnSaved; }
function tnSavedPut(list) {
  const m = tnSavedMap(), now = Date.now(); let n = 0;
  (list || []).forEach((x) => { if (!x || !x.id || !Array.isArray(x.r) || !(Number(x.t) > now) || !(Number(x.at) > 0 && Number(x.at) <= now + 3600e3)) return; x.r = x.r.filter((y) => y && typeof y === "object" && y.k); if (!m[x.id] || Number(x.at) > Number(m[x.id].at)) { m[x.id] = x; n++; } });
  Object.keys(m).forEach((k) => { const x = m[k]; if (!x || !Array.isArray(x.r) || !(Number(x.t) > now) || !(now - Number(x.at) <= TN_SAVED_MAX_AGE_MS) || Number(x.at) > now + 3600e3) { delete m[k]; n++; } });
  if (n && !TN_TEST_MODE) { try { localStorage.setItem(TN_SAVED_KEY, JSON.stringify(m)); } catch (_e) {} }
  return n;
}
/* an answer within 15 seconds, or a fault: a request that hangs never holds the others up */
function tnSoon(p) { return typeof setTimeout === "function" ? Promise.race([p, new Promise((_r, no) => setTimeout(() => no(new Error("no answer in time")), 15000))]) : p; }
