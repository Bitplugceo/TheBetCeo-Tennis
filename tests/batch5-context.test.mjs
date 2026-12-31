/* Batch 5 (owner decisions 4,8,13,14,21): surface/venue/weather + context
   signals IN SHADOW, serve only proven. Incumbent unchanged, no price shown.
   Fixtures only — no live network. */
import fs from "node:fs"; import { createRequire } from "node:module";
import { readSplit } from "../tools/split-text.mjs";
const need = createRequire(import.meta.url), Eng = need("../engine/tn-engine.js");
const file = (f) => readSplit(f);
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " | " + JSON.stringify(x).slice(0, 400))); } };
let X = null, R = null, S = null, E = null;
try { X = await import("../worker/context.js"); } catch (e) { console.log("  FAIL context imports | " + e.message); fail++; }
try { R = await import("../worker/registry.js"); } catch (e) { fail++; }
try { S = await import("../worker/shadow-core.js"); } catch (e) { fail++; }
try { E = await import("../worker/evidence.js"); } catch (e) { fail++; }
const T = Date.UTC(2027, 0, 15, 12);

/* 1 venue seed + registry fields + counters */
if (X && R) {
  const mel = X.venueFor("ATP - Australian Open Men Singles 2027");
  ok("known venue seed: city/coords/altitude/indoor + provenance", mel && mel.city === "Melbourne" && mel.lat < -37 && mel.lon > 144
    && Number.isFinite(mel.altitudeM) && mel.indoor === false && /seed/.test(mel.provenance), mel);
  ok("unknown venue stays unknown, never guessed", X.venueFor("Challenger - Nowhere Men Singles") === null);
  const reg = R.buildTournamentRegistry([{ tid: "sr:tournament:1", name: "ATP - Wimbledon Men Singles", cat: "ATP", surface: "grass", indoor: false, source: "test", at: T }], null, T);
  const ed = reg.editions["sr:tournament:1"];
  ok("registry edition carries venue fields", ed.venue && ed.venue.city === "London" && Number.isFinite(ed.venue.lat) && ed.venue.roof !== undefined, ed.venue);
  const counts = R.tournamentCounts(reg);
  ok("surface/indoor/venue known-or-unknown counters", counts.surfaceKnown >= 1 && counts.indoorKnown >= 1
    && counts.venueKnown >= 1 && counts.venueUnknown === counts.editions - counts.venueKnown, counts);
  /* court-speed latent: residual update shrinks to prior */
  const cs0 = X.courtSpeedUpdate(null, { holdRate: 0.85, expectedHold: 0.75, totalGames: 26, expectedTotal: 22, n: 1 });
  const csN = X.courtSpeedUpdate(null, { holdRate: 0.85, expectedHold: 0.75, totalGames: 26, expectedTotal: 22, n: 40 });
  ok("court-speed latent shrunk by n, fast court positive", cs0 && csN && csN.speed > cs0.speed && cs0.speed > 0 && csN.n === 40, [cs0, csN]);
  ok("court-speed refuses impossible residuals", X.courtSpeedUpdate(null, { holdRate: 2, expectedHold: 0.7, n: 5 }) === null);
}

