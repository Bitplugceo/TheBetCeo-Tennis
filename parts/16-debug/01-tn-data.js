/* PART of index.html. */
"use strict";
function isFiniteVal(v) { if (typeof v === "number") return Number.isFinite(v); if (typeof v === "string") return v.trim() !== "" && Number.isFinite(Number(v)); return false; }
/* the version of the formula, set when it is loaded */
let TN_BUILD = "";
const TN_WORKER_URL = "https://thebetceo-tennis.dianatiaseca6.workers.dev";
/* Design: Today's Cloudflare count is a tiny "N/100k" at the top right of the debug page. */
let g_tnUsage = null, g_tnUsageAt = 0, g_tnUsageTimer = null;
function tnUsageFmt(n) { n = Number(n) || 0; return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(n); }
function tnUsageBadgeHtml() {
  const u = g_tnUsage; const txt = u && u.ok ? tnUsageFmt(u.used) + "/100k" : "…/100k";
  const pct = u && u.ok ? u.used / (u.cap || 100000) : 0; const col = pct >= 0.9 ? "#ff5c61" : pct >= 0.7 ? "#ffcf73" : "#7d8590";
  return '<span id="tnUsageBadge" title="Cloudflare worker requests today (the whole account this engine runs on, UTC day)" style="position:absolute;top:3px;right:8px;font-size:9px;font-weight:800;color:' + col + ';letter-spacing:.3px;">' + txt + '</span>';
}
async function tnUsageRefresh() {
  if (g_tnUsageTimer) clearTimeout(g_tnUsageTimer);
  g_tnUsageTimer = setTimeout(() => { const ov = document.getElementById("afdbOverlay"); if (ov && ov.style.display !== "none") tnUsageRefresh(); else g_tnUsageTimer = null; }, 5 * 60e3);
  if (Date.now() - g_tnUsageAt < 60e3 && g_tnUsage) return;
  g_tnUsageAt = Date.now();
  try { const r = await fetch(TN_WORKER_URL + "/usage/v1", { signal: AbortSignal.timeout(15000), cache: "no-store" }); const j = await r.json(); if (j && j.ok) g_tnUsage = j; } catch (_e) {}
  const el = document.getElementById("tnUsageBadge"); if (el) el.outerHTML = tnUsageBadgeHtml();
}
const SR_GISMO = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
const TN_DATA = {"cats":{"ITF":{"n":3636,"avgTotal":20.24,"p3":0.2753,"mtb":0.2158,"tier":"A"},"Challenger":{"n":1120,"avgTotal":22.31,"p3":0.3295,"mtb":0.0,"tier":"A"},"WTA 125K":{"n":444,"avgTotal":21.46,"p3":0.3446,"mtb":0.0,"tier":"A"},"UTR Men":{"n":730,"avgTotal":20.91,"p3":0.2795,"mtb":0.0,"tier":"A"},"UTR Women":{"n":445,"avgTotal":19.97,"p3":0.2517,"mtb":0.0,"tier":"A"},"WTA":{"n":313,"avgTotal":21.72,"p3":0.3163,"mtb":0.0,"tier":"A"},"ATP":{"n":273,"avgTotal":23.95,"p3":0.375,"mtb":0.0,"tier":"B"},"Simulated Reality":{"n":132,"avgTotal":23.14,"p3":0.3561,"mtb":0.0,"tier":"B"},"Simulated Reality Women":{"n":132,"avgTotal":21.24,"p3":0.3106,"mtb":0.0,"tier":"B"},"Davis Cup":{"n":89,"avgTotal":21.63,"p3":0.3258,"mtb":0.0345,"tier":"X"},"Billie Jean King Cup":{"n":15,"avgTotal":21.8,"p3":0.2667,"mtb":0.0,"tier":"X"},"Exhibition":{"n":2,"avgTotal":19.5,"p3":0.0,"mtb":0.0,"tier":"X"},"ITF Men":{"n":73,"avgTotal":19.95,"p3":0.2329,"mtb":0.2941,"tier":"X"}},"tours":[{"id":"sr:tournament:2567","name":"ATP - Australian Open Men Singles 2027","cat":"ATP"},{"id":"sr:tournament:2579","name":"ATP - French Open Men Singles 2027","cat":"ATP"},{"id":"sr:tournament:2591","name":"ATP - US Open Men Singles 2027","cat":"ATP"},{"id":"sr:tournament:2555","name":"ATP - Wimbledon Men Singles 2027","cat":"ATP"},{"id":"sr:tournament:3085","name":"ATP - ATP Shanghai, China Men Singles","cat":"ATP"},{"id":"sr:tournament:52078","name":"Challenger - ATP Challenger Catania, Italy Men Singles","cat":"Challenger"},{"id":"sr:tournament:15628","name":"Challenger - ATP Challenger Jinan, China Men Singles","cat":"Challenger"},{"id":"sr:tournament:30869","name":"Challenger - ATP Challenger Maia, Portugal Men Singles","cat":"Challenger"},{"id":"sr:tournament:40709","name":"Challenger - ATP Challenger Olbia, Italy Men Singles","cat":"Challenger"},{"id":"sr:tournament:35436","name":"Challenger - ATP Challenger Roanne, France, Men Singles","cat":"Challenger"},{"id":"sr:tournament:36093","name":"Challenger - ATP Challenger Santa Cruz 2, Bolivia Men Singles","cat":"Challenger"},{"id":"sr:tournament:45357","name":"UTR Men - UTR Norman M01","cat":"UTR Men"},{"id":"sr:tournament:53598","name":"UTR Men - UTR PTT Concord Men 02","cat":"UTR Men"},{"id":"sr:tournament:49682","name":"UTR Men - UTR PTT Krakow Men 04","cat":"UTR Men"},{"id":"sr:tournament:53600","name":"UTR Men - UTR PTT Newport Beach Men 24","cat":"UTR Men"},{"id":"sr:tournament:53602","name":"UTR Men - UTR PTT Saitama Men 11","cat":"UTR Men"},{"id":"sr:tournament:53606","name":"UTR Women - UTR PTT Newport Beach Women 24","cat":"UTR Women"},{"id":"sr:tournament:53604","name":"UTR Women - UTR PTT Saitama Women 05","cat":"UTR Women"},{"id":"sr:tournament:2571","name":"WTA - Australian Open Women Singles 2027","cat":"WTA"},{"id":"sr:tournament:2583","name":"WTA - French Open Women Singles 2027","cat":"WTA"},{"id":"sr:tournament:2595","name":"WTA - US Open Women Singles 2027","cat":"WTA"},{"id":"sr:tournament:2559","name":"WTA - Wimbledon Women Singles 2027","cat":"WTA"},{"id":"sr:tournament:11117","name":"WTA - WTA Wuhan, China Women Singles","cat":"WTA"},{"id":"sr:tournament:52258","name":"WTA 125K - WTA 125K Lisbon, Portugal Women Singles","cat":"WTA 125K"},{"id":"sr:tournament:46281","name":"WTA 125K - WTA 125K Mallorca, Spain Women Singles","cat":"WTA 125K"},{"id":"sr:tournament:47113","name":"WTA 125K - WTA 125K Rovereto, Italy Women Singles","cat":"WTA 125K"}]};
const TN_CONFIG = Object.freeze({
  lastN: 5, minGames: 4,
});
const TN_MARKETS = { tg: { id: 189, label: "Total Games" }, ts: { id: 314, label: "Total Sets" }, pa: { id: 190, label: "Player A Games" }, pb: { id: 191, label: "Player B Games" } };
const TRACKER_KEY = "TN_TRACKER_V1";
const TN_TEST_MODE = /[?&]tnTest=1\b/.test(location.search) || !!window.__TN_NO_TRACKER;

