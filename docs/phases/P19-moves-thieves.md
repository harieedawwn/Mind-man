Status: TODO
Needs: P17
Touches: src/guards/moves/{trade,scatter,snatch,copies}.js, test/scenes/moves/stayed*
Model: Antigravity · Gemini Neon · high — steals from the bag, trades places
Chain: no
Deploy: yes
Read: docs/ANTIGRAVITY.md, docs/spec/moves.md, docs/spec/progression.md

# P19 · The moves of the Thieves

## Goal
The thieves who come when he is greedy fight with his own tricks: trade places, throw loot, steal from his back, run in three directions.

## Fixed
- The table of docs/spec/moves.md.
- The Magpie never takes the prize or an insured chest, and what he took can always be won back in the same job.
- Coins of the Sack count as carried value and are lost with everything else at death.

## Done when
- [ ] scenes in `test/scenes/moves/` for each move: hurts where the floor says, does not where it does not, breaks a friend, meets Barrier, Swap, Stasis, Decoy
- [ ] `npm run bots 200` clean, replays exact
- [ ] one sheet of the real page: lock and blow of each move, checked against docs/ANTIGRAVITY.md
- [ ] a scene: the Magpie takes a chest, is hit, the chest lies there and can be taken again

## Not now
- new thieves

## Log
