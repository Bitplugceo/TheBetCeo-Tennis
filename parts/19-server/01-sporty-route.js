/* PART of worker/backend.js. */
import { soonMay } from "./aim.js";
import TNEngine from "../engine/tn-engine.js";
import { servedList, matchNow, snapshotAgeMs, SERVED_KEY } from "./match-list.js";
import { refreshSnapshot, SNAPSHOT_KEY, loadSnapshot, loadSnapshotText, bookSelections, cleanSelections, edgePutText, SPORT } from "./sporty.js";
import { leagueAllowed, sportyShape } from "./sb-lines.js";
import { gateStatus, gateMode } from "./gate.js";
import { shadowPrices, booksMeta, booksHealth } from "./books.js";
import { srMatch, srRowOf, srLiveEvent } from "./sr.js";
import { getJson, putJson, update, list, hasStore, remove, PREFIX } from "./store.js";
import { readRange, writeRows, migrateLegacy, pruneShards, purgeRows } from "./shards.js";
import { serveStats } from "./serve.js";
import { compactEvent, isTerminal, isEnded, isRetiredStatus, isDoubles, isSimulated, finalOf, isVoidStatus, historyRow, settleFromRow, mtbPossibleOf, ledgerResultOf, actualOf, gradeOf, sideFits, catStats, fitRatings, nameKey, shardOf, genderOf, REMOVED_MARKETS } from "./results.js";

const GISMO = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
const DAY = 864e5;
export const FINALS_KEEP_DAYS = 730, PLAYER_KEEP_DAYS = 365;
const CATS_MIN_N = 150, HISTORY_KEEP = 30, PICKS_KEEP_DAYS = 120, LEDGER_KEEP_DAYS = 365, BACKFILL_DAYS = 120, DERIVED_EVERY = 2 * 3600e3;
const utcDay = (ms) => new Date(ms).toISOString().slice(0, 10);

/* Design: With a PIN set, every request needs the unlock token, reads included. */
import { TN_LOCK } from "./lock-instance.js";
import { pushSettled, pushItemOf } from "./push.js";
import { evaluateLeagues, LEAGUE_TRUST_RULES } from "./league-trust.js";
import { configLab, ruleName } from "./config-lab.js";
import { edgeRowsOfRecord, tuneAll, edgePublic, EDGE_RULES } from "./edge-learn.js";
export const TN_PUSH_CFG = { engine: "tn", name: "Tennis", subject: "https://bitplugceo.github.io/TheBetCeo-Tennis/", watch: false };
export async function writeAllowed(request, env) { return TN_LOCK.allowed(request, env); }

