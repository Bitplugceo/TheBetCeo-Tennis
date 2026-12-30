/* PART of index.html. */
function settleRetired(p, part) { if (!part || !Array.isArray(part.sets) || !part.sets.length) return false; /* without a score nothing can be said yet */
if (TN_V2_AB.has(p.marketKey)) {
  const S = part && Array.isArray(part.sets) ? part.sets : [], bo = Number(p.bo);
  const done = (x) => !!x && ((Math.max(x[0], x[1]) === 6 && Math.min(x[0], x[1]) <= 4) || (Math.max(x[0], x[1]) === 7 && (Math.min(x[0], x[1]) === 5 || Math.min(x[0], x[1]) === 6))), sound = S.every((x, i) => i === S.length - 1 || done(x)); /* a set that can not be over with another one after it: the score is not to be trusted */
  let lo = NaNv, hi = NaNv, now = NaNv, whole = "";
  if (p.marketKey === "fh" && sound && S[0] && done(S[0])) { lo = hi = now = S[0][0] - S[0][1]; }
  if (p.marketKey === "sh" && sound && (bo === 3 || bo === 5)) {
    const need = (bo + 1) / 2, full = S.filter((x, i) => i < S.length - 1 || done(x));
    const wa = full.filter((x) => x[0] > x[1]).length, wb = full.filter((x) => x[1] > x[0]).length;
    lo = wa - need; hi = need - wb; now = wa - wb;
  }
  if (p.marketKey === "gh") { const mtb = tnMtbPossible(p), r = S.length ? gamesLeft(S, bo, mtb) : null; const C = mtb && bo === 3 ? S.slice(0, 2) : S; /* points are not games */ if (r) { lo = r[0]; hi = r[1]; now = C.reduce((t, x) => t + x[0] - x[1], 0); whole = C.reduce((t, x) => t + x[0], 0) + " - " + C.reduce((t, x) => t + x[1], 0); } }
  const g = isFiniteVal(lo) ? gradeActual(p, lo) : null;
  if (g && g !== "push" && g === gradeActual(p, hi)) { p.actual = now; p.score = p.marketKey === "gh" ? whole : p.marketKey === "fh" ? S[0][0] + " - " + S[0][1] : tnSetsWon(S.filter((x, i) => i < S.length - 1 || done(x))); p.resultStatus = g; p.settledAt = Date.now(); p.settledBy = "retirement rule (handicap already decided)"; return true; }
  p.resultStatus = "void"; p.actual = NaNv; p.settledAt = Date.now(); p.settledBy = "retirement: winner/handicap market voided here; check the bookmaker's own retirement rule"; return true;
} let a, decided;
if (p.marketKey === "ft") {
  const s = part && Array.isArray(part.sets) ? part.sets[0] : null, w = s ? Math.max(s[0], s[1]) : 0, l = s ? Math.min(s[0], s[1]) : 0;
  const done = !!s && ((w === 6 && l <= 4) || (w === 7 && (l === 5 || l === 6)));
  a = s ? s[0] + s[1] : NaNv; decided = isFiniteVal(a) && (done || a > p.line);
} else { a = actualOf(p.marketKey, tnLivePart({ games: part.sets }, p)); decided = isFiniteVal(a) && a > p.line; }
if (decided) { p.actual = a; p.score = tnScoreOf(p.marketKey, part); p.resultStatus = gradeActual(p, a); } else { p.resultStatus = "void"; p.actual = NaNv; } p.settledAt = Date.now(); p.settledBy = "retirement rule"; return true; }
async function srFinal(eventId) {
  const id = String(eventId).replace(/^sr:match:/, ""); if (!/^\d+$/.test(id)) return null;
  const d = await gismo("match_info/" + id, 0); const m = d && d.match; if (!m || !m.status) return null;
  const name = String(m.status.name || ""), sid = Number(m.status._id);
  const per = m.periods || {}; const sets = []; for (let i = 1; i <= 9; i++) { const st = per["p" + i], ok = st && String(st.home == null ? "" : st.home).trim() !== "" && String(st.away == null ? "" : st.away).trim() !== "" && Number.isInteger(Number(st.home)) && Number.isInteger(Number(st.away)) && Number(st.home) >= 0 && Number(st.away) >= 0; if (!ok) { if (Object.keys(per).some((k) => /^p\d+$/.test(k) && Number(k.slice(1)) > i)) sets.length = 0; break; } sets.push([Number(st.home), Number(st.away)]); }
  const r = tnCountSets(sets);
  if (/walkover|forfeit|no contest|cancel|abandon/i.test(name)) return { kind: "void", r, name };
  if (/retire|defaulted/i.test(name)) return { kind: "retired", r, name };
  if (sid !== 100 && !/^ended$/i.test(name)) return null;
  const res = m.result || {}; const wonA = sets.filter((x) => x[0] > x[1]).length, wonB = sets.filter((x) => x[1] > x[0]).length;
  if (!sets.length || wonA !== Number(res.home) || wonB !== Number(res.away) || (res.winner && res.winner !== (wonA > wonB ? "home" : "away"))) { engineDebug("srFinal cross-check failed " + eventId, { per, res }); return null; }
  const fm = finishMatch({ sets: sets.map((s) => s.slice()) }); if (!fm) { engineDebug("srFinal: finishMatch rejected the sets for " + eventId, { per }); return null; }
  return { kind: "final", r: fm, name };
}
function applyFinal(p, f) {
  if (p.awaitFinal) return finalizeEarly(p, tnStoppedActual(p, f.kind === "final", f.r), f.kind === "final" ? "final (Sportradar)" : "stoppage (decided bet stands)", tnStoppedScore(p, f.kind === "final", f.r));
  if (f.kind === "void") { p.resultStatus = "void"; p.actual = NaNv; p.settledAt = Date.now(); p.settledBy = "Sportradar " + f.name; return true; }
  if (f.kind === "retired") return settleRetired(p, f.r);
  const ok = settlePick(p, f.r); if (ok) p.settledBy = "final (Sportradar)"; return ok;
}
/* Design: The long results list is read at most twice an hour for the same game. */
const g_tnResultListAt = new Map();
/* the server calls the match void: a bet that was decided before that stands, and is not waited for any longer */
function tnFinalVoid(p) { p.awaitFinal = false; p.finalAt = Date.now(); p.finalBy = "stoppage (decided bet stands)"; p.synced = false; if (p.score) p.score = p.score.replace(" so far", ""); }
async function autoSettle(force) {
  g_tracker.picks.forEach((p) => { if (p.settledBy === "live (line passed)" && !p.finalAt && p.awaitFinal === undefined) p.awaitFinal = true; });
  const pend = g_tracker.picks.filter((p) => (p.resultStatus === "pending" || p.awaitFinal) && p.nowOff !== true && Date.now() > Number(p.eventDate) + (force ? 30 : 60) * 60000 && Date.now() < Number(p.eventDate) + 7 * 86400000), lists = new Map(), readList = (q) => { if (!lists.has(q)) lists.set(q, sportyTN(q, 120000)); return lists.get(q); }; /* the same list is read once for all bets of a match */ if (!pend.length) return;
  let changed = false;
  try { const r = await fetch(TN_WORKER_URL + "/tn/picks?since=" + (Date.now() - 8 * 86400000), { signal: AbortSignal.timeout(15000) }); const j = await r.json(); const m = new Map(((j && j.rows) || []).map((x) => [x.sig, x]));
    pend.forEach((p) => { const x = m.get(p.signature); if (x && p.awaitFinal && x.status && x.status !== "pending" && isFiniteVal(x.actual)) { finalizeEarly(p, x.actual, "worker", x.score); changed = true; return; } if (p.awaitFinal) { if (x && x.status === "void") { tnFinalVoid(p); changed = true; } return; } if (tnApplyWorkerRow(p, x)) changed = true; });
  } catch (e) { reportSoftFailure("worker-settle", e); }
  await window.engineRaid.each(pend.filter((x) => x.resultStatus === "pending" || x.awaitFinal), 6, async (p) => {
    try { let found = false;
      try { const f = await srFinal(p.eventId); if (f && applyFinal(p, f)) { changed = true; return; } } catch (e) { engineDebug("srFinal miss " + p.eventId, { e: e.message }); }
      const own = p.signature || [p.eventId, p.marketKey, p.line, p.side].join("|"); /* a pick without a name of its own is told apart by what it is */
      if (Date.now() - (g_tnResultListAt.get(own) || 0) < (force ? 5 : 30) * 60000) return;
      for (let page = 1; page <= 20 && !found; page++) {
        const day = await readList("results?start=" + (Number(p.eventDate) - 60 * 60000) + "&end=" + (Number(p.eventDate) + 24 * 3600000) + "&page=" + page); g_tnResultListAt.set(own, Date.now()); /* only a list that was read counts as read */
        (day.tournaments || []).forEach((t) => (t.events || []).forEach((e) => { if (e.eventId !== p.eventId) return; found = true; const st = String(e.matchStatus || "");
          if (p.awaitFinal) { const fin = /cancel|walkover|forfeit|no contest|abandon|retired|defaulted/i.test(st) ? partialScore(e) : fromSporty(e); if (fin) { finalizeEarly(p, tnStoppedActual(p, st === "Ended", fin), /retired|defaulted|abandon|cancel|walkover|forfeit|no contest/i.test(st) ? "stoppage (decided bet stands)" : "final", tnStoppedScore(p, st === "Ended", fin)); changed = true; } }
          else if (/cancel|walkover|forfeit|no contest|abandon/i.test(st)) { p.resultStatus = "void"; p.actual = NaNv; p.voidReason = st || "cancelled"; p.settledAt = Date.now(); p.settledBy = "SportyBet void"; changed = true; }
          else if (/retired|defaulted/i.test(st)) { if (settleRetired(p, partialScore(e))) changed = true; }
          else { const r = fromSporty(e); if (r && settlePick(p, r)) { p.settledBy = "final (SportyBet)"; changed = true; } else engineDebug("auto-settle: no valid final score yet for " + p.eventId + " — left pending"); } }));
        if (page * 100 >= (day.totalNum || 0)) break;
      }
    } catch (e) { engineDebug("auto-settle miss " + p.eventId, { e: e.message }); }
  });
  if (changed) { trackerDebug("automatic settlement pass updated picks", { changed: true, pendingChecked: pend.length }); trackerSave(); renderTracker(); }
}
const g_liveGameStatus = new Map();
let _liveClockPollTimer = null, _liveTickTimer = null, _liveClockPollPromise = null, _liveClockPollInFlight = false, _liveClockPollNo = 0;
function tnLiveClockText(info) { if (!info || !(info.set > 0)) return "LIVE"; const c = info.cur; return "S" + info.set + (c ? " " + c[0] + "-" + c[1] : "") + (info.pscore ? " · " + info.pscore : ""); }
function _tickLiveClocks() {
  if (document.hidden) return; if (g_liveGameStatus.size === 0) { stopLiveClockTicker(); return; }
  document.querySelectorAll("[data-live-clk]").forEach((el) => { const info = g_liveGameStatus.get(el.dataset.liveClk); if (!info) return; const txt = " " + tnLiveClockText(info); if (el.textContent !== txt) el.textContent = txt; });
}
function startLiveClockTicker() { stopLiveClockTicker(); if (g_liveGameStatus.size === 0) return; _liveTickTimer = setInterval(_tickLiveClocks, 1000); }
function stopLiveClockTicker() { if (_liveTickTimer) { clearInterval(_liveTickTimer); _liveTickTimer = null; } }
function scheduleLiveClockPoll(delayMs) { clearTimeout(_liveClockPollTimer); _liveClockPollTimer = setTimeout(() => { _liveClockPollTimer = null; pollLiveGameClocks(); }, Number.isFinite(delayMs) ? Math.max(0, delayMs) : window.Decided.wait(28000)); }
function pollLiveGameClocks() { if (_liveClockPollPromise) return _liveClockPollPromise; const mine = _liveClockPollPromise = _pollLiveGameClocksImpl().finally(() => { if (_liveClockPollPromise === mine) _liveClockPollPromise = null; }); return mine; }
/* Design: the raid never waits for a check of the live games that was already running (it may hang or be old): that one is put aside and a new one starts */
function freshLiveGameClocks() { _liveClockPollPromise = null; _liveClockPollInFlight = false; return pollLiveGameClocks(); }
function tnParseLive(e) {
  const _rawGs = (Array.isArray(e.gameScore) ? e.gameScore : []).map((x) => String(x).split(":").map(Number)), _okGs = (x) => x.length === 2 && x.every((v) => Number.isInteger(v) && v >= 0), _badGs = _rawGs.findIndex((x) => !_okGs(x)); const gs = _badGs < 0 ? _rawGs : _rawGs.slice(_badGs + 1).some(_okGs) ? [] : _rawGs.slice(0, _badGs);
  const ss = String(e.setScore || "").split(":").map(Number); const st = String(e.matchStatus || ""); const m = st.match(/(\d+)/);
  const set = m ? Number(m[1]) : gs.length; const cur = gs.length ? gs[gs.length - 1] : null;
  return { set, sets: ss.length === 2 && ss.every(Number.isFinite) ? ss : null, games: gs, cur, pscore: /^\d+:\d+$|^[0-9A]+:[0-9A]+$/.test(String(e.pointScore || "")) ? String(e.pointScore).replace(":", "-") : "", statusName: st, capturedAt: Date.now() };
}
/* as the worker: worker/results.js STATIC_MTB_CATS */
function tnMtbPossible(p) { const cat = p && TN_DATA.cats[p.cat]; return !!p && (!!(cat && cat.mtb > 0) || /^(ITF|ITF Men|Davis Cup)$/.test(String(p.cat))); }
function tnLivePart(info, p) {
  const dec = Number(p && p.bo) || 3, mtbPossible = tnMtbPossible(p);
  const g = (info.games || []).filter((x, i) => !(mtbPossible && dec === 3 && i === 2));
  return { total: g.reduce((s, x) => s + x[0] + x[1], 0), gA: g.reduce((s, x) => s + x[0], 0), gB: g.reduce((s, x) => s + x[1], 0), nsets: (info.games || []).length };
}
/* a stopped match: points of an unfinished match tie-break are not games (the same count as settleRetired) */
function tnStoppedScore(p, whole, r) { return !whole && r && /^(tg|pa|pb|gh)$/.test(p.marketKey) ? tnScoreOf(p.marketKey, tnLivePart({ games: r.sets }, p)) : tnScoreOf(p.marketKey, r); }
function tnStoppedActual(p, whole, r) { return !whole && r && /^(tg|pa|pb)$/.test(p.marketKey) ? actualOf(p.marketKey, tnLivePart({ games: r.sets }, p)) : actualOf(p.marketKey, r); }
