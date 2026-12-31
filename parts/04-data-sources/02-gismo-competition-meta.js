/* PART of index.html. */
/* LOCKED INPUT tnLinesRenewed: owner order, do not change. */
function tnLinesRenewed(was, now) {
  try {
    const f = AppState.fixture; if (!f || tnTypedLine()) return;
    const sig = (snap) => { const c = tnSbEvent(snap, f.eventId); return c ? JSON.stringify(Object.entries(tnSbLines(c).main).map(([k, L]) => [k, L.line, !!L.suspended, L.mainBy, L.marketId, L.specifier, L.s1.outcomeId, L.s2.outcomeId]).sort()) : ""; };
    if (sig(was) === sig(now)) return; /* suspended, or gone from the list, is a change too */
    fetchLines().then(() => { const m = window.__lastRunFixtureMeta; if (AppState.fixture === f && m && String(m.eventId) === String(f.eventId)) tnRequestRun(); }).catch(() => {});
  } catch (e) { reportSoftFailure("lines-renewed", e); }
}
/* END LOCKED INPUT */
/* LOCKED INPUT tnSbUnpackLine: owner order, do not change. */
function tnSbUnpackLine(x) { return { tnKey: x[0], line: x[1], marketId: String(x[2]), specifier: String(x[3] || ""), s1: { outcomeId: String(x[4]), open: !!x[5], paid: x[5] ? PriceRule.price(x[10]) : null }, s2: { outcomeId: String(x[6]), open: !!x[7], paid: x[7] ? PriceRule.price(x[11]) : null }, suspended: !(x[5] && x[7]), favourite: x[8] === 1, changedAt: x[9] || null, sporty: x[12] === 1 }; }
/* END LOCKED INPUT */
/* LOCKED INPUT tnSbEvent: owner order, do not change. */
function tnSbEvent(snap, eventId) { const id = String(eventId || ""); return ((snap && snap.events) || []).find((c) => c.id === id) || null; }
/* END LOCKED INPUT */
/* LOCKED INPUT tnSbLines: owner order, do not change. */
function tnSbLines(c) { const all = ((c && c.L) || []).map(tnSbUnpackLine), main = {}; Object.entries((c && c.M) || {}).forEach(([k, v]) => { if (all[v[0]]) main[k] = Object.assign({}, all[v[0]], { mainBy: v[1] }); }); return { all, main }; }
/* END LOCKED INPUT */
/* LOCKED INPUT tnSbLeagueName: owner order, do not change. */
function tnSbLeagueName(c) { return normLeagueName(c.cat + " - " + c.tn); }
/* END LOCKED INPUT */
const TN_START_GRACE = 60 * 60000;
/* Design: A match with only winner lines is never shown; it returns when any other line is listed. One a bookmaker lists while its lines have not been read lately (ask) is shown: they are asked for when it is opened. */
/* LOCKED INPUT tnSbPlayable: owner order, do not change. */
/* whose line it is. A stored list of SportyBet alone names its own source of the odds there */
function tnBookOf(name) { return ["Bangbet", "SportyBet", "Superbet"].includes(name) ? name : "SportyBet"; }
function tnSbPlayable(c) { return !!(c && c.ask === 1) || ((c && c.L) || []).some((l) => Array.isArray(l) && l[0] !== "mw" && l[0] !== "fw"); }
/* END LOCKED INPUT */
/* LOCKED INPUT tnSbDay: owner order, do not change. */
function tnSbDay(snap, dayOffset, grace) { const [s, e] = watDayBounds(dayOffset), now = Date.now() - (grace || 0); return ((snap && snap.events) || []).filter((c) => c.t >= s && c.t < e && c.t > now && tnSbPlayable(c) && !tnLeagueBlock(c.cat, c.tn, c.h, c.a, c.src)); }
/* END LOCKED INPUT */
/* LOCKED INPUT tnSbDayLeagues: owner order, do not change. */
function tnSbDayLeagues(snap, dayOffset, grace) { const m = new Map(); tnSbDay(snap, dayOffset, grace).forEach((c) => { const lg = addLeague(c.tid, tnSbLeagueName(c), c.cat); if (lg) m.set(lg.key, (m.get(lg.key) || 0) + 1); }); return m; }
/* END LOCKED INPUT */
/* LOCKED INPUT tnSbAgeMin: owner order, do not change. */
function tnSbAgeMin(snap) { return snap && snap.at ? Math.max(0, Math.round((Date.now() - snap.at) / 60000)) : null; }
/* END LOCKED INPUT */

