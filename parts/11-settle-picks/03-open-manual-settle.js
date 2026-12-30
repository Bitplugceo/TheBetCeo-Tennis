/* PART of index.html. */
function tnValidateManualSettlement(p, desiredStatus, actual) {
  const margin = ["gh", "sh", "fh"].includes(String(p.marketKey || ""));
  if (!isFiniteVal(actual) || !Number.isSafeInteger(Number(actual)) || (!margin && Number(actual) < 0)) return { ok: false, message: "A valid " + (margin ? "" : "non-negative ") + "whole-number actual is required." };
  const mk = String(p.marketKey || ""), bo = Number(p.bo) === 5 ? 5 : 3;
  if (mk === "tg") { const min = bo === 5 ? 18 : 12; if (actual < min || actual > 80) return { ok: false, message: "Total games do not look like a completed best-of-" + bo + " match (expected " + min + "–80)." }; }
  if ((mk === "pa" || mk === "pb") && actual > 60) return { ok: false, message: "Player games exceed the safe tennis match range." };
  const line = isFiniteVal(p.lineAtPick) ? Number(p.lineAtPick) : isFiniteVal(p.line) ? Number(p.line) : NaN;
  if (!Number.isFinite(line)) return { ok: false, message: "The stored line is missing; the settlement cannot be verified." };
  const implied = gradeActual(Object.assign({}, p, { line }), Number(actual));
  const wanted = String(desiredStatus || "").toLowerCase();
  if (implied && ["win", "loss", "push"].includes(wanted) && implied !== wanted) return { ok: false, message: "Manual " + wanted.toUpperCase() + " contradicts the entered score actual " + actual + " vs line " + line + ". The score implies " + implied.toUpperCase() + "." };
  return implied ? { ok: true, implied } : { ok: false, message: "This pick has no side or line that can be graded." };
}
function openManualSettle(p, desiredStatus) {
  const o = document.getElementById("manualSettleOverlay"); if (!o) return;
  const isSets = p.marketKey === "ts" || p.marketKey === "sh", isFirstSet = p.marketKey === "ft" || p.marketKey === "fh";
  const unitText = isSets ? " sets won" : isFirstSet ? " first-set games" : " total games";
  document.getElementById("manualSettleTitle").textContent = "Manual settlement";
  document.getElementById("manualSettleMatch").textContent = (p.homeTeam || "Player A") + " v " + (p.awayTeam || "Player B");
  document.getElementById("manualSettleMarket").textContent = p.market + " · " + p.pick + (isFiniteVal(p.lineAtPick) ? " · line " + p.lineAtPick : isFiniteVal(p.line) ? " · line " + p.line : "") + " — enter the completed " + (isFirstSet ? "first-set score." : "match aggregate score.");
  document.getElementById("manualSettleLabelA").textContent = (p.homeTeam || "Player A") + unitText;
  document.getElementById("manualSettleLabelB").textContent = (p.awayTeam || "Player B") + unitText;
  ["manualSettleInputA", "manualSettleInputB"].forEach((id) => setVal(id, ""));
  const single = document.getElementById("manualSettleInput");
  single.value = String(desiredStatus || "").toUpperCase();
  const singleLabel = document.getElementById("manualSettleOr");
  if (singleLabel) singleLabel.textContent = desiredStatus ? "Confirm " + String(desiredStatus).toUpperCase() + " (the final score above is required):" : "Optional status: WIN / LOSS / PUSH / PENDING / VOID";
  o.classList.add("open"); o.setAttribute("aria-hidden", "false"); o.style.display = "flex";
  const close = () => { o.classList.remove("open"); o.setAttribute("aria-hidden", "true"); o.style.display = ""; };
  document.getElementById("manualSettleCancelBtn").onclick = close;
  document.getElementById("manualSettleOkBtn").onclick = () => {
    /* the list may have changed while this window stood open: the result goes to the pick as it is now, never to an old copy */
    { const now = g_tracker.picks.find((x) => x.signature === p.signature); if (!now) { alert("This pick is no longer in your list (deleted, perhaps on another phone). Nothing was saved."); close(); return; } p = now; }
    const ia = document.getElementById("manualSettleInputA").value, ib = document.getElementById("manualSettleInputB").value, raw = String(single.value || "").trim().toUpperCase();
    const parsed = tnManualScoreActual(p, ia, ib, raw);
    if (!parsed.ok) { addIssue("Manual settlement refused: " + parsed.message); alert(parsed.message); return; }
    if (parsed.statusOnly === "pending") {
      p.resultStatus = "pending"; p.actual = NaNv; delete p.score; delete p.actualScore; delete p.settledAt; delete p.manual; delete p.manualScore; delete p.settledBy; delete p.finalAt; delete p.finalBy; delete p.voidReason; p.handBackAt = Date.now(); p.awaitFinal = false; p.synced = false;
    } else if (parsed.statusOnly === "void") {
      p.resultStatus = "void"; p.actual = NaNv; p.settledAt = Date.now(); p.manual = true; p.manualScore = null; p.settledBy = "manual"; p.awaitFinal = false; p.synced = false; ["score", "actualScore", "finalAt", "finalBy", "voidReason"].forEach((k) => { delete p[k]; });
    } else {
      const status = ["WIN", "LOSS", "PUSH"].includes(raw) ? raw.toLowerCase() : "";
      const validation = tnValidateManualSettlement(p, status, parsed.actual);
      if (!validation.ok) { addIssue("Manual settlement refused: " + validation.message); alert(validation.message); return; }
      p.actual = Number(parsed.actual); p.resultStatus = validation.implied; /* graded on the line it was checked on */ p.settledAt = Date.now(); p.manual = true; p.manualScore = { playerA: parsed.a, playerB: parsed.b, unit: isSets ? "sets" : "games", source: parsed.source }; delete p.actualScore; delete p.voidReason; delete p.finalAt; delete p.finalBy; if (Number.isSafeInteger(parsed.a) && Number.isSafeInteger(parsed.b)) p.score = parsed.a + " - " + parsed.b; else delete p.score; p.settledBy = "manual"; p.awaitFinal = false; p.synced = false;
    }
    delete p.fromServer; trackerDebug("manual settlement saved", { signature: p.signature, status: p.resultStatus, actual: isFiniteVal(p.actual) ? p.actual : null, market: p.marketKey, score: p.manualScore || null });
    trackerSave(); renderTracker(); syncPicksToWorker(); close();
  };
  const onKey = (e) => { if (e.key === "Escape") close(); else if (e.key === "Enter") document.getElementById("manualSettleOkBtn").click(); };
  ["manualSettleInputA", "manualSettleInputB", "manualSettleInput"].forEach((id) => { const el = document.getElementById(id); if (el) el.onkeydown = onKey; });
}
