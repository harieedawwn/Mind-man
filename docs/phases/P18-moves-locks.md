Status: TODO
Needs: P17
Touches: src/guards/moves/{slam,shackle,boomerang,snare}.js, test/scenes/moves/locks*
Model: Antigravity · Gemini Neon · high — four attacks with physics between bodies
Chain: no
Deploy: yes
Read: docs/ANTIGRAVITY.md, docs/spec/moves.md

# P18 · The moves of the Locks

## Goal
In strongrooms every guard does something else: a door that slams twice, a hook that hauls whoever it meets, keys that come back, traps.

## Fixed
- The table of docs/spec/moves.md.
- They stay behind their door (families.js); hook and keys stop at the door line too.
- Seals must still be breakable in every strongroom whatever four stand there: at least one of Door, Padlock or Ring of Keys can crack a stone, and the plan of a room guarantees one. A property test over 200 seeds.

## Done when
- [ ] scenes in `test/scenes/moves/` for each move: hurts where the floor says, does not where it does not, breaks a friend, meets Barrier, Swap, Stasis, Decoy
- [ ] `npm run bots 200` clean, replays exact
- [ ] one sheet of the real page: lock and blow of each move, checked against docs/ANTIGRAVITY.md
- [ ] the property test about seals

## Not now
- who stands where in common rooms: P20

## Log
