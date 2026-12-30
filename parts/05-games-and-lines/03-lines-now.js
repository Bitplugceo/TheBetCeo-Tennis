/* PART of index.html. */
/* Design (owner's order of 30 December 2026: the latest line counts): the list in memory answers at once; a match that is opened, or run, is also asked for at the bookmakers at that moment, through our own
   server and at most once a minute. What they say goes into the list in memory, and a list that comes later does not put an older line back. */
const TN_LINES_OLD_MS = 10 * 60000, TN_LIVE_AGAIN_MS = 60000, TN_LIVE_KEEP_MS = 90 * 60000;
const g_tnLive = new Map(); /* match number: { t: when it was asked for, c: the match as it was then, p: the question on its way } */
/* the list with the matches that were read after it was written */
function tnWithLive(snap) {
  let n = 0; const now = Date.now(), events = ((snap && snap.events) || []).map((c) => { const x = c && g_tnLive.get(c.id), y = x && x.c; if (!y || !(Number(y.la) > (Number(c.la) || 0)) || !(now - Number(y.la) < TN_LIVE_KEEP_MS)) return c; n++; return y; });
  return n ? Object.assign({}, snap, { events }) : snap;
}
/* true when newer lines came. quiet: the one who asks shows them */
/* LOCKED INPUT tnLinesNow: owner order, do not change. */
function tnLinesNow(id, quiet) {
  id = String(id || ""); const had = g_tnLive.get(id); if (!/^sr:match:\d+$/.test(id)) return Promise.resolve(false); if (had && had.p) return had.p; if (had && Date.now() - had.t < TN_LIVE_AGAIN_MS) return Promise.resolve(false);
  const x = { t: Date.now(), c: had ? had.c : null, p: null }; g_tnLive.delete(id); g_tnLive.set(id, x); while (g_tnLive.size > 80) g_tnLive.delete(g_tnLive.keys().next().value);
  x.p = (async () => {
    try {
      const c = await sportyTN("event?now=1&id=" + encodeURIComponent(id), 0).then((d) => d && d.tn); if (!c || c.id !== id || !Array.isArray(c.L) || !c.L.length) return false; /* nobody answers now: the kept lines stay */
      x.c = c; const was = g_sbSnap, now = was ? tnWithLive(was) : was; if (!was || now === was) return false;
      g_sbSnap = now; window.__tnSbSnap = now; if (!quiet) tnLinesRenewed(was, now); return true;
    } catch (e) { engineDebug("lines of this moment: no answer", { match: id, error: String(e && e.message || e).slice(0, 120) }); return false; } finally { x.p = null; }
  })();
  return x.p;
}
/* END LOCKED INPUT */
