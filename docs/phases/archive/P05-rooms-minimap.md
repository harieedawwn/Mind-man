Status: DONE
Needs: none
Touches: src/content/rooms/**, src/core/level.js, src/core/rooms.js, src/core/step.js, src/core/state.js, src/view/world.js, src/view/bake.js, src/view/props.js, src/view/setpieces.js, src/view/pieces.js, src/view/camera.js, src/ui/minimap.js, test/unit/level*, test/scenes/rooms*, test/bots/**
Model: Opus 5.6 · medium — crosses rules, building and light; the shape of every job
Chain: no
Deploy: yes
Read: docs/spec/game.md#jobs-and-rooms-u-enter-the-gungeon-structure, docs/spec/game.md#loop, docs/spec/balance.md#how, docs/DESIGN.md#colour-roles

# P05 · Rooms by seed, darkness, minimap

## Goal
Each job is a different, sensible building in the manner of Enter the Gungeon: rooms joined by corridors, black until you open the door, a small clear map in the corner, and strongrooms that shut behind you. A room is tight enough to be a problem worth solving; the user finds the present halls a little too wide.

## Fixed
- A room is one file: a drawn grid of characters with doors on its sides, tags, a pressure range and places for guards, seals, chests and columns. At least 14 rooms in five families: columns, narrow bridge, ring, split by a wall, open floor. Rooms about a quarter smaller than now.
- A job is built from a seed: 7 to 11 rooms, one loop, 1 or 2 branches, one or two strongrooms, the way out known from the start. Same seed, same building. A place may also list fixed jobs.
- Common rooms never lock. A strongroom shows what it is on its door, closes behind him (`shut`), opens when its seals are broken. The hero is never closed in or out by a door on top of him.
- Room events: `room` with `first`, `shut`. Unseen rooms are not drawn and not lit; opening reveals the whole room in about 0.4 s.
- Minimap: rooms as solid shapes, where he is, doors, chests seen, strongroom, way out; guards only while seen. Readable at 110 px in one glance, no text, tap or M enlarges it. It sits in the element `#minimap`, which P06 places in the page; until then create it yourself.
- Two conditions: blackout (his own small light) and patrol change.
- Keep `g.level`'s present functions (`isFloor, roomAt, posts, lamps, ways, doors, rooms`): P04 builds on them. The snapshot belongs to P04; the minimap reads the state directly. The state gains `value`, `seen` and `strong`.
- Building a job during loading takes under 1.5 s on a phone processor (CI slowed 4 times); torch light stays baked.

## Done when
- [x] 2000 seeds: connected, every seal reachable by an attack, spots for chests reachable, no guard on a door, a way out always
- [x] 1000 bot jobs over seeds finish; time per job and per room printed
- [x] scenes: strongroom shuts and opens; swap, anchor and barrier used on a door line; leaving and coming back
- [x] contact sheet: six jobs as maps, the minimap at true size on a phone screen, three rooms in game; `critic` pass
- [x] drawing budget kept in the largest job

## Not now
- the Office and the Forge, the Big Job, Threat, unboxing, balance beyond playable

## Log
**Changed.** 18 room files in `content/rooms/vault/` (gate, 13 common, 4 strong; all five families), mirrored for variety. `core/blueprint.js` draws the building from a seed, `core/template.js` reads the drawings, `core/level.js` answers questions about it, `core/rooms.js` has doors, strongrooms, patrol. `level.zone` = floor that closed doors keep apart; view and minimap reveal by it. Pits are a new cell: not floor for the rules, drawn as a hole.
Models: Enter the Gungeon and The Binding of Isaac (corner map, rooms revealed by the door); Monaco and Darkwood (own small light in the dark).

**Checked.** 2000 seeds without a fault (`test/unit/level.test.js`). 1000 bot jobs, 0 failed: median job 60 s rusher, 171 s greedy, 37 s coward; common room 7.2 s and 0.1 blows, strongroom 27 s and 0.8 blows (`node test/bots/run.js 1000 0 --table`). 13 scenes in `test/scenes/rooms.test.js`. Largest building of 3000 seeds (2359): 84 draw calls, 82k triangles, no shader compiled in play. Building it at 4 times slowed: about 0.8 s. Pictures: `P05-rooms.jpg`. Critic: 6 defects, all changed in one round.

**Assumed.**
- He may leave as soon as he carries anything (`g.value > 0`), not only the great chest.
- Common doors stay open once opened. Strongrooms are dead ends, so nobody has to enter one.
- A strongroom also opens when nobody who can break its seals is left; if a tool takes him out, its door opens for him again.
- Blackout: chests worth half as much again. Patrol change: dark corridors, guards of two rooms out of sight trade places every 35 s. 40 of 100 jobs carry one or both.
- The first building stays as fixed job, seed 0: tests stand on its metres. It still has the old locked doors; replace it when fixed jobs are designed.

**Outside Touches** (user said yes): `main.js`, `view/view.js`, `view/people.js`, `test/smoke/run.js`. Mute moved from M to N. New files in core and `view/stonework.js`.

**Not tried.** A real phone. The hero and guards are not darkened in a blackout, only the building. Bots clear common rooms in 7 s against the 15 to 30 s target: they know the map; P08 decides.
Gotcha: a level is shared by everything that asks for the same seed, never change it. Playwright screenshots of a held page can come out black: redraw in a rAF loop first.

### Friction
- Longest: draw calls. One mesh set per room gave 112; walls, tops, lines and props now share a mesh (80).
- `Touches` missed the wiring a new building per job needs (`main.js` built the view once). Had to ask; the new wiring rule solves it.
- Reading guards, view and tests at the start was large; one file listing who calls `makeLevel` and `g.level` would have saved part of it.
- `test/unit/replay.test.js` stands on exact metres of the old building, which is why seed 0 exists.
- Share: reading 25%, building 45%, testing and pictures 30%.

### Report
Đã làm: toà nhà dựng theo seed (7–11 phòng, 18 file phòng), phòng tối tới khi cửa mở, phòng kho sập cửa, minimap, mất điện và đổi ca gác. Đã kiểm tra: 2000 seed, 1000 ván bot, 13 cảnh, ngân sách vẽ, smoke ba cỡ màn hình. Chưa thử: điện thoại thật; nhân vật chưa tối theo khi mất điện. Tiếp theo: P06, song song với P07.
