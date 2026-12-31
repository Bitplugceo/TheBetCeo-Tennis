/* PART of index.html. */
/* LOCKED INPUT: every part of this file between a LOCKED INPUT note and its END note is locked.
   Owner order (21 Dec 2026): this code fetches or reads stats, fixtures or market lines. No AI model or developer may
   change, rename, refactor or "fix" it unless the owner asks for that change in their own words.
   tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed. */
/* Tennis last-5 only: shared/tn-formula.js is not changed, so its inputs are cut to five here and its model names say five. */
(function () {
  const cut = (h) => h && typeof h === "object" ? { A: Array.isArray(h.A) ? h.A.slice(0, 5) : h.A, B: Array.isArray(h.B) ? h.B.slice(0, 5) : h.B } : h;
  const cutX = (X) => Object.assign({}, X, { hist: cut(X && X.hist), histFull: cut(X && X.histFull), h2h: Array.isArray(X && X.h2h) ? X.h2h.slice(0, 5) : X && X.h2h });
  const candidates = TNFormula.candidates;
  TNFormula.CFG = Object.freeze(Object.assign({}, TNFormula.CFG, { window: 5, lowConfMatches: 4 }));
  TNFormula.candidates = (X, cal, format, C) => {
    const out = {};
    Object.entries(candidates(cutX(X), cal, format, C)).forEach(([k, v]) => {
      const key = k.replace(/10$/, "5");
      out[key] = v && typeof v === "object" ? Object.assign({}, v, { src: typeof v.src === "string" ? v.src.replace(/last 1[0]/g, "last 5") : v.src, st: v.st && typeof v.st.src === "string" ? Object.assign({}, v.st, { src: v.st.src.replace(/last 1[0]/g, "last 5") }) : v.st }) : v;
    });
    return out;
  };
  TNFormula.plays = (cands) => ["p5", "5"].find((k) => cands && cands[k]);
  const strength = TNFormula.strength;
  TNFormula.strength = (X, win, cal, wf) => strength(cutX(X), Math.min(Number(win) || 5, 5), cal, wf);
})();
const TN_V2 = Object.freeze({ /* the settings of the formula itself stand in shared/tn-formula.js (TNFormula.CFG), nowhere else */
  build: "tn-engine-v2.3.0-last5-" + TNFormula.ID,   /* the version of the formula stands in the name, so predictions, records and learnt settings of two formulas never mix */
  cbUrl: TN_WORKER_URL,
  window: 5,                /* Design: The last 5 matches per player, nothing older. */
  windowMinN: 200,
  blendShrinkN: 200,
  calibMinN: 200,
  priorN: 300,
  minEdge: 0.03,
  lowConfMatches: 4,
});
if (typeof TN_BUILD !== "undefined") TN_BUILD = TN_V2.build;
const TN_V2_MARKETS = [
  { k: "tg", label: "Total match games",       line: "tgMarket", s: ["OVER", "UNDER"] },
  { k: "gh", label: "Game handicap (A line)",  line: "ghMarket", s: ["A", "B"] },
  { k: "pa", label: "Player A games",          line: "paMarket", s: ["OVER", "UNDER"] },
  { k: "pb", label: "Player B games",          line: "pbMarket", s: ["OVER", "UNDER"] },
  { k: "sh", label: "Set handicap (A line)",   line: "shMarket", s: ["A", "B"] },
  { k: "ft", label: "First set total games",   line: "ftMarket", s: ["OVER", "UNDER"] },
  { k: "fh", label: "First set handicap (A line)", line: "fhMarket", s: ["A", "B"] },
];
const TN_V2_AB = new Set(["gh", "sh", "fh"]);
/* Design: Match Winner, 1st Set Winner, Total Sets and Winner & Total Games are gone for good: never predicted, tracked,
   stored or scored. */
const TN_V2_KEYS = new Set(TN_V2_MARKETS.map((m) => m.k));
const tnV2El = (id) => document.getElementById(id);
function tnV2Num(id, signed) {
  const v = String((tnV2El(id) || {}).value || "").trim(); if (!v) return null;
/* LOCKED NOTE #22: chosen by the owner, see LOCKED-NOTES.md. */
  const r = !signed && v.match(/^(\d+(?:\.\d+)?)\s*[-\u2013\u2014]\s*(\d+(?:\.\d+)?)$/); if (r) return Number(r[1]) > 0 && Number(r[2]) > 0 ? Math.round(Number(r[1]) + Number(r[2])) / 2 : NaN; /* a range, however wide, counts with its middle, to the half */
  if (!(signed ? /^[+-]?\d+(\.\d+)?$/ : /^\+?\d+(\.\d+)?$/).test(v)) return NaN;
  return Number(v);
}

