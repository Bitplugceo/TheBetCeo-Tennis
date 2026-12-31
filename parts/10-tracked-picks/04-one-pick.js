/* PART of index.html. */
/* Design: one pick per match and market, the same on every screen. It moves with the bookmaker's line, or becomes NO PLAY; the background run's newest prediction and the bookmaker's list bring the line of now.
   Tennis decides by chance, so how far a line may go is counted from the chance and how much games swing. */
const tnOnePick = (() => {
  const fin = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)), AP = () => window.BBAutoParlay, bareId = (v) => "sr:match:" + String(v == null ? "" : v).replace(/^sr:match:/, "");
  const STEP = { tg: [1, 3], gh: [1, 3], pa: [1, 2.5], pb: [1, 2.5], sh: [1, 2], ft: [1, 2], fh: [1, 2] }, SWING = { tg: 4.5, gh: 4, pa: 2.6, pb: 2.6, sh: 1, ft: 1.8, fh: 2.4 };
  const sideOf = (p) => { const t = String(p && p.side || "").toLowerCase(); return t === "a" ? "home" : t === "b" ? "away" : /^(over|under)$/.test(t) ? t : ""; };
  const answer = (m, at) => (m && fin(m.line) ? { at: at || 0, line: Number(m.line), side: sideOf(m), plays: m.pick !== "NO PLAY" && !!m.pick, reach: engineRule.hard() ? m.reach || null : undefined, chance: fin(m.chance) && Number(m.chance) > 0 ? Number(m.chance) : null, need: 0.5 + (fin(m.minEdge) ? Number(m.minEdge) : TN_V2.minEdge), sd: SWING[m.marketKey] || 3, grade: String(m.grade || ""), proj: fin(m.proj) ? Number(m.proj) : null } : null);
  const chanceOf = (m) => (fin(m.winProbability) ? Number(m.winProbability) / Math.max(1e-9, 1 - (Number(m.pushProbability) || 0)) : fin(m.pSide) ? Number(m.pSide) : fin(m.prob) ? Number(m.prob) : null);
  /* the fields of a pick that change when it moves with the line */
  const MOVES = ["openLine", "nowOff", "nowLine", "movedAt", "line", "pick", "displayPick", "proj", "edge", "prob", "pRaw", "pushProbability", "winProbability", "grade", "sportyBook", "lineSrc", "quoteAt", "reach", "side", "bo", "dq"]; /* the side too: the text of a pick and its result always speak of the same bet */
  const move = (p, x) => {
    if (p.openLine == null) p.openLine = x.first;
    p.movedAt = x.at; p.updatedAt = Date.now(); p.synced = false; if (!x.play) { p.nowOff = true; p.nowLine = x.line; return; }
    const t = String(p.pick || ""), s = sideOf(p), v = s === "away" ? 0 - x.line : x.line, moved = Math.abs(x.line - Number(p.line)) > 1e-6, proj = x.m && fin(x.m.proj) ? x.m.proj : fin(p.proj) ? Number(p.proj) : null, ab = s === "home" || s === "away"; delete p.nowOff; delete p.nowLine;
    p.pick = ab ? t.replace(/[+-]?\d+(\.\d+)?\s*$/, (v > 0 ? "+" : "") + v) : t.replace(/\d+(\.\d+)?\s*$/, String(x.line)); if (p.displayPick) p.displayPick = p.pick; p.line = x.line;
    if (x.m && x.m.reach !== undefined) { if (x.m.reach) p.reach = x.m.reach; else delete p.reach; } if (moved) { delete p.sportyBook; delete p.winProbability; if (p.lineSrc === "Manual") p.lineSrc = ""; /* it stands on the bookmaker's line now */ } if (fin(x.chance)) { p.prob = Math.round(x.chance * 1000) / 1000; p.pRaw = p.prob; if (Number(p.line) % 1) p.pushProbability = 0; else delete p.pushProbability; /* on a whole line the chance of a push is not known here */ }
    if (proj !== null) { p.proj = Math.round(proj * 10) / 10; p.edge = Math.round((ab ? (s === "home" ? 1 : -1) * (proj + x.line) : proj - x.line) * 10) / 10; } if (x.grade || fin(x.chance)) p.grade = x.grade || tnGradeOf(x.chance);
  };
  /* the same pick from the Worker: the copy that moved last says where it stands */
  const take = (p, o) => { if (!o || !o.side || !(Number(o.movedAt) > (Number(p.movedAt) || 0)) || p.resultStatus !== "pending") return false; MOVES.forEach((k) => { if (o[k] === undefined) delete p[k]; else p[k] = o[k]; }); return true; };
  let memo = { snap: null, m: {} };
  const mainOf = (id) => { const snap = window.__tnSbSnap; if (!snap) return null; if (memo.snap !== snap) memo = { snap, m: {} }; if (!(id in memo.m)) { let x = null; try { const ev = tnSbEvent(snap, id); x = ev ? { at: Number(ev.la) || Number(snap.at) || Date.now(), main: tnSbLines(ev).main } : null; } catch (_e) {} memo.m[id] = x; } return memo.m[id]; };
  const P = window.LineWatch.page({
    picks: () => (g_tracker && g_tracker.picks) || [], open: (p) => !p.lean && String(p.resultStatus || "pending") === "pending", ids: (p) => [p.eventId], market: (p) => p.marketKey, side: sideOf, line: (p) => (fin(p.line) ? Number(p.line) : null), at: (p) => Number(p.createdAt) || 0, steps: (mk) => STEP[mk] || [1, 3],
    newest: (ids, mk) => {
      const x = ids.map((i) => tnSavedMap()[bareId(i)]).find(Boolean), lg = x && x.b === TN_V2.build && Number(x.t) > Date.now() && x.m === engineRule.tag() ? (TN_LEAGUES[x.lg] || {}).name || (g_tracker.picks.find((y) => ids.includes(y.eventId)) || {}).league || "" : "", z = lg ? x.r.find((y) => y.k === mk) : null; if (!z || !!x.p !== !!tnLeaguePausedWhy(lg) || z.nd !== null && Math.abs(Number(z.nd) - tnMinEdgeFor(lg, mk)) > 1e-3) return null; /* only an answer of the rules of now counts */
      const at = answer({ marketKey: mk, line: z.pl, reach: z.rc, side: z.sd, pick: z.pk || "NO PLAY", chance: z.s, minEdge: z.nd, grade: z.g, proj: z.pr }, Number(x.at)); return at && Object.assign({}, at, { line: Number(z.ln), ref: at });
    },
    now: (p, mk) => { const L = mainOf(bareId(p.eventId)), q = L && L.main[mk]; return q && fin(q.line) ? { at: L.at, line: Number(q.line) } : null; },
    self: (p) => answer({ marketKey: p.marketKey, line: p.line, reach: p.reach, side: p.side, pick: p.pick, chance: chanceOf(p), minEdge: tnMinEdgeFor(p.league, p.marketKey) }, 0), name: (p) => String(p.displayPick || p.pick || ""), plays: (m) => !!sideOf(m) && !!m.pick && m.pick !== "NO PLAY",
    start: (p) => Number(p.eventDate), opened: (p) => (fin(p.openLine) ? Number(p.openLine) : null), off: (p) => p.nowOff === true, seen: (p) => p.movedAt, shown: (p) => p.nowLine, quiet: () => !!window.TN_SHADOW, move,
    /* a pick that was NO PLAY at the start goes out once the Worker knows it too */
    twin: (list) => { list.forEach((p) => { if (g_tracker.picks.some((q) => !list.includes(q) && q.signature === p.signature)) return; tnTombAdd(p); }); g_tracker.picks = g_tracker.picks.filter((p) => !list.includes(p)); }, drop: (list) => { const out = list.filter((p) => p.synced || Date.now() - Number(p.eventDate) > 864e5); if (!out.length) return false; out.forEach((p) => { if (!p.synced) tnTombAdd(p); }); /* one that the server never heard about is taken away there too */ g_tracker.picks = g_tracker.picks.filter((p) => !out.includes(p)); }, save: () => { trackerSave(); renderTracker(); syncPicksToWorker(); },
    none: (m) => m,
    wear: (m, f) => { const t = String(f.displayPick || f.pick || ""); return Object.assign({}, m, { pick: t, displayPick: t, line: Number(f.line), displayLineUsed: Number(f.line), side: f.side, winProbability: chanceOf(f) !== null ? chanceOf(f) * (1 - (Number(f.pushProbability) || 0)) : m.winProbability, pushProbability: Number(f.pushProbability) || 0, confidence: f.grade || m.confidence, confidenceDisplay: f.grade || m.confidenceDisplay, edge: fin(f.edge) ? Number(f.edge) : m.edge, isLock: f.isLock === true, note: "", noPlayReason: "", sportyBook: f.sportyBook || (Number(f.line) === Number(m.line) && f.side === m.side ? m.sportyBook : undefined) || undefined }); },
    redraw: () => { AP().fillReady(); }
  });
  let asked = false;
  /* the tracker asks for the background run's newest predictions; tnPullSaved itself waits ten minutes between two questions */
  const fresh = () => { if (window.TN_SHADOW || TN_TEST_MODE || asked || document.hidden || !P.any()) return; asked = true; Promise.resolve(tnPullSaved(false)).then((n) => { asked = false; if (n) renderTracker(); }, () => { asked = false; }); };
  const boxLine = (r, ids) => { const n = answer({ marketKey: r.marketKey, line: r.line, reach: r.reach, side: r.side, pick: r.pick, chance: r.pSide, minEdge: r.minEdge, grade: r.grade, proj: r.proj }, 0); return n ? P.boxLine(Object.assign({}, r, { createdAt: 0 }), n, ids) : ""; };
  return Object.assign({}, P, { answer, chanceOf, boxLine, fresh, take });
})();
window.tnOnePick = tnOnePick;
/* Design: the Edge Lab, backup, restore and CSV of basketball, by the owner's order of 24 Dec 2026 (shared/edge-lab.js) */
EdgeLab.start({ engine: "tennis", unit: "games", picks: () => g_tracker.picks, market: (p) => (typeof TN_V2_LABEL !== "undefined" && TN_V2_LABEL[p.marketKey]) || p.market || String(p.marketKey || ""), dq: (p) => tnDqOf(p), score: (p) => (p.actualScore ? p.actualScore : p.score ? TableView.score(p.score) : isFiniteVal(p.actual) || typeof p.actual === "string" ? p.actual : ""),
  trust: () => (g_tnTrust && g_tnTrust.leagues) || {}, deleted: () => tnTombOut(), merge: tnRestorePicks, sync: () => pullWorkerPicks(true) });
