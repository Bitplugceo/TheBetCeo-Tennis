/* PART of index.html. */
/* PART of index.html. SportyBet-first (owner order 31 Dec 2026): she only plays on
   SportyBet. The SportyBet catalogue is seen FIRST (from the existing snapshot read,
   no new scraping): offered markets+lines per match define the prediction universe.
   Bangbet/Superbet only complete a line or confirm a price inside that universe;
   they never introduce a market SportyBet does not offer. A pick, backup, alternate
   or parlay leg outside the universe is NO PLAY. Winner stays never played (locked
   #3) even when SportyBet offers it, so a winner-only match (UTR observed
   31 Dec 2026: winner/set/correct-score only) is NO PLAY. */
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
  const fillAllowed = (cat, k, line) => !!(cat && cat.known && playableKey(k) && cat.offered(k, line));
  function filterRows(rows, cat) {
    if (!cat || !cat.known) { (rows || []).forEach((r) => { if (r) { r.bookable = null; r.bookableLabel = "SportyBet offer not verified"; } }); return rows; }
    (rows || []).forEach((row) => { if (!row || !row.marketKey) return;
      const okLine = playableKey(row.marketKey) && cat.offered(row.marketKey, row.line);
      row.bookable = okLine;
      row.bookableLabel = okLine ? "Bookable on SportyBet" : "Not offered on SportyBet";
      if (!okLine && row.pick && row.pick !== "NO PLAY") {
        row.stopped = 1; row.xb = 1; row.pick = "NO PLAY"; row.grade = ""; row.paid = null;
        row.reason = String(row.reason || "") + " No pick: this market/line is not offered on SportyBet, and she only plays there. Other bookmakers only complete SportyBet lines.";
      } else if (!okLine && row.side) {
        row.reason = String(row.reason || "") + " Not offered on SportyBet.";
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
    return TN_SPORTY_FIRST.filterRows(rows, TN_SPORTY_FIRST.catalogue(raw));
  } catch (_e) { return rows; }
}
