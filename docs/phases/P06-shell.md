Status: PARTIAL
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
- [x] smoke test: first tap asks for fullscreen and landscape; upright phone shows the turn picture, the game stands still and touches do nothing, also when turned mid-job with a finger down; the fullscreen button enters, leaves and shows its state; each setting changes what it says, checked by effect and not by its switch
- [ ] icon sheet at 24, 32 and 64 px; the critic names every tool's act without help; one fix round
- [x] no visible text on the play screen of a phone, tool buttons and goal included, checked by the smoke test
- [x] frame-time table for Low, Medium, High at 1, 4 and 6 times slowed processor, before and after
- [x] Actions builds a signed APK, attached to a fixed release link; it starts in the emulator on CI or is unpacked and checked; what was not tried on a device is said
- [x] an old save from version 1 opens

## Not now
- home, unboxing and upgrade screens, music, shop release, portrait layout

## Log
Landscape shell, settings, drawn icons, three quality levels and the Android app. Pictures: `P06-screens.jpg`, `P06-icons.jpg`.

**Games followed**: Crossy Road (tap on the living scene to play), Subway Surfers (countdown after pause), Brawl Stars and Hades (solid ability icons, a ring for the charge), Dead Cells on phones (size and side of the buttons).

**Where things are**: `ui/start.js` title and measuring, `ui/pause.js` every reason to stand still, `ui/screen.js` sharpness and frame pacing, `ui/screen-full.js`, `ui/settings.js`, `ui/icons.js` (tools keep theirs in `src/tools`), `view/quality.js` the levels, `src/lookback.js`, `android/`, `test/smoke/shell.js`, `test/smoke/speed.js`, `tools/make-icons.mjs`.

**Frame times**, ms of script and draw submission, `speed.js` alone on this uneven cloud machine (median / 95%). "Before" is `main` at the start of P06; Low, Medium, High the same rules with this phase.
| processor | before, two runs | Low | Medium | High |
|---|---|---|---|---|
| 1x | 1.6 / 2.1, 1.9 / 2.6 | 1.2 / 1.5 | 1.3 / 1.5 | 1.5 / 2.1 |
| 4x | 7.4 / 9.4, 8.2 / 10.7 | 6.0 / 8.0 | 6.9 / 10.3 | 6.8 / 8.6 |
| 6x | 11.0 / 13.8, 14.0 / 19.2 | 9.0 / 11.3 | 9.4 / 12.6 | 10.9 / 15.3 |

With P09's guards merged: without P06 2.2 / 3.0, 10.3 / 13.6, 15.5 / 20.6; Low 1.4 / 1.9, 6.5 / 9.4, 12.3 / 17.0. Medium and High were not measured cleanly after that merge. CI fails when Low at 4x has 95% above 20 ms.
What helped: guards who are not drawn leave the scene (three.js worked out all their bones), one depth material per kind of mesh, the page is written only when a value changes, the map 20 times a second, no shadow pass at Low.

**Icons, read blind by three fresh critics**: Focus and Anchor (after a redraw) named, the seal picture and the turn picture named. Swap was named by two of three, never surely; Barrier is read as "bounces off a wall". So that item stays open, the look is the user's to judge.

**Chosen or assumed**
- Fullscreen by itself only on touch; on a desktop by the button. Leaving it by a gesture pauses.
- A screen of 90 Hz draws 90 when the level says 60 (45 would be worse); the player's own limit is strict.
- At 640 x 360 the settings scroll.
- The bag shows how full it is, no number; the sum is on the end panel. Guard names and tool names no longer appear in play (tools are never "obtained" yet).
- "Reset" resets the settings, not the best result. Red marks on the seal pictures are the ones on the stones.
- The icon was drawn anew as vectors after `icon-base.jpg`; there is no `icon-final.png`.
- Edits outside Touches: icons in `src/tools/*`, small ones in `src/actors` (matrices, rounds of the cloth), `view/{camera,people,setpieces,palette,effects/index}.js`, `scripts/check.sh`.

**Not tried**: any real phone. That covers 90/120 Hz, vibration, fullscreen in real Chrome, how warm it gets, and the measuring on a real device.

**CI on 06a9cab**: all green. Low at 4x: 7.0 median, 15.9 at 95%. Emulator (Android 14): installs, starts, plays, pauses after Home, asks on Back, keeps the save after installing over itself.

**PARTIAL, one step left**: the icons of Barrier and Swap. The user looks at them in the game and says whether they are clear, or a small redraw follows (`src/tools/barrier.js`, `swap.js`). Nothing else is open.

### Friction
- P07 and P09 landed while this was finishing: two rounds of conflicts, in main.js, people.js, view.js.
- The settings test read `gain.value`; Chrome does not move it on a silent bus, and CI has no sound device at all. It now records what the page asks for.
- The emulator failed once because Android lays "Viewing full screen" over the first start.
- Measuring beside other work gives nonsense (Medium once showed 45 ms); `speed.js` must run alone.
- Barrier and Anchor were drawn three times. An act in 24 px wants two shapes, not three.
- Effort: reading 20%, building 50%, testing 30%.

### Report
Đã làm: vỏ màn hình ngang, cài đặt, icon, 3 mức hình, app Android. Đã kiểm tra: CI xanh, máy ảo Android 14. Chưa thử được: điện thoại thật. Cậu cần làm: cài APK chơi thử, xem icon Barrier và Swap có dễ hiểu không. Tiếp theo: xem `phase.py next`.