function tnV2CatGender(cat) {
  if (/women|wta|billie jean/i.test(cat)) return "women";
  if (/^(atp|challenger|utr men|davis cup)$/i.test(cat)) return "men";
  return "";
}
function tnV2Pool(gender) {
  let n = 0, t = 0, p = 0, m = 0;
  Object.entries(TN_DATA.cats || {}).forEach(([k, c]) => { if (!c || !(c.n > 0) || /simulated|^itf/i.test(k) || (gender && tnV2CatGender(k) !== gender)) return; n += c.n; t += c.n * c.avgTotal; p += c.n * c.p3; m += c.n * c.p3 * (Number(c.mtb) || 0); }); /* the share is one of the third sets */
  return n ? { n, avgTotal: t / n, p3: p / n, mtb: p > 0 ? m / p : 0 } : null;
}
function tnV2Category(lg) {
  const own = catStats(lg), gender = tnGenderKeyFromLabel(lg.name, lg.cat) || tnV2CatGender(lg.cat);
  const pool = tnV2Pool(gender) || tnV2Pool("") || { n: 0, avgTotal: 21.3, p3: 0.3, mtb: 0.1 }; /* nothing at all is known: the averages of the matches the page was built with */
  if (!own) return { cat: lg.cat, n: 0, avgTotal: pool.avgTotal, p3: pool.p3, mtb: pool.mtb, gender };
  const S = TNFormula.category(own, pool, TN_V2.priorN);
  return { cat: lg.cat, n: own.n, avgTotal: S.avgTotal, p3: S.p3, mtb: S.mtb, gender };
}
/* Design: the formula itself is shared/tn-formula.js, the same file the backtest plays past matches with; the app only hands it what it has loaded */
/* Design: the owner's order of 24 Dec 2026: the projection and the rule count the same meetings, the newest five, the ones in the boxes */
const tnV2X = () => { if (typeof AppState === "undefined") return {}; const cut = (h) => h && typeof h === "object" ? { A: Array.isArray(h.A) ? h.A.slice(0, 5) : h.A, B: Array.isArray(h.B) ? h.B.slice(0, 5) : h.B } : h; return Object.assign({}, AppState, { h2h: Array.isArray(AppState.h2h) ? AppState.h2h.slice(0, engineRule.MEETINGS) : AppState.h2h, hist: cut(AppState.hist), histFull: cut(AppState.histFull) }); };
/* Design: the player ratings of the day (tools/ratings-job.mjs). The app reads the file when it starts and every three hours; a player is found by the number
   in the source. While the server is locked it refuses, then it is asked again every five seconds, so it is there right after the PIN. */
