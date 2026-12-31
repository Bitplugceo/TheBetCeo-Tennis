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

const blankCat = () => ({ fixtures: 0, withLines: 0, lines: 0, qualifying: 0 });
const blankMarket = () => ({ lines: 0, pricesPresent: 0, quoteAtPresent: 0 });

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
import { writeRows } from "./shards.js";
import { hashOf, pidOf, EVIDENCE_FLAGS, EVIDENCE_RETENTION_DAYS } from "./registry.js";
import TNEngine from "../engine/tn-engine.js";

const numOrNull = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) ? null : Number(v));

/* Server-side receipt validation: the clean() semantics of shared/price-receipt.js
   reimplemented tennis-side so the hash-locked shared file is untouched. A phone's
   receipt is rebuilt field by field; an impossible price becomes PRICE_MISSING. */
const RECEIPT_WHY = ["PRICE_NOT_PUBLISHED", "LINE_MISSING", "SIDE_UNKNOWN", "MARKET_NOT_IN_STASH", "LINE_NOT_IN_LADDER", "NO_PRICE_PASS_RECEIPT", "NO_RECEIPT_RECORDED"];
export function validateReceipt(r) {
  if (!r || typeof r !== "object" || Array.isArray(r)) return null;
  const capturedAt = numOrNull(r.capturedAt); if (!(capturedAt > 0)) return null;
  const price = (v) => { const n = numOrNull(v); return n !== null && n > 1 && n < 1000 ? n : null; };
  const text = (v, n) => (v === null || v === undefined || String(v) === "" ? null : String(v).slice(0, n));
  const p = price(r.price), quoteAt = numOrNull(r.quoteAt);
  return { v: 1, status: p !== null ? "PRICED" : "PRICE_MISSING", reason: p !== null ? null : (RECEIPT_WHY.includes(r.reason) ? r.reason : RECEIPT_WHY[0]),
    book: /sporty/i.test(String(r.book || "")) ? "sportybet" : String(r.book || "unknown").toLowerCase().slice(0, 40) || "unknown",
    marketKey: String(r.marketKey || "").toLowerCase().slice(0, 24), marketId: text(r.marketId, 24), specifier: text(r.specifier, 80),
    outcomeId: text(r.outcomeId, 24), side: String(r.side || "").toLowerCase().slice(0, 16), line: numOrNull(r.line),
    price: p, oppositePrice: price(r.oppositePrice), mainLine: typeof r.mainLine === "boolean" ? r.mainLine : null,
    quoteAt: quoteAt > 0 ? quoteAt : null, capturedAt, snapshotAgeMs: quoteAt > 0 ? Math.max(0, capturedAt - quoteAt) : null,
    sourceRoute: text(r.sourceRoute, 40) || "line-stash", eventId: text(r.eventId, 90) || "" };
}

/* One immutable evidence row beside the mutable ledger record. Candidates, flag state,
   registry ids and input hash are recorded; price values are not copied here (the receipt
   itself stays with the pick; receiptRef is identity/status only). Batch 3: the 80%
   interval qLo/qHi, effective-n and the chosen (alternate listed) line stand here. */
