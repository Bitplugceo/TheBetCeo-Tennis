/* PART of index.html. */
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
  const venueSeed = tnVenueFor((C && C.cat ? C.cat + " - " : "") + (fixture.league || fixture.tournament || (typeof curLeague === "function" && curLeague() ? curLeague().name : "")));
  const kept = fixture.kept || (fixture.ev && fixture.ev.kept) || {};
  const venue = venueSeed || (Number.isFinite(Number(kept.lat)) && Number.isFinite(Number(kept.lon))
    ? { city: String(kept.city || "venue"), lat: Number(kept.lat), lon: Number(kept.lon),
        altitudeM: Number(kept.altitudeM) || 0, indoor: typeof kept.indoor === "boolean" ? kept.indoor : null, provenance: "fixture_present" } : null);
  const ground = X.serve && X.serve.ground, gtext = ground ? ground.g || ground.main || "" : "";
  const indoor = typeof kept.indoor === "boolean" ? kept.indoor
    : /indoor/i.test(gtext) ? true : venue ? venue.indoor : null; /* kept indoor from the fixture supply wins */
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
  /* bio only from profile fields already present (fixture/profile/history);
     absent = unknown + wider, never invented or fetched from a paid source. */
  const prof = (side) => { const p = (fixture.profile && fixture.profile[side]) || fixture[side === "A" ? "profileA" : "profileB"]
      || (X.hist && X.hist[side] && X.hist[side][0] && X.hist[side][0].profile) || {};
    const age = Number(p.ageYears !== undefined ? p.ageYears : p.age) || (p.birthDate || p.dateOfBirth
      ? (start - Date.parse(p.birthDate || p.dateOfBirth)) / (365.25 * DAY) : NaN);
    const heightCm = Number(p.heightCm !== undefined ? p.heightCm : p.height) || NaN;
    const hand = /left/i.test(String(p.hand || p.plays || "")) ? "L" : /right/i.test(String(p.hand || p.plays || "")) ? "R" : null;
    return { ageYears: age > 10 && age < 60 ? age : null, heightCm: heightCm > 120 && heightCm < 230 ? heightCm : null, hand }; };
  const pA = prof("A"), pB = prof("B");
  feats.bio = pA.ageYears && pB.ageYears ? { known: true,
      termD: -0.006 * ((Math.abs(pB.ageYears - 26) ** 1.5) - (Math.abs(pA.ageYears - 26) ** 1.5)) / 10
        + (pA.heightCm && pB.heightCm ? 0.03 * (pA.heightCm - pB.heightCm) / 10 : 0)
        + (pA.hand && pB.hand && pA.hand !== pB.hand ? (pA.hand === "L" ? 0.02 : -0.02) : 0),
      heightKnown: !!(pA.heightCm && pB.heightCm), handKnown: !!(pA.hand && pB.hand) }
    : { known: false, termD: 0 };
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
      weather: { known: weatherKnown, ageMin: typeof tnWeatherAgeMin === "function" ? tnWeatherAgeMin(venue) : null, reason: indoor === true ? "indoor_no_weather" : weatherKnown ? "met_forecast" : "weather_unknown" },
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
  if (f.h2h.known || f.bio.known) out.y5 = mk(f.h2h.termD + f.bio.termD, 0, f.bio.known && f.h2h.known ? 0.01 : 0.02, "LIVE bio/style/H2H (H2H known)");
  out.z5 = mk(f.tournament.termD, 0, f.tournament.known ? 0 : 0.02, "LIVE tournament/tie/first-set");
  out.__ctx = ctx; /* stripped by caller before byWindow */
  return out;
}
/* apply live context residual terms onto the selected serving model */
function tnApplyLiveContext(sel, ctx) {
  if (!sel || !ctx) return sel;
  const f = ctx.feats;
  const termD = f.load.termD + f.absence.termD + f.retirement.termD + f.h2h.termD + f.bio.termD + f.tournament.termD;
  const unknown = [f.load, f.h2h, f.bio].filter((x) => !x.known).length + (ctx.weatherKnown ? 0 : 1);
  return Object.assign({}, sel, { c: Math.max(-0.5, Math.min(3, sel.c + ctx.weatherTermC + (ctx.courtSpeedTermC || 0))),
    d: Math.max(-2.5, Math.min(2.5, sel.d + termD)),
    sigR: Math.min(1.5, Math.sqrt((Number(sel.sigR) || 0.3) ** 2 + (0.02 * unknown) ** 2)),
    contextTermD: termD, contextTermC: ctx.weatherTermC + (ctx.courtSpeedTermC || 0), courtSpeedTermC: ctx.courtSpeedTermC || 0,
    src: (sel.src || "") + " + LIVE context (load/absence/retirement/H2H/weather, placeholder coefficients)" });
}
