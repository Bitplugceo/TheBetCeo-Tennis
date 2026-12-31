/* Batch 3 (owner decisions 10, 16, 18 of 31 Dec 2026): 80% interval on every row,
   grade/LOCK on the lower bound, plain why labels, alternate LISTED lines only,
   interval recorded in ledger/evidence, coverage counters. Made-up answers only. */
import fs from "node:fs"; import { createRequire } from "node:module";
import { readSplit } from "../tools/split-text.mjs";
import { predictionEvidenceRow, intervalCoverageCounters } from "../worker/evidence.js";
const need = createRequire(import.meta.url), P = need("../shared/price-rule.js"), R = need("../shared/price-receipt.js");
const file = (f) => readSplit(f);
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 400))); } };
const M = 60e3, T = Date.now();
const src = file("parts/08-engine/02-v2-evaluate.js");
const cut = (a, b) => { const i = src.indexOf(a); return i < 0 ? "" : src.slice(i, src.indexOf(b, i)); };
const gradeOf = (p) => p >= 0.65 ? "A" : p >= 0.58 ? "B" : "C";

/* 1. interval attach: side chance at d-z*sig and d+z*sig, grade on qLo, evidence counts, label */
{ const code = cut("function tnSideChance(", "function tnV2HalfRows(");
  const attach = code ? new Function("tnGradeOf", code + ";return { attach: tnAttachIntervals, label: tnIntervalLabel };")(gradeOf) : null;
  const row = (o) => Object.assign({ marketKey: "tg", side: "UNDER", line: 22.5, pSide: 0.66, push: 0, pick: "UNDER 22.5", grade: "A", reason: "x." }, o);
  const shifted = (s1) => [{ marketKey: "tg", eval: { model: { s1, push: 0 } } }];
  const rows = [row()];
  if (attach) attach.attach(rows, shifted(0.60), shifted(0.30), { model: "p5", n: [120, 98], categoryN: 444, serveN: [5, 4], sigR: 0.21 });
  const r = rows[0];
  ok("80% interval stands on the row, ordered, around the chance", r.qLo > 0.39 && r.qLo < 0.41 && r.qHi > 0.69 && r.qHi < 0.71 && r.qLo < r.pSide && r.pSide > r.qHi === false, r);
  ok("grade is on the lower bound, not the point chance", r.grade === "C", r.grade);
  ok("effective-n / evidence counts stand on the row", r.nEff === 98 && r.evidence && r.evidence.categoryN === 444 && r.evidence.serveN[0] === 5, r.evidence);
  const lab = attach ? attach.label(r) : "";
  ok("plain why label: chance, range, evidence, no price", /66\.0%/.test(lab) && /range 40/.test(lab) && /120\/98/.test(lab) && !/price|paid|1\.\d\d/.test(lab), lab);
  const thin = [row({ pSide: 0.58, grade: "B" })];
  if (attach) attach.attach(thin, shifted(0.75), shifted(0.30), { model: "5", n: [4, 4], categoryN: 15, serveN: null, sigR: 0.5 });
  ok("thin evidence: wide interval, grade falls to C", thin[0].qHi - thin[0].qLo > 0.4 && thin[0].grade === "C", thin[0]);
  const noPlay = [row({ pick: "NO PLAY", grade: "" })];
  if (attach) attach.attach(noPlay, shifted(0.60), shifted(0.30), { model: "p5", n: [9, 9], categoryN: 10, serveN: null, sigR: 0.2 });
  ok("NO PLAY row still carries its interval, grade stays empty", noPlay[0].qLo > 0 && noPlay[0].grade === "", noPlay[0]); }

