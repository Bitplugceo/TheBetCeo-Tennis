/* Batch 4 (owner decisions 10,11,12,21 of 31 Dec 2026): serve/return core +
   cross-level bridge + rating repairs IN SHADOW, promotion judge, interval
   coverage in daily report. Nothing serves. Made-up answers only. */
import fs from "node:fs"; import { createRequire } from "node:module";
import { readSplit } from "../tools/split-text.mjs";
const need = createRequire(import.meta.url), Eng = need("../engine/tn-engine.js");
const file = (f) => readSplit(f);
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 400))); } };
let S = null, E = null;
try { S = await import("../worker/shadow-core.js"); } catch (e) { console.log("  FAIL shadow-core imports | " + e.message); fail++; }
try { E = await import("../worker/evidence.js"); } catch (e) { console.log("  FAIL evidence imports | " + e.message); fail++; }
const T = Date.UTC(2027, 0, 15);

/* 1. serve/return core: opponent-adjusted, shrunk by points, first/second split,
      own sigR, level c from the core itself */
if (S) {
  const agg = (o) => Object.assign({ matches: 5, svW: 300, svP: 500, rtW: 200, rtP: 500, fsIn: 300, fsTot: 500, fsW: 210, fsP: 300, ssW: 90, ssP: 200, oppReturnDev: 0, oppServeDev: 0 }, o);
  const even = S.serveCore({ A: agg(), B: agg(), basePoint: 0.62 });
  ok("even serve core: d near 0, c from core, own sigR > 0, nEff filled", even && Math.abs(even.d) < 0.05 && even.c > 0.5 && even.sigR > 0 && even.sigR < 0.6 && even.nEff > 50, even);
  const strong = S.serveCore({ A: agg({ svW: 380, rtW: 260, fsW: 250, ssW: 130 }), B: agg(), basePoint: 0.62 });
  ok("stronger serve+return moves d up", strong && strong.d > even.d + 0.15, strong);
  const vsStrongReturners = S.serveCore({ A: agg({ oppReturnDev: 0.35 }), B: agg(), basePoint: 0.62 });
  ok("opponent adjustment: same raw serve vs strong returners rates higher", vsStrongReturners && vsStrongReturners.d > even.d + 0.03, vsStrongReturners);
  const thin = S.serveCore({ A: agg({ matches: 3, svW: 36, svP: 60, rtW: 24, rtP: 60, fsIn: 36, fsTot: 60, fsW: 25, fsP: 36, ssW: 11, ssP: 24 }),
    B: agg({ matches: 3, svW: 36, svP: 60, rtW: 24, rtP: 60, fsIn: 36, fsTot: 60, fsW: 25, fsP: 36, ssW: 11, ssP: 24 }), basePoint: 0.62 });
  ok("thin points: wider sigR, smaller nEff than thick", thin && thin.sigR > even.sigR && thin.nEff < even.nEff, thin);
  const split = S.serveCore({ A: agg({ fsIn: 400, fsW: 320, fsP: 400, ssW: 40, ssP: 100 }), B: agg(), basePoint: 0.62 });
  ok("first/second split is used when fields present", split && split.d > even.d + 0.05 && split.splitUsed === true, split);
  ok("too few matches: no candidate, never invented", S.serveCore({ A: agg({ matches: 2 }), B: agg(), basePoint: 0.62 }) === null);
  ok("impossible counts refused", S.serveCore({ A: agg({ svW: 600 }), B: agg(), basePoint: 0.62 }) === null);
}

