/* PART of index.html. */
/* Design: Notifications also arrive with the app closed; the bell sits before the gold title of the debug page. */
(function () {
  "use strict";
  var P = "tn", NAME = "🎾 Tennis", W = "https://thebetceo-tennis.dianatiaseca6.workers.dev";
  var KEY = P.toUpperCase() + "_NOTIFY_V1", SUBKEY = P.toUpperCase() + "_PUSH_SUB_V2";
  function cfg() { var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_e) {} return Object.assign({ settled: true, ap: true }, o && typeof o === "object" && !Array.isArray(o) ? o : {}); }
  function saveCfg(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_e) {} }
  function txt(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function perm() { return typeof Notification === "undefined" ? "unsupported" : Notification.permission; }
  function swReg() { try { return window.PushAll ? window.PushAll.own() : Promise.resolve(null); } catch (_e) { return Promise.resolve(null); } } /* this sport's own worker, awake */
  async function show(kind, title, body, tag) {
    try {
      if (kind !== "test" && !cfg()[kind]) return false;
      if (perm() !== "granted") return false;
      var reg = await swReg();
      if (reg && reg.showNotification) try { await reg.showNotification(title, { body: body, tag: tag || kind, icon: "icons/app-192.png" }); return true; } catch (_sw) {}
      new Notification(title, { body: body, tag: tag || kind }); return true;
    } catch (_e) { return false; }
  }
  window[P + "Notify"] = show;
  async function api(path, body) {
    var ctl = new AbortController(), stop = setTimeout(function () { ctl.abort(); }, 15000);
    try {
      var r = await fetch(W + "/push-v1/" + path, Object.assign({ cache: "no-store", signal: ctl.signal }, body ? { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) } : {}));
      var j = null; try { j = await r.json(); } catch (_e) {} return j || { ok: false, error: "http_" + r.status };
    } catch (e) { return { ok: false, error: "network" }; } finally { clearTimeout(stop); }
  }
  function keyBytes(s) { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); var b = atob(s + "===".slice((s.length + 3) % 4)), out = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; }
  var push = { on: false, err: "", checked: false }, redraw = null; /* redraw: brings the open panel up to date */
  function saved() { try { return JSON.parse(localStorage.getItem(SUBKEY) || "null"); } catch (_e) { return null; } }
  /* one at a time: a second tap while the first is at work joins it, and one with a new choice comes after it */
  var atWork = null;
  function ensurePush(force) { if (atWork && !force) return atWork; var job = (atWork || Promise.resolve()).then(function () { return signUp(force); }); atWork = job; var free = function () { if (atWork === job) atWork = null; }; job.then(free, free); return job; }
  async function signUp(force) {
    try {
      var reg = await swReg();
      if (!reg && "PushManager" in window) { push.on = false; push.err = "The app is still getting ready. Try again in a minute."; return false; }
      if (!reg || !reg.pushManager) { push.on = false; push.err = "Background notifications need the Home Screen app (iPhone iOS 16.4 or newer)."; return false; }
      var s0 = saved(), sub = await reg.pushManager.getSubscription();
      if (!force && sub && s0 && s0.ep === sub.endpoint && Date.now() - s0.at < 10 * 6e4 && Date.now() >= s0.at /* a clock that was ahead */) { push.on = true; push.err = ""; return true; }
      var k = await api("key"); if (!k || !k.key) { push.err = "The worker did not answer (" + (k && k.error || "network") + ")."; return false; }
      /* the key the phone was signed up with: the browser knows it, else our own note; when neither does, it signs up anew */
      var want = keyBytes(k.key), had = sub && sub.options && sub.options.applicationServerKey, other = had ? String(new Uint8Array(had)) !== String(want) : !(s0 && s0.key === k.key);
      if (sub && other) { try { await sub.unsubscribe(); } catch (_e) {} sub = null; }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(k.key) });
      var r = await api("subscribe", { sub: sub.toJSON(), settled: !!cfg().settled });
      push.on = !!(r && r.ok); push.err = push.on ? "" : r && r.error === "subscriptions_full" ? "Notifications are already on for " + (r.max || 6) + " phones. Switch them off on one of them first." : "The worker refused the phone (" + (r && r.error || "?") + ").";
      if (push.on) { try { localStorage.setItem(SUBKEY, JSON.stringify({ ep: sub.endpoint, key: k.key, at: Date.now() })); } catch (_e) {} if (window.PushAll) window.PushAll.note(P, sub, k.key); }
      return push.on;
    } catch (e) { push.on = false; push.err = "Could not turn on background notifications: " + String(e && e.message || e).slice(0, 120); return false; }
    finally { push.checked = true; window.__appPushOn = push.on; if (redraw) redraw(); }
  }
  function picks() {
    try { if (typeof g_tracker !== "undefined" && g_tracker && Array.isArray(g_tracker.picks)) return g_tracker.picks.filter(Boolean); } catch (_e) {}
    return [];
  }
  function matchLabel(p) {
    var a = p.homeTeam || p.home || p.teamA || p.playerA || p.p1 || "", b = p.awayTeam || p.away || p.teamB || p.playerB || p.p2 || "";
    return a && b && !/^(nan%?|—|–|-)$/i.test(String(a).trim()) && !/^(nan%?|—|–|-)$/i.test(String(b).trim()) ? a + " vs " + b : String(p.fixtureLabel || p.match || p.matchLabel || p.fixture || "");
  }
  function pickLabel(p) {
    var t = String(p.predictionText || p.displayPick || p.pick || p.side || "").trim();
    var ln = Number(p.line); if (p.line != null && p.line !== "" && isFinite(ln) && t.indexOf(String(Math.abs(ln))) < 0) t += " " + ln;
    var m = String(p.marketName || p.marketLabel || p.market || p.marketKey || "").split("<")[0].trim();
    return (m ? m + " · " : "") + t;
  }
  function keyOf(p) { return String(p.signature || p.id || p.pickId || (p.eventId + "|" + p.marketKey + "|" + p.line + "|" + p.side)); }
  function statusOf(p) { return String(p.resultStatus || p.status || "pending").toLowerCase(); }
  var seen = null, owed = null;
  /* what this phone was already told, kept across opens: the same settlement never notifies twice, however often a sync flips it back and forth */
  var TOLDKEY = P.toUpperCase() + "_NOTIFY_TOLD_V1";
  function told() { try { var o = JSON.parse(localStorage.getItem(TOLDKEY) || "null"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (_e) { return {}; } }
  function markTold(list) { try { var o = told(); list.forEach(function (x) { o[x.k] = x.st; }); var ks = Object.keys(o); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(function (k) { delete o[k]; }); localStorage.setItem(TOLDKEY, JSON.stringify(o)); } catch (_e) {} }
  /* one message for everything that settled since the last look: opening the app after a day away is one summary, never a flood. A message that could not be shown (not allowed yet) is tried again for an hour */
  function tell(list) {
    if (!list.length) return;
    markTold(list);
    var icon = { win: "✅", loss: "❌", push: "➖" }, word = { win: "WIN", loss: "LOSS", push: "PUSH" };
    var line = function (x) { return icon[x.st] + " " + pickLabel(x.p) + (matchLabel(x.p) ? " · " + matchLabel(x.p) : ""); };
    var title, body;
    if (list.length === 1) { var x = list[0]; title = NAME + " · " + (x.corrected ? "Corrected: " : "") + icon[x.st] + " " + word[x.st] + " · " + pickLabel(x.p); body = matchLabel(x.p) + (x.corrected ? " · the final score changed an early result" : ""); }
    else { var c = function (s) { return list.filter(function (x) { return x.st === s; }).length; };
      title = NAME + " · " + list.length + " settled: " + ["win", "loss", "push"].filter(function (s) { return c(s); }).map(function (s) { return c(s) + " " + icon[s]; }).join(" ");
      body = list.slice(0, 5).map(line).join("\n") + (list.length > 5 ? "\n… and " + (list.length - 5) + " more in Tracked Picks" : ""); }
    owed = { at: Date.now(), title: title, body: body }; pay();
  }
  function pay() { var o = owed; if (!o || o.busy) return; if (Date.now() - o.at > 36e5 || !cfg().settled) { owed = null; return; } o.busy = true; show("settled", o.title, o.body, P + "-settled").then(function (ok) { o.busy = false; if (ok && owed === o) owed = null; }); }
  function settledWatch() {
    try {
      if (push.on) { seen = null; owed = null; return; } /* the server push carries it with the app closed; the page never doubles it */
      pay();
      var cur = {}, first = seen === null, fresh = [], already = told();
      picks().forEach(function (p) {
        if (!p || p.lean) return;
        var k = keyOf(p), st = statusOf(p); cur[k] = st;
        if (first || already[k] === st) return;
        if (seen[k] === "pending" && /^(win|loss|push)$/.test(st)) fresh.push({ k: k, st: st, p: p });
        else if (/^(win|loss|push)$/.test(String(seen[k])) && /^(win|loss|push)$/.test(st) && seen[k] !== st && !/manual|^$/i.test(String(p.settledBy || p.settlementSource || ""))) fresh.push({ k: k, st: st, p: p, corrected: true });
      });
      seen = cur; tell(fresh);
    } catch (_e) {}
  }
  setInterval(settledWatch, 30000); setTimeout(function () { settledWatch(); }, 4000);
  window[P + "ApDone"] = function (body) { show("ap", NAME + " Auto Parlay finished", String(body || "Run finished"), P + "-ap-done"); };
  setTimeout(function () { if (perm() === "granted") ensurePush(false); }, 6000);
  /* a sign-up that did not work is tried again each minute, and one that did is told to the server again twice a day */
  if (window.PushAll) window.PushAll.each(function () { var s0 = saved(); if (perm() === "granted" && push.checked && !atWork && (!push.on || !s0 || Date.now() - s0.at > 12 * 36e5)) ensurePush(false); });
  function panel() {
    var old = document.getElementById("appNotifyPanel"); if (old) { if (old._shut) old._shut(); else old.remove(); redraw = null; return; }
    var c = cfg(), d = document.createElement("div");
    d.id = "appNotifyPanel";
    d.setAttribute("style", "position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:2147483001;background:#111827;color:#fff;border:1px solid #374151;border-radius:12px;padding:14px;font:14px/1.4 -apple-system,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.5)");
    var stateHtml = function () {
      var p = perm(), bg = p !== "granted" ? "off (allow notifications first)" : push.on ? "<b style=\"color:#4ade80\">on</b> — arrives with the app closed" : (push.checked ? "<b style=\"color:#f87171\">off</b>" + (push.err ? " — " + txt(push.err) : "") : "checking…");
      return "Permission: <b>" + (p === "granted" ? "allowed" : p === "denied" ? "blocked in phone settings" : p === "unsupported" ? "not available here (open the Home Screen app)" : "not asked yet") + "</b><br>Background: " + bg;
    };
