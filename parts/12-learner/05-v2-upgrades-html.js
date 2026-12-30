/* PART of index.html. */
function tnV2UpgradesHtml(W, row, muted) {
  const f4 = (x) => (x === null || x === undefined || !Number.isFinite(x) ? "NaN" : x.toFixed(4)), pc = (a, b) => (b ? Math.round(100 * a / b) + "%" : "NaN");
  const BW = tnV2BlendWeights(), names = Object.fromEntries([[TN_V2_FIRST, TN_V2_FIRST_NAME]].concat(TN_V2_CANDIDATES.map(([p, nm]) => [p + TN_V2.window, nm])));
  const blend = Object.entries(BW.w).sort((a, b) => b[1] - a[1]).map(([k, w]) => row(tnV2Esc(names[k] || k), Math.round(w * 1000) / 10 + "%")).join("");
  const CB = tnV2Calibration(W.use), cal = TN_V2_MARKETS.map((m) => { const r = CB.report[m.k] || {}; return row(tnV2Esc(TN_V2_LABEL[m.k] || m.k), r.passes ? `IN USE · a ${f4(r.a)}, b ${f4(r.b)} · held-out gain ${f4(r.gain)} ± ${f4(r.se)}` : r.n >= TN_V2.calibMinN ? `not used: held-out gain ${f4(r.gain)} ± ${f4(r.se)} is not above twice its standard error` + (r.bend ? `; chances above 70% are still corrected by the factor ${r.bend}, learnt from the past matches` : "") : `${r.n || 0} of ${TN_V2.calibMinN} settled predictions` + (r.bend ? `; until then chances above 70% are corrected by the factor ${r.bend}, learnt from the past matches` : "")); }).join("");
  const D = tnV2UnderdogLean(), decided = D.won + D.lost;
  const dog = row("Handicap picks on the underdog", `${D.dog} of ${D.n} (${pc(D.dog, D.n)})`) + row("Handicap picks settled", `${D.won} won · ${D.lost} lost · ${D.push} push (hit rate ${pc(D.won, decided)})`)
    + row("Underdog picks settled", `${D.dogWon} won · ${D.dogLost} lost · ${D.dogPush} push (hit rate ${pc(D.dogWon, D.dogWon + D.dogLost)})`)
    + row("Handicap lines: model vs a coin flip", `${D.lines} settled lines · model ${f4(D.modelLogLoss)} · coin flip ${f4(TN_COIN_LL)}${D.lines >= 100 ? (D.modelLogLoss < TN_COIN_LL ? " · model ahead" : " · no better") : " · too few to judge (needs 100)"}`);
  return muted(`Blend: every strength model mixed into one scoreline distribution. Weights learned on ${BW.n} settled predictions (they start equal and move to the learned ones as the count grows). The blend prices matches only after it beats the default in the forward test above.`) + blend
    + muted(`Calibration of the model in use (${tnV2Esc(names[W.use] || W.use)}), per market: fitted on the first 70% of its settled predictions, tested on the last 30%. Used only with ${TN_V2.calibMinN}+ predictions and a held-out gain above twice its standard error.`) + cal
    + muted("Underdog check: a handicap pick is on the underdog when it is the side getting games.") + dog;
}
function tnV2Names(x) { const n = Array.isArray(x.players) ? x.players : [x.home || x.A, x.away || x.B]; return (n[0] || "?") + " vs " + (n[1] || "?"); }
function tnV2LearningPageText() {
  const box = document.createElement("div"); box.innerHTML = tnV2LearningHtml();
  /* every piece of text by itself, so a name and its number do not stick together */
  const words = (n) => (n.nodeType === 3 ? n.nodeValue : Array.from(n.childNodes, words).join(/^(b|i|em|strong|small)$/i.test(n.tagName || "") ? "" : " "));
  box.querySelectorAll("style,button,.bbom-info-overlay").forEach((e) => e.remove());
  box.querySelectorAll(".row").forEach((r) => { const sp = r.querySelectorAll(":scope > span"); if (sp.length === 2) r.textContent = sp[0].textContent + ": " + sp[1].textContent; });
  const out = []; box.querySelectorAll(".bbg-h,.bbg-t,.bbg-n,.eyebrow,h2,.hero p,.hero .muted,.k,.sec-title,.sec-body > .muted,.row").forEach((e) => { const t = words(e).replace(/\s+/g, " ").trim(); if (t) out.push(e.classList.contains("sec-title") ? "\n== " + t + " ==" : t); });
  return "TheBetCeo tennis · Self-Learning Engine · " + TN_V2.build + " · " + new Date().toISOString() + "\n\n" + out.join("\n");
}
function tnV2ExportLedger() {
  try { const blob = new Blob([JSON.stringify({ build: TN_V2.build, exportedAt: new Date().toISOString(), ledger: tnV2LedgerLoad(), report: tnV2LedgerReport() }, null, 1)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "tennis-ledger-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } catch (e) { addIssue("Ledger export failed: " + (e && e.message || e)); }
}
function tnV2LedgerHealth() {
  const L = tnV2LedgerLoad(), now = Date.now();
  return { saved: L.length, settled: L.filter((x) => x.result && x.result.sets).length, waiting: L.filter((x) => !x.result && now > x.start + 45 * 60e3 && now - x.start <= 7 * 864e5).length, window: TN_V2.window, model: (() => { const W = tnV2PickWindow(); return W.use === TN_V2_FIRST ? TN_V2_FIRST_NAME.toLowerCase() : ((TN_V2_CANDIDATES.find(([p]) => W.use === p + TN_V2.window) || [])[1] || W.use).toLowerCase(); })() };
}



function tnV2SyncText() {
  const x = window.__tnV2LedgerSync; if (!x) return "Worker sync: not run yet.";
  return "Worker sync " + fmtDT(x.at) + ": " + `${x.pushed} sent, ${x.results} results and ${x.pulled} new rows received` + (x.err ? "; error (" + tnV2Esc(x.err) + ")" : "") + ".";
}
