Status: DONE
Needs: none
Touches: src/actors/**, src/dev/look.js, src/view/palette.js, src/view/masonry.js, src/view/people.js, tools/bake-anim.py, tools/clipcheck*, test/actors/**, docs/ref/**
Model: Opus 5.6 · medium — the character everyone looks at all game; feel and first look
Chain: no
Deploy: yes
Read: docs/DESIGN.md, docs/spec/motion.md

# P03 · The hero, and a bench for motion

## Goal
The approved hero lives in the game: a short figure in a teal cloak under a bag too big for him, two white eyes, and he moves like someone small carrying something heavy and trying not to be heard. The tools that made him (packed clips, retiming, springs, feet, clip check) are ready for the guards that come later.

## Fixed
- Build `docs/ref/hero.jpg` with the corrections in DESIGN.md. Open the image. His body size changes the picture, not the rules: collision radius stays 0.4 and is what the eye should believe.
- Own proportions on the shared skeleton's bone names; turns are copied, hip height and step length scaled, feet corrected. No stock clip played raw.
- Cloak: a ring of short bone chains with springs, kept out of legs and bag and off the floor. The bag is its own weight: late, settling, larger with value (`S.p` carries the value; take it from the snapshot's `bag` if P05 has added it, else a fixed size). Lining shows on turns and swaps.
- Motions: idle with small life, sneak, run with a load, stop, sharp turn, cast, plant, swap arrival, pick up, hurt, death, leaning on the bag, relief at the exit. Eyes: neutral, narrow, wide, tired, blink.
- The Vault's floor and walls change so that he stands out (DESIGN.md, colour roles), without losing the light that the user likes.
- `tools/clipcheck` as in motion.md, over every character. Existing guards are measured and listed, not remodelled: their look is about to change.
- Dev page motion bench as in motion.md, in `src/dev/look.js`.
- Under 6,000 triangles, one mesh for body and cloak, one for the bag.

## Done when
- [x] contact sheet: four sides, game camera at 60 px and at game size, five eye states, beside the reference; a `critic` pass and one fix round
- [x] eyes readable at 60 px from every direction that faces the camera, on both floors and in torch light
- [x] film sheets (8 frames each) of run, stop, turn, hurt, swap: weight arrives late, feet do not slide (under 3 cm during contact, printed)
- [x] clipcheck passes for the hero with the limits in motion.md; numbers for the others in the Log
- [x] `scripts/check.sh` passes, drawing budget kept

## Not now
- new guard models, wardrobe, unboxing scenes

## Log
Pictures: `docs/ref/hero-in-game.jpg` (four sides beside the reference, five eyes, three loads, 60 px in eight directions on plain and torch-lit floor, the game), `docs/ref/hero-film.jpg` (run, stop, turn, hurt, swap, cast; 8 frames each).

**What is there**
- `src/actors/hero/`: `rig.js` proportions, cloak, bag, face; `shape.js` `body.js` `bag.js` `colours.js` look; `motion.js` order of layers, `load.js` bag, `face.js` head and eyes, `drape.js` cloak; `poses.js` every act as data; `tune.js` numbers; `takes.js` scripted scenes.
- For the next characters: `rig.js` (`makeRig`: other lengths, extra bones), `mix.js` (clips, `retime` with `clips.json`), `spring.js`, `limb.js` (IK), `feet.js`, `cloth.js`, `player.js`; `Forge.net`, and a separate contour mesh so hard edges have no cracks in the line. `def.tune` and `def.takes` appear in the bench by themselves.
- Clips are blended by our own sampler instead of three's mixer: the mixer does not rewrite a bone whose value did not change, so layers added on top would pile up while a pose is held.
- `node tools/clipcheck.mjs [id] [--sheet out.png]`, `node --test test/actors/`. `tools/bake-anim.py` now fetches and unpacks the clips itself; its output is bit for bit the packed file we have.
- Floor and walls are a warm neutral with violet shade, the lamp a little yellower. Teal against floor, measured on the 60 px pictures: 40 to 51 apart in Lab, plain and torch-lit, by hue; in lightness only 3 to 14.

**Numbers** (cm; limits 12 outside, 3 the rest)

| | outside | sunk | floating | slide | arms in torso | cloth | cloth in bag |
|---|---|---|---|---|---|---|---|
| hero | 12.0 | 0.4 | 2.7 | 0.3 | 1.5 | 1.7 | 1.2 |
| headsman | 69 | 40 | 74 | 130 | 15 | 0 | - |
| ram | 99 | 61 | 79 | 148 | 7 | 0 | - |
| lodestar | 86 | flies | flies | flies | 0 | 0 | - |
| shade | 67 | 404 (under the floor on purpose) | 70 | 123 | 13 | 8 | - |

The guards' worst are the staggered and crashed states, where the stock knock-down clip throws the body off its circle. Their feet have no record of contact, so "slide" and "floating" are rough for them. The hero is at the outside limit in castRun: any more lean fails.
Hero 3,388 triangles, 2 meshes. Vault replay: 50 calls, 81k triangles, 2.1 ms on desktop (limits 90, 120k, 4).

**Assumed, or not tested**
- Bag value: `S.p.bag` when it exists, else the value of the chests gone from the snapshot. Taking a chest is noticed the same way.
- Relief at the exit: seen for the 0.75 s that the look back stands still at its end; all of it only in the bench.
- Wiring outside Touches: `view/view.js` (his time runs on at the exit), `package.json` (`test/actors` in `npm test`), `pages.yml` (clip check of the hero).
- Eyes: wide for 0.9 s when an attack starts, narrow while aiming, tired when he leans on the bag after 7 s of quiet.
- Raw clips are not all retimed: the recorded clips give the turns of hips and chest; arms, feet, head and acts are ours. `retime` is ready but the hero does not need it.
- Not seen on a real phone. No new clips, 100STYLE not used.

**Bugs found, left alone**
- `Forge.loft` without `up` builds its triangles inside out, so the contour of the guards' limbs is wrong. The hero passes `flip`. Fixing it changes the guards' look, which is about to go.

### Friction
- Longest: arms and legs against the cloak (about a third of the work). What worked was measuring first and asking for the bone and the place, not guessing from pictures.
- Two of my measures were wrong before the hero was: the torso radius counted the mantle, and forearms were blamed for cloth that the mantle hides. A new measure needs a look at its worst picture before anything is tuned to it.
- Inside-out triangles cost two rounds: double-sided material hides them and only the contour shows it. There is a test now.
- The critic was worth it: hood, bag, hand and lid were all real defects.
- Rough share: reading 15%, building 50%, testing and measuring 35%.


### Báo cáo
Đã làm: tên trộm mới theo ảnh duyệt, chuyển động, sàn và tường màu ấm trung tính, bàn thử chuyển động (`?dev`), bộ đo xuyên hình `tools/clipcheck.mjs`.
Đã kiểm tra: `scripts/check.sh`; `tools/clipcheck.mjs hero` trong giới hạn; chơi thử nhặt rương, ba công cụ, cửa ra, không lỗi trang.
Chưa thử được: điện thoại thật; cái chết và nhịp nhìn lại mới chỉ xem trong bàn thử.
Cậu cần làm: 1. xem hero trên điện thoại. 2. nói nếu màu sàn hoặc ánh đuốc lệch ý.
