/* PART of index.html. */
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
