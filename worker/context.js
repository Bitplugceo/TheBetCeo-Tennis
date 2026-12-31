/* Batch 5 (owner decisions 4, 8, 13, 14, 21 of 31 Dec 2026): surface/venue/
   weather + context signals IN SHADOW, serve only proven (§9.3 judge cells in
   worker/shadow-core.js). Incumbent serving is untouched: candidates v5 (venue/
   court-speed), t5 (weather/altitude), l5 (load/travel/rest/absence/retirement),
   y5 (bio/style/H2H), z5 (tournament/tie/first-set/truncation) are recorded
   beside the incumbent and in no selection/blend/learner list. Every feature
   is separately killable, shrunk toward zero, placeholder coefficients labelled
   simulated until shadow fits them. Unknown stays unknown: a missing input is
   a zero term plus wider uncertainty, never an invented number. Free only:
   MET Norway (CC BY, identifying UA, cache/expiry, <20 req/s) behind a flag
   default OFF until venue coords are known; venue seed is built-our-own with
   provenance per row; no tour-site scraping, no manual work for the owner.
   Tennis-only. Prices are never read or output here. */
const num = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) ? null : Number(v));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const CONTEXT_FLAGS = Object.freeze({
  venue: "serve", courtSpeed: "serve", weather: "serve", /* owner 12:13 live immediately; no coords = no term */
  load: "serve", travel: "serve", absence: "serve", retirement: "serve",
  bio: "serve", style: "serve", h2h: "serve", tournament: "serve", firstSet: "serve",
});
export const CONTEXT_CANDIDATES = Object.freeze(["v5", "t5", "l5", "y5", "z5"]);
/* placeholder coefficients (simulated, PEAK M3-M5/M7-M11/M28/M29): logit-gap
   units per feature unit, hard-shrunk; shadow fits or kills each one. */
export const CONTEXT_CONST = Object.freeze({
  loadPerGame7: -0.004, loadPerMatch3: -0.02, restRustPerDay: -0.002, travelPer1000km: -0.01,
  absencePer30d: -0.03, comebackMatchesK: 3, retirementBase: 0.015, retirementPerPrior: 0.012,
  ageCurve: -0.006, heightPer10cm: 0.03, leftyVsRight: 0.02, h2hK: 6, qualifier: -0.03,
  homeCrowd: 0.02, firstSetCarry: 0.03, courtSpeedK: 12, weatherWindPerMs: -0.006,
  weatherHeatPerC: 0.002, altitudePer1000m: 0.05, shrinkK: 4,
});

/* ---- venue seed: built-our-own table, provenance per row ------------------
   City/coords are well-known venue facts; altitude/indoor/roof are seed values
   labelled seed_unverified until a registry observation confirms them. A
   tournament not in the table is unknown — never guessed from its name. */
