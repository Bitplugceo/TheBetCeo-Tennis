/* PART of index.html. */

/* Design: the whole slate's lines come in one file (shared with fixtures, Auto Parlay and booking), so the lines of a chosen match stand on the screen at once. The bookmakers are asked for this match beside it
   (03-lines-now.js); lines that were read more than ten minutes ago, or are not there yet, are waited for. */
/* LOCKED INPUT tnV2FetchLines: owner order, do not change. */
async function tnV2FetchLines() {
  const f = AppState.fixture; const lg = curLeague(), t0 = Date.now();
  if (!lg || !f) { marketStatus("Choose the matching fixture above.", true); return; }
  let snap = null, err = "";
  try { snap = await tnSbSnapshot(); } catch (e) { err = String(e && e.message || e); }
  if (AppState.fixture !== f) return;
  if (!snap) { marketStatus("Lines unavailable (" + err + "). Type the lines you have.", true); return; }
  let c = tnSbEvent(snap, f.eventId);
  if (!c && Date.now() - g_sbSnapAt > 60000) { try { snap = await tnSbSnapshot(true); } catch (_e) {} if (AppState.fixture !== f) return; c = tnSbEvent(snap, f.eventId); }
  if (c) {
    const old = !c.L.length || !(Date.now() - Number(c.la) < TN_LINES_OLD_MS), p = Date.now() - Number(c.la) < TN_LIVE_AGAIN_MS && c.L.length ? null : tnLinesNow(f.eventId, old);
    if (p && old) {
      if (c.L.length) tnShowLines(f, c, snap, t0); else marketStatus("Asking the bookmakers for the lines of this match…", false);
      await Promise.race([p, new Promise((r) => setTimeout(r, 12000))]); if (AppState.fixture !== f) return; c = tnSbEvent(g_sbSnap, f.eventId) || c;
    }
  }
  tnShowLines(f, c, snap, t0);
}
/* END LOCKED INPUT */
/* LOCKED INPUT tnShowLines: owner order, do not change. */
function tnShowLines(f, c, snap, t0) {
  const had = (k) => { const x = (AppState.lineMeta || {})[k]; return x && x.source === "Manual" ? x : null; };
  /* what the bookmaker does not have (any more) leaves its box. A line typed by hand stays, with its mark */
  const take = (m) => { const mine = had(m.k), box = tnV2El(m.line); if (mine) { if (box) delete box.__own; return mine; } if (box && box.value !== "") setVal(m.line, ""); if (box) delete box.__own; tnV2SetSrc(m.k); return null; };
  if (!c) { const left = {}; TN_V2_MARKETS.forEach((m) => { const x = had(m.k); if (x) left[m.k] = x; }); AppState.lineMeta = left; AppState.autoLines = {}; TN_V2_MARKETS.forEach(take); marketStatus("No lines are listed for this match (it has started, or it was taken off). Type lines manually if you have them.", true); return; }
  const src = tnBookOf(c.src), lines = tnSbLines(c), main = lines.main, at = Number(c.la) || snap.at, age = at ? Math.max(0, Math.round((Date.now() - at) / 60000)) : null;
  AppState.sportyEvent = { eventId: c.id, homeTeamName: c.h, awayTeamName: c.a, status: 0 };
  window.__bbSportyRaw = { eventId: c.id, homeTeamName: c.h, awayTeamName: c.a, status: 0, sbMain: main, sbAll: lines.all, at };
  const before = {}; TN_V2_MARKETS.forEach((m) => { const x = had(m.k); if (x) before[m.k] = x; });
  AppState.lineMeta = before; AppState.autoLines = {};
  const filled = [], susp = [];
  TN_V2_MARKETS.forEach((m) => {
    const L = main[m.k];
    if (!L) { take(m); return; }
    const mine = had(m.k), box = tnV2El(m.line); AppState.autoLines[m.k] = L.line;
    const own = { source: c.lb && c.lb[m.k] || src, at: Number(c.lm && c.lm[m.k]) || at, quoteAt: L.changedAt || null, verified: tnLineVerified(c.ot && c.ot[m.k], L.line), suspended: !!L.suspended, mainBy: L.mainBy, sb: { eventId: c.id, marketId: L.marketId, specifier: L.specifier, line: L.line, o1: L.s1.outcomeId, o2: L.s2.outcomeId } };
    if (L.suspended) susp.push(m.label);
    if (mine && Number(mine.at) >= t0 && tnV2Num(m.line, TN_V2_AB.has(m.k)) !== Number(L.line)) { if (box) box.__own = own; filled.push(m.label); return; } /* typed while the lines were on their way: it stays */
    setVal(m.line, L.line); AppState.lineMeta[m.k] = own;
    tnV2SetSrc(m.k); filled.push(m.label);
  });
  setTag("mAutoTag", filled.length > 0);
  const ageText = age === null ? "" : " (" + src + ", read " + age + " min ago)";
  /* Design: Only four line boxes are visible; the hidden markets are still filled and predicted. */
  const SHOWN = new Set(["tg", "ft", "pa", "pb"]), lab = (m) => ({ tg: "Total Games", ft: "1st Set Total Games", pa: "Player A Games", pb: "Player B Games" })[m.k];
  const shown = TN_V2_MARKETS.filter((m) => SHOWN.has(m.k)), got = shown.filter((m) => main[m.k]), gone = shown.filter((m) => !main[m.k]);
  marketStatus((filled.length ? "Lines loaded" + ageText + (got.length ? ": " + got.map((m) => lab(m) + " " + main[m.k].line).join(", ") : "") + "." : "This match is listed without any of the engine's markets.") + (gone.length ? " Not offered: " + gone.map(lab).join(", ") + "." : "") + (susp.length ? " Suspended: " + susp.join(", ") + "." : ""), !filled.length);
}
/* END LOCKED INPUT */
