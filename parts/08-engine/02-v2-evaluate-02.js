/* PART of index.html. */
function tnPriceRows(rows) {
  const raw = window.__bbSportyRaw, f = AppState.fixture, mine = !!raw && !!f && String(raw.eventId) === String(f.eventId), now = Date.now(), STALE_MARGIN = 0.02;
  (rows || []).forEach((row) => { if (!row || !row.side || !isFiniteVal(row.line) || !(row.pSide > 0 && row.pSide < 1)) return;
    const catK = mine && typeof TN_SPORTY_FIRST !== "undefined" ? TN_SPORTY_FIRST.catalogue(raw) : null, L = !mine ? null : (raw.sbAll || []).find((x) => x && x.tnKey === row.marketKey && !x.suspended && Number(x.line) === Number(row.line) && (!catK || !catK.known || x.sporty === true)) /* SportyBet-first: price only from a SportyBet-offered line */, s = L && (row.side === "OVER" || row.side === "A" ? L.s1 : L.s2);
    const at = Number(row.meta && row.meta.at) || 0, age = at ? now - at : Infinity, stale = age > 30 * 60e3;
    row.paid = s && age <= 90 * 60e3 && age >= -5 * 60e3 ? s.paid || null : null; row.priceReceipt = tnReceipt(row, L, row.paid);
    if (row.pick === "NO PLAY") return;
    const push = Number.isFinite(Number(row.push)) ? Number(row.push) : 0, ev = row.paid && push >= 0 && push < 1 ? (1 - push) * (row.pSide * row.paid - 1) : null;
    /* Batch 6 live: learned EV margin delta(group, market) on top of locked zero;
       stale-quote margin stays. qLo-based EV recorded for the margin learner. */
    const evMargin = typeof tnEvMarginFor === "function" ? tnEvMarginFor(window.__tnGroup, row.marketKey) : 0;
    row.evMargin = evMargin;
    row.evLo = row.paid && row.qLo > 0 && push >= 0 && push < 1 ? (1 - push) * (row.qLo * row.paid - 1) : null;
    const needEv = Math.max(stale ? STALE_MARGIN : 0, evMargin);
    const why = !row.paid ? PriceRule.NO_PRICE : ev === null || ev <= needEv ? (stale && ev !== null && ev > 0 ? "The price for this pick was read a while ago and the edge is too small for a price of that age." : evMargin > 0 && ev !== null && ev > 0 ? "The edge is too small for what this league and market have proved." : PriceRule.WHY) : "";
    if (why) { row.stopped = 1; row.xb = 1; row.pick = "NO PLAY"; row.grade = ""; row.reason += " No pick: " + why; } });
  return rows;
}
/* Batch 3 (owner decisions 10 + 18, 31 Dec 2026): every row carries an 80% interval.
   The gap uncertainty sigR (posterior for ratings, last-5 + tau otherwise, widened for a
   thin category in the run) is propagated through the match distribution itself: the
   caller evaluates the same lines at d - 1.2816*sig and d + 1.2816*sig (the 10th/90th
   points of a normal gap) and hands those rows here. No logit-normal shortcut. The grade
   is on the lower bound qLo, same A/B cuts. Evidence counts stand on the row. */
