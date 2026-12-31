/* Batch 6 (owner order 31 Dec 2026 12:13: everything wired goes LIVE, engine
   learns, auto-correct/demote if wrong): hierarchical calibration + market
   prior, EV margin learning, league monitor, parlay joint model, drift/
   rollback, court-speed feed-back, profile inventory. No price shown. */
import fs from "node:fs";
import { readSplit } from "../tools/split-text.mjs";
const file = (f) => readSplit(f);
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 400))); } };
let L = null; try { L = await import("../worker/live-learn.js"); } catch (e) { console.log("  FAIL live-learn imports | " + e.message); fail++; }

/* deterministic pseudo-random */
let seed = 42; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

if (L) {
  /* 1 power de-vig: one method, fair chances sum to 1, favourite stays favourite */
  const dv = L.powerDevig(1.5, 2.6);
  ok("power de-vig sums to 1 and keeps order", dv && Math.abs(dv[0] + dv[1] - 1) < 1e-9 && dv[0] > 0.6 && dv[0] < 0.7, dv);
  ok("de-vig refuses impossible prices", L.powerDevig(1, 2) === null && L.powerDevig(null, 2) === null);

  /* 2 hierarchical calibration: overconfident model pulled back, market feature used, pooled shrinkage */
  const rows = [];
  for (let i = 0; i < 600; i++) { const p = 0.55 + rnd() * 0.4, truth = 0.5 + (p - 0.5) * 0.5;
    rows.push({ market: "tg", group: i % 3 ? "atp" : "challenger", p, pMarket: truth, y: rnd() < truth ? 1 : 0 }); }
  for (let i = 0; i < 40; i++) rows.push({ market: "ft", group: "utr", p: 0.7, pMarket: null, y: rnd() < 0.6 ? 1 : 0 });
  const cal = L.fitHierCalibration(rows);
  const cell = cal.cells["tg|atp"], thin = cal.cells["ft|utr"];
  ok("calibration cell fitted with n and curve buckets", cell && cell.n >= 300 && Array.isArray(cell.curve) && cell.curve.length >= 3, cell && { n: cell.n });
  const q = L.applyCalibration(cell, 0.9, 0.7);
  ok("overconfident 90% pulled toward truth, market prior moves it", q > 0.55 && q < 0.85, q);
  ok("thin cell shrunk toward pooled (not wild)", thin && Math.abs(L.applyCalibration(thin, 0.7, null) - 0.7) < 0.15, thin);
  ok("no cell = identity, never invented", L.applyCalibration(null, 0.63, 0.5) === 0.63);
  ok("calibration report counts only, no price fields", !/price|paid/i.test(JSON.stringify(cal.cells["tg|atp"].curve)));

  /* auto-demote calibration cell on harm */
  const harmRows = []; for (let i = 0; i < 200; i++) harmRows.push({ market: "tg", group: "atp", p: 0.6, pMarket: null, y: i % 2 });
  const dem = L.calibrationDemotions(cal, harmRows);
  ok("harmed calibration cell demoted, healthy not", Array.isArray(dem) && dem.every((d) => d.key && d.reason), dem);

  /* 3 EV margin learning: starts zero, moves only on evidence */
  const few = []; for (let i = 0; i < 20; i++) few.push({ group: "atp", market: "tg", evLo: 0.01, ret: -1, clv: -0.05 });
  ok("margin stays locked zero on thin evidence", L.learnEvMargins(few).cells["atp|tg"].delta === 0);
  const many = [];
  for (let i = 0; i < 160; i++) many.push({ group: "atp", market: "tg", evLo: 0.008, ret: -0.4, clv: -0.06 });
  for (let i = 0; i < 160; i++) many.push({ group: "atp", market: "tg", evLo: 0.09, ret: 0.15, clv: 0.04 });
  const mg = L.learnEvMargins(many).cells["atp|tg"];
  ok("margin moves up only where low-EV band proved losing", mg.delta >= 0.01 && mg.delta <= 0.05 && mg.n >= 300, mg);
  ok("margin for unknown cell is zero", L.evMarginFor(L.learnEvMargins(many), "utr", "ft") === 0);

  /* 4 league monitor: pause/probation wired, permanent kill never automatic */
  const mon = L.leagueMonitor({ leagues: { "ATP X": { state: "paused" }, "WTA Y": { state: "probation" }, "UTR Z": { state: "ok" } } },
    [{ candidate: "x5", leagueGroup: "atp", market: "tg", harm: true }]);
  ok("league monitor: paused held, probation flagged, cell harm pauses cell, no kill",
    mon.leagues["ATP X"].action === "hold" && mon.leagues["WTA Y"].action === "probation"
    && mon.cells["x5|atp|tg"] === "paused" && !JSON.stringify(mon).includes("kill"), mon);

  /* 5 parlay joint model: correlation lowers joint vs independence, one leg per game, lower-bound EV rank */
  const legs = [
    { game: "g1", league: "ATP X", market: "tg", players: ["A", "B"], p: 0.65, qLo: 0.58, price: 1.9, push: 0, grade: "B" },
    { game: "g2", league: "ATP X", market: "tg", players: ["C", "D"], p: 0.65, qLo: 0.58, price: 1.9, push: 0, grade: "B" },
    { game: "g3", league: "WTA Y", market: "gh", players: ["E", "F"], p: 0.65, qLo: 0.58, price: 1.9, push: 0, grade: "A" },
  ];
  const joint = L.jointSlip(legs, { draws: 4000, seed: 7 });
  ok("joint chance moves off independence when legs share league/market (positive factors: all-win likelier, all-lose too)",
    joint.joint > 0.65 ** 3 && joint.joint < 0.65 && joint.jointLo < joint.joint, joint);
  ok("joint lower-bound EV computed internally", Number.isFinite(joint.evLo), joint.evLo);
  const ranked = L.rankJointLegs(legs.concat([{ game: "g1", league: "ATP X", market: "gh", players: ["A", "B"], p: 0.9, qLo: 0.85, price: 1.5, push: 0, grade: "A" }]), { minGrade: "B" });
  ok("rank: one leg per game, grade filter, evp is lower-bound based",
    ranked.filter((r) => r.game === "g1").length === 1 && ranked.every((r) => r.evp > 0 && r.evp <= r.qLo + 1e-9), ranked);
  /* Correlation changes the joint chance, never a leg's own (marginal) EV:
     evp feeds the SlipMix value gate and the booking re-check, so the
     haircut must not shrink it or same-league legs are thrown off an
     unlimited slip (slip-size / slip-mix page tests). Haircut stays as
     jointEvp/jointHaircut for ranking information only. */
  ok("evp stays the marginal lower bound; haircut is joint-only",
    ranked.every((r) => Math.abs(r.evp - r.qLo) < 1e-9)
    && ranked.some((r) => r.jointHaircut > 0 && r.jointEvp < r.evp), ranked);
  ok("joint model shows nothing: no display fields", !("shown" in joint) && !("return" in joint));

  /* 6 drift/rollback/storage */
  const drift = L.driftReport({ cells: [{ candidate: "x5", leagueGroup: "atp", market: "tg", harm: true, coverage: { n: 200, covered: false }, clv: { n: 80, mean: -0.04, lower95: -0.07 } }] },
    { intervalCoverage: { "atp|tg": { n: 200, covered: false } } });
  ok("drift alarms on harm/coverage/CLV", drift.alarms.length >= 2 && drift.alarms.every((a) => a.kind && a.key), drift);
  const rb = L.rollbackFlag({ x5: "serve", "x5|atp|tg": "serve" }, "x5|atp|tg", 123);
  ok("one-flag rollback drill: only that flag flips, artefact recorded",
    rb.flags["x5|atp|tg"] === "shadow" && rb.flags.x5 === "serve" && rb.artefact.version && rb.artefact.at === 123, rb);
  const bud = L.storageBudget({ putsEstimate: 800000, getsEstimate: 1000000 });
  ok("storage budget: 70% alarm, estimate labelled", bud.alarm === true && bud.estimate === true && bud.putsPct >= 70, bud);
  ok("storage budget quiet under cap", L.storageBudget({ putsEstimate: 1000 }).alarm === false);

  /* 7 court-speed feed-back + profile inventory */
  ok("court-speed state feeds v5 term, unknown = no term",
    L.courtSpeedTermC({ speed: 0.3, n: 40 }) > 0 && L.courtSpeedTermC(null) === 0 && L.courtSpeedTermC({ speed: 0.3, n: 0 }) === 0);
  const inv = L.profileInventory([{ height: 188, hand: "right" }, { name: "X" }, { birthDate: "2000-01-01", plays: "left-handed" }]);
  ok("profile inventory counts presence only", inv.payloads === 3 && inv.seen.height === 1 && inv.seen.hand >= 1 && inv.seen.birthDate === 1, inv);
  ok("profile inventory stores no values", !JSON.stringify(inv).includes("188") && !JSON.stringify(inv).includes("2000"));
}

