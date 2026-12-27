/* LOCKED INPUT FILE. Owner order (21 Dec 2026): this code fetches or reads stats, fixtures or market lines. No AI model or developer may
   change, rename, refactor or "fix" it unless the owner asks for that change in their own words.
   tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed. */

export const VERIFIED_KEYS = new Set([
  "tennis.game_handicap|gh", "tennis.set_handicap|sh", "tennis.total_games|tg",
  "tennis.game_handicap_in_set|fh", "tennis.total_games_in_set|ft",
]);

/* a line that can stand for a real market: a whole or a half one, and not further than a match can go */
const FAR = { tg: 80, pa: 45, pb: 45, ft: 13, ts: 5, gh: 24, sh: 3, fh: 6 };
export function lineSane(tnKey, line) {
  const far = Object.prototype.hasOwnProperty.call(FAR, tnKey) ? FAR[tnKey] : 0;
  return typeof line === "number" && Math.abs(line * 2 - Math.round(line * 2)) < 1e-9 && Math.abs(line) <= far && (["gh", "sh", "fh"].includes(tnKey) || line > 0);
}

export function parseKv(s) {
  const out = Object.create(null);
  String(s || "").split("&").forEach((kv) => { const i = kv.indexOf("="); if (i > 0) out[kv.slice(0, i)] = kv.slice(i + 1); });
  return out;
}
const num = (v) => { if (v == null || (typeof v === "string" && v.trim() === "")) return null; const n = Number(v); return Number.isFinite(n) ? n : null; };

export function periodOf(mk, subParams, selParams, subRaw) {
  const all = String(subRaw || "").split("&").filter((x) => x.indexOf("period=") === 0).map((x) => x.slice(7).toLowerCase());
  const k = String(mk || "").toLowerCase(), said = [];
  const one = (p) => (["ft", "match", "default", "ot"].includes(p) ? "ft" : ["s1", "set1", "1", "1st_set", "p1", "first_set"].includes(p) ? "s1" : "other");
  /* every word about the period is heard. When two of them do not say the same, the line is taken for neither */
  const own = String((selParams && selParams.period) || "").toLowerCase(); if (own) said.push(one(own));
  for (const x of [selParams, subParams]) { const nr = String((x && (x.setnr || x.set)) || ""); if (nr) said.push(nr === "1" ? "s1" : "other"); }
  if (/(^|[^a-z0-9])(1st_set|first_set|set_1|set1)([^a-z0-9]|$)/.test(k)) said.push("s1");
  const whole = (x) => x === "default" || x === "ft" || x === "match";
  /* LOCKED NOTE #2181: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  let sub = all.length > 1 ? (all.some(whole) ? "ft" : all.includes("set1") && all.every((x) => x === "set1" || x === "wo") ? "s1" : "other") : all.length ? one(all[0]) : (subParams && subParams.period ? one(String(subParams.period).toLowerCase()) : "");
  if (sub === "ft" && !own && said.includes("s1") && all.every((x) => whole(x) || x === "wo")) sub = ""; /* "default" beside a set number is only Cloudbet's usual word */
  if (sub) said.push(sub);
  return !said.length ? "ft" : said.every((x) => x === said[0]) ? said[0] : "other";
}

export function classify(mk, sub, sel) {
  const k = String(mk || "").toLowerCase();
  if (!k.startsWith("tennis.")) return null;
  const sp = parseKv(sub), pp = parseKv(sel && sel.params);
  const period = periodOf(k, sp, pp, sub);
  if (period === "other") return null;
  const hasHcp = num(pp.handicap) !== null || num(sp.handicap) !== null;
  const hasTot = num(pp.total) !== null || num(sp.total) !== null;
  const team = String(pp.team || sp.team || "").toLowerCase();
  const games = /game/.test(k), sets = /set/.test(k.replace(/1st_set|first_set|set_1|set1/g, "")) && !games;
  const winnerKey = /winner|moneyline|match_odds|to_win/.test(k) && !hasHcp && !hasTot;
  if (winnerKey) {
    const setScoped = /set/.test(k.replace(/1st_set|first_set|set_1|set1/g, ""));
    if (period === "s1") return "fw";
    return setScoped ? null : "mw";
  }
  if (hasHcp && !team) { if (games) return period === "ft" ? "gh" : "fh"; if (sets && period === "ft") return "sh"; return null; }
  if (hasTot) {
    if (games && team) { if (period !== "ft") return null; return team === "home" ? "pa" : team === "away" ? "pb" : null; }
    if (games && !team) return period === "ft" ? "tg" : "ft";
    if (sets && !team && period === "ft") return "ts";
  }
  return null;
}

