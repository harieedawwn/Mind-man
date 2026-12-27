# Bodies: motion, clipping, effects
## Source of motion
- **Base: mesh2motion** (github.com/scottpetrovic/mesh2motion-app, `static/assets/human/animations`): 250 human clips, CC0, on the skeleton we already use. Packed by `tools/bake-anim.py` (needs the files decompressed once with gltf-transform; add that step to the tool).
- **For temper: 100STYLE** (zenodo.org/record/8127870): 100 ways of walking by one actor, BVH, 28 bones. Confirm the licence on that page before the first use and write it in assets/CREDITS.md. If it is not free for commercial use, skip it.
- Not Mixamo or any source whose files may not sit in a public repo.

## How clips become ours: never play a stock clip raw
1. `clips.json` lists each clip with its key moments (gather, hold, impact, settle, foot contacts). 2. **Retime** by those keys with a curve per character. 3. **Pose layer**: per character offsets (spine, head, shoulders, weapon arm) that give temper; a kind of accent on one body. 4. **Springs** on hips, chest, head, weapon, cloth, so parts arrive late and settle. 5. **Feet** locked to the ground by two-bone IK during contacts; stride follows real distance. 6. **Look-at** for head and chest.
**Guards act with data.** `actors/acting.js` turns `mood`, `stance`, `look` and pace into channels (hips, torso, head, hands, where the weapon points), each on a spring; `actors/<name>/motion.js` holds only his poses, gestures, daze and fall as data, so they survive a new model with the same bones. `figure.js` does the bone maths on plain numbers. Head turns first, chest a third and late, feet stand still until they step. Blows are still recorded clips; posture gives way to them. From this camera only outline counts: calm is upright and still, curious cranes the neck and searches, hunting is long and points at you, furious is the widest shape and changes, shaken is the smallest and backs off. `tools/moods.mjs` makes the picture (`--set moods|walk|gestures|down`, `--names no` for a blind test).
**Broken armour**: shapes made inside `forge.loose()` leave the body at `wounds: 2` and lie where they fell (`piece.js`).

The dev page has a motion bench: any character, any clip, scrub, speed, layers on and off, skeleton, hit shapes, and "copy values". That is where the user and workers adjust and learn, then the numbers go to `src/actors/<name>/motion.js`.

## No clipping, in three separate guarantees
**1. Logic: nobody can be inside something.** One module moves bodies: `core/move.js`. Sweeps the body along the path in steps of at most half its radius, slides, reports what it hit. Teleports (swap, anchor, landing, spawn) go through `placeSafe`, which finds the nearest free spot connected to the room. Nothing else may write a body's x or y; `check.sh` greps for it. Attacks use the same shapes the floor shows.
**2. Shape: the picture stays inside the body.** `tools/clipcheck` poses every character through every clip it uses, headless, and measures: torso, head and legs outside the collision radius (limit 12 cm), feet below the floor or floating during contact (3 cm), limbs through own torso, cloth through body. It prints numbers and one contact sheet of the worst eight. It runs when `src/actors/**` changes.
**3. Reach: weapons meet walls on purpose.** Before an attack the guard checks the room its weapon needs; without it he takes another attack or a step back. If a wall is in the way of a committed blow, the blade stops there with sparks and the wall is what he hit.
Camera: anything tall between camera and hero fades by a dither pattern.

## Effects
The user likes the present ones: keep their manners. Physical first: stone lifts, dust rolls, light flashes for 2 to 3 frames, then leaves a trace. Shapes are drawn for cel shading: flat tones, hard edges, one dark line, drawn on twos where that reads better. Never glow blobs, generic particles or a ring for every event. A new effect starts from one sentence saying what physically happens, then a still sheet of 6 moments before code polish. All effects come from shared pools in one draw call per kind.