function snapEvents(snap) { return (snap && Array.isArray(snap.events)) ? snap.events : []; }
/* a tournament without a number goes by its name (no comma in it: the list is asked for with commas) */
const tidOf = (c) => String(c.tid || "") || ("name:" + c.cat + "|" + c.tn).replace(/,/g, " ");
function groupTournaments(events) {
  const by = new Map();
  events.forEach((c) => { const k = tidOf(c); if (!by.has(k)) by.set(k, { id: k, name: c.tn, categoryName: c.cat, categoryId: c.catId, events: [] }); by.get(k).events.push(sportyShape(c)); });
  return [...by.values()];
}
function rowToSporty(r) {
  return { eventId: r.id, estimateStartTime: r.t, status: r.code, matchStatus: r.st, homeTeamName: r.h, awayTeamName: r.a, homeTeamId: r.hid, awayTeamId: r.aid, setScore: r.ss,
    gameScore: (r.g || []).map((x) => x.join(":")), sport: { id: SPORT, name: "Tennis", category: { name: r.cat, tournament: { id: r.tid, name: r.tn } } } };
}
async function sportyRoute(sub, request, url, env, ctx, json) {
  const sb = (body, extra) => json(Object.assign({ bizCode: 10000, data: body }, extra || {}));
  const noSnap = () => json({ bizCode: -1, error: "no_snapshot", message: "The line snapshot has not been built yet (the cron builds it page by page, one SportyBet request at least 10 minutes apart)." }, 503);
  if (sub === "snapshot") {
    const text = await loadSnapshotText(env); if (!text) return noSnap();
    const have = Number(url.searchParams.get("have")), head = text.slice(0, 600), at = Number((/^\{[^{\[]*?"at":(\d+)/.exec(head) || [])[1]), ver = Number((/^\{[^{\[]*?"ver":(\d+)/.exec(head) || [])[1]) || at; /* the number of the list itself, not only its time */
    if (have > 0 && have === ver) return json({ ok: true, same: true, at });
    return new Response(text, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  }
  if (sub === "event" && url.searchParams.get("now") === "1") {
    /* Design (owner's order of 30 Dec 2026): a match that is opened gets the lines of this moment. fresh=1: also when it was read less than a minute ago */
    const id = String(url.searchParams.get("id") || ""); if (!/^sr:match:\d{1,12}$/.test(id)) return json({ bizCode: -1, error: "bad_id" }, 400); if (!hasStore(env)) return json({ bizCode: -1, error: "no_store" }, 503);
    const c = await matchNow(env.BRAIN_BUCKET, (await getJson(env, SNAPSHOT_KEY, null)).value, id, Date.now(), url.searchParams.get("fresh") === "1"); if (!c) return json({ bizCode: -1, error: "not_listed", message: "None of the bookmakers lists this match (it has started, or it was taken off)." }, 404);
    return sb(Object.assign(sportyShape(c), { tn: c }), { source: "three-books", checkedAt: c.la || null });
  }
  if (sub === "tournaments" || sub === "list" || sub === "event") {
    const snap = await loadSnapshot(env); if (!snap) return noSnap(); const ev = snapEvents(snap), meta = { snapshotAt: snap.at, source: "snapshot" };
    if (sub === "tournaments") {
      const by = new Map(); ev.forEach((c) => { const k = tidOf(c); if (!by.has(k)) by.set(k, { id: k, name: c.cat + " - " + c.tn, cat: c.cat, n: 0, first: c.t }); by.get(k).n++; });
      return sb([...by.values()], meta);
    }
    if (sub === "list") {
      const want = new Set(String(url.searchParams.get("tids") || "").split(",").map((x) => x.trim()).filter(Boolean));
      const mine = ev.filter((c) => want.has(tidOf(c))); return sb({ tournaments: groupTournaments(mine), totalNum: mine.length }, meta);
    }
    const id = String(url.searchParams.get("id") || ""); if (!/^sr:match:\d{1,20}$/.test(id)) return json({ bizCode: -1, error: "bad_id" }, 400);
    const c = ev.find((x) => x.id === id); if (!c) return json({ bizCode: -1, error: "not_in_snapshot", message: "This match is not in the line list (started, removed, or not offered).", snapshotAt: snap.at }, 404);
    return sb(Object.assign(sportyShape(c), { tn: c }), meta);
  }
  if (sub === "results") {
    const s = Number(url.searchParams.get("start")), e = Number(url.searchParams.get("end")), page = Math.max(1, Math.min(50, Number(url.searchParams.get("page")) || 1));
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s || e - s > 8 * DAY) return json({ bizCode: -1, error: "bad_window" }, 400);
    if (!hasStore(env)) return sb({ tournaments: [], totalNum: 0 }, { source: "stored finals", store: false });
    const days = []; for (let t = Date.parse(utcDay(s) + "T00:00:00Z"); t <= e; t += DAY) days.push(utcDay(t));
    const rows = [...(await loadDays(env, days, new Map())).values()].filter((r) => r.t >= s && r.t <= e).sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1));
    const slice = rows.slice((page - 1) * 100, page * 100);
    return sb({ tournaments: [{ id: "stored", name: "stored finals", events: slice.map(rowToSporty) }], totalNum: rows.length }, { source: "stored finals (collected hourly)" });
  }
  if (sub === "live") {
    const askedIds = [...new Set(String(url.searchParams.get("ids") || "").split(",").map((x) => x.trim()).filter(Boolean))];
    const ids = askedIds.filter((x) => /^sr:match:\d{1,12}$/.test(x)).slice(0, 25), missing = askedIds.filter((x) => !ids.includes(x));
    const events = [];
    /* six at a time: one after the other a full page of matches took longer than the phone waits */
    for (let i = 0; i < ids.length; i += 6) (await Promise.all(ids.slice(i, i + 6).map(async (id) => [id, srLiveEvent(await srMatch(id, 30), id)]))).forEach(([id, e]) => { if (e) events.push(e); else missing.push(id); });
    return sb({ tournaments: events.length ? [{ id: "sportradar", name: "in-play (Sportradar)", events }] : [] }, { source: "Sportradar match_info", at: Date.now(), asked: ids.length, missing });
  }

  if (sub === "book") {
    if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
    if (!(await writeAllowed(request, env))) return json({ ok: false, error: "locked", message: "PIN required" }, 401);
    if (Number(request.headers.get("Content-Length") || 0) > 65536) return json({ ok: false, error: "body_too_large" }, 413);
    let body; try { const t = await request.text(); if (t.length > 65536) return json({ ok: false, error: "body_too_large" }, 413); body = JSON.parse(t); } catch (_e) { return json({ ok: false, error: "invalid_json" }, 400); }
    const c = cleanSelections(body && body.selections); if (c.error) return json({ ok: false, error: c.error }, 400);
    const r = await bookSelections(env, c.selections); const status = r.status; delete r.status;
    return json(Object.assign(r, { selections: c.selections.length }), status);
  }
  return json({ ok: false, error: "not_found" }, 404);
}

async function gismoRoute(path, ctx) {
  if (!/^[a-z_]+(\/[A-Za-z0-9:_.-]+)*$/.test(path) || /(^|\/)\.+(\/|$)/.test(path)) return new Response(JSON.stringify({ doc: [{ event: "exception", data: { message: "bad path" } }] }), { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
  const ttl = /^(match_info|match_timeline|match_detailsextended|live)/.test(path) ? 30 : 600;
  const cache = caches.default, ck = new Request("https://tn-gismo-cache.local/" + path);
  let hit = null; try { hit = await cache.match(ck); } catch (_e) { /* without the cache the source is asked */ } if (hit) { const h = new Headers(hit.headers), left = ttl - Math.floor((Date.now() - Number(h.get("X-At"))) / 1000); h.set("Access-Control-Allow-Origin", "*"); h.set("Cache-Control", left > 0 ? "max-age=" + left : "no-store"); /* the browser keeps it only for the time that is left */ return new Response(hit.body, { status: 200, headers: h }); }
  let res; try { res = await fetch(GISMO + path, { headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0", Referer: "https://www.sportybet.com/" } }); } catch (e) { return new Response(JSON.stringify({ doc: [{ event: "exception", data: { message: "fetch failed: " + String(e && e.message || e) } }] }), { status: 502, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }); }
  const text = await res.text();
  const out = new Response(text, { status: res.status, headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "max-age=" + ttl, "X-At": String(Date.now()) } });
  let cacheable = false; if (res.ok) { try { const j = JSON.parse(text); cacheable = !!(j && Array.isArray(j.doc) && j.doc.length && !j.doc.some((d) => d && d.event === "exception")); } catch (_e) {} }
  if (cacheable) { const kept = (async () => cache.put(ck, out.clone()))().catch(() => null); /* the answer is good, also when it can not be kept */ if (ctx && ctx.waitUntil) ctx.waitUntil(kept); else await kept; }
  else out.headers.set("Cache-Control", "no-store"); /* a failed answer is never kept, by the browser neither */
  return out;
}

/* a pick can only be settled when its market is one of ours and its side belongs to that market */
const pickValid = (p) => p && typeof p === "object" && typeof p.signature === "string" && p.signature.length > 0 && p.signature.length <= 300 && typeof p.eventId === "string" && p.eventId.length > 0 && p.eventId.length <= 60 && Number(p.eventDate) > 0 && Number.isFinite(Number(p.eventDate)) && typeof p.marketKey === "string" && (REMOVED_MARKETS.has(p.marketKey) /* counted and dropped further on */ || sideFits(p.marketKey, p.side));
