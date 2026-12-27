Status: CLAIMED 2026-12-27T15:41Z
Needs: none
Touches: src/guards/**, src/core/attention.js, src/core/director.js, src/core/combat.js, src/core/senses.js, src/core/mood.js, src/core/snapshot.js, src/dev/overlay.js, test/scenes/guards*, test/scenes/minds*
Model: Opus 5.6 · medium — state machines across modules and the heart of the complaint; raise to high only if stuck
Chain: no
Deploy: yes
Read: docs/spec/guards.md, docs/spec/game.md#removing-a-guard-u-possible-only-with-borrowed-blows, docs/spec/balance.md#targets-m-first-guess-corrected-by-real-play

# P04 · Guards that want something

## Goal
The user said the guards feel like robots and he does not know why. After this phase each one notices, doubts, hunts, gets angry, works with the others and can be fooled, and a watcher can tell their tempers apart with attacks switched off.

## Fixed
- The five layers and the table of characters in guards.md. The Warden's brain is not part of this phase.
- Fairness rules in guards.md: fixed-aim moment always the same length, spacing between blows, no attack from off screen, seeded and replayable.
- Events for all of it exist in `core/events.js` (`notice, spot, lose, mood, signal, felled`): use them. The snapshot of a guard gains `mood`, `look` (angle of attention) and `stance`; nothing else may change its shape.
- Three borrowed blows: stagger, armour broken, out for the job.
- Fix the Ram: his charge must hurt a hero who stands in it. A barrier raised after the aim is fixed stops the Headsman's blow, and stone in the way is what he hits.
- Guards may follow into the next room and return. The room graph comes from `g.level` (`roomAt`, `ways`, `doors`); P05 is changing how levels are built behind that same interface.
- Bodies are the present placeholders. Show attention and mood with what the rig offers: head and chest turn, pace, spacing, lean, stillness. Per-guard posing in `src/actors/` belongs to P03; what you need from it goes to REQUESTS.md.
- The overlay on the dev page shows senses, last known place, mood and the chosen goal with its reason in words.

## Done when
- [ ] the scenes listed under Proof in guards.md pass, each written before the behaviour
- [ ] scene: hero hidden behind a column for 6 s after being seen: the guard goes to where he believed him, not to him
- [ ] scene: two guards never choose the same role; blows stay apart by `gap`
- [ ] 1000 bot jobs without a stuck guard or an unfinished job; replays exact
- [ ] script cost of eight guards under 0.5 ms per tick on CI
- [ ] a 40 second film sheet per guard with attacks off, and one line saying what a viewer would call his temper

## Not now
- new guards or models, the Warden, sounds, balance of numbers beyond playable

## Log
