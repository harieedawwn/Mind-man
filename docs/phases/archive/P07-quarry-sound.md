Status: DONE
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
- [x] a recorded job (replay code) rendered to a sound file: levels, no clipping, at most two loud sounds together, table in the Log
- [x] a test proves each event has a cue or a stated silence
- [x] `lab/sound/` plays that same job with sound for the user to judge, with the copy-verdict button
- [x] CREDITS.md names every file and drops the two fonts no longer used

## Not now
- music, interface clicks beyond one press and one confirm, new directions

## Log
**Changed.** `src/audio/` is now `cues.js` (table), `mixer.js` (what gives way, no browser), `graph.js` (Web Audio, live and offline), `music.js`, `player.js`. 57 sounds in one file, all from the recordings direction A already used. B and C, their files and their code are gone from `lab/sound/`. Wiring: `src/main.js` (one `audio.hear(events, g)` per frame, `audio.load` after the first picture, press and confirm), `src/dev/index.js` (one message), `build.mjs` (bundles `lab/*/page.js`), `docs/spec/sound.md`.

**Measured.** Bot job 71 rendered by `lab/sound/render.mjs`:

| what | value |
|---|---|
| length, sounds played | 110.5 s, 499 |
| sample peak, true peak | 0.959, -0.3 dBFS (soft ceiling at 0.96) |
| integrated loudness, range | -21.5 LUFS, 7.4 LU |
| seconds with 0 / 1 / 2 / 3+ loud sounds | 100.6 / 9.5 / 0.5 / 0 |
| most voices at once | 6 |
| files | 1.47 MB |

"Loud" is a sound at -18 or more (K-weighted, loudest 100 ms) after distance, during its body. In the built game with that replay: no sound before the first touch, 45 in 20 s of play, two decodes, both after the loading words were gone. With the sound files missing the game runs on, silent.

**Silent on purpose**, with the reason in `cues.js`: `room`; `mood` calm, curious, hunting (notice, spot and lose say those). Furious and shaken have a sound per guard.

**Assumed.** A row of chests ends after 15 s without one, a row of tricks after 25 s, both at a blow. Broken seals count as tricks. The Shade's `commit` is heard under the hero's feet, because its event carries the place where it sank, not where it will strike. Opened from disk (`file://`) the page is silent: a browser may not fetch there. Music states `warden, bigjob, unbox` have no moment in the rules yet. The page plays stored events, not the replay code, so later rule changes do not break it.

**Not tested.** Nobody has listened: I measure, I do not hear. Not run on a real phone.

**For others.** P06: settings call `audio.setVolume(bus, 0..1)` and `audio.mute(on)`; `audio.volume` is gone. Bot job 30 sends `shut` 24 times in 145 s; the sound waits 4 s between two, but the rule in `core/rooms.js` deserves a look (P08).

### Friction
- Longest: naming and layering 45 new sounds blind; numbers catch ringing and thin sounds, not bad taste.
- `hoof` and `crash` carry no guard id, so a charge is matched by direction. An `id` there, and `tx, ty` on `commit`, would be simpler.
- One large command that also listed `dist/` was refused by the settings, and the files in it had to be written again.
- Effort: about 25% reading, 60% building, 15% testing.

### Báo cáo
Đã làm: game có tiếng Mỏ đá, 57 tiếng; mỗi lính một chất liệu; trang `/lab/sound/` phát một ván thật và có nút chép nhận xét. Đã kiểm tra: test, `scripts/check.sh`, một ván dựng ra file (bảng ở trên), bản build có và không có file tiếng. Chưa thử: chưa ai nghe, chưa chạy trên điện thoại thật. Cậu cần làm: nghe trang đó rồi dán nhận xét. Tiếp theo: chờ P06 và P09, rồi P08.
