Status: TODO
Needs: P21
Touches: src/content/rooms/forge/**, src/content/rooms/index.js, src/core/beat.js, src/view/heat.js, src/growth/jobs.js, src/audio/cues.js, test/scenes/forge*
Model: Antigravity · Gemini Neon · high — third place, its rule runs on a clock
Chain: no
Deploy: yes
Read: docs/ANTIGRAVITY.md, docs/spec/game.md, docs/DESIGN.md, docs/spec/sound.md

# P22 · The Forge

## Goal
The third place: works inside a mountain that keep a beat. Whoever hears the beat moves safely, and so do the guards; whoever does not is the hammer's.

## Fixed
- The dress `src/view/dress/forge.js` is approved work: use it. At least 12 rooms and 4 strongrooms of its own, built round molten channels and rows of presses.
- **Its rule: the beat.** Every 3.2 s of game time marked plates turn hot for 0.9 s: they glow through for 1.0 s first (`circle` or `lane` in the danger colour), then hurt whoever stands there, guards too, as a borrowed blow. The beat is heard: three soft strikes and a heavy one, from sounds that are in the game. Focus slows it, Stasis on a plate skips one beat.
- Guards know the beat and step off, unless they were pushed, pulled, tied or are in the middle of a blow. That is the joke of this place.
- Molten metal is a hole for the rules, only it kills a guard who is thrown in: he is out for the job, with one big effect. The hero is thrown back and loses a heart.
- Opens after the Office was left with 300 or more, three times.

## Done when
- [ ] 200 bot jobs in the Forge clean, balance row within the targets
- [ ] scenes: a guard thrown on a hot plate, a guard thrown into metal, the hero thrown into metal
- [ ] one sheet of six rooms from the real page
- [ ] the beat keeps time over a five minute replay

## Not now
- conveyor belts
- a fourth place

## Log
