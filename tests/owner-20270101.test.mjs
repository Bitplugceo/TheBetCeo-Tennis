/* LOCKED #50. Owner order 1 Jan 2027 (tennis): odds out of every decision (transient only to
   identify a line and to make the Bangbet booking code), Superbet deleted,
   Bangbet lines + Bangbet code of at most 50 that she converts to SportyBet,
   SportyBet checked at market level only (market not offered = NO PLAY for
   that market only, never the whole game), percentage-point edge thresholds,
   winner never, last 5 only. */
import fs from "node:fs"; import { createRequire } from "node:module";
const need = createRequire(import.meta.url);
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 300))); } };
const read = (f) => { try { return fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"); } catch (_e) { return ""; } };

/* SportyBet market-level: line differs is fine, market absent kills only that market */
const S = new Function(read("parts/08-engine/11-sportybet-first.js") + ";return TN_SPORTY_FIRST;")();
const L = (tnKey, line, sporty) => ({ tnKey, line, sporty, marketId: "189", specifier: "total=" + line, s1: { outcomeId: "1", open: true }, s2: { outcomeId: "2", open: true } });
const cat = S.catalogue({ sbAll: [L("tg", 21.5, true), L("tg", 22.5, false), L("gh", 5.5, false), L("mw", null, true)] });
const rows = [
  { marketKey: "tg", side: "UNDER", line: 22.5, pick: "UNDER 22.5", grade: "A", reason: "x." },
  { marketKey: "gh", side: "B", line: 5.5, pick: "B +5.5", grade: "A", reason: "x." },
  { marketKey: "mw", side: "A", line: null, pick: "A", grade: "A", reason: "x." }];
S.filterRows(rows, cat);
ok("Bangbet line plays when SportyBet offers the market at another line", rows[0].pick === "UNDER 22.5" && rows[0].bookable === true, rows[0]);
ok("market not offered on SportyBet = NO PLAY that market only", rows[1].pick === "NO PLAY" && rows[0].pick !== "NO PLAY", rows[1]);
ok("winner never plays even when offered", rows[2].pick === "NO PLAY", rows[2]);

/* slip: no price anywhere in the decision, at most 50 legs */
const Mix = need("../shared/slip-mix.js");
ok("slip cap is 50", Mix.MAX === 50 && Mix.typed("999") === 50 && Mix.typed("all") === 50, Mix.MAX);
ok("a pick with no price is allowed on chance alone", Mix.allows({ p: 0.6 }) === true && Mix.allows({ p: 0.51 }) === false);
ok("worth ranks by chance, never by price", Mix.worth({ p: 0.6, price: 1.1 }) > Mix.worth({ p: 0.55, price: 9 }));
const picked = Mix.pick(Array.from({ length: 60 }, (_, i) => ({ game: i, league: "l" + i, market: "tg", p: 0.6 })), 999);
ok("slip never holds more than 50", picked.length === 50, picked.length);

/* booking worth: chance edge in percentage points, price ignored */
const Book = need("../shared/slip-book.js");
ok("worth ignores price entirely", Book.worth({ evp: 0.6 }, null) === "" && Book.worth({ evp: 0.6 }, 1.01) === "" && Book.worth({ evp: 0.51 }, 9) !== "");
ok("moved line chosen without odds gap", !/1 \/ o\.odds|gap/.test(read("shared/slip-book.js").split("function lines")[1].split("function turnedOf")[0]));

/* Bangbet code: max 50, odds only transient in the booking payload */
const Bang = need("../shared/slip-bangbet.js");
ok("Bangbet code limit is 50", Bang.LIMIT === 50);

/* Superbet deleted from every decision/reading path */
for (const f of ["worker/books-01.js", "worker/books-02.js", "worker/book-lines.js", "worker/match-list.js", "worker/books-sport.js", "parts/08-engine/11-sportybet-first.js"])
  ok("no Superbet in " + f, !/superbet/i.test(read(f)));

/* odds out of decisions: no price gate, no devig prior, no EV margin */
const ev2 = read("parts/08-engine/02-v2-evaluate-02.js");
ok("no price/EV gate in evaluate", !/PriceRule\.|needEv|STALE_MARGIN/.test(ev2));
ok("no market prior from odds", !/tnPowerDevig|tnMarketPrior|pMarket/.test(read("parts/08-engine/10-live-learn.js") + read("parts/08-engine/10-live-learn-02.js")));
ok("saved rows need no price and store none", !/PriceRule\.price\(x\.paid\)|PriceRule\.stops/.test(read("parts/08-engine/03-saved-rows.js")));
ok("main line not chosen by odds closeness", !/1 \/ x\[10\]|1 \/ v\[0\]/.test(read("worker/match-list.js") + read("worker/book-lines.js")));

/* winner never + last 5 stand */
ok("winner markets not predicted", !/k: "(mw|fw|ts|wt)"/.test(read("parts/08-engine/01-form.js")));
const R = need("../shared/one-rule.js") || globalThis.engineRule;
ok("last 5 only", (globalThis.engineRule || R).FORM === 5 && (globalThis.engineRule || R).MEETINGS === 5);


/* LOCKED #51 main line only + SportyBet market only (owner, 1 Jan 2027) */
ok("alternate-line rescue deleted", !/tnAltListedRows/.test(read("parts/08-engine/02-v2-evaluate-02.js") + read("parts/09-predict/05-v2-run-engine.js")));
const unk = [{ marketKey: "tg", side: "UNDER", line: 22.5, pick: "UNDER 22.5", grade: "A", reason: "x." }];
S.filterRows(unk, null);
ok("absent SportyBet catalogue = NO PLAY that market, never a pass", unk[0].pick === "NO PLAY" && unk[0].bookable === false, unk[0]);
ok("saved alternate-line pick is predicted again", /z\.al \|\|/.test(read("parts/08-engine/03-saved-rows.js")));
const bkM = (l, x) => Object.assign({ id: "189", specifier: "total=" + l, status: 0, outcomes: [{ id: "12", isActive: 1 }, { id: "13", isActive: 1 }] }, x || {});
const sub = Book.lines({ book: { eventId: "7", marketId: "189", specifier: "total=21.5", outcomeId: "12" },
  markets: [bkM(18.5), bkM(20.5), bkM(22.5, { favourite: 1 }), bkM(23.5)] }).map((r) => r.line);
ok("booking substitute is the main line only, no alternate low line", sub.join() === "22.5", sub);

console.log(`owner-20270101: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
