Status: CLAIMED 2026-12-27T15:40Z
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
- [ ] contact sheet: four sides, game camera at 60 px and at game size, five eye states, beside the reference; a `critic` pass and one fix round
- [ ] eyes readable at 60 px from every direction that faces the camera, on both floors and in torch light
- [ ] film sheets (8 frames each) of run, stop, turn, hurt, swap: weight arrives late, feet do not slide (under 3 cm during contact, printed)
- [ ] clipcheck passes for the hero with the limits in motion.md; numbers for the others in the Log
- [ ] `scripts/check.sh` passes, drawing budget kept

## Not now
- new guard models, wardrobe, unboxing scenes

## Log
