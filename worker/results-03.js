/* Split part 3 of 3 of worker/results.js (maximum-split pilot; behaviour unchanged). */
import { finalOf, genderOf, isDoubles, isSimulated, nameKey } from "./results-01.js";

export function catStats(rows, minN) {
  const by = new Map();
  rows.forEach((row) => {
    if (isDoubles(row.h, row.a)) return; const f = finalOf(row); if (!f || f.bestOf !== 3) return;
    const o = by.get(row.cat) || { n: 0, two: [], three: [], firstTwo: [], setGames: [], deciders: 0, mtbDeciders: 0 }; by.set(row.cat, o);
    o.n++;
    f.sets.forEach((s, i) => { if (!(f.mtb && i === f.nsets - 1)) o.setGames.push(s[0] + s[1]); });
    if (f.nsets === 2) o.two.push(f.total);
    else { o.deciders++; o.firstTwo.push(f.sets[0][0] + f.sets[0][1] + f.sets[1][0] + f.sets[1][1]); if (f.mtb) o.mtbDeciders++; else o.three.push(f.total); }
  });
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const out = {};
  by.forEach((o, cat) => {
    if (o.n < (minN || 1)) return;
    const p3 = o.deciders / o.n;
    const t3 = !o.deciders ? 0 : o.three.length ? mean(o.three) : mean(o.firstTwo) + mean(o.setGames); /* a kind of tournament with only two-set or only three-set matches has its numbers too */
    out[cat] = { n: o.n, avgTotal: +((1 - p3) * (o.two.length ? mean(o.two) : 0) + p3 * t3).toFixed(3), p3: +p3.toFixed(4), mtb: +(o.deciders ? o.mtbDeciders / o.deciders : 0).toFixed(4), src: "worker finals" };
  });
  return out;
}

export function fitRatings(rows, opt) {
  const lambda = (opt && opt.lambda) || 3, iters = (opt && opt.iters) || 40;
  const pools = new Map();
  rows.forEach((row) => {
    if (isDoubles(row.h, row.a) || isSimulated(row.cat)) return; const f = finalOf(row); if (!f) return; if (!nameKey(row.h) || !nameKey(row.a) || nameKey(row.h) === nameKey(row.a)) return; /* two players, each with a name */
    const g = genderOf(row.cat, row.tn) || "x"; const P = pools.get(g) || { m: [], idx: new Map(), names: [] }; pools.set(g, P);
    const id = (nm) => { const k = nameKey(nm); if (!P.idx.has(k)) { P.idx.set(k, P.names.length); P.names.push(nm); } return P.idx.get(k); };
    P.m.push([id(row.h), id(row.a), Math.log((f.gA + 0.5) / (f.gB + 0.5))]);
  });
  const out = {};
  pools.forEach((P) => {
    const N = P.names.length, r = new Float64Array(N), adj = Array.from({ length: N }, () => []);
    P.m.forEach(([i, j, y]) => { adj[i].push([j, y]); adj[j].push([i, -y]); });
    for (let it = 0; it < iters; it++) for (let i = 0; i < N; i++) { let s = 0; for (const [j, y] of adj[i]) s += y + r[j]; r[i] = s / (adj[i].length + lambda); }
    /* a player who stands in two pools (also in a mixed team cup) keeps the numbers of the one with the most matches */
    for (let i = 0; i < N; i++) { const had = out[P.names[i]]; if (!had || adj[i].length > had[1]) out[P.names[i]] = [+r[i].toFixed(4), adj[i].length]; }
  });
  return out;
}

export function shardOf(name) { const k = /^id:/.test(String(name)) ? String(name) : nameKey(name); let h = 2166136261; for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 32).toString().padStart(2, "0"); }
