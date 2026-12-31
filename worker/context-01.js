/* Split part 1 of 4 of worker/context.js (maximum-split pilot; behaviour unchanged). */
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
export const num = (v) => (v === null || v === undefined || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) ? null : Number(v));
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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
export const VENUES = [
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