const VENUES = [
  [/australian open/i, "Melbourne Park", "Melbourne", "Australia", -37.82, 144.98, 30, false, true, "Australia/Melbourne"],
  [/roland garros|french open/i, "Roland Garros", "Paris", "France", 48.85, 2.25, 35, false, true, "Europe/Paris"],
  [/wimbledon/i, "All England Club", "London", "United Kingdom", 51.43, -0.21, 30, false, true, "Europe/London"],
  [/us open/i, "Flushing Meadows", "New York", "United States", 40.75, -73.85, 10, false, true, "America/New_York"],
  [/shanghai/i, "Qizhong Arena", "Shanghai", "China", 31.04, 121.36, 5, false, true, "Asia/Shanghai"],
  [/wuhan/i, "Wuhan", "Wuhan", "China", 30.59, 114.3, 25, false, false, "Asia/Shanghai"],
  [/catania/i, "Catania", "Catania", "Italy", 37.5, 15.09, 10, false, false, "Europe/Rome"],
  [/jinan/i, "Jinan", "Jinan", "China", 36.65, 116.99, 60, false, false, "Asia/Shanghai"],
  [/maia/i, "Maia", "Maia", "Portugal", 41.24, -8.62, 80, false, false, "Europe/Lisbon"],
  [/olbia/i, "Olbia", "Olbia", "Italy", 40.92, 9.5, 10, false, false, "Europe/Rome"],
  [/roanne/i, "Roanne", "Roanne", "France", 46.04, 4.07, 280, true, false, "Europe/Paris"],
  [/santa cruz/i, "Santa Cruz", "Santa Cruz de la Sierra", "Bolivia", -17.78, -63.18, 420, false, false, "America/La_Paz"],
  [/lisbon|lisboa/i, "Lisbon", "Lisbon", "Portugal", 38.72, -9.14, 50, false, false, "Europe/Lisbon"],
  [/mallorca/i, "Mallorca", "Palma", "Spain", 39.57, 2.65, 15, false, false, "Europe/Madrid"],
  [/rovereto/i, "Rovereto", "Rovereto", "Italy", 45.89, 11.04, 210, false, false, "Europe/Rome"],
  [/norman/i, "Norman", "Norman", "United States", 35.22, -97.44, 360, true, false, "America/Chicago"],
  [/concord/i, "Concord", "Concord", "United States", 42.46, -71.35, 40, false, false, "America/New_York"],
  [/krakow/i, "Krakow", "Krakow", "Poland", 50.06, 19.94, 220, true, false, "Europe/Warsaw"],
  [/newport beach/i, "Newport Beach", "Newport Beach", "United States", 33.62, -117.93, 10, false, false, "America/Los_Angeles"],
  [/saitama/i, "Saitama", "Saitama", "Japan", 35.86, 139.65, 15, true, false, "Asia/Tokyo"],
];
export function venueFor(tournamentName) {
  const s = String(tournamentName || "");
  for (const [re, name, city, country, lat, lon, altitudeM, indoor, roof, tz] of VENUES)
    if (re.test(s)) return { name, city, country, lat, lon, altitudeM, indoor, roof, tz, provenance: "seed_unverified" };
  return null;
}

/* court-speed latent per tournament edition: opponent-adjusted hold/total
   residuals, shrunk n/(n+K) toward the surface prior (0). Placeholder scale. */
export function courtSpeedUpdate(state, obs) {
  if (!obs || num(obs.holdRate) === null || num(obs.expectedHold) === null) return null;
  if (obs.holdRate < 0 || obs.holdRate > 1 || obs.expectedHold <= 0 || obs.expectedHold >= 1) return null;
  const nObs = Math.max(1, Math.round(num(obs.n) || 1));
  const holdResid = obs.holdRate - obs.expectedHold;
  const totalResid = num(obs.totalGames) !== null && num(obs.expectedTotal) > 0
    ? (obs.totalGames - obs.expectedTotal) / obs.expectedTotal : 0;
  const signal = clamp(holdResid * 2 - totalResid, -0.6, 0.6); /* fast: holds up, totals down */
  const prior = state && Number.isFinite(state.speed) ? state.speed : 0;
  const priorN = state && Number.isFinite(state.n) ? state.n : 0;
  const w = nObs / (nObs + CONTEXT_CONST.courtSpeedK);
  return { speed: clamp(prior * (1 - w) + signal * w, -0.5, 0.5), n: priorN + nObs, placeholder: true };
}

/* ---- MET Norway adapter (free, CC BY 4.0) ---------------------------------
   Flag default OFF: no request is built without venue coords, and serving
   never waits on weather. Precompute budget: <=120 venue-day calls/day design
   (PEAK §4.12), hard cap below; <20 req/s terms limit respected by design. */
