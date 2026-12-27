Status: CLAIMED 2026-12-27T23:44Z
Needs: P03, P04, P05, P06, P07, P09
Touches: src/**, test/**, tools/**, docs/BALANCE-LOG.md
Model: Opus 5.6 · medium — cross-module judgement by fresh eyes; must not be a session that built any of it
Chain: no
Deploy: yes
Read: docs/spec/balance.md, docs/spec/testing.md

# P08 · Balance, then a tester pass

## Goal
The parts of this wave work as one game that is fair, tense and worth another try. Problems are found here, not by the user.

## Fixed
- Known at the start: with P04 the guards kill bots about twice as often (244 of 1000 jobs, before 113); common rooms take bots 7 s against a target of 15 to 30.
- Later numbers: 263 deaths in 1000 jobs after P09. Moods are part of balance: a broken seal makes the Headsman furious, which may be too much.
- To look at first: a strongroom that shut 24 times in 145 s (bot job 30, `core/rooms.js`); the way a guard falls beside a wall and the sounds for `column` and the second break (REQUESTS.md). Finish them and delete the requests.
- First the machine for balance as in balance.md (skilled bots, one table), then the numbers, one change at a time with its line in `docs/BALANCE-LOG.md`.
- Then the tester pass: the hostile list in testing.md, the seams between P03 to P07, a full job at each quality level. Report only gaps against the specs, missing edge cases, and wrong or lost data, each with its replay code or output. Skip style. Then fix them, each beginning with a failing scene.

## Done when
- [ ] `npm run balance` prints targets beside measured numbers; every target met, or the reason written
- [ ] every item of the hostile list has a line: tried how, result
- [ ] 5000 bot jobs clean, replays exact
- [ ] a list for the user: at most eight questions of taste, each with a link that opens the exact moment

## Not now
- chests economy, new content

## Log
