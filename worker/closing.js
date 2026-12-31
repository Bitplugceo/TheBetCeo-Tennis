/* Batch 2 B2.6 closing capture (owner approval 31 Dec 2026): same-book closing rows written
   in-pass from copies already read, before the books reader deletes them. Zero added upstream
   requests. Exact T-2 is not achievable on a 5-minute cron with gate-spaced book reads, so
   slots are T-60 / T-15 / last with measured minutesBeforeStart; a missed slot is recorded
   with its reason, never backfilled or labelled exact. Prices are recorded for later judging
   and never shown; reports carry counts only. Tennis-only market mapping. */
import { lineSane } from "./sb-lines.js";
import { hashOf, EVIDENCE_FLAGS } from "./registry.js";

export const CLOSING_SLOTS = ["T-60", "T-15", "last"];
const KEYS = { 187: "gh", 188: "sh", 189: "tg", 190: "pa", 191: "pb", "203:1": "fh", "204:1": "ft" };
const price = (v) => (typeof v === "number" && v > 1 && v < 1000 ? v : null);

/* which slot a capture belongs to, by measured minutes before start; null outside capture */
export function slotFor(minutesBeforeStart) {
  const m = Number(minutesBeforeStart);
  if (!Number.isFinite(m) || m < 0 || m > 75) return null;
  return m > 37 ? "T-60" : m > 7 ? "T-15" : "last";
}
const missedRow = (fixture, slot, now, reason) => ({ v: 1, closeId: "missed-" + hashOf([fixture.id, slot]), fixtureId: fixture.id,
  book: null, marketKey: null, marketId: null, setnr: null, line: null, priceSide: null, priceOther: null,
  suspended: null, mainLine: null, quoteAt: null, capturedAt: now, slot, missed: reason,
  minutesBeforeStart: Math.round((Number(fixture.t) - now) / 60e3), startAt: Number(fixture.t), startKnownAt: now, flag: EVIDENCE_FLAGS.closing });

/* fixture: {id, t, cat, tn, main:{"tg|22.5":1}}; copies: book copies already read
   ({book, at, start, p:{"189|22.5":[a,b]}, shut:{...}}) and/or the SportyBet own copy
   ({book:"sportybet", at, L:[packed lines]}). Pure: no fetch, no store. */
export function closingRowsFor(fixture, copies, now) {
  if (!fixture || !fixture.id || !(Number(fixture.t) > 0)) return [];
  const mb = (Number(fixture.t) - now) / 60e3, slot = slotFor(mb);
  if (!slot) return mb < 0 && mb >= -15 ? CLOSING_SLOTS.map((s) => missedRow(fixture, s, now, "not_captured_before_start")) : [];
  const rows = [], main = fixture.main || {};
  const push = (book, marketKey, marketId, setnr, line, a, b, suspended, quoteAt, capturedAt) => {
    if (!KEYS[setnr ? marketId + ":" + setnr : marketId] || !lineSane(marketKey, line)) return;
    rows.push({ v: 1, closeId: "close-" + hashOf([fixture.id, book, marketKey, line, slot]), fixtureId: fixture.id, book,
      marketKey, marketId: String(marketId), setnr: setnr || null, line, priceSide: price(a), priceOther: price(b),
      suspended: !!suspended, mainLine: !!main[marketKey + "|" + line], quoteAt: Number(quoteAt) > 0 ? Number(quoteAt) : null,
      capturedAt: Number(capturedAt) || now, slot, missed: null, minutesBeforeStart: Math.round(mb),
      startAt: Number(fixture.t), startKnownAt: now, flag: EVIDENCE_FLAGS.closing });
  };
  for (const c of Array.isArray(copies) ? copies : []) {
    if (!c || !c.book) continue;
    if (Array.isArray(c.L)) { /* SportyBet packed lines: [key,line,id,spec,o1,open1,o2,open2,fav,changedAt,p1,p2,sporty] */
      for (const x of c.L) { if (!Array.isArray(x) || x[12] === 0) continue; /* joined ladder: fill lines are not SportyBet closing rows */
        const setnr = (/(?:^|\|)setnr=(\d+)/.exec(String(x[3] || "")) || [])[1] || null;
        push(c.book, x[0], x[2], setnr, Number(x[1]), x[10], x[11], !(x[5] && x[7]), x[9], c.at); }
      continue;
    }
    for (const [key, pair] of Object.entries(c.p || {})) {
      const [box, rest] = key.split("|"), [id, part] = box.split(":");
      const mk = KEYS[part ? id + ":" + part : id]; if (!mk) continue;
      push(c.book, mk, id, part || null, Number(rest), Array.isArray(pair) ? pair[0] : null, Array.isArray(pair) ? pair[1] : null, false, null, c.at);
    }
    for (const key of Object.keys(c.shut || {})) {
      const [box, rest] = key.split("|"), [id, part] = box.split(":");
      const mk = KEYS[part ? id + ":" + part : id]; if (!mk) continue;
      if (rows.some((r) => r.book === c.book && r.marketKey === mk && r.line === Number(rest))) continue;
      push(c.book, mk, id, part || null, Number(rest), null, null, true, null, c.at);
    }
  }
  /* slots already past with no capture are missed, said plainly */
  for (const s of CLOSING_SLOTS) {
    if (s === slot) break;
    rows.push(missedRow(fixture, s, now, "not_captured_before_slot"));
  }
  return rows;
}

/* the close for judging later: freshest row captured at/before start, age <= 15 min
   (placeholder freshness bound); otherwise missing and excluded, never faked */
export function closeOf(rows, startAt) {
  const good = (Array.isArray(rows) ? rows : []).filter((r) => r && !r.missed && r.capturedAt <= startAt && startAt - r.capturedAt <= 15 * 60e3 && r.priceSide !== null);
  return good.length ? good.sort((a, b) => b.capturedAt - a.capturedAt)[0] : null;
}
export function closingCounts(rows) {
  const bySlot = { "T-60": 0, "T-15": 0, last: 0, missed: 0 }, fixtures = new Set();
  for (const r of Array.isArray(rows) ? rows : []) { if (!r) continue; fixtures.add(r.fixtureId); if (r.missed) bySlot.missed++; else if (bySlot[r.slot] !== undefined) bySlot[r.slot]++; }
  return { rows: (rows || []).length, fixtures: fixtures.size, bySlot };
}
