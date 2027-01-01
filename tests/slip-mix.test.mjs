/* LOCKED #43 superseded by LOCKED #50 (1 Jan 2027). LOCKED #50 (supersedes #43): the slip is mixed over leagues and markets by
   win chance alone; odds decide nothing; at most 50 legs (one Bangbet code). */
import fs from "fs"; import { createRequire } from "module"; const need = createRequire(import.meta.url), at = (f) => new URL("../" + f, import.meta.url).pathname;
const M = { exports: {} }; new Function("module", fs.readFileSync(at("shared/slip-mix.js"), "utf8"))(M); const S = M.exports; let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } }, J = JSON.stringify;
const x = (game, league, market, p, needPts) => ({ game, league, market, p, need: needPts });
ok("edge is percentage points over 50%", Math.abs(S.edgePts({ p: 0.6 }) - 0.1) < 1e-9 && Number.isNaN(S.edgePts({ p: NaN })));
ok("on the slip only when the edge clears, price ignored", [[0.6], [0.53], [0.529], [0.7, 0.25], [0.501]].map(([p, n]) => S.allows(x(1, "a", "b", p, n))).join() === "true,true,false,false,false");
ok("cap is 50, nothing to set", S.MAX === 50 && !("ev" in S));
{ const P = [x(1, "de", "ft", 0.70), x(2, "de", "ft", 0.698), x(3, "de", "ft", 0.697), x(4, "es", "ft", 0.697), x(5, "au", "h1", 0.696)];
  ok("strongest first, then of nearly equal picks the other league and market", J(S.pick(P, 3)) === "[0,4,3]", S.pick(P, 3));
  ok("every game once, never filled up, never over 50", J(S.pick(P, 50).slice().sort()) === "[0,1,2,3,4]" && S.pick(Array.from({ length: 130 }, (_, i) => x("g" + i, "l" + i, "m" + i, 0.6)), 999).length === 50); }
{ const g = (n, league, l) => { const picks = l.map(([marketKey, win]) => ({ marketKey, win, book: { eventId: "1", marketId: "2", outcomeId: "3" } })); return { g: { key: n, league }, picks, main: picks[0], backups: picks.slice(1) }; },
  G = () => [g("a", "de", [["ft", 0.52]]), g("b", "de", [["ft", 0.69], ["h1", 0.68]]), g("c", "es", [["ft", 0.688]])], names = (t) => t.map((r) => r.g.key + r.main.marketKey + (r.off ? "-" : "")).join();
  ok("table: slip on top, below-edge game last and off", names(S.table(G(), 2)) === "bft,cft,aft-", names(S.table(G(), 2)));
  ok("head line says what is left out", S.said(2) === " · 2 games below the edge left out" && S.said(0) === ""); }
{ const many = Array.from({ length: 130 }, (_, i) => x("g" + i, "l" + i % 9, "m" + i % 5, 0.6 + i / 1000));
  ok("130 picks are 50 legs, a number she sets stays", S.pick(many, S.keep({})).length === 50 && S.keep({ legs: 12, noCap: 1 }) === 12 && S.pick(many, 12).length === 12);
  ok("box: All is 50", S.box(S.MAX) === "All" && S.typed("all") === 50 && S.typed("999") === 50 && S.typed(" 30 ") === 30 && Number.isNaN(S.typed("x"))); }
/* last look before a code: chance edge on the line of now, no price */
{ const B = need("../shared/slip-book.js"), out = [], leave = (v, why) => out.push(v.n + ": " + why),
  leg = (n, evp, more, moved) => ({ n, game: { best: { evp, movedFrom: moved } }, others: more ? () => more : undefined }),
  run = (l) => { out.length = 0; return B.paying(l, leave).map((v) => v.n).join(); };
  ok("a pick clearing its edge stays; below-edge or unknown left out and named", run([leg("a", 0.6), leg("b", 0.52), leg("c", NaN)]) === "a" && /below the edge/.test(out[0]) && /not known/.test(out[1]), out);
  ok("a moved line below its edge goes to another that clears", run([leg("a", 0.52, [leg("a2", 0.51), leg("a3", 0.58)], "OVER 160.5")]) === "a3" && !out.length);
  ok("chance on a harder line, out of our own number", Math.abs(B.chanceOn(0.6914625, 10, 5) - 0.59871) < 2e-4 && B.chanceOn(0.6, 4, 4) === 0.6); }
console.log("slip mix: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