const tnForm = (function () {
  const EVERY = 3 * 36e5, AGAIN = 60e3, st = { file: null, at: 0, tried: 0, error: null, fails: 0 }; let busy = null, timer = 0;
  function take(f) { if (!f || f.v !== 1 || !f.p || !f.base) throw new Error("not a ratings file"); if (f.id !== TNFormula.RATING_ID) throw new Error("ratings of another version"); st.file = f; st.at = Date.now(); st.error = null; st.fails = 0; }
  function pull(force) {
    if (busy) return busy; const wait = /HTTP 40[13]|abort/i.test(st.error || "") ? 4500 : AGAIN; if (!force && ((st.file && Date.now() - st.at < EVERY) || (st.error && Date.now() - st.tried < wait))) return Promise.resolve(st.file); st.tried = Date.now();
    busy = (async () => { const ctl = new AbortController(), stop = setTimeout(() => ctl.abort(), 15000);
      try { const gz = typeof DecompressionStream === "function", r = await fetch(TN_WORKER_URL + "/tn/form" + (gz ? "" : "?plain=1"), { credentials: "omit", signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status); take(gz ? await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json() : await r.json()); }
      catch (e) { st.error = String((e && e.message) || e); st.fails++; if (!st.file && !timer) timer = setTimeout(() => { timer = 0; pull(false); }, /HTTP 40[13]|abort/i.test(st.error) ? 5000 : AGAIN + 500); } finally { clearTimeout(stop); busy = null; }
      return st.file; })(); return busy;
  }
  const no = (id) => (/(\d{1,12})$/.exec(String(id || "")) || [])[1];
  /* what the formula needs of one match, or null */
  function of(f) { const F = st.file; if (!F || !f) return null; const a = no(f.hid), b = no(f.aid); return a && b ? { at: F.at, id: F.id, base: F.base, A: F.p[a] || null, B: F.p[b] || null } : null; }
  if (typeof document !== "undefined" && typeof setTimeout === "function" && !(typeof TN_TEST_MODE !== "undefined" && TN_TEST_MODE)) { setTimeout(() => pull(false), 1200); setInterval(() => { if (!document.hidden) pull(false); }, 15 * 60e3); }
  /* a prediction waits for the ratings, at most eight seconds; after one failed try they are asked for again five seconds later. After three failures in a row the minute counts again */
  const nap = (ms) => new Promise((r) => setTimeout(r, ms)), good = () => !!st.file && !(Date.now() - Number(st.file.at) >= 4 * 864e5);
  const ready = () => (good() || (typeof TN_TEST_MODE !== "undefined" && TN_TEST_MODE) ? Promise.resolve(st.file) : Promise.race([busy || st.fails >= 3 ? pull(false) : nap(Math.max(0, st.tried + 5e3 - Date.now())).then(() => pull(true)), nap(8000).then(() => st.file)]));
  /* the honest win chance and its test, when it belongs to this version of the formula */
  const honest = () => { const F = st.file, H = F && F.honest; return H && Date.now() - F.at < 4 * 864e5 && H.id === "H1/" + TNFormula.ID ? H : null; };
  return { state: st, take, pull, ready, of, honest };
})();
const tnV2Calibrate = (C) => TNFormula.calibrate(C), tnV2Format = (lg, bo, C) => TNFormula.format(lg && lg.name, bo, C), tnV2P = (k) => TNFormula.par(tnV2X(), k);
/* The games share of matches over best of five is turned into a strength with the table of best of three. Worked out: that moves a chance by 0.0003 to 0.0025, too little to change a pick, so the
   formula stays as it was tested on the past matches. */
const tnV2Candidates = (cal, format, C) => TNFormula.candidates(Object.assign({}, tnV2X(), { form: tnForm.of(tnV2X().fixture) }), cal, format, C), tnV2Distribution = TNFormula.distribution;

function tnV2ReadInputs() {
  const out = {};
  TN_V2_MARKETS.forEach((m) => {
    const line = m.line ? tnV2Num(m.line, TN_V2_AB.has(m.k)) : null;
    out[m.k] = { line, meta: (AppState.lineMeta || {})[m.k] || null };
  });
  return out;
}
function tnV2Confidence(C) {
  const H = AppState.histFull || AppState.hist || {}, nA = (H.A || []).length, nB = (H.B || []).length;
  let level = "Medium";
  if (nA < 4 || nB < 4) level = "Very low";
  else if (nA < TN_V2.lowConfMatches || nB < TN_V2.lowConfMatches || C.n < 100) level = "Low";
  return { level };
}
function tnV2ApplyCalib(r, cb) {
  const pr = r.model; if (!pr || !cb) return r; const nv = 1 - pr.push; if (!(nv > 0)) return r;
  const p = Math.min(1 - 1e-6, Math.max(1e-6, pr.s1 / nv)), x = cb.a + cb.b * logit(p), top = logit(0.7), q = TNEngine.util.sigm(cb.t && Math.abs(x) > top ? Math.sign(x) * (top + cb.t * (Math.abs(x) - top)) : x);
  if (cb.past && Math.abs(q - p) < 1e-9) return r;
  r.calibrated = { from: p, to: q, n: cb.n, past: !!cb.past }; r.model = { s1: q * nv, s2: (1 - q) * nv, push: pr.push }; r.modelNoPush = { s1: q, s2: 1 - q };
  if (r.edge) {
    const side = (e, pm) => Object.assign({}, e, { pModel: pm, diff: pm - 0.5 });
    const e1 = side(r.edge.s1, q), e2 = side(r.edge.s2, 1 - q); r.edge = { s1: e1, s2: e2, best: q >= 0.5 ? e1 : e2 };
  }
  return r;
}
/* Design: a grade is the win chance of the pick at the played line, the same cuts in every engine */
const TN_GRADE_CUTS = Object.freeze({ A: 0.65, B: 0.58 });
function tnGradeOf(p) { return p >= TN_GRADE_CUTS.A ? "A" : p >= TN_GRADE_CUTS.B ? "B" : "C"; }