let g_engineDebugLog = [];
const g_fetchLog = [];
const g_trackerLog = [];
function trackerDebug(msg, data) {
  try {
    const stamp = new Date().toLocaleTimeString("en-US");
    let detail = ""; if (data !== undefined && data !== null) { try { detail = typeof data === "string" ? data : JSON.stringify(data); } catch (_e) { detail = String(data); } }
    const line = "[" + stamp + "] " + msg + (detail ? " | " + detail.slice(0, 900) : "");
    g_trackerLog.unshift(line); if (g_trackerLog.length > 160) g_trackerLog.length = 160;
    if (typeof AFDB !== "undefined" && AFDB && AFDB.log) {
      const level = /fail|error|crash|refus|exception/i.test(msg) ? "ERROR" : /warn|miss|stale|partial/i.test(msg) ? "WARN" : /settle|delete|sync|pull|merge|tracker/i.test(msg) ? "TRACKER" : "INFO";
      AFDB.log(level, "TRACKER", msg, data);
    }
    if (typeof g_trackerView !== "undefined" && g_trackerView === "debug" && typeof renderTracker === "function") renderTracker();
  } catch (_e) {}
}
function engineDebug(msg, data) { try { if (typeof AFDB !== "undefined") AFDB.log(/soft-failure/i.test(msg) ? "WARN" : /fail|crash|error|breakdown|unhandled/i.test(msg) ? "ERROR" : /miss/i.test(msg) ? "WARN" : /^Fixture|fetch/i.test(msg) ? "FETCH" : "ENGINE", "ENGINE", msg, data); } catch (_e) {} try { g_engineDebugLog.unshift("[" + new Date().toLocaleTimeString("en-US") + "] " + msg + (data ? " | " + (() => { try { return String(JSON.stringify(data)); } catch (_j) { return String(data); } })().slice(0, 600) : "")); if (g_engineDebugLog.length > 400) g_engineDebugLog.length = 400; } catch (_e) {} }
function withErrorBoundary(fn, tag) { return async function () { try { return await fn.apply(this, arguments); } catch (e) { engineDebug(tag + " crashed", { error: String(e && e.message || e) }); addIssue(tag + " failed: " + (e && e.message || e)); return undefined; } }; }
function reportSoftFailure(tag, err) { engineDebug("soft-failure " + tag, { error: String(err && err.message || err) }); }
const g_issues = [];
function addIssue(s) { try { if (typeof AFDB !== "undefined") AFDB.log("ERROR", "ISSUE", String(s).replace(/<[^>]*>/g, "").slice(0, 300)); } catch (_e) {} s = String(s).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").slice(0, 300); setEngineAlert(true); if (g_issues[0] && g_issues[0].endsWith("] " + s)) return; g_issues.unshift("[" + new Date().toLocaleTimeString("en-US") + "] " + s); if (g_issues.length > 60) g_issues.length = 60; }
function setEngineAlert(on) { on = !!on || window.__tnSaveFailures > 0; /* picks that can not be saved keep the alarm on, also at a new match */ try { document.body.classList.toggle("engine-alert", !!on); const b = document.getElementById("headerErrorBtn"); if (b) { b.classList.toggle("active", !!on); if (on) { b.style.display = ""; b.style.opacity = "1"; b.style.pointerEvents = "auto"; } else { b.style.opacity = ""; b.style.pointerEvents = ""; } } } catch (_e) {} }
function escapeHtml(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

const NaNv = Number.NaN;
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaNv);
const fmtPct = (v) => (isFiniteVal(v) ? (v * 100).toFixed(1) + "%" : "NaN");
const logit = (p) => Math.log(p / (1 - p));
function normLeagueName(n) { return String(n || "").replace(/\s+/g, " ").trim(); }
function leagueKeyOf(name) { return normLeagueName(name).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""); }
const TN_LEAGUES = Object.create(null);
/* Owner decisions 1-3 (31 Dec 2026), the same words as worker/sb-lines.js: only ATP, WTA, Challenger, WTA 125, UTR,
   Davis Cup and Billie Jean King Cup may play; exhibition/juniors blocked; unknown category is NO PLAY.
   Qualifying may play and is flagged, not blocked. */
