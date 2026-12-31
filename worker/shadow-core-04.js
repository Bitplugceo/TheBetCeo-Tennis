/* Split part 4 of 4 of worker/shadow-core.js (maximum-split pilot; behaviour unchanged). */
import { LIVE_FLAGS, leagueGroup } from "./shadow-core-01.js";
/* decision 21: proven cells promote automatically, harmed serving cells demote;
   every other cell stays shadow. Returns new flags + counts, mutates nothing. */
export function applyPromotion(flags, judge) {
  const next = Object.assign({}, LIVE_FLAGS, flags || {});
  let promoted = 0, demoted = 0;
  for (const cell of (judge && judge.cells) || []) {
    const key = cell.candidate + "|" + cell.leagueGroup + "|" + cell.market;
    const current = next[key] || next[cell.candidate] || "serve";
    if (cell.verdict === "pass" && current !== "serve") { next[key] = "serve"; promoted++; }
    else if (cell.harm && current === "serve") { next[key] = "shadow"; demoted++; }
  }
  return { flags: next, actions: { promoted, demoted } };
}