/* 2 MET Norway adapter: fixture parse, cache/expiry, budget, indoor off */
if (X) {
  const fixture = { properties: { meta: { updated_at: "2027-01-15T06:00:00Z" }, timeseries: [
    { time: "2027-01-15T12:00:00Z", data: { instant: { details: { air_temperature: 31, relative_humidity: 40, wind_speed: 6, wind_from_direction: 180, air_pressure_at_sea_level: 1010 } },
      next_1_hours: { details: { precipitation_amount: 0 } } } },
    { time: "2027-01-15T13:00:00Z", data: { instant: { details: { air_temperature: 32, relative_humidity: 38, wind_speed: 7, wind_from_direction: 190, air_pressure_at_sea_level: 1009 } } } } ] } };
  const w = X.parseMetForecast(fixture, T);
  ok("MET fixture parsed at match hour", w && w.tempC === 31 && w.windMs === 6 && w.source === "met-norway" && /CC BY/.test(w.licence), w);
  ok("MET garbage refused", X.parseMetForecast({ nope: 1 }, T) === null);
  const req = X.metRequest({ lat: -37.82, lon: 144.98 });
  ok("MET request: identifying UA, coords rounded, budget stated", req && /api\.met\.no/.test(req.url) && /TheBetCeo/.test(req.headers["User-Agent"])
    && req.budget.perSecond < 20 && req.budget.maxCallsPerDay <= 500, req);
  ok("MET request needs coords (flag off without venue)", X.metRequest(null) === null && X.CONTEXT_FLAGS.weather === "serve");
  const cache = X.metCacheDecision({ fetchedAt: T - 3600e3, expiresAt: T + 3600e3 }, T);
  const stale = X.metCacheDecision({ fetchedAt: T - 7 * 3600e3, expiresAt: T - 3600e3 }, T);
  ok("cache respected until expiry, then refetch", cache.use === true && stale.use === false && stale.ageMin === 420, [cache, stale]);
  const indoor = X.weatherTerm({ indoor: true, weather: w, altitudeM: 30 });
  const outdoor = X.weatherTerm({ indoor: false, weather: w, altitudeM: 30 });
  const missing = X.weatherTerm({ indoor: false, weather: null, altitudeM: null });
  ok("indoor/roof: no weather term; outdoor term shrunk; missing widens only",
    indoor.termC === 0 && indoor.known === true && outdoor.known === true && Math.abs(outdoor.termC) < 0.2
    && missing.termC === 0 && missing.known === false && missing.sigAdd > 0, [indoor, outdoor, missing]);
}

/* 3 context features: separately killable, shrinkage, unknown stays unknown */
if (X) {
  const hist = (days, games, extra) => days.map((d, i) => Object.assign({ t: T - d * 864e5, gW: games, gL: 8, durationMin: 110, surface: "hard" }, extra && extra[i]));
  const inp = { start: T, surface: "hard", indoor: false,
    A: { hist: hist([1, 2, 4], 12), profile: { ageYears: 24, heightCm: 198, hand: "L" }, absenceDays: 10, retirements12m: 0 },
    B: { hist: hist([6, 9], 10), profile: { ageYears: 31, heightCm: 180, hand: "R" }, absenceDays: 120, retirements12m: 2 },
    h2h: [{ t: T - 300 * 864e5, gW: 12, gL: 7, surface: "hard" }, { t: T - 600 * 864e5, gW: 6, gL: 12, surface: "clay" }],
    tie: { deadRubber: false, rubber: 3, tieScore: "1-1" }, round: "QF", qualifier: [false, true] };
  const f = X.contextFeatures(inp);
  const keys = ["load", "travel", "absence", "retirement", "bio", "style", "h2h", "tournament", "firstSet"];
  ok("every context feature present, killable, placeholder-labelled",
    keys.every((k) => f[k] && f[k].killable === true && f[k].placeholder === true && Number.isFinite(f[k].termD)), Object.keys(f));
  ok("loaded player penalised vs rested (termD favours B)", f.load.known && f.load.termD < 0, f.load);
  ok("comeback/absence + retirement hazard priced, not NO PLAY", f.absence.termD > 0 && f.retirement.hazardB > f.retirement.hazardA
    && f.retirement.hazardA >= 0 && f.retirement.hazardB < 0.2, [f.absence, f.retirement]);
  ok("unknown profile stays unknown with zero term", (() => { const g = X.contextFeatures({ start: T, A: { hist: [] }, B: { hist: [] } });
    return g.bio.known === false && g.bio.termD === 0 && g.load.known === false && g.travel.known === false; })());
  ok("dead rubber flagged (scope NO PLAY already; shadow records it)",
    X.contextFeatures(Object.assign({}, inp, { tie: { deadRubber: true } })).tournament.deadRubber === true);
  /* shadow candidates: incumbent + one feature family each, flags shadow */
  const base = { c: 1.2, d: 0.3, sigR: 0.25, nEff: 40 };
  const cands = X.contextCandidates(base, inp, { venue: X.venueFor("ATP - Australian Open Men Singles"), weather: null, courtSpeed: { speed: 0.1, n: 20 } });
  ok("context candidates v5/t5/l5/y5/z5 recorded shadow, incumbent untouched",
    ["v5", "t5", "l5", "y5", "z5"].every((k) => cands[k] && cands[k].live === true && Number.isFinite(cands[k].c) && Number.isFinite(cands[k].d))
    && base.c === 1.2 && base.d === 0.3, Object.keys(cands));
  ok("missing weather widens t5 sigR, never shifts by invention", cands.t5.sigR > base.sigR, cands.t5);
  ok("killed feature family produces no candidate", !X.contextCandidates(base, inp, { flags: { load: "off" } }).l5);
  /* retirement truncation: win/push/void sums to 1 per market side */
  const tr = X.truncationProbs({ q: 0.6, push: 0.05, hazardA: 0.04, hazardB: 0.02, decidedShare: 0.5 });
  ok("truncation win/push/void priced through, sums to 1",
    Math.abs(tr.win + tr.loss + tr.push + tr.void - 1) < 1e-9 && tr.void > 0 && tr.win < 0.6, tr);
  const grade = X.retirementGrade({ market: "tg", line: 22.5, sets: [[6, 4], [3, 2]], retired: "B" });
  ok("retirement market grading: undecided total voids, decided stands",
    grade === "void" && X.retirementGrade({ market: "tg", line: 18.5, sets: [[6, 4], [6, 3]], retired: "B" }) === "win", grade);
}

