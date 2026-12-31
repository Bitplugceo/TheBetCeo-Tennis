/* Split part 2 of 2 of worker/edge-learn.js (maximum-split pilot; behaviour unchanged). */
import { EDGE_RULES, R0, edgeGrid, edgeRowsOfRecord, pairedGain, scoreAt, tuneAll, tuneEdge } from "./edge-learn-01.js";
export function edgePublic(doc) {
  const out = Object.create(null);
  Object.entries((doc && doc.leagues) || {}).forEach(([lg, ms]) => Object.entries(ms || {}).forEach(([mk, s]) => {
    if (s && Number.isFinite(s.v) && Number(s.n) >= R0.minRows && s.v >= R0.lo - 1e-9 && s.v <= R0.hi + 1e-9 && Math.abs(s.v - R0.start) > 1e-9) (out[lg] = out[lg] || Object.create(null))[mk] = { v: s.v, n: s.n, status: s.status };
  }));
  return out;
}
export default { EDGE_RULES, edgeRowsOfRecord, scoreAt, pairedGain, edgeGrid, tuneEdge, tuneAll, edgePublic };
