/* Batch 2 B2.3/B2.4 registries (owner approval 31 Dec 2026): canonical player identity and
   tournament/format/surface editions, recorded from payloads already fetched. Recording only:
   no consumer serves from these yet, unknown stays unknown, collisions quarantine instead of
   merging silently. Tennis-only: categories, tours and surfaces are tennis facts.
   Rollback per piece: flag off below; rows already written stay, unread. */
import { nameKey, genderOf } from "./results.js";
import { venueFor } from "./context.js";

export const EVIDENCE_FLAGS = { identity: "shadow", tournaments: "shadow", predictions: "shadow", closing: "shadow", coverage: "shadow" };
export const EVIDENCE_RETENTION_DAYS = { predictions: 730, closing: 730, coverage: 400 };

/* stable content hash (FNV-1a over canonical JSON): ids and replay checks, not security */
export function hashOf(v) {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36) + "-" + s.length.toString(36);
}
const srId = (v) => (/^sr:competitor:\d{1,12}$/.test(String(v || "")) ? String(v) : null);
export const pidOf = (id, name) => srId(id) || (nameKey(name || "") ? "name:" + nameKey(name) : null);

/* observations: [{id?, name, source, gender?, at}]. existing: a prior registry or null.
   Same sr id merges aliases; same name key under different sr ids quarantines both;
   same sr id with names sharing no word quarantines. Nothing is guessed. */
export function buildIdentityRegistry(observations, existing, now) {
  const players = {};
  if (existing && existing.players) for (const [pid, p] of Object.entries(existing.players)) players[pid] = JSON.parse(JSON.stringify(p));
  for (const o of Array.isArray(observations) ? observations : []) {
    if (!o || !o.name) continue;
    const pid = pidOf(o.id, o.name); if (!pid) continue;
    const at = Number(o.at) || Number(now) || null;
    let p = players[pid];
    if (!p) p = players[pid] = { pid, provisional: !srId(o.id), names: [], sources: { gismo: srId(o.id), sportybet: null, bangbet: null, superbet: null, historical: null },
      gender: "unknown", genderSource: null, status: "active", version: 1, firstAt: at, updatedAt: at };
    const seen = p.names.find((x) => x.name === String(o.name) && x.source === String(o.source || "unknown"));
    if (seen) seen.lastAt = at; else p.names.push({ name: String(o.name), source: String(o.source || "unknown"), firstAt: at, lastAt: at });
    if (o.gender === "men" || o.gender === "women") { p.gender = o.gender; p.genderSource = String(o.source || "unknown"); }
    p.updatedAt = at;
  }
  const quarantine = [], byKey = new Map();
  for (const p of Object.values(players)) {
    if (p.provisional) continue;
    for (const n of p.names) { const k = nameKey(n.name); if (!byKey.has(k)) byKey.set(k, new Set()); byKey.get(k).add(p.pid); }
    const keys = [...new Set(p.names.map((n) => nameKey(n.name)))];
    if (keys.length > 1) {
      const words = keys.map((k) => new Set(k.split(" ").filter(Boolean)));
      if (!words.every((w, i) => i === 0 || [...w].some((x) => words[0].has(x)))) { p.status = "quarantined"; quarantine.push({ reason: "same_id_different_names", pids: [p.pid], names: p.names.map((n) => n.name) }); }
    }
  }
  for (const [k, pids] of byKey) if (pids.size > 1) {
    const list = [...pids].sort();
    list.forEach((pid) => { players[pid].status = "quarantined"; });
    quarantine.push({ reason: "same_name_different_ids", nameKey: k, pids: list });
  }
  for (const p of Object.values(players)) if (p.status !== "quarantined") p.status = "active";
  return { v: 1, at: Number(now) || null, flags: { identity: EVIDENCE_FLAGS.identity }, players, quarantine };
}
export function identityCounts(reg) {
  const ps = Object.values((reg && reg.players) || {});
  return { players: ps.length, resolved: ps.filter((p) => !p.provisional).length, provisional: ps.filter((p) => p.provisional).length,
    quarantined: ps.filter((p) => p.status === "quarantined").length, aliases: ps.reduce((s, p) => s + p.names.length, 0) };
}

