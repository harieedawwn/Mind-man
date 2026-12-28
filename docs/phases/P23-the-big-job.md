Status: TODO
Needs: P20
Touches: src/content/rooms/vault/big/**, src/core/bigjob.js, src/guards/warden.js, src/growth/**, src/ui/home/stations.js, src/content/relics/**, test/scenes/bigjob*
Model: Antigravity · Gemini Neon · high — boss, relics and the end of a place
Chain: no
Deploy: yes
Read: docs/ANTIGRAVITY.md, docs/spec/game.md, docs/spec/progression.md, docs/spec/guards.md

# P23 · The Big Job of the Vault

## Goal
The Vault gets its last door. He prepares for it, takes two relics, and faces the Warden at home, in one hand-made building of five rooms with the great chest at the end.

## Fixed
- The Warden of the game is the guardian (he is the first thief, DESIGN.md). In the Big Job he has three stages, one per seal; only his heaviest blow breaks a seal. Stage two he borrows the move of a thief, stage three of two. No new body.
- Two relics per attempt, chosen at the map table, used up whatever happens. All 12 relics do something here worth telling.
- Losing costs the relics and nothing else. Trying again takes under 20 s from the end panel.
- Winning: the great chest, one unboxing of its own out of the existing opening, a trophy that stays in the Hideout, and the next place opens. Emblem: `PICTURES.bigjob`.

## Done when
- [ ] a bot of the skilled kind wins 25 to 45 % with two sensible relics, under 10 % without
- [ ] scenes for the three stages and for each relic
- [ ] the full round from the map table to the trophy in the smoke test

## Not now
- Big Jobs of the other places: same machine, later

## Log
