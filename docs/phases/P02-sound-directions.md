Status: CLAIMED 2026-12-27T14:55Z
Needs: none
Touches: lab/sound/**, assets/CREDITS.md
Model: Opus 5.6 · medium — pure taste, and the user will talk with this session
Chain: no
Deploy: yes
Read: docs/spec/sound.md, docs/spec/game.md, docs/spec/guards.md#order-not-noise-u-random-must-be-orderly

# P02 · Three sound directions worth choosing between

## Goal
The user opens one page on his phone, hears the same fight in three different sound worlds and knows which one is this game. The last attempt was rejected as terrible, so aim for the level of a released action game. You have a free hand; he will discuss taste with you in this session afterwards.

## Fixed
- Three directions that differ in **source material, space and density**, not in filters. For each, name a shipped game whose sound works that way and say in two lines what you learned from it. No direction chosen because it is easy to make.
- Everything in sound.md under Banned and Wanted. Recorded material is the body of every impact.
- Ten events per direction: hero's steps with a full bag; Headsman wind-up, fixed aim, blow running through stone; Ram's charge and crash; seal breaking; Shade sinking and bursting out; guard hit by a friend; chest picked up (three in a row, climbing on purpose); hero hurt; slow time in and out; lock and lid of an unboxing.
- **Heard in context**: a 25 second scripted fight, drawn simply (dots and lanes are fine) or captured from the game, playing the events in time with overlaps, distance and position. A switch changes direction without stopping. Then pads for single events, each with at least four takes for the frequent ones.
- One HTML page at `lab/sound/index.html` with its audio beside it; the build copies `lab/` to the site. Works on iPhone in silent mode and Android. Like / not / note per event and direction, and one button that copies the verdict as text.
- Do not touch `src/`. P01 is rebuilding it at the same time.

## Done when
- [ ] the page plays all three on phone and desktop, no gaps or clicks, first sound within 100 ms of a tap after loading
- [ ] measured: loudness matched between directions, no accidental ringing note, no clipping, no impact whose body is a gliding sine; table in the Log
- [ ] each direction under 1.5 MB; every recording has source and licence in assets/CREDITS.md, CC0 or CC-BY only
- [ ] a self-critique before showing: for each direction the two weakest sounds, redone once
- [ ] the user's verdict text is saved in `lab/sound/VERDICT.md` when he gives it

## Not now
- putting sounds into the game, music, interface clicks

## Log