export function sideOf(tnKey, outcome) {
  const o = String(outcome || "").toLowerCase();
  if (["tg", "pa", "pb", "ts", "ft"].includes(tnKey)) return o === "over" ? "s1" : o === "under" ? "s2" : null;
  return o === "home" ? "s1" : o === "away" ? "s2" : null;
}

export function mapEvent(ev) {
  /* LOCKED NOTE #2100: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #2114: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const out = [], unclassified = Object.create(null), dropped = Object.create(null), drop = (mk, why, s) => { const d = dropped[mk] || (dropped[mk] = Object.create(null)); if (!d[why]) d[why] = { n: 0, sample: { outcome: s && s.outcome, params: s && s.params } }; d[why].n++; };
  const markets = ev && ev.markets && typeof ev.markets === "object" ? ev.markets : {};
  Object.keys(markets).sort().forEach((mk) => {
    const subs = (markets[mk] && markets[mk].submarkets) || {};
    Object.keys(subs).forEach((sub) => {
      const sels = Array.isArray(subs[sub] && subs[sub].selections) ? subs[sub].selections : [];
      const anyEnabled = sels.some((s) => s && (!s.status || s.status === "SELECTION_ENABLED"));
      const groups = new Map();
      sels.forEach((s) => {
        if (!s) return;
        const tnKey = classify(mk, sub, s);
        if (!tnKey) { unclassified[mk] = unclassified[mk] || { subs: new Set(), sample: null }; unclassified[mk].subs.add(sub); unclassified[mk].sample = unclassified[mk].sample || { outcome: s.outcome, params: s.params }; return; }
        const enabled = !s.status || s.status === "SELECTION_ENABLED";
        /* LOCKED NOTE #2099: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        /* LOCKED NOTE #2115: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        const pp = parseKv(s.params), sp = parseKv(sub), what = ["gh", "sh", "fh"].includes(tnKey) ? "handicap" : "total", first = num(pp[what]); /* the first real number, also when an empty one stands before it */
        const line = tnKey === "mw" || tnKey === "fw" ? null : first !== null ? first : num(sp[what]);
        /* LOCKED NOTE #2182: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (tnKey !== "mw" && tnKey !== "fw" && !lineSane(tnKey, line)) { drop(mk, line === null ? "no line" : "not a possible line", s); return; }
        const side = sideOf(tnKey, s.outcome); if (!side) { drop(mk, "outcome not known", s); return; }
        const price = num(s.price);
        const gk = tnKey + "|" + (line === null ? "" : line);
        /* LOCKED NOTE #2169: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (!groups.has(gk)) { groups.set(gk, { tnKey, cbKey: mk, sub, line, s1: null, s2: null, suspended: false }); }
        const g = groups.get(gk);
        const odds = enabled && price > 1 && price < 1000 ? price : null, had = g[side];
        /* LOCKED NOTE #2185: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (!had || !had.on && enabled) g[side] = { odds, outcome: s.outcome, on: enabled }; /* the first one counts, an open one before a closed one */
      });
      groups.forEach((g) => {
        const say = (why) => drop(mk, why, { outcome: null, params: g.tnKey + " " + g.line }); if (!g.s1 || !g.s2) return say("one side only");
        if (anyEnabled && !g.s1.on && !g.s2.on) return say("closed on both sides");
        g.suspended = !(g.s1.on && g.s2.on); delete g.s1.on; delete g.s2.on; g.main = false; g.verified = VERIFIED_KEYS.has(g.cbKey + "|" + g.tnKey); out.push(g);
      });
    });
  });
  /* one main line for each market, out of all its groups together: the most even open one, a proven key before one that is not */
  const best = Object.create(null), even = (g) => (g.s1.odds > 1 && g.s2.odds > 1 ? Math.abs(1 / g.s1.odds - 1 / g.s2.odds) : Infinity);
  out.forEach((g) => { const b = best[g.tnKey]; if (!b || (g.verified && !b.verified) || (g.verified === b.verified && even(g) < even(b) - 1e-9)) best[g.tnKey] = g; });
  Object.values(best).forEach((g) => { g.main = true; });
  const unc = Object.create(null); Object.keys(unclassified).forEach((k) => (unc[k] = { subs: [...unclassified[k].subs].slice(0, 6), sample: unclassified[k].sample }));
  /* LOCKED NOTE #2184: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return { lines: out, unclassified: unc, dropped };
}

export function orient(lines, swapped) {
  if (!swapped) return lines.map((l) => Object.assign({}, l));
  return lines.map((l) => {
    const c = Object.assign({}, l);
    if (["mw", "fw", "gh", "sh", "fh"].includes(l.tnKey)) { c.s1 = l.s2; c.s2 = l.s1; if (l.line !== null && ["gh", "sh", "fh"].includes(l.tnKey)) c.line = -l.line; }
    if (l.tnKey === "pa") c.tnKey = "pb"; else if (l.tnKey === "pb") c.tnKey = "pa";
    return c;
  });
}

export function pickMain(lines) {
  const by = {}, out = {};
  lines.forEach((l) => { (by[l.tnKey] = by[l.tnKey] || []).push(l); });
  Object.keys(by).forEach((k) => { out[k] = by[k].find((l) => l.main) || by[k][0]; });
  return out;
}
export function withoutPrices(lines) {
  const side = (x) => (x ? { outcome: x.outcome, open: x.odds > 1 } : null);
  return lines.map((l) => Object.assign({}, l, { s1: side(l.s1), s2: side(l.s2) }));
}

/* letters that are no plain letter with a mark on it. A dj is written as dj (Djokovic) and as d (Duric): both are tried */
const LETTERS = { "\u00f8": "o", "\u00e6": "ae", "\u0153": "oe", "\u00df": "ss", "\u0142": "l", "\u00f0": "d", "\u00fe": "th", "\u0131": "i" };
export function nameScore(a, b) {
  const dj = (n) => /[\u0111\u0110]/.test(String(n || "")); return dj(a) || dj(b) ? Math.max(scoreOf(a, b, "dj"), scoreOf(a, b, "d")) : scoreOf(a, b, "d");
}
function scoreOf(a, b, DJ) {
  /* LOCKED NOTE #2159: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #2168: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const toks = (n) => String(n || "").toLowerCase().replace(/\u0111/g, DJ).replace(/[\u00f8\u00e6\u0153\u00df\u0142\u00f0\u00fe\u0131]/g, (x) => LETTERS[x]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z\s,-]/g, " ").split(/[\s,-]+/).filter(Boolean);
  const A = toks(a), B = toks(b); if (!A.some((t) => t.length >= 2) || !B.some((t) => t.length >= 2)) return 0;
  /* whole names first. A first letter is half a name: "J Sinner" is a match, "Jannik Sinner" a better one */
  const used = new Set(); let inter = 0; const leftA = [], rest = [];
  A.forEach((t) => { const i = B.findIndex((u, j) => !used.has(j) && u === t); if (i >= 0) { used.add(i); inter++; } else rest.push(t); });
  /* LOCKED NOTE #2165: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #2174: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  rest.forEach((t) => { const i = B.findIndex((u, j) => !used.has(j) && (t.length === 1 && u.startsWith(t) || u.length === 1 && t.startsWith(u))); if (i >= 0) { used.add(i); inter += 0.5; } else leftA.push(t); });
  if (!inter) return 0;
  if ((A.length === 1) !== (B.length === 1)) return Math.min(0.49, inter / Math.max(A.length, B.length)); /* a last name alone is not enough: there are brothers and sisters */
  const leftB = B.filter((_u, j) => !used.has(j));
  const score = inter / Math.max(A.length, B.length);
  /* a shared surname with a different first name (or initial) on each side is another player, not a match */
  /* LOCKED NOTE #186: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return leftA.length && leftB.length ? Math.min(score, 0.49) : score;
}
export function matchFixture(events, home, away, startMs) {
  const c = [];
  (events || []).forEach((e) => {
    const h = e.home && e.home.name, a = e.away && e.away.name; if (!h || !a || /\//.test(h + a)) return;
    /* LOCKED NOTE #2101: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* LOCKED NOTE #2145: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const st = Date.parse(e.startTime || e.cutoffTime || ""); if (!Number.isFinite(st)) return; /* without a start time nobody can say which match it is */
    const dt = Number.isFinite(startMs) ? Math.abs(st - startMs) : 0; if (dt > 6 * 3600e3) return;
    const straight = Math.min(nameScore(h, home), nameScore(a, away)), crossed = Math.min(nameScore(h, away), nameScore(a, home));
    const score = Math.max(straight, crossed); if (score < 0.5) return;
    c.push({ ev: e, swapped: crossed > straight, score, near: score - dt / 72e6 });
  });
  /* the clear one, or none: two matches of the same names just as near are not to be told apart */
  c.sort((x, y) => y.near - x.near); if (!c.length || c.length > 1 && String(c[0].ev.id) !== String(c[1].ev.id) && c[0].near - c[1].near < 0.02) return null;
  return { ev: c[0].ev, swapped: c[0].swapped, score: c[0].score };
}
