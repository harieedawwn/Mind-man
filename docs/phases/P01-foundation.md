Status: DONE
Needs: none
Touches: src/**, test/**, tools/**, scripts/**, build.mjs, package.json, package-lock.json, .github/**, README.md, docs/CODEMAP.md
Model: Opus 5.6 · medium — decides the shape every later session works in; mistakes here are paid many times
Chain: no
Deploy: yes
Read: docs/spec/architecture.md, docs/spec/testing.md, docs/spec/motion.md#no-clipping-in-three-separate-guarantees, docs/DESIGN.md#look-cel-shading-locked-by-the-user-27-dec-2026

# P01 · Foundation for parallel work

## Goal
The game plays as it does today, in the cel look only, but on a base where several sessions can work at once without meeting, any bug can be replayed from a code, and the user has a page to try everything. The next wave starts on this: guards' brains, hero and motion, rooms and minimap, each in its own folder.

## Fixed
- Layout, import direction, registries, events and determinism as in architecture.md. Split the present dense files; keep behaviour and `TUNE` values. The strengths to preserve: cel shading, contour, stepped torch light, attack effects, baked light, warm-up during loading.
- Remove the Dark, Pixel and Concrete looks and everything only they use. Rename "ink" to "cel".
- `core/move.js` and `placeSafe` are the only writers of positions.
- Replay code: seed plus inputs, short enough to paste in a chat for a two-minute job. Works from bots, from the game's "Copy bug report", and in `?dev&replay=`.
- Dev page (`?dev`, phone and desktop, never in the way of normal play): jump to any room; spawn or remove any guard; no damage, endless Focus, no cooldowns; speed 0 to 2; show bodies, attack shapes, senses and paths; list of effects and of sound cues with play buttons; look at any character with any clip; copy bug report. Lists come from the registries, so later content shows up by itself. Plain, legible, no decoration.
- The rejected sounds stay out: keep the audio player, buses and event-to-cue table, with silence where a sound is missing. Empty music bus and states as in sound.md.
- Drop anything in architecture.md that turns out to cost more than it gives, and say so in the Log.

## Done when
- [x] `scripts/check.sh` passes in under 40 s and includes import rules, position-writer rule, budgets, scenes and 40 bot jobs with five bot characters
- [x] CI runs 1000 bot jobs plus a page smoke test on three screen shapes, in under 5 minutes, and prints a replay code for each failure
- [x] a planted bug (a body pushed into a wall) is caught by a bot, and its code replays the same frame on the dev page
- [x] `test` proves the same seed and inputs give the same final state after 5 minutes of play
- [x] adding a dummy tool and a dummy guard takes one new file and one index line each, and both appear on the dev page; then remove them. Name the files in the Log
- [x] one contact sheet, before and after, of the cel look in four moments: no visible loss
- [x] `docs/CODEMAP.md` is generated, no source file exceeds 300 lines

## Not now
- new guards, new behaviour, minimap, new models, new effects, home, settings screen
- a framework or TypeScript migration

## Log
### Báo cáo
**Đã làm**: game cũ, chỉ còn look cel, tách thành core, content, guards, tools, actors, view, ui, audio, dev; mỗi vùng một thư mục. Mã replay (seed + input), trang dev, bot, CI chạy 1000 lượt.
**Đã kiểm tra**
- `scripts/check.sh` 6 s. CI 1 phút 42 giây kể cả deploy: 1000 lượt bot, 0 lỗi; ba cỡ màn hình đều qua. Cao nhất 54 lệnh vẽ, 103k tam giác, 1.4 ms script mỗi khung hình.
- 5 phút chơi: chạy hai lần và chạy lại qua mã đều ra cùng trạng thái (`test/unit/replay.test.js`). Mã cho hai phút dưới 4000 ký tự.
- Lỗi cài sẵn: lệnh `shove` đẩy Shade vào tường; bot bắt được, trang dev phát lại đúng tick và vị trí (`test/smoke/run.js`, devPage).
- Thêm thử `src/guards/dummy.js` và `src/tools/dummy.js`, mỗi cái một file cộng một import và tên trong danh sách ở `index.js`: guard, nút tool và cue đều hiện trên trang dev; đã gỡ.
- `P01-before-after.jpg` (4 ảnh đầu: trước, 4 ảnh sau: sau). Trước khi bỏ gạch chéo: lệch 2 đến 4 điểm ảnh ở ba cảnh; cảnh thứ tư lệch 945 vì tư thế ném của bản cũ bị NaN, nay đã sửa.
**Chưa thử được / đã giả định**: chưa chạy trên điện thoại thật, Safari hay Firefox; core tự tính sin, cos, exp để không phụ thuộc trình duyệt, nhưng mới chỉ chạy trên V8. Bỏ gạch chéo của look Ink vì DESIGN.md cấm hatching.
**Màn hình dọc**: người dùng nói (27/12) không cần làm, sẽ bàn với manager. Bố cục dọc có sẵn và bài kiểm tra cỡ dọc được giữ nguyên, không làm thêm.

### Gotchas for the next wave
- **The Ram has never been able to hurt a standing hero** (old build: 160 charges, 0 hits). The near miss is counted first and uses up the hit. Left as it was, because this phase keeps behaviour; `scene.broken` in `test/scenes/guards.test.js` waits for the fix in `src/guards/ram.js`. Fixing it makes the game harder.
- A barrier raised after the aim is fixed does not stop the Headsman: his reach is measured during lock only. Same as before; motion.md wants the blade to stop.
- Behaviour that did change: a guard taken out of his room walks back and is put back after 2 s, where the old game moved him through the wall in one tick. Swap and anchor land through `placeSafe`. Stick input is rounded to 64 directions and 8 strengths, because what is played must be what is recorded.
- The rules tick at 60 Hz; `blend` in `core/snapshot.js` draws between ticks for other screens.
- Dev commands travel inside the input, so a bug report made after using cheats still replays. A code replays only on the rules it was made with; the dev page says when the end differs.
- Guard ids are now headsman, ram, lodestar, shade. New audio files go in `assets/sfx/`, listed per cue in `src/audio/cues.js`.
- "Senses" on the dev page shows a line to the hero until a guard brings its own `senses(g, q)`.
- Dropped from architecture.md: nothing. Guards and tools keep their numbers in their own files, so `content/` holds rooms and shared tuning only. CODEMAP freshness is not checked, or every parallel session would conflict on it.
- Outside Touches, not done: `assets/CREDITS.md` still lists two fonts that are gone; `docs/ref/cel-now.jpg` still shows hatching.

### Friction
- Longest: rewriting the dense drawing code by hand, about half of the effort. Capturing 60-frame snapshot sequences from the old build first made it safe: the new view was right on its first comparison.
- Useful: bots found a real dead end I had introduced (a Ram locked in another room) that no scene covered.
- Wrong or missing: "keep behaviour" says nothing about bugs found on the way (the Ram); one line on that would help. `tools/ci-fail.sh` uses `gh run`, which the cloud proxy refuses. The session's own rule names a `claude/*` branch while EXECUTOR.md says `main`; I followed EXECUTOR.md.
- Failed first: planting the bug on the hero. `placeSafe` rescued him in the same tick, so it is planted on a sleeping guard.
- Share: reading 20%, building 55%, testing 25%.