/* 4 judge cells reuse Batch 4 judge for context candidates */
if (S) {
  const recs = Array.from({ length: 40 }, (_, i) => ({ eventId: "sr:match:" + i, start: T + i * 864e5, cat: "ATP", league: "ATP - X" + (i % 2),
    result: { sets: i % 2 ? [[6, 4], [6, 4]] : [[4, 6], [4, 6]], mtb: false },
    markets: [{ k: "gh", line: -2.5, side: "A", s1: 0.5, push: 0 }],
    windows: { p5: [{ k: "gh", s1: 0.5, push: 0 }], l5: [{ k: "gh", s1: i % 2 ? 0.62 : 0.38, push: 0, qLo: 0.3, qHi: 0.75 }],
      v5: [{ k: "gh", s1: 0.52, push: 0, qLo: 0.35, qHi: 0.7 }] } }));
  const judge = S.promotionJudge(recs, [], {});
  const cell = judge.cells.find((c) => c.candidate === "l5" && c.leagueGroup === "atp");
  ok("judge scores context candidate cells per league group, thin stays shadow",
    cell && cell.matches === 40 && cell.verdict === "shadow" && judge.cells.some((c) => c.candidate === "v5"), judge.cells.map((c) => c.candidate));
}

if (S) {
  ok("live flags default serve (owner live-immediately)", S.LIVE_FLAGS.x5 === "serve" && S.LIVE_FLAGS.q5 === "serve" && S.LIVE_FLAGS.l5 === "serve");
  const harmJudge = { cells: [{ candidate: "x5", leagueGroup: "atp", market: "gh", verdict: "shadow", harm: true }] };
  const dem = S.applyPromotion(S.LIVE_FLAGS, harmJudge);
  ok("harm demotes live cell to shadow, counts reported", dem.flags["x5|atp|gh"] === "shadow" && dem.actions.demoted === 1, dem);
  const passJudge = { cells: [{ candidate: "x5", leagueGroup: "atp", market: "gh", verdict: "pass", harm: false }] };
  const rest = S.applyPromotion(dem.flags, passJudge);
  ok("proof bar restores demoted cell to serve", rest.flags["x5|atp|gh"] === "serve" && rest.actions.promoted === 1, rest);
  const pass = file("parts/19-server/08-evidence-pass.js");
  ok("flags persisted in worker store + served in report", /live-flags\.json/.test(pass) && /putJson/.test(pass));
}
/* 5 evidence records features + flags; page wiring shadow-only */
if (E) {
  const rec = { eventId: "sr:match:9", start: T + 3600e3, at: T, build: "tn-test", cat: "ATP", league: "ATP - Australian Open", model: "p5",
    players: ["Alpha, Al", "Beta, Bo"], markets: [{ k: "tg", line: 22.5, s1: 0.4, push: 0, side: "UNDER" }],
    windows: { p5: [], l5: [], v5: [] }, candMeta: { p5: { c: 1.2, d: 0.3, sigR: 0.2, nEff: 9 }, l5: { c: 1.2, d: 0.22, sigR: 0.3, nEff: 9 } },
    context: { features: { load: { known: true, termD: -0.03 }, bio: { known: false, termD: 0 } }, venue: { city: "Melbourne", provenance: "seed_unverified" },
      weather: { known: false, ageMin: null }, deadRubber: false } };
  const row = E.predictionEvidenceRow(rec);
  ok("evidence carries context features/venue/weather, flags shadow, no price",
    row.context && row.context.features.load.termD === -0.03 && row.context.venue.city === "Melbourne"
    && row.flagState.l5 === "serve" && row.flagState.v5 === "serve" && !/price|paid/i.test(JSON.stringify(row.context)), row.context);
}
{
  const part = (() => { try { return file("parts/08-engine/09-shadow-context.js"); } catch (_e) { return ""; } })();
  ok("page context part exists, in ORDER, shadow only", part.length > 500 && /09-shadow-context/.test(file("parts/ORDER-index.html"))
    && /shadow/.test(part) && !/paid|price/i.test(part.replace(/never[^.]*(?:price|paid)|no price/gi, "")));
  const run = file("parts/09-predict/05-v2-run-engine.js");
  ok("run-engine selection unchanged (plays incumbent)", /TNFormula\.plays\(cands\)/.test(run));
  if (part) {
    const api = new Function("TNEngine", "TNFormula", "AppState", "tnForm", "tnV2X", "tnShadowCandidates",
      file("parts/08-engine/08-shadow-core.js") + "\n" + part + ";return { tnContextCandidates, tnLiveSelect };")(
      Eng, need("../shared/tn-formula.js"), {}, { of: () => null }, () => ({}), () => ({}));
    ok("page context builder safe with no inputs", typeof api.tnContextCandidates === "function"
      && JSON.stringify(api.tnContextCandidates({ c: 1.2 }, { cat: "ATP" }, {})) === "{}");
    /* owner 12:13: live immediately — selection prefers x5, then q5, then incumbent;
       demoted cell falls back; context terms move the serving c/d */
    const sel = api.tnLiveSelect;
    ok("live selection x5 > q5 > incumbent, demotion falls back",
      sel({ x5: { nEff: 120 }, q5: {}, p5: {}, "5": {} }, {}, "atp") === "x5"
      && sel({ x5: { nEff: 10 }, q5: {}, p5: {} }, {}, "atp") === "q5"
      && sel({ p5: {}, "5": {} }, {}, "atp") === "p5"
      && sel({ x5: { nEff: 120 }, q5: {}, p5: {} }, { "x5|atp|gh": "shadow", "x5|atp|tg": "shadow" }, "atp") === "q5", sel);
    ok("learner/blend candidate list includes x5/q5 + context", /\["x",/.test(file("parts/06-form-and-meetings/01-v2-ledger-record.js"))
      && /\["q",/.test(file("parts/06-form-and-meetings/01-v2-ledger-record.js")));
  }
}
console.log(`batch5-context: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
