/* === SLIP-MIX BEGIN === */
/* Design (owner order 1 Jan 2027): odds are out of every decision. The slip
   holds picks by win chance alone: a pick stands when its chance beats 50%
   by the percentage-point edge it needed (need, default 3 points), strongest
   first, league/market repeats counting one point less. At most 50 legs:
   one Bangbet booking code, which she converts to SportyBet. No price is
   read, kept or shown here. */
(function (root, make) { var m = make(); if (typeof module === "object" && module.exports) module.exports = m; root.SlipMix = m; })(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  var MAX = 50, REPEAT = 0.01, EDGE = 0.03;
  function num(v) { return typeof v === "number" && isFinite(v) ? v : NaN; }
  /* p: the win chance without the part that ends level, 0 to 1; need: the
     percentage-point edge over 50% this pick had to clear (default 3) */
  function edgePts(x) { var c = num(x && x.p); return c > 0 && c <= 1 ? c - 0.5 : NaN; }
  function allows(x) { var need = num(x && x.need); return edgePts(x) >= (need >= 0 && need <= 0.5 ? need : EDGE) - 1e-9; }
  function worth(x) { return allows(x) ? num(x.p) : NaN; }
  /* pool: [{ game, league, market, p, price, push }] in the engine's own order: of two equals the first is taken. Returns the places in the pool of the picks for the slip, one of each game.
     trial: a market that has opened but still proves itself (probation, football): at most one such pick in a slip, and only after every other one */
  function pick(pool, legs) {
    var n = Math.min(MAX, Math.max(0, Math.floor(Number(legs)) || 0)), out = [], games = {}, L = {}, M = {}, w = pool.map(worth), late = false, tried = false;
    while (out.length < n) {
      var best = -1, top = -Infinity;
      for (var i = 0; i < pool.length; i++) { if (!(w[i] > 0) || games["g" + pool[i].game] || !!pool[i].trial !== late) continue; var v = w[i] - REPEAT * ((L["l" + pool[i].league] || 0) + (M["m" + pool[i].market] || 0)); if (v > top + 1e-9) { top = v; best = i; } }
      if (best < 0) { if (late) break; late = true; continue; } if (late) { if (tried) break; tried = true; } var y = pool[best]; out.push(best); games["g" + y.game] = 1; L["l" + y.league] = (L["l" + y.league] || 0) + 1; M["m" + y.market] = (M["m" + y.market] || 0) + 1;
    }
    return out;
  }
  /* the rows of Auto Parlay: groups [{ g, picks, main, backups }] in the engine's own order. The slip stands at the top, then the other games, last (off) what is not worth its price */
  function table(groups, legs, byTime) {
    var pool = [], first = [], rest = [], off = [];
    groups.forEach(function (gr, i) {
      var can = gr.picks.filter(function (x) { var k = x.book; return x === gr.main || !(Number(x.rank) < Number(gr.main.rank)) && !!(k && k.eventId && k.marketId && k.outcomeId); }); /* a pick of a market that is still being tested never takes the place of a real play (football: rank) */
      can.sort(function (a, b) { return Number(b === gr.main) - Number(a === gr.main); }).forEach(function (x) {
        var own = Number(x.evp != null ? x.evp : x.pAdj != null ? x.pAdj : x.win); pool.push({ i: i, x: x, game: i, league: String(gr.g.league || ""), market: String(x.marketKey || "").toLowerCase(), p: own, need: Number(x.minEdge), trial: x.trial === true });
      });
    });
    function take(gr, x) { if (gr.main !== x) { gr.main = x; gr.backups = gr.picks.filter(function (y) { return y !== x; }); } }
    if (!byTime) pick(pool, pool.length).forEach(function (k) { var gr = groups[pool[k].i]; take(gr, pool[k].x); gr.done = 1; first.push(gr); });
    var tried = first.some(function (gr) { return gr.main.trial === true; });
    groups.forEach(function (gr, i) {
      if (gr.done) { delete gr.done; return; }
      var own = pool.filter(function (y) { return y.i === i && worth(y) > 0 && !(y.trial && tried); }).sort(function (a, b) { return worth(b) - worth(a); })[0];
      if (own) { take(gr, own.x); tried = tried || own.trial; rest.push(gr); } else { gr.off = 1; off.push(gr); }
    });
    return first.concat(rest, off);
  }
  function said(off) { return off > 0 ? " · " + off + (off === 1 ? " game" : " games") + " below the edge left out" : ""; }
  /* the box "Parlay legs": All, or the number that was set. have: how many picks the slip has now. A slip of an older day kept a number of at most 8 that was no choice: it is All */
  function box(n) { return Number(n) >= MAX ? "All" : String(n); }
  function typed(v) { var t = String(v == null ? "" : v).trim(); return /^(all|0+)$/i.test(t) ? MAX : /^\d{1,3}$/.test(t) ? Math.min(MAX, Number(t)) : NaN; }
  function step(n, by, have) { var all = Number(n) >= MAX, h = Math.max(0, Number(have) || 0); if (all) return by > 0 || h < 2 ? MAX : h - 1; var to = Number(n) + by; return by > 0 && h && to >= h ? MAX : Math.max(1, Math.min(MAX, to)); }
  function keep(cfg) { var n = typed(cfg && cfg.legs); if (!cfg || cfg.noCap !== 1 || !(n >= 1)) n = MAX; return n; }
  return { box: box, typed: typed, step: step, keep: keep, MAX: MAX, REPEAT: REPEAT, EDGE: EDGE, edgePts: edgePts, allows: allows, worth: worth, pick: pick, table: table, said: said };
});
/* === SLIP-MIX END === */
