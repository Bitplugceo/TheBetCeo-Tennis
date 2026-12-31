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
function tnContextTerms(cal, C, base) {
  const X = tnV2X(), fixture = X.fixture || {}, start = Number(fixture.start) > 0 ? Number(fixture.start) : Date.now();
  const H = X.histFull || X.hist || {}, DAY = 864e5;
  const stats = (list) => { const rows = (list || []).filter((v) => v && Number(v.t) > 0 && Number(v.t) < start)
      .sort((a, b) => Number(b.t) - Number(a.t)).slice(0, 5);
    if (!rows.length) return null;
    return { n: rows.length, rest: (start - Number(rows[0].t)) / DAY,
      g7: rows.filter((v) => start - Number(v.t) <= 7 * DAY).reduce((s, v) => s + (Number(v.gW) || 0) + (Number(v.gL) || 0), 0),
      m3: rows.filter((v) => start - Number(v.t) <= 3 * DAY).length,
      ret: rows.filter((v) => v.retired === true).length }; };
  const a = stats(H.A), b = stats(H.B), shrink = (n) => n / (n + 4);
  const venue = tnVenueFor((C && C.cat ? C.cat + " - " : "") + (fixture.league || fixture.tournament || (typeof curLeague === "function" && curLeague() ? curLeague().name : "")));
  const ground = X.serve && X.serve.ground, gtext = ground ? ground.g || ground.main || "" : "";
  const indoor = /indoor/i.test(gtext) ? true : venue ? venue.indoor : null;
  const weather = tnWeatherFor(venue, indoor);
  const feats = {};
  feats.load = a && b ? { known: true, termD: (-0.004 * (a.g7 - b.g7) - 0.02 * (a.m3 - b.m3)
    - 0.002 * (Math.min(a.rest, 21) - Math.min(b.rest, 21))) * shrink(Math.min(a.n, b.n)) } : { known: false, termD: 0 };
  feats.absence = a && b ? { known: true, termD: -0.03 * (Math.min(a.rest, 365) - Math.min(b.rest, 365)) / 30 } : { known: false, termD: 0 };
  feats.retirement = a && b ? { known: true, termD: ((0.015 + 0.012 * Math.min(b.ret, 6)) - (0.015 + 0.012 * Math.min(a.ret, 6))) * 0.5,
    hazardA: 0.015 + 0.012 * Math.min(a.ret, 6), hazardB: 0.015 + 0.012 * Math.min(b.ret, 6) } : { known: false, termD: 0 };
  const meetings = (Array.isArray(X.h2h) ? X.h2h : []).filter((m) => m && Number.isFinite(Number(m.gW))).slice(0, 5);
  feats.h2h = meetings.length ? { known: true, termD: meetings.reduce((s, m) => s + Math.log((Number(m.gW) + 0.5) / (Number(m.gL) + 0.5)), 0) / (meetings.length + 6) * 0.5 }
    : { known: false, termD: 0 };
  feats.bio = { known: false, termD: 0 }; /* no profile fields fetched: unknown, never invented */
  feats.style = { known: false, termD: 0 };
  feats.tournament = { known: !!fixture.round || typeof fixture.deadRubber === "boolean",
    termD: 0, deadRubber: fixture.deadRubber === true, round: fixture.round || null };
  feats.firstSet = { known: false, termD: 0 };
  let weatherTermC = 0, weatherKnown = indoor === true;
  if (indoor !== true && weather && Number.isFinite(Number(weather.windMs))) {
    weatherKnown = true;
    weatherTermC = Math.max(-0.15, Math.min(0.15, -0.006 * Math.max(0, weather.windMs - 3)
      + 0.002 * Math.max(-25, Math.min(25, (Number(weather.tempC) || 20) - 20))
      + (venue ? 0.05 * venue.altitudeM / 1000 : 0)));
  }
  const courtSpeed = typeof tnCourtSpeedFor === "function" ? tnCourtSpeedFor(fixture.league || fixture.tournament || (typeof curLeague === "function" && curLeague() ? curLeague().name : "")) : null;
  const courtSpeedTermC = typeof tnCourtSpeedTermC === "function" ? tnCourtSpeedTermC(courtSpeed) : 0;
  return { feats, venue, indoor, weatherKnown, weatherTermC, courtSpeed, courtSpeedTermC,
    summary: { features: Object.fromEntries(Object.entries(feats).map(([k, v]) => [k, { known: v.known, termD: v.termD }])),
      venue: venue ? { city: venue.city, provenance: venue.provenance } : null,
      weather: { known: weatherKnown, ageMin: null, reason: indoor === true ? "indoor_no_weather" : weatherKnown ? "met_forecast" : "weather_unknown" },
      deadRubber: feats.tournament.deadRubber === true } };
}
function tnContextCandidates(cal, C, cands) {
  const base = cands && (cands.x5 || cands.q5 || cands.p5 || cands["5"]);
  if (!base || !Number.isFinite(base.c) || !Number.isFinite(base.d)) return {};
  let ctx; try { ctx = tnContextTerms(cal, C, base); } catch (_e) { return {}; }
  const f = ctx.feats, sig0 = Math.max(0.03, Math.min(1.5, Number(base.sigR) || 0.3));
  const mk = (termD, termC, sigAdd, src) => ({ c: Math.max(-0.5, Math.min(3, base.c + termC)),
    d: Math.max(-2.5, Math.min(2.5, base.d + termD)), sigR: Math.min(1.5, Math.sqrt(sig0 * sig0 + sigAdd * sigAdd)),
    n: base.n, nEff: base.nEff, live: true, src });
  const out = {};
  if (ctx.venue) out.v5 = mk(0, ctx.courtSpeedTermC || 0, ctx.courtSpeed ? 0 : 0.02, "LIVE venue/court-speed (" + ctx.venue.city + ", " + ctx.venue.provenance + (ctx.courtSpeed ? ", edition n " + ctx.courtSpeed.n : ", edition unknown") + ")");
  out.t5 = mk(0, ctx.weatherTermC, ctx.weatherKnown ? 0 : 0.03, "LIVE weather/altitude (" + ctx.summary.weather.reason + ")");
  out.l5 = mk(f.load.termD + f.absence.termD + f.retirement.termD, 0, f.load.known ? 0 : 0.02, "LIVE load/rest/absence/retirement");
  if (f.h2h.known) out.y5 = mk(f.h2h.termD, 0, 0.02, "LIVE bio/style/H2H (H2H known)");
  out.z5 = mk(f.tournament.termD, 0, f.tournament.known ? 0 : 0.02, "LIVE tournament/tie/first-set");
  out.__ctx = ctx; /* stripped by caller before byWindow */
  return out;
}
/* apply live context residual terms onto the selected serving model */
function tnApplyLiveContext(sel, ctx) {
  if (!sel || !ctx) return sel;
  const f = ctx.feats;
  const termD = f.load.termD + f.absence.termD + f.retirement.termD + f.h2h.termD + f.tournament.termD;
  const unknown = [f.load, f.h2h, f.bio].filter((x) => !x.known).length + (ctx.weatherKnown ? 0 : 1);
  return Object.assign({}, sel, { c: Math.max(-0.5, Math.min(3, sel.c + ctx.weatherTermC + (ctx.courtSpeedTermC || 0))),
    d: Math.max(-2.5, Math.min(2.5, sel.d + termD)),
    sigR: Math.min(1.5, Math.sqrt((Number(sel.sigR) || 0.3) ** 2 + (0.02 * unknown) ** 2)),
    contextTermD: termD, contextTermC: ctx.weatherTermC + (ctx.courtSpeedTermC || 0), courtSpeedTermC: ctx.courtSpeedTermC || 0,
    src: (sel.src || "") + " + LIVE context (load/absence/retirement/H2H/weather, placeholder coefficients)" });
}