export const MET_BUDGET = Object.freeze({ perSecond: 1, maxCallsPerDay: 240, licence: "CC BY 4.0 (MET Norway)" });
export function metRequest(venue) {
  if (!venue || num(venue.lat) === null || num(venue.lon) === null) return null;
  const lat = Math.round(venue.lat * 100) / 100, lon = Math.round(venue.lon * 100) / 100;
  return { url: `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`,
    headers: { "User-Agent": "TheBetCeo-Tennis/1.0 (personal tennis engine; weather precompute)" },
    budget: MET_BUDGET };
}
export function parseMetForecast(json, atMs) {
  const series = json && json.properties && Array.isArray(json.properties.timeseries) ? json.properties.timeseries : null;
  if (!series || !series.length || !(Number(atMs) > 0)) return null;
  let best = null, bestGap = Infinity;
  for (const row of series) {
    const t = Date.parse(row && row.time), d = row && row.data && row.data.instant && row.data.instant.details;
    if (!Number.isFinite(t) || !d) continue;
    const gap = Math.abs(t - atMs);
    if (gap < bestGap) { bestGap = gap; best = { t, d, precip: row.data.next_1_hours && row.data.next_1_hours.details
      ? num(row.data.next_1_hours.details.precipitation_amount) : null }; }
  }
  if (!best || bestGap > 3 * 3600e3) return null; /* no forecast near match time = unknown */
  const d = best.d;
  if (num(d.air_temperature) === null || num(d.wind_speed) === null) return null;
  return { tempC: num(d.air_temperature), humidity: num(d.relative_humidity), windMs: num(d.wind_speed),
    windDir: num(d.wind_from_direction), pressureHpa: num(d.air_pressure_at_sea_level), precipMm: best.precip,
    forecastFor: best.t, source: "met-norway", licence: MET_BUDGET.licence };
}
export function metCacheDecision(cache, nowMs) {
  if (!cache || !(Number(cache.fetchedAt) > 0)) return { use: false, ageMin: null, reason: "no_cache" };
  const ageMin = Math.max(0, Math.round((nowMs - cache.fetchedAt) / 60000));
  if (Number(cache.expiresAt) > nowMs) return { use: true, ageMin, reason: "fresh" };
  return { use: false, ageMin, reason: "expired" }; /* respect expiry, refetch in precompute */
}
/* weather/altitude term on level c (totals), outdoor only. Missing weather:
   zero term + wider interval. Indoor/roof-closed: term forced off, known. */
export function weatherTerm(input) {
  const inp = input || {}, C = CONTEXT_CONST;
  if (inp.indoor === true || inp.roofClosed === true)
    return { termC: 0, termD: 0, known: true, sigAdd: 0, reason: "indoor_no_weather" };
  const w = inp.weather, alt = num(inp.altitudeM);
  if (!w || num(w.windMs) === null) return { termC: 0, termD: 0, known: false, sigAdd: 0.03,
    ageMin: num(inp.weatherAgeMin), reason: "weather_unknown" };
  const wind = clamp(w.windMs, 0, 25), heat = clamp((num(w.tempC) ?? 20) - 20, -25, 25);
  const termC = clamp(C.weatherWindPerMs * Math.max(0, wind - 3) + C.weatherHeatPerC * heat
    + (alt !== null ? C.altitudePer1000m * clamp(alt, 0, 3000) / 1000 : 0), -0.15, 0.15);
  return { termC, termD: 0, known: true, sigAdd: alt === null ? 0.01 : 0,
    ageMin: num(inp.weatherAgeMin), reason: "met_forecast" };
}

/* ---- context features ------------------------------------------------------
   Input is what is already known (kept history dates/durations where present,
   profile fields only if present, tie state only if recorded). Each feature:
   {known, termD, termC, n, shrink, killable, placeholder}. termD > 0 favours A. */
