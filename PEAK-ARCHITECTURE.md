# Tennis engine — full architecture to maximum peak, based on stats

Written 2026-12-31 against `Bitplugceo/TheBetCeo-Tennis` at commit
`7015ba96bf54a0a1dba7d81c15280d2eedb7dc5c` (measured identifier), which was
public `main` HEAD when checked (measured). The live page build was compared
byte-for-byte with a local build of that commit (see §1.1, measured).

This file is the whole job in one place, in the owner's exact order:

1. **First** — check the current engine, code and live behaviour (§1).
2. **Second** — everything already done but not done well, with exact
   corrections: formulas, inputs, units, update frequency, proof (§2).
3. **Third** — everything missing, with exact wiring and implementation (§3).
4. **Fourth** — where exactly to get everything, free first, league by league
   for every league/category in the engine (§4).

Then: implementation order step by step (§5), tests and live proof for each
step (§6), risks and rollback (§7), decisions for the owner with
recommendations (§8), and appendices with schemas, the promotion bar, a
busy-day free-tier budget, and the evidence index (§9).

No audit work is proposed anywhere in this file. The word "audit" appears
only where an existing repo mechanism must be named so it is not broken.

## Copy-paste prompt — hand this file to a model to implement it

```text
You are implementing the tennis prediction engine architecture in
PEAK-ARCHITECTURE.md in the repository Bitplugceo/TheBetCeo-Tennis.

Rhythm, exactly: you explain one step, the owner decides, you commit that
step to main directly, you prove it live, then the next step. Anything the
owner has told you is always committed to main directly. Never work on a
branch unless the owner says so in that message. Never skip a step, never
batch two serving changes into one commit.

Before any code: read AGENTS.md, LOCKED-NOTES.md and this file in full.
Locked owner choices are not faults and are not changed without the owner's
word in her own message. In particular, until she changes them herself:
three bookmakers alone (Bangbet, SportyBet, Superbet; the line read last
counts, the others confirm it, nothing older than 90 minutes counts);
no winner market; price is never shown on any page and a pick without a
price is NO PLAY; a pick whose price cannot pay for its chance is NO PLAY
(zero margin until a stricter rule is proven and she approves it); form,
meetings, inputs, gates and presentation are last-5 only; staking is
deleted permanently — no amounts, no bankroll, no Kelly, anywhere;
a missing value displays as NaN; the games-used list is not shown.
Blocks marked LOCKED INPUT are changed only when the owner asks for that
change in her own words; if a step needs one, stop and ask, naming the
exact change. A fix for one engine is a fix for all six where the part is
shared; where a change is tennis-only (a rule of this sport, a market or a
data source only tennis has), say so plainly in your report.

Standard: the goal is an engine at maximum peak for prediction based on
stats, so that even when a game loses, it is normal randomness and not an
incompetent or incomplete calculation. Every probability carries honest
uncertainty. NO PLAY is a valid answer. Never fake prices or stats. Label
every number measured, simulated or placeholder. Separate confirmed
findings from assumptions. State honestly what is missing, weak or
unproven. Free sources only — the owner will not pay. Never invent
sources, APIs, prices, free tiers, limits or terms; verify or label
unverified. Design for free tiers to survive a busy day, state real caps,
never promise a limit will never be hit; when a cap is hit the engine
degrades to wider uncertainty or NO PLAY, never to a made-up number.

Work the steps in §5 in order. For each step: (1) explain in plain words
what will change, which files, which leagues and markets it touches, and
what could get worse; (2) wait for the owner's decision; (3) implement
behind a feature flag per league and market, shadow-record first, exactly
as §3.0 specifies; (4) add tests that fail without the change and pass
with it, and name any new test in .github/workflows/tests.yml; (5) run
node tools/build.mjs, the whole relevant test suite,
node tests/locked-notes.test.mjs, node tests/locked-inputs.test.mjs and
node tests/parts.test.mjs; (6) commit straight to main with a message that
says what changed and why; (7) prove live: the deployed page/worker build
matches the commit, /health answers ok, and the step's live proof in §6 is
shown with measured numbers; (8) report in short plain words what was
done, what was not done, and what is still unproven. Then stop and wait
for the next decision.

Nothing serves from shadow without passing the promotion bar in §9.3 and
the owner's approval at the approval point named for that step. A
backtest is point-in-time with no lookahead or it does not count.
Closing-line judging uses a real captured close or is labelled
reconstructed. If evidence and this file disagree, believe the evidence,
say so, and update this file in the same commit.
```

## 0. How to read this file — labels, units, and the honest standard

**Labels.** Every load-bearing claim is one of:

- **CONFIRMED / measured** — proved by code read at the commit above, or by a
  live fetch/build/test actually run on 2026-12-31. File:line evidence is in
  the text or in §9.5.
- **UNPROVEN** — cannot be established from code alone (live learner state,
  R2 contents, bookmaker payload contents, terms of undocumented feeds).
- **ASSUMPTION** — a modelling choice proposed here, with the test that would
  decide it.
- **SIMULATED / placeholder** — an illustrative number used to size an effect
  or a budget. It is never a measurement and must never be quoted as one.
- **UNVERIFIED** — a source, cap, price or term that was not read on an
  official page. It must not be built on until verified.

**Units.** Probabilities are fractions in [0,1] unless shown with %.
`c` (level) and `d` (gap) are in logit units of hold probability (see §1.5).
Game share `s` is games won / games played. `x = log(s/(1-s))`-style log
game-share is in natural-log units. Elo is in Elo points (400 points = 10:1
odds). Prices are decimal odds. Times are UTC unless a league's local day is
named; the owner's day boundary in the app is WAT (UTC+1) for fixture days
(CONFIRMED, `watDayBounds` usage in the league/day code).

**The standard, applied.** A prediction is "peak" here only if all of these
hold at once: (a) the joint distribution over sets/games is built from
player serve/return strength, surface/venue, format and state, with every
input opponent-adjusted and shrunk by its sample size; (b) the uncertainty
in that distribution is carried through to an interval on every market
probability, not hidden behind a point grade; (c) the decision to play
compares that interval, the exact line, the exact price (including push
mass) and the closing-line evidence, and NO PLAY wins every tie; (d) every
number that served can be replayed point-in-time from immutable records —
what was known, when it became known, which model version, which flag
state; (e) every learnt parameter earned its place in shadow against a
frozen promotion bar, per league and market, with the owner's approval
before it served. Anything less is named weak (§2) or missing (§3), not
rounded up.

**What "perfect" cannot mean.** Tennis points are not predictable one by
one; even a perfect model loses often. Peak means: calibrated probabilities
(when it says 60%, about 60% happen, per league/market/price band),
sharpness subject to calibration, honest intervals that cover at their
stated rate, and decisions whose expected value against the closing line
is positive after push and price are counted — or NO PLAY. A losing pick
with a calibrated 62% chance is randomness. A losing pick whose 62% came
from stale lines, unadjusted form, a guessed surface or a hidden learner
is incompetence. This file exists to remove the second kind.

---

# 1. FIRST — Check the current engine

Judged by what the code actually does, not by file names or comments. Where
a comment and the code disagree, the code is reported and the disagreement
is flagged.

## 1.1 Live behaviour vs `main` (measured)

- Live page answered HTTP 200 (measured), 930,980 bytes (measured),
  SHA-256 `3f8fc4b3…a0ade5386` (measured identifier, full hash in §9.5).
- With the owner's approval, the repo was copied and built locally:
  `node tools/build.mjs` succeeded (measured exit 0), producing
  `index.html` of 930,980 bytes (measured) with a SHA-256 **identical** to
  the live page (measured exact match). So the live page is byte-for-byte
  the build of `main` HEAD `7015ba9`, not merely similar. The joined worker
  backend was 75,496 bytes (measured).
- Representative tests run in that copy: **520 passed, 0 failed (measured)**
  — engine 286, formula numbers 29, backtest 39, lines 68, lines-check 7,
  sb-lines 91 (all measured counts). This is a subset, not the whole suite;
  no whole-suite claim is made.
- Live worker `/health` answered 200 (measured) with
  `{"ok":true,"build":"tn-backend-v2.1.0","store":true,"locked":true}`
  (measured text). The build string matches `worker/tennis-worker.js`
  (CONFIRMED). Locked data routes return 401 without the owner's PIN
  (measured on `/tn/cats` and `/usage/v1`); no lock was bypassed, so
  pick-level live behaviour, live learner state and R2 contents are
  **UNPROVEN** throughout this file and are never guessed.
- Build markers in live HTML match repo text exactly (measured):
  engine build prefix `tn-engine-v2.3.0-last5-` + runtime formula ID,
  formula `MARK = "4"`, model `tn-model-v2.0.0`, `lastN: 5, minGames: 4`,
  the 13-category table and 26 tours character-for-character, and every
  substantial line of `shared/tn-formula.js` (171 lines, measured count)
  and `engine/tn-engine.js` (238 lines, measured count) present in live
  HTML with 0 missing (measured count) — consistent with the byte equality
  above.
- GitHub public API: default branch `main` (measured), head SHA identical
  to the clone HEAD (measured), head commit time 2026-12-31T09:17:48Z
  (measured).

Conclusion: code inspection below **is** live inspection for the page and
for the worker build identity. What remains unproven live is state, not
code: which learners are LIVE, which leagues are paused, what the ledgers
hold, and whether bookmaker payloads contain the shifted half-lines the
price gate needs (§2, W12).

## 1.2 Leagues / categories: what serves, what is blocked, what is dynamic

There is no fixed league list in code. Serving leagues are **dynamic**:
whatever tournaments appear in the three-bookmaker line list for today /
tomorrow (WAT day, 60-minute start grace, CONFIRMED), minus blocks, become
leagues named `Category - Tournament` (CONFIRMED,
`parts/04-data-sources/02-gismo-competition-meta.js:22,32-35`).

**Blocked from serving (CONFIRMED, `tnLeagueBlock`,
`parts/16-debug/01-tn-data.js:63-70`, mirrored in the worker):**

- ITF (category or tournament starting "ITF") — blocked.
- Simulated Reality / SRL — blocked.
- Doubles (name contains "doubles" or a `/` in either player name) — blocked.
- Source `BET_GENIUS` — blocked (labelled "itf" in code).

**Category table embedded in the page (measured as embedded text; the
truth of the underlying statistics is UNPROVEN by this check).** `n` =
matches behind the averages, `avgTotal` = mean total games, `p3` = share
going to a deciding set, `mtb` = share of deciding sets that were match
tiebreaks, tier as coded:

| Category | n | avgTotal | p3 | mtb | tier |
|---|---:|---:|---:|---:|---|
| ITF (blocked) | 3636 | 20.24 | 0.2753 | 0.2158 | A |
| Challenger | 1120 | 22.31 | 0.3295 | 0.0000 | A |
| WTA 125K | 444 | 21.46 | 0.3446 | 0.0000 | A |
| UTR Men | 730 | 20.91 | 0.2795 | 0.0000 | A |
| UTR Women | 445 | 19.97 | 0.2517 | 0.0000 | A |
| WTA | 313 | 21.72 | 0.3163 | 0.0000 | A |
| ATP | 273 | 23.95 | 0.3750 | 0.0000 | B |
| Simulated Reality (blocked) | 132 | 23.14 | 0.3561 | 0.0000 | B |
| Simulated Reality Women (blocked) | 132 | 21.24 | 0.3106 | 0.0000 | B |
| Davis Cup | 89 | 21.63 | 0.3258 | 0.0345 | X |
| Billie Jean King Cup | 15 | 21.80 | 0.2667 | 0.0000 | X |
| Exhibition | 2 | 19.50 | 0.0000 | 0.0000 | X |
| ITF Men (blocked) | 73 | 19.95 | 0.2329 | 0.2941 | X |

All numbers in this table are measured as embedded constants. At runtime
the worker's `/tn/cats` can replace them (pool cats preferred when at least
one category has `n ≥ 150`, CONFIRMED), with tier recomputed as X below
n=100. So the serving category set is these 13 names **plus any new
category string the bookmakers invent**, which then has no embedded
averages and falls back to the gender pool (§2, W4). That open-endedness is
itself a weakness: a new string is a new "league" with no proof behind it.

Serving categories in practice are therefore: **ATP (incl. Grand Slam men,
best-of-5), WTA, WTA 125K, Challenger, UTR Men, UTR Women, Davis Cup,
Billie Jean King Cup, Exhibition**, and any unblocked newcomer string.
ITF, ITF Men, Simulated Reality and Simulated Reality Women exist in data
and history but do not serve. §4 covers every one of these, blocked ones
labelled blocked.

Gender is parsed by regex from category+tournament label (WTA/women/W-numbers
→ women; ATP/men/Challenger/Davis Cup → men; CONFIRMED,
`02-gismo-competition-meta.js:67-70`). Unknown gender is possible and has
real consequences: no player ratings (gender must be men/women), pool Elo
falls into an "x" pool, category shrinkage uses the all-gender pool.

## 1.3 Markets: exactly seven play; winner markets do not exist

Exactly 7 line markets are ever evaluated, in this order (CONFIRMED,
`parts/08-engine/01-form.js:19-27`, `engine/tn-engine.js:183-191`):

| Key | Market | Sides | Bookmaker id |
|---|---|---|---|
| `tg` | Total match games | Over/Under | 189 |
| `gh` | Match game handicap (A line) | A/B | 187 |
| `pa` | Player A total games | Over/Under | 190 |
| `pb` | Player B total games | Over/Under | 191 |
| `sh` | Set handicap (A line) | A/B | 188 |
| `ft` | First-set total games | Over/Under | 204 set 1 |
| `fh` | First-set game handicap (A line) | A/B | 203 set 1 |

