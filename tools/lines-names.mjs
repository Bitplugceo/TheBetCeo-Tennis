/* Design: For the log of the line history: how SportyBet's list of matches is doing. */
import { soonTell } from "../worker/aim.js";
import { PREFIX } from "../worker/store.js";
/* when SportyBet last answered the Worker: times and counts only */
export async function sportyHealth(store, now) {
  const m = (await store.json(PREFIX + "meta.json")) || {}, p = (await store.json(PREFIX + "sb/snapshot.json")) || {}, r = (m.lastLog && m.lastLog.snapshot) || {}, ago = (t) => (Number(t) > 0 ? Math.round((now - t) / 60e3) + " min ago" : "never");
  return "SportyBet list: last answer " + ago(m.lastSnapshot) + ", " + (p.n || 0) + " matches on " + (p.nPages || 0) + " pages; last error " + (m.lastSnapshotErr || r.error || "none") + "; pages asked " + Object.entries(m.tried || {}).map(([k, t]) => k + ": " + ago(t)).join(", ") + ".\n" + soonTell(m, now);
}
