Status: DONE
Needs: none
Touches: src/guards/moves/{topple,hurl,creep}.js, src/core/things.js, src/core/state.js, src/core/step.js, src/core/snapshot.js, src/core/hash.js, src/core/move.js, src/core/senses.js, test/scenes/moves/plinths*, test/bots/people.js
Model: Antigravity · Gemini Neon · high — the base that P18 and P19 stand on
Chain: no
Deploy: yes
Read: docs/ANTIGRAVITY.md, docs/spec/moves.md, docs/spec/guards.md

# P17 · Things in the air, and the moves of the Plinths

## Goal
Three more guards get a blow nobody else has: the Pillar falls and becomes a wall, the Bracket throws the floor, the Herm moves only when you look away. With them comes the small machine for everything that flies or lies about.

## Fixed
- The table and notes of docs/spec/moves.md. `quake.js` is the pattern.
- `core/things.js` owns `g.things`; one function answers "is there temporary stone here" for `blockedBy`, `reach` and `sight`, so barriers, a lying Pillar and slabs behave alike.
- Performance: 8 guards and 40 things under half a millisecond per tick.
- Bots learn to read `fan`, `band` and `many`, or balance says nothing afterwards.

## Done when
- [x] scenes in `test/scenes/moves/` for each move: hurts where the floor says, does not where it does not, breaks a friend, meets Barrier, Swap, Stasis, Decoy
- [x] `npm run bots 200` clean, replays exact
- [x] one sheet of the real page: lock and blow of each move, checked against docs/ANTIGRAVITY.md
- [x] a scene in which a charge ends at a lying Pillar, and one in which a slab saves the hero from a lane

## Not now
- moves of the other families
- new poses

## Log
- **Built (`Touches`)**:
  - `src/core/things.js`: owns `g.things` (`clearThings`, `addThing`, `trimThings`, `stepThings`, `breakSlab`, `breakSlabs`) and the single temporary-stone query `tempStone()` shared by `blockedBy`/`pushOut` (`core/move.js`), `sight` (`core/senses.js`), `reach` (`core/combat.js`) and `ram.js` so barriers, lying Pillars and landed slabs behave alike.
  - `src/core/state.js`, `src/core/step.js`, `src/core/snapshot.js`, `src/core/move.js`, `src/core/senses.js`: cleared `g.things` in `clearRoom`, stepped things every substep with zero-alloc `setPos`, copied and blended `things` in `snapshot`/`blend`, added `stone` to guard `LATER`/`resetGuard`, wired `tempStone` everywhere. `g.things` is plain data and already hashed by `src/core/hash.js`.
  - `src/guards/moves/topple.js` (The Pillar, `headsman.plinths`): 5 × 1.7 lane (`1.1 · .55 · .35 · 2.4`), shortened via `reach()` + `nearDoor()` so it never falls into walls or door lines; lies as temporary stone for 60% of rest; cause `'Pinned by the Pillar'`. (References: *Elden Ring* falling stone golems/pillars blocking paths; *Enter the Gungeon* telegraphed slam leaving cover.)
  - `src/guards/moves/hurl.js` (The Bracket, `lodestar.plinths`): high-arc slab over walls/friends (`1.0 · .5 · .7 · 1.6`, circle `r 1.5`), stays 9 s as a post in `g.things` (max 2 per Bracket, breaks at one blow), `spaced: true`. (References: *Hades* Asphodel arcing boulders with floor ring; *Risk of Rain 2* thrown rocks leaving temporary cover.)
  - `src/guards/moves/creep.js` (The Herm, `shade.plinths`): pure-rule `lookedAt` (60° each way, 14 m, `sight`); frozen invulnerable stone while looked at in `idle`, vulnerable when striking/resting or unseen; 4.6 m/s unseen with stone grind (`wake` with `stir: true`) on start, wakes from anywhere in his room (respecting Plinth `STIR` delay), 150° `fan` `r 2.2` (`.45 · .45 · .3 · 1.5`). (References: *Outer Wilds* quantum objects; *Lethal Company* Coil-Head / *Little Nightmares II* mannequins.)
  - `test/bots/people.js`: extended `wayOut()` to read `fan`, `band` and `many`.
  - `test/scenes/moves/plinths.test.js`, `test/scenes/moves/plinths-tools.test.js`: 30 scenes covering hit/safe regions, friend breaks, lying Pillar stopping & broken by Ram charge, slab saving hero from Headsman lane and shattering, Barrier/Swap/Stasis/Decoy for all three moves, 8-guard + 40-thing `< 0.5 ms/tick` perf check, and bit-exact replay.
- **Minimal wiring outside `Touches`**:
  - `src/guards/index.js`: registered `topple`, `hurl`, `creep`.
  - `src/core/combat.js`: `reach()` uses `tempStone`, `strike()` calls `breakSlabs`, `breakGuard()` checks `by && guardOf(q).impervious?.(g, q)` (keeping `by = null` unconditional for direct unit tests).
  - `src/guards/ram.js`: charge hitting temporary stone breaks a lying Pillar or a landed slab before crashing.
  - `src/guards/nav.js`: included landed slabs (`o.post`) in `taken()` and `shutNow()` so guards path around 9 s slabs instead of pushing into them for 4 s.
  - `src/view/effects/crack.js`, `src/view/effects/dust.js`: added `'strike.topple'`, `'strike.hurl'`, `'strike.creep'` to existing effects.
  - `package.json`: added `"test/scenes/moves/*.test.js"` to `npm run unit`.
