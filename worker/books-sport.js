/* Design: what books.js has to know about tennis. The numbers are SportyBet's own (Sportradar's):
     186 winner    187 handicap in games    188 handicap in sets    189 total games    190, 191 games won by the first and second player    314 total sets
     202 winner, 203 handicap and 204 total games of a set. Doubles are no game of this engine */
const OU = ["12", "13"], HA = ["1714", "1715"], WIN = ["4", "5"];
export const PREFIX = "tennis/v2/books/", SPORT = 5, PER_RUN = 4, BLOCKED = /simulated|\bsrl\b|virtual|esport|cyber|doubles|\//i;
export const MARKETS = { 189: [OU, "total"], 190: [OU, "total"], 191: [OU, "total"], 314: [OU, "total"], 204: [OU, "total", "setnr"], 187: [HA, "hcp"], 188: [HA, "hcp"], 203: [HA, "hcp", "setnr"], 186: [WIN, null], 202: [WIN, null, "setnr"] };
/* a game with this many of the usual markets needs no second bookmaker; the total of sets is shown by few */
export const FULL = 8, FEW = ["314"];
export const SUPER = { sport: 2, markets: { 1002: ["189", ""], 999: ["190", ""], 996: ["191", ""], 2392: ["314", ""], 524: ["204", "first"], 520: ["187", ""], 521: ["186", ""], 523: ["202", "first"] } };
