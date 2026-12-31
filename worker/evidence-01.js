/* Split part 1 of 3 of worker/evidence.js (maximum-split pilot; behaviour unchanged). */
/* Batch 2 evidence foundation (owner approval 31 Dec 2026): coverage counters and
   field-presence inventory. Recording only — counts and field paths, never values,
   never a price shown, and nothing here changes a probability, a gate or a pick.
   Tennis-only: the other engines have no tennis categories, markets or serve fields. */

/* Which fields actually stand in payloads already fetched, counted by path.
   Values are never stored, so an inventory can be kept and shown as counts. */
export function fieldInventory(payloads, opt) {
  const maxDepth = (opt && opt.maxDepth) || 6, seen = {};
  const walk = (v, path, depth) => {
    if (!v || typeof v !== "object" || depth > maxDepth) return;
    if (Array.isArray(v)) { v.forEach((x) => walk(x, path + "[]", depth + 1)); return; }
    for (const k of Object.keys(v)) { const p = path ? path + "." + k : k; seen[p] = (seen[p] || 0) + 1; walk(v[k], p, depth + 1); }
  };
  const list = Array.isArray(payloads) ? payloads : [payloads];
  list.forEach((p) => walk(p, "", 0));
  return { v: 1, payloads: list.length, seen };
}

/* The value ids a serve-stats answer carries, keys only. An id nobody has proven
   (ace/double-fault/break-point ids are unverified) is recorded, never interpreted. */
export function serveValueIds(data) {
  const v = data && data.values;
  return v && typeof v === "object" ? Object.keys(v).sort() : [];
}

export const blankCat = () => ({ fixtures: 0, withLines: 0, lines: 0, qualifying: 0 });
export const blankMarket = () => ({ lines: 0, pricesPresent: 0, quoteAtPresent: 0 });

/* Coverage of one served list: fixtures, lines, prices present (counted only),
   quote-time presence and age, surface known/unknown, by category and market.
   Packed line: [key, line, marketId, specifier, o1, open1, o2, open2, fav,
   changedAt, price1, price2, sporty] — prices are counted, never copied out. */
export function coverageCounters(events, now) {
  const out = { v: 1, at: Number(now) || null, fixtures: 0, withLines: 0, lines: 0, pricesPresent: 0, pricesMissing: 0,
    quoteAtPresent: 0, quoteAtMissing: 0, quoteAge: { fresh30: 0, stale30to90: 0, over90: 0, future: 0, unknown: 0 },
    surfaceKnown: 0, surfaceUnknown: 0, byCat: {}, byMarket: {} };
  for (const e of Array.isArray(events) ? events : []) {
    if (!e || typeof e !== "object") continue;
    out.fixtures++;
    const cat = String(e.cat || "unknown"), c = out.byCat[cat] || (out.byCat[cat] = blankCat());
    c.fixtures++; if (e.ql === 1) c.qualifying++;
    const surface = e.kept && e.kept.surface || e.surface || "";
    if (surface) out.surfaceKnown++; else out.surfaceUnknown++;
    const L = Array.isArray(e.L) ? e.L.filter(Array.isArray) : [];
    if (L.length) { out.withLines++; c.withLines++; }
    for (const x of L) {
      out.lines++; c.lines++;
      const m = out.byMarket[x[0]] || (out.byMarket[x[0]] = blankMarket()); m.lines++;
      for (const p of [x[10], x[11]]) if (Number(p) > 1) { out.pricesPresent++; m.pricesPresent++; } else out.pricesMissing++;
      const q = Number(x[9]) || 0;
      if (!q) { out.quoteAtMissing++; out.quoteAge.unknown++; continue; }
      out.quoteAtPresent++; m.quoteAtPresent++;
      const age = Number(now) - q;
      if (age < -5 * 60e3) out.quoteAge.future++;
      else if (age <= 30 * 60e3) out.quoteAge.fresh30++;
      else if (age <= 90 * 60e3) out.quoteAge.stale30to90++;
      else out.quoteAge.over90++;
    }
  }
  return out;
}

/* Add two counter objects of the same shape (a day is the sum of its lists). */
export function mergeCounters(a, b) {
  if (!a) return b; if (!b) return a;
  const out = Array.isArray(a) ? [] : {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    out[k] = typeof x === "number" && typeof y === "number" ? x + y
      : x && y && typeof x === "object" && typeof y === "object" ? mergeCounters(x, y)
      : x === undefined ? y : x;
  }
  return out;
}

/* ---- B2.5 immutable prediction evidence + B2.7 report/replay (31 Dec 2026) ---- */

export const numOrNull = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) ? null : Number(v));

/* Server-side receipt validation: the clean() semantics of shared/price-receipt.js
   reimplemented tennis-side so the hash-locked shared file is untouched. A phone's
   receipt is rebuilt field by field; an impossible price becomes PRICE_MISSING. */
export const RECEIPT_WHY = ["PRICE_NOT_PUBLISHED", "LINE_MISSING", "SIDE_UNKNOWN", "MARKET_NOT_IN_STASH", "LINE_NOT_IN_LADDER", "NO_PRICE_PASS_RECEIPT", "NO_RECEIPT_RECORDED"];
