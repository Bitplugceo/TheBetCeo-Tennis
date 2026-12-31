/* Split part 1 of 3 of worker/results.js (maximum-split pilot; behaviour unchanged). */

export const MARKET_KEYS = ["tg", "gh", "pa", "pb", "sh", "ft", "fh"];
/* Design: The removed markets are never stored or settled. */
export const REMOVED_MARKETS = new Set(["mw", "fw", "ts", "wt"]);

export function normName(n) { return String(n || "").replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
export function nameKey(n) { return normName(n).split(" ").filter(Boolean).sort().join(" "); }
export const isDoubles = (h, a) => /\//.test(String(h || "") + String(a || ""));
export const isSimulated = (cat) => /simulated/i.test(String(cat || ""));
export function genderOf(cat, tour) {
  const s = String(cat || "") + " " + String(tour || "");
  if (/women|ladies|girls|\bwta\b|\bw\d{2,3}\b|billie jean/i.test(s)) return "women";
  if (/\bmen\b|\batp\b|challenger|\bm\d{2,3}\b|boys|davis cup/i.test(s)) return "men";
  return "";
}

export function compactEvent(e, t) {
  e = e && typeof e === "object" ? e : {}; const c = (e && e.sport && e.sport.category) || {}; const tour = c.tournament || {};
  const cat = String(c.name || (t && t.categoryName) || ""), tn = String(tour.name || (t && t.name) || "");
  return {
    id: String(e.eventId || ""), t: Number(e.estimateStartTime) || 0, cat, tn, tid: String(tour.id || (t && t.id) || ""),
    h: String(e.homeTeamName || ""), a: String(e.awayTeamName || ""), hid: e.homeTeamId || null, aid: e.awayTeamId || null,
    st: String(e.matchStatus || ""), code: Number(e.status), ss: String(e.setScore || ""),
    ground: String((e.ground && (e.ground.name || e.ground)) || (tour.ground && (tour.ground.name || tour.ground)) || ""),
    indoor: typeof e.indoor === "boolean" ? e.indoor : /indoor/i.test(String((e.ground && (e.ground.name || e.ground)) || "")) ? true : (e.ground ? false : null),
    level: String(tour.level || e.competitionLevel || ""),
    g: (Array.isArray(e.gameScore) ? e.gameScore : []).map((x) => String(x).split(":").map(Number)),
  };
}

export const isEnded = (row) => row && row.st === "Ended";
export const isVoidStatus = (st) => /cancel|walkover|forfeit|no contest|abandon/i.test(String(st || ""));
export const isRetiredStatus = (st) => /retired|defaulted/i.test(String(st || ""));
export const isTerminal = (row) => row && (isEnded(row) || isVoidStatus(row.st) || isRetiredStatus(row.st));

export function finalOf(row) {
  if (!isEnded(row)) return null;
  const sets = (row.g || []).map((s) => (Array.isArray(s) ? [Number(s[0]), Number(s[1])] : [NaN, NaN]));
  while (sets.length > 1 && Array.isArray(row.g[sets.length - 1]) && row.g[sets.length - 1].every((x) => x === 0 || x === "0")) sets.pop(); /* a source fills up with 0-0: an empty set at the end is none */
  if (!sets.length || sets.some((s) => s.length !== 2 || !s.every((x) => Number.isInteger(x) && x >= 0) || s[0] === s[1])) return null;
  const ss = String(row.ss || "").split(":").map(Number);
  let sa = 0, sb = 0; sets.forEach((s) => { if (s[0] > s[1]) sa++; else sb++; });
  if (sa !== ss[0] || sb !== ss[1]) return null;
  const W = Math.max(sa, sb), n = sets.length;
  if ((W !== 2 && W !== 3) || Math.min(sa, sb) >= W) return null;
  let ra = 0, rb = 0, lastMtb = false;
  for (let i = 0; i < n; i++) {
    const [x, y] = sets[i], w = Math.max(x, y), l = Math.min(x, y), last = i === n - 1;
    if (ra === W || rb === W) return null;
    const decider = last && (n === 3 || n === 5) && ra === rb, mtb = decider && n === 3 && (w >= 10 && w - l >= 2 || (w === 1 && l === 0)); if (last) lastMtb = mtb;
    const ok = (w === 6 && l <= 4) || (w === 7 && (l === 5 || l === 6)) || (mtb && (w === 1 || (w - l >= 2 && (w === 10 || w - l === 2)))) || (decider && !mtb && ((w >= 8 && w - l === 2) || (w === 13 && l === 12)));
    if (!ok) return null;
    if (x > y) ra++; else rb++;
  }
  const mtb = lastMtb;
  let gA = 0, gB = 0;
  sets.forEach((s, i) => { if (mtb && i === n - 1) { if (s[0] > s[1]) gA++; else gB++; } else { gA += s[0]; gB += s[1]; } });
  return { sets, sa, sb, gA, gB, total: gA + gB, nsets: n, mtb, bestOf: W * 2 - 1 };
}

export function actualOf(mk, f) {
  if (!f) return null;
  if (mk === "tg") return f.total; if (mk === "pa") return f.gA; if (mk === "pb") return f.gB;
  if (mk === "sh") return f.sa - f.sb;
  if (mk === "gh") return f.gA - f.gB;
  const s = f.sets[0]; if (!s || (f.mtb && f.sets.length === 1)) return null;
  if (mk === "ft") return s[0] + s[1]; if (mk === "fh") return s[0] - s[1];
  return null;
}
/* the score of the part a market is about, player A first: games, sets for the set handicap, the first set for its own markets */
export function scoreOf(mk, f) {
  const s = f && f.sets && f.sets[0], two = (a, b) => (Number.isInteger(a) && Number.isInteger(b) ? a + " - " + b : undefined);
  return !f ? undefined : mk === "ft" || mk === "fh" ? (s ? two(s[0], s[1]) : undefined) : mk === "sh" ? two(f.sa, f.sb) : two(f.gA, f.gB);
}
/* the sides of each market: a handicap has two players, a total goes over or under */
export const SIDES = { tg: "OU", ft: "OU", pa: "OU", pb: "OU", gh: "AB", sh: "AB", fh: "AB" };
export const sideFits = (k, side) => { const s = Object.prototype.hasOwnProperty.call(SIDES, String(k)) ? SIDES[k] : ""; return s === "OU" ? side === "OVER" || side === "UNDER" : s === "AB" ? side === "A" || side === "B" : false; };
/* a number, or a text that is one: spaces, a list or a true are none */
export const isNumeric = (x) => (typeof x === "number" ? Number.isFinite(x) : typeof x === "string" && x.trim() !== "" && Number.isFinite(Number(x)));
export function gradeOf(p, actual) {
  if (!p || REMOVED_MARKETS.has(p.marketKey)) return null;
  if (!isNumeric(actual)) return null; const a = Number(actual), line = typeof p.line === "number" || typeof p.line === "string" && p.line.trim() !== "" ? Number(p.line) : NaN; /* a true, a list or an empty text is no line */
  if (p.side === "OVER" || p.side === "UNDER") { if (!Number.isFinite(line)) return null; return Math.abs(a - line) < 1e-9 ? "push" : (a > line) === (p.side === "OVER") ? "win" : "loss"; }
  if (p.side !== "A" && p.side !== "B") return null;
  if (!Number.isFinite(line)) return null;
  const x = a + line; if (Math.abs(x) < 1e-9) return "push"; return (x > 0) === (p.side === "A") ? "win" : "loss";
}

export const AB = new Set(["gh", "sh", "fh"]);
export const wonText = (S) => S.filter((x) => x[0] > x[1]).length + " - " + S.filter((x) => x[1] > x[0]).length;
