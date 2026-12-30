/* The script of the model (version 2) as it stands in the finished page. */
import fs from "node:fs";
export const PAGE = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const hit = [...PAGE.matchAll(/<script\b[^>]*>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]).filter((s) => s.includes("function tnV2RunEngine(")); if (hit.length !== 1) throw new Error(hit.length + " scripts hold the model");
export const V2 = hit[0] + "\n";
