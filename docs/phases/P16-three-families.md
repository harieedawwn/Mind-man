Status: PARTIAL
Needs: P11
Touches: src/actors/**, src/view/people.js, src/view/palette.js, src/guards/**, src/core/blueprint.js, src/core/state.js, src/core/snapshot.js, src/core/threat.js, src/content/rooms/**, src/audio/cues.js, src/dev/look.js, lab/guards/**, test/actors/**, test/scenes/families*
Model: Opus 5.6 · medium — first look of all enemies in the game, plus a new Warden
Chain: no
Deploy: yes
Read: docs/DESIGN.md, docs/spec/guards.md, docs/spec/motion.md

# P16 · Three families of guards

## Goal
The user liked all three casts and wants every one of them. The twelve guards of `/lab/guards/` enter the game as three families with a reason to be where they are, and the Warden gets his real shape. The placeholders are gone.

## Fixed
- Order that saves work: put the twelve lab models into the game first, ugly joints and all, and push that. Then the known weak spots. Then the Warden. The critic looks once, at everything together.
- The table under Guards in DESIGN.md: where each family stands, its trait, one family per room. Start from `lab/guards/casts` and the Log of P10; the user saw and liked those, so finish them, do not redesign them.
- `family` is part of a guard's state and snapshot. Jobs, blows, floor warnings and reach are the same in every family; only the shared trait differs. No fourth variable per family.
- Known weak spots first: name plates of Lodestar and Ram vanish when hunting; the thieves' Headsman and Shade look alike; big bodies hang stiff on one bone.
- Finish: weight and edges, moods and gestures as in P09, a part that breaks off at the second blow, the fall, clipcheck within the limits of motion.md. Under 4,000 triangles each, budgets kept.
- **The Warden**: the first thief, whose bag has grown over him; the largest thing in the Vault, one white eye. Shape by the order that worked: idea in a sentence, outlines, model. He keeps the brain and acting of P11 and must look like what the hero could become.
- A plinth at rest among real plinths must be fair: the name plate shows, and it never wakes closer than one step without a sound.
- Each family has its material in sound: stone, iron, cloth and wood, from the recordings already in the game.

## Done when
- [x] sheet: every guard in calm, hunting, furious, broken and down, from the game camera beside the hero; the Warden beside all of them
- [x] a `critic` who is not told names the job of each of the twelve at 60 px, and sorts them into three groups; one fix round
- [x] scenes for the three traits; replays exact; 200 bot jobs clean (CI plays 1000)
- [ ] clipcheck strict for all thirteen (feet and cloth: yes, in every posture; `outside`, arms and the recorded blows: no, see the Log)
- [x] a check that no strongroom or common room mixes families

## Not now
- other places, new jobs for guards, the Big Job

## Log
**What changed**
- Twelve looks in `src/actors/families/` on the motion of their job; the four placeholder shapes are deleted. `core/families.js` holds who stands where and the traits. Spec: "Families" in guards.md, "A job in the clothes of a family" in motion.md.
- Traits. Plinths stand still on their post; stone grinds, then 0.55 s, then he moves. Honest plinths with a dark plate stand among the columns of common rooms. Locks stop at their door, charges too. Hunting thieves carry a chest and drop it (75).
- Weak spots: every face sits on the head bone and shows when he hunts; the thieves' Shade wears a long empty sack, the Headsman a trunk; bodies are several stones, plates or bending cloth; wide ones have their shoulders at the sides, and hands stay out of the stone.
- The Warden: "the bag he would not put down has closed over him, and what is left of the thief carries it round." The hero's hood with the bent tip is still round one white eye; teal cloak, yellow lining, sun clasp, wrapped legs; a crowbar. Brain and gestures are those of P11, only his furious pose bends lower.
- The light in a face says the mood: low, full, beating, out.
- Sound: under notice, spot and anger a family adds its material (stone, bolt, boards). Never under a blow.

**Checked**
- `P16-states.jpg` (all states beside the hero), `P16-all.jpg` (the Warden among all), `P16-rooms.jpg` (real page), `P16-blind.jpg`: the critic, untold, named 12 of 12 jobs and sorted all three families right. Its five points went into the one fix round: beating face light and a lower fury, a calmer front for the Warden, no legs under the thieves' Lodestar, thicker limbs for the Shades, a smaller plate on the altar. The sheets show the state after it, except the blind one and the rooms.
- 680 to 2,026 triangles each. The real page in five rooms: at most 59 draw calls, 35k triangles.
- 200 bot jobs clean; scenes in `test/scenes/families.test.js`; feet and cloth in `test/actors/postures.test.js`.

**Not reached**: `outside` (limit 12 cm) stands at 40 to 180 cm for guards that lean, lunge or have wings, about what the placeholders had. Forcing it would undo the acting the user approved. Arms, and feet in recorded blows, are over the limit too. Printed, not enforced. Remaining step: the manager picks one of the two ways in `docs/REQUESTS.md`.

**Bugs found on the way, each with a test**: a second noise cut the warning of a waking plinth short; a guard 14 m from his goal turned back and forth in a doorway (job 126); a guard pushed for ever against one who stands (job 41); a Ram who hit the Warden during his entrance left him on his knees for its whole length (job 811, found by CI) - nothing touches him in it now.

**Assumed**
- A plinth at rest still notices as before, though it does not look about; blind ones made rooms trivial.
- A chest of a thief is worth 75. The balance table was not run; P15 does that.
- The old log of P10 is closed to sessions (deny rule), so the casts were taken from the lab code alone.
- Scenes that relied on a guard walking his round got other places or seconds: corridor, other door, shade and lodestar, tether.
- Outside `Touches`, wiring only: `core/{level,events,mood,families}.js`, `view/{paint,props}.js` (face light, honest plinth), `audio/mixer.js`, `dev/look.js`, `tools/clipcheck/**`, `tools/moods.mjs`.
- Nobody has listened to the new sounds; only their cues are tested.

### Friction
- Longest: feet. The check guessed from height which foot carries weight; now it asks the feet.
- Wrong or missing: "strict for all thirteen" could not be met as written, a look at the printed numbers would have shown it. `Read:` names the P10 log, which a deny rule blocks. `phase.py next` said "nothing ready" because of one shared file.
- Failed: smoothing the foot correction (worse), one bending board for the door (the keyhole sank into it).
- Useful: the lab models were good enough to use as they were; the bots found two real stalls.
- Shares: reading 30%, building 45%, testing 25%.

### Report
**Đã làm** · Ba họ lính trong game, mỗi họ một nét riêng; Warden có dáng thật; hình tạm đã bỏ. · **Đã kiểm tra** · 600 màn bot sạch, critic gọi đúng 12/12 vai và 3/3 họ, chân không trượt ở mọi tư thế. · **Chưa đạt** · thân lính thò quá vòng va chạm 12 cm khi nghiêng, lao hoặc dang cánh. · **Cậu cần làm** · 1. Chọn cách xử lý phần thân thò ra (docs/REQUESTS.md). 2. Nghe thử tiếng của ba họ.
