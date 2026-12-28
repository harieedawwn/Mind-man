Status: CLAIMED 2026-12-28T06:09Z
Needs: P11, P12, P13, P14, P16
Touches: src/**, test/**, tools/**, docs/BALANCE-LOG.md
Model: Opus 5.6 · low — cross-module judgement by fresh eyes; must not be a session that built any of it
Chain: no
Deploy: yes
Read: docs/spec/balance.md, docs/spec/testing.md, docs/spec/contracts.md

# P15 · The loop as one game: balance and tester pass

## Goal
Job, home, unboxing, spending, next job: one game that pulls into another round and stays fair for the first hour.

## Fixed
- As P08: first measure, then one change at a time with its line in `docs/BALANCE-LOG.md`; then the hostile list, only what is new since P08: the seams between job and home, saves in the middle of everything, and replays with loadouts. Report gaps, wrong or lost data, missing edge cases; skip style; fix, each beginning with a failing test.
- Join the economy run and the job bots: bots that spend what they earn, 50 jobs in a row.
- Known: the first job is still got out of 98 times in 100 by careful bots (wanted 60 to 70); being greedy pays a good player 0.5 to 1.1 times, wanted a little over 1.
- The user's "Played jobs" in `docs/INBOX.md`, if there are any, weigh more than bots.

## Done when
- [ ] both tables printed, targets met or the reason written
- [ ] every item of the hostile list has a line: tried how, result
- [ ] 10 careers of 30 jobs with growth clean, replays exact (CI plays 1000 single jobs)
- [ ] at most eight questions of taste for the user, each with a link to the moment

## Not now
- new content

## Log