function tnQualifying(cat, tn) { return /qualif/i.test(String(cat || "") + " " + String(tn || "")); }
function tnLeagueBlock(cat, tn, home, away, source) {
  const c = String(cat || "").trim(), t = String(tn || "").trim(), known = /^(atp|wta|challenger|utr|davis cup|billie jean king cup)\b/i;
  if (/^itf\b/i.test(c) || /^itf\b/i.test(t)) return "itf";
  if (/simulated|^srl\b|\bsrl\b/i.test(c) || /simulated|^srl\b|\bsrl\b/i.test(t)) return "simulated";
  if (/exhibition/i.test(c) || /exhibition/i.test(t)) return "exhibition";
  if (/\b(junior|juniors|boys|girls|youth)\b/i.test(c) || /\b(junior|juniors|boys|girls|youth)\b/i.test(t)) return "junior";
  if (/doubles/i.test(t) || /doubles/i.test(c) || /\//.test(String(home || "") + String(away || ""))) return "doubles";
  if (String(source || "").trim().toUpperCase() === "BET_GENIUS") return "itf";
  if (!known.test(c) && !known.test(t)) return "unknown";
  return "";
}
function addLeague(id, name, cat) { name = normLeagueName(name); const k = leagueKeyOf(name); if (!k) return null;
  { const parts = name.split(" - "); if (tnLeagueBlock(cat || parts[0], parts.length > 1 ? parts.slice(1).join(" - ") : name)) return null; } if (!TN_LEAGUES[k]) TN_LEAGUES[k] = { key: k, name, cat: String(cat || name.split(" - ")[0]), tids: [], qual: tnQualifying(cat, name) }; if (id && !TN_LEAGUES[k].tids.includes(id)) TN_LEAGUES[k].tids.push(id); return TN_LEAGUES[k]; }
TN_DATA.tours.forEach((t) => addLeague(t.id, t.name, t.cat));
const isDoubles = (name) => /doubles/i.test(String(name || ""));
function curLeague() { const v = (document.getElementById("leagueSelect") || {}).value || ""; return TN_LEAGUES[v] || null; }
function catStats(lg) { if (!lg) return null; const key = lg.cat;
  const c = TN_DATA.cats[key]; return c ? Object.assign({ cat: key, league: lg.name }, c) : null; }
/* Design: the averages of the server are asked for until they are there: after 15 seconds, then every minute, at most 60 times (the PIN screen may hold the first question back) */
async function tnLoadCats(tries) {
  let j = null; try { j = await fetchJson(TN_WORKER_URL + "/tn/cats", "Cats(worker)", 3600000, 8000); } catch (_e) {}
  /* an empty list, or one with hardly anything in it, is no list yet: it is not remembered, and asked for again */
  if (!j || !j.cats || Object.values(j.cats).filter((x) => x && isFiniteVal(x.n) && isFiniteVal(x.avgTotal) && isFiniteVal(x.p3)).length < 5) { _cache.delete(TN_WORKER_URL + "/tn/cats"); if (tries < 60) setTimeout(() => tnLoadCats(tries + 1), tries ? 60e3 : 15e3); return; }
  Object.entries(j.cats).forEach(([k, x]) => { if (!(x && isFiniteVal(x.n) && Number(x.n) >= 0 && isFiniteVal(x.avgTotal) && x.avgTotal > 5 && x.avgTotal < 80 && isFiniteVal(x.p3) && x.p3 > 0 && x.p3 < 1 && isFiniteVal(x.mtb))) return;
    const n = Number(x.n); TN_DATA.cats[k] = Object.assign({}, x, { n, tier: n < 100 ? "X" : (x.tier === "A" || x.tier === "B" ? x.tier : "B") }); });
}
setTimeout(() => tnLoadCats(0), 0);
/* Design: a men's Grand Slam match is best of five, however its name ends (not every list says "Men Singles"); qualifying is best of three */
function defaultBo(lg) { const n = String((lg && lg.name) || ""); return /^ATP - (Australian Open|French Open|Roland Garros|US Open|Wimbledon)\b/i.test(n) && !/qualif|doubles|women|junior|boys|legends|wheelchair/i.test(n) ? 5 : 3; }
