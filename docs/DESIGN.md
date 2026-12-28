# Look: cel shading (locked by the user, 27 Dec 2026)
Hard two-tone light, one dark contour, flat colour, stepped pools of torch light. Call it **cel**, never "ink": no brush strokes, paper, splatter or hatching. The other test looks are dropped.

## Taste
- Wants: serious, atmospheric, memorable; characters that make sense and move like who they are; polish where it shows.
- Rejected: childish or toy-like, clay, halftone, looks no shipped game uses, stock models, guards that act like robots, the lazy version of anything.
- Fine: free human motion as raw material, adapted.

## Colour roles
Red-orange: danger, nothing else. Gold light: chests and the way out. Pale cyan-white: the player's tools. Teal with bright gold trim: the hero. Guards: dark, iron, bronze, bone.
The hero must be the first thing seen in a still image. The present green-grey floor swallows teal, so the Vault's stone moves to a warm neutral or a violet-grey. Check: hero against floor at least 25 points apart in lightness or clearly apart in hue, in every place and light.

## The hero (approved by the user: `docs/ref/hero.jpg`)
Build this character. Top left, the three-quarter view, is the master; where views disagree, it wins (the bag is the tall box, not a wide roll).
- Very short: about 60% of a guard's height, hood about a third of him. Faceted teal hood with one bent tip, black inside, two tall white eyes, high scarf, layered mantle, sun clasp and chain on one side, open cloak with yellow-gold lining, gold hem, wrapped legs, big brown bag with buckles.
- Changes for the game:
  - The scarf's upper edge must not curve up under the eyes: from the front it reads as a grin. Make it a flat or downward line.
  - The camera looks from high above, so a true copy would hide the eyes under the hood. The hood's opening leans back and the eyes are large. **The head itself stays level and looks where he goes**; only now and then, for about a second, does he look up toward the camera (user's correction).
  - Hem pattern, stitching and chain are simplified until they do not shimmer at game size; full detail only on close screens (home, unboxing).
  - From behind the bag is most of what is seen, so it carries his look there: it swells, shifts and shows chests.
  - Cel shading as in the game: flat tones and a contour, not the sheet's soft gradients.
- Eyes speak: narrow when aiming, wide when seen, half shut when tired, one blink in idle. The lining flashes when he turns or swaps.
- Original character. The Hollow Knight cast is a lesson in simplicity, not a source: no horned white mask, needle or nail.
- Moves: light quick steps under a load that arrives late; leans against the bag; hops to settle it; peeks round corners; hugs the bag when a guard passes close.

## Guards: four families, all kept (the user, 28 Dec 2026: drop none, old or new)
The four bodies stay: tall Headsman, wide Ram, floating Lodestar, thin Shade. **The outline tells the gait, the family tells why he is here, and every one of the sixteen has a blow of his own** (spec/moves.md). None is bound to a role.
| Family | What they are | Where | Face | Shared trait |
|---|---|---|---|---|
| **The Watch** | living men, hired: iron hood and long sword, bronze and hide, robe and thorn ring, rags and white mask. The first four of the game | half of the common rooms | eyes in a visor, a mask | none: they are what he learns on |
| **Plinths** | the statues were stolen, the empty plinths look for them | common rooms | blank name plate | calm, they stand as furniture among real ones; a careful eye sees the name plate |
| **Locks** | what shut the treasure in now walks | strongrooms | keyhole | they belong to their door and never leave the room |
| **Thieves who stayed** | those before him, turned into what they would not put down | come when he is greedy: Threat 4 and up; the Warden is the first of them | one white eye like his | they carry a chest and drop it when taken out |
- One family per room, so a room reads at a glance. Stone violet-grey, iron and bronze, cloth and leather: the material tells them apart too.
- One simple closed mass, one light mark as the face, one strange idea each. Threat from proportion, posture and motion. For new ones not: symmetrical knights, armour sets, horned helmets, hooded reapers, halos, stock fantasy.
- They wear the same bodies in every place.

## Places (made by the manager, 28 Dec 2026: `src/view/dress/`)
One room, three moods. See them: `?dev&place=office`, `?dev&place=forge`; sheet `docs/ref/places.jpg`.
| | Light | Floor and wall | Stands in the way | On the wall | A hole is | Way out |
|---|---|---|---|---|---|---|
| **Vault** | warm torches | flagstones, stone blocks | columns | banners | dark | lit stone gate |
| **Office** | cold tubes, one blinks | carpet squares, tall panels | server racks, a dying plant | window on the town, plan board, clock | light well with windows far down | lift with a red sign |
| **Forge** | red crucibles, light from below | riveted plates, sooty brick | presses, stacked ingots | chains, furnace mouth, tools | molten metal with a broken skin | loading gate with a pulley |
- Danger stays red-orange everywhere, so in the Forge warnings are read by shape and rim: never put one on molten metal.
- A new place is one file there. First ask what lights it; the rest follows.

## Tool pictures
The user rejected two sets: small scenes with arrows ("too complicated") and plain app signs, bell, flag, clock ("low effort, no meaning, no art"). What he wants lies between: **one emblem, simple enough to learn once, that could only come from this game.** Drawn by `tools/tool-art.py`; pictures of the tools, places, Focus, relics and stations follow the same rules.
- One thing or face filling the disc, touching or leaving its edge. No scene, no arrows that explain.
- It carries an idea of this world: half his mask and half a guard's (Swap), a guard's eye shut in ice (Stasis), his own shape running on (Decoy), an eye with the hands of a watch (Focus).
- The light of the game: torch light in hard uneven bands behind, three tones from the top left, dark contour.
- Each has one leading colour, so the hand finds it before the eye reads it. Checked at 44 px.

## References
`docs/ref/hero.jpg` approved. `docs/ref/cel-now.jpg` the rendering style. Give workers the image, not a description of it.
