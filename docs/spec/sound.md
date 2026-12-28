# Sound
The first set was rejected outright. Causes, measured in our own code: every hit was a sine falling in pitch (reads as a small folk drum), metal was a few steady partials (reads as random notes), and playback changed the pitch at random.

## Direction: Quarry (locked by the user, 27 Dec 2026)
Direction A at `lab/sound/`. Stone, brick and concrete, recorded; close and dense, in a short stone room. A hit has a crack, a broad broken body and pieces that land after it; a wind-up is stone heaved loose in separate pulls. New sounds are built the same way in `lab/sound/make.py` (function `quarry`) and measured with `check.py`.
Each guard has one material: Headsman a dragged slab, Ram hooves on gravel, Shade running sand, Lodestar loose pebbles.
The two others heard beside it, timber and ice in a big hall and dry steel and leather, were rejected as low effort: do not borrow from them.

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
- Sources: CC0 recordings first (freesound.org, filter Creative Commons 0; GitHub `zuujis-cc0/opengameart-sound-effect*`, Kenney, `zuujis-cc0/opengameart-kenney-sound-effect`), layered and processed; synthesis only for air, sub and energy. Every file in assets/CREDITS.md.
- The user's `sound-design` skill: its method, scripts and rejections apply. **Ignore the sounds listed there as liked: those are for app interfaces, not for this game.**

## In the game (`src/audio/`)
- `cues.js` is the table: event to sound, or a stated reason for silence. A test fails for an event with neither.
- `mixer.js` decides without a browser: takes, climbs, distance, side, walls, and at most two loud sounds (at or above -18) at once; the higher `rank` stays. `graph.js` plays its orders live and offline. `player.js` is what the page calls: `load, unlock, hear(events, g), ui('press' | 'confirm'), setVolume(bus, 0..1), mute(on)`; buses `master, sfx, ui, music`.
- `make.py` writes `assets/sfx/quarry.mp3` (every take in one file, under 2.5 MB together with the room) and `src/audio/sounds.json`.
- Sounds of home (`home.*` in cues.js) are made by `home()` in `make.py`; `make.py <dir> add` puts only those behind the others in the mp3, without the Kenney pack.
- To judge: `/lab/sound/` plays a recorded job (`record.mjs` makes it) and every cue on a pad. `render.mjs` renders the same job to a file and measures it.

## Music [U]
Do not compose or add any. Only the plumbing: a music bus with its own volume, states `home, sneak, hunted, warden, bigjob, escape, unbox`, crossfades and ducking, silent until files exist in `assets/music/`.
