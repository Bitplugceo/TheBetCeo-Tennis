/* Design: what books.js has to know about tennis. The numbers are SportyBet's own (Sportradar's):
     186 winner    187 handicap in games    188 handicap in sets    189 total games    190, 191 games won by the first and second player    314 total sets
     202 winner, 203 handicap and 204 total games of a set. Doubles are no game of this engine */
const OU = ["12", "13"], HA = ["1714", "1715"]; /* winner never read (owner, 1 Jan 2027) */
export const PREFIX = "tennis/v2/books/", SPORT = 5, PER_RUN = 6, BLOCKED = /simulated|\bsrl\b|virtual|esport|cyber|doubles|\//i;
/* how many hours ahead the timer reads, and after how many minutes a match that starts later than in 6 hours is read again. The page's list carries the lines, so each is read often enough to count (90 minutes); the soonest go first */
export const AHEAD_H = 48, FAR_MIN = 80;
export const MARKETS = { 189: [OU, "total"], 190: [OU, "total"], 191: [OU, "total"], 314: [OU, "total"], 204: [OU, "total", "setnr"], 187: [HA, "hcp"], 188: [HA, "hcp"], 203: [HA, "hcp", "setnr"] };
/* what the engine plays, with the name of each market. H and A stand for the two players, Q for the set. The other markets are read but not used */
export const NAMES = { 189: "Total Games", 190: "H Total Games", 191: "A Total Games", 187: "Game Handicap", 188: "Set Handicap", 204: "Q Total Games", 203: "Q Game Handicap" };
export const SPORT_NAME = "Tennis", PART_WORD = "set";
/* boxes that do not count toward a full Bangbet read; the total of sets is shown by few */
export const FULL = 8, FEW = ["314"];
/* where the app asks its server for games and lines, read by tools/lines-check.mjs */
export const APP = { list: "/sporty/snapshot", one: "/sporty/event?now=1&id=", packed: true };
