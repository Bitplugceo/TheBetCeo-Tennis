/* PART of index.html. */
async function _pollLiveGameClocksImpl() {
  if (_liveClockPollInFlight) return; _liveClockPollInFlight = true; const mine = ++_liveClockPollNo;
  try {
    const now = Date.now();
    const pend = g_tracker.picks.filter((p) => p.eventId && p.nowOff !== true && (p.resultStatus === "pending" || p.awaitFinal) && now >= Number(p.eventDate) - 10 * 60000 && now < Number(p.eventDate) + 8 * 3600000);
    if (!pend.length) { if (g_liveGameStatus.size) { g_liveGameStatus.clear(); renderTracker(); } stopLiveClockTicker(); return; }
    let didChange = false, settled = false, ended = false, moved = false;
    const ids = new Set(pend.map((p) => String(p.eventId)));
    const srIds = [...ids].filter((x) => /^sr:match:\d+$/.test(x)), d = [];
    for (let i = 0; i < srIds.length; i += 25) { const part = await fetchJson(TN_WORKER_URL + "/sporty/live?ids=" + encodeURIComponent(srIds.slice(i, i + 25).join(",")) + "&_=" + Date.now(), "Live scores (Sportradar)", 1, 8000).then((j) => { if (!j || j.bizCode !== 10000) throw new Error("live scores bad response"); return j.data; }); d.push(...((part && part.tournaments) || part || [])); }
    if (mine !== _liveClockPollNo) return; /* put aside by the raid: it writes nothing any more */
    const byId = new Map(); ((d && d.tournaments) || d || []).forEach((t) => (t.events || []).forEach((e) => { if (e && e.eventId) byId.set(String(e.eventId), e); }));
    ids.forEach((eid) => {
      const e = byId.get(eid); const had = g_liveGameStatus.get(eid);
      if (!e) { if (had && (had.missed = (had.missed || 0) + 1) > 3) { g_liveGameStatus.delete(eid); didChange = true; ended = true; } return; }
      if (Number(e.status) === 0 && Number(e.startTime) > 0) pend.filter((p) => String(p.eventId) === eid && Math.abs(Number(p.eventDate) - Number(e.startTime)) > 60000).forEach((p) => { p.eventDate = Number(e.startTime); p.startMovedAt = Date.now(); moved = true; didChange = true; });
      if (Number(e.status) !== 1) { if (had) { g_liveGameStatus.delete(eid); didChange = true; } if (had || Number(e.status) === 3) ended = true; return; }
      const info = tnParseLive(e); if (had) had.missed = 0;
      if (!had || JSON.stringify([had.set, had.sets, had.games, had.pscore, had.statusName]) !== JSON.stringify([info.set, info.sets, info.games, info.pscore, info.statusName])) { g_liveGameStatus.set(eid, info); didChange = true; }
      pend.filter((p) => String(p.eventId) === eid).forEach((p) => { if (tnSettleLiveDecided(p, info)) { settled = true; didChange = true; } });
    });
    [...g_liveGameStatus.keys()].forEach((k) => { if (!ids.has(k)) { g_liveGameStatus.delete(k); didChange = true; } });
    if (settled || moved) trackerSave();
    if (didChange) renderTracker();
    if (g_liveGameStatus.size) { if (!_liveTickTimer) startLiveClockTicker(); } else stopLiveClockTicker();
    if (ended) setTimeout(() => autoSettle(true), 2000);
  } catch (err) { engineDebug("live game status update failed", { error: err && err.message || String(err) }); }
  finally { if (mine === _liveClockPollNo) { _liveClockPollInFlight = false; scheduleLiveClockPoll(); } }
}
