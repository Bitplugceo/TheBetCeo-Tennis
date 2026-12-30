/* PART of index.html. */
/* Design: Every learner changes by itself and writes each change to the change log. */
const TN_LEARN_SNAP_KEY = "TN_LEARN_SNAP_V1", TN_LEARN_LOG_KEY = "TN_LEARN_LOG_V1";
function tnLearnState(W) {
  const st = { model: W ? String(W.use) : "", calib: [], blend: "", bend: "" };
  /* a sum that fails here stops the note: no change is written that never was */
  { const CB = tnV2Calibration(W ? W.use : undefined); st.calib = Object.keys(CB.use || {}).filter((k) => !CB.use[k].past).sort(); const past = Object.keys(CB.use || {}).filter((k) => CB.use[k].past); st.bend = past.length ? String(Math.round(CB.use[past[0]].t * 100) / 100) : ""; }
  { const BW = tnV2BlendWeights(); st.blend = Object.entries(BW.w || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + " " + Math.round(v * 100) + "%").join(", "); }
  return st;
}
function tnLearnLogLoad() { try { const v = JSON.parse(localStorage.getItem(TN_LEARN_LOG_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (_e) { return []; } }
/* a list that is cut says so */
function tnMore(n, shown) { return n > shown ? '<div class="row"><span>and ' + (n - shown) + " more (" + n + " in all)</span><span></span></div>" : ""; }
function tnLearnNote(W) {
  try {
    if (typeof TN_TEST_MODE !== "undefined" && TN_TEST_MODE) return;
    const now = tnLearnState(W); let prev = null; try { prev = JSON.parse(localStorage.getItem(TN_LEARN_SNAP_KEY) || "null"); } catch (_e) { prev = null; }
    /* what is seen now is kept only after the change stands in the list: a change that could not be written is found again next time */
    const seen = () => localStorage.setItem(TN_LEARN_SNAP_KEY, JSON.stringify(now));
    if (!prev || typeof prev !== "object" || !Array.isArray(prev.calib)) { seen(); return; }
    const ch = [], nm = (k) => k === TN_V2_FIRST ? TN_V2_FIRST_NAME : ((TN_V2_CANDIDATES.find(([p]) => k === p + TN_V2.window) || [])[1] || k);
    if (prev.model !== now.model) ch.push("Strength model: " + nm(prev.model) + " → " + nm(now.model) + (W && W.why ? " (" + W.why + ")" : ""));
    const on = now.calib.filter((k) => prev.calib.indexOf(k) < 0), off = (prev.calib || []).filter((k) => now.calib.indexOf(k) < 0);
    if (on.length) ch.push("Calibration switched ON for " + on.map((k) => TN_V2_LABEL[k] || k).join(", ") + " (passed its held-out test)");
    if (off.length) ch.push("Calibration switched OFF for " + off.map((k) => TN_V2_LABEL[k] || k).join(", ") + " (no longer passes)");
    if (prev.blend && now.blend && prev.blend.split(", ").sort().join() !== now.blend.split(", ").sort().join()) ch.push("Blend weights: " + prev.blend + " → " + now.blend);
    if (prev.bend !== undefined && prev.bend !== now.bend) ch.push(now.bend ? "The past matches now bend every chance by " + now.bend + (prev.bend ? " (was " + prev.bend + ")" : "") : "The past matches no longer bend the chances");
    if (!ch.length) { seen(); return; }
    const log = tnLearnLogLoad(); ch.forEach((t) => log.unshift({ at: Date.now(), t })); localStorage.setItem(TN_LEARN_LOG_KEY, JSON.stringify(log.slice(0, 60))); seen();
  } catch (_e) {}
}
