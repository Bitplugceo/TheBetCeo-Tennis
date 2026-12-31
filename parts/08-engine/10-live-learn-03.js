/* PART of index.html. */
function tnCourtSpeedFor(league) {
  if (!tnCourtSpeedAsked && typeof fetch === "function" && typeof TN_WORKER_URL !== "undefined") {
    tnCourtSpeedAsked = true;
    try { const raw = typeof localStorage !== "undefined" && localStorage.getItem("tnCourtSpeed");
      if (raw) tnCourtSpeedCache = JSON.parse(raw); } catch (_e) {}
    fetch(TN_WORKER_URL + "/tn/evidence", { credentials: "omit", signal: AbortSignal.timeout(15000) }).then((r) => r.ok ? r.json() : null)
      .then((j) => { const cs = j && j.report && j.report.liveLearn && j.report.liveLearn.courtSpeed;
        if (cs) { tnCourtSpeedCache = cs; try { localStorage.setItem("tnCourtSpeed", JSON.stringify(cs)); } catch (_e) {} } })
      .catch(() => {});
  }
  if (!tnCourtSpeedCache || !league) return null;
  return tnCourtSpeedCache[league] || null;
}
function tnCourtSpeedTermC(state) {
  if (!state || !Number.isFinite(Number(state.speed)) || !(Number(state.n) > 0)) return 0;
  const shrink = Number(state.n) / (Number(state.n) + 12);
  return Math.max(-0.08, Math.min(0.08, 0.15 * Math.max(-0.5, Math.min(0.5, Number(state.speed))) * shrink));
}
/* profile inventory: presence counts only, values never stored/shown */
function tnProfileInventory(payloads) {
  const fields = ["height", "heightCm", "weight", "birthDate", "dateOfBirth", "age", "hand", "plays", "backhand", "turnedPro"];
  const seen = {}; fields.forEach((f) => { seen[f] = 0; });
  const walk = (v, depth) => {
    if (!v || typeof v !== "object" || depth > 4) return;
    Object.entries(v).forEach(([k, val]) => {
      if (fields.includes(k) && val !== null && val !== undefined && val !== "") seen[k]++;
      if (val && typeof val === "object") walk(val, depth + 1);
    });
  };
  (Array.isArray(payloads) ? payloads : []).forEach((p) => walk(p, 0));
  return { payloads: Array.isArray(payloads) ? payloads.length : 0, seen, known: fields.filter((f) => seen[f] > 0) };
}
