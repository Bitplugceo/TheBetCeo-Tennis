/* PART of index.html. */
/* PART of index.html. Owner order 1 Jan 2027: lines come from Bangbet and the
   booking code is a Bangbet code (at most 50) that she converts to SportyBet.
   SportyBet is checked at MARKET level only, from the existing snapshot read
   (no new scraping): if SportyBet does not offer that market at all, that
   market alone is NO PLAY; the rest of the game still plays, and a Bangbet
   line at a different number from SportyBet's line still plays. Winner stays
   never played even when SportyBet offers it. Main line only (owner, 1 Jan 2027):
   no alternate low line is played; a NO PLAY main line stays NO PLAY. */
const TN_SPORTY_FIRST = (() => {
  const key = (k, line) => String(k) + "|" + (line === null || line === undefined ? "" : Number(line));
  /* catalogue from already-read snapshot lines: sporty===true is SportyBet's own
     offer; sporty===false is another book filling. No flags at all = unknown,
     never invented. Suspended SportyBet lines still count as offered market+line
     (price gate handles suspension); they are recorded, not hidden. */
  function catalogue(raw) {
    const all = (raw && raw.sbAll) || [], keys = new Set(), markets = new Set();
    let known = false;
    all.forEach((L) => { if (!L || typeof L.sporty !== "boolean") return; known = true;
      if (L.sporty === true) { keys.add(key(L.tnKey, L.line)); markets.add(String(L.tnKey)); } });
    return { known, keys, markets, at: (raw && raw.at) || null,
      offered: (k, line) => keys.has(key(k, line)),
      offersMarket: (k) => markets.has(String(k)) };
  }
  const playableKey = (k) => k !== "mw" && k !== "fw"; /* locked #3: no winner market */
  const fillAllowed = (cat, k, line) => !!(cat && cat.known && playableKey(k) && cat.offersMarket(k)); /* market level only: the line number may differ */
  function filterRows(rows, cat) {
    /* SportyBet market only: an absent/unknown catalogue is not a pass.
       Every market is NO PLAY until SportyBet is shown to offer it. */
    if (!cat || !cat.known) { (rows || []).forEach((r) => { if (!r || !r.marketKey) return; r.bookable = false; r.bookableLabel = "SportyBet offer not verified";
      if (r.pick && r.pick !== "NO PLAY") { r.stopped = 1; r.xb = 1; r.pick = "NO PLAY"; r.grade = ""; r.paid = null;
        r.reason = String(r.reason || "") + " No pick: the SportyBet market list is absent or not verified, so this market is NO PLAY. Other markets still need their own SportyBet listing."; }
      else if (r.side) r.reason = String(r.reason || "") + " SportyBet offer not verified."; }); return rows; }
    (rows || []).forEach((row) => { if (!row || !row.marketKey) return;
      const okLine = playableKey(row.marketKey) && cat.offersMarket(row.marketKey); /* market level only (1 Jan 2027) */
      row.bookable = okLine;
      row.bookableLabel = okLine ? "Market offered on SportyBet" : "Market not offered on SportyBet";
      if (!okLine && row.pick && row.pick !== "NO PLAY") {
        row.stopped = 1; row.xb = 1; row.pick = "NO PLAY"; row.grade = ""; row.paid = null;
        row.reason = String(row.reason || "") + " No pick: SportyBet does not offer this market, so the Bangbet code could not be converted for it. Other markets of this game still play.";
      } else if (!okLine && row.side) {
        row.reason = String(row.reason || "") + " Market not offered on SportyBet.";
      } });
    return rows;
  }
  /* Rate-limit guard for SportyBet reads: cache first, daily budget, spacing, and
     refusal backoff that stops calling until the window passes (degrade to cache).
     Numbers are design budgets, not promised SportyBet limits (terms unverified). */
  function guard(opts) {
    const o = Object.assign({ dailyCap: 150, spacingMs: 60000, ttlMs: 240000, backoffMs: 900000 }, opts || {});
    let calls = [], lastCall = -Infinity, backoffUntil = 0, refusals = 0;
    const day = (t) => new Date(t).toISOString().slice(0, 10);
    return {
      shouldCall(now, cacheAt) {
        if (cacheAt && now - cacheAt < o.ttlMs) return { call: false, why: "cache" };
        if (now < backoffUntil) return { call: false, why: "backoff", retryAt: backoffUntil };
        if (calls.filter((t) => day(t) === day(now)).length >= o.dailyCap) return { call: false, why: "budget" };
        if (now - lastCall < o.spacingMs) return { call: false, why: "spacing", retryAt: lastCall + o.spacingMs };
        return { call: true, why: "stale" };
      },
      recordCall(now) { calls.push(now); lastCall = now; },
      recordRefusal(now) { refusals++; backoffUntil = now + Math.min(3600000, o.backoffMs * Math.pow(2, refusals - 1)); },
      recordOk() { refusals = 0; backoffUntil = 0; },
      state: () => ({ calls: calls.length, backoffUntil, refusals }) };
  }
  return { catalogue, playableKey, fillAllowed, filterRows, guard };
})();
/* page wiring: catalogue for the current fixture from the already-read snapshot */
function tnSportyFirstRows(rows) {
  try {
    const raw = window.__bbSportyRaw, f = AppState.fixture;
    if (!raw || !f || String(raw.eventId) !== String(f.eventId)) return TN_SPORTY_FIRST.filterRows(rows, null);
    const at = Number(raw.at) || 0, now = Date.now();
    if (!(at > 0) || at > now + 60000 || now - at > 90 * 60000) return TN_SPORTY_FIRST.filterRows(rows, null); /* stale/absent SportyBet list: NO PLAY, never guessed */
    return TN_SPORTY_FIRST.filterRows(rows, TN_SPORTY_FIRST.catalogue(raw));
  } catch (_e) { return rows; }
}