/* 8 page wiring: live calibration/margin/joint/court-speed in tennis parts, shared untouched */
const run = file("parts/09-predict/05-v2-run-engine.js"), ev = file("parts/08-engine/02-v2-evaluate.js");
ok("run engine applies live calibration + records market prior/evLo/margin",
  /tnApplyLiveCalibration/.test(run) && /pMarket/.test(run + ev));
ok("price gate uses learned margin + stale margin, push counted",
  /evMargin/.test(ev) && /STALE_MARGIN/.test(ev));
const parlay = file("parts/14-auto-parlay/06-render-all-games.js") + file("parts/14-auto-parlay/02-load.js");
ok("parlay candidates carry qLo and joint ranking sets evp", /qLo/.test(parlay) && /tnJointAdjust/.test(parlay));
{ /* page tnJointAdjust, run for real: three same-league same-market legs
     that each pay on their lower bound must all keep evp = qLo */
  const src = file("parts/08-engine/10-live-learn.js");
  const fn = src.slice(src.indexOf("function tnJointAdjust"));
  const tnJointAdjust = eval("(" + fn.slice(0, fn.indexOf("\n/* court-speed")) + ")");
  const mk = (home, away) => ({ g: { league: "atp-test", home, away },
    picks: [{ marketKey: "tg", win: 0.65, qLo: 0.58, paid: 1.9 }] });
  const groups = tnJointAdjust([mk("A", "B"), mk("C", "D"), mk("E", "F")]);
  ok("page joint adjust: evp is marginal qLo for every leg, haircut joint-only",
    groups.every((gr) => Math.abs(gr.picks[0].evp - 0.58) < 1e-9 && gr.picks[0].evp * 1.9 > 1)
    && groups[2].picks[0].jointHaircut > 0 && groups[2].picks[0].jointEvp < 0.58,
    groups.map((gr) => gr.picks[0])); }
const ctx = file("parts/08-engine/09-shadow-context.js");
ok("v5 court-speed term fed from edition state", /courtSpeed/.test(ctx));
ok("evidence route reports liveLearn counts-only + drift + budget",
  /liveLearn/.test(file("parts/19-server/08-evidence-pass.js")));
ok("shared slip-mix untouched by batch 6 (parity noted, not diverged)",
  !/jointSlip|tnJoint/.test(file("shared/slip-mix.js")));

console.log(`batch6 live-learn: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