/* seed copied from the embedded client data (parts/16-debug/01-tn-data.js TN_DATA, measured
   13 cats / 26 tours); the worker cannot import a page part. Drift is counted, not hidden:
   observations add editions as they appear. */
export const CAT_SEED = ["ITF", "Challenger", "WTA 125K", "UTR Men", "UTR Women", "WTA", "ATP", "Simulated Reality", "Simulated Reality Women", "Davis Cup", "Billie Jean King Cup", "Exhibition", "ITF Men"];
export const TOUR_SEED = [
  ["sr:tournament:2567", "ATP - Australian Open Men Singles 2027", "ATP"], ["sr:tournament:2579", "ATP - French Open Men Singles 2027", "ATP"],
  ["sr:tournament:2591", "ATP - US Open Men Singles 2027", "ATP"], ["sr:tournament:2555", "ATP - Wimbledon Men Singles 2027", "ATP"],
  ["sr:tournament:3085", "ATP - ATP Shanghai, China Men Singles", "ATP"], ["sr:tournament:52078", "Challenger - ATP Challenger Catania, Italy Men Singles", "Challenger"],
  ["sr:tournament:15628", "Challenger - ATP Challenger Jinan, China Men Singles", "Challenger"], ["sr:tournament:30869", "Challenger - ATP Challenger Maia, Portugal Men Singles", "Challenger"],
  ["sr:tournament:40709", "Challenger - ATP Challenger Olbia, Italy Men Singles", "Challenger"], ["sr:tournament:35436", "Challenger - ATP Challenger Roanne, France, Men Singles", "Challenger"],
  ["sr:tournament:36093", "Challenger - ATP Challenger Santa Cruz 2, Bolivia Men Singles", "Challenger"], ["sr:tournament:45357", "UTR Men - UTR Norman M01", "UTR Men"],
  ["sr:tournament:53598", "UTR Men - UTR PTT Concord Men 02", "UTR Men"], ["sr:tournament:49682", "UTR Men - UTR PTT Krakow Men 04", "UTR Men"],
  ["sr:tournament:53600", "UTR Men - UTR PTT Newport Beach Men 24", "UTR Men"], ["sr:tournament:53602", "UTR Men - UTR PTT Saitama Men 11", "UTR Men"],
  ["sr:tournament:53606", "UTR Women - UTR PTT Newport Beach Women 24", "UTR Women"], ["sr:tournament:53604", "UTR Women - UTR PTT Saitama Women 05", "UTR Women"],
  ["sr:tournament:2571", "WTA - Australian Open Women Singles 2027", "WTA"], ["sr:tournament:2583", "WTA - French Open Women Singles 2027", "WTA"],
  ["sr:tournament:2595", "WTA - US Open Women Singles 2027", "WTA"], ["sr:tournament:2559", "WTA - Wimbledon Women Singles 2027", "WTA"],
  ["sr:tournament:11117", "WTA - WTA Wuhan, China Women Singles", "WTA"], ["sr:tournament:52258", "WTA 125K - WTA 125K Lisbon, Portugal Women Singles", "WTA 125K"],
  ["sr:tournament:46281", "WTA 125K - WTA 125K Mallorca, Spain Women Singles", "WTA 125K"], ["sr:tournament:47113", "WTA 125K - WTA 125K Rovereto, Italy Women Singles", "WTA 125K"],
].map(([id, name, cat]) => ({ id, name, cat }));

const SURFACES = ["hard", "clay", "grass", "carpet"];
function edition(tid, name, cat, source, at) {
  const gender = genderOf(cat, name) || "unknown";
  return { tid, name: name || "", cat: cat || "unknown", level: cat || "unknown", gender, qualifying: "unknown",
    surface: "unknown", indoor: "unknown", format: "unknown", finalSet: "unknown", noAd: "unknown",
    venue: { name: null, city: null, country: null, lat: null, lon: null, altitudeM: null, indoor: null, roof: null, tz: null, provenance: null }, version: 1, updatedAt: at,
    provenance: { name: { source, observedAt: at }, gender: { source: "category-name", observedAt: at } } };
}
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
