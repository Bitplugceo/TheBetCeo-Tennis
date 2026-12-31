/* Split part 2 of 2 of worker/registry.js (maximum-split pilot; behaviour unchanged). */
import { venueFor } from "./context.js";
import { CAT_SEED, EVIDENCE_FLAGS, SURFACES, TOUR_SEED, edition } from "./registry-01.js";
/* observations: [{tid, name, cat, surface?, indoor?, bestOf?, qualifying?, source, at}].
   A field fills only from an observation that carries it, with provenance; else unknown. */
export function buildTournamentRegistry(observations, existing, now) {
  const editions = {};
  if (existing && existing.editions) for (const [tid, e] of Object.entries(existing.editions)) editions[tid] = JSON.parse(JSON.stringify(e));
  const at0 = Number(now) || null;
  for (const t of TOUR_SEED) if (!editions[t.id]) editions[t.id] = edition(t.id, t.name, t.cat, "embedded-2026-12-31", at0);
  for (const o of Array.isArray(observations) ? observations : []) {
    if (!o || !o.tid) continue;
    const at = Number(o.at) || at0, src = String(o.source || "unknown");
    let e = editions[o.tid];
    if (!e) e = editions[o.tid] = edition(o.tid, o.name, o.cat, src, at);
    const fill = (field, value) => { if (value !== undefined && value !== null && value !== "unknown") { e[field] = value; e.provenance[field] = { source: src, observedAt: at }; } };
    if (o.name && !e.name) fill("name", String(o.name));
    if (SURFACES.includes(o.surface)) fill("surface", o.surface);
    if (typeof o.indoor === "boolean") fill("indoor", o.indoor);
    if (Number(o.bestOf) === 3 || Number(o.bestOf) === 5) fill("format", Number(o.bestOf) === 5 ? "bo5" : "bo3");
    if (typeof o.qualifying === "boolean") fill("qualifying", o.qualifying);
    e.updatedAt = at;
  }
  for (const e of Object.values(editions)) { /* Batch 5: venue seed, provenance-labelled, unknown stays unknown */
    if (!e.venue || !e.venue.city) { const v = venueFor(e.name);
      e.venue = v ? { name: v.name, city: v.city, country: v.country, lat: v.lat, lon: v.lon, altitudeM: v.altitudeM,
        indoor: v.indoor, roof: v.roof, tz: v.tz, provenance: v.provenance }
        : { name: null, city: null, country: null, lat: null, lon: null, altitudeM: null, indoor: null, roof: null, tz: null, provenance: null };
      if (v) e.provenance.venue = { source: v.provenance, observedAt: at0 }; } }
  return { v: 1, at: at0, flags: { tournaments: EVIDENCE_FLAGS.tournaments }, cats: CAT_SEED.slice(), editions };
}
export function tournamentCounts(reg) {
  const es = Object.values((reg && reg.editions) || {});
  const known = (f) => es.filter((e) => e[f] !== "unknown").length;
  const venueKnown = es.filter((e) => e.venue && e.venue.city).length;
  return { editions: es.length, surfaceKnown: known("surface"), surfaceUnknown: es.length - known("surface"),
    formatKnown: known("format"), formatUnknown: es.length - known("format"), indoorKnown: known("indoor"),
    indoorUnknown: es.length - known("indoor"), qualifyingKnown: known("qualifying"),
    venueKnown, venueUnknown: es.length - venueKnown };
}
