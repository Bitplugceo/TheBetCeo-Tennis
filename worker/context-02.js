/* Split part 2 of 4 of worker/context.js (maximum-split pilot; behaviour unchanged). */
import { CONTEXT_CONST, MET_BUDGET, clamp, num } from "./context-01.js";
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
export const DAY = 864e5;
export function histStats(list, start) {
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
export function haversineKm(a, b) {
  if (!a || !b || num(a.lat) === null || num(b.lat) === null) return null;
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const feat = (known, termD, extra) => Object.assign({ known: !!known, termD: known ? clamp(termD, -0.35, 0.35) : 0,
  termC: 0, killable: true, placeholder: true }, extra || {});
