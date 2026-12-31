/* worker/edge-learn.js split into 2 small parts for audit (maximum-split pilot; behaviour unchanged).
   The parts, in original order: edge-learn-01.js, edge-learn-02.js. This file only re-exports them. */
export * from "./edge-learn-01.js";
export * from "./edge-learn-02.js";
export { default } from "./edge-learn-02.js";
