Status: CLAIMED 2026-12-28T01:45Z
Needs: none
Touches: src/core/threat.js, src/core/step.js, src/core/rooms.js, src/core/attention.js, src/core/director.js, src/core/blueprint.js, src/core/snapshot.js, src/content/rooms/**, src/content/tuning.js, src/guards/**, src/view/camera.js, src/view/effects/**, src/view/world.js, src/audio/cues.js, test/scenes/threat*, test/scenes/warden*, test/scenes/rooms*
Model: Opus 5.6 · medium — pacing of the whole job and its one big scene
Chain: no
Deploy: yes
Read: docs/spec/game.md#threat-u-bag-makes-them-angrier-then-a-strong-one-steps-out-then-more-come, docs/spec/guards.md, docs/spec/contracts.md, docs/BALANCE-LOG.md

# P11 · Greed wakes the place

## Goal
The more he carries, the more the place turns against him, and at some point somebody steps out who is better than all of them. The user imagined it as cinematic: first one strong opponent face to face, then more of them. Greed must be the most exciting choice in the game.

## Fixed
- Threat 0 to 5 from the value carried, as in game.md. It is felt in guards, light and sound; no number. `g.threat` as in contracts.md.
- **The Warden.** Entrance of about 2.5 s that belongs to him: play stands still or nearly, camera shows both, lights lean, the others step back and watch. Then a duel. He wants the bag, not a kill: his blows may knock a chest loose. He copies the last tool trick used on him, respects a good one, and can only be hurt by borrowed blows, his own thrown back included. Outrunning him to the gate is a real way out. The entrance is skipped by a tap from the second time on, and shorter.
- After him, pairs that cover each other; at 5 the way back closes in, but never fully.
- Greed brings "the thieves who stayed" (DESIGN.md, Guards): the Warden is the first of them, the pairs after him are theirs. P16 gives them their shapes.
- He is a placeholder in shape (a guard scaled and coloured). His acting goes into motion files that survive a new model.
- Three kinds of chest on the floor with their own shape, as in contracts.md and progression.md: crate at once, strongbox and reliquary need him to stand still beside them for a moment (start with 0.7 s). Reliquaries stand in strongrooms.
- P08's proposal is accepted: the target for common rooms is 10 to 15 s.

## Done when
- [ ] scenes: each level changes what it says; entrance cannot trap, hurt or be fallen into by a tool; retry and pause during it; chest knocked loose can be taken again
- [ ] `npm run balance`: greedy against usual close to the target for the good player, first job of a careful player under 90%; what is still missed, with the reason
- [ ] film sheet of the entrance and of one duel; a `critic` pass; one fix round
- [ ] 1000 bot jobs clean, replays exact, budgets kept

## Not now
- the Big Job and its bosses, guard models, what is inside the chests

## Log
