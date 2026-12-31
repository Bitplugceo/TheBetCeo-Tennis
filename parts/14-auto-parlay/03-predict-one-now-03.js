/* PART of index.html. Inside , piece 2 of 11. */
  async function predictOneNow(g) {
    var off = keyToOffset(g.dayKey);
    if (!isFinite(off) || off < 0) { g.status = "gone"; g.err = "Match day already passed"; g.at = Date.now(); return; }
    if (hasStarted(g)) { g.status = "gone"; g.err = "Already started"; g.at = Date.now(); return; }
    await root.tnTrustReady();
    /* Design: the table fills from saved predictions first, NO PLAY included, then from Tracked Picks; only a match with
       neither is predicted */
    var _saved = null; try { _saved = savedResultFor(g); } catch (_eSv) { _saved = null; }
    if (_saved) { g.src = "saved"; finishGame(g, _saved.picks, _saved.meta); return; }
    var _tracked = null; try { _tracked = trackedPicksFor(g); } catch (_eTr) { _tracked = null; }
    if (_tracked) { g.src = "tracked"; finishGame(g, _tracked.picks, _tracked.meta); return; }
    g.src = "";
    if (!hasFixture(g.league, g.value)) {
      await ensureFixtures(g.league, off, true);
      if (!hasFixture(g.league, g.value)) { g.status = "gone"; g.err = "Not in the match list right now"; g.at = Date.now(); return; }
    }
    if (!ctx.want) return;
    var fs = $("fixtureSelect");
    root.__bbFixtureFetchP = null; root.__lastRunFinalPicks = null; root.__lastRunFixtureMeta = null;
    fs.value = g.value;
    if (fs.value !== g.value) { g.status = "gone"; g.err = "Match could not be selected in the match list"; g.at = Date.now(); return; }
    fs.dispatchEvent(new Event("change", { bubbles: true }));
    var started = await waitFor(function () { return !!root.__bbFixtureFetchP; }, 3000, 25);
    var fp = started ? root.__bbFixtureFetchP : null;
    if (!fp) { setErr(g, "Fetch did not start"); return; }
    var fr = await withTimeout(fp, 45000);
    if (fr === "__timeout__") { setErr(g, "Fetch timed out"); return; }
    await tnForm.ready();
    if (!ctx.want) { return; }
    var hv = AppState.hist, hOk = !!(hv && hv.A && hv.A.length && hv.B && hv.B.length);
    if (!hOk) {
      var st = $("fetchStatus"); g.status = "nodata"; g.err = (st && st.textContent ? st.textContent.trim() : "No recent stats found").slice(0, 160); g.at = Date.now(); return;
    }
    if (!sameSelection(g)) { setErr(g, "Interrupted: the main screen was changed during the run. Tap Predict to retry."); return; }
    var linesOk = true;
    try { linesOk = await withTimeout(ensureMarketLines(g, root.__tnMatchGen || 0, 2), 20000); } catch (eL) { linesOk = false; }
    if (linesOk === "__timeout__") linesOk = false;
    if (!ctx.want) { return; }
    if (!sameSelection(g)) { setErr(g, "Interrupted: the main screen was changed during the run. Tap Predict to retry."); return; }
    if (!linesOk) {
      var mst = $("marketAutoStatus"), why = (mst && mst.textContent ? mst.textContent.replace(/^\s*Market lines:\s*NaN\s*[—-]\s*/, "").replace(/\s+/g, " ").trim() : "").slice(0, 100);
      g.status = "nodata"; g.err = ("Market lines did not load" + (why ? " (" + why + ")" : "") + " - tap Predict to retry").slice(0, 160); g.at = Date.now(); return;
    }
    var rr = await withTimeout(runEngine(), 70000);
    if (rr === "__timeout__") { setErr(g, "Run timed out"); return; }
    if (!sameSelection(g)) { setErr(g, "Interrupted: the main screen was changed during the run. Tap Predict to retry."); return; }
    var picks = root.__lastRunFinalPicks, meta = root.__lastRunFixtureMeta || {};
    if (!Array.isArray(picks) || !picks.length) {
      var rt = $("results"), txt = rt && rt.textContent ? rt.textContent.replace(/\s+/g, " ").trim().slice(0, 160) : "";
      g.status = "nodata"; g.err = txt || "Engine returned no result"; g.at = Date.now(); return;
    }
    finishGame(g, picks, meta);
  }
