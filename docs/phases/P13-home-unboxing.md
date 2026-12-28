Status: CLAIMED 2026-12-28T04:56Z
Needs: P12
Touches: src/ui/home/**, src/ui/unbox/**, src/view/home/**, src/main.js, src/game.js, src/ui/words.js, src/ui/page*, src/ui/style*, src/ui/icons*, src/audio/cues.js, assets/sfx/**, test/smoke/**
Model: Opus 5.6 · medium — first look of the most rewarding minute of the game
Chain: no
Deploy: yes
Read: docs/spec/progression.md, docs/spec/contracts.md, docs/spec/shell.md, docs/DESIGN.md#the-hero-approved-by-the-user-docsrefherojpg, docs/spec/sound.md

# P13 · Home, and the moment the lid opens

## Goal
He comes home, drops the bag, and the player leans forward. Opening a chest is the best ten seconds of the evening; spending what came out is quick, clear and changes the room he lives in.

## Fixed
- What it is, decided by the manager: **the Hideout**, his den in the cellar behind the vault wall, one room that starts nearly bare (a mattress, one bench, one candle) and fills with what he buys and what he keeps. The user asked for exactly this: a place to unbox, money, and things that make him stronger. All three must be found within the first minute after the first job.
- The unboxing bench stands in the middle and is what the camera shows first when he brings chests. Money is always in sight here, and the next thing he can afford glows a little.
- Order that saves work: the whole round with plain boxes first (job, chests, keep, buy, next job), pushed; then the opening; then the room.
- Every picture you add (stations, relics, coin) follows "Tool pictures" in DESIGN.md and comes from `tools/tool-art.py`. The user has rejected scenes and plain app signs.
- The bag of a rescue job is not seen in the job; it is on the bench when he gets out. Jobs asked for in the dark or with a patrol change work now (`job.conditions`).
- Home is a small real room in the game's look with him in it, not a menu with cards. Stations are things in the room: bench, tool wall, merge table, map table, shelf, wardrobe, ledger. Tap one, the camera goes there. What is bought is seen in the room for good.
- **Unboxing**: chests set on the bench with their weight; he works the lock, a different one per kind; rarity is told by light at the edge, the length of the sound and how the lid moves, before anything is seen; three things rise; one is kept, two become coin that is counted by ear. Tap to hurry, hold to open many. No slot machine, no confetti, no flashing.
- Choosing tools, gear and place takes at most three taps from the door; "same again" is one tap. From death to a new job under 2 seconds.
- Dying: what was lost is shown once, honestly, without mocking.
- Words only for names and one-line effects; everything else pictures. Phone landscape first, thumb reach, 44 px.
- Uses `src/growth/` only through its functions. Sounds in the manner of the Quarry, made from recordings.

## Done when
- [ ] smoke test (one screen while working, CI has three): job, home, open three kinds, keep, merge, buy, equip, next job; page closed in the middle and opened again
- [ ] film sheet of the three openings and of home at the start, after 10 and after 40 purchases; a `critic` pass; one fix round
- [ ] a new player reaches the second job without reading more than ten words
- [ ] budgets kept; home is ready within 0.5 s after a job

## Not now
- more than six stations at the start: later ones appear when they are bought
- the Big Job, new places, music

## Log
