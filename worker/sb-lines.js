/* LOCKED INPUT FILE. Owner order (21 Dec 2026): this code fetches or reads stats, fixtures or market lines. No AI model or developer may
   change, rename, refactor or "fix" it unless the owner asks for that change in their own words.
   tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed. */
import { SOON, FAR_KEEP_MS, soonYoung, soonGone } from "./aim.js";

export const SB_MARKET_IDS = ["186", "187", "188", "189", "190", "191", "202", "203", "204"];
/* a line that can stand for a real market: a whole or a half one, and not further than a match can go */
const FAR = { tg: 80, pa: 45, pb: 45, ft: 13, ts: 5, gh: 24, sh: 3, fh: 6 };
export function lineSane(tnKey, line) {
  const far = Object.prototype.hasOwnProperty.call(FAR, tnKey) ? FAR[tnKey] : 0;
  return typeof line === "number" && Math.abs(line * 2 - Math.round(line * 2)) < 1e-9 && Math.abs(line) <= far && (["gh", "sh", "fh"].includes(tnKey) || line > 0);
}
export const TN_KEYS = ["tg", "gh", "pa", "pb", "sh", "ft", "fh"];

/* Owner decisions 1-3 (31 Dec 2026): only ATP, WTA, Challenger, WTA 125, UTR, Davis Cup and Billie Jean King Cup
   may play. Exhibition and juniors are blocked by name; a category nobody can identify is NO PLAY, never a guess.
   Qualifying may play and is flagged (qualifyingOf), not blocked. */
