/* Split part 4 of 4 of worker/context.js (maximum-split pilot; behaviour unchanged). */
import { CONTEXT_CONST, CONTEXT_FLAGS, MET_BUDGET, clamp, metRequest, num } from "./context-01.js";
import { metCacheDecision, parseMetForecast, weatherTerm } from "./context-02.js";
import { contextFeatures } from "./context-03.js";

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
  if (cache && Number(cache.backoffUntil) > nowMs) return { weather: cache.weather || null, reason: "backoff", calls: 0, cache };
  if (cache && Number(cache.callsToday) >= MET_BUDGET.maxCallsPerDay) return { weather: null, reason: "budget", calls: 0 };
  try {
    const r = await (fetchFn || fetch)(req.url, { headers: req.headers });
    if (!r || !r.ok) return { weather: null, reason: "http_" + (r && r.status), calls: 1,
      cache: Object.assign({}, cache, { callsToday: (Number(cache && cache.callsToday) || 0) + 1,
        backoffUntil: nowMs + Math.min(3600e3, 900e3 * Math.pow(2, Number(cache && cache.fails) || 0)), fails: (Number(cache && cache.fails) || 0) + 1 }) };
    const weather = parseMetForecast(await r.json(), nowMs);
    const expires = r.headers && r.headers.get ? Date.parse(r.headers.get("expires") || "") : NaN;
    return { weather, reason: weather ? "fetched" : "no_forecast", calls: 1,
      cache: { fetchedAt: nowMs, expiresAt: Number.isFinite(expires) ? expires : nowMs + 3600e3, weather,
        callsToday: (Number(cache && cache.callsToday) || 0) + 1 } };
  } catch (_e) { return { weather: null, reason: "fetch_failed", calls: 1,
    cache: Object.assign({}, cache, { callsToday: (Number(cache && cache.callsToday) || 0) + 1,
      backoffUntil: nowMs + Math.min(3600e3, 900e3 * Math.pow(2, Number(cache && cache.fails) || 0)), fails: (Number(cache && cache.fails) || 0) + 1 }) }; }
}
