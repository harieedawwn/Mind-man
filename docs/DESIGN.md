# Direction (not locked yet: the user is still choosing a look)

## User's taste
- Wants serious, weighty, memorable. Rejected: childish or toy-like characters, clay, halftone print, looks nobody has shipped a game in, grabbed stock models.
- Kept for now (potential, not love): Ink, Pixel, Concrete. Added: Dark (Diablo / Path of Exile / No Rest for the Wicked).
- Wants long maps, slower and better timed chaos, light on the machine.
- Not "core", "shard", "sector" for loot.

## Feel rules (numbers live in `TUNE` in src/sim.js)
- Every attack: gather (tracks you) -> held breath (aim fixed) -> snap -> heavy recovery. Slow, still, fast, slow.
- Two hits never land closer than `gap` seconds. One floor shape per kind of danger.
- Freeze and camera shake only for: you are hit, a guard breaks, a seal breaks, a crash.
- Strikes travel; nothing hits the whole room in one frame.

## Budget
- Under 90 draw calls and 120k triangles including the shadow pass, one shadow light, torch light baked into vertices.
- Characters are one skinned mesh each, about 2k triangles, no textures. Attack clips are scrubbed by keys in src/art/actor.js.
