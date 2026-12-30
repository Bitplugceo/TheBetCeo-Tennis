/* Design: What the line recorder has to know about tennis. The market numbers are SportyBet's own (Sportradar's), so a line of every bookmaker stands
   under the same number:
     186 winner    187 handicap in games    188 handicap in sets    189 total games    190, 191 games won by the first and second player    314 total sets
     202.N winner of a set    203.1 handicap and 204.1 total games of the first set */
export const PREFIX = "tennis/v2/lines/", SPORTRADAR = 5;
/* doubles are no game of this engine */
export const BLOCKED = /simulated|\bsrl\b|virtual|esport|cyber|doubles|\//i;
/* the markets that are kept */
export const SPORTY = ["186", "187", "188", "189", "190", "191", "202", "203", "204", "314"];
/* markets seen from the first player's side, the pairs that change places when a bookmaker lists the players the other way round, and the markets that say how early a match was seen.
   MOVE: a line that shifts less than this is no move */
export const SIDED = /^(186|187|188|202\.\d|203\.\d)$/, SWAP = { 190: "191", 191: "190" }, FULL = ["186", "187", "189"], TOTAL = "189", MOVE = 0.1;
/* how a match can end (status in Sportradar's list): played to the end; cancelled, stopped, walkover or retired */
export const ENDED = [100], VOID = [70, 80, 90, 91, 92, 93];
/* saved answers of the bookmaker that was read until 30 December 2026, which nothing uses any more */
export const OLD = [PREFIX + "raw/cb-", "tennis/v2/sb/cb-supplement.json", "tennis/v2/srid/day-"];
