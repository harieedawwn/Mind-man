Status: DONE
Needs: none
Touches: src/core/threat.js, src/core/step.js, src/core/rooms.js, src/core/attention.js, src/core/director.js, src/core/blueprint.js, src/core/snapshot.js, src/content/rooms/**, src/content/tuning.js, src/guards/**, src/view/camera.js, src/view/effects/**, src/view/world.js, src/audio/cues.js, test/scenes/threat*, test/scenes/warden*, test/scenes/rooms*
Model: Opus 5.6 · medium — pacing of the whole job and its one big scene
Chain: no
Deploy: yes
Read: docs/spec/game.md#threat-u-bag-makes-them-angrier-then-a-strong-one-steps-out-then-more-come, docs/spec/guards.md, docs/spec/contracts.md, docs/BALANCE-LOG.md

# P11 · Greed wakes the place

## Goal
The more he carries, the more the place turns against him, and at some point somebody steps out who is better than all of them. The user imagined it as cinematic: first one strong opponent face to face, then more of them. Greed must be the most exciting choice in the game.

## Fixed
- Threat 0 to 5 from the value carried, as in game.md. It is felt in guards, light and sound; no number. `g.threat` as in contracts.md.
- **The Warden.** Entrance of about 2.5 s that belongs to him: play stands still or nearly, camera shows both, lights lean, the others step back and watch. Then a duel. He wants the bag, not a kill: his blows may knock a chest loose. He copies the last tool trick used on him, respects a good one, and can only be hurt by borrowed blows, his own thrown back included. Outrunning him to the gate is a real way out. The entrance is skipped by a tap from the second time on, and shorter.
- After him, pairs that cover each other; at 5 the way back closes in, but never fully.
- Greed brings "the thieves who stayed" (DESIGN.md, Guards): the Warden is the first of them, the pairs after him are theirs. P16 gives them their shapes.
- He is a placeholder in shape (a guard scaled and coloured). His acting goes into motion files that survive a new model.
- Three kinds of chest on the floor with their own shape, as in contracts.md and progression.md: crate at once, strongbox and reliquary need him to stand still beside them for a moment (start with 0.7 s). Reliquaries stand in strongrooms.
- P08's proposal is accepted: the target for common rooms is 10 to 15 s.

## Done when
- [x] scenes: each level changes what it says; entrance cannot trap, hurt or be fallen into by a tool; retry and pause during it; chest knocked loose can be taken again
- [x] `npm run balance`: greedy against usual close to the target for the good player (0.48); what is still missed, with the reason (BALANCE-LOG)
- [ ] first job of a careful player under 90%: **missed, 100%**; four changes tried, reason in BALANCE-LOG
- [x] film sheet of the entrance and of one duel; a `critic` pass; one fix round
- [x] 1000 bot jobs clean, replays exact, budgets kept

## Not now
- the Big Job and its bosses, guard models, what is inside the chests

## Log
**What it is now.** `core/threat.js`: the steps, what each does to senses and moods, pairs of thieves, the corridor that shuts. `core/entrance.js`: when the Warden comes, his entrance, how a duel ends. `guards/warden.js`: how he fights. `core/chests.js`: kinds, lifting, a chest knocked loose. Picture: `view/duel.js`, `view/chests.js`, `actors/warden/`. Sheets: `P11-entrance.jpg`, `P11-duel.jpg`.
- Steps 1 and 2: a full bag rattles (steps carry further), guards are sure sooner, search longer, tell the room, then the room next door. 3: the Warden. 4: a pair, of whom one strikes while the other covers him. 5: a second pair, one corridor of the loop shuts (never from inside, every room stays reachable), torches die, every room knows him.
- The Warden throws a blow along the floor and sweeps whoever is close. Barrier throws the blow back; Swap puts him in front of it. He answers the last tool with the same tool, so one trick never works twice in a row. A hit costs armour and knocks the best chest loose. If he gets a third of the bag he is content and lets the hero go. Beaten, he drops it all and a strongbox of his own.
- References: boss entrances of Hades, standoffs of Ghost of Tsushima (the others watch); the thrown-back blow is Ganondorf's in Ocarina of Time; the light that goes when danger comes is Tears of the Kingdom.
- First meeting plays in full (2.8 s); from the second on 1.3 s and a tap leaves it out, remembered on the device (`ui/entrance.js`).

**Assumed.** Threat never falls again inside a job. Values: `TUNE.threat`. In a common room one chest is a crate, the others strongboxes. The others keep out of the duel completely. After a death he returns with his wounds. The first pair comes 10 s after the Warden is done with. Hunters come out of another room, at least 12 m away, two pairs a job at most.

**Checked.** Scenes `threat`, `warden`, `rooms`; 1000 bot jobs with P14 merged in (0 failed; a Ram that never got his turn and a Shade torn between two ways were found and fixed); the entrance on the built page: pause in it, tap the first and the second time. One `critic` pass, six findings, all done in one round.
**Not checked.** Whether the duel is fun for a person; the new sounds were made and measured but not listened to; no real phone.

**Wiring in others' files.** `events.js` (8 events), `state.js`, `commands.js`, `combat.js` (one line), `senses.js`, `mood.js`, `music.js`, `setpieces.js`, `pieces.js`, `people.js`, `view.js`, `main.js`, `style.css`, `dev/index.js`, `actors/index.js`, `lab/sound/make.py`, bots (`path.js` goes round the shut corridor, `watch.js` forgets who left). See `docs/REQUESTS.md`.

### Friction
- Longest: reading (about a third); the phase touches rules, guards, view and sound, and CODEMAP does not say who calls whom. Building about 40%, testing the rest.
- `node_modules` came without the dev packages: playwright-core and prettier were missing until `npm ci`.
- The specs are frozen, so they now lag behind the game; the text for them is in REQUESTS.
- 1000 bot jobs plus the balance table are nine minutes on four cores and must be repeated after each late change of the rules. A run that takes only the finishing characters would find the same faults in a third of the time.
- Failed: common rooms made harder did not make the first job harder; a cooldown cheat hides tool use from the Warden, so scenes with it lied.

### Report
Đã làm: Threat 5 bậc theo giá trị mang; Warden có màn vào, đấu, nhại tool, lấy rương; cặp đi săn; bậc 5 đóng một lối và tắt đuốc; ba loại rương, hai loại nặng phải đứng yên 0,7 s; âm thanh riêng.
Đã kiểm tra: scene, 1000 ván bot 0 lỗi, replay khớp, ngân sách vẽ, một lượt critic, màn vào trên trang thật.
Chưa đạt: ván đầu của người cẩn thận 100% (đích dưới 90%); đấu 36 s (đích 40 đến 60); người giỏi tham mang về 0,96 lần, chưa rõ là lời.
Chưa thử: máy thật, tai người nghe, đấu có vui không.
Cậu cần làm: chơi thử Warden ở trang dev (vào phòng, bấm Carry 650), nói màn vào và trận đấu thế nào.
Tiếp theo: P16, Three families of guards, Opus 5.6, medium, song song với P13.
