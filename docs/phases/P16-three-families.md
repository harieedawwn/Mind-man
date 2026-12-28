Status: CLAIMED 2026-12-28T04:56Z
Needs: P11
Touches: src/actors/**, src/view/people.js, src/view/palette.js, src/guards/**, src/core/blueprint.js, src/core/state.js, src/core/snapshot.js, src/core/threat.js, src/content/rooms/**, src/audio/cues.js, src/dev/look.js, lab/guards/**, test/actors/**, test/scenes/families*
Model: Opus 5.6 · medium — first look of all enemies in the game, plus a new Warden
Chain: no
Deploy: yes
Read: docs/DESIGN.md, docs/spec/guards.md, docs/spec/motion.md

# P16 · Three families of guards

## Goal
The user liked all three casts and wants every one of them. The twelve guards of `/lab/guards/` enter the game as three families with a reason to be where they are, and the Warden gets his real shape. The placeholders are gone.

## Fixed
- Order that saves work: put the twelve lab models into the game first, ugly joints and all, and push that. Then the known weak spots. Then the Warden. The critic looks once, at everything together.
- The table under Guards in DESIGN.md: where each family stands, its trait, one family per room. Start from `lab/guards/casts` and the Log of P10; the user saw and liked those, so finish them, do not redesign them.
- `family` is part of a guard's state and snapshot. Jobs, blows, floor warnings and reach are the same in every family; only the shared trait differs. No fourth variable per family.
- Known weak spots first: name plates of Lodestar and Ram vanish when hunting; the thieves' Headsman and Shade look alike; big bodies hang stiff on one bone.
- Finish: weight and edges, moods and gestures as in P09, a part that breaks off at the second blow, the fall, clipcheck within the limits of motion.md. Under 4,000 triangles each, budgets kept.
- **The Warden**: the first thief, whose bag has grown over him; the largest thing in the Vault, one white eye. Shape by the order that worked: idea in a sentence, outlines, model. He keeps the brain and acting of P11 and must look like what the hero could become.
- A plinth at rest among real plinths must be fair: the name plate shows, and it never wakes closer than one step without a sound.
- Each family has its material in sound: stone, iron, cloth and wood, from the recordings already in the game.

## Done when
- [ ] sheet: every guard in calm, hunting, furious, broken and down, from the game camera beside the hero; the Warden beside all of them
- [ ] a `critic` who is not told names the job of each of the twelve at 60 px, and sorts them into three groups; one fix round
- [ ] scenes for the three traits; replays exact; 200 bot jobs clean (CI plays 1000)
- [ ] clipcheck strict for all thirteen
- [ ] a check that no strongroom or common room mixes families

## Not now
- other places, new jobs for guards, the Big Job

## Log