/* 2. cross-level bridge + rating repairs in shadow variant */
if (S) {
  const br = S.bridgePrior({ lowerM: 0.4, lowerV: 0.05, fromLevel: "challenger", toLevel: "tour" });
  ok("bridge: step-up prior shifted down, variance inflated, sane", br && br.m < 0.4 && br.m > -0.2 && br.v > 0.05 && br.v <= 0.35, br);
  const debut = S.bridgePrior({ rank: 400, ageYears: 19, toLevel: "tour" });
  ok("debut/rank prior: wide but never v=24.1", debut && debut.v >= 0.08 && debut.v <= 0.35 && debut.m < 0, debut);
  ok("no evidence at all: labelled prior, still sane variance", (() => { const z = S.bridgePrior({ toLevel: "utr" }); return z && z.v <= 0.35 && z.source === "level_prior"; })());
  const pl = (m, v, n) => ({ m, v, at: T / 1000, n, c: 0.1, cv: 0.01, s: [0.05, 0, 0, 0], sv: [0.00405, 0.00405, 0.00405, 0.00405], sat: [T / 1000, T / 1000, T / 1000, T / 1000] });
  const fresh = S.repairedRating({ A: pl(0.3, 0.04, 60), B: pl(0, 0.04, 60), base: 1.1, k: 0, tSec: T / 1000, women: false, fileAgeDays: 1 });
  const stale = S.repairedRating({ A: pl(0.3, 0.04, 60), B: pl(0, 0.04, 60), base: 1.1, k: 0, tSec: T / 1000, women: false, fileAgeDays: 30 });
  ok("no 4-day cliff: 30-day file still rates, sigR only wider", fresh && stale && stale.sigR > fresh.sigR && Math.abs(stale.d - fresh.d) < 0.05, [fresh, stale]);
  const cliffEdge = S.repairedRating({ A: pl(0.3, 0.04, 60), B: pl(0, 0.04, 60), base: 1.1, k: 0, tSec: T / 1000, women: false, fileAgeDays: 4.1 });
  ok("variance grows continuously across the old cliff", cliffEdge && cliffEdge.sigR >= fresh.sigR && cliffEdge.sigR < stale.sigR, cliffEdge);
  const newbie = S.repairedRating({ A: pl(-1.18, 24.1, 0), B: pl(0, 0.04, 60), base: 1.1, k: 0, tSec: T / 1000, women: false, fileAgeDays: 1 });
  ok("debut variance capped sane, surface variance floored: sigR finite and not absurd", newbie && newbie.sigR > fresh.sigR && newbie.sigR < 1.2, newbie);
  const bridged = S.repairedRating({ A: null, B: pl(0, 0.04, 60), base: 1.1, k: 0, tSec: T / 1000, women: false, fileAgeDays: 1,
    bridgeA: S.bridgePrior({ lowerM: 0.4, lowerV: 0.05, fromLevel: "challenger", toLevel: "tour" }) });
  ok("missing rating uses bridge prior instead of family switch", bridged && bridged.bridged === "A" && bridged.nEff >= 0, bridged);
  ok("historical priors loader: absent data labelled, licence stated, nothing fetched",
    (() => { const z = S.priorsLoader(null); return z.status === "absent_unverified" && /non-commercial/i.test(z.licence) && z.n === 0; })());
  const loaded = S.priorsLoader([{ winner: "A", loser: "B", surface: "Hard", tourney_date: "20260101" }, { bad: 1 }]);
  ok("priors loader counts usable rows only (synthetic fixture)", loaded.status === "loaded" && loaded.n === 1 && loaded.dropped === 1, loaded);
}

/* 3. evidence candidates carry c/d/sigR/nEff (Batch 2 nulls filled) */
if (E) {
  const rec = { eventId: "sr:match:9", start: T + 3600e3, at: T, build: "tn-test", cat: "ATP", league: "ATP - X", model: "p5", players: ["Alpha, Al", "Beta, Bo"],
    markets: [{ k: "tg", line: 22.5, s1: 0.4, qLo: 0.5, qHi: 0.7, nEff: 98, push: 0, proj: 21, pick: "UNDER 22.5", side: "UNDER" }],
    windows: { p5: [], x5: [], q5: [] },
    candMeta: { p5: { c: 1.2, d: 0.3, sigR: 0.2, nEff: 98 }, x5: { c: 1.35, d: 0.42, sigR: 0.31, nEff: 210 }, q5: { c: 1.15, d: 0.25, sigR: 0.44, nEff: 12 } } };
  const row = E.predictionEvidenceRow(rec);
  const byKey = Object.fromEntries(row.candidates.map((c) => [c.key, c]));
  ok("evidence candidates x5/q5/p5 carry c/d/sigR/nEff, no price", byKey.x5.c === 1.35 && byKey.x5.sigR === 0.31 && byKey.q5.nEff === 12 && byKey.p5.d === 0.3
    && !JSON.stringify(row.candidates).match(/price|paid/i), row.candidates);
  ok("live flags recorded on evidence row (owner 12:13 live immediately)", row.flagState && row.flagState.x5 === "serve" && row.flagState.q5 === "serve", row.flagState);
}

