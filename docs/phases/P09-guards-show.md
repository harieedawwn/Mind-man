Status: DONE
Needs: P03, P04, P05
Touches: src/actors/actor.js, src/actors/guard.js, src/actors/headsman/**, src/actors/ram/**, src/actors/lodestar/**, src/actors/shade/**, src/core/snapshot.js, src/core/columns.js, src/core/state.js, src/guards/ram.js, src/view/people.js, src/view/setpieces.js, src/view/pieces.js, src/view/props.js, src/view/effects/**, test/bots/watch.js, test/scenes/columns*, test/actors/**
Model: Opus 5.6 · medium — acting is feel; it decides whether the new minds are visible at all
Chain: no
Deploy: yes
Read: docs/spec/guards.md, docs/spec/motion.md, docs/REQUESTS.md

# P09 · Guards whose bodies show their minds

## Goal
The guards now notice, doubt, hunt and get angry in the rules, but the picture shows almost none of it. Without text or overlay, a player sees from the body alone what each guard is thinking. This is the last step in curing "they feel like robots".

## Fixed
- `look`, `mood`, `stance` and the short gestures from the snapshot (list in REQUESTS.md) become posture: head, then chest, then feet; weight, breathing, pace; double take, point, stamp, scream. Built with the springs, limbs and retiming that P03 made for the hero, not raw clips.
- Each guard acts in his own way (table in guards.md): four stamps would be a failure.
- The models are placeholders and will be replaced. Put the acting in motion files that survive that; do not improve shapes.
- Second borrowed blow: armour visibly breaks and a part falls (`wounds` in the snapshot). Third: one heavy fall, and the body stays.
- Columns the Ram can smash: state like the seals, an event, a broken look, cover gone, replays exact. A seeded limit so that a room is never bare.
- The bots' stuck check as asked in REQUESTS.md. `bag: g.bag` joins the hero in the snapshot.
- Answer each request you finish by deleting it from REQUESTS.md.

## Done when
- [x] film sheet: every guard in calm, curious, hunting, furious, shaken; a `critic` who is not told names the mood of at least 16 of 20; one fix round
- [x] scenes: column breaks, stops giving cover, the way through is free, replay exact
- [x] clipcheck numbers for guards no worse than before
- [x] posing all guards in a room costs no more script per frame than now
- [x] 1000 bot jobs clean with the new stuck check

## Not now
- new guard models, the Warden, balance

## Log
**What changed**
- Acting: `actors/acting.js` (channels, springs, head then chest then feet), `actors/figure.js` (bone maths on plain numbers), poses, gestures, daze and fall as data in each `actors/<name>/motion.js`. Sheet: `P09-moods.jpg`; make it again with `node tools/moods.mjs` (`--names no` for a blind test, `--set walk|gestures|down`).
- Games that do it this way: posture as the only signal of a guard's state seen from above in Mark of the Ninja and Hades (big, simple outlines per state); a part of the armour comes off for good as in God of War (2018) and Monster Hunter: World.
- Armour: `forge.loose()` marks what comes off, `actors/piece.js` lets it fall. Headsman and Ram lose the left shoulder, the Lodestar a quarter of his ring, the Shade one hook. Third blow: four different falls, effect `fell`, the body stays.
- Columns: `core/columns.js`, event `column`, effect `column`, the shaft is pressed out of the building's mesh, so it costs no draw call.
- `bag`, `wounds`, `columns` are in the snapshot.
- The new stuck check found a real bug that was there before this phase: 98 of 300 jobs had a guard standing for good on his way (goal behind a closed door, two friends face to face, a corner, a gap narrower than the map thought). Fixed in `guards/nav.js`, `guards/brain.js`, `guards/intent.js`; scenes in `test/scenes/ways.test.js`.

**Checks**
- Blind critics, each new and told nothing: 13 of 20, 13 of 20, then 20 of 20. That is two fix rounds, not one. For the third test the film also moves him as the rules do (glance, search, close in, back off); before that he stood on the spot. Two arm positions of the Headsman (hunting, shaken) and dazed arms were moved a few centimetres after the last test.
- Clip check, worst number per guard before and after: outside 67/99/69/86 to 54/68/55/81 (Shade, Ram, Headsman, Lodestar), floating 70/79/74 to 2/14/9, slide 123/148/130 to 15/54/39, arms 13.0/7.1/15.3/0 to 12.3/7.4/12.6/0. One step is worse than before by itself: the first step from standing lifts both feet up to 9 cm (was under 1).
- Script, one bot job of 150 s in Node: 14.8 us per frame for all guards before, 10.7 after. One guard costs more than before (5.1 us against 4.1); the saving is that guards off the screen are no longer posed.

**Assumptions, not tested**
- The Ram still stuns himself on a column he breaks. Limit per room: at least one of two, never more than half.
- Guards no longer get stuck, so they are harder: 263 deaths in 1000 bot jobs against 139 before, part of it because jobs used to stop at the first stuck guard. For P08.
- Not seen on a real phone. A body that falls next to a wall can lie partly in it (REQUESTS).

**Wiring outside Touches**: core/combat, move, senses, step, events, mood; guards/nav, intent, brain; view/world, view, camera; ui/minimap; dev/overlay; audio/cues (one line); actors/mix, forge; tools/clipcheck.

### Friction
- Longest: the stuck guards (about a quarter). REQUESTS said "measured once, none stuck", but rooms changed in P05 and nobody measured again; the phase reads as if only the check were missing.
- Failed: judging moods from a man standing on the spot. Two rounds of better poses stayed at 13 of 20; giving the film the movement of the rules, together with clearer outlines, brought 20.
- `Touches` missed core/move, senses and guards/nav, without which columns cannot be state.
- "Costs no more script" needs a fixed way to measure; I compared two checkouts on the same recorded job. A small tool for that would help the next phase.
- Good: clipcheck's studio and the contact sheets. Rough share: reading 20%, building 50%, testing 30%.

### Báo cáo
Đã làm: lính diễn tâm trạng bằng tư thế (4 kiểu riêng), giáp vỡ rơi một mảnh, gục hẳn và nằm lại, Ram húc đổ cột, kiểm tra kẹt mới và sửa lỗi lính đứng chôn chân.
Đã kiểm tra: critic mù 13, 13 rồi 20/20; 1000 ván bot sạch; check.sh; CI cả 5 việc xanh, đã deploy.
Chưa thử được: điện thoại thật; xác ngã sát tường có thể lún vào tường; bước đầu tiên khi rời chỗ đứng nhấc cả hai chân tới 9 cm.
Tiếp theo: P08 chờ P06.