const KNOWN_CAT = /^(atp|wta|challenger|utr|davis cup|billie jean king cup)\b/i;
export const qualifyingOf = (cat, tn) => /qualif/i.test(String(cat || "") + " " + String(tn || ""));
export function leagueBlockReason(cat, tn, home, away, source) {
  const c = String(cat || "").trim(), t = String(tn || "").trim();
  if (/^itf\b/i.test(c) || /^itf\b/i.test(t)) return "itf";
  if (/simulated|^srl\b|\bsrl\b/i.test(c) || /simulated|^srl\b|\bsrl\b/i.test(t)) return "simulated";
  if (/exhibition/i.test(c) || /exhibition/i.test(t)) return "exhibition";
  if (/\b(junior|juniors|boys|girls|youth)\b/i.test(c) || /\b(junior|juniors|boys|girls|youth)\b/i.test(t)) return "junior";
  if (/doubles/i.test(t) || /doubles/i.test(c) || /\//.test(String(home || "") + String(away || ""))) return "doubles";
  if (String(source || "").trim().toUpperCase() === "BET_GENIUS") return "itf";
  if (!KNOWN_CAT.test(c) && !KNOWN_CAT.test(t)) return "unknown";
  return "";
}
export const leagueAllowed = (cat, tn, home, away, source) => !leagueBlockReason(cat, tn, home, away, source);

/* null when the same thing stands in it twice: nobody can say then which one is meant */
export function parseSpec(s) { const o = Object.create(null); let twice = false; String(s || "").split("|").forEach((kv) => { const i = kv.indexOf("="); if (i > 0) { const k = kv.slice(0, i).trim(); if (k in o) twice = true; o[k] = kv.slice(i + 1).trim(); } }); return twice ? null : o; }
const num = (x) => { if (x == null || String(x).trim() === "") return NaN; const n = Number(x); return Number.isFinite(n) ? n : NaN; };
const isOpen = (status) => status === 0 || status === "0"; /* an empty status is not "open" */
function outcomeOf(m, ids, descRe) {
  const list = (Array.isArray(m.outcomes) ? m.outcomes : []).filter((o) => o && typeof o === "object"), mine = list.filter((o) => ids.includes(String(o.id)));
  return mine.find((o) => Number(o.isActive) === 1) /* of two copies the open one */ || mine[0] || list.find((o) => descRe.test(String(o.desc || ""))) || null;
}
function sideOf(o, marketOpen) {
  if (!o) return null;
  const odds = num(o.odds), active = marketOpen && Number(o.isActive) === 1 && odds > 1;
  return { odds: active ? odds : null, rawOdds: Number.isFinite(odds) ? odds : null, outcomeId: String(o.id), desc: String(o.desc || ""), active };
}
const descLine = (d) => { const m = String(d || "").match(/\(([+-]?\d+(?:\.\d+)?)\)/); return m ? Number(m[1]) : NaN; };

export function mapMarket(m) {
  const id = String(m && m.id || ""); if (!SB_MARKET_IDS.includes(id)) return null;
  const spec = parseSpec(m.specifier); const open = isOpen(m.status);
  if (!spec) return { issue: `market ${id} ${m.specifier}: the same thing stands twice in the specifier` };
  let tnKey = null, line = null, kind = null;
  if (id === "186" || id === "202") return null;
  if (id === "187" || id === "188") { tnKey = id === "187" ? "gh" : "sh"; kind = "hcp"; line = num(spec.hcp); }
  else if (id === "189" || id === "190" || id === "191") { tnKey = { 189: "tg", 190: "pa", 191: "pb" }[id]; kind = "total"; line = num(spec.total); }
  else {
    if (String(spec.setnr) !== "1") return null;
    if (id === "203") { tnKey = "fh"; kind = "hcp"; line = num(spec.hcp); }
    else { tnKey = "ft"; kind = "total"; line = num(spec.total); }
  }
  if (!Number.isFinite(line)) return { issue: `market ${id} ${m.specifier || ""}: no line in the specifier` };
  if (Math.abs(line * 2 - Math.round(line * 2)) > 1e-9) return { issue: `market ${id} ${m.specifier || ""}: quarter line, not supported` };
  if (!lineSane(tnKey, line)) return { issue: `market ${id} ${m.specifier || ""}: not a possible line` };
  let a, b;
  if (kind === "hcp") { a = outcomeOf(m, ["1714"], /^home\b/i); b = outcomeOf(m, ["1715"], /^away\b/i); }
  else { a = outcomeOf(m, ["12"], /^over\b/i); b = outcomeOf(m, ["13"], /^under\b/i); }
  if (!a || !b) return { issue: `market ${id} ${m.specifier || ""}: outcomes not recognised` };
  if ([a, b].some((o) => o.id == null || String(o.id).trim() === "")) return { issue: `market ${id} ${m.specifier || ""}: an outcome without a number` };
  if (kind === "hcp" && !(/^home\b/i.test(String(a.desc || "")) && /^away\b/i.test(String(b.desc || "")))) return { issue: `market ${id} ${m.specifier || ""}: home and away do not stand where they should` };
  if (kind === "hcp") { const da = descLine(a.desc), db = descLine(b.desc); if (!(Math.abs(da - line) < 1e-9 && Math.abs(db + line) < 1e-9)) return { issue: `market ${id} ${m.specifier}: outcome labels "${a.desc}" / "${b.desc}" do not match the line` }; }
  if (kind === "total") { const da = descLine(String(a.desc || "").replace(/^over\s+/i, "(") + ")"), db = descLine(String(b.desc || "").replace(/^under\s+/i, "(") + ")"); if (!(Math.abs(da - line) < 1e-9 && Math.abs(db - line) < 1e-9)) return { issue: `market ${id} ${m.specifier}: outcome labels "${a.desc}" / "${b.desc}" do not match the line` }; }
  const s1 = sideOf(a, open), s2 = sideOf(b, open);
  return { tnKey, line, marketId: id, specifier: String(m.specifier || ""), sporty: true, s1, s2, suspended: !(s1.odds && s2.odds), favourite: Number(m.favourite) === 1, verified: true, source: "SportyBet", changedAt: Number(m.lastOddsChangeTime) || null };
}

const evenest = (arr) => arr.slice().sort((x, y) => Math.abs(1 / x.s1.odds - 1 / x.s2.odds) - Math.abs(1 / y.s1.odds - 1 / y.s2.odds))[0];
export function pickMain(lines) {
  const by = {}; lines.forEach((l) => { (by[l.tnKey] = by[l.tnKey] || []).push(l); });
  const main = {};
  Object.entries(by).forEach(([k, arr]) => {
    const open = arr.filter((l) => !l.suspended);
    let m = evenest(open.filter((l) => l.favourite)) || (arr.length === 1 ? open[0] : null), how = "main line";
    if (!m && open.length) { m = evenest(open); how = "most balanced open line"; }
    if (!m) { m = arr.find((l) => l.favourite) || arr[0]; how = "suspended"; }
    main[k] = Object.assign({}, m, { mainBy: how });
  });
  return main;
}

export function compactSbEvent(e, t) {
  if (!e || !e.eventId) return { skip: "no id" };
  if (!String(e.homeTeamName || "").trim() || !String(e.awayTeamName || "").trim()) return { skip: "no name" };
  const c = (e.sport && e.sport.category) || {}; const tour = c.tournament || {};
  const cat = String(c.name || (t && t.categoryName) || ""), tn = String(tour.name || (t && t.name) || "");
  const src = e.eventSource && e.eventSource.preMatchSource && e.eventSource.preMatchSource.sourceType;
  const block = leagueBlockReason(cat, tn, e.homeTeamName, e.awayTeamName, src); if (block) return { skip: block };
  if (!isOpen(e.status)) return { skip: "not pre-match" };
  const lines = [], issues = [];
  (Array.isArray(e.markets) ? e.markets : []).forEach((m) => { const r = mapMarket(m); if (!r) return; if (r.issue) issues.push(r.issue); else lines.push(r); }); const once = onceEach(lines);
  return { ev: {
    eventId: String(e.eventId), start: Number(e.estimateStartTime) || 0, cat, catId: String(c.id || (t && t.categoryId) || ""), tid: String(tour.id || (t && t.id) || ""), tn,
    league: cat + " - " + tn, h: String(e.homeTeamName || ""), a: String(e.awayTeamName || ""), hid: e.homeTeamId || null, aid: e.awayTeamId || null,
    src: src || "", qual: qualifyingOf(cat, tn), nMarkets: Number(e.totalMarketSize) || null, main: pickMain(once), all: once, issues,
  } };
}

/* Design: lines only. Side prices are read while a list page is mapped, to tell whether a side is open and which line is
   the most balanced, and go on only at the end of the line's row, for the engine: no page shows them. The last mark says that SportyBet itself shows this very line. */
const MAIN_BY = { "main line": "main", "most balanced open line": "closest", suspended: "suspended" };
const MAIN_BY_TEXT = { main: "main line", closest: "most balanced open line", suspended: "suspended" };
const paidOf = (s) => (Number(s.odds || s.paid) > 1 ? Number(s.odds || s.paid) : null); /* the price of an open side: known to the engine, shown nowhere */
export function packLine(l) { return [l.tnKey, l.line, l.marketId, l.specifier, l.s1.outcomeId, l.s1.odds || l.s1.open ? 1 : 0, l.s2.outcomeId, l.s2.odds || l.s2.open ? 1 : 0, l.favourite ? 1 : 0, l.changedAt || null, paidOf(l.s1), paidOf(l.s2), l.sporty ? 1 : 0]; }
const word = (x) => typeof x === "string" && x !== "", soundLine = (x) => Array.isArray(x) && TN_KEYS.includes(x[0]) && typeof x[1] === "number" && Number.isFinite(x[1]) && word(String(x[2] == null ? "" : x[2])) && typeof x[3] === "string" && [x[4], x[6]].every((o) => o != null && typeof o !== "object" && word(String(o)));
export function unpackLine(x) {
  const s1 = { outcomeId: x[4], open: !!x[5], ...(x[5] && x[10] > 1 ? { paid: x[10] } : {}) }, s2 = { outcomeId: x[6], open: !!x[7], ...(x[7] && x[11] > 1 ? { paid: x[11] } : {}) };
  return { tnKey: x[0], line: x[1], marketId: x[2], specifier: x[3], s1, s2, suspended: !(x[5] && x[7]), favourite: x[8] === 1, changedAt: x[9] || null, sporty: x[12] === 1, verified: true };
}
export function lineOnlyEvent(c) { return (c.L || []).some((x) => (x[5] && x[5] !== 1) || (x[7] && x[7] !== 1) || x[5] === null || x[7] === null) ? Object.assign({}, c, { L: c.L.map((x) => { const y = x.slice(); y[5] = x[5] ? 1 : 0; y[7] = x[7] ? 1 : 0; return y; }) }) : c; }
function lineKey(l) { return l.marketId + "|" + l.specifier; }
/* a line that stands twice is kept once, the open one */
function onceEach(lines) { const by = new Map(); lines.forEach((l) => { const had = by.get(lineKey(l)); if (!had || had.suspended && !l.suspended) by.set(lineKey(l), l); }); return [...by.values()]; }
export function packEvent(ev) {
  const all = onceEach(ev.all), L = all.map(packLine), idx = new Map(all.map((l, i) => [lineKey(l), i])), M = {};
  Object.entries(ev.main).forEach(([k, m]) => { M[k] = [idx.get(lineKey(m)), MAIN_BY[m.mainBy] || "main"]; });
  return { id: ev.eventId, t: ev.start, cat: ev.cat, catId: ev.catId, tid: ev.tid, tn: ev.tn, h: ev.h, a: ev.a, hid: ev.hid, aid: ev.aid, src: ev.src, nm: ev.nMarkets, L, M, ...(ev.qual ? { ql: 1 } : {}) };
}
export function unpackEvent(c) {
  const all = (Array.isArray(c.L) ? c.L : []).map((x) => (soundLine(x) ? unpackLine(x) : null)), main = {}; /* a broken line is left out, and the others keep their place */
  Object.entries(c.M || {}).forEach(([k, v]) => { if (Array.isArray(v) && all[v[0]] && all[v[0]].tnKey === k) main[k] = Object.assign({}, all[v[0]], { mainBy: MAIN_BY_TEXT[v[1]] || v[1] }); });
  return { eventId: c.id, start: c.t, cat: c.cat, catId: c.catId, tid: c.tid, tn: c.tn, league: c.cat + " - " + c.tn, h: c.h, a: c.a, hid: c.hid, aid: c.aid, src: c.src, nMarkets: c.nm, qual: c.ql === 1 || qualifyingOf(c.cat, c.tn), main, all: all.filter(Boolean) };
}

/* the matches of these pages that are no longer to be played: one that stands in the answer twice, once started, is out */
export function begunIds(pages) {
  const out = new Set(); (pages || []).forEach((body) => { const d = body && body.data, tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []);
    tours.forEach((t) => (t && Array.isArray(t.events) ? t.events : []).forEach((e) => { if (e && e.eventId && !isOpen(e.status)) out.add(String(e.eventId)); })); }); return out;
}
export function buildSnapshot(pages, meta) {
  const events = new Map(), skipped = { itf: 0, doubles: 0, simulated: 0, "not pre-match": 0, "no id": 0, "no name": 0 }, begun = begunIds(pages);
  (pages || []).forEach((body) => {
    const d = body && body.data; const tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []);
    tours.forEach((t) => { if (!t || !Array.isArray(t.events)) { skipped["malformed event"] = (skipped["malformed event"] || 0) + 1; return; } t.events.forEach((e) => { let r; try { r = e && typeof e === "object" ? compactSbEvent(e, t) : { skip: "malformed event" }; } catch (_e) { r = { skip: "malformed event" }; } if (r.skip) { skipped[r.skip] = (skipped[r.skip] || 0) + 1; return; } if (!begun.has(r.ev.eventId)) events.set(r.ev.eventId, r.ev); }); });
  });
  const sorted = [...events.values()].sort((x, y) => x.start - y.start), list = sorted.map(packEvent), issues = sorted.flatMap((ev) => ev.issues.map((x) => ev.eventId + ": " + x)); /* of the copy that counts, not of one it took the place of */
  return Object.assign({ ok: true, v: 2, at: Date.now(), n: list.length, skipped, issues: issues.slice(0, 50), events: list }, meta || {});
}