function trackPicks(list, lg, A, B) {
  const f = AppState.fixture; if (!f || !f.eventId) { addIssue("Pick not tracked: no fixture selected (manual entries are not tracked)."); return; }
  if (tnStartedNow(f)) { addIssue("Pick not tracked: this match has already started."); return; }
  list.forEach((p) => {
    /* the bookmaker moved its line, or a later run sees no pick any more: the one pick follows by itself (tnOnePick), no second row */
    if (tnOnePick.firstPick([f.eventId], p.marketKey)) return;
    const sig = (window.TN_SHADOW ? "auto|" : "") + f.eventId + "|" + p.marketKey; const old = g_tracker.picks.find((x) => x.signature === sig);
    if (old) { if (old.resultStatus !== "superseded") return; g_tracker.picks = g_tracker.picks.filter((x) => x !== old); /* what an old row knew does not come back with it: it is made anew */ }
    g_tracker.picks.unshift({ signature: sig, rule: engineRule.tag(), eventId: f.eventId, leagueKey: lg.key, league: lg.name, cat: lg.cat, bo: AppState.bo, homeTeam: A, awayTeam: B, pairKey: [normName(A), normName(B)].sort().join("|"), eventDate: f.start, createdAt: Date.now(), marketKey: p.marketKey, mv: TN_BUILD, market: p.name, line: p.line, paid: p.paid || undefined, priceReceipt: p.priceReceipt || PriceReceipt.missing(p, "NO_PRICE_PASS_RECEIPT"), reach: p.reach || undefined, dq: p.dq || undefined, side: p.side, pick: p.pick, grade: p.grade, qLo: p.qLo > 0 ? p.qLo : undefined, qHi: p.qHi > 0 ? p.qHi : undefined, nEff: p.nEff === undefined ? undefined : p.nEff, lean: !!p.lean, isLock: !!p.isLock, lockOld: !!p.lockOld, lockNew: !!p.lockNew, lockRule: p.lockRule || undefined, proj: Math.round(p.proj * 10) / 10, edge: Math.round(p.edge * 10) / 10, prob: isFiniteVal(p.pSide) ? Math.round(p.pSide * 1000) / 1000 : NaNv, resultStatus: "pending", actual: NaNv, pRaw: p.pRaw, pushProbability: isFiniteVal(p.push) ? p.push : 0, build: TN_BUILD, lineSrc: (p.meta && p.meta.source) || "", quoteAt: (p.meta && p.meta.at) || null, sportyBook: tnBookSel(p, f) || null, auto: !!window.TN_SHADOW });
  });
  g_tracker.picks = tnDedupe(g_tracker.picks);
  trackerSave(); renderTracker(); syncPicksToWorker();
}
let g_tnPushBusy = false;
