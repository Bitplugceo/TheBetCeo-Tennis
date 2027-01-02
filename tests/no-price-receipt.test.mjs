/* LOCKED #52 (owner, 2 Jan 2027): the price receipt is deleted entirely,
   superseding LOCKED #44. No receipt module, no tracker count, no receipt
   written to phone, server or evidence storage. Settlement is kept. */
import fs from "node:fs";
import * as E from "../worker/evidence.js";
import * as B from "../worker/backend.js";
import * as R from "../worker/results.js";
const file = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const exists = (f) => fs.existsSync(new URL("../" + f, import.meta.url));
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 400))); } };

ok("the receipt module is gone (empty stub only: the push tool cannot delete a file)", !exists("shared/price-receipt.js") || /^\/\/ Retired: price receipt deleted entirely[^\n]*\n?$/.test(file("shared/price-receipt.js")));
ok("the page order names no receipt code (stub comment only, so no shared file is forgotten)", !/PriceReceipt|PRICE-RECEIPT/.test(file("parts/ORDER-index.html")));
const page = file("index.html");
ok("the page has no receipt code or count", !/PriceReceipt|priced receipts|PRICE-RECEIPT/.test(page));
ok("the tracker shows no receipt count", !/PriceReceipt|priced receipts/.test(file("parts/10-tracked-picks/08-render-tracker.js")));

/* evidence storage: no validation, no receipt reference written */
ok("evidence exports no receipt validation", !("validateReceipt" in E) && !("RECEIPT_WHY" in E), Object.keys(E));
const now = 1800000000000;
const row = E.predictionEvidenceRow({ eventId: "sr:match:42", start: now + 3600e3, at: now, build: "tn-test", cat: "ATP", players: ["Alpha, Al", "Beta, Bo"],
  priceReceipt: { status: "PRICED", book: "sportybet", marketKey: "tg", line: 22.5, price: 1.91, capturedAt: now },
  markets: [{ k: "tg", line: 22.5, s1: 0.58, pick: "OVER", side: "OVER", paid: 1.91, priceReceipt: { price: 1.91 } }], windows: {} });
ok("an evidence row carries no receipt at all", row && !("receiptRef" in row) && !/receipt/i.test(JSON.stringify(row)), row);

/* server storage writing: an old receipt sent by a phone is dropped, never stored or served back */
const led = B.stripLedgerRow({ eventId: "sr:match:42", priceReceipt: { price: 1.91 },
  markets: [{ k: "tg", line: 22.5, priceReceipt: { price: 1.91 } }],
  windows: { p5: [{ k: "tg", priceReceipt: { price: 1.91 } }] },
  fin: { r: [{ k: "tg", priceReceipt: { price: 1.91 } }] } });
ok("a ledger row is stored with no receipt anywhere", !/priceReceipt/.test(JSON.stringify(led)), led);
ok("the pick price-drop list names the receipt", /PRICE_FIELDS = \[[^\]]*"priceReceipt"/.test(file("parts/19-server/02-picks-route.js")));

/* phone storage: a restored old pick loses its receipt before it can be saved again */
ok("a restored pick is normalised without its receipt", /delete p\.priceReceipt/.test(file("parts/10-tracked-picks/02-restore-picks.js")));

/* settlement is kept: a finished match still grades a pick with no receipt */
const settled = R.settleFromRow({ marketKey: "tg", side: "OVER", line: 17.5, bo: 3 },
  { id: "sr:match:42", st: "Ended", ss: "2:0", g: [[6, 2], [6, 4]] });
ok("settlement still grades a pick", settled && settled.status === "win" && settled.actual === 18, settled);
ok("stored settlement is still exported", typeof B.settleStored === "function" && typeof B.playedLine === "function");

console.log(`no price receipt: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