Match Winner (186), Total Sets (314), set winner (202) and Winner & Total
are **never** predicted, tracked, stored or settled (CONFIRMED; owner
locked choice #3, no winner market). Inside the model, match-win,
first-set-win and total-sets exist only as marginals used for calibration
and format work — read-outs, never rows, never picks. A market row is
rendered only if a bookmaker line was offered; no-line markets are hidden
entirely, so there is **no projection-only read-out** shown to the owner
(CONFIRMED). Line-input boxes for `gh/sh/fh` are CSS-hidden but their
prediction rows show. Quarter lines are unsupported: a line that is not a
whole or half number is NO PLAY (CONFIRMED).

Three bookmaker layers keep three different market sets (CONFIRMED, §2 W12):
the SportyBet snapshot requests 9 ids and never requests 314; snapshot
normalisation keeps exactly the 7 above; the Bangbet/Superbet books layer
reads 10 ids including 314/186 and any set number, then serves the same 7
with no set-number restriction; Superbet mapping has no 188 and no 203
ever, so set handicap and first-set handicap can never come from Superbet.

## 1.4 Data feeds actually fetched (CONFIRMED)

Exactly four upstream data feeds, plus ESPN as a check-only second source.
All four are undocumented; no API key, contract, documented limit or terms
exist anywhere in the repo (CONFIRMED absence). Coded caps are self-imposed
politeness, not provider limits. Their terms position is **UNVERIFIED**
(§4.0) — the architecture must not silently assume a right to scrape.

1. **Sportradar "gismo"** — the stats backbone. Endpoints actually called:
   `stats_team_lastx/{id}/50` (player history), `stats_team_lastx/{id}/500`
   (season backfill), `stats_team_versusrecent/{a}/{b}` (head-to-head),
   `match_info/{id}` (status/sets/ground), `match_detailsextended/{id}`
   (serve/return stats), `sport_matches/5/{day}/1` (day lists), and a generic
   worker proxy for the `stats_team_*` paths. Worker requests carry a
   browser-like header set. Client tries worker proxy twice (12 s, then
   20 s timeouts), then direct.
2. **SportyBet (NG)** — fixtures, main lines, booking. Snapshot pages of
   100 (dropping permanently to 50 on a specific error), 9 market ids,
   always through a Durable-Object gate: 10 minutes between read-lane
   requests, 10 s booking lane, **400 requests/day cap** shared by both
   lanes, pause ladder 10→20→30 min on rate-limit signals (CONFIRMED,
   `worker/gate.js:6-13`). Booking is a share-code POST; it is not a lines
   source. No price is ever shown (locked #20).
3. **Bangbet** — list (pages of 300, max page 6) every 30 min and per-event
   odds; daily read cap **1,500** (CONFIRMED); refusal pause 15 min
   doubling to 6 h.
4. **Superbet (PL offer feed)** — by-date list (48 h horizon) every 60 min
   and per-event; daily read cap **300** (CONFIRMED); same pause ladder.
   Superbet-only games never enter the merged fixture list (CONFIRMED).
5. **ESPN scoreboard** (ATP/WTA only) — random-sample score check in
   `tools/season-check.mjs` only. Not a prediction input.

Owner locked choice #1 governs lines: the whole box (market, or one set of
it) comes from the bookmaker read last; reads within the same 3 minutes
tie-break Bangbet > SportyBet > Superbet; the others confirm how many show
the same main line; nothing older than 90 minutes counts; a line never
gets another line's/moment's/bookmaker's price. The code implements this
(CONFIRMED, `worker/book-lines.js`), with the gaps named in W12.

**Fields kept vs thrown away (CONFIRMED, headline).** Gismo history keeps
ids, start time, names, set scores, ground/surface, category/tournament/
level/gender and derived set/game counts; venue, rankings, duration and
point stats are thrown away. Worker stored history keeps **no surface**,
so fallback rows can never pass a surface filter. Season-store rows are
compact tuples `[matchId, start, tournamentId, p1, p2, games1, games2,
retired]` plus tournament `[category, name, surfaceCode, genderCode,
bestOf]` — no round, ranking, duration, serve stats or venue. Serve stats
parse 12 fields per side (serve/return won-played, first-in, first-won,
second-won, service games) with cross-side consistency checks; any
inconsistency discards the whole row. Fixture packing keeps the line tuple
including SportyBet `changedAt`, but **the client unpack drops
`changedAt`**, and the client fixture **blanks surface, ground, competition
level and best-of** even though the raw event is retained. `verified:true`
on lines is hardcoded, not earned. No invented odds/lines were found in the
scoped code (CONFIRMED); synthesised labels do exist (`verified:true`,
default source "SportyBet", blank surface/best-of, hardcoded MTB shares for
three categories).

## 1.5 The prediction pipeline, step by step as it behaves

1. **Fixture** from the merged three-book list; league = category +
   tournament; gender by regex; surface normally blank (only four Slam
   names infer surface); best-of defaults to 5 only for men's Slam names,
   else 3 (CONFIRMED).
2. **History** per player: last-50 scan from gismo (only with a
   `sr:competitor:` id), scoped to exact best-of, exact category (unknown
   category always excluded), exact gender if known, exact surface only if
   today's surface is known — which, given blanked fixture surface,
   normally means surface filtering does not apply except Slams. Worker
   history fallback (cap 30/player, no surface) only if scoped history is
   short. Then this-calendar-year + last-year only (locked #18), newest
   first, **last 5** (locked #46), minimum 4 each or NO PLAY territory.
   Head-to-head: versus-recent plus form lists, same category/gender/
   best-of, surface-only only if ≥3 same-surface meetings, newest 5.
3. **Candidates.** Every candidate model is a triple `(c, d, sigR)`:
   serve level `c`, strength gap `d`, gap uncertainty `sigR`. Candidates
   built per match (CONFIRMED, `shared/tn-formula.js:140-163`):
   `p5` player ratings, `5` last-5 game share, `s5` serve/return points,
   `f5` surface-weighted share, `r5` recency-weighted share, `h5`
   hold/break, `e5` pool Elo, `u5` overall+surface Elo, `k5` Elo+fatigue,
   `b5` blend. Existence conditions and constants are tabled in §9.5.
4. **Selection.** `plays()` = first existing of `p5`, else `5`. But the
   device-local learner can override with any shadow candidate that beats
   `p5` on ≥200 settled market-rows by >2.77× match-clustered SE,
   recomputed every run (CONFIRMED). **One model prices all 7 markets.**
   Every candidate's main-line probabilities are shadow-recorded
   uncalibrated.
5. **Distribution.** `c,d` map to hold probabilities
   `holdA = sigmoid(c+d)`, `holdB = sigmoid(c−d)`, inverted to point-win
   probabilities, then exact point→game→set→match enumeration
   (`engine/tn-engine.js`): hold probability closed form with deuce,
   tiebreak recursion with correct serve rotation, set-score distribution,
   match distribution over formats (bo3/bo5 × tb7/tb10/match-tiebreak/
   advantage final set, no-ad supported in the core), first server averaged
   50/50 when unknown, and a 9-point Gauss–Hermite mixture over
   `d ± z·sigR` for gap uncertainty. Format is inferred: Slam bo5 → tb10
   final set; explicit match-tiebreak flag → bo3-mtb; Slam bo3 → tb10;
   else if category MTB share `r > 0.005`, mix bo3-tb7 (1−r) with bo3-mtb
   (r); else bo3-tb7 labelled "not confirmed by the feed" (CONFIRMED).
   An MTB counts as exactly one game everywhere.
6. **Market probabilities** are marginals of that one joint distribution:
   over/under/push and handicap win/push/loss at the offered line, plus
   projection (mean), fair line (median) and SD (computed, not shown as an
   interval). Edge at this stage is `pSide(no-push) − 0.5` — distance from
   an even bet at that line, **not** expected value against the price.
7. **Calibration / honest chance** may then move the chance (§1.7).
8. **Gates** in firing order (§1.6) decide PLAY vs NO PLAY per market.
9. **LOCK** labels the highest-chance surviving play (or a record-adjusted
   choice if LockRank has earned it); it does not change which rows play.
10. **Recording.** Picks keep an immutable price receipt (book, market,
    line, both prices, quote/capture times, or PRICE_MISSING + reason;
    locked #44); prices are never displayed. Saved predictions ≤6 h old
    are re-shown without re-predicting unless a player has played since
    (locked #13) or the price no longer pays. Every predicted game is
    re-looked-at every ten minutes for line moves (locked #41); one row
    per game+market, a new line replaces the pick (locked #40).
11. **Auto Parlay** consumes full plays only, one leg per game, known
    price and EV>0 always on, unlimited legs unless the owner sets a
    number, never filled up (locked #43); booking re-checks current price
    and can shift a leg to a moved line only inside one-rule reach +
    projection + paying checks. Combined chance shown is a plain product
    labelled independent; a stress product is display-only.
12. **Settlement.** Strict final validation; walkover/cancel/forfeit/
    abandon = void always; retirements stand only where already decided,
    else void; early live settlement needs two identical looks ≥60 s
    apart (or a firm completed set) and is re-checked against the final.
    Whether this matches each bookmaker's own retirement rule is
    **UNPROVEN** — the client itself flags "check the bookmaker's own
    retirement rule".

## 1.6 Gates and NO PLAY, in firing order (CONFIRMED)

Run-level stops (no rows): no league, doubles, missing names, history not
fetched for these players in this league, match already started
(prematch only). Per market, in order:

1. Bad line (NaN, quarter line) → NO PLAY.
2. No line → NO PLAY, row hidden.
3. Push-only line (no-push mass = 0) → NO PLAY.
4. Sanity bound: |projection − line| beyond
   `{gh:20, sh:4, fh:7, tg:20, pa:12, pb:12, ft:8}` → NO PLAY as presumed
   data error (locked #10 in spirit).
5. Verdict gates, any one blocks: edge `diff < minEdge` (default 0.03,
   i.e. pSide ≥ 0.53; per league+market learnt values in [0.005, 0.12]
   may replace it); confidence Low/Very low (either player <4 history
   matches, or category `n < 100` — note the `lowConfMatches` arm is dead
   code, §2 W4); line `verified === false` (absent meta passes; and
   `verified` is hardcoded true upstream, W12).
6. Half-point rule: a pick on a whole-number main line is moved to the
   favourable half line and re-evaluated there; it can die at the new line.
7. Honest chance, if LIVE: honest pSide < 0.525 → NO PLAY.
8. Price gate: no price at the exact (possibly shifted) line/side, or
   `pSide × price ≤ 1` → NO PLAY (locked #20/#21; zero margin; push mass
   not factored in).
9. One-rule Hard mode: meetings GAP/FAIL or form not PASS → NO PLAY.
   One-rule = last-5 meetings and last-5 form graded on the same
   market/line/side, needing 60%-style hits (2/2, 2/3, 3/4, 3/5 decided;
   pushes excluded), each form player ≥4 decided.
10. League trust: trust records unknown or cache >6 h old → **every** pick
    NO PLAY; league paused → NO PLAY (probation plays normally).

## 1.7 Learners: everything that can change live behaviour automatically

Exactly these, and nothing else in the prediction path (CONFIRMED):

1. **Strength-model switch** (§1.5 step 4): device-local, ≥200 market-rows,
   >2.77× clustered SE vs `p5`, no build/formula filter, best of 9
   candidates with no family-wise correction beyond the 2.77 multiplier.
2. **Blend weights** inside `b5` only (Hedge, eta 0.5, shrunk toward
   uniform by seen/(seen+200)); blend `c/d` are weighted averages, blend
   `sigR` is borrowed from the `5` model — as are `s5/h5/e5/u5/k5` sigmas.
   Only `p5` carries its own posterior uncertainty.
3. **Per-market Platt calibration** `q = sigmoid(a + b·logit(p))`, push
   mass preserved, device-local, current build/model only, n≥200 in that
   market, 70/30 split gain >2× unclustered SE; plus a server "bend"
   (logit compression beyond 70%) for `p5` only when honest is not LIVE.
   If honest is LIVE, all calibration is suppressed.
4. **Honest chance** (server-learnt): 
   `honest = sigmoid(trust·(logit(main) − lean[market]) + logit(here) − logit(main))`,
   main line anchored at 50%, trust per market→league with shrinkage,
   90-day half-life, point-in-time by day. TESTING until ≥300 played
   games pass calibration/Brier bars, then LIVE automatically; demotes
   itself on a >3×SE calibration gap. While LIVE it replaces the shown
   chance/grade on every row and gates at 0.525; side/diff/projection are
   not recomputed. Live state today: UNPROVEN.
5. **Per league+market min-edge** (worker): ≥120 settled rows, 70/30
   split, gain ≥0.02 and p≤0.05, rollback after 20 plays; scored at a
   fixed 55% break-even (win +0.818…, loss −1), **not** price EV.
6. **League trust pause** (worker): 60-day window, same 55% score, pause
   on Wilson-upper <55% (≥20 plays) or collapse; probation after ≥15
   shadow plays earning release; probation picks play normally.
7. **LOCK choice** (LockRank record adjustment, clamped ±0.15).
8. **Fatigue coefficients** auto-`use` by n≥300 and |b|>2·SE in the pool
   fit, with no time-split proof and a train/serve load mismatch (W8).

The Learning page reports LIVE/TESTING/OFF, count of live learned changes
and the last change (locked #45). Edge Lab and config lab are read-only.
The private "brain" learner is **absent from this repo** (launcher only);
any claim about its inputs, objective or effect on picks is UNPROVEN.
Body/settings weights are computed by tools with **no consumer** in the
listed code (CONFIRMED absence) — dead learning.

## 1.8 Ratings, backtest, shadow, closing line (CONFIRMED)

**Two rating systems coexist.**

- **Season player ratings (primary, `p5`).** Gismo matches since
  2022-07-01, discovered via day lists + full histories (last 500) only for
  players with ≥4 app-competition matches — a player-discovery sample with
  opponent spillover, not a census. Daily refresh. Kalman-style state per
  player: strength `m` (log game-share), variance `v`, surface extras
  `s[4]` (hard/carpet merged, clay, grass, unknown), level `c`, counts,
  last-played times. Exact constants: luck 0.159, first variance 24.1,
  grow 0.0145/yr, surface variance 0.00405, surface grow 0.00138/yr,
  debut −1.18, level luck 0.414, day variance 0.078 men / 0.144 women,
  win term −0.078. Point-in-time rule: a match is "known" 4 h after start
  (bo3) / 6 h (bo5). Handout: players n≥7 and last match within 150 days;
  app rejects ratings file ≥4 days old, wrong rating ID, either player
  n<7, unknown gender, or missing base level — each a cliff to last-5.
- **365-day pool fit (shadow candidates + fallback).** Name-keyed ridge
  ratings (λ=3, 40 iterations, no decay/surface/level), pool Elo
  (K=250/(n+5)^0.4, debut main 1500 / challenger 1350 / ITF 1200 / other
  1350, slam ×1.1, layoff K×1.5 for 20 matches after >90 days, surface
  blend 0.5), fatigue logistic on Elo offset, category stats from last
  60 days shrunk toward gender pool with prior strength 300 matches.

**Backtest.** Walk-forward replay from 2023-04-01, weekly old-ratings,
daily category stats, **synthetic lines only — no prices, no profit, no
CLV**. Thin-history matches excluded; the ratings way does **not** require
n≥7 (unlike serving and unlike the ratings-fit tools). Lookahead/bias
mechanisms are itemised in W15: assumed known-at, final metadata,
retrospective eligibility, discovery survivorship, constants in-sample
before 2025-07-01, the since-block repeatedly viewed daily, correlated
7-market loss sums.

**Shadow.** Hourly, today+tomorrow, max 120 fixtures earliest-first
(later fixtures systematically omitted under backlog), continues without
ratings (falling back to last-5), stores no prices itself. Ledger keeps
the latest prediction per event, not every shadow prediction.

**Closing line.** There is **no at-start closing capture**. The recorder
folds bookmaker pieces into day files; `c` is the last *open full list*,
not a verified final pre-start quote. Coverage (last look ≤45 min before
start) is measured but not required by the real/EV verdicts. Picks/ledger
storage actively strips close fields. Money/EV tools reconstruct prices
with age limits in places (EV 26 h) and none in others (money fallback,
real-lines first/last) — inconsistent judging (W16/W17).

## 1.9 Storage, jobs, caps (CONFIRMED as coded; plan reality UNVERIFIED)

- Cloudflare Worker (cron every 5 min) + R2 bucket, prefix `tennis/v2/`,
  day shards + season month files, indefinite retention, single-object
  overwritten summaries (form/backtest/own/honest/real/body) with **no
  version history**, CAS whole-JSON updates (5 attempts), corruption
  copies with no expiry. Tools write R2 directly with no conditional
  writes — concurrent writers can overwrite unless job locks prevent it.
- Coded Cloudflare caps: 100,000 Worker requests/day account-wide
  (background stops at 90,000, reserving 10,000; usage guard is
  **fail-open** — unreadable usage lets background run). Nothing caps
  foreground, R2 ops, Durable-Object requests or CPU in code.
- 8 GitHub workflows: clock + shadow self-chaining hourly (90-min
  timeouts), daily backtest chain from 04:36 UTC (season fill → replay →
  own → real → body → ratings → room), brain dispatch, worker deploy on
  push to main (tests first, then health check), cf-usage, tests,
  locked-inputs. No workflow uploads artifacts or commits. No Actions
  minutes cap is coded.
- Failure modes (CONFIRMED): gismo proxy cache hit returned regardless of
  age with no upstream timeout; snapshot stale copy served regardless of
  age on error, partial snapshot served unblocked; corrupt books meta
  silently resets to empty and rounds proceed; no `Retry-After` honoured
  anywhere; 429 ladders differ per feed (§1.4).

## 1.10 Scorecard: what a perfect prediction needs vs what exists

HAVE = present and broadly right. WEAK = present, §2 corrects it.
MISSING = absent, §3 builds it. LOCKED-OUT = absent by owner choice.

| # | Needed part | State |
|---|---|---|
| 1 | Exact point→game→set→match distribution, formats, TB rotation | HAVE |
| 2 | Opponent-adjusted player strength with posterior uncertainty | WEAK (W3) |
| 3 | Serve/return point strength as the serving core | MISSING (shadow only, W7/M1) |
| 4 | First/second serve, break-point, ace/DF structure | MISSING (parsed, unused) |
| 5 | Surface + indoor + venue/court-speed latent | WEAK (W5/M3) |
| 6 | Weather/altitude for outdoor matches | MISSING (M4) |
| 7 | Age curve, height, handedness/backhand matchup | MISSING (M5) |
| 8 | Ranking/race and cross-level bridge (qualifying/ITF/Challenger/125/UTR/tour) | WEAK (W3/M6) |
| 9 | Rest, load, travel, duration, retirement-risk state | WEAK (W8/M7/M8) |
| 10 | Injury/absence/comeback (PR/SR, gaps, retirements) | MISSING (M8) |
| 11 | Recent-form residual state, opponent-adjusted | WEAK (W2/M9) |
| 12 | Head-to-head style matchup beyond residual | WEAK (W13/M10) |
| 13 | Tournament context: round, qualifier, home, team-tie state, group incentives | MISSING (M11) |
| 14 | Format/rules registry per tournament edition + book retirement rules | WEAK (W5/W21/M26) |
| 15 | Category level calibration (avgTotal/p3) | WEAK (W4) |
| 16 | Price/line model: de-vig, book agreement, movement, alternate-line curve | WEAK (W10/W12/M12) |
| 17 | Decision rule: EV with push, margin, best-of-correlated-markets, NO PLAY band | WEAK (W11/W20/M15) |
| 18 | Uncertainty interval shown and coverage-tested | MISSING (W14/M13) |
| 19 | Calibration per league×market×surface×price band, pooled | WEAK (W10/M14) |
| 20 | Identity registry (player/tournament/venue cross-source) | MISSING (W22/M16) |
| 21 | Immutable point-in-time feature/event log, observed known-at | MISSING (M17) |
| 22 | Closing-line capture at start, quote age/suspension truth | WEAK (W17/M18) |
| 23 | Settlement truth incl. retirement reason/duration/corrections | WEAK (W21/M19) |
| 24 | Drift monitoring + automatic rollback | MISSING (M23) |
| 25 | Frozen holdout + experiment registry + family-wise promotion bar | WEAK (W9/W15/M24) |
| 26 | Coverage/completeness proof per league/market/feed | MISSING (M25) |
| 27 | First-set-specific and within-match state effects | MISSING (M28) |
| 28 | Retirement-truncation inside market probabilities | MISSING (M29) |
| 29 | Wrong/stale line detection across the three books | WEAK (W12/M30) |
| 30 | Winner / total-sets markets | LOCKED-OUT (#3) |
| 31 | Doubles, ITF, Simulated Reality serving | LOCKED-OUT / blocked (decision §8) |
| 32 | Staking amounts | LOCKED-OUT (#47, deleted) |
| 33 | Live in-play picks | Out of scope by design (prematch only; decision §8) |

---

# 2. SECOND — What we already do, but not well

For every part: what it currently does, exactly where it falls short, the
evidence, the damage to predictions, and exactly how it is supposed to be
done instead — formulas, inputs, units, update frequency, and the proof
that would show it is better. "Proof" always means the §9.3 promotion bar
in shadow first; nothing here serves on argument alone.

## W1. One `(c, d)` pair prices everything; points are independent and identical

**Now.** The serving distribution is fully described by serve level `c`,
gap `d`, gap uncertainty `sigR` (§1.5). That implies: A's hold chance is
the same in set 1 and set 3, at 0-0 and break point down, serving first or
second (averaged 50/50 if unknown); points are independent given `pA, pB`;
the only asymmetry between players is one number `d`. The exact
enumeration on top of those assumptions is excellent — the assumptions
under it are the ceiling.

**Damage.** Two matches with the same `c, d` but opposite serve/return
profiles (big server vs elite returner; two weak servers) get identical
total-games, handicap and first-set distributions. In reality their game
totals, tiebreak rates and first-set shapes differ. First-set markets
(`ft/fh`) inherit a whole-match average with no first-set-specific effect.
Break-point and score-state effects, if real, are averaged away.

**Instead.** Keep the exact enumeration; replace its inputs. Serve/return
core (M1) supplies `pA, pB` from opponent-adjusted serve and return
strengths, split first/second serve. Add state terms only as tested
deviations: `logit(p_point) = base + serve/return terms + β_state·state`
where state ∈ {break point, set point, tiebreak, deciding set, serving
for the set}. Each β is shrunk to 0 with prior SD 0.02 (placeholder prior,
to be fitted), estimated on point-by-point history (§4), and must prove
itself in shadow per league/market. First server, when known from the
feed/manual entry, is used instead of 50/50; when unknown, the mixture
stays and the interval widens. Update: parameters refit weekly in Actions;
state terms are static per model version. Proof: shadow log-loss on
`ft/fh/tg` and interval coverage, §9.3.

## W2. Last-5 fallback is not opponent-adjusted and shrinks crudely

**Now.** `5` = logit game-share difference over last 5, each share shrunk
as `s = (gamesWon + n0·6) / (games + n0·12)` with `n0 = 4` (CONFIRMED),
plus an H2H residual term divided by `n + h2hK`, `h2hK = 8`. Beating a
weak field 6-2 6-2 counts the same as beating a top-10 player 6-2 6-2.
Standard error comes from a binomial-style variance plus `tau = 0.35`
day variance. This is the serving model whenever ratings are unavailable
(new player, stale file, unknown gender, missing base) — exactly the
matches where help is most needed.

**Damage.** Systematic over-rating of players coming off soft draws
(qualifying, UTR groups, Challenger early rounds) and under-rating after
brutal draws. The cliff between `p5` and `5` means the same match can
flip model family on a file-age boundary.

**Instead.** The fallback becomes a *residual* model, never a standalone
share: prior = cross-level bridge rating (M6) even for debutants
(rank/age/level prior with wide variance), updated by the last-5 results
through the same Kalman update as season ratings, opponent-adjusted by
construction. Formula: state `m` with variance `v`; observation
`y = log((gA+0.5)/(gB+0.5)) − win·(setsA−setsB)`; gain `k = v/(v+luck)`;
`m += k·clip(y − (mA−mB), ±3√(v+luck))`. Units: log game-share. Update:
after every known result, intraday for shadow, daily for serving file
until M17 lands. The last-5 *display/gate* rule (locked #46) is untouched;
this changes the maths behind the fallback, not the window shown. Proof:
shadow on matches where `p5` is unavailable today, judged separately —
that slice is currently invisible in headline metrics.

## W3. Season ratings: right shape, several wrong constants and cliffs

**Now (CONFIRMED, §1.8).** Debut variance 24.1 against luck 0.159 means a
new player's strength moves almost entirely to their first observed
residual (3-SD clipped) — one match nearly defines them. Surface extras
start at variance 0.00405 and learn very slowly; carpet is merged into
hard; unknown surface is its own bucket. Tour-mean prior is an EMA updated
per match for players with n≥8, weighted by match frequency, no decay.
Level `c` is clamped [0,3]. Retired matches learn with luck ×3; matches
under 6 total games do not update counts. Discovery requires ≥4 app
matches, so early-career and cross-level players are under-covered.
Serving cliffs: n≥7 both, file <4 days, handout ≤150 days since last
match, gender known, base exists — any failure drops the whole match to
last-5.

**Damage.** Debutant and comeback ratings whipsaw; surface specialists are
under-differentiated for a long time; indoor hard is treated as outdoor
hard (base key has an indoor flag, but fixture surface/ground is blanked
upstream so it rarely fires); a 4-day-old file during a Slam silently
demotes every match.

**Instead.** (a) Debut prior from M6 bridge: `m0 = f(rank, age, level,
gender)`, `v0` fitted, expected order 0.05–0.25 (placeholder range), never
24.1. (b) Surface extras hierarchical: hard-indoor, hard-outdoor, clay,
grass, carpet separate, each shrunk to overall strength with fitted
variance; unknown surface = mixture over the tournament's possible
surfaces, widening `sigR`, never a fake bucket. (c) Tour mean = once-per-
player-per-quarter census with decay, or drop it once the bridge prior
exists. (d) Retired matches: partial-likelihood update weighted by games
actually played (M29), not flat ×3 luck. (e) Remove cliffs: rating
uncertainty grows continuously with file age and days since last match
(`v += grow·years` already exists — use it for the handout too); serve
with wide interval + NO PLAY band instead of family switch. Update:
ratings replay daily; constants refit monthly on a frozen split with the
since-block sealed (§9.3). Proof: duel vs current constants on identical
point-in-time replay, per gender/surface/level, week-clustered SE.

## W4. Category calibration from two numbers, with a 300-match prior and dead confidence code

**Now.** Each category contributes `avgTotal` and `p3` from the last
60 days (pool) shrunk toward the gender pool with weight `n/(n+300)`
(CONFIRMED). `calibrateCategory` searches `(c, s)` to match those two
targets under bo3-tiebreak format — even for bo5 and MTB matches, format
mix applied later. Confidence Low if category `n < 100`; the
`lowConfMatches` arm is dead code (app value 4 equals the Very-low cut;
formula CFG says 7 and is not what the app uses — CONFIRMED disagreement).
Tier X categories (Davis 89, BJK 15, Exhibition 2) therefore serve only
through the gender pool plus a Low-confidence hold — Exhibition with n=2
is effectively unmodelled yet still listed.

**Damage.** Level `c` is the main driver of total-games projections; a
60-day window mixes surfaces, indoor/outdoor, qualifying and main draw,
and early/late rounds. Prior strength 300 means a category with 300 recent
matches still gets only half weight. Bo5 totals inherit a bo3-fitted level.

**Instead.** Base level keyed by gender × category × surface × indoor
(already the ratings base key — make it the *only* level system and retire
avgTotal/p3 calibration for `p5` matches). For fallback matches, calibrate
`(c, s)` per gender × surface × format with hierarchical shrinkage:
`w = n/(n+k)`, `k` fitted per level of the hierarchy (placeholder start
k=80), window = exponentially weighted with 180-day half-life instead of
hard 60 days, minimum effective n reported with the prediction. Fix or
delete the dead confidence arm; confidence becomes interval width (M13),
not a category-n cliff. Exhibition: NO PLAY by default until its own
evidence exists (decision §8). Update: daily with ratings job. Proof:
total-games log-loss and calibration by category/surface/format in shadow.

## W5. Format and surface are inferred, blanked, or guessed

**Now.** Fixture surface/ground/best-of are blanked in the client
(CONFIRMED). Surface is inferred only from four Slam names; otherwise the
serve-stats ground lookup may supply it later. Best-of defaults 5 for
men's Slam names else 3. Final-set tiebreak, MTB and no-ad are inferred
from category MTB share mixing, not from the tournament's actual rules.
Gender is regex. Unknown-category history rows are excluded; unknown
gender kills ratings.

**Damage.** A wrong surface poisons surface ratings, form scoping and
level base at once. MTB mixing by category share is honest about
uncertainty but blurs every total/handicap distribution in ITF-adjacent
and team categories. A regex gender miss silently demotes the match.

**Instead.** Tournament-edition registry (M26): every tournament the
engine serves gets a row — surface, indoor/roof, format, final-set rule,
MTB/no-ad, gender, level, venue — provenance-flagged, maintained from
official pages read manually (§4) and from fields already fetched but
thrown away. Fixture carries registry keys, never blanks; unknown =
explicit unknown with widened interval and, for format, a mixture with
stated weights. Gender/category come from registry/ids, regex only as a
flagged fallback. Update: registry versioned in repo, reviewed weekly in
season. Proof: coverage report — % served matches with known
surface/format/gender, target 100% known or explicitly unknown, never
silently blank.

## W6. History scoping throws away most evidence, then trusts what remains

**Now.** Last-50 scan → exact best-of + exact category + exact gender +
(surface if known) → this+last calendar year → last 5 (CONFIRMED).
Worker fallback rows have no surface. H2H surface-only only if ≥3
same-surface meetings. Identity is competitor id when present, else
normalised name; pool ratings are name-keyed with collisions keeping the
larger count.

**Damage.** A Challenger player stepping up to ATP has, by construction,
almost no eligible ATP history — the exact step-up matches where the
market is softest are modelled thinnest. Calendar-year cut deletes a
match from 13 months ago and keeps one from 23 months ago in January.
Name collisions merge two players into one rating.

**Instead.** Eligibility becomes weighting, not filtering, inside the
rating state (which already learns from all stored matches): category,
surface, format and recency enter as variance inflation on the
observation, `luck_eff = luck · (1 + α_cat + α_surf + α_fmt)`, α fitted.
The last-5 form/meetings *gate and display* stay exactly as locked; the
rating behind them uses everything with honest weights. Identity via M16
registry; name-only rows are quarantined from ratings until resolved.
Update: with ratings replay. Proof: step-up slice (player's category
differs from match category) shadow metrics, reported separately forever.

## W7. Serve/return and hold/break models exist but cannot serve

**Now.** `s5` (serve/return points, shrink k=300 points) and `h5`
(hold/break, k=30 games) are built from last-5 matches only, ≥3 matches
with stats each, not opponent-adjusted, not surface-adjusted, first/second
serve fields parsed then unused, and both borrow `sigR` from last-5.
They can serve only if the device learner promotes them over `p5`.

**Damage.** The most tennis-specific signal in the building — who holds,
who breaks, against whom, on what surface — is a shadow candidate with a
5-match window, while the serving model sees only game share. Serve stats
already fetched for every form match are mostly discarded.

**Instead.** M1 as the serving core, trained on all stored serve rows
plus historical box scores (§4), opponent- and surface-adjusted,
hierarchically shrunk by serve-points sample. Last-5 serve rows become
the recent-residual input, not the whole estimate. Proof: §9.3 shadow
against `p5` on all 7 markets; expect the largest gains on `tg/pa/pb/ft`
(ASSUMPTION, to be measured — no number is claimed here).

## W8. Elo, surface Elo and fatigue: shadow-only, name-keyed, mismatched

**Now.** Pool Elo by inferred gender incl. unknown pool, debut by level
label, surface Elo averaged 50/50 with overall at predict time, carpet =
hard. Fatigue logistic: Elo-logit offset, games-last-7d and
matches-last-3d coefficients, `use` if n≥300 and |b|>2SE, no time split,
and **train/serve mismatch**: fit load counts all seen pool matches,
serving load counts only last-5 history (CONFIRMED). Coverage gate
(≥5 prior matches in 120 days) does not prove complete recent coverage.

**Damage.** Fatigue can switch on from an in-sample significance test and
then apply to differently-measured load. Elo debut levels (1500/1350/
1200) are asserted, not fitted, and name-keying corrupts identities.

**Instead.** One rating family only: season ratings + bridge prior (M6)
absorb Elo's job; Elo remains a shadow challenger with id-keyed players
and fitted debuts, or is retired. Fatigue becomes M7 state (minutes,
games, sets, travel, rest) inside the rating update and as a match-day
deviation term, fitted point-in-time with a time split, same load
definition in fit and serve, missing-load = wider interval. Proof:
shadow with load-coverage slice; fatigue must beat no-fatigue out-of-time
or stay off.

## W9. Learner promotion: device-local, market-row counting, no build filter, multiple comparisons

**Now.** Promotion over `p5` uses the device-local ledger, ≥200
market-rows (not matches), paired log-loss gain >2.77× match-clustered
SE, best of 9 candidates, recomputed every run, **without filtering rows
by formula build** (calibration/blend do filter — CONFIRMED
inconsistency). Blend averages `c/d` instead of mixing distributions and
borrows sigma.

**Damage.** Two phones can serve different models for the same match.
Old-formula rows can promote a candidate against a `p5` that no longer
exists. Best-of-9 selection inflates false promotion; 200 market-rows can
be ~30 matches.

**Instead.** Promotion evidence lives server-side in the shadow ledger
(M17/M24): all candidates, all matches, build-tagged, judged on matches
(clustered), family-wise bar (§9.3: gain > max(2.77×SE, pre-registered
minimum) in two consecutive windows, per league group). Blend = mixture
of distributions `Σ w_k · Dist(c_k, d_k, sigR_k)` with weights from
out-of-time log-loss, never averaged parameters. Device ledger becomes a
cache, not the judge. Update: nightly judging, weekly promotion decision
with owner approval. Proof: promotion log with every candidate's record,
including the ones that lost.

## W10. Honest chance and calibration: two systems, one anchor, training mixture

**Now.** Honest trust anchors the main line at exactly 50% and trusts a
shrunk fraction of the model's deviation (CONFIRMED formula §1.7). It
ignores the price/vig at that line and which book's main line it was.
Trust has a floor 0 and no cap. Training sample is a mixture: recomputed
rating probabilities where available, recorded chances otherwise, even if
the app played via last-5/rules/honest itself (CONFIRMED mismatch). While
LIVE, side/diff/projection are not recomputed, only chance/grade/gate.
Platt/bend calibration is suppressed while honest is LIVE, so the system
flips between two different corrections.

**Damage.** The anchor is wrong whenever the main line is not a true
50/50 (favourite-leaning main lines, suspended/shut boxes, one-book
lines). A trust >1 would amplify model deviation beyond its own claim.
Mixture training judges a model that did not make the picks.

**Instead.** One calibration system (M14): hierarchical Platt/isotonic on
the serving model's raw chance, per market, pooled across leagues with
league deviations shrunk by effective n; market prior enters as a feature
(de-vigged main-line chance, M12), not as a hard 50% anchor:
`logit(q) = a_m + b_m·logit(p_model) + γ_m·logit(p_market_devig)`,
γ fitted, expected 0–0.5 (placeholder). Train only on predictions the
serving stack actually made, build-tagged, point-in-time. Side, edge,
grade and gate all recompute from `q`. Update: nightly fit, weekly
promotion. Proof: calibration curves + log-loss per league/market/price
band in shadow; honest-vs-new compared head-to-head before any switch.

## W11. Min-edge and league trust score wins at 55%, not value

**Now.** Both learners score win +0.818… / loss −1 (55% break-even),
ignoring price, push, chance and closing line (CONFIRMED). Min-edge is
per league+market with ≥120 rows — most league+market cells will take a
season to qualify, and learnt values publish only if ≠0.03. League trust
pauses on Wilson-upper <55%; probation plays normally; unknown/stale
trust holds every league.

**Damage.** A 54% pick at 2.10 (good value) and a 56% pick at 1.70 (bad
value) score backwards. Sparse cells either never learn or learn from
noise. One stale trust file stops the whole engine.

**Instead.** Decision scoring = expected value with push counted,
`EV = (1−push)·(q·price − 1)`, judged against closing line (CLV) in
shadow (M15/M18). Min-edge becomes min-EV margin `δ(league, market)`
hierarchically pooled, default δ = 0.02 (placeholder, owner decision §8;
locked #21 zero-margin stays until she approves stricter). League trust
becomes a calibration/CLV monitor per league with pooled priors; pause
only on proven negative CLV with adequate n, probation = reduced δ
requirement raised, not normal play; stale trust widens intervals for
that league instead of holding all leagues. Update: nightly. Proof:
CLV and EV by league/market in shadow, §9.3.

## W12. Price and line handling: exact-line death, stale quotes, hardcoded trust

**Now.** Price gate needs a price at the exact shifted half-line; if the
snapshot does not list it, the pick dies NO_PRICE even if the main line
was priced (CONFIRMED; whether snapshots list shifted lines is UNPROVEN).
No quote-age rejection: receipt records quote time, nothing rejects a
stale quote by age. `changedAt` is packed then dropped by the client.
`verified:true` is hardcoded; unknown book defaults to "SportyBet". Line
sanity (whole/half, bounds) exists only on the SportyBet path;
Bangbet/Superbet accept quarter lines and any finite line into the join.
Books layer serves 203/204 for any set number as first-set markets unless
filtered downstream (not proven). Push mass is ignored by the price gate.

**Damage.** Good picks die on a listing technicality; bad picks play on
stale prices; a second-set total can masquerade as first-set; the
"verified" gate verifies nothing.

**Instead.** (a) Alternate-line curve: collect every listed line per
market/book with price, timestamp, suspension; evaluate the pick at the
best *actually listed* line inside one-rule reach, never an unlisted
shift. (b) Quote age is a gate input: age >90 min = no price (locked #1
already says nothing older counts — enforce it on price too); age
30–90 min widens required margin. (c) Carry `changedAt` end-to-end;
`verified` becomes earned: two books agree on main line within 0.5 and
quote age <30 min (placeholder thresholds). (d) One sanity function for
all three books, set-number enforced in the join. (e) EV gate counts push
(W11). All inside locked #1/#20/#21: three books, latest counts, price
never shown, no price = NO PLAY. Update: every line read. Proof: NO_PRICE
rate, stale-price rate, and CLV before/after in shadow; counts reported,
prices never displayed.

## W13. One-rule: a 60% hit-count gate on last-5, graded at today's line

**Now.** Meetings + form must each hit 60%-style counts on the same
market/line/side over last 5 (CONFIRMED §1.6). Pushes excluded. Meetings
GAP (load failure) blocks. `reach` allows booking line moves while the
count still holds.

**Damage.** Five binary outcomes at an arbitrary line is mostly noise;
grading old matches at today's line confounds opponent strength and
surface; a data-load failure becomes a prediction decision. It can veto
the rating model's best picks and wave through its worst if the last five
happened to clear the line.

**Instead.** Keep the owner's last-5 presentation and the rule's *spirit*
(recent evidence must not contradict the pick), replace the statistic:
form/meetings residual = mean of (actual margin − model-expected margin)
over last 5, opponent-adjusted, shrunk `n/(n+4)`, converted to a chance
shift with interval. Hard mode blocks only if the residual interval
excludes 0 against the pick (placeholder bar, owner decision §8 — this
changes a locked-adjacent behaviour, so it needs her word). GAP = wider
interval, not automatic NO PLAY, unless she decides otherwise. Proof:
shadow A/B of gate variants on CLV/log-loss, reported before any change.

## W14. Uncertainty is modelled, then hidden

**Now.** `sigR`, posterior variances, distribution SD and category
shrinkage exist internally; the owner sees a point chance to 0.1%, grade
A≥0.65/B≥0.58/C, projection, edge, counts and a DQ badge that gates
nothing (CONFIRMED). No interval, no sample size on the row.

**Damage.** A 58% from 200 matches of evidence and a 58% from a debutant
prior look identical. Grade B in Auto Parlay mixes both. The owner cannot
tell randomness from ignorance — the exact failure this file must remove.

**Instead.** Every row carries: chance `q`, 80% interval `[q_lo, q_hi]`
from posterior/mixture quantiles, projection interval, effective sample
sizes (rating n, serve points, category n), and data-quality as variance
inflation already inside the interval. Grade, if kept, is a function of
`q_lo`, not `q`. NO PLAY when the interval crosses the price-implied
chance by the margin rule (M15). Display respects locked choices (NaN for
missing, no games-used list, no price). Proof: interval coverage in
shadow — 80% intervals must contain the outcome rate 75–85% per league
group or the variance model is refit.

## W15. Backtest proves distribution shape at synthetic lines, not betting value

**Now.** §1.8: synthetic lines, no prices/profit/CLV, thin matches
excluded, ratings way without n≥7, assumed known-at (+4 h/+6 h), final
metadata, retrospective eligibility, discovery survivorship, constants
in-sample pre-2025-07, since-block viewed daily, 7 correlated markets
summed, week-clustered SE, no multiple-comparison correction.

**Damage.** "Beats" claims can be true about exact-score log-loss and
false about money. The since-block is no longer a holdout. Debutant and
step-up performance is excluded from the headline.

**Instead.** Two judged tracks, both point-in-time (M17): (1) distribution
track — log-loss/Brier/calibration/coverage per league/market/surface/
format, all served-eligible matches including thin/debutant slices
reported separately; (2) decision track — replay against recorded lines/
prices with closing capture (M18), EV/CLV with push, NO PLAY counted.
Known-at = observed result-available time; metadata as-known-then;
eligibility as-known-then; constants fitted only on the fit block;
holdout sealed with a view log (M24). Update: nightly replay in Actions.
Proof: the replay itself, with shuffle control retained.

## W16. Shadow recording is capped, earliest-first, and keeps only the latest

**Now.** Max 120 fixtures, earliest first, >30 min ahead, continues
without ratings, latest record per event kept (CONFIRMED §1.8).

**Damage.** Busy days (Slams, full Challenger/ITF-adjacent slates) are
systematically under-recorded exactly when evidence matters; late-start
leagues (Americas evenings WAT) starve; model comparisons inherit the
selection.

**Instead.** Shadow records **every** served-eligible fixture prediction
(all candidates, all markets, flags, quote ages) as immutable events
(M17); compute budget is spent on recording, not re-predicting. If a cap
must exist for free-tier survival, it is stratified by league×start-hour
with the sampling weights stored, never earliest-first. Ratings-missing
shadow rows are tagged and excluded from promotion judging, not silently
mixed. Proof: coverage report per league/day (M25), target ≥99% of
eligible fixtures recorded (placeholder target).

## W17. Closing line is reconstructed, inconsistently aged, and stripped from picks

**Now.** §1.8: `c` = last open full list; no at-start capture; coverage
measured not required; ledger strips close fields; money/real/EV use
different age rules and book-choice rules; de-vig method varies
(sent probability vs proportional).

**Damage.** CLV — the cleanest proof a pick beat the market — is computed
against a stale, availability-selected proxy. Learners judged against it
inherit the bias.

**Instead.** M18 capture: for every shadow/served fixture, snapshot all
three books' lines/prices at T−60, T−15, T−2 minutes and last-before-start,
with quote timestamps and suspension flags, stored immutably, never
displayed. Close = last open quote ≤2 min before start from the same book
as the pick (fallback order pre-registered); freshness is a judging
requirement, missing close = excluded and counted. One de-vig method
(power de-vig, M12) everywhere. Proof: close-capture coverage ≥95% of
played picks within 2 min (placeholder target), reported daily.

## W18. Freshness and failure handling: stale served as fresh, partial served unblocked

**Now.** Gismo proxy cache hit returned regardless of age, no upstream
timeout; snapshot stale regardless of age on error; partial snapshot
unblocked; corrupt books meta resets silently; usage guard fail-open; no
`Retry-After` anywhere; client snapshot/ledger bypass the 429 gate
(CONFIRMED §1.9).

**Damage.** The engine can predict from hours-old history/lines while
labelling them fresh. Fail-open guards spend the free-tier budget the
owner cannot replace with money.

**Instead.** Every payload carries `fetched_at`, `source`, `age_ms`;
serving checks age per input type (lines ≤90 min locked, history ≤6 h
placeholder, ratings continuous-age W3, category stats ≤48 h) and
degrades to wider interval or NO PLAY with the reason named. Cache hits
respect TTL; upstream timeouts everywhere; `Retry-After` honoured;
corrupt meta = stop that book, keep last good, alert in debug; usage
guard fail-closed for background, foreground reserved. Partial snapshot
is labelled partial on the league list and its leagues carry wider
intervals. Proof: fault-injection tests + live age/coverage counters.

## W19. Storage overwrites its own evidence; brain/body/settings learn into the void

**Now.** Form/backtest/own/honest/real/body are single overwritten R2
objects, no versions; tools R2 writes are unconditional; retention
indefinite; corruption copies never expire; private brain absent from
repo; body/settings weights have no consumer (CONFIRMED).

**Damage.** Yesterday's model cannot be replayed or rolled back from
storage. Learning that changes nothing still costs compute and trust.
Indefinite growth eventually meets the R2 free tier as a bill or a stop.

**Instead.** Versioned, content-addressed snapshots for every model
artefact (`form/{date}/{hash}.json.gz`, keep last 90 days + every promoted
version forever, placeholder retention); conditional writes everywhere;
lifecycle rules with a storage budget alarm at 70% of free tier. Brain/
body/settings either get a named consumer + promotion bar or are switched
off and deleted from the daily chain. Proof: rollback drill — restore
yesterday's form file and re-serve in shadow, timed.

## W20. Auto Parlay correlation is a flat penalty; combined chance assumes independence

**Now.** Greedy `worth = p·(1+EV)`, minus flat 0.01 per repeated league
and per repeated market; combined chance = product, labelled independent;
stress product display-only; default min-grade B excludes grade-C plays
(CONFIRMED §1.5).

**Damage.** Same-league legs share surface/weather/feed errors; same-market
legs share model bias. A flat 1-point penalty cannot represent that, and
`p·(1+EV)` double-counts chance against value. The slip can be
systematically over-confident while looking diversified.

**Instead.** Joint slip model (M15): leg chances drawn from the shared
posterior (common league/market/model-error factors), slip chance =
Monte-Carlo mean of joint win indicator, reported as interval; selection
maximises lower-bound EV subject to owner leg count (unlimited default
locked #43) and one-leg-per-game. Grade filter uses `q_lo` (W14).
Booking revalidation unchanged. Proof: shadow slips judged on joint
calibration (predicted slip chance vs realised), not leg hit-rate alone.

## W21. Settlement rules are internal; bookmaker retirement rules are unproven

**Now.** Decided-stands/void-else retirement grading, MTB = 1 game,
early settlement with two looks (CONFIRMED §1.5). Bookmaker-specific
retirement/void rules are not encoded per book.

**Damage.** A pick can be a win in the tracker and void/loss at the book,
poisoning every learner trained on tracker outcomes.

**Instead.** Per-book settlement rule table (SportyBet/Bangbet/Superbet ×
market × retirement/walkover/abandonment), sourced from each book's
published rules read manually (§4), versioned; tracker stores both
engine grade and book grade where they differ; learners train on book
grade for money metrics and engine grade for distribution metrics, never
mixed. Proof: settled-pick reconciliation report, differences counted.

## W22. Identity, category and gender are strings and regexes

**Now.** Name-keyed pool ratings, regex gender, category string equality,
unknown category excluded, surface regex with carpet→hard (CONFIRMED).

**Damage.** One spelling change splits a player; one collision merges
two; a new category string orphans a league; a gender miss kills ratings.

**Instead.** M16 registry: canonical player/tournament/venue ids with
source-id crosswalk, alias table, and quarantine queue for unresolved
rows. Category/gender/surface/format from registry, regex only as flagged
fallback with a counter. Proof: unresolved-row rate per feed, target
<0.1% of served fixtures (placeholder).

## W23. Evaluation metrics reward the wrong thing

**Now.** Exact-actual log-loss summed over 7 correlated markets,
synthetic-line calibration buckets, 55% win scoring, hit-rates by
league/market/grade (CONFIRMED §1.7/§1.8).

**Damage.** A model can improve exact-score log-loss while worsening
calibration at played lines, or improve hit-rate while losing money.

**Instead.** Metric stack, always per league group × market, with match-
clustered SE: (1) log-loss/Brier at played lines, (2) calibration
intercept/slope + buckets, (3) interval coverage, (4) CLV vs captured
close, (5) EV with push at recorded price, (6) NO PLAY rate and reason
mix. Exact-score log-loss stays as a distribution diagnostic only.
Proof: the nightly scoreboard itself, sealed holdout column included.

## W24. Cliffs everywhere instead of continuous uncertainty

**Now.** n≥7, file <4 days, handout ≤150 days, category n<100, trust
stale >6 h holds all, serve ≥3 matches, Elo n≥10, honest 300 games,
min-edge 120 rows (CONFIRMED passim).

**Damage.** Behaviour flips on boundaries unrelated to evidence strength;
busy/quiet weeks change which model serves; debugging "why NO PLAY"
becomes archaeology.

**Instead.** Every cliff becomes a variance term or a pooled prior with
effective-n reported (W3/W4/W11/W14). Hard stops remain only for: match
started, doubles/blocked league, no price (locked), no line, corrupt
data, format unknown with no mixture possible. Everything else widens
the interval and lets the margin rule decide. Proof: NO PLAY reason mix
before/after; cliff-boundary slices in shadow.

---

# 3. THIRD — Everything we are missing, and exactly how to wire it

## 3.0 The universal wiring contract (applies to every M-item below)

Each missing part is implemented the same way, so the owner approves a
pattern once and then only the substance each time:

- **Data schema.** New inputs land in versioned records with:
  `entity_id` (canonical, M16), `source`, `source_id`, `observed_at`
  (when the fact became true), `known_at` (when we could first know it —
  observed, never assumed), `fetched_at`, `payload_hash`, `quality_flags`.
  Raw payloads are stored immutably (R2, content-addressed); normalised
  rows are derived and rebuildable. No field is overwritten in place.
- **Ingestion.** Scheduled in GitHub Actions (public-repo standard
  runners, §4.13) or the worker cron, inside the coded caps (§1.4) with
  `Retry-After` honoured and a per-source daily budget (§9.4). A failed
  or capped source degrades to missing-with-wider-interval, never to a
  guessed value. Locked-input fetching code changes only with the
  owner's words naming the change.
- **Normalisation.** Units fixed here: probabilities [0,1], logit/log
  units as §0, minutes, metres, °C, km/h, hPa, Elo points. Names/ids via
  M16; categories/gender/surface/format via M26 registry; unknown stays
  explicitly unknown.
- **Opponent adjustment.** Every performance observation is modelled
  against opponent strength, surface/venue, format and level at the time
  of the match (point-in-time states), never as raw averages. Residuals,
  not raw stats, update player states.
- **Shrinkage by sample size.** Hierarchical priors everywhere:
  estimate = `(n_eff · observed + k · prior) / (n_eff + k)` or the Kalman
  equivalent, with `k`/prior variance fitted on the fit block and
  `n_eff` (effective sample: serve points, games, matches as appropriate)
  stored and shown in the interval. No estimate serves without its
  `n_eff`.
- **Feature flags per league and market.** Every M-item ships behind
  `flag[feature][league_group][market] ∈ {off, shadow, serve}`, default
  off, shadow next, serve only after §9.3 + owner approval. League groups:
  ATP, Slam-men, WTA, WTA-125, Challenger, UTR-Men, UTR-Women, Davis,
  BJK, Exhibition (default off), ITF/Simulated (blocked). Rollback = flag
  to shadow/off, one commit, no data loss.
- **Shadow recording.** From the first day, the feature computes for
  every eligible fixture and is recorded immutably (M17) whether or not
  it serves, with model/flag versions. Shadow never changes a pick.
- **Point-in-time backtest, no lookahead.** Replay uses only records with
  `known_at ≤ prediction_time`, metadata as known then, eligibility as
  known then. Fit block / selection block / sealed holdout per §9.3.
- **Closing-line judging.** Decision value judged vs captured close
  (M18) with push counted; distribution value judged by log-loss/Brier/
  calibration/coverage. Both, per league group × market, match-clustered.
- **Promotion bar.** §9.3 exactly. No exceptions for "obviously better".
- **Owner approval points.** Named per step in §5: explain → owner
  decides → commit to main → prove live → next step. Approval to shadow
  is not approval to serve.

Effect sizes below are **placeholder prior ranges (SIMULATED)** used to
order the work, stated in percentage points (pp) of market probability
for a typical match. They are not measurements. Each M-item's shadow
phase replaces its placeholder with a measured effect or kills the item.

## M1. Serve/return point core (the serving model itself)

**What.** Player state: serve strength, return strength, first-serve
rate, first-serve win rate, second-serve win rate, break-point save/convert
deviations, ace/double-fault rates — each opponent-, surface- and
level-adjusted, hierarchically shrunk by points sample. Match point
probabilities:
`pA = f(serveA, returnB, surface, venue, format)`,
`pB = f(serveB, returnA, …)` via logistic model on point outcomes where
available, game outcomes otherwise. These `pA, pB` feed the existing exact
enumeration; `c, d` become derived summaries, not the model.

**Why / size.** Tennis totals/handicaps are serve/return phenomena.
Placeholder effect: 1–4 pp on `tg/pa/pb`, 0.5–2 pp on handicaps, largest
where serve profiles clash. **Wiring.** Schema: per-match serve box
(already parsed, §1.4 — stop discarding first/second split), historical
box scores (§4), point-by-point where licensed/free-visible rules allow
training use (§4, licence decision §8). Ingestion: existing serve fetch
extended to all stored matches in Actions, inside caps. Opponent
adjustment: joint logistic/Kalman fit. Shrinkage: k in serve points,
fitted, placeholder start 400 points. Flags/shadow/backtest/close/
promotion: §3.0. Approval: shadow (step 4), serve per league group.

## M2. Score-state and within-match dynamics

**What.** Tested deviations for break point, set point, tiebreak,
deciding set, serving for set/match, after losing/winning previous set,
first service game of match. **Why/size.** Placeholder 0–1 pp; may be
zero — proving zero is also value, it stops folklore entering by hand.
**Wiring.** Point-by-point training data (§4: Slam pbp 2011–2024 frozen,
Match Charting Project selected matches — selection bias flagged);
state terms shrunk hard to 0 (prior SD 0.02 logit, placeholder);
shadow-only until §9.3. No live in-play serving (out of scope).

## M3. Surface, indoor, venue and court-speed latent

**What.** Venue registry (M26) + latent court speed per
tournament-edition estimated from hold rates of known players
(opponent-adjusted), ball type where published, roof open/closed flag
where known. **Why/size.** Placeholder 0.5–2.5 pp on totals; indoor/outdoor
misclassification is currently silent (W5). **Wiring.** Static venue table
built once (§4.12), court-speed state updated per edition from results;
unknown venue = prior + wide interval. Flags per league group.

## M4. Weather and altitude (outdoor only)

**What.** Forecast at match time: temperature, humidity, wind
speed/direction/gusts, pressure; venue altitude. Effects on serve/return
via M1 covariates (wind/temperature placeholder 0–1.5 pp on totals;
altitude larger at known high venues). **Wiring.** Precompute per
venue-day in Actions, cache, ≤10 variables/request (§4.12 caps);
historical training uses historical *forecast* where available, never
archive actuals as if forecast (leakage). Missing weather = no term +
wider interval. Indoor matches: weather term forced off by flag.

## M5. Bio and matchup physicals

**What.** Age curve (fitted spline by gender), height (serve prior),
handedness matchup (lefty serve vs return side), one/two-handed backhand
where known, career mileage. **Why/size.** Placeholder 0.3–1.5 pp,
mostly via serve model and debut priors. WTA height is missing in
historical files (§4) — manual table for regulars with provenance, never
invented; missing = prior + wider serve interval.

## M6. Cross-level rating bridge and ranking prior

**What.** One strength scale across Slam/ATP/WTA/125/Challenger/UTR/ITF/
qualifying/junior-college where data exists, with level offsets fitted
from players who cross levels; ranking/race as a prior observation with
fitted weight and staleness decay; doubles rating as a weak proxy
observation. **Why/size.** Placeholder 1–3 pp on step-up/debutant matches,
near zero for established tour players. This replaces debut −1.18/v=24.1
(W3) and Elo debut labels (W8). **Wiring.** Historical files (§4) +
own stored results; bridge parameters refit monthly; every player state
carries level-mix of evidence.

## M7. Schedule, load, travel and rest state

**What.** Minutes/games/sets last 1/3/7/14 days, consecutive days,
matches this tournament, days since last match, travel distance/timezone
shift from last venue, night/day session pattern. Same load definition in
fit and serve (fixing W8). **Why/size.** Placeholder 0.3–1.5 pp, tail
larger in UTR group weeks and Slam second weeks. Duration must be
captured going forward (currently thrown away); historical duration only
where sources carry it (§4), labelled partial.

## M8. Injury, absence, comeback and retirement risk

**What.** Absence length, protected/special ranking flag, retirement/
walkover history, return-from-absence performance curve, and a separate
retirement-probability model feeding M29 (market truncation) — not a
win-probability fudge. **Why/size.** Placeholder 0–3 pp on comeback
matches; retirement model mainly protects totals/handicaps from void/
decided mispricing. **Wiring.** Own-data signals first (gaps, retirements,
PR/SR markers from entry lists read manually, §4); news log is
provenance-flagged manual input with confirmed/reported distinction;
rumour widens interval or NO PLAY, never shifts the mean.

## M9. Recent-form residual state

**What.** Short-horizon deviation from rating (form) as a state with
fitted half-life, updated opponent-adjusted after each match, distinct
from long-run strength. **Why/size.** Placeholder 0.3–1.2 pp. Respects
locked last-5 display/gate; the state is maths behind the rating, and
its evidence window is fitted, not asserted. If the owner rules the
state must also be last-5 only, it is fitted under that constraint and
the cost is measured in shadow (decision §8).

## M10. Head-to-head style matchup

**What.** Beyond H2H residual: serve/return style clusters (big server,
grinder, returner, net-leaning where charting exists), handedness
matchup (M5), surface-specific H2H with shrinkage `n/(n+k)`, k fitted
placeholder 6 meetings. **Why/size.** Placeholder 0–1 pp; most H2H
"effects" are expected to shrink to near zero — that is the honest prior.

## M11. Tournament and tie context

**What.** Round, seed vs qualifier/lucky-loser, defending-champion/
home-crowd flags where factual, Davis/BJK tie state (rubber number, tie
score, dead rubber, captain substitution, home surface choice), UTR
group vs placement-playoff incentive, exhibition effort flag (default
NO PLAY). **Why/size.** Placeholder 0–2 pp, team cups and UTR placement
largest. **Wiring.** Registry + manual tie capture (§4); context terms
shrunk to 0; dead-rubber/exhibition defaults are owner decisions (§8).

## M12. Market prior: de-vig, agreement, movement, alternate lines

**What.** For each market: all three books' lines/prices/timestamps,
power de-vig fair chance, main-line agreement count (already counted —
now used as a feature), line movement first→now, alternate-line curve
vs model curve. Market chance enters calibration as a feature (W10),
never as a fake price and never displayed. **Why/size.** Placeholder:
calibration gain equivalent to 0.5–2 pp on played picks; also the main
defence against model-blind spots. Locked #1/#20 respected: three books,
latest counts, price hidden, no price = NO PLAY.

## M13. Uncertainty quantification, shown and coverage-tested

**What.** Posterior/mixture intervals for every market chance and
projection (W14), effective sample sizes, variance decomposition
(rating / serve / surface / format / weather / data-quality). **Why.**
Without it NO PLAY cannot be principled and grade is theatre.
**Wiring.** Quantiles from the existing Gauss–Hermite mixture extended
to parameter posterior draws in Actions precompute; worker serves
precomputed intervals inside CPU caps (§4.13). Coverage judged nightly.

## M14. Hierarchical calibration

**What.** W10's single system: per-market Platt/isotonic with league,
surface and price-band deviations pooled by effective n; market-prior
feature (M12); refit nightly, promote weekly. Replaces honest+Platt+bend
only after head-to-head shadow proof and owner approval.

## M15. Decision layer: EV with push, margin, correlated-market choice, slip joint model

**What.** Play iff lower-bound EV clears margin δ(league, market):
`(1−push)·(q_lo·price − 1) > δ`, q_lo from M13, δ default placeholder
0.02 pending owner decision (locked zero-margin until then). Among
correlated markets of one match, choose by lower-bound EV, not raw
chance; LOCK redefined on that basis if owner approves. Slip joint model
per W20. No staking amounts anywhere (locked #47) — EV is a gate, not a
stake.

## M16. Identity registry

**What.** Canonical player/tournament/venue ids, source crosswalk
(Sportradar, bookmakers, historical files, UTR manual), alias/spelling
table, quarantine queue. **Wiring.** Versioned tables in repo + R2;
unresolved rows never enter ratings; counters reported (W22).

## M17. Immutable point-in-time event/feature log

**What.** Append-only records for fixtures, lines/prices (hidden),
history rows, serve rows, predictions (all candidates/flags), settlements,
with `observed_at/known_at/fetched_at` and hashes (§3.0). Any past
prediction replays exactly. **Wiring.** R2 content-addressed objects +
daily index; Actions replay; retention/budget per W19. This is the
foundation step — without it every later proof is negotiable.

## M18. Closing-line capture

**What.** W17's T−60/T−15/T−2/last-before-start snapshots, same-book
close definition, freshness-required judging, coverage counters.
Prices recorded, never shown (locked #20/#44 extended).

## M19. Settlement truth

**What.** Official final score, retirement/walkover reason, duration,
serve box final, correction handling, per-book grade (W21). Two-source
check extended beyond ATP/WTA sample where free routes allow (§4);
disagreements quarantined from learners until resolved.

## M20. Live in-play model — explicitly not built

Prematch only is the current design. In-play probabilities are missing by
choice, not oversight. Live data is used for settlement and line-move
re-prediction only. Building in-play picks needs a separate owner
decision, separate proof, and is not in §5.

## M21. Winner/total-sets/doubles/ITF serving — locked out

No winner market (#3), doubles and ITF/Simulated blocked. The model
already computes winner marginals internally for calibration; they must
never become rows/picks without the owner reversing #3 in her own words.
ITF unblocking is a decision (§8) with source/licence consequences (§4.11),
not a flag flip by a model.

## M22. Historical training priors (Sackmann / tennis-data / charting / Slam pbp)

**What.** Vendor frozen snapshots as training priors for M1/M2/M5/M6,
with licence labels (§4): CC BY-NC-SA non-commercial, tennis-data
private-individual terms. **Wiring.** Snapshot files stored private,
hash-pinned, never redistributed from the public repo; ingest measures
coverage per field/league/year before any use; post-freeze gap declared,
never filled by banned scraping. Owner licence decision (§8) gates this
whole item.

## M23. Drift monitoring and automatic rollback

**What.** Nightly calibration/CLV/coverage by league×market with
control limits; feed-age/coverage alarms; automatic flag rollback to
shadow when a served feature breaches its pre-registered harm limit,
owner notified with measured numbers. **Wiring.** Actions job + worker
flag read; rollback is one commit/flag flip, data retained.

## M24. Experiment registry and sealed holdout

**What.** Pre-registered hypotheses, fit/selection/holdout splits with
view log, family-wise error control across candidates/features,
promotion decisions recorded with evidence links. Holdout is opened only
at promotion decisions, then resealed forward. This replaces daily
viewing of the since-block (W15).

## M25. Coverage and completeness proof

**What.** Daily counters per league×market×feed: fixtures seen, lines
present, prices present (counts only), quote age distribution, history
depth, serve-stat depth, surface/format known %, shadow recorded %,
close captured %, settlement reconciled %. Missingness is a first-class
output; a league whose coverage collapses widens or NO PLAYs by rule.

## M26. Format/rules/venue registry

**What.** W5/M3 registry: per tournament-edition surface, indoor/roof,
format, final-set rule, MTB/no-ad, gender, level, venue, altitude,
timezone, book retirement rules (W21). Provenance + verified date per
row; unknown explicit. Maintained manually from official pages (§4)
plus already-fetched fields.

## M27. Gender/level parameter separation, fitted not asserted

**What.** Day variance, luck, ageing, serve priors, age curves fitted
separately by gender and level with pooling where data is thin. Current
tauW=0.144 vs tau=0.35 (fallback) and day 0.144 vs 0.078 (ratings) are
asserted constants from an in-sample fit (W15); refit under M24.

## M28. First-set and set-transition model

**What.** First-set-specific serve/return deviations, set-winner
transition effects beyond score (fatigue/momentum as tested terms),
deciding-set level shift. Feeds `ft/fh` directly instead of borrowing
whole-match averages (W1). Placeholder 0.3–1.2 pp on first-set markets.

## M29. Retirement/abandonment truncation inside market probabilities

**What.** Market probabilities integrate over completion vs retirement
at each score state (M8 hazard), graded by per-book rules (W21):
P(win), P(push), P(void) separately. Currently the distribution assumes
completion and settlement voids undecided markets after the fact — the
played chance and the settled chance are different objects.

## M30. Wrong/stale line detection across the three books

**What.** Cross-book outlier detection (line differs >1.0 games from both
others, price implies fair chance >15 pp from model+market consensus —
placeholder thresholds), suspension/flip detection, crossed-player
detection. Suspect box = NO PLAY with reason, never silently corrected
to another book's line (locked #1: a line never gets another's price).

---

# 4. FOURTH — Where exactly to get everything, free first, league by league

Researched 2026-12-31. The owner will not pay. Every cap/term below cites
the exact URL read, or is labelled **UNVERIFIED**. Verdicts:
**USE-FREE** (documented free route), **FREE-VISIBLE-ONLY** (a human may
read it free; automated ingestion is banned or unlicensed — never call
this a free feed), **NOT-FREE**, **IMPOSSIBLE-FREE** (no free route found,
reason stated), **UNVERIFIED** (not read on an official page; do not
build on it). This is not legal advice.

## 4.0 Headline truths that shape every league below

1. **There is no documented free licensed live feed for any league.**
   ATP data is commercial via Tennis Data Innovations/Sportradar (ATP +
   Challenger), WTA via Stats Perform exclusive, ITF World Tennis Tour
   via a commercial partner (partner identity third-party-reported,
   ITF-primary UNVERIFIED). ATP/TDI and WTA terms expressly ban
   systematic/automated retrieval — TDI expressly including
   statistical-model/AI training and bet settling. Official route =
   written permission/licence (paid; owner will not pay).
   - http://www.atptour.com/en/terms-and-conditions-app
   - https://results.tennisdata.com/en/terms-and-conditions
   - https://www.wtatennis.com/terms-and-conditions
   - https://www.atptour.com/-/media/sites/atp-tour/press/press-releases/sportradar-release-13-march-2023.pdf
   - https://www.wtatennis.com/news/3812740/stats-perform-extends-exclusive-official-rights-partnership-with-the-wta
2. **Current feeds are undocumented and their terms are UNVERIFIED.**
   Sportradar gismo, SportyBet, Bangbet and Superbet endpoints in §1.4
   have no documented free tier, cap or licence in the repo. Coded caps
   (SportyBet 400/day gate, Bangbet 1,500/day, Superbet 300/day) are
   self-imposed. Continued availability is not guaranteed; a refusal
   ladder already exists because refusals happen. Architecture rule:
   these feeds may keep doing what they do today under the owner's
   existing decision, but no *new* dependence (new league, new market,
   higher rate) is added without her explicit decision naming the risk.
   No official SportyBet/Bangbet/Superbet API/terms were verified in this
   research — labelled UNVERIFIED, not invented.
3. **Sackmann historical data is the backbone and it is frozen +
   non-commercial.** Original `tennis_atp`/`tennis_wta`/
   `tennis_slam_pointbypoint` repos reported gone/404 since mid-2026;
   only Match Charting Project remains public. Archival mirror
   `Aneeshers/tennis-sackmann-archive` preserves ATP/WTA through
   June-2026 snapshots (downstream measurement: rankings to 2026-06-08,
   match/serve stats to ~2026-05-25 — re-measure on ingest) and Slam
   point-by-point 2011–2024. Licence **CC BY-NC-SA 4.0**: attribution,
   non-commercial only, share-alike on redistribution. Whether betting
   for own profit is "commercial" under CC BY-NC is an UNVERIFIED legal
   question for the owner (§8). "Fetch Sackmann nightly" is already
   broken; vendor a snapshot, store private, never redistribute from the
   public repo.
   - https://github.com/aneeshers/tennis-sackmann-archive/blob/HEAD/README.md
   - https://github.com/JeffSackmann/tennis_MatchChartingProject
4. **tennis-data.co.uk** is the best verified free historical
   results+odds source (ATP results 2000–, odds 2001–, WTA 2007–,
   current season updated weekly, two weeks after Slams) with
   indoor/outdoor Court + surface and Pinnacle/Bet365/Ladbrokes/Unibet
   etc + Max/Avg odds, "generally most recent before play"
   (closing-ish, not a guaranteed closing tick). **Terms expressly:
   private individuals only, NOT commercial or data-training products
   using automated bots/scrapers/AI.** Manual private download is the
   stated route. No Challenger listed; WTA 125 presence UNVERIFIED.
   - https://www.tennis-data.co.uk/data.php
   - https://www.tennis-data.co.uk/notes.txt
5. **The Odds API free tier is real, tiny, and narrow** (verified on the
   official site 2026-12-31): Starter FREE, **500 credits/month**, all
   sports, most bookmakers, all betting markets, **no historical odds**
   (historical is paid). Tennis coverage is **Grand Slams, ATP 1000,
   ATP 500, WTA 1000, WTA 500 only**; match-winner mainly, limited game
   spreads/totals from selected bookmakers. Cost = markets × regions
   credits per call. So 500 credits ≈ 16 single-market/single-region
   calls/day, or one 3-market call/day for ~5 months of Slams only —
   design in §9.4. It is a closing-check supplement for big events,
   never a slate feed, and it does not cover Challenger/125/UTR/ITF/
   team cups.
   - https://the-odds-api.com/#get-access
   - https://the-odds-api.com/sports/tennis-odds.html
6. **Betfair Historical Data Basic is free** (1-minute odds, no volume;
   Advanced/Pro paid) with personal-use/no-distribution terms reported
   from the portal; the free Delayed API key exists, the Live key is a
   one-off fee (amounts differ across secondary reports — do not quote
   a fee without re-verifying on Betfair's developer pages). Verified
   here only to secondary/official-adjacent sources, so treat exact
   prices/terms as **UNVERIFIED** until read on Betfair pages with an
   account. Basic historical is a backtest judging supplement for
   exchange-covered matches, not a live feed.
   - https://betfair-datascientists.github.io/modelling/dataSources/
   - https://historicdata.betfair.com/ (portal; terms to verify in-account)
7. **Pinnacle API / sharp-book direct feeds: no free route verified.**
   Pinnacle prices appear inside tennis-data.co.uk history and inside
   The Odds API EU region (official bookmaker list, URL above). Any
   direct Pinnacle API terms/caps are UNVERIFIED here and must not be
   invented.
8. **UTR ratings cannot be a bulk free input.** Engage API: commercial
   approval, $250 non-refundable fee if partner prerequisites unmet,
   per-user OAuth only (cannot query arbitrary players, no match-history
   endpoint), expressly bars bulk download/scraping and "UTR-like
   ratings, predictions, or derivatives". Free account: other players'
   ratings integer-only; two-decimal is Power-gated (price UNVERIFIED).
   Build our own rating bridge (M6); never call it UTR.
   - https://www.utrsports.net/pages/engage-api
   - https://www.utrsports.net/pages/engage-api-documentation
9. **Exhibitions IMPOSSIBLE-FREE systematically; injury/news has no free
   structured source.** See §4.10 and M8.
10. **Weather/infrastructure free tiers are real but conditional**
    (§4.12/§4.13): Open-Meteo free caps with non-commercial licence;
    MET Norway free including commercial; Cloudflare Workers 100k
    requests/day + 10 ms CPU; R2 free allowances with priced overage;
    GitHub Actions public standard runners free and unlimited (official
    wording). Never promise a cap will never be hit (§9.4 budget +
    degradation rules).

**Traps that apply everywhere.** Sackmann `tourney_date` is usually the
Monday of tournament week, NOT match date (ordering/leakage).
tennis-data rows are winner-first (leakage if sides are not
re-randomised); pre-2003 tennis-data Date = tournament start for all
matches. Blank serve stats ≠ 0. Archive weather actuals ≠ pre-match
forecast. A free-visible page is not a feed.

## 4.1 ATP (tour level, Bo3: Masters/1000, 500, 250, qualifying)

| Input | Free route | Caps / licence / risk | Build-our-own fallback |
|---|---|---|---|
| Fixtures/draws/order of play | FREE-VISIBLE-ONLY at atptour.com / results.tennisdata.com. No free public API found. Current engine fixtures come from the three books (§1.4, terms UNVERIFIED). | ATP/TDI terms ban systematic retrieval incl. model training + bet settling. Risk explicit. | Keep book-derived fixtures under owner's existing decision; manual cross-check for priced matches; never present scraped fixtures as licensed. |
| Results + set/game scores (historical) | Sackmann snapshot tour files; tennis-data ATP 2000–. Current results via existing gismo/books harvest (terms UNVERIFIED). | Sackmann CC BY-NC-SA, frozen ~May/Jun 2026. tennis-data private/manual terms. | Vendor snapshot + manual weekly tennis-data download by owner as private individual; post-freeze gap declared. |
| Serve/return stats | Sackmann box scores generally 1991– tour level (aces, DF, serve points, 1st in/won, 2nd won, service games, BP saved/faced; return derived). Current via gismo detailsextended (already parsed). | Same licence/freeze; some matches missing stats. | Derive return/hold/break; shrink by serve points; missing-stat matches = score-only likelihood. |
| Rankings / race / doubles | Sackmann historical rankings mostly 1985– + per-match rank/points snapshot. Official rankings FREE-VISIBLE-ONLY. Doubles files from 2000, updates suspended late 2020 per README — current completeness UNVERIFIED. | NC/frozen; scraping banned. | Point-in-time ranking from snapshot; race/doubles proxy only where present; label stale after freeze. |
| Bio | Sackmann player file: hand, birth date, country, height cm. Backhand absent/UNVERIFIED. | Missingness acknowledged; measure per field. | Age at match date; height missing → prior + wider interval; backhand manual table, provenance-flagged. |
| Surface/indoor | Sackmann surface only, no indoor flag. tennis-data Court indoor/outdoor + Surface. | — | Join tennis-data Court; static venue table (M26); never infer indoor from surface. |
| Format/rules | Sackmann best_of/round/level. Final-set TB/no-ad/MTB not in schema. | — | Rules registry per tournament-edition from official pages read manually. |
| Retirements/walkovers | Sackmann score tokens (verify on ingest); tennis-data Comment. Current via gismo status. | — | Parse + verify; partial likelihood (M29), never full loss at face value. |
| Head-to-head | Derivable from own/Sackmann history by player id. Official H2H FREE-VISIBLE-ONLY. | Id crosswalk needed (M16). | Compute with surface/recency shrinkage (M10). |
| Odds / closing | tennis-data pre-match winner odds (Pinnacle/Bet365/etc + Max/Avg, closing-ish). The Odds API free 500 credits/mo covers ATP 1000/500 + Slams, winner mainly, limited spreads/totals (§4.0.5). Own three-book recorder + M18 capture. | tennis-data terms; Odds API cap hard monthly. | Judge vs tennis-data Pinnacle/Max-Avg labelled closing-ish proxy historically; vs captured own-book close going forward. |
| Weather/altitude/venue | §4.12. | §4.12 caps/licences. | Venue table + precomputed weather. |
| Injury/news | No structured free source. Entry-list articles FREE-VISIBLE-ONLY, PR markers, retirements/gaps from own data. | Unstructured; confirmed/reported flag mandatory. | Manual news log (M8); widen/NO PLAY on rumour. |
| Point-by-point/shot | Match Charting Project >5,000 charted matches, contributor-selected (biased), CC BY-NC-SA. | Selection bias. | Priors/validation only (M2), never form feed. |

## 4.2 Grand Slams — men Bo5 (women Bo3 in §4.3)

- Fixtures/draws/results FREE-VISIBLE-ONLY: AO past draws 2007–2026
  (https://ausopen.com/history/past-draws), Roland Garros matches
  (https://www.rolandgarros.com/en-us/matches), Wimbledon/US Open
  scores/SlamTracker. US Open terms expressly ban scraping
  (https://www.usopen.org/en_US/info/terms/index.html); Wimbledon
  commercial licence required, full clause UNVERIFIED; AO/RG main-site
  terms UNVERIFIED — read before any automated use. Historical backbone:
  Sackmann level G + tennis-data. Current fixtures: three books as today.
- Serve/return: Sackmann box scores; SlamTracker aggregate stats
  FREE-VISIBLE-ONLY (Wimbledon/US Open fields enumerated in research;
  AO/RG Infosys fields UNVERIFIED). No documented public API for any
  Slam (absence UNVERIFIED).
- Point-by-point: Sackmann Slam pbp 2011–2024 all four Slams (mirror),
  most main-draw singles since 2011; serve speed/rally length partial;
  known holes per slam-year — measure completeness before training M2.
  CC BY-NC-SA, frozen Oct 2024 snapshot.
- Format: men Bo5, others Bo3; deciding set 10-point TB at 6–6 all four
  Slams since Roland Garros 2022 (secondary reporting; official rulebook
  text UNVERIFIED — verify before qualifying/junior/wheelchair edges).
  Pre-2022 differs per Slam; format-tag every historical deciding set.
- Odds/closing: tennis-data + The Odds API free tier is most valuable
  here (Slams covered; budget §9.4: e.g. 1 call/day, 1 region, h2h+spreads
  +totals = 3 credits/day ≈ 42 credits per Slam fortnight, arithmetic
  from verified cap). Weather/roof: venue table + manual roof flag;
  unknown roof = wider interval.

## 4.3 WTA (1000/500/250, Bo3)

- Fixtures/live/results FREE-VISIBLE-ONLY wtatennis.com; no public
  self-serve API found. Historical: Sackmann WTA + tennis-data WTA
  2007–. WTA terms ban harvesting/automated access without written
  permission; official feed Stats Perform exclusive (price UNVERIFIED).
  https://www.wtatennis.com/terms-and-conditions
- Serve/return: Sackmann same box-score columns; WTA Key Stats
  FREE-VISIBLE-ONLY (full depth UNVERIFIED).
- Rankings/race/doubles: Sackmann + match-row snapshots; official
  FREE-VISIBLE-ONLY https://www.wtatennis.com/rankings/singles
- Bio: Sackmann WTA player file has hand/birth/country, **no height
  column**; match-row height completeness UNVERIFIED. Height gap is
  material for serve modelling — manual table + wider interval (M5).
- Surface/indoor/format/RET/H2H/odds/weather/injury/pbp: as ATP (§4.1),
  with WTA 1000/500 inside The Odds API free coverage and 250 outside it.
  Special-ranking entry markers are an absence signal (M8).

## 4.4 WTA 125K

- Official coverage FREE-VISIBLE-ONLY and good: calendar
  https://www.wtatennis.com/tournaments/wta-125?status=all&year=2026;
  match pages show level, qualifying, Indoor Hard/Outdoor Clay, court,
  start, duration, RET, Key Stats (examples in research notes).
- Historical coverage **UNVERIFIED**: no WTA-125 code in Sackmann
  dictionary read (may sit in WTA/qual-ITF files under old codes —
  measure rows on ingest); tennis-data does not list 125 (presence
  inside WTA file UNVERIFIED); Stats Perform 125 inclusion UNVERIFIED.
  **Do not promise WTA 125 history until rows are measured.**
- Odds: not in The Odds API tennis coverage (§4.0.5); closing judging
  from verified free sources = own three-book capture only (M18).
- Fallback: manual capture for priced matches + level-bridge prior from
  WTA/ITF form with heavy shrinkage (M6); label serve stats partial
  (Key Stats ≠ full box score) until measured otherwise.

## 4.5 ATP Challenger

- Historical: **yes.** Sackmann qual/challenger file family (tour
  qualifying + Challenger main draw), serve stats generally 2008–.
  Challenger qualifying coverage UNVERIFIED. Frozen June 2026.
- Official visible: Challenger inside TDI/Sportradar rights + results
  site; public serve-stat depth per match UNVERIFIED. ATP/TDI bans
  apply to Challenger explicitly.
- Odds gap: tennis-data does not list Challenger; The Odds API does not
  cover Challenger. Challenger closing-line judging from verified free
  sources: **not available** — own capture (M18) or labelled
  impossible-free. Never borrow ATP closing proxies for Challenger.
- Otherwise as ATP: rankings/bio/height/surface-no-indoor/RET/H2H from
  Sackmann; indoor via venue table; level-bridge shrinkage (Challenger
  form ≠ tour form, M6).

## 4.6 UTR Men and 4.7 UTR Women (UTR Pro Tennis Tour)

Same sources/terms both genders; eligibility thresholds differ by tier
(examples read: $25K men ≥12.5 / women ≥9.7 UTR; lower tiers men 11.0 /
women 8.0 — event page governs, never hard-code).

| Input | Free route | Verdict |
|---|---|---|
| UTR ratings | Free account integer-only for others; Engage API commercial/per-user/bars predictions (§4.0.8) | NOT-FREE for bulk; build own bridge (M6), manual integer spot-checks dated, sanity prior only |
| Fixtures/draws | PTT event pages FREE-VISIBLE-ONLY (dates/location/surface/fees/series; 16/20/32 group + placement playoffs, Bo3 TB sets) https://www.utrsports.net/pages/pro-tennis | Manual event capture; flag group vs placement (dead-match incentives, M11) |
| Results/scores | Event pages + third-party score sites FREE-VISIBLE-ONLY; no official results feed found (absence UNVERIFIED) | Manual/provenance-flagged log; cross-check two sources before training |
| Serve/return, pbp | None documented free | IMPOSSIBLE-FREE on evidence read; score-only model, wider interval, NO PLAY more often |
| Rankings/bio/surface/format/RET/H2H | PTT ranking referenced in eligibility; bio via ATP/WTA/ITF profiles if known; surface on event page | Identity crosswalk manual (M16); unknown player = prior + wide interval |
| Odds/weather/injury | Odds UNVERIFIED beyond own books; weather §4.12 from event venue; injury manual | Own capture only for closing |

Current engine UTR fixtures/lines come from the three books (terms
UNVERIFIED, §4.0.2). Within-week match load is first-order here (M7):
group formats mean 4–5 matches in days.

## 4.8 Davis Cup (men, team)

- Fixtures/draws/results FREE-VISIBLE-ONLY, e.g.
  https://www.daviscup.com/en/draws-results/2027/world-group-ii
  No public API found (absence UNVERIFIED); live stats product UNVERIFIED.
- Format official https://www.daviscup.com/en/about/format : Final 8 +
  regional one-location ties = 3 matches (2S+1D) one day first to 2;
  home-or-away = 5 matches two days first to 3, live vs dead rubbers.
  **Sets per match not stated on format page — UNVERIFIED official**
  (secondary: Bo3 TB sets since 2019; verify regulations before
  hard-coding). Deciding-set TB length UNVERIFIED.
- Historical: Sackmann level D, serve stats only last few seasons —
  measure completeness. Terms ban automated scraping/extraction
  https://www.daviscup.com/en/terms-of-use — FREE-VISIBLE-ONLY.
- Fallback: tie-level model (M11) + manual tie capture; home surface
  choice effect from own history shrunk; odds closing = own capture only.

## 4.9 Billie Jean King Cup (women, team)

- Fixtures/draws/results FREE-VISIBLE-ONLY, e.g.
  https://www.billiejeankingcup.com/en/draws-results/2026/finals
  No public API found (absence UNVERIFIED).
- Format official https://www.billiejeankingcup.com/en/more/format :
  Final 8 ties 2S+doubles one day first to 2, **Bo3 tiebreak sets,
  regular ad scoring** (explicit); Qualifiers/Play-offs 5-match two-day
  first to 3, host chooses surface (Qualifiers); Regional Groups
  round-robin + play-offs, format varies. Deciding-set TB length
  UNVERIFIED — do not import the Slam rule.
- Historical: Sackmann WTA level D; measure stat completeness. Terms:
  dedicated no-text/data-mining/web-scraping clause
  https://www.billiejeankingcup.com/en/terms-and-conditions
- Fallback as Davis Cup; category n=15 embedded (§1.2) means pooled
  priors dominate until own evidence grows — honest wide intervals.

## 4.10 Exhibition

**IMPOSSIBLE-FREE systematically:** no governing body, calendar, entry
system, scoring standard or archive; promoter-by-promoter manual capture
only, format read per event, effort/incentive unobservable. UTS is the
partial exception (official rules free-visible: 4×8-min quarters, first
to 3 quarters, sudden death, one serve, no-let, bonus cards
https://www.uts.live/uts-rules) but that is a different scoring sport —
separate format model or exclude; value = availability/fitness signal
only. Recommendation: Exhibition = NO PLAY by default (decision §8);
never pool exhibition results into form/ratings at full weight.

## 4.11 ITF World Tennis Tour + Simulated Reality — BLOCKED, covered and labelled

- ITF coverage FREE-VISIBLE-ONLY is comprehensive (world.tennis week
  listings with level/country/indoor-outdoor+surface/live, WTT Live,
  official app claims point-by-point/draws/stats/H2H/bios/streams);
  ingestion rights are the blocker. No public developer API found;
  world.tennis scraping terms UNVERIFIED (main-site terms not located;
  subsidiary terms restrictive but not transferable). Historical:
  Sackmann Futures + WTA qual/ITF files; ITF serve-stat coverage
  UNVERIFIED/patchy — never assume box scores.
- Decision (§8): keep BLOCKED (recommended), or unblock for manual
  validation only, or find a licensed/free alternative. Do not serve ITF
  predictions on scraped data by default. ITF results may still inform
  the cross-level bridge (M6) from historical snapshots under the
  licence decision, without serving ITF markets.
- Simulated Reality: no external real-world source exists by definition;
  simulated/placeholder data only, never pooled with real results, keep
  blocked unless owner decides otherwise.

## 4.12 Cross-league: weather, altitude, venue

- **Open-Meteo free:** 600/min, 5,000/hr, 10,000/day, 300,000/mo, no
  key, forecast + archive + elevation + geocoding; fractional counting
  (>10 variables or >2 weeks = multiple calls); no uptime guarantee;
  cap HTTP behaviour UNVERIFIED. **Non-commercial only**, CC BY 4.0
  attribution. Archive ERA5 1940– etc; leakage warning §4.0 traps.
  https://open-meteo.com/en/pricing · https://open-meteo.com/en/terms ·
  https://open-meteo.com/en/licence
  Sizing arithmetic: 30 venues × 4 refreshes/day = 120 calls/day, far
  under cap; cap bites on per-user calls or archive backfill —
  precompute + cache, ≤10 variables/request.
- **MET Norway api.met.no:** free including commercial, CC BY 4.0,
  <20 req/s per application, identifying User-Agent mandatory, cache/
  respect expiry, no SLA. Variables/horizon/archive UNVERIFIED.
  https://api.met.no/doc/TermsOfService — clean commercial fallback.
- **NWS api.weather.gov:** free any purpose, no key currently,
  User-Agent required, rate limit not public; treat as US-only for
  planning (coverage statement UNVERIFIED from page read).
- **Venue table build-our-own** is the peak answer (zero runtime
  dependency): `tournament_id, venue, city, country, lat, lon,
  elevation_m, indoor_outdoor, roof, surface, timezone, coord_source,
  elevation_source, verified_date`, provenance per row. Seeding:
  GeoNames CC BY (web service 10,000 credits/day + 1,000/hr
  https://www.geonames.org/export), Wikidata CC0 (elevation completeness
  UNVERIFIED), Open-Meteo Elevation (non-commercial terms), Nominatim
  max 1 req/s no bulk (one-off seeding only, ODbL).

## 4.13 Infrastructure free tiers (verified caps, busy-day design)

- **Cloudflare Workers Free:** 100,000 requests/day (midnight UTC
  reset), **10 ms CPU/invocation** (binding — serve precomputed JSON
  only), 128 MB, 50 subrequests, 100 Workers, 5 cron triggers. At cap:
  documented errors, no bill for these. Static assets free/unlimited.
  https://developers.cloudflare.com/workers/platform/limits/
- **R2 free:** 10 GB-month/mo, 1M Class A + 10M Class B ops/mo, egress
  free, deletes free. **Overage is priced** — a billing allowance, not
  a hard cap; hard-stop without payment method UNVERIFIED. Guard:
  budget alarm at 70%, MB-scale objects, lifecycle retention (W19).
  https://developers.cloudflare.com/r2/pricing/
- **D1 free:** 5M rows read/day, 100k written/day, 5 GB total.
  **KV free:** 100k reads/day, 1k writes/day, 1 GB. Errors at cap.
  (Optional; current design is R2 + precompute.)
- **GitHub Actions public repo + standard runners: free and unlimited**
  (official wording); larger runners billed even on public. Heavy
  compute (replays, fits, shadow judging) belongs there; worker serves
  precomputed results inside 10 ms CPU. Public repo = logic visible;
  secrets only in Actions secrets. Private-repo allowances: monetary
  included-compute model, exact dollar amounts UNVERIFIED — re-verify
  before relying. Pages site ≤1 GB, soft 100 GB/mo bandwidth.
  https://docs.github.com/en/actions/reference/runners/github-hosted-runners
- Pattern: Actions compute → versioned static JSON in R2 → Worker serves.
  Every cap gets a budget, a counter, an alarm and a degradation rule
  (§9.4). Never promise a limit will never be hit.

## 4.14 Impossible-free / unverified list (do not upgrade silently)

- Licensed live fixtures/scores/serve stats for ATP/WTA/Challenger/125/
  ITF/Davis/BJK/Slams.
- Current serve/return stats after the Sackmann freeze (~May/Jun 2026)
  from a clearly licensed free source (existing gismo route terms
  UNVERIFIED).
- Bulk two-decimal UTR; UTR match history via API; PTT official results
  feed (absence UNVERIFIED).
- Systematic exhibition coverage; structured injury database.
- Challenger/WTA-125/ITF/UTR/Davis/BJK/exhibition closing odds from
  verified free sources (own capture only).
- SportyBet/Bangbet/Superbet/Pinnacle official API terms and caps:
  UNVERIFIED. Betfair exact fees/terms: UNVERIFIED until read in-account.
- WTA height completeness; WTA 125 historical coding; Davis sets-per-
  match + both cups' deciding-set TB length (official text); AO/RG stat
  fields + main-site terms; world.tennis terms; backhand data; doubles
  completeness post-2020.
- Open-Meteo cap behaviour; MET variables/archive; R2 hard-stop; GitHub
  private dollar allowances and repo/LFS caps.

---

# 5. Implementation order, step by step

Owner rhythm for every step: **explain → owner decides → commit to main
directly → prove live → next step.** One serving change per commit.
Shared parts are mirrored to the other five engines in the same piece of
work; tennis-only changes say so plainly. Locked-input fetching changes
need the owner's words naming the exact change. Flags per league group ×
market (§3.0) on every step; shadow before serve; §9.3 promotion bar;
approval to shadow ≠ approval to serve.

**Step 0 — Decisions and licences (no code).** Owner decides §8 items
1–6 (commercial or not; manual vs ToS-risk vs reduced coverage; public
repo compute; R2 overage guard; ITF/exhibition stay blocked; margin δ).
Output: decisions recorded in this file + LOCKED-NOTES only if she makes
a new locked choice. Live proof: none — nothing serves differently.

**Step 1 — Evidence foundation: M17 event log + M16 identity + M26
registry skeleton + M25 coverage counters.** Record everything already
fetched, immutably, with known-at; canonical ids; tournament registry
rows for currently served leagues; daily coverage report. No prediction
change. Files: worker store/routes, tools recorder, parts debug display
(counts only). Approval: shadow recording on. Live proof: coverage
report for a real day, replay of one past prediction bit-identical.

**Step 2 — Honest outputs: M13 intervals + W12 price/line truth + W14
grade on q_lo.** Intervals and effective-n on every row; alternate-line
evaluation at listed lines only; quote-age gate; earned `verified`;
one sanity function all books; set-number enforced; EV counts push
(gate still zero-margin locked #21 until Step 7 decision). Approval:
display change + NO_PRICE behaviour change explained with counts.
Live proof: interval coverage starts accumulating; NO_PRICE/stale rates
reported measured.

**Step 3 — Closing capture M18 + metric stack W23 + sealed holdout M24.**
T−60/15/2/last snapshots, same-book close, CLV judging, experiment
registry. No pick changes. Live proof: close-capture coverage % measured
daily; first CLV report labelled with its n.

**Step 4 — Serve/return core M1 in shadow + M22 historical priors
(if licence decision allows) + W2/W3 rating repairs in shadow.**
Bridge prior M6, debut/surface/cliff fixes, fallback residual model.
Shadow vs `p5` per league group. Approval: shadow, then serve per
league group only on §9.3. Live proof: shadow scoreboard; serving
switch shown by build/flag state + first served matches' intervals.

**Step 5 — Surface/venue/weather: M3 + M4 + registry completion.**
Court-speed latent, indoor/roof truth, weather precompute. Shadow →
serve per league group (outdoor flags separate). Live proof: surface/
format known-% = 100% known-or-explicit-unknown; weather age counters.

**Step 6 — State: M7 load/travel + M8 absence/retirement + M9 form
residual + M28 first-set/set-transition + M29 truncation.** Each as its
own shadow feature, promoted separately. Live proof per feature.

**Step 7 — Calibration + decision: M14 + M12 market prior + M15 EV
margin + W11 league monitor.** Head-to-head vs honest in shadow first.
Margin δ stricter than zero only with owner approval (locked #21).
Live proof: calibration curves + CLV by league/market before/after.

**Step 8 — Matchup/context: M5 bio + M10 style H2H + M11 tournament/tie
context + M2 score-state.** Small effects, hard shrinkage, kill quickly
if shadow says zero. Team-cup and UTR context before tour context
(larger placeholder effects).

**Step 9 — Parlay joint model W20/M15 + LOCK on lower-bound EV.**
Shadow slips judged on joint calibration first. Owner leg-count and
EV>0 rules unchanged (locked #43).

**Step 10 — Drift/rollback M23 + storage versioning W19 + dead-learner
cleanup.** Automatic rollback armed; artefact versions + retention;
brain/body/settings get consumers or are switched off. Rollback drill
proved live in shadow.

**Step 11 — League expansion decisions only.** ITF unblock, exhibition
model, winner markets, in-play: each needs its own owner decision
reversing a locked/blocked state, its own source/licence case (§4), and
its own shadow proof. Default: stay blocked/out. Nothing in Steps 1–10
depends on Step 11.

# 6. Tests and live proof for each step

Every step: unit tests that fail without the change, named in
`.github/workflows/tests.yml` if new; `node tools/build.mjs`; relevant
suite + `locked-notes` + `locked-inputs` + `parts` tests; commit to
main; deploy health check; live proof below with measured numbers.
Prices are never shown in any proof (counts/rates only, locked #20).

| Step | Tests (minimum) | Live proof (measured) |
|---|---|---|
| 1 | Event-log append/replay identity; id crosswalk collision quarantine; registry unknown stays unknown; coverage counter fixtures | One real day coverage report; one past prediction replayed identical; shadow recorded % |
| 2 | Interval quantile fixtures; listed-line-only evaluation; quote-age gate; earned-verified; sanity all books; set-number join; push EV | NO_PRICE rate, stale-quote rate, interval coverage accumulating; before/after counts |
| 3 | Close capture timing/freshness; same-book close definition; CLV maths with push; holdout view log | Close coverage % within 2 min; first CLV report with n and SE |
| 4 | Serve/return shrinkage/opponent adjustment; bridge prior; debut variance; cliff removal; fallback residual | Shadow scoreboard vs p5 per league group; promotion decision record |
| 5 | Venue join; court-speed update; weather adapter caps/cache; indoor weather off | Surface/format known %; weather age; shadow gain outdoor vs indoor |
| 6 | Load definition fit=serve; absence curve; retirement hazard; first-set terms; truncation P(win/push/void) sums to 1 | Per-feature shadow verdicts, including killed features |
| 7 | Calibration pooling; market-prior feature; EV margin gate; league monitor pause/probation | Calibration curves + CLV before/after; margin decision record |
| 8 | Bio missingness; style shrinkage to zero; tie-state context; score-state terms | Shadow effects measured vs placeholder; zero results reported as zero |
| 9 | Joint slip simulation vs product; one-leg-per-game; booking revalidation unchanged | Shadow slip joint calibration |
| 10 | Rollback flag flip; artefact version restore; drift alarm fixtures | Timed rollback drill in shadow; storage budget % |
| 11 | Per-decision only | Per-decision only; default no change |

# 7. Risks and rollback

- **Source/licence risk (highest).** Undocumented feeds can refuse,
  change shape, or assert terms at any time (§4.0.2). Mitigation: caps,
  pause ladders, `Retry-After`, degradation to NO PLAY, no new
  dependence without owner decision, historical priors licence-gated.
  Rollback: flag feature off; engine returns to book+gismo status quo.
- **Free-tier exhaustion.** Workers 100k/day, R2 priced overage, Odds
  API 500 credits/mo, book gates 400/1,500/300 per day. Mitigation:
  §9.4 budgets, counters, alarms at 70%, fail-closed background,
  precompute in Actions. Rollback: shed shadow recording strata,
  never shed price/close capture for played picks first.
- **Model risk.** Serve core or calibration makes picks worse.
  Mitigation: shadow + §9.3 + per-league flags. Rollback: flag to
  shadow/off, one commit to main, previous artefact version restored
  (Step 10), owner told with measured numbers.
- **Identity/registry errors.** Wrong player/surface/format poisons
  everything downstream. Mitigation: quarantine, provenance, coverage
  counters, two-source settlement check. Rollback: registry version
  revert; affected predictions tagged, learners exclude quarantined rows.
- **Learner feedback loops.** Training on own picks/selection.
  Mitigation: shadow all-candidate recording, sealed holdout, CLV
  judging, family-wise bar. Rollback: learner to TESTING/off by flag.
- **Locked-choice breakage.** Shared-file changes affect six engines.
  Mitigation: mirror shared changes, locked-notes/inputs tests, owner
  words for locked inputs. Rollback: revert commit on main, redeploy,
  health + build-hash proof.
- **Privacy/security.** Public repo: no PIN, key, address or personal
  data in code/notes/commits/logs. Prices recorded, never displayed.
  Snapshot training files stored private, never redistributed.

# 8. Decisions for the owner, with recommendations

1. **Commercial or not?** Sackmann CC BY-NC-SA, tennis-data
   private-only, Open-Meteo non-commercial, tour terms personal-only.
   *Recommendation: declare non-commercial personal use; if that ever
   changes, M22/M4 sources must be replaced before monetisation.*
2. **Manual workflows vs ToS risk vs reduced coverage?** Automated
   scraping of ATP/TDI/WTA/Davis/BJK/US Open/UTR is expressly banned in
   terms read; current gismo/book feeds are UNVERIFIED.
   *Recommendation: keep current feeds at current rates under your
   existing decision, add no new scraping; manual/private downloads for
   historical priors; NO PLAY where evidence is missing.*
3. **Public repo for unlimited Actions compute?** *Recommendation: yes,
   keep public, secrets in Actions secrets, training snapshots private
   in R2, never committed.*
4. **R2 priced overage?** *Recommendation: keep R2 with 70% budget
   alarm, lifecycle retention, versioned artefacts capped; check
   billing alerts in the Cloudflare account (hard-stop UNVERIFIED).*
5. **ITF / Simulated / Exhibition / winner / in-play?**
   *Recommendation: all stay blocked/out (Steps 1–10 need none of them).
   Exhibition NO PLAY by default.*
6. **EV margin δ stricter than zero (locked #21)?**
   *Recommendation: measure in shadow at δ = 0, 0.01, 0.02, 0.03, 0.05;
   decide only on CLV evidence at Step 7. Until then zero-margin stays.*
7. **One-rule statistic change (W13) and form-state window (M9)?**
   *Recommendation: shadow both variants; last-5 display/gate unchanged
   unless you order otherwise after seeing measured shadow results.*
8. **Grade/LOCK on lower-bound chance (W14/M15)?**
   *Recommendation: yes at Step 2/9 — grade should mean evidence, not
   just point chance. Display change needs your approval.*
9. **The Odds API free key for Slam/1000/500 closing checks?**
   *Recommendation: yes, budgeted §9.4, supplement only; no paid plan.*
10. **Betfair Basic historical (free, personal use) for backtest
    judging?** *Recommendation: optional; only after reading terms
    in-account; own-book close capture (M18) matters more.*

# 9. Appendices

## 9.1 Core formulas (serving target state)

```text
Hold:        hold(p) = p^4(1+4q+10q^2) + 20 p^3 q^3 · p^2/(p^2+q^2),  q=1-p
             (no-ad: deuce term replaced by p)                    [existing, exact]
Point core:  logit(pA) = μ + serveA − returnB + surf/venue/weather/state terms
             logit(pB) = μ + serveB − returnA + …               [M1, fitted]
Shrinkage:   est = (n_eff·obs + k·prior)/(n_eff + k)             [k fitted]
Rating:      y = log((gA+.5)/(gB+.5)) − win·(setsA−setsB)
             m += v/(v+luck) · clip(y − (mA−mB), ±3√(v+luck))   [existing shape]
Calibration: logit(q) = a_m + b_m·logit(p) + γ_m·logit(p_mkt)    [M14]
Decision:    play iff (1−push)·(q_lo·price − 1) > δ(league,market) [M15]
CLV:         clv = price_taken · fair_close − 1   (push-adjusted in judging)
De-vig:      power method: fair_i = (1/price_i)^κ / Σ_j (1/price_j)^κ,
             κ solved so fair chances sum to 1                  [M12, one method]
```

## 9.2 Record schemas (minimum)

```text
event:      {event_id, kind, entity_id, source, source_id, observed_at,
             known_at, fetched_at, payload_hash, quality_flags[], version}
prediction: {fixture_id, made_at, model_version, flag_state, candidates[],
             markets[{key,line,side,q,q_lo,q_hi,push,projection,proj_lo,
             proj_hi,n_eff{rating,serve,category},reason}], receipt_id}
receipt:    {book, market, line, side, price_side, price_other,
             quote_at, captured_at, main_line, suspended}  (never displayed)
close:      {fixture_id, book, market, line, prices, quote_at,
             captured_at, minutes_before_start, suspended}
settlement: {fixture_id, final_sets, retired, reason, duration_min,
             engine_grade, book_grade, sources[]}
```

## 9.3 Promotion bar (shadow → serve), exact

A feature/model/calibration serves for a league group × market only if
**all** hold, pre-registered in the experiment registry (M24):

1. Shadow n ≥ 300 matches in that league group (≥150 for Davis/BJK/125
   with pooled evidence stated), spanning ≥28 days and ≥2 tournaments.
2. Distribution gain: mean log-loss improvement > max(2.77 ×
   match-clustered SE, 0.002 nats/market-row placeholder minimum) in
   **two consecutive** non-overlapping windows; calibration slope in
   [0.8, 1.25], intercept |a| ≤ 0.1 (placeholder bounds).
3. Decision gain: CLV mean > 0 with lower 95% bound > −0.005 and EV
   with push not worse than incumbent; NO PLAY rate change explained.
4. Interval coverage within ±5 pp of nominal (80% → 75–85%).
5. No league group/market slice harmed beyond harm limit (log-loss worse
   by >2×SE) without its flag staying in shadow.
6. Owner approval at the named approval point. Then flag → serve for
   that league group × market only; drift monitor (M23) armed with
   automatic rollback on harm-limit breach.

## 9.4 Busy-day free-tier budget (arithmetic from verified/coded caps)

| Resource | Cap | Busy-day design | Degradation when hit |
|---|---|---|---|
| SportyBet gate | 400/day coded, 10-min read gap | Snapshot pages + soon-pages + booking lane reserved; count shown in debug | Lines stale-labelled; price age gate → NO PLAY |
| Bangbet | 1,500/day coded | List 48/day + event reads soonest-first | Other books confirm; wider interval |
| Superbet | 300/day coded | List 24/day + ≤1 event/timer run as coded | As above; sh/fh never from Superbet |
| Gismo | No documented cap (UNVERIFIED) | Cache TTLs respected, timeouts, Retry-After, refusal abort thresholds | History missing → fallback prior + wide interval / NO PLAY |
| Cloudflare Workers | 100k req/day verified free | Background stop 90k coded; serve precomputed; Actions compute | Background sheds first; foreground reserved |
| R2 | 10 GB, 1M A / 10M B per month free, overage priced | MB-scale objects, lifecycle, 70% alarm | Stop shadow strata; keep played-pick evidence |
| GitHub Actions | Public standard runners free/unlimited verified | Replays/fits/shadow judging there; 6 h job limit respected | Split jobs by week/league |
| The Odds API | 500 credits/mo verified free | Slams/1000/500 only; 1 region; h2h+spreads+totals = 3 credits/call; ≤4 calls/week outside Slams, ≤1/day in Slams (≈42/Slam) | Skip supplement; own-book close still judged |
| Open-Meteo | 10k/day, 300k/mo verified free, non-commercial | ≤120 calls/day precompute (§4.12) | MET Norway fallback; else no weather term |
| MET Norway | <20 req/s, CC BY, commercial OK | Cache + expiry respect | No weather term + wider interval |

Never promise a limit will never be hit. Every row has a counter, an
alarm and a degradation that ends in wider uncertainty or NO PLAY —
never a made-up number.

## 9.5 Evidence index (where the current-engine claims come from)

- Live/build/tests: measured 2026-12-31 (§1.1). Live page 930,980 bytes,
  SHA-256 `3f8fc4b38c0f87f5b0f1002a97721e185798433c9ecd4311886a375a0ade5386`
  (measured); local build identical (measured); tests 520/0 (measured
  subset); worker `/health` build `tn-backend-v2.1.0`, store true,
  locked true (measured).
- Markets/candidates/gates/learners/parlay/settlement: `engine/tn-engine.js`,
  `shared/tn-formula.js`, `parts/08-engine/*`, `parts/09-predict/*`,
  `shared/one-rule.js`, `shared/price-rule.js`, `shared/price-receipt.js`,
  `shared/decided.js`, `shared/data-quality.js`, `shared/games-used.js`,
  `shared/edge-lab.js`, `shared/learner-honest.js`, `parts/12-learner/*`,
  `worker/league-trust.js`, `worker/edge-learn.js`, `parts/14-auto-parlay/*`,
  `shared/slip-mix.js`, `shared/slip-book.js`, `worker/results.js`,
  `tools/honest-core.mjs` — file:line detail in the working notes behind
  §1–§2, constants quoted in text.
- Data/worker/tools/jobs: `parts/04-data-sources/*`,
  `parts/05-games-and-lines/*`, `parts/06-form-and-meetings/*`,
  `parts/19-server/*`, `worker/*`, `tools/ratings-*`, `tools/pool-fit.mjs`,
  `tools/backtest-*`, `tools/honest-*`, `tools/season-*`, `tools/lines-*`,
  `tools/shadow-run.js`, `.github/workflows/*` (8 workflows).
- Categories/blocks/config: `parts/16-debug/01-tn-data.js` (13 cats,
  26 tours, `tnLeagueBlock`, `lastN 5 / minGames 4`).
- Owner locked choices: `LOCKED-NOTES.md` #1, #3, #10, #13, #14–#21,
  #40–#47 in particular. Repo operating rules: `AGENTS.md`.
- Free sources: URLs inline in §4; researched 2026-12-31; UNVERIFIED
  items listed §4.14. The Odds API caps/coverage verified on official
  pages §4.0.5; Betfair Basic free tier secondary-verified §4.0.6.

## 9.6 What remains unproven after this file

Live learner states (honest LIVE/TESTING, trust values, paused leagues,
learnt min-edges, device promotions, blend/calibration values); R2
contents and coverage; whether snapshots list shifted half-lines with
prices; whether snapshot prices are bookable at quote time; bookmaker
retirement-rule equivalence; private brain learner behaviour; exact
app league eligibility definition beyond blocks/categories above;
terms/caps of undocumented feeds; Cloudflare/GitHub plan reality beyond
coded assumptions and verified free-tier pages; every placeholder effect
size in §3 until its shadow phase measures it.

*End of file. Next action: owner decisions §8, then Step 1 explained
for approval. Nothing in this file serves by itself.*
