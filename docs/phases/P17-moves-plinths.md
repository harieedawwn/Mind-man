Status: CLAIMED 2026-12-28T16:31Z
Needs: none
Touches: src/guards/moves/{topple,hurl,creep}.js, src/core/things.js, src/core/state.js, src/core/step.js, src/core/snapshot.js, src/core/hash.js, src/core/move.js, src/core/senses.js, test/scenes/moves/plinths*, test/bots/people.js
Model: Antigravity · Gemini Neon · high — the base that P18 and P19 stand on
Chain: no
Deploy: yes
Read: docs/ANTIGRAVITY.md, docs/spec/moves.md, docs/spec/guards.md

# P17 · Things in the air, and the moves of the Plinths

## Goal
Three more guards get a blow nobody else has: the Pillar falls and becomes a wall, the Bracket throws the floor, the Herm moves only when you look away. With them comes the small machine for everything that flies or lies about.

## Fixed
- The table and notes of docs/spec/moves.md. `quake.js` is the pattern.
- `core/things.js` owns `g.things`; one function answers "is there temporary stone here" for `blockedBy`, `reach` and `sight`, so barriers, a lying Pillar and slabs behave alike.
- Performance: 8 guards and 40 things under half a millisecond per tick.
- Bots learn to read `fan`, `band` and `many`, or balance says nothing afterwards.

## Done when
- [ ] scenes in `test/scenes/moves/` for each move: hurts where the floor says, does not where it does not, breaks a friend, meets Barrier, Swap, Stasis, Decoy
- [ ] `npm run bots 200` clean, replays exact
- [ ] one sheet of the real page: lock and blow of each move, checked against docs/ANTIGRAVITY.md
- [ ] a scene in which a charge ends at a lying Pillar, and one in which a slab saves the hero from a lane

## Not now
- moves of the other families
- new poses

## Log