export function predictionEvidenceRow(rec) {
  if (!rec || !rec.eventId) return null;
  const markets = (Array.isArray(rec.markets) ? rec.markets : []).map((m) => ({ key: String(m.k || ""), line: numOrNull(m.line),
    chosenLine: numOrNull(m.chosenLine), side: m.side || null, q: numOrNull(m.s1),
    qLo: numOrNull(m.qLo), qHi: numOrNull(m.qHi), nEff: numOrNull(m.nEff),
    push: numOrNull(m.push), proj: numOrNull(m.proj),
    pick: m.pick || null, reason: m.heldPick || null }));
  /* Batch 4: candidate c/d/sigR/nEff as recorded by the page (candMeta); absent stays null */
  const meta = rec.candMeta && typeof rec.candMeta === "object" ? rec.candMeta : {};
  const candidates = Object.keys(rec.windows || {}).sort().map((key) => { const m = meta[key] || {};
    return { key, c: numOrNull(m.c), d: numOrNull(m.d), sigR: numOrNull(m.sigR), nEff: numOrNull(m.nEff) }; });
  const players = (rec.players || []).map((name, i) => { const id = i === 0 ? rec.hid : rec.aid;
    return { name: String(name || ""), pid: pidOf(id, name), provisional: !/^sr:competitor:\d+$/.test(String(id || "")) }; });
  const priced = (rec.markets || []).find((m) => Number(m.paid) > 1);
  const shadow = (rec.markets || []).find((m) => m.shadowPrice && m.shadowPrice.status === "PRICED");
  const receipt = validateReceipt(rec.priceReceipt);
  const receiptRef = receipt ? { status: receipt.status, book: receipt.book, marketKey: receipt.marketKey, line: receipt.line, capturedAt: receipt.capturedAt, quoteAt: receipt.quoteAt }
    : priced ? { status: "PRICED", book: "own", marketKey: String(priced.k || ""), line: numOrNull(priced.line), capturedAt: Number(rec.at) || null, quoteAt: null }
    : shadow ? { status: "PRICED", book: String(shadow.shadowPrice.book || "unknown"), marketKey: String(shadow.k || ""), line: numOrNull(shadow.line), capturedAt: Number(rec.at) || null, quoteAt: numOrNull(shadow.shadowPrice.quoteAt) }
    : { status: "PRICE_MISSING", book: null, marketKey: null, line: null, capturedAt: Number(rec.at) || null, quoteAt: null };
  const core = { fixtureId: String(rec.eventId), madeAt: Number(rec.at) || null, build: String(rec.build || ""),
    modelVersion: String(rec.model || ""), flagState: Object.assign({}, EVIDENCE_FLAGS, { x5: "serve", q5: "serve", v5: "serve", t5: "serve", l5: "serve", y5: "serve", z5: "serve" }), /* Batch 4/5 shadow candidates serve nothing */
    players: { a: players[0] || null, b: players[1] || null },
    tournament: { tid: rec.tid || null, cat: rec.cat || null, league: rec.league || null, surface: rec.surface || "unknown", indoor: typeof rec.indoor === "boolean" ? rec.indoor : "unknown", bo: numOrNull(rec.bo) },
    candidates, markets, receiptRef, startAt: Number(rec.start) || null,
    observedAt: Number(rec.at) || null, knownAt: Number(rec.at) || null, fetchedAt: Number(rec.rx) || null,
    /* Batch 5: context features/venue/weather as recorded (counts/terms only, no price) */
    context: rec.context && typeof rec.context === "object" ? { features: rec.context.features || {},
      venue: rec.context.venue || null, weather: rec.context.weather || null,
      deadRubber: rec.context.deadRubber === true } : null,
    qualityFlags: [rec.bg ? "background" : null, players.some((p) => p.provisional) ? "provisional_identity" : null].filter(Boolean) };
  core.inputsHash = hashOf([core.fixtureId, core.startAt, core.players, core.markets, candidates.map((c) => c.key)]);
  core.predId = "pred-" + hashOf([core.fixtureId, core.madeAt, core.build, core.inputsHash]);
  return Object.assign({ v: 1 }, core);
}

/* append-only day shards via CAS: an existing predId/closeId is refused, never replaced */
export async function writeEvidenceRows(env, rows, kind) {
  const list = (Array.isArray(rows) ? rows : []).filter(Boolean);
  if (!list.length) return { written: 0, refused: 0 };
  let written = 0, refused = 0;
  const keyOf = (r) => r.predId || r.closeId;
  await writeRows(env, kind || "evidence/predictions", list, keyOf, (r) => Number(r.madeAt || r.capturedAt) || Date.now(),
    (ex, r) => { if (ex) { refused++; return undefined; } written++; return r; });
  return { written, refused };
}

/* replay proof: a stored row verifies its own hash and reproduces its markets exactly */
export function replayEvidence(row) {
  if (!row || !row.predId) return { ok: false, reason: "no_row", markets: [] };
  const inputsHash = hashOf([row.fixtureId, row.startAt, row.players, row.markets, (row.candidates || []).map((c) => c.key)]);
  const predId = "pred-" + hashOf([row.fixtureId, row.madeAt, row.build, inputsHash]);
  const ok = inputsHash === row.inputsHash && predId === row.predId;
  return { ok, reason: ok ? null : "hash_mismatch", markets: JSON.parse(JSON.stringify(row.markets || [])), predId: row.predId };
}

