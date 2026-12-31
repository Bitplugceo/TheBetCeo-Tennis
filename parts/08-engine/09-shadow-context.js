/* PART of index.html. */
/* Batch 5 + owner order 31 Dec 2026 12:13: context/surface/weather features
   serve LIVE immediately as shrunk residual terms (placeholder coefficients,
   labelled simulated until live results fit them); the engine learns from live
   results and a harmed cell auto-demotes back to the incumbent. Unknown feature
   = no term + wider interval. x5/q5 selection: x5 with sufficient serve
   evidence, else q5, else incumbent p5/5. Tennis-only. No price is read here. */
const TN_VENUES = [
  [/australian open/i, "Melbourne", -37.82, 144.98, 30, false], [/roland garros|french open/i, "Paris", 48.85, 2.25, 35, false],
  [/wimbledon/i, "London", 51.43, -0.21, 30, false], [/us open/i, "New York", 40.75, -73.85, 10, false],
  [/shanghai/i, "Shanghai", 31.04, 121.36, 5, false], [/wuhan/i, "Wuhan", 30.59, 114.3, 25, false],
  [/catania/i, "Catania", 37.5, 15.09, 10, false], [/jinan/i, "Jinan", 36.65, 116.99, 60, false],
  [/maia/i, "Maia", 41.24, -8.62, 80, false], [/olbia/i, "Olbia", 40.92, 9.5, 10, false],
  [/roanne/i, "Roanne", 46.04, 4.07, 280, true], [/santa cruz/i, "Santa Cruz", -17.78, -63.18, 420, false],
  [/lisbon|lisboa/i, "Lisbon", 38.72, -9.14, 50, false], [/mallorca/i, "Palma", 39.57, 2.65, 15, false],
  [/rovereto/i, "Rovereto", 45.89, 11.04, 210, false], [/norman/i, "Norman", 35.22, -97.44, 360, true],
  [/concord/i, "Concord", 42.46, -71.35, 40, false], [/krakow/i, "Krakow", 50.06, 19.94, 220, true],
  [/newport beach/i, "Newport Beach", 33.62, -117.93, 10, false], [/saitama/i, "Saitama", 35.86, 139.65, 15, true],
];
function tnVenueFor(name) {
  for (const [re, city, lat, lon, altitudeM, indoor] of TN_VENUES)
    if (re.test(String(name || ""))) return { city, lat, lon, altitudeM, indoor, provenance: "seed_unverified" };
  return null;
}
function tnLeagueGroup(cat, league) {
  const s = String(cat || "") + " " + String(league || "");
  if (/australian open|french open|roland garros|us open|wimbledon/i.test(s) && !/qualif/i.test(s)) return "slam";
  if (/davis/i.test(s)) return "davis"; if (/billie jean/i.test(s)) return "bjk";
  if (/125/.test(s)) return "wta125"; if (/challenger/i.test(s)) return "challenger";
  if (/utr/i.test(s)) return "utr"; if (/^wta| wta/i.test(s)) return "wta";
  if (/^atp| atp/i.test(s)) return "atp"; return "other";
}
/* persisted live flags: worker store is the truth (judge demotes there); the
   page caches the last read. No read yet = owner default: serve. */
let tnLiveFlagsCache = null, tnLiveFlagsAsked = false;
function tnLiveFlags() {
  if (tnLiveFlagsCache) return tnLiveFlagsCache;
  try { const raw = typeof localStorage !== "undefined" && localStorage.getItem("tnLiveFlags");
    if (raw) tnLiveFlagsCache = JSON.parse(raw); } catch (_e) {}
  if (!tnLiveFlagsAsked && typeof fetch === "function" && typeof TN_WORKER_URL !== "undefined") {
    tnLiveFlagsAsked = true;
    fetch(TN_WORKER_URL + "/tn/evidence", { credentials: "omit", signal: AbortSignal.timeout(15000) }).then((r) => r.ok ? r.json() : null)
      .then((j) => { const f = j && j.report && j.report.shadow && j.report.shadow.flags;
        if (f) { tnLiveFlagsCache = f; try { localStorage.setItem("tnLiveFlags", JSON.stringify(f)); } catch (_e) {} } })
      .catch(() => {});
  }
  return tnLiveFlagsCache || {};
}
function tnCellDemoted(key, flags, group) {
  if (!flags) return false;
  if (flags[key] === "shadow" || flags[key] === "off") return true;
  const cells = Object.keys(flags).filter((k) => k.startsWith(key + "|" + group + "|") && flags[k] === "shadow");
  return cells.length >= 2; /* harmed across markets: fall back for this league group */
}
function tnLiveSelect(cands, flags, group) {
  const c = cands || {}, f = flags || {};
  if (c.x5 && Number(c.x5.nEff) >= 50 && !tnCellDemoted("x5", f, group)) return "x5";
  if (c.q5 && !tnCellDemoted("q5", f, group)) return "q5";
  if (c.p5) return "p5";
  return c["5"] ? "5" : null;
}
/* weather via worker MET adapter (cache/budget there); async fill, sync read */
let tnWeatherCache = {};
function tnWeatherFor(venue, indoor) {
  if (!venue || indoor === true) return null;
  const key = venue.city, hit = tnWeatherCache[key];
  if (hit && Date.now() - hit.at < 3600e3) return hit.weather;
  if (typeof fetch === "function" && typeof TN_WORKER_URL !== "undefined" && (!hit || Date.now() - hit.at > 600e3)) {
    tnWeatherCache[key] = { at: Date.now(), weather: hit ? hit.weather : null };
    fetch(TN_WORKER_URL + "/tn/weather?lat=" + venue.lat + "&lon=" + venue.lon, { credentials: "omit", signal: AbortSignal.timeout(15000) })
      .then((r) => r.ok ? r.json() : null)
      .then((j) => { if (j && j.weather) tnWeatherCache[key] = { at: Date.now(), weather: j.weather }; }).catch(() => {});
  }
  return hit ? hit.weather : null;
}
function tnWeatherAgeMin(venue) { const hit = venue && tnWeatherCache[venue.city];
  return hit && hit.weather ? Math.max(0, Math.round((Date.now() - hit.at) / 60e3)) : null; }
/* prefetch on fixture open so the first prediction is not weather-unknown by
   construction; same cached/budgeted worker route, failure = unknown+wider. */
function tnContextPrefetch(fixture, leagueName) {
  try { const venue = tnVenueFor(leagueName || (fixture && (fixture.league || fixture.tournament)) || "");
    const kept = fixture && fixture.kept;
    if (venue && !(kept && kept.indoor === true)) tnWeatherFor(venue, kept && typeof kept.indoor === "boolean" ? kept.indoor : venue.indoor);
  } catch (_e) {} }