/* 2. alternate listed lines: main fails price, a listed line plays at its own price/receipt;
      unlisted shifted line never plays; one row per market preserved */
{ const code = cut("function tnReceipt(", "function tnV2HalfRows(");
  const sbAll = [
    { tnKey: "tg", line: 22.5, marketId: "189", specifier: "total=22.5", s1: { outcomeId: "12", open: true, paid: 1.40 }, s2: { outcomeId: "13", open: true, paid: 1.40 } },
    { tnKey: "tg", line: 23.5, marketId: "189", specifier: "total=23.5", s1: { outcomeId: "14", open: true, paid: 1.80 }, s2: { outcomeId: "15", open: true, paid: 1.80 } },
    { tnKey: "tg", line: 24.5, marketId: "189", specifier: "total=24.5", suspended: true, s1: { outcomeId: "16", open: true, paid: 2.50 }, s2: { outcomeId: "17", open: true, paid: 2.50 } }];
  const run = code ? new Function("window", "AppState", "PriceRule", "PriceReceipt", "isFiniteVal", "tnGradeOf", code + ";return { price: tnPriceRows, alt: tnAltListedRows, attach: tnAttachIntervals };")(
    { __bbSportyRaw: { eventId: "7", sbAll } }, { fixture: { eventId: "7" } }, P, R, (v) => typeof v === "number" && Number.isFinite(v), gradeOf) : null;
  const atLine = (k, line) => ({ marketKey: k, side: "UNDER", line, pSide: line === 23.5 ? 0.66 : 0.60, push: 0, pick: "UNDER " + line, grade: "A", reason: "y.", diff: 0.16, minEdge: 0.03, proj: 21.0, edge: 2.5, meta: { source: "Bangbet", at: T - M }, eval: { model: { s1: 0.34, push: 0 }, projection: 21.0 } });
  const rows = [{ marketKey: "tg", side: "UNDER", line: 22.5, pSide: 0.60, push: 0, pick: "UNDER 22.5", grade: "B", reason: "x.", meta: { source: "Bangbet", at: T - M } }];
  if (run) { run.price(rows); }
  ok("main line price does not pay: NO PLAY first", rows[0].pick === "NO PLAY", rows[0]);
  if (run) run.alt(rows, atLine);
  ok("alternate LISTED line plays, chosen line recorded, one row", rows.length === 1 && rows[0].pick === "UNDER 23.5" && rows[0].line === 23.5 && rows[0].altFromLine === 22.5, rows[0]);
  ok("its own price and receipt stand on the row, price not in the reason", rows[0].paid === 1.80 && rows[0].priceReceipt && Number(rows[0].priceReceipt.line) === 23.5 && !/1\.80|1\.8\b/.test(rows[0].reason), rows[0]);
  const dead = [{ marketKey: "tg", side: "UNDER", line: 21.5, pSide: 0.60, push: 0, pick: "NO PLAY", grade: "", reason: "z.", meta: { source: "Bangbet", at: T - M } }];
  if (run) run.alt(dead, (k, line) => Object.assign(atLine(k, line), { pick: "NO PLAY", grade: "", reason: "edge too small" }));
  ok("no listed line passing edge: stays NO PLAY, line untouched", dead[0].pick === "NO PLAY" && dead[0].line === 21.5, dead[0]); }

/* 3. interval into ledger + evidence fields (qLo/qHi no longer null) */
{ const led = file("parts/06-form-and-meetings/01-v2-ledger-record.js");
  ok("ledger market carries qLo/qHi/nEff and the chosen line", /qLo:/.test(led) && /qHi:/.test(led) && /nEff:/.test(led) && /chosenLine:/.test(led));
  const rec = { eventId: "sr:match:9", start: T + 3600e3, at: T, build: "tn-test", league: "ATP - X", cat: "ATP", model: "p5", players: ["Alpha, Al", "Beta, Bo"],
    markets: [{ k: "tg", line: 22.5, chosenLine: 23.5, s1: 0.40, qLo: 0.50, qHi: 0.70, nEff: 98, push: 0, proj: 21.0, pick: "UNDER 23.5", side: "UNDER" }], windows: {} };
  const row = predictionEvidenceRow(rec);
  ok("evidence row carries the interval, nEff and chosen line, still no price", row.markets[0].qLo === 0.50 && row.markets[0].qHi === 0.70 && row.markets[0].nEff === 98 && row.markets[0].chosenLine === 23.5, row.markets[0]); }

/* 4. coverage counters by league/market vs settled, counts/sums only */
{ const recs = [
    { cat: "ATP", result: { sets: [[6, 4], [6, 4]] }, markets: [{ k: "tg", line: 22.5, side: "UNDER", qLo: 0.50, qHi: 0.70 }] },
    { cat: "ATP", result: { sets: [[7, 6], [7, 6]] }, markets: [{ k: "tg", line: 22.5, side: "UNDER", qLo: 0.50, qHi: 0.70 }] },
    { cat: "WTA", result: null, markets: [{ k: "tg", line: 20.5, side: "OVER", qLo: 0.40, qHi: 0.60 }] },
    { cat: "ATP", result: { sets: [[6, 4], [6, 4]] }, markets: [{ k: "tg", line: 20, side: "UNDER", qLo: 0.50, qHi: 0.70 }] }];
  const cov = typeof intervalCoverageCounters === "function" ? intervalCoverageCounters(recs) : null;
  const cell = cov && cov.byCell && cov.byCell["ATP|tg"];
  ok("coverage counts settled only, pushes out, by league|market", !!cell && cell.n === 2 && cell.wins === 1 && Math.abs(cell.meanLo - 0.5) < 1e-9 && Math.abs(cell.meanHi - 0.7) < 1e-9 && cell.outcomeRate === 0.5 && cell.covered === true, cov); }

/* 5. wiring: run-engine attaches intervals, LOCK on qLo, why label; saved rows keep interval */
{ const run = file("parts/09-predict/05-v2-run-engine.js"), saved = file("parts/08-engine/03-saved-rows.js");
  ok("run-engine propagates sigR through the distribution and attaches intervals", /tnAttachIntervals\(/.test(run) && /1\.2816/.test(run));
  ok("LOCK chosen on the lower bound", /qLo/.test(run.slice(run.indexOf("let lock"), run.indexOf("tnLockRankChoose(rows, lock"))));
  ok("why surface shows the interval label", /tnIntervalLabel\(/.test(run));
  ok("saved rows persist and restore qLo/qHi", /ql:/.test(saved) && /qLo:/.test(saved)); }

console.log(`batch3 intervals: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
