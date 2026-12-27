Status: CLAIMED 2026-12-27T15:45Z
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
- [ ] 2000 seeds: connected, every seal reachable by an attack, spots for chests reachable, no guard on a door, a way out always
- [ ] 1000 bot jobs over seeds finish; time per job and per room printed
- [ ] scenes: strongroom shuts and opens; swap, anchor and barrier used on a door line; leaving and coming back
- [ ] contact sheet: six jobs as maps, the minimap at true size on a phone screen, three rooms in game; `critic` pass
- [ ] drawing budget kept in the largest job

## Not now
- the Office and the Forge, the Big Job, Threat, unboxing, balance beyond playable

## Log
