Status: TODO
Needs: P17
Touches: src/content/rooms/office/**, src/content/rooms/index.js, src/core/alarm.js, src/growth/jobs.js, src/ui/home/stations.js, src/view/beams.js, test/scenes/office*
Model: Antigravity · Gemini Neon · high — second place with a rule of its own
Chain: no
Deploy: yes
Read: docs/ANTIGRAVITY.md, docs/spec/game.md, docs/spec/architecture.md, docs/DESIGN.md

# P21 · The Office

## Goal
The second place opens: a counting house after hours, in the dress that is already made (`?dev&place=office`). It is played differently from the Vault, not only seen differently.

## Fixed
- The dress `src/view/dress/office.js` is approved work: use it. Rooms get at least 12 drawings of their own and 4 strongrooms, in the sign language of `content/rooms/vault/index.js`: cubicles in rows, long corridors with windows, a lift hall, a server room, an open floor round the light well.
- **Its rule: light beams.** Thin red beams between two walls, some still, some sweeping at a steady pace, drawn like a lane 0.12 wide a hand above the floor. Crossing one costs no heart: it calls the nearest guard to that spot and shuts one door for 6 s. A guard crossing one sets it off too, and is looked for by the others. Barrier blocks a beam, Decoy trips it, Swap passes it, Stasis stops the sweep.
- Never a beam across the only way; never two that cannot be passed by walking.
- Opens after 6 jobs that he came home from, or with the Big Job of the Vault when that exists. The map table offers places as their emblems (`PICTURES.office`), only those that are open, no locks with text.
- `draft` goes away for the Office. The Vault stays exactly as it is.

## Done when
- [ ] 200 bot jobs in the Office clean; every beam passable by a walking bot: property test over 200 seeds
- [ ] scenes: beam and each of the four tools, beam and guard
- [ ] one sheet of six rooms from the real page
- [ ] old records open: the place he had last still works

## Not now
- the Big Job of the Office
- new guards

## Log
