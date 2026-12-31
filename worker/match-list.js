/* Design (owner's orders of 30 Dec 2026: "Let's use those 3 alone", "We should confirm all the lines together"): the one list of matches the app reads, put together from Bangbet, SportyBet and Superbet
   (book-lines.js says which line counts). It holds Bangbet's list and SportyBet's stored one, each match once: all of them use Sportradar's number for a match, so no match is looked for by its players' names,
   and a pick can be booked with the numbers it has. The timer writes the list with the lines it has kept of the last 90 minutes; a match that is opened is asked for at that moment.
   One match: { id, t: start, cat, catId, tid, tn, h, a, hid, aid, src: the bookmaker most of its lines are of, nm, L: lines (packLine in sb-lines.js), M: main lines, la: when src was read,
     lm: when a market was read, lb: whose line it is, both only where that is another one than src; ot: the main lines the others show;
     ask: 1 when a bookmaker lists the match and its lines have not been read lately } */
import { booksMeta, booksNow, booksRead, MAX_AGE_MS } from "./books.js"; import { joinGames, joinLines, sportyCopy } from "./book-lines.js"; import { leagueBlockReason, lineSane, lineOnlyEvent, qualifyingOf } from "./sb-lines.js"; import { coverageCounters } from "./evidence.js";
export const SERVED_KEY = "sb/served.json", SKEW_MS = 5 * 60e3, GRACE_MS = 60 * 60e3; /* a page read in this same pass is a little later than its beginning */
const KEYS = { 187: "gh", 188: "sh", 189: "tg", 190: "pa", 191: "pb", "203:1": "fh", "204:1": "ft" }, HCP = ["gh", "sh", "fh"], TITLE = { bangbet: "Bangbet", sportybet: "SportyBet", superbet: "Superbet" }, MANY = 8;
const num = (v) => (/(\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || "";
export function snapshotAgeMs(snap, now) {
  if (!snap || !snap.at) return Infinity;
  const pa = snap.pageAt && Object.values(snap.pageAt).map(Number).filter((x) => x > 0), oldest = pa && pa.length ? Math.min(...pa) : Number(snap.at);
  return oldest > now + SKEW_MS ? Infinity : Math.max(0, now - oldest); /* a time that is still to come is no reading */
}
/* when SportyBet showed this match last; a time that is still to come is none */
const readAt = (e, snap, now) => { const x = Number(e.pgAt) || Number(snap.pageAt && snap.pageAt[e.pg]) || Number(snap.at) || 0; return x > now + SKEW_MS ? 0 : x; };
/* a stored match of SportyBet in the shape book-lines.js reads */
const asEvent = (e) => ({ eventId: e.id, estimateStartTime: e.t, homeTeamName: e.h, awayTeamName: e.a, homeTeamId: e.hid, awayTeamId: e.aid, sport: { category: { id: e.catId, name: e.cat } }, __tid: e.tid, __tn: e.tn, __tcat: e.cat,
  markets: (Array.isArray(e.L) ? e.L : []).filter(Array.isArray).map((x) => ({ id: x[2], specifier: x[3], status: 0, outcomes: [{ id: x[4], paid: x[10], isActive: x[5] ? 1 : 0 }, { id: x[6], paid: x[11], isActive: x[7] ? 1 : 0 }] })) });
/* one joined line as the app reads it, or null: not a market of this engine, or no possible line */
function rowOf(m) {
  const set = (/(?:^|\|)setnr=(\d+)/.exec(m.specifier) || [])[1], k = KEYS[set ? m.id + ":" + set : m.id]; if (!k) return null;
  const line = Number((/(?:^|\|)(?:hcp|total)=([+-]?[\d.]+)/.exec(m.specifier) || [])[1]), [a, b] = m.outcomes || [], price = (o) => (o && o.isActive && Number(o.paid) > 1 ? Number(o.paid) : null); if (!a || !b || !lineSane(k, line)) return null;
  /* SportyBet names the set first; where it shows this very line its own words are used */
  return [k, line, String(m.id), m.sporty ? m.specifier : (set ? "setnr=" + set + "|" : "") + (HCP.includes(k) ? "hcp=" : "total=") + line, String(a.id), price(a) ? 1 : 0, String(b.id), price(b) ? 1 : 0, m.favourite ? 1 : 0, null, price(a), price(b), m.sporty ? 1 : 0];
}
/* g: the match as joinGames has it; own: SportyBet's stored copy or null; copies: what is kept of it; name: the words for its tournament; known: Bangbet's note of the match */
/* One line-sanity rule for all three books, before the join (owner decision 16, 31 Dec 2026): first-set markets
   203/204 accept set 1 only, and every line must be a whole/half line a match can reach (lineSane). A quarter or
   set-2 line from any bookmaker neither serves nor confirms another book's main line. */
const saneKey = (key) => { const [box, rest] = String(key).split("|"), [id, part] = box.split(":");
  if ((id === "203" || id === "204") && part !== "1") return false;
  const k = KEYS[part ? id + ":" + part : id] || (id === "314" ? "ts" : null);
  return !k || lineSane(k, Number(rest)); };
const cleanCopy = (c) => { if (!c || typeof c !== "object") return c;
  const pick = (o) => o && typeof o === "object" ? Object.fromEntries(Object.entries(o).filter(([k]) => saneKey(k))) : o;
  return Object.assign({}, c, { p: pick(c.p), ...(c.shut ? { shut: pick(c.shut) } : {}) }); };
export function matchOf(g, own, copies, name, known, now) {
  const J = joinLines((copies || []).map(cleanCopy), { home: g.home, away: g.away }, now, true), L = [], M = {}, lm = {}, lb = {}, ot = {}, even = {};
  /* Batch 2 keep-field: SportyBet's own quote time (packed index 9) was dropped by the join. It is kept
     only on the very line SportyBet showed (same market and specifier); another book's line keeps null. */
  const quoteAt = new Map(((own && own.L) || []).filter(Array.isArray).map((x) => [String(x[2]) + "|" + String(x[3]), Number(x[9]) || null]));
  for (const m of J ? J.markets : []) { const x = rowOf(m); if (!x) continue; if (m.book === "sportybet") x[9] = quoteAt.get(String(m.id) + "|" + String(m.specifier)) || null; const k = x[0], open = x[5] && x[7], gap = m.favourite ? -1 : open ? Math.abs(1 / x[10] - 1 / x[11]) : 9; L.push(x);
    if (!(even[k] <= gap)) { even[k] = gap; M[k] = [L.length - 1, open ? "main" : "suspended"]; if (m.others) ot[k] = m.others; else delete ot[k]; } if (m.book !== J.lead) { lm[k] = m.at; lb[k] = TITLE[m.book] || m.book; } }
  /* SportyBet-listed alternate ladder: the join takes a whole box from the newest
     book, so SportyBet alternate/suspended lines it alone lists would vanish and
     the alternate-line rule could never play them. Merge SportyBet's own packed
     lines back in flagged sporty=1 (offered universe); fill lines stay sporty=0.
     No new request: own is the stored SportyBet copy already read. */
  const ownPgAt = Number(own && own.pgAt) || 0;
  for (const x of (own && Array.isArray(own.L) ? own.L : [])) { if (!Array.isArray(x)) continue;
    /* a future-dated SportyBet reading is no reading (locked-lines): its lines
       must not re-enter through the alternate merge. A stale/future quote on
       the line itself is likewise refused; unknown quote time stays unknown. */
    if (ownPgAt > now + SKEW_MS) break;
    const qAt = Number(x[9]) || 0;
    if (qAt > now + SKEW_MS || (qAt > 0 && now - qAt > MAX_AGE_MS)) continue;
    const setnr = (/(?:^|\|)setnr=(\d+)/.exec(String(x[3] || "")) || [])[1];
    if (KEYS[setnr ? x[2] + ":" + setnr : x[2]] !== x[0] || !lineSane(x[0], Number(x[1]))) continue;
    const had = L.find((y) => y[0] === x[0] && Number(y[1]) === Number(x[1]));
    if (had) had[12] = 1; /* offered flag only: a fill price keeps its own (null) quote time */
    else L.push(Object.assign(x.slice(), { 12: 1 })); }
  for (const k of Object.keys(M)) for (const x of L) if (x[0] === k) x[8] = x === L[M[k][0]] ? 1 : 0;
  const e = { id: "sr:match:" + g.id, t: g.at, cat: own && own.cat || g.cn, catId: own && own.catId || (g.c ? "sr:category:" + g.c : ""), tid: own && own.tid || (g.t ? "sr:tournament:" + g.t : ""), tn: own && own.tn || g.tn, h: g.home, a: g.away,
    hid: own && own.hid || (g.hi ? "sr:competitor:" + g.hi : null), aid: own && own.aid || (g.ai ? "sr:competitor:" + g.ai : null), src: J ? J.leadName : own ? "SportyBet" : "Bangbet", nm: own && own.nm || null, L, M, la: J ? J.at : 0 };
  if (Object.keys(lb).length) Object.assign(e, { lm, lb }); if (Object.keys(ot).length) e.ot = ot;
  if (qualifyingOf(e.cat, e.tn)) e.ql = 1; /* qualifying flagged, not blocked (owner decision 2) */
  /* nothing kept: it is asked for when it is opened. A match Bangbet was read for and showed no more than a winner has nothing to ask for */
  if (!L.length && !(known && known.k > 0 && Number(known.n) <= 1)) e.ask = 1;
  return Object.assign(e, name);
}
/* one name for each tournament number, whoever lists the match: its record is not split in two. SportyBet's words go first */
const namesOf = (snap, G) => { const name = Object.create(null); for (const e of (snap && snap.events) || []) if (e.tid && e.tn && !name[e.tid]) name[e.tid] = { cat: e.cat, tn: e.tn }; for (const g of G) { const t = "sr:tournament:" + g.t; if (g.t && g.tn && !name[t]) name[t] = { cat: g.cn, tn: g.tn }; } return name; };
const known = (all, id) => all && all.bangbet && all.bangbet.games && all.bangbet.games[id] || null;
/* the whole list, or null when neither has one. memo: the kept copies of this pass, read once */
export async function servedList(bucket, snap, now, memo = new Map()) {
  const env = { BRAIN_BUCKET: bucket }, all = await booksMeta(env, now), mine = new Map(((snap && snap.events) || []).map((e) => [num(e.id), e])), games = joinGames(all, [...mine.values()].map(asEvent), now).filter((g) => mine.has(g.id) || !leagueBlockReason(g.cn, g.tn, g.home, g.away, ""));
  if (!snap && !games.length) return null; const name = namesOf(snap, games);
  /* only what the timer has kept lately is read */
  const left = games.filter((g) => !memo.has(g.id) && ["bangbet", "superbet"].some((n) => { const m = all[n] && all[n].games && all[n].games[g.id]; return m && now - Number(m.k) <= MAX_AGE_MS; }));
  await Promise.all(Array.from({ length: MANY }, async () => { while (left.length) { const id = left.shift().id; memo.set(id, await booksRead(env, id, now)); } }));
  const events = games.map((g) => { const e = mine.get(g.id); return matchOf(g, e, [...(memo.get(g.id) || []), ...(e ? [sportyCopy(asEvent(e), readAt(e, snap, now))] : [])], name[(e && e.tid) || "sr:tournament:" + g.t], known(all, g.id), now); });
  /* a match often begins late: for an hour after its time it stays as SportyBet showed it last */
  for (const e of mine.values()) if (!(e.t > now) && e.t > now - GRACE_MS && now - readAt(e, snap, now) <= MAX_AGE_MS) { const c = Object.assign({}, lineOnlyEvent(e), { src: "SportyBet", la: readAt(e, snap, now) }, name[e.tid]); c.L = (c.L || []).map((x) => Object.assign(x.slice(), { 12: 1 })); events.push(c); }
  events.sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1));
  /* what is told about SportyBet's pages stands apart: it says nothing about this list */
  const sporty = {}, rest = Object.assign({}, snap || { ok: true, v: 2 }); for (const k of ["pages", "nPages", "pageSize", "totalNum", "pageAt", "partial", "partialReason", "next", "newestAt", "soonAt", "skippedBy"]) { if (k in rest) sporty[k] = rest[k]; delete rest[k]; }
  /* the number of this very list stands in front, where the route finds it without reading it all: it is another one whenever a match, a line or a time in it is */
  const at = Math.max(Number(snap && snap.at) || 0, ...events.map((e) => Number(e.la) || 0)), text = JSON.stringify(events); let ver = 2166136261; for (let i = 0; i < text.length; i++) ver = Math.imul(ver ^ text.charCodeAt(i), 16777619); ver = (ver >>> 0) || 1;
  return Object.assign({ ok: true, v: 2, ver, at }, rest, { ver, at, sporty, sportyAt: snap && snap.at || null, events, n: events.length, provider: "three-books", withLines: events.filter((e) => e.L.length).length, coverage: coverageCounters(events, now) });
}
/* one match that is opened: the bookmakers are asked now, a copy younger than a minute is good enough. null: nobody lists it */
export async function matchNow(bucket, snap, rawId, now, fresh, ask = (u, o) => fetch(u, Object.assign({ signal: AbortSignal.timeout(7000) }, o))) {
  const env = { BRAIN_BUCKET: bucket }, id = num(rawId), own = ((snap && snap.events) || []).find((e) => num(e.id) === id) || null, copies = await booksNow(env, { fetch: ask }, id, now, fresh ? 15e3 : 60e3), all = await booksMeta(env, now), b = known(all, id), k = copies.find((c) => c.book === "bangbet") || copies[0];
  const one = b ? { bangbet: { games: { [id]: b } } } : k ? { bangbet: { games: { [id]: { at: k.start, h: k.home, a: k.away, l: k.league || "", s: k.at } } } } : {}, g = joinGames(one, own ? [asEvent(own)] : [], now)[0]; if (!g || !own && leagueBlockReason(g.cn, g.tn, g.home, g.away, "")) return null;
  if (own) copies.push(sportyCopy(asEvent(own), readAt(own, snap, now))); const at = Date.now() - now < 60e3 ? Math.max(now, Date.now()) : now, e = matchOf(g, own, copies, namesOf(snap, [])[(own && own.tid) || "sr:tournament:" + g.t], null, at); delete e.ask; return e;
}
