Status: DONE
Needs: P12
Touches: src/ui/home/**, src/ui/unbox/**, src/view/home/**, src/main.js, src/game.js, src/ui/words.js, src/ui/page*, src/ui/style*, src/ui/icons*, src/audio/cues.js, assets/sfx/**, test/smoke/**
Model: Opus 5.6 · medium — first look of the most rewarding minute of the game
Chain: no
Deploy: yes
Read: docs/spec/progression.md, docs/spec/contracts.md, docs/spec/shell.md, docs/DESIGN.md#the-hero-approved-by-the-user-docsrefherojpg, docs/spec/sound.md

# P13 · Home, and the moment the lid opens

## Goal
He comes home, drops the bag, and the player leans forward. Opening a chest is the best ten seconds of the evening; spending what came out is quick, clear and changes the room he lives in.

## Fixed
- What it is, decided by the manager: **the Hideout**, his den in the cellar behind the vault wall, one room that starts nearly bare (a mattress, one bench, one candle) and fills with what he buys and what he keeps. The user asked for exactly this: a place to unbox, money, and things that make him stronger. All three must be found within the first minute after the first job.
- The unboxing bench stands in the middle and is what the camera shows first when he brings chests. Money is always in sight here, and the next thing he can afford glows a little.
- Order that saves work: the whole round with plain boxes first (job, chests, keep, buy, next job), pushed; then the opening; then the room.
- Every picture you add (stations, relics, coin) follows "Tool pictures" in DESIGN.md and comes from `tools/tool-art.py`. The user has rejected scenes and plain app signs.
- The bag of a rescue job is not seen in the job; it is on the bench when he gets out. Jobs asked for in the dark or with a patrol change work now (`job.conditions`).
- Home is a small real room in the game's look with him in it, not a menu with cards. Stations are things in the room: bench, tool wall, merge table, map table, shelf, wardrobe, ledger. Tap one, the camera goes there. What is bought is seen in the room for good.
- **Unboxing**: chests set on the bench with their weight; he works the lock, a different one per kind; rarity is told by light at the edge, the length of the sound and how the lid moves, before anything is seen; three things rise; one is kept, two become coin that is counted by ear. Tap to hurry, hold to open many. No slot machine, no confetti, no flashing.
- Choosing tools, gear and place takes at most three taps from the door; "same again" is one tap. From death to a new job under 2 seconds.
- Dying: what was lost is shown once, honestly, without mocking.
- Words only for names and one-line effects; everything else pictures. Phone landscape first, thumb reach, 44 px.
- Uses `src/growth/` only through its functions. Sounds in the manner of the Quarry, made from recordings.

## Done when
- [x] smoke test (one screen while working, CI has three): job, home, open three kinds, keep, merge, buy, equip, next job; page closed in the middle and opened again
- [x] film sheet of the three openings and of home at the start, after 10 and after 40 purchases; a `critic` pass; one fix round
- [x] a new player reaches the second job without reading more than ten words
- [x] budgets kept; home is ready within 0.5 s after a job

## Not now
- more than six stations at the start: later ones appear when they are bought
- the Big Job, new places, music

## Log
![home and openings](P13-home.jpg)
- New: `src/evening.js` (what he owns, end of a job, next job), `src/view/home/**`, `src/ui/home/**`, `src/ui/unbox/**`, `src/ui/art/*` (coin, chests, den, door from `tool-art.py`), 20 sounds from 11 more CC0 recordings, `test/smoke/home.js`, `test/unit/home.test.js`.
- Models the look follows: the rooms of Hades and Moonlighter that fill with what is bought; the chests of The Wind Waker, where light comes before the thing, and the one-of-three of Slay the Spire.
- Wiring outside Touches: `view/view.js` (builds, sizes and warms the den), `audio/player.js` (`say`), `audio/mixer.js` (a cue may have a rate), `growth/shelves.js` + `content/change-art.js` (`pictureOf`: changes had only their tool's picture), `lab/sound/make.py`, `test/smoke/{run,page,shell}.js`.
- Changed on purpose: dying ends the job. The old "try again" in the same room is gone from the page (the rule stays for replays and tests), because growth settles a lost bag once.
- Measured: home 15 to 28 ms after a job; from the end panel into the next building under 1 s in software rendering; 38 draw calls at the start; the full room with six chests waiting was 170, over the budget, and is now 59 (waiting chests are frozen into two meshes).
- Critic: one pass. Fixed: door button steps back until the chests are open, prices read "+22", only the next purchase is marked, sheets shrink to their content, poor crate duller, rugs plum instead of red, medals leave the wall during an opening. Not followed: gear stays teal, it is his clothing colour.
- Assumed: a chosen condition stays chosen for "same again"; a grudge is for one job; the ghost and the price show the cheapest step he can pay.
- Not tested: a real phone, real ears (sounds were measured, not heard), a real new player. "Fewer than ten words" is checked by a machine that presses only what is ringed or gold and reads nothing (`noReading` in the smoke test: bench, chest, keep, chest, keep, buy, buy, door), not by a person.

### Friction
- Longest: reading. View, growth, UI and audio had to be known before the first line; about 35 % reading, 45 % building, 20 % testing.
- `make.py` could only rebuild everything and needs a GitHub repo this session may not reach (403), so the `add` way was written.
- Contracts say every entry has an icon of its own; tool changes only borrowed their tool's.
- The smoke tests assumed the page starts in a random building; the shell test now asks for one with a strongroom.
- `npm run fmt` prints every file name: 300 lines each time. `prettier --log-level warn` would be better there.
- A shell `rm` with a variable path was refused once by the safety check and rewritten; nothing was lost.

- After the push: CI was red. The round took too long on desktop without a graphics card (its test now draws coarsely), and bot job 811 called the Warden stuck: he was struck during his own entrance, 1.7 s in which everybody stands still. `test/bots/watch.js` no longer counts that time.

### Report
Đã làm: vòng chơi trọn vẹn có nhà; mở ba loại rương; phòng đầy dần theo 30 món mua; ghép, mặc đồ, bàn bản đồ, sổ; 20 âm thanh mới từ bản thu thật.
Đã kiểm tra: smoke cả vòng trên ba cỡ màn hình, đóng trang giữa chừng, một lượt chơi không đọc chữ, ngân sách vẽ.
Chưa thử: điện thoại thật, tai người, người chơi mới thật.
