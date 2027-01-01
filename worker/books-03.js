/* Split part 3 of 3 of worker/books.js. Shadow prices deleted (owner,
   1 Jan 2027: odds out of every decision, transient only for line
   identification and the Bangbet booking code). Stubs keep callers honest:
   no price is ever looked up, kept or reported. */
export function shadowPrice() { return { v: 1, status: "PRICE_MISSING", reason: "ODDS_DELETED" }; }
export async function shadowPrices(_bucket, asks) { for (const q of asks || []) q.put(shadowPrice()); }
export function shadowTell() { return "Prices: none kept (odds deleted from decisions, 1 Jan 2027)."; }
