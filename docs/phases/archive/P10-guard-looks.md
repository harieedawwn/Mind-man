Status: DONE
Needs: none
Touches: lab/guards/**
Model: Opus 5.6 · medium — first look of the whole enemy cast; the last two attempts were rejected
Chain: no
Deploy: yes
Read: docs/DESIGN.md, docs/spec/guards.md#order-not-noise-u-random-must-be-orderly

# P10 · Three casts of guards to choose from

## Goal
The user opens one page and sees three really different answers to "who guards this place", each with all four guards standing beside the hero in the game's own light and camera. One of them makes him say "that one". The present models and a Gemini sheet were both rejected as stock fantasy.

## Fixed
- "Guards" in DESIGN.md is the brief: the hero's world, one simple closed mass, one light mark as a face, one strange idea each, threat from proportion, posture and motion. Read its list of what to avoid.
- Each cast has one idea in a sentence that explains all four and could be dressed for an office or a forge later. The three differ in what the guards *are*, not in colour or armour. For each, name two released games whose enemies work by the same principle, and what you took and did not take.
- The four jobs, sizes and weapons' reach stay, so that the rules, floor warnings and P09's acting still fit: Headsman tall with a long blow, Ram wide and charging, Lodestar floating and pulling, Shade thin and sudden.
- Start with outlines: at least eight per guard as black shapes seen from the game camera at 60 px. Keep those told apart at a glance, then model. Real models built with `src/actors/forge.js`, imported read-only, in the game's cel paint, not drawings. Detail enough to judge, not final: silhouette, big shapes, the face, colours.
- The page `lab/guards/`: three casts, switch by a tap; line-up beside the hero, game view in a real room, close view that turns; each guard in calm, hunting and furious using the present motion. Like, not, note per guard, and a button that copies the verdict. Mixing across casts is allowed in the verdict. Phone and desktop.
- Do not change `src/`: P08 is working there.

## Done when
- [x] sheet of outlines, and one sheet per cast from the game camera beside the hero
- [x] a `critic` who is not told: tells the four apart by outline at 60 px in every cast; says which cast looks generic. That cast is redone once
- [x] each guard under 4,000 triangles; the page runs on a phone

## Not now
- putting a cast into the game, new motion, the Warden, places other than the Vault

## Log
Page: `/lab/guards/` (`lab/guards/`, bundled by build.mjs as it stands; no wiring in other files). Sheets: `P10-outlines.jpg` (33 first thoughts on top, the 12 final bodies below, order shuffled), `P10-cast-a.jpg`, `P10-cast-b.jpg`, `P10-cast-c.jpg`. Remake: `node lab/guards/shots.mjs outlines|cast N|close N|blind|count --out x.png`.

| Cast | Idea | Headsman, Ram, Lodestar, Shade | Face | Works by the same principle |
|---|---|---|---|---|
| A locks | What shut the treasure in now walks | door with its bar, padlock, ring of keys, key | keyhole | Dark Souls, mimics: the furniture is the body; not taken: teeth, disguise. Psychonauts, Censors: the body states the job; not taken: comedy |
| B plinths | The statues were stolen, the empty plinths look for them | tall plinth with two broken feet, bull altar with four hooves, wall bracket with an angel's wings, bust post with a neck | blank name plate | Shadow of the Colossus: masonry as anatomy; not taken: fur, size. Blasphemous: enemies fused with altars and relics; not taken: gore |
| C stayed | Thieves before him crawled into what they would not put down | travelling trunk, sack, lodestone, empty satchel | one eye like his, lid down | Little Nightmares: one swollen proportion tells who they were; not taken: human faces. Hollow Knight: the hero's own kind gone wrong; not taken: masks, horns |

- Checked: 632 to 1,302 triangles per guard, contour pass not counted (it draws them a second time). Page driven at 390x844, 844x390 (touch) and 1280x720: no errors, no sideways scroll, no button under 42 px, verdict copied and kept after a reload.
- `critic`, not told the ideas: named all four by outline in all three casts. Found cast B (then unfinished statues) generic: stone golems. It was replaced by the plinths. Also fixed from its list: the padlock's shackle was a smile, the key ring a halo, the sack an onion, the trunk's eye was lost. After that a second look at the outlines alone: again 12 of 12. That second look was one more than "one pass", because every cast had changed.
- For whoever builds the chosen ones: big bodies hang stiff on one bone and lean back about 0.3 rad at rest (`tipped` in kit.js), else the face disappears from the high camera when he hunts.
- Known weak spots: B's Lodestar and Ram nearly hide their plate when hunting; C's Headsman and Shade share a block-on-top outline and differ mostly in size.
- Assumed: page in Vietnamese like `lab/sound`; no blow or broken armour shown, moods only; the bright marks are bone white, since gold, cyan and red have other jobs.
- Not tried: a real phone (software rendering only), so speed there is unknown.
- Bug found, outside Touches, not fixed: `test/actors/guards.test.js` "lodestar: every mood is another posture" fails about 7 runs in 100 on calm against furious (0.175 < 0.2), because `actor.js` starts `loop` with Math.random. The test should set `a.loop`, or judge over a second instead of one moment.

### Friction
- Longest: finding ideas that are not stock fantasy, then keeping faces visible from above. Both came from looking at sheets, not from reading.
- Failed: rock and crystal statues (generic whatever the detail); faces on upright fronts (gone as soon as he leans).
- Reading most of `src/actors` was needed to learn that a look can be swapped on the present motion with `{ ...ACTORS.ram, id, shape }`. One line in architecture.md would save it.
- `scripts/check.sh` fails at random through the test above.
- Effort: reading 30%, building 50%, testing 20%.

### Report
Đã làm: trang chọn với ba dàn lính (A ổ khoá, B bệ mất tượng, C kẻ trộm ở lại), 12 mô hình 3D trên chuyển động hiện có. Đã kiểm tra: critic nhận đúng 12/12 qua bóng đen, tối đa 1.302 tam giác mỗi tên, trang chạy ở ba cỡ màn hình giả lập. Chưa thử được: điện thoại thật. Cậu cần làm: mở trang, chấm, bấm Chép nhận xét, dán vào chat. Tiếp theo: P08.
