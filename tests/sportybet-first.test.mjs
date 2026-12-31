/* LOCKED #48 SportyBet-first bookable only. */
/* SportyBet-first (owner order 31 Dec 2026): she only plays on SportyBet.
   Other books fill lines/prices inside the SportyBet universe only, never expand it. */
import fs from "node:fs";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 300))); } };
let src = ""; try { src = fs.readFileSync(new URL("../parts/08-engine/11-sportybet-first.js", import.meta.url), "utf8"); } catch (_e) {}
const S = src ? new Function(src + ";return TN_SPORTY_FIRST;")() : null;
const L = (tnKey, line, sporty, o) => Object.assign({ tnKey, line, sporty, marketId: "189", specifier: "total=" + line, s1: { outcomeId: "1", open: true, paid: 1.9 }, s2: { outcomeId: "2", open: true, paid: 1.9 } }, o || {});
/* UTR observed 31 Dec 2026: SportyBet winner/set/correct-score only; handicap/total from other books */
const raw = { eventId: "7", at: 1000, sbAll: [L("mw", null, true), L("gh", 5.5, false), L("tg", 22.5, false), L("tg", 21.5, true), L("pa", 12.5, false)] };
const cat = S && S.catalogue(raw);
ok("catalogue records SportyBet-offered markets+lines only", cat && cat.known && cat.offered("tg", 21.5) && !cat.offered("tg", 22.5) && !cat.offered("gh", 5.5), cat && [...cat.keys]);
ok("winner offered is recorded but never playable (locked)", cat && cat.offered("mw", null) && !S.playableKey("mw") && S.playableKey("tg"));
const rows = [
  { marketKey: "gh", side: "B", line: 5.5, pick: "B +5.5", grade: "A", reason: "x." },
  { marketKey: "tg", side: "UNDER", line: 21.5, pick: "UNDER 21.5", grade: "A", reason: "x." },
  { marketKey: "pa", side: "OVER", line: 12.5, pick: "OVER 12.5", grade: "B", reason: "x." }];
if (S) S.filterRows(rows, cat);
ok("non-offered pick becomes NO PLAY with plain reason + label", rows[0].pick === "NO PLAY" && /not offered on SportyBet/.test(rows[0].reason) && rows[0].bookable === false && /Not offered/.test(rows[0].bookableLabel), rows[0]);
ok("offered pick stays, labelled bookable", rows[1].pick === "UNDER 21.5" && rows[1].bookable === true && /Bookable on SportyBet/.test(rows[1].bookableLabel), rows[1]);
ok("backup/alternate non-offered also NO PLAY", rows[2].pick === "NO PLAY", rows[2]);
ok("fill-only: other book may fill offered market, never introduce", S && S.fillAllowed(cat, "tg", 21.5) && !S.fillAllowed(cat, "gh", 5.5) && !S.fillAllowed(cat, "tg", 22.5));
ok("unknown catalogue (no sporty flags) does not invent offers", S && !S.catalogue({ sbAll: [{ tnKey: "tg", line: 22.5 }] }).known);
/* rate-limit guard: budget, spacing, cache reuse, backoff stops calling */
const g = S && S.guard({ dailyCap: 3, spacingMs: 60000, ttlMs: 240000 });
ok("fresh cache reused, no call", g && !g.shouldCall(100000, 50000).call);
ok("stale cache + budget + spacing allows one call", g && g.shouldCall(400000, 50000).call);
if (g) { g.recordCall(400000); g.recordCall(460000); g.recordCall(520000); }
ok("daily budget stops calls, degrade to cache", g && !g.shouldCall(900000, 50000).call && g.shouldCall(900000, 50000).why === "budget");
const g2 = S && S.guard({ dailyCap: 150, spacingMs: 60000, ttlMs: 240000 });
if (g2) { g2.recordCall(0); g2.recordRefusal(1000); }
ok("refusal backoff: stop calling until window", g2 && !g2.shouldCall(120000, 0).call && g2.shouldCall(120000, 0).why === "backoff" && g2.shouldCall(4000000, 0).call);
console.log(`sportybet-first: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
