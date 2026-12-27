# Sound
The first set was rejected outright. Causes, measured in our own code: every hit was a sine falling in pitch (reads as a small folk drum), metal was a few steady partials (reads as random notes), and playback changed the pitch at random.

## Banned
- folk drums, small old drums, hollow woodblock, tom-like thuds with a sliding tone
- arcade and 8-bit, sweeping waveforms, stock riser plus boom, old bell chimes, meme and cartoon sounds
- **random pitch on repeated sounds.** Repeats differ by take (other recording, other layer, other timing), never by a random note
- pitched material that rings by accident. If something has a note it is chosen, in one key for the whole game
- synthetic-only hits. Real recorded material is the body of every impact

## Wanted
- Repeats that mean progress **climb on purpose**: consecutive tricks, stacked chests, merge steps. A break resets it.
- Weight: a sound has a front, a body, a room and an end. Silence before the big one.
- Sound carries information: wind-up, commit, danger behind you, threat level. Playable with eyes elsewhere.
- Sources: CC0 recordings first (GitHub `zuujis-cc0/opengameart-sound-effect*`, Kenney, `zuujis-cc0/opengameart-kenney-sound-effect`), layered and processed; synthesis only for air, sub and energy. Every file in assets/CREDITS.md.
- The user's `sound-design` skill: its method, scripts and rejections apply. **Ignore the sounds listed there as liked: those are for app interfaces, not for this game.**

## Music [U]
Do not compose or add any. Only the plumbing: a music bus with its own volume, states `home, sneak, hunted, warden, bigjob, escape, unbox`, crossfades and ducking, silent until files exist in `assets/music/`.