function tnSideChance(row, shifted) {
  const m = shifted && shifted.eval && shifted.eval.model; if (!m || !row.side) return null;
  const nv = 1 - (Number(m.push) || 0); if (!(nv > 0)) return null;
  const s1 = Math.min(1, Math.max(0, Number(m.s1) / nv));
  return row.side === "OVER" || row.side === "A" ? s1 : 1 - s1;
}
function tnAttachIntervals(rows, loRows, hiRows, evidence) {
  const byKey = (list) => Object.fromEntries((list || []).map((r) => [r.marketKey, r]));
  const lo = byKey(loRows), hi = byKey(hiRows);
  (rows || []).forEach((row) => {
    if (!row || !row.side || !(row.pSide > 0 && row.pSide < 1)) return;
    const a = tnSideChance(row, lo[row.marketKey]), b = tnSideChance(row, hi[row.marketKey]);
    if (a === null || b === null) return;
    row.qLo = Math.max(0.001, Math.min(row.pSide, a, b));
    row.qHi = Math.min(0.999, Math.max(row.pSide, a, b));
    if (evidence) {
      row.evidence = evidence;
      const n = Array.isArray(evidence.n) ? evidence.n.map(Number).filter(Number.isFinite) : [];
      row.nEff = n.length ? Math.min(...n) : null;
    }
    if (row.pick !== "NO PLAY") row.grade = tnGradeOf(row.qLo);
  });
  return rows;
}
/* plain words for the why surface: chance, range, evidence. Never a price. */
function tnIntervalLabel(row) {
  if (!row || !(row.qLo > 0) || !(row.qHi > 0) || !(row.pSide > 0)) return "";
  const pc = (x) => (x * 100).toFixed(1) + "%", ev = row.evidence || {};
  const n = Array.isArray(ev.n) && ev.n.length === 2 ? `, evidence ${ev.n[0]}/${ev.n[1]} matches` : "";
  const cat = Number(ev.categoryN) > 0 ? `, category ${ev.categoryN}` : "";
  const thin = row.qHi - row.qLo >= 0.25 ? " — thin evidence, wide range" : "";
  return `Chance ${pc(row.pSide)} (range ${pc(row.qLo)}–${pc(row.qHi)})${n}${cat}${thin}. Grade is on the low end of the range.`;
}
/* Batch 3 (owner decision 16): when the main/played line fails on price or edge, the other
   LISTED lines of the same market in the same book set are evaluated at their own prices.
   A line that is not listed is never played. Same side only, one row per game+market
   (locked #40), the chosen line and its own receipt stand on the row. Freshness and push
   rules are the price gate's own. Best paying EV wins, nearest line breaks a tie. */
function tnAltListedRows(rows, atLine) {
  const raw = window.__bbSportyRaw, f = AppState.fixture, now = Date.now(), STALE_MARGIN = 0.02;
  if (!raw || !f || String(raw.eventId) !== String(f.eventId) || typeof atLine !== "function") return rows;
  (rows || []).forEach((row, idx) => {
    if (!row || row.pick !== "NO PLAY" || !row.side || !isFiniteVal(row.line)) return;
    if (row.meta && row.meta.source === "Manual") return; /* a typed line is judged as typed: no price = NO PLAY (locked #20), never swapped for a listed line */
    const at = Number(row.meta && row.meta.at) || 0, age = at ? now - at : Infinity;
    if (!(age <= 90 * 60e3 && age >= -5 * 60e3)) return; /* stale read: no price at any line */
    const stale = age > 30 * 60e3;
    let best = null;
    (raw.sbAll || []).forEach((L) => {
      if (!L || L.tnKey !== row.marketKey || L.suspended || Number(L.line) === Number(row.line)) return; if (typeof TN_SPORTY_FIRST !== "undefined" && TN_SPORTY_FIRST.catalogue(raw).known && L.sporty !== true) return; /* alternate only inside SportyBet universe */
      if (Number(L.changedAt) > 0 && now - Number(L.changedAt) > 90 * 60e3) return; /* stale SportyBet alternate quote: no price */
      const s = row.side === "OVER" || row.side === "A" ? L.s1 : L.s2;
      if (!s || !s.open || !(Number(s.paid) > 1)) return;
      const cand = atLine(row.marketKey, Number(L.line));
      if (!cand || cand.pick === "NO PLAY" || cand.side !== row.side) return;
      const push = Number.isFinite(Number(cand.push)) ? Number(cand.push) : 0;
      if (!(push >= 0 && push < 1) || !(cand.pSide > 0 && cand.pSide < 1)) return;
      const ev = (1 - push) * (cand.pSide * Number(s.paid) - 1);
      const evMargin = typeof tnEvMarginFor === "function" ? tnEvMarginFor(window.__tnGroup, row.marketKey) : 0;
      if (!(ev > Math.max(stale ? STALE_MARGIN : 0, evMargin))) return;
      const dist = Math.abs(Number(L.line) - Number(row.line));
      if (!best || ev > best.ev + 1e-12 || (Math.abs(ev - best.ev) <= 1e-12 && dist < best.dist)) best = { cand, L, paid: Number(s.paid), ev, dist };
    });
    if (!best) return;
    const keep = {};
    ["midLine", "midPick", "midDiff", "bufferSb", "bufferSteps", "bufferVersion"].forEach((k) => { if (row[k] !== undefined) keep[k] = row[k]; });
    const next = Object.assign(best.cand, keep, { altFromLine: row.line, altListed: true, paid: best.paid });
    next.priceReceipt = tnReceipt(next, best.L, best.paid);
    next.reason = String(next.reason || "") + ` Played at the listed line ${next.line}: the main line had no paying price or edge.`;
    rows[idx] = next;
  });
  return rows;
}