const DAY = 864e5;
function histStats(list, start) {
  const rows = (Array.isArray(list) ? list : []).filter((v) => v && Number(v.t) > 0 && Number(v.t) < start)
    .sort((a, b) => Number(b.t) - Number(a.t)).slice(0, 5); /* last-5 window respected */
  if (!rows.length) return null;
  const games = (v) => (num(v.gW) || 0) + (num(v.gL) || 0);
  return { n: rows.length, lastAt: Number(rows[0].t), restDays: (start - Number(rows[0].t)) / DAY,
    games7: rows.filter((v) => start - Number(v.t) <= 7 * DAY).reduce((s, v) => s + games(v), 0),
    matches3: rows.filter((v) => start - Number(v.t) <= 3 * DAY).length,
    minutes7: rows.filter((v) => start - Number(v.t) <= 7 * DAY && num(v.durationMin) !== null)
      .reduce((s, v) => s + num(v.durationMin), 0),
    minutesKnown: rows.some((v) => num(v.durationMin) !== null),
    retirements: rows.filter((v) => v.retired === true).length,
    lastVenue: rows[0].venue && num(rows[0].venue.lat) !== null ? rows[0].venue : null,
    surfaces: rows.map((v) => v.surface || null) };
}
function haversineKm(a, b) {
  if (!a || !b || num(a.lat) === null || num(b.lat) === null) return null;
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
const feat = (known, termD, extra) => Object.assign({ known: !!known, termD: known ? clamp(termD, -0.35, 0.35) : 0,
  termC: 0, killable: true, placeholder: true }, extra || {});
export function contextFeatures(input) {
  const inp = input || {}, start = Number(inp.start) > 0 ? Number(inp.start) : Date.now(), C = CONTEXT_CONST;
  const A = inp.A || {}, B = inp.B || {}, hA = histStats(A.hist, start), hB = histStats(B.hist, start);
  const shrink = (n) => n / (n + C.shrinkK);
  /* load / rest: same definition fit and serve (games7 + matches3, minutes when kept) */
  const load = hA && hB ? feat(true, (C.loadPerGame7 * (hA.games7 - hB.games7) + C.loadPerMatch3 * (hA.matches3 - hB.matches3)
      + C.restRustPerDay * (Math.min(hA.restDays, 21) - Math.min(hB.restDays, 21))) * shrink(Math.min(hA.n, hB.n)),
    { n: Math.min(hA.n, hB.n), games7: [hA.games7, hB.games7], minutesKnown: hA.minutesKnown && hB.minutesKnown })
    : feat(false, 0, { n: 0 });
  /* travel: last venue -> this venue, only when both coords are known */
  const venue = inp.venue || null, kmA = venue && hA ? haversineKm(hA.lastVenue, venue) : null,
    kmB = venue && hB ? haversineKm(hB.lastVenue, venue) : null;
  const travel = kmA !== null && kmB !== null
    ? feat(true, C.travelPer1000km * (kmA - kmB) / 1000, { km: [Math.round(kmA), Math.round(kmB)] })
    : feat(false, 0, { km: [kmA === null ? null : Math.round(kmA), kmB === null ? null : Math.round(kmB)] });
  /* absence / comeback: gap before this match, decaying over first matches back */
  const absOf = (p, h) => num(p.absenceDays) !== null ? num(p.absenceDays) : h ? h.restDays : null;
  const absA = absOf(A, hA), absB = absOf(B, hB);
  const absence = absA !== null && absB !== null ? feat(true,
    C.absencePer30d * (clamp(absA, 0, 365) - clamp(absB, 0, 365)) / 30, { days: [Math.round(absA), Math.round(absB)] })
    : feat(false, 0, { days: [absA === null ? null : Math.round(absA), absB === null ? null : Math.round(absB)] });
  /* retirement hazard per player (priced through in truncation, decision 14) */
  const hazard = (p, h) => { const prior = num(p.retirements12m) !== null ? num(p.retirements12m) : h ? h.retirements : null;
    return prior === null ? null : clamp(C.retirementBase + C.retirementPerPrior * Math.min(prior, 6), 0.002, 0.15); };
  const hzA = hazard(A, hA), hzB = hazard(B, hB);
  const retirement = feat(hzA !== null && hzB !== null, hzA !== null && hzB !== null ? (hzB - hzA) * 0.5 : 0,
    { hazardA: hzA, hazardB: hzB });
  /* bio: age curve / height / handedness, only from present profile fields */
  const pA = A.profile || {}, pB = B.profile || {};
  const bioKnown = num(pA.ageYears) !== null && num(pB.ageYears) !== null;
  const bio = bioKnown ? feat(true, C.ageCurve * ((Math.abs(pB.ageYears - 26) ** 1.5) - (Math.abs(pA.ageYears - 26) ** 1.5)) / 10
      + (num(pA.heightCm) !== null && num(pB.heightCm) !== null ? C.heightPer10cm * (pA.heightCm - pB.heightCm) / 10 : 0)
      + (pA.hand === "L" && pB.hand === "R" ? C.leftyVsRight : pA.hand === "R" && pB.hand === "L" ? -C.leftyVsRight : 0),
    { age: [pA.ageYears, pB.ageYears], heightKnown: num(pA.heightCm) !== null && num(pB.heightCm) !== null })
    : feat(false, 0, { age: [num(pA.ageYears), num(pB.ageYears)] });
  /* style: serve/return profile deviation interaction, only if supplied */
  const sA = A.style || {}, sB = B.style || {};
  const styleKnown = num(sA.serveDev) !== null && num(sB.serveDev) !== null && num(sA.returnDev) !== null && num(sB.returnDev) !== null;
  const style = styleKnown ? feat(true, 0.25 * ((sA.serveDev - sB.returnDev) - (sB.serveDev - sA.returnDev)) * shrink(num(sA.n) || 0),
    { n: num(sA.n) || 0 }) : feat(false, 0, { n: 0 });
  /* H2H surface residual: same-surface meetings weigh full, others half, n/(n+k) */
  const meetings = (Array.isArray(inp.h2h) ? inp.h2h : []).filter((m) => m && num(m.gW) !== null && num(m.gL) !== null).slice(0, 5);
  let h2hTerm = 0, h2hW = 0;
  for (const m of meetings) { const w = inp.surface && m.surface === inp.surface ? 1 : 0.5;
    h2hTerm += w * Math.log((num(m.gW) + 0.5) / (num(m.gL) + 0.5)); h2hW += w; }
  const h2h = meetings.length ? feat(true, (h2hTerm / (h2hW + C.h2hK)) * 0.5, { n: meetings.length })
    : feat(false, 0, { n: 0 });
  /* tournament / tie context: qualifier, home, dead rubber flag (scope: NO PLAY) */
  const tie = inp.tie || {}, qual = Array.isArray(inp.qualifier) ? inp.qualifier : [null, null];
  const home = Array.isArray(inp.home) ? inp.home : [null, null];
  const tournKnown = qual.some((q) => typeof q === "boolean") || home.some((q) => typeof q === "boolean")
    || typeof tie.deadRubber === "boolean" || !!inp.round;
  const tournament = feat(tournKnown, (qual[0] === true ? C.qualifier : 0) - (qual[1] === true ? C.qualifier : 0)
    + (home[0] === true ? C.homeCrowd : 0) - (home[1] === true ? C.homeCrowd : 0),
    { deadRubber: tie.deadRubber === true, round: inp.round || null, rubber: num(tie.rubber) });
  /* first-set / set-transition: carry placeholder, shrunk hard to zero (M28) */
  const fsA = num(A.firstSetWinRate), fsB = num(B.firstSetWinRate);
  const firstSet = fsA !== null && fsB !== null
    ? feat(true, C.firstSetCarry * (fsA - fsB) * shrink(Math.min(num(A.firstSetN) || 0, num(B.firstSetN) || 0)),
      { n: Math.min(num(A.firstSetN) || 0, num(B.firstSetN) || 0) })
    : feat(false, 0, { n: 0 });
  return { load, travel, absence, retirement, bio, style, h2h, tournament, firstSet };
}

/* retirement truncation (M29): win/loss/push/void priced through. q is the
   no-retirement win chance for the side, push its push chance; hazardA/B are
   per-player retirement probabilities, decidedShare the fraction of retirements
   where the market is already decided (placeholder until shadow measures it). */
export function truncationProbs(input) {
  const inp = input || {}, q = clamp(num(inp.q) ?? 0.5, 0.001, 0.999), push = clamp(num(inp.push) ?? 0, 0, 0.9);
  const hzA = clamp(num(inp.hazardA) ?? 0, 0, 0.5), hzB = clamp(num(inp.hazardB) ?? 0, 0, 0.5);
  const decided = clamp(num(inp.decidedShare) ?? 0.5, 0, 1);
  const retire = clamp(hzA + hzB - hzA * hzB, 0, 0.9), voidP = retire * (1 - decided);
  const live = 1 - voidP;
  return { win: q * (1 - push) * live, loss: (1 - q) * (1 - push) * live, push: push * live, void: voidP,
    placeholder: true };
}
/* market grading under retirement: decided markets stand, undecided void.
   Totals: line already passed stands; handicaps need both extremes same grade. */
export function retirementGrade(input) {
  const inp = input || {}, sets = Array.isArray(inp.sets) ? inp.sets : [], line = num(inp.line);
  if (!sets.length || line === null || !inp.retired) return "void";
  const games = sets.reduce((s, x) => [s[0] + (num(x[0]) || 0), s[1] + (num(x[1]) || 0)], [0, 0]);
  const total = games[0] + games[1];
  if (inp.market === "tg" || inp.market === "ft") {
    if (total > line) return "win"; /* over already decided; under is the mirror loss */
    return "void";
  }
  if (inp.market === "gh" || inp.market === "fh") {
    const margin = games[0] - games[1];
    if (margin + line > 6) return "win"; if (margin + line < -6) return "loss"; /* beyond any finish */
    return "void";
  }
  return "void";
}

/* shadow candidates: incumbent c/d/sigR plus one feature family each.
   flags: per-feature kill switches ("off" removes its family candidate).
   Returns {} without a usable incumbent — never invents a base. */
export function contextCandidates(base, input, opts) {
  if (!base || num(base.c) === null || num(base.d) === null) return {};
  const o = opts || {}, flags = Object.assign({}, CONTEXT_FLAGS, o.flags || {});
  const f = contextFeatures(Object.assign({}, input, { venue: o.venue || (input && input.venue) || null }));
  const sig0 = clamp(num(base.sigR) ?? 0.3, 0.03, 1.5), nEff = num(base.nEff);
  const mk = (termD, termC, sigAdd, src) => ({ c: clamp(base.c + termC, -0.5, 3), d: clamp(base.d + termD, -2.5, 2.5),
    sigR: clamp(Math.sqrt(sig0 * sig0 + (sigAdd || 0) ** 2), 0.03, 1.5), nEff, live: true, shadow: false, src });
  const out = {};
  const venue = o.venue || null, cs = o.courtSpeed && Number.isFinite(o.courtSpeed.speed) ? o.courtSpeed : null;
  if (flags.venue !== "off" && flags.courtSpeed !== "off" && (venue || cs)) {
    const speedTerm = cs ? clamp(cs.speed, -0.5, 0.5) * (cs.n / (cs.n + CONTEXT_CONST.courtSpeedK)) : 0;
    out.v5 = mk(0, speedTerm, venue ? 0 : 0.03, "LIVE venue/court-speed" + (venue ? " (" + venue.city + ", " + venue.provenance + ")" : " (venue unknown)"));
    out.v5.features = { venue: venue ? { city: venue.city, provenance: venue.provenance } : null,
      courtSpeed: cs ? { speed: cs.speed, n: cs.n } : null };
  }
  if (flags.weather !== "off" || o.weather !== undefined || venue) {
    /* t5 records even while the weather flag is off: unknown weather widens,
       it never shifts. Fetching stays off until coords + precompute exist. */
    const wt = weatherTerm({ indoor: o.indoor, roofClosed: o.roofClosed, weather: flags.weather === "off" ? null : o.weather,
      altitudeM: venue ? venue.altitudeM : null, weatherAgeMin: o.weatherAgeMin });
    out.t5 = mk(wt.termD, wt.termC, wt.sigAdd, "LIVE weather/altitude (" + wt.reason + ")");
    out.t5.features = { weather: { known: wt.known, ageMin: wt.ageMin ?? null, reason: wt.reason } };
  }
  const fam = (key, names, label) => {
    if (names.some((n) => flags[n] === "off")) return;
    const known = names.filter((n) => f[n].known);
    if (!known.length && key !== "l5") return;
    const termD = names.reduce((s, n) => s + f[n].termD, 0);
    const sigAdd = names.some((n) => !f[n].known) ? 0.02 : 0;
    out[key] = mk(termD, 0, sigAdd, "LIVE " + label + " (" + known.length + "/" + names.length + " known)");
    out[key].features = Object.fromEntries(names.map((n) => [n, { known: f[n].known, termD: f[n].termD }]));
    if (key === "l5") out[key].features.retirement = { known: f.retirement.known, hazardA: f.retirement.hazardA, hazardB: f.retirement.hazardB };
    if (key === "z5") out[key].features.tournament = { known: f.tournament.known, deadRubber: f.tournament.deadRubber, termD: f.tournament.termD };
  };
  fam("l5", ["load", "travel", "absence", "retirement"], "load/travel/rest/absence/retirement");
  fam("y5", ["bio", "style", "h2h"], "bio/style/H2H");
  fam("z5", ["tournament", "firstSet"], "tournament/tie/first-set");
  return out;
}
export function contextSummary(input, opts) {
  const o = opts || {}, f = contextFeatures(Object.assign({}, input, { venue: o.venue || null }));
  const wt = weatherTerm({ indoor: o.indoor, weather: o.weather, altitudeM: o.venue ? o.venue.altitudeM : null, weatherAgeMin: o.weatherAgeMin });
  return { features: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, { known: v.known, termD: v.termD }])),
    venue: o.venue ? { city: o.venue.city, provenance: o.venue.provenance } : null,
    weather: { known: wt.known, ageMin: wt.ageMin ?? null, reason: wt.reason },
    deadRubber: f.tournament.deadRubber === true };
}

