Status: CLAIMED 2026-12-27T22:29Z
Needs: none
Touches: src/audio/**, assets/sfx/**, assets/CREDITS.md, lab/sound/**, test/unit/audio*
Model: Opus 5.6 · low — direction and samples exist; wiring plus missing events, judged by one ear
Chain: no
Deploy: yes
Read: docs/spec/sound.md, lab/sound/VERDICT.md, src/core/events.js

# P07 · The Quarry in the game

## Goal
The silent game sounds like the page the user approved: stone, weight, pieces landing late. With eyes half closed one still knows who is winding up, where, and when the aim is fixed.

## Fixed
- Direction A only. Every event in `core/events.js` gets its cue or a deliberate silence with a reason, including the new ones (`notice, spot, lose, mood, signal, felled, room, shut`) that P04 and P05 are about to send. Each guard is told apart by ear.
- Priorities: at most two loud things at once; danger to the hero wins; distance, side, and walls dull the sound. Climbs on purpose for tricks and chests in a row, reset by a blow.
- Slow time as on the page. Music states wired and silent.
- Sound loads after the first picture and never delays the start; total under 2.5 MB; no decoding during a fight.
- Volumes come through functions the settings can call: `setVolume(bus, 0..1)`, `mute`.

## Done when
- [ ] a recorded job (replay code) rendered to a sound file: levels, no clipping, at most two loud sounds together, table in the Log
- [ ] a test proves each event has a cue or a stated silence
- [ ] `lab/sound/` plays that same job with sound for the user to judge, with the copy-verdict button
- [ ] CREDITS.md names every file and drops the two fonts no longer used

## Not now
- music, interface clicks beyond one press and one confirm, new directions

## Log
