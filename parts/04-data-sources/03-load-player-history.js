/* PART of index.html. */

function tnGismoEnrich(d) {
  const T = (d && d.tournaments) || {}, U = (d && d.uniquetournaments) || {}, R = (d && d.realcategories) || {};
  return ((d && d.matches) || []).map((m) => {
    if (!m || m.tournament || m.sport_event_context) return m;
    const t = T[m._tid] || {}, u = U[m._utid || t._utid] || {}, rc = R[m._rcid || t._rcid] || {};
    const tour = { id: m._utid || t._utid || m._tid || "", name: u.name || t.name || "", ground: m.ground || t.ground || null, best_of: m.bestof || null, gender: t._gender || "" };
    return Object.assign({}, m, { tournament: tour }, rc.name ? { category: { name: rc.name } } : {});
  });
}
function fromGismo(m) {
  if (!m || m.walkover || m.canceled || m.cancelled || m.postponed || m.removed || m.retired || m.disqualified || m.abandoned || !(Number((m._dt || m.time || {}).uts) > 0)) return null; /* one without a date is not from 1970 */
  if (!m.result || !m.result.winner) return null;
  const hn = m.teams && m.teams.home && m.teams.home.name, an = m.teams && m.teams.away && m.teams.away.name; if (!hn || !an || /\//.test(hn + an)) return null;
  const p = m.periods || {}; const sets = [];
  for (let i = 1; i <= 5; i++) { const st = p["p" + i], ok = st && String(st.home == null ? "" : st.home).trim() !== "" && String(st.away == null ? "" : st.away).trim() !== "" && Number.isInteger(Number(st.home)) && Number.isInteger(Number(st.away)) && Number(st.home) >= 0 && Number(st.away) >= 0; if (!ok) { if ([1, 2, 3, 4, 5].some((j) => j > i && p["p" + j])) return null; break; } sets.push([Number(st.home), Number(st.away)]); }
  const meta = tnGismoCompetitionMeta(m);
  const r = finishMatch({ id: "sr:match:" + m._id, t: ((m._dt || m.time || {}).uts || 0) * 1000, h: hn, a: an, hid: m.teams.home.uid, aid: m.teams.away.uid, sets, ground: meta.ground, surface: meta.surface, lg: meta.label, tourCat: meta.cat, tournamentId: meta.tournamentId, competitionLevel: meta.level, gender: meta.gender });
  if (r) r.bo = tnHistoricalBestOf(meta.label, meta.bestOf, r.bo);
  if (r && m.periods && m.periods.ft && (r.sa !== Number(m.periods.ft.home) || r.sb !== Number(m.periods.ft.away))) return null;
  if (r && /^(home|away)$/.test(String(m.result.winner)) && m.result.winner !== (r.sa > r.sb ? "home" : "away")) return null; /* a winner that does not fit the sets */
  return r;
}
const TN_WHOLE_SCORE = /^\s*\d+\s*:\s*\d+\s*$/; /* "6:" is half a score, not 6:0 */
/* the same match under two numbers: the same two players, the same sets, within a day (two sources do not write the same minute) */
function tnSameMatch(a, b) {
  if (!a || !b || !(Math.abs(Number(a.t) - Number(b.t)) < 864e5) || !Array.isArray(a.sets) || !Array.isArray(b.sets)) return false;
  const ah = tnNameKey(a.h), aa = tnNameKey(a.a), bh = tnNameKey(b.h), ba = tnNameKey(b.a), turned = ah === ba && aa === bh && ah !== bh; if (!turned && !(ah === bh && aa === ba)) return false;
  return JSON.stringify(a.sets) === JSON.stringify(turned ? b.sets.map((s) => [s[1], s[0]]) : b.sets);
}
/* LOCKED INPUT fromSporty: owner order, do not change. */
function fromSporty(e) {
  const st = String(e.matchStatus || "");
  if (st !== "Ended") return null;
  if (![].concat(e.gameScore || [], e.setScore == null ? "" : e.setScore).every((x) => TN_WHOLE_SCORE.test(String(x)))) return null;
  const sets = (e.gameScore || []).map((x) => String(x).split(":").map(Number));
  const ss = String(e.setScore || "").split(":").map(Number);
  const c = e.sport && e.sport.category;
  const tour = c && (c.tournament || c.competition) || e.competition || {};
  const label = c ? c.name + " - " + (tour.name || "") : String(e.leagueName || e.competitionName || "");
  const ground = e.ground && (e.ground.name || e.ground) || e.surface || e.courtSurface || tour.ground || "";
  const suppliedBo = e.bestOf || e.best_of || tour.bestOf || tour.best_of;
  const r = finishMatch({ id: e.eventId, t: e.estimateStartTime, lg: label, tourCat: tnTourCatFromLabel(c && c.name || label), ground: String(ground || ""), surface: tnSurfaceKey(ground), h: e.homeTeamName, a: e.awayTeamName, sets, competitionLevel: tour.level || "", gender: String(tour.gender || tnGenderKeyFromLabel(label, c && c.name) || "").toLowerCase() });
  if (!r || r.sa !== ss[0] || r.sb !== ss[1]) return null;
  r.bo = tnHistoricalBestOf(label, suppliedBo, r.bo);
  return r;
}
/* END LOCKED INPUT */
function tnCountSets(sets) { let gA = 0, gB = 0; const sa = sets.filter((s) => s[0] > s[1]).length, sb = sets.filter((s) => s[1] > s[0]).length;
  sets.forEach((s, i) => { const mtb = i === sets.length - 1 && sets.length >= 2 && sets.length <= 3 && Math.max(s[0], s[1]) >= 10;
    if (mtb) { /* one that was not played to its end is nobody's game */ if (s[0] - s[1] >= 2) gA++; else if (s[1] - s[0] >= 2) gB++; } else { gA += s[0]; gB += s[1]; } });
  return { sets, total: gA + gB, gA, gB, sa, sb, nsets: sets.length }; }
function partialScore(e) { const raw = (Array.isArray(e.gameScore) ? e.gameScore : []).map((x) => (TN_WHOLE_SCORE.test(String(x)) ? String(x).split(":").map(Number) : [])), ok = (x) => x.length === 2 && x.every((v) => Number.isInteger(v) && v >= 0), bad = raw.findIndex((x) => !ok(x)); return tnCountSets(bad < 0 ? raw : raw.slice(bad + 1).some(ok) ? [] : raw.slice(0, bad)); }

function normName(n) { return String(n || "").replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
function tnNameKey(n) { return normName(n).split(" ").filter(Boolean).sort().join(" "); }
/* LOCKED INPUT loadPlayerHistory: owner order, do not change. */
async function loadPlayerHistory(name, compId, targetCtx) {
  const out = new Map(); const errs = []; const src = [];
  const num = String(compId || "").match(/^sr:competitor:(\d{1,9})$/);
  if (num) {
    try {
      const d = await gismo("stats_team_lastx/" + num[1] + "/50", 3600000); let n = 0;
      tnGismoEnrich(d).forEach((m) => { const r = fromGismo(m); if (r) { r.self = String(r.hid) === num[1] ? "h" : String(r.aid) === num[1] ? "a" : ""; r.selfName = normName(name); out.set(r.id, r); n++; } });
      if (n) src.push("Sportradar scan " + n);
    } catch (e) { errs.push("Sportradar: " + String(e.message || e)); }
  }
  const target = targetCtx || tnHistoryTargetContext(curLeague(), AppState.fixture);
  const k = tnNameKey(name);
  const rowsForPlayer = () => [...out.values()].filter((m) => m.self || tnNameKey(m.h) === k || tnNameKey(m.a) === k);
  let scoped = tnFilterRecentContext(rowsForPlayer(), target);
  if (scoped.list.filter((m) => Number(m.t) < Date.now()).length < TN_CONFIG.lastN) { /* only what has been played counts */
    try {
      const j = await fetchJson(TN_WORKER_URL + "/tn/history?name=" + encodeURIComponent(name) + (compId ? "&id=" + encodeURIComponent(compId) : ""), "History(worker)", 10 * 60000, 20000); let n = 0;
      ((j && j.rows) || []).forEach((x) => {
        if (!x || !x.id || out.has(x.id) || !(Number(x.t) > 0)) return;
        try { /* one broken row does not cost the others */
        const meta = tnGismoCompetitionMeta(x);
        const label = String(x.lg || (typeof x.competition === "string" ? x.competition : "") || meta.label || "");
        const surfaceText = x.surface || x.ground || x.courtSurface || meta.ground || "";
        const r = finishMatch({ id: x.id, t: Number(x.t), lg: label, tourCat: tnTourCatFromLabel(x.tourCategory || meta.cat || x.category || label), ground: String(surfaceText || ""), surface: tnSurfaceKey(surfaceText), h: x.h, a: x.a, hid: x.hid, aid: x.aid, sets: (x.s || x.sets || []).map((q) => [Number(q[0]), Number(q[1])]), competitionLevel: x.competitionLevel || x.level || meta.level || "", gender: String(x.gender || meta.gender || tnGenderKeyFromLabel(label) || "").toLowerCase() });
        if (r) r.bo = tnHistoricalBestOf(label, x.bestOf || x.best_of || x.bo || meta.bestOf, r.bo);
        if (r) { r.self = compId && x.hid === compId ? "h" : compId && x.aid === compId ? "a" : tnNameKey(x.h) === k ? "h" : tnNameKey(x.a) === k ? "a" : ""; if (r.self) r.selfName = normName(name); }
        if (r && !isDoubles(r.lg) && ![...out.values()].some((y) => tnSameMatch(y, r))) { out.set(r.id, r); n++; }
        } catch (_row) {}
      });
      if (n) src.push("Worker results " + n);
      scoped = tnFilterRecentContext(rowsForPlayer(), target);
    } catch (e) { errs.push("worker history: " + String(e.message || e)); }
  }
  if (typeof window !== "undefined" && window.TN_SHADOW) { const P = window.__tnPoolRows = window.__tnPoolRows || new Map(); out.forEach((r) => { if (r && r.id && !P.has(r.id)) P.set(r.id, { id: r.id, t: r.t, h: r.h, a: r.a, hid: r.hid, aid: r.aid, sets: r.sets, lg: r.lg, tourCat: r.tourCat, gender: r.gender, ground: r.ground || "" }); }); }
  const list = GamesUsed.recent(scoped.list.filter((m) => m && Number(m.t) < Date.now()), Date.now(), null, true).slice(0, TN_CONFIG.lastN); /* this year and the last one */
  return { list, errs, src, rawCount: scoped.raw, eligibleCount: scoped.eligible, excluded: scoped.excluded, context: target };
}
/* END LOCKED INPUT */
function playerView(m, name) { const isH = (m.self && m.selfName === normName(name)) ? m.self === "h" : tnNameKey(m.h) === tnNameKey(name); return { won: isH ? m.sa : m.sb, lost: isH ? m.sb : m.sa, gW: m.sets.reduce((s, x, i) => s + (m.mtb && i === m.sets.length - 1 ? 0 : (isH ? x[0] : x[1])), 0), gL: m.sets.reduce((s, x, i) => s + (m.mtb && i === m.sets.length - 1 ? 0 : (isH ? x[1] : x[0])), 0), tb: m.tb, mtb: m.mtb ? 1 : 0, total: m.total, own: isH ? m.gA : m.gB, oppG: isH ? m.gB : m.gA, nsets: m.nsets, bo: m.bo, t: m.t, opp: isH ? m.a : m.h, home: isH, m }; }

const AppState = { fixtures: [], fixture: null, bo: NaNv, h2h: null, lastFetch: null, sportyEvent: null, autoLines: {} };
const sideKey = (s) => (s === "a" ? "Home" : "Away");
const PLAYER_FIELDS = ["GWon", "GLost", "SWonHome", "SLostHome", "SWonAway", "SLostAway", "XtTb", "XtTot", "XtMtbHome", "XtDaysHome", "XtMtbAway", "XtDaysAway"];

function setVal(id, v) { const el = document.getElementById(id); if (el) el.value = v; }
function setTag(id, on) { const el = document.getElementById(id); if (el) el.style.display = on ? "inline-block" : "none"; }
function fmtDT(ms) { const d = new Date(ms == null || ms === "" ? NaN : Number(ms)); if (!isFinite(d.getTime())) return "time not known"; return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + " at " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }); }
function fmtT(ms) { const d = new Date(ms == null || ms === "" ? NaN : Number(ms)); return isFinite(d.getTime()) ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }) : "time not known"; }
function setStatusHTML(html, type) { const el = document.getElementById("fetchStatus"); if (!el) return; el.className = type || ""; el.style.color = ""; el.innerHTML = html || ""; }
function fetchSpin(msg) { try { AFDB.log("FETCH", "FETCH", msg); engineDebug("Fetch started", { message: msg }); } catch (_e) {} setStatusHTML('<span class="spinner"></span>' + escapeHtml(msg), "loading"); }
function fetchDone(msg, bad, alert) { try { AFDB.log(bad ? (alert ? "ERROR" : "WARN") : "SUCCESS", "FETCH", msg); } catch (_e) {} setStatusHTML('<div style="font-weight:bold;">' + escapeHtml(msg) + "</div>", bad ? "err" : "ok"); if (bad && alert) addIssue(msg); }
function marketStatus(msg, bad) { try { AFDB.log(bad ? "WARN" : "FILL", "MARKET", msg); } catch (_e) {} const el = document.getElementById("marketAutoStatus"); if (el) { el.textContent = msg || ""; el.style.color = bad ? "#d92d2a" : ""; } }
function setStatus(id, msg, bad) { const el = document.getElementById(id); if (!el) return; el.textContent = msg; el.style.color = bad ? "#ff5c61" : ""; if (bad) addIssue(msg); }