/* MET fetch: cache-first, expiry respected, daily budget counted by caller store.
   Failure = null (no term + wider interval), never blocks a prediction. */
export async function metFetch(venue, cache, nowMs, fetchFn) {
  const req = metRequest(venue); if (!req) return { weather: null, reason: "no_coords", calls: 0 };
  const decision = metCacheDecision(cache, nowMs);
  if (decision.use && cache.weather) return { weather: cache.weather, reason: "cache", ageMin: decision.ageMin, calls: 0 };
  if (cache && Number(cache.callsToday) >= MET_BUDGET.maxCallsPerDay) return { weather: null, reason: "budget", calls: 0 };
  try {
    const r = await (fetchFn || fetch)(req.url, { headers: req.headers });
    if (!r || !r.ok) return { weather: null, reason: "http_" + (r && r.status), calls: 1 };
    const weather = parseMetForecast(await r.json(), nowMs);
    const expires = r.headers && r.headers.get ? Date.parse(r.headers.get("expires") || "") : NaN;
    return { weather, reason: weather ? "fetched" : "no_forecast", calls: 1,
      cache: { fetchedAt: nowMs, expiresAt: Number.isFinite(expires) ? expires : nowMs + 3600e3, weather,
        callsToday: (Number(cache && cache.callsToday) || 0) + 1 } };
  } catch (_e) { return { weather: null, reason: "fetch_failed", calls: 1 }; }
}