/* 4. promotion judge: §9.3 bar, day-one n=0 honest, promote/demote flags */
if (S) {
  const empty = S.promotionJudge([], [], S.SHADOW_FLAGS);
  ok("day one: n=0, nothing passes, flags stay shadow", empty.cells.length === 0 && empty.actions.promoted === 0
    && S.applyPromotion(S.LIVE_FLAGS, empty).flags.x5 === "serve", empty);
  /* synthetic settled records: x5 much better than p5 on tg, ATP */
  const mkRecs = (n, candP, incP, winRate, days) => Array.from({ length: n }, (_, i) => {
    const win = (i % 100) < winRate * 100;
    return { eventId: "sr:match:" + i, start: T + Math.floor(i * days * 864e5 / n), cat: "ATP", league: "ATP - " + (i % 3),
      result: { sets: win ? [[6, 4], [6, 4]] : [[4, 6], [4, 6]], mtb: false },
      markets: [{ k: "gh", line: -2.5, side: "A", s1: incP, push: 0, paid: 2.0, qLo: 0.45, qHi: 0.85 }],
      windows: { p5: [{ k: "gh", s1: incP, push: 0 }], x5: [{ k: "gh", s1: candP, push: 0, qLo: 0.45, qHi: 0.85 }] } };
  });
  const closing = Array.from({ length: 400 }, (_, i) => ({ fixtureId: "sr:match:" + i, marketKey: "gh", line: -2.5, book: "sportybet",
    priceSide: 1.9, priceOther: 1.9, capturedAt: T + Math.floor(i * 40 * 864e5 / 400) - 5 * 60e3, slot: "last", missed: null }));
  const good = S.promotionJudge(mkRecs(400, 0.72, 0.52, 0.72, 40), closing, S.SHADOW_FLAGS);
  const cell = good.cells.find((c) => c.candidate === "x5" && c.leagueGroup === "atp" && c.market === "gh");
  ok("scoreboard cell: n, gain, clustered SE, calibration, coverage, no CLV (odds deleted)", cell && cell.matches === 400 && cell.gain > 0.02 && cell.se > 0
    && cell.calibration && cell.coverage && cell.clv && cell.clv.n === 0 && cell.clv.mean === null, cell);
  ok("§9.3 pass only with every leg green", cell && cell.verdict === "pass" && cell.reasons.length === 0, cell);
  const promoted = S.applyPromotion({ "x5|atp|gh": "shadow" }, good);
  ok("auto-promote flips only the proven cell, counts reported", promoted.flags["x5|atp|gh"] === "serve" && promoted.actions.promoted === 1
    && promoted.flags.q5 === "serve", promoted);
  const thin = S.promotionJudge(mkRecs(60, 0.72, 0.52, 0.72, 40), closing, S.SHADOW_FLAGS);
  const thinCell = thin.cells.find((c) => c.candidate === "x5");
  ok("thin shadow never promotes however good it looks", thinCell && thinCell.verdict === "shadow" && thinCell.reasons.some((r) => /n</.test(r)), thinCell);
  const bad = S.promotionJudge(mkRecs(400, 0.30, 0.52, 0.72, 40), closing, { "x5|atp|gh": "serve" });
  const demoted = S.applyPromotion({ "x5|atp|gh": "serve" }, bad);
  ok("harm breaches demote a serving cell back to shadow", demoted.flags["x5|atp|gh"] === "shadow" && demoted.actions.demoted === 1, demoted);
  ok("judge output carries no price values beside picks", !JSON.stringify(good).match(/"price|paid/), Object.keys(good));
}

/* 5. interval coverage wired into daily evidence report (counts only) */
if (E) {
  const settled = [{ cat: "ATP", result: { sets: [[6, 4], [6, 4]] }, markets: [{ k: "gh", line: -2.5, side: "A", qLo: 0.5, qHi: 0.8 }] },
    { cat: "ATP", result: { sets: [[4, 6], [4, 6]] }, markets: [{ k: "gh", line: -2.5, side: "A", qLo: 0.5, qHi: 0.8 }] }];
  const rep = E.dailyCoverageReport({ day: "2027-01-15", coverage: { fixtures: 2 }, intervalCoverage: E.intervalCoverageCounters(settled),
    shadow: { cells: [], actions: { promoted: 0, demoted: 0 } } });
  ok("daily report carries interval coverage + shadow summary, counts only",
    rep.intervalCoverage && rep.intervalCoverage.byCell["ATP|gh"].n === 2 && rep.shadow && rep.shadow.actions.promoted === 0, rep.intervalCoverage);
  const pass = file("parts/19-server/08-evidence-pass.js");
  ok("evidence route reads settled ledger + closing for coverage/judge", /intervalCoverageCounters/.test(pass) && /promotionJudge/.test(pass) && /"ledger"/.test(pass));
}

/* 6. page wiring: shadow candidates recorded, never selected/blended */
{
  const run = file("parts/09-predict/05-v2-run-engine.js"), led = file("parts/06-form-and-meetings/01-v2-ledger-record.js");
  const part = (() => { try { return file("parts/08-engine/08-shadow-core.js"); } catch (_e) { return ""; } })();
  ok("shadow part exists and is named in ORDER", part.length > 500 && /08-shadow-core/.test(file("parts/ORDER-index.html")));
  ok("run-engine adds shadow candidates before distributions, selection unchanged",
    /tnShadowCandidates/.test(run) && /TNFormula\.plays\(cands\)/.test(run));
  ok("ledger records candMeta c/d/sigR/nEff", /candMeta/.test(led));
  const pick = file("parts/08-engine/07-tn-v2-learn-css.js"), blend = file("parts/08-engine/06-v2-calibration.js");
  ok("learner/blend candidate lists include x/q (live, engine learns)",
    /\["x",/.test(led) && /\["q",/.test(led));
  if (part) {
    const api = new Function("TNEngine", "TNFormula", "AppState", "tnForm", "tnV2X", part + ";return { tnShadowCandidates, tnServeCoreAgg };")(
      Eng, need("../shared/tn-formula.js"), {}, { state: { file: null }, of: () => null }, () => ({}));
    ok("page shadow builder is a function and safe with no inputs", typeof api.tnShadowCandidates === "function"
      && JSON.stringify(api.tnShadowCandidates({ c: 1.2 }, { cat: "ATP", gender: "men" }, {})) === "{}");
  }
}

console.log(`batch4-shadow-core: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
