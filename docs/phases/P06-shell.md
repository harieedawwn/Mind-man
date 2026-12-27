Status: CLAIMED 2026-12-27T22:29Z
Needs: none
Touches: src/ui/hud*, src/ui/input*, src/ui/page*, src/ui/style*, src/ui/words*, src/ui/report*, src/ui/screen*, src/ui/dom*, src/ui/settings*, src/ui/pause*, src/ui/icons*, src/ui/start*, src/main.js, src/game.js, src/core/save.js, src/view/view.js, src/view/paint.js, src/view/particles.js, src/view/quality.js, android/**, assets/icon/**, build.mjs, .github/**, test/smoke/**, README.md
Model: Opus 5.6 · medium — first look of everything the player touches, plus platform work
Chain: no
Deploy: yes
Read: docs/spec/shell.md, docs/spec/testing.md, docs/DESIGN.md#look-cel-shading-locked-by-the-user-27-dec-2026, docs/ref/icon-base.jpg

# P06 · Landscape, settings, icons, speed, Android app

## Goal
On a phone: tap the icon, tap the picture, and you are in a full landscape game with thick handsome icons and no needless words, running evenly on a weak phone. Install the APK and it feels like a game, not a web page.

## Fixed
- Everything in shell.md.
- Settings that all work: quality (Low, Medium, High, Auto), frame limit, sound, music, interface volume, vibration, size and side of the controls, aim help, screen shake, reduced flashes, high-contrast warnings, copy bug report, reset. Reachable from pause. Nothing that does nothing.
- Pause (button, Escape, app hidden) freezes everything and resumes with a short countdown.
- `core/save.js` gains `settings` with a version step and its test. Audio reads volumes from there; the player API in `src/audio/player.js` belongs to P07, call what exists.
- Smoke tests: phone landscape, small phone landscape 640x360, desktop.
- Icon: use `docs/ref/icon-final.png` when it exists. Otherwise build it from `icon-base.jpg`: his hood and eyes, strong side light, warm lining glow from below, dark depth behind, readable at 48 px, eyes brightest.
- Drawing is most of the script time per frame (P04's Log: renderer with shadow pass, posing the hero); bring it down, guards included.
- Notes and goal text still speak of the old fixed rooms: use `g.level.rooms[g.room].strong` and `g.value`, as pictures where shell.md asks for it. The mute key is N, the map key M.
- Leave `#minimap` as an empty element, top right, for P05.

## Done when
- [ ] smoke test: first tap asks for fullscreen and landscape; upright phone shows the turn picture, the game stands still and touches do nothing, also when turned mid-job with a finger down; the fullscreen button enters, leaves and shows its state; each setting changes what it says, checked by effect and not by its switch
- [ ] icon sheet at 24, 32 and 64 px; the critic names every tool's act without help; one fix round
- [ ] no visible text on the play screen of a phone, tool buttons and goal included, checked by the smoke test
- [ ] frame-time table for Low, Medium, High at 1, 4 and 6 times slowed processor, before and after
- [ ] Actions builds a signed APK, attached to a fixed release link; it starts in the emulator on CI or is unpacked and checked; what was not tried on a device is said
- [ ] an old save from version 1 opens

## Not now
- home, unboxing and upgrade screens, music, shop release, portrait layout

## Log
