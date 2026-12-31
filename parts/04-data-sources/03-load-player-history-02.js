/* PART of index.html. */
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