export const PAGE_KEEP_MS = FAR_KEEP_MS;
export const START_GRACE_MS = 60 * 60e3; export function rawEventCount(body) {
  const d = body && body.data; const tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []);
  return tours.reduce((n, t) => n + (t && Array.isArray(t.events) ? t.events.length : 0), 0);
}
export function mergeSnapshotPage(prev, body, pageNum, at, size) {
  const fresh = buildSnapshot([body], {}), d = body && body.data, asked = size || 100, raw = rawEventCount(body);
  const totalNum = Number(d && d.totalNum) || 0;
  const pageSize = pageNum === 1 && raw > 0 && raw < asked && raw < totalNum ? raw : asked;
  /* without a total a full page has another one behind it */
  const nPages = Math.max(1, Math.ceil(totalNum / pageSize), totalNum > 0 || !raw ? 0 : raw >= asked ? pageNum + 1 : pageNum), inside = pageNum >= 1 && pageNum <= nPages, begun = begunIds([body]);
  const old = prev && prev.v === 2 && prev.pageAt && (prev.pageSize || 100) === pageSize ? prev : null;
  const pageAt = {}, skippedBy = {};
  if (old) Object.keys(old.pageAt).forEach((p) => { if (+p !== pageNum && +p <= nPages && at - old.pageAt[p] <= PAGE_KEEP_MS) { pageAt[p] = old.pageAt[p]; if (old.skippedBy && old.skippedBy[p]) skippedBy[p] = old.skippedBy[p]; } });
  if (inside) { pageAt[pageNum] = at; skippedBy[pageNum] = fresh.skipped; } /* a page behind the last one is no page that was read */
  const byId = new Map();
  if (old) (old.events || []).forEach((c) => { if ((c.pgAt || pageAt[c.pg]) && c.pg !== pageNum && c.t > at - START_GRACE_MS && soonYoung(c.pgAt || old.pageAt[c.pg], c.t, at) && !begun.has(String(c.id))) byId.set(c.id, c); });
  fresh.events.forEach((c) => { c.pg = pageNum; byId.set(c.id, c); });
  const events = [...byId.values()].sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1));
  const keep = new Set(events.map((c) => c.id));
  const issues = fresh.issues.concat(old ? (old.issues || []).filter((x) => keep.has(String(x).split(": ")[0]) && !fresh.issues.includes(x)) : []).slice(0, 50);
  const skipped = {}; Object.values(skippedBy).forEach((o) => Object.entries(o || {}).forEach(([k, v]) => { skipped[k] = (skipped[k] || 0) + v; }));
  const times = Object.values(pageAt), have = Object.keys(pageAt).length; if (!times.length) times.push(at);
  return { ok: true, v: 2, at: Math.min(...times), newestAt: Math.max(...times), n: events.length, skipped, skippedBy, issues, events,
    pages: have, nPages, pageSize, totalNum, pageAt, soonAt: old && old.soonAt || null, partial: have < nPages, partialReason: have < nPages ? "pages " + have + " of " + nPages + " read so far (one page per read slot: at least 10 min apart, longer while SportyBet slows the gate)" : null,
    next: pageNum >= nPages ? 1 : pageNum + 1 };
}
/* Design: the matches of the next hours take the place of their older copies and carry their own time (pgAt); every other match stays as it was read, and so do the times of the pages */
export function mergeSnapshotSoon(prev, body, answer, at) {
  const fresh = buildSnapshot([body], {}), begun = begunIds([body]), byId = new Map();
  (prev.events || []).forEach((c) => { if (c.t > at - START_GRACE_MS && soonYoung(c.pgAt || prev.pageAt[c.pg], c.t, at) && !begun.has(String(c.id)) && !soonGone(answer, c.t, at)) byId.set(c.id, c); });
  fresh.events.forEach((c) => { c.pg = SOON; c.pgAt = at; byId.set(c.id, c); });
  const events = [...byId.values()].sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1)), keep = new Set(events.map((c) => c.id)), read = new Set(fresh.events.map((c) => c.id));
  const issues = fresh.issues.concat((prev.issues || []).filter((x) => { const id = String(x).split(": ")[0]; return keep.has(id) && !read.has(id) && !fresh.issues.includes(x); })).slice(0, 50);
  return Object.assign({}, prev, { newestAt: at, soonAt: at, n: events.length, issues, events });
}

export function sportyShape(ev) {
  if (ev && ev.id && !ev.eventId) ev = unpackEvent(ev);
  return { eventId: ev.eventId, estimateStartTime: ev.start, status: 0, matchStatus: "Not start", homeTeamName: ev.h, awayTeamName: ev.a, homeTeamId: ev.hid, awayTeamId: ev.aid,
    sport: { id: "sr:sport:5", name: "Tennis", category: { id: ev.catId, name: ev.cat, tournament: { id: ev.tid, name: ev.tn } } } };
}