const pct = (a, b) => (b > 0 ? Math.round((100 * a) / b) : null);
/* B2.7 daily coverage report: counts and percents only, never a price value */
export function dailyCoverageReport(input) {
  const cov = (input && input.coverage) || {}, id = (input && input.identity) || {}, tn = (input && input.tournaments) || {},
    pr = (input && input.predictions) || {}, cl = (input && input.closing) || {}, puts = (input && input.puts) || {};
  return { v: 1, day: (input && input.day) || null, flags: Object.assign({}, EVIDENCE_FLAGS), retentionDays: Object.assign({}, EVIDENCE_RETENTION_DAYS),
    fixtures: cov.fixtures || 0, withLines: cov.withLines || 0, lines: cov.lines || 0,
    pricesPresent: cov.pricesPresent || 0, pricesMissing: cov.pricesMissing || 0,
    quoteAtPresent: cov.quoteAtPresent || 0, quoteAtMissing: cov.quoteAtMissing || 0, quoteAge: cov.quoteAge || {},
    surfaceKnownPct: pct(cov.surfaceKnown || 0, cov.fixtures || 0), byCat: cov.byCat || {}, byMarket: cov.byMarket || {},
    identity: id, identityResolvedPct: pct(id.resolved || 0, id.players || 0),
    tournaments: tn, registrySurfaceKnownPct: pct(tn.surfaceKnown || 0, tn.editions || 0), registryFormatKnownPct: pct(tn.formatKnown || 0, tn.editions || 0),
    predictions: pr, closing: cl,
    intervalCoverage: (input && input.intervalCoverage) || null, /* Batch 4: counts only */
    shadow: (input && input.shadow) || null, liveLearn: (input && input.liveLearn) || null, /* Batch 6 counts only */ closeCapturedPct: pct((cl.bySlot ? (cl.bySlot["T-60"] || 0) + (cl.bySlot["T-15"] || 0) + (cl.bySlot.last || 0) : 0),
      (cl.bySlot ? (cl.bySlot["T-60"] || 0) + (cl.bySlot["T-15"] || 0) + (cl.bySlot.last || 0) + (cl.bySlot.missed || 0) : 0)),
    puts };
}

/* Batch 3 interval coverage (owner decision 18): settled shadow/ledger records only,
   pushes and void/retired out, counted by category|market. Counts and sums only.
   An 80% interval is covering when the outcome rate of the cell stands between the
   mean lower and mean upper bound; the cell n says how much that is worth. */
export function intervalCoverageCounters(records) {
  const byCell = {};
  for (const rec of Array.isArray(records) ? records : []) {
    const sets = rec && rec.result && Array.isArray(rec.result.sets) ? rec.result.sets : null;
    if (!sets || !sets.length) continue;
    const finalSets = sets.map((s, i) => [s[0], s[1], rec.result.mtb && i === sets.length - 1 ? "mtb" : ""]);
    for (const m of Array.isArray(rec.markets) ? rec.markets : []) {
      const qLo = numOrNull(m.qLo), qHi = numOrNull(m.qHi), line = numOrNull(m.chosenLine !== undefined && m.chosenLine !== null ? m.chosenLine : m.line);
      if (qLo === null || qHi === null || line === null || !m.side || !m.k) continue;
      let g; try { g = TNEngine.gradeMarket(m.k, m.side, line, finalSets); } catch (_e) { continue; }
      if (g !== "win" && g !== "loss") continue;
      const key = String(rec.cat || rec.league || "unknown") + "|" + m.k;
      const c = byCell[key] || (byCell[key] = { n: 0, wins: 0, sumLo: 0, sumHi: 0 });
      c.n++; if (g === "win") c.wins++; c.sumLo += qLo; c.sumHi += qHi;
    }
  }
  for (const c of Object.values(byCell)) {
    c.meanLo = c.n ? c.sumLo / c.n : null; c.meanHi = c.n ? c.sumHi / c.n : null;
    c.outcomeRate = c.n ? c.wins / c.n : null;
    c.covered = c.n ? c.outcomeRate >= c.meanLo && c.outcomeRate <= c.meanHi : null;
    delete c.sumLo; delete c.sumHi;
  }
  return { v: 1, byCell };
}