function setKind(x, y, last, nsets) { const w = Math.max(x, y), l = Math.min(x, y); if ((w === 6 && l <= 4) || (w === 7 && (l === 5 || l === 6))) return "n";
  if (last && (nsets === 3 || nsets === 5) && ((w >= 8 && w - l === 2 && (nsets === 5 || w < 10)) || (w === 13 && l === 12))) return "long";
  if (last && (!nsets || nsets <= 3) && ((w === 1 && l === 0) || (w >= 10 && w - l >= 2 && (w === 10 || w - l === 2)))) return "mtb"; return null; }
function finishMatch(m) {
  if (!Array.isArray(m.sets) || !m.sets.length || !m.sets.every((s) => Array.isArray(s) && Number.isInteger(s[0]) && Number.isInteger(s[1]) && s[0] >= 0 && s[1] >= 0)) return null;
  const kinds = m.sets.map((s, i) => setKind(s[0], s[1], i === m.sets.length - 1, m.sets.length)); if (kinds.includes(null)) return null;
  const a = m.sets.filter((s) => s[0] > s[1]).length, b = m.sets.length - a, need = Math.max(a, b);
  if (need !== 2 && need !== 3) return null; if (Math.min(a, b) >= need) return null;
  const n = m.sets.length; let ra = 0, rb = 0;
  for (let i = 0; i < n - 1; i++) { if (m.sets[i][0] > m.sets[i][1]) ra++; else rb++; if (ra >= need || rb >= need) return null; }
  if ((m.sets[n - 1][0] > m.sets[n - 1][1] ? a : b) !== need) return null;
  if (kinds[n - 1] === "mtb" && !(n === 3 && need === 2)) return null; if (kinds[n - 1] === "long" && !((n === 3 && need === 2) || (n === 5 && need === 3))) return null;
  m.sa = a; m.sb = b; m.bo = need * 2 - 1; m.mtb = kinds[kinds.length - 1] === "mtb"; m.nsets = m.sets.length;
  m.gA = 0; m.gB = 0; m.nW = 0; m.nL = 0; m.nSets = 0; m.tb = 0;
  m.sets.forEach((s, i) => { if (kinds[i] === "mtb") { if (s[0] > s[1]) m.gA++; else m.gB++; } else { m.gA += s[0]; m.gB += s[1]; m.nSets++; if (s[0] + s[1] === 13 || kinds[i] === "long" && s[0] + s[1] === 25 /* 13-12: the tiebreak at 12-12 */) m.tb++; } });
  m.total = m.gA + m.gB;
  return m;
}
function tnTourCatFromLabel(value) {
  const text = String(value || "").trim().toLowerCase();
  if (!text) return "";
  const cats = Object.keys((TN_DATA && TN_DATA.cats) || {}).sort((a, b) => b.length - a.length);
  for (const cat of cats) if (text === cat.toLowerCase() || text.startsWith(cat.toLowerCase() + " -") || text.startsWith(cat.toLowerCase() + ":")) return cat;
  const prefix = text.split(/\s[-–:]\s/)[0].trim();
  return cats.find((cat) => cat.toLowerCase() === prefix) || "";
}
function tnGenderKeyFromLabel(value, category) {
  const x = (String(category || "") + " " + String(value || "")).toLowerCase();
  if (/wta|women|ladies|girls|\bw\d{2,3}\b|billie jean/.test(x)) return "women";
  if (/\batp\b|\bmen\b|boys|\bm\d{2,3}\b|challenger|davis cup/.test(x)) return "men"; /* as the server does it (genderOf in worker/results.js) */
  return "";
}
function tnSurfaceKey(value) {
  const x = String(value || "").toLowerCase();
  if (/clay|terre battue/.test(x)) return "clay";
  if (/grass|lawn/.test(x)) return "grass";
  if (/carpet/.test(x)) return "carpet";
  if (/hard|acrylic|plexi|decoturf|laykold/.test(x)) return "hard";
  return "";
}
function tnInferSurfaceFromCompetition(value) {
  const x = String(value || "").toLowerCase();
  if (/french open|roland garros/.test(x)) return "clay";
  if (/wimbledon/.test(x)) return "grass";
  if (/australian open|us open/.test(x)) return "hard";
  return "";
}
function tnBestOfValue(value) {
  if (value === 3 || value === 5 || value === "3" || value === "5") return Number(value);
  const text = String(value || "").toLowerCase();
  const match = text.match(/(?:best\s*of|bo)\s*[-:]?\s*(3|5)/);
  return match ? Number(match[1]) : 0;
}
function tnHistoricalBestOf(label, supplied, scoreInferred) {
  if (Number(scoreInferred) === 5) return 5; /* three sets won is best of five, whatever the source calls it */
  const explicit = tnBestOfValue(supplied);
  if (explicit) return explicit;
  const byLeague = (typeof defaultBo === "function") ? defaultBo({ name: String(label || "") }) : 3;
  if (Number(byLeague) === 5) return 5;
  return 3;
}
function tnGismoCompetitionMeta(m) {
  const root = m || {};
  const context = root.sport_event_context || root.event_context || root.context || {};
  const comp = context.competition || root.competition || root.tournament || root.eventTournament || (root.event && root.event.tournament) || {};
  const category = context.category || comp.category || root.category || (root.sport && root.sport.category) || {};
  const catName = category.name || category.label || (typeof root.category === "string" ? root.category : "") || root.categoryName || root.cat || "";
  const tourName = comp.name || root.tournamentName || root.competitionName || "";
  const label = [catName, tourName].filter(Boolean).join(" - ") || root.lg || "";
  const cat = tnTourCatFromLabel(catName || label);
  const venue = context.venue || root.venue || {};
  const groundValue = comp.ground || comp.surface || venue.ground || venue.surface || root.ground || root.surface || root.groundType || "";
  const ground = groundValue && (groundValue.name || groundValue.value || groundValue);
  const suppliedBo = comp.best_of || comp.bestOf || comp.best_of_sets || root.best_of || root.bestOf || root.bestOfSets;
  return { label: String(label || ""), cat, gender: String(comp.gender || root.gender || tnGenderKeyFromLabel(label, cat) || "").toLowerCase(), surface: tnSurfaceKey(ground), ground: String(ground || ""), bestOf: tnBestOfValue(suppliedBo), tournamentId: comp.id || comp._id || root.tournamentId || root.tid || "", level: comp.level || "" };
}
/* LOCKED INPUT tnHistoryTargetContext: owner order, do not change. */
function tnHistoryTargetContext(lg, fixture) {
  const label = String((lg && lg.name) || "");
  const cat = (lg && lg.cat) || tnTourCatFromLabel(label);
  const surfaceRaw = fixture && (fixture.surface || fixture.ground || fixture.surfaceName || fixture.courtSurface) || "";
  const surface = tnSurfaceKey(surfaceRaw) || tnInferSurfaceFromCompetition(label);
  return { cat: String(cat || ""), gender: tnGenderKeyFromLabel(label, cat), bo: Number((fixture && fixture.bestOf) || AppState.bo || defaultBo(lg) || 3), surface, surfaceLabel: surface || "not supplied by fixture", competition: label, competitionLevel: fixture && fixture.competitionLevel || "", strictSurface: !!surface };
}
/* END LOCKED INPUT */
function tnFilterRecentContext(list, target) {
  const all = (Array.isArray(list) ? list : []).slice().sort((a, b) => Number(b.t || 0) - Number(a.t || 0));
  const excluded = { category: 0, gender: 0, bestOf: 0, surface: 0, unknownCategory: 0 };
  const eligible = all.filter((m) => {
    if (!m || Number(m.bo) !== Number(target && target.bo)) { excluded.bestOf++; return false; }
    const cat = String(m.tourCat || tnTourCatFromLabel(m.lg || m.tournamentName) || "");
    if (!cat) { excluded.unknownCategory++; return false; }
    if (target && target.cat && cat.toLowerCase() !== String(target.cat).toLowerCase()) { excluded.category++; return false; }
    const gender = String(m.gender || tnGenderKeyFromLabel(m.lg || m.tournamentName || "", cat) || "").toLowerCase();
    if (target && target.gender && gender !== target.gender) { excluded.gender++; return false; }
    if (target && target.surface) {
      const sf = tnSurfaceKey(m.surface || m.ground);
      if (!sf || sf !== target.surface) { excluded.surface++; return false; }
    }
    return true;
  });
  return { list: eligible, raw: all.length, eligible: eligible.length, excluded };
}