- **Visual check (`docs/phases/P17-plinths.jpg`)**: checked against `docs/ANTIGRAVITY.md` at phone-landscape (`915×412`): (1) danger, hero and slab readable in under 1 s; (2) red only for danger telegraphs, gold untouched; (3) flying cel-shaded slab matches Plinth aesthetic; (4) lane, circle and 150° fan match the actual hurt areas and fallen Pillar pose; (5) zero new text.
- **Assumptions / gotchas**:
  - Herm is invulnerable stone only against guard blows (`by != null`) while `idle` and `lookedAt`; vulnerable during `lock`/`commit`/`fire`/`rest` so a friend's blow finds him when he strikes. When two stone Herms overlap on the exact same spot (`dist < 0.35`), they gently part so statues never occupy one point.
  - `scripts/check.sh` runs `test` (`bots 40` on all 4 cores) and `page` (`phone-small watchReplay` in Chrome SwiftShader) concurrently; under 4-core CPU saturation `watchReplay` reached 8.1–8.9 ms/frame (vs 8 ms non-CI budget), whereas standalone `node test/smoke/run.js phone-small watchReplay` passed cleanly at 4.7 ms/frame (52 calls, 59k triangles). All three `check.sh` suites (`test`, `page`, `format`) passed.

### Friction
- Took longest: `npm run bots 200` (222 s on 4 cores; first run timed out at 180 s because Playwright Chrome was running at the same time) and diagnosing `stalls.test.js` job 41 where guards pushed against 9 s landed slabs until slabs were added to `nav.js`.
- Repo/instructions notes: `package.json`'s `unit` script did not include `test/scenes/moves/*.test.js` even though P17 puts scenes there (added as 1-line wiring); `tools/lint.mjs` forbids `.x =`/`.y =` outside `core/move.js`, so adding `setPos` in `core/move.js` was much cleaner and faster than object spreading in `core/things.js`.
- Failed attempts: (1) jumping Herm straight to `hunting` broke `families.test.js` Plinth `STIR` wake-delay check — fixed by using `react()`; (2) removing slabs from `nav.js` `landsOf` broke `stalls.test.js` job 126 when a slab split a narrow corridor — restored; (3) running `p17_sheet.mjs` with `window.__mm.frame()` every tick timed out under SwiftShader — fixed by stepping logic with `game.tick()` and rendering only final frames.
- Effort share: ~20% reading, ~40% building, ~40% testing/tuning.

### Báo cáo
- **Đã làm**:
  - Tạo `src/core/things.js` quản lý `g.things` và hàm kiểm tra đá tạm thống nhất (`tempStone`) dùng chung cho `blockedBy`, `pushOut`, `reach`, `sight` và cú húc của Ram; nối vào `state.js`, `step.js`, `snapshot.js`, `move.js`, `senses.js`, `combat.js`, `nav.js`, `ram.js`.
  - Hoàn thiện 3 đòn của họ Plinths: `topple` (The Pillar — đổ tạo tường 60% thời gian nghỉ, tự thu ngắn trước tường/cửa, Ram húc vào sẽ làm vỡ), `hurl` (The Bracket — ném phiến đá vòng cung cao qua tường/Barrier, đứng 9 giây tối đa 2 phiến, vỡ sau 1 đòn), `creep` (The Herm — chỉ di chuyển khi không bị nhìn trong nón 60°/14 m/tầm nhìn, bị nhìn hoá đá bất tử, đi 4.6 m/s có tiếng đá mài khi bắt đầu, quét quạt 150° r 2.2).
  - Cập nhật bot (`test/bots/people.js`) đọc được 3 hình cảnh báo mới (`fan`, `band`, `many`).
  - Viết 30 cảnh test trong `test/scenes/moves/plinths.test.js` và `plinths-tools.test.js` (vùng trúng/an toàn, trúng đồng đội, gặp Barrier/Swap/Stasis/Decoy, Ram húc Pillar đang nằm, phiến đá đỡ lane cứu người chơi, hiệu năng 8 lính + 40 vật thể < 0.5 ms/tick, replay chuẩn bit).
  - Chụp và kiểm tra contact sheet trên trang thật: `docs/phases/P17-plinths.jpg`.
- **Đã kiểm tra**:
  - `node tools/lint.mjs`: xanh (`ok imports, positions, determinism, sizes`).
  - `npm test` (toàn bộ unit + 30 cảnh Plinth + `bots 40`): xanh.
  - `npm run bots 200`: xanh (`200 bot jobs, 0 failed, 232 deaths, 397 min of play`).
  - `node test/smoke/run.js phone-small watchReplay`: xanh (`52 calls, 59k triangles, 4.7 ms`).
  - `prettier --check`: xanh.
  - Contact sheet `docs/phases/P17-plinths.jpg`: kiểm đủ 5 mục trong `docs/ANTIGRAVITY.md`.
- **Chưa thử được / đã giả định**:
  - Chưa chạy kiểm tra trực tiếp trên điện thoại thật; khi chạy song song toàn bộ `scripts/check.sh` trên máy 4 nhân, `watchReplay` bị tranh CPU với `bots 40` nên dao động 8.1–8.9 ms (chạy riêng là 4.7 ms; trên CI hai job tách riêng).
  - Giả định: The Herm chỉ miễn sát thương từ đòn của lính khác khi đang đứng `idle` và bị nhìn thấy; trong lúc ra đòn/hồi chiêu (`lock`/`commit`/`fire`/`rest`) vẫn bị đòn đồng đội đánh vỡ.
- **Cậu cần làm**:
  1. Nếu muốn xem nhanh 3 đòn mới, mở `docs/phases/P17-plinths.jpg` hoặc chạy trang build với `?dev` và thử 3 lính `headsman.plinths`, `lodestar.plinths`, `shade.plinths`.
- **Link**: `docs/phases/P17-plinths.jpg`, `docs/phases/P17-moves-plinths.md`
- **Tiếp theo: P18 · The moves of the Locks · Antigravity · Gemini Neon · high** (song song với P21)

