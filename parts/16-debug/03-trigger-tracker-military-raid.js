/* PART of index.html. */
function tnLiveBlockHtml(p) {
  const info = g_liveGameStatus.get(String(p.eventId)); if (!info) return "";
  const has = info.sets && info.sets.every(Number.isFinite);
  const rows = (info.games || []).map((g, i) => `<div style="font-size:7px;font-weight:900;line-height:1.25;color:var(--text);white-space:nowrap;letter-spacing:0;">S${i + 1}<span style="display:inline-block;min-width:13px;text-align:right;">${g[0]}</span>:<span style="display:inline-block;min-width:13px;">${g[1]}</span></div>`).join("");
  const stopped = /interrupt|suspend|delay|postpon/i.test(String(info.statusName || ""));
  const head = stopped ? String(info.statusName).toUpperCase().replace(/[^A-Z ]/g, "").trim() : "LIVE";
  return `<div style="color:${stopped ? "#d97706" : "var(--muted)"};font-size:8px;font-weight:900;line-height:1.0;letter-spacing:0.3px;margin-bottom:1px;">${head}</div><div style="font-size:12px;font-weight:900;line-height:1.2;margin-bottom:2px;color:var(--tracker-strong);">${has ? info.sets[0] + " : " + info.sets[1] : ""}</div><div style="font-size:6px;font-weight:800;line-height:1.1;margin-bottom:1px;color:var(--muted);white-space:nowrap;"><span style="font-size:5px;">⏰</span><span data-live-clk="${escapeHtml(p.eventId)}"> ${escapeHtml(tnLiveClockText(info))}</span></div>${rows}`;
}

function raidLog(event, data) {
  const payload = Object.assign({ event, ts: Date.now() }, data || {});
  const level = /fatal|error|timeout|missing|failed/i.test(event) ? "ERROR" : /complete|verdict|passed/i.test(event) ? "VERDICT" : "INFO";
  engineDebug(`Military Raid: ${event}`, payload);
  try { if (typeof AFDB !== "undefined" && typeof AFDB.log === "function") AFDB.log(level, "RAID", event, payload); } catch (_e) {}
  return payload;
}
function tnReconcileBuckets() { const seen = new Map(); g_tracker.picks.forEach((p) => { const k = p.signature; const o = seen.get(k); if (!o || (o.resultStatus === "pending" && p.resultStatus !== "pending")) seen.set(k, p); }); const before = g_tracker.picks.length; g_tracker.picks = g_tracker.picks.filter((p) => seen.get(p.signature) === p); return before - g_tracker.picks.length; }
function tnPurgeZombieKeys() {
  if (TN_TEST_MODE) return 0; let purged = 0; const have = new Set(g_tracker.picks.map((p) => p.signature));
  for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (!k || k === TRACKER_KEY || !/^TN_TRACKER_V\d+$/.test(k)) continue; try { const j = JSON.parse(localStorage.getItem(k) || "null"); const ps = (j && j.picks) || []; if (ps.every((p) => have.has(p.signature))) { localStorage.removeItem(k); purged++; } } catch (_e) {} }
  return purged;
}
/* Design: one tap repairs all that can be repaired (shared/raid.js runs the steps, most of them at the same time) */
async function triggerTrackerMilitaryRaid() {
  return window.engineRaid.run({
    log: raidLog,
    open: () => g_tracker.picks.filter((p) => String(p.resultStatus || "pending").toLowerCase() === "pending").map((p) => String(p.signature)),
    first: [["double picks", () => tnReconcileBuckets()], ["old storage keys", () => tnPurgeZombieKeys()]],
    jobs: [
      ["results", () => autoSettle(true)],
      ["live games", () => freshLiveGameClocks()],
      ["picks saved on the server", async () => { const n = await pullWorkerPicks(true); if (n) { await Promise.resolve(_liveClockPollPromise).catch(() => {}); await Promise.all([autoSettle(true), pollLiveGameClocks()]); } return n; }],
      ["newest predictions", () => tnPullSaved(true)],
      ["learned settings", () => Promise.all([tnLoadLeagueTrust(true), tnLoadMinEdge(true)])],
    ],
    last: [
      ["redraw", () => renderTracker()],
      ["save", async () => { trackerSave(); const t0 = Date.now(); await syncPicksToWorker(); const v = tnVerifyDisk(); if (!v.ok && !(await tnVerifyIdb())) throw new Error("no durable copy holds the current picks (" + JSON.stringify(v) + ")"); const s = g_tnPersist.push; if (s && s.ok === false && Number(s.at) >= t0) throw new Error("the server did not take the picks; they are sent again by themselves"); }],
    ],
    after: [["results for the learner", async () => { await tnV2LedgerSettle(); await tnV2LedgerSync(); }], ["check of the sources", () => typeof AFDB !== "undefined" && typeof AFDB.runTestFetch === "function" && AFDB.runTestFetch()]],
  });
}
