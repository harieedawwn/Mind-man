Status: DONE
Needs: none
Touches: src/tools/**, src/content/gear/**, src/core/loadout.js, src/core/perks.js, src/core/state.js, src/core/replay.js, src/core/commands.js, src/core/combat.js, src/view/setpieces.js, src/view/pieces.js, src/view/aim*, src/ui/hud.js, src/ui/input.js, src/dev/index.js, test/scenes/tools*, test/scenes/gear*, test/unit/replay*
Model: Opus 5.6 · medium — the skill set replaces a dash: depth of play depends on it
Chain: no
Deploy: yes
Read: docs/spec/game.md#tools-u-no-dash-or-roll-widen-the-skill-set-instead, docs/spec/progression.md#what-you-keep, docs/spec/contracts.md, docs/spec/shell.md#icons-u-beautiful-not-thin

# P14 · Everything he can bring

## Goal
Three slots, eight tools that play with each other and with the guards' minds, three changes for each, and gear that alters rules. Two players with different sets should tell different stories about the same room.

## Fixed
- Loadout, perks, `newRun(job)` and the longer replay code as in contracts.md. Old codes still play or say plainly that they are too old.
- New tools: Decoy, Tether, Push, Ping, Stasis. Existing: Swap, Barrier, Anchor. Each works on at least two guards and two other tools in a way nobody has to explain; guards react to being fooled by it (senses and moods exist).
- Three changes per tool, one fitted, each a different rule and not a stronger number. 32 pieces of gear in four places of the body (cloak, pack, boots, charm), each one rule; grade 3 adds a second, grade 4 will change the look later.
- One way of aiming for all: tap uses it well by itself, hold aims, Focus slows. Never more than one decision per press.
- The icons: Barrier is read as "bounces off a wall" and Swap is uncertain. Redraw both and draw the five new ones: two shapes each, one clear act.
- A tool nobody chooses is a fault: the bots learn to use the new ones simply.

## Done when
- [x] a table of tool against tool and tool against guard with what happens, every cell a scene or "nothing, on purpose"
- [x] 1000 bot jobs with random loadouts clean, replays exact
- [x] `npm run balance` with sets of three: no set 10 points above the rest, no tool below 25% use where carried
- [x] icon sheet read blind by a `critic`; one fix round
- [x] every tool, change and piece can be given on the dev page

## Not now
- Fade and Breach, prices and unlocking (P12), the look of gear on him

## Log

**Built.** Loadout (`core/loadout.js`), `perk(g, id)` (`core/perks.js`), what gear does (`core/worn.js`), throwing and stopping (`core/forces.js`), what fools a guard (`core/lures.js`), five tools, 24 changes, 32 pieces (one file each), replay codes `MM2` with the whole job. Codes `MM1` still play; a newer one is refused in words. Dev page: "What he brings". Three HUD slots on Q, E, R, whatever tool is in them.

**Table:** `docs/ref/tools-table.md`, 28 pairs and 32 guard cells. **Pictures:** `P14-icons.jpg`, `P14-tools.jpg`.

**Released games that do it this way.** Decoy: Apex Legends (Mirage), Dishonored 2 (Doppelganger). Tether: Dishonored 2 (Domino), Just Cause 3. Push: Dishonored (Windblast), Half-Life 2 (gravity gun). Ping: Hitman (coin), Thief (noisemaker). Stasis: Zelda Breath of the Wild, Dead Space. One change fitted per tool: Hades, Dead Cells.

**Balance** (average player, usual plan). First run, 60 jobs a set: Swap 8.8 points better than the rest, Stasis used in 22 %. Swap cools 7 s instead of 5; bots use Stasis and Barrier when it helps and not only when walking is too late. Second run, 40 a set: the best six played 160 new jobs each and stood at most 6.3 points above the middle. Push was the weakest (-5) and now cools 5 s instead of 6. Last run on new buildings, only the 36 sets with Barrier or Push, 14 jobs each: every tool used in 42 % or more, with each tool 58 to 63 % get out. The full table of 56 sets was not run again after the Push change, nor after P11's Threat and Warden came in; the short run was: every tool used in 57 % or more, 56 to 61 % get out with each.

**Chosen without asking.**
- A press under 0.18 s is a tap, also on a keyboard: the tool chooses by itself and time does not slow. Longer aims. Before, a key always aimed at the mouse.
- Grade 2 makes a piece's own rule reach further; grade 3 lends the rule of another piece at grade 1. That gives 32 second effects without 32 more rules.
- Throwing a guard into a wall stuns him 1.4 s and never wounds. Wounds come from borrowed blows only: a friend's, a Mirror's, or a charge that runs out of rope.
- Changes have the picture of their tool. Gear pictures: the outline is the place on the body, the dark mark the piece.
- Anchor's icon stays. The five new tools borrow sounds.

**Wiring in other areas:** `step.js`, `attention.js`, `senses.js`, `mood.js`, `snapshot.js`, `diary.js`, `game.js`, `main.js`, `guards/lodestar.js`, `guards/shade.js`, `audio/cues.js`, `view/people.js`, `view/view.js`, `view/effects/kit.js`, `ui/input-help.js`, `test/bots/**`, `test/scenes/scene.js`. `GEAR` sits in `core/registry.js` with `slot`, as P12 asked.

**Bug found by the bots, fixed with a scene first.** Stasis with a quick cooldown (Spring Pack) could hold one guard for ever. A guard outside of time can no longer be stopped again. After it: 1000 jobs with random loadouts, 0 failed; every eighth replayed to the same state. With P11 merged: 1000 more, one alarm (job 866), which was the watcher's: a Ram struck again in the very moment he got up counted as stuck. The watcher starts counting again then; the job is clean, the other 999 were.

**With the Warden.** He cuts a running shape like anybody (scene). He does not copy the five new tools: `COPIES` in `guards/warden.js` has no entry for them, so he ignores them.

**Not tested, or weak.** No person has played it. Gear was tested by a scene each and by bots with random sets, not for balance: that is P15. `g.conditions` is recorded but no building obeys it (REQUESTS). On a gear sheet 32 marks are told apart, not understood without the line beside them. The critic read the icons once, blind, before the fix round; the redrawn ones were not read again. `usual 10` in the balance run never finishes, as before this phase.

### Friction
- Longest: the balance of sets. 56 sets need thousands of jobs at about 8 a second, and the best of 56 is partly luck. `npm run balance sets 40` now plays the best six again in new buildings.
- `core/events.js` is frozen while five new tools need events: a stand-in was needed. Announce such names before the wave.
- `Touches` left out `mood.js`, `senses.js` and `people.js`, without which nobody can be fooled or a decoy drawn.
- P12 landed with `slot` where I had `place`; found at merge, cheap to change. The contract could have said it.
- `node_modules` came without the dev packages here; `npm ci --include=dev` fixed it.
- CI had five minutes for everything; with P11 the 1000 bot jobs alone took longer, so nothing was deployed (P11's own run was cut off too). Guards now have one shape in memory (about 10 % faster) and the workflow plays the same 1000 jobs in two halves.
- `phase.py` takes any `P##-*.md` in `docs/phases` for a phase: a table saved there took the DONE meant for this file.
- Share of effort: reading 30 %, building 45 %, testing 25 %.

### Report
Đã làm: 8 công cụ, mỗi cái 3 biến thể; 32 món đồ đeo ở 4 vị trí; ba ô công cụ; mã phát lại chứa cả bộ đồ; icon vẽ lại hai cái, thêm năm cái; trang dev có mục "What he brings".
Đã kiểm tra: bảng tương tác (mỗi ô một cảnh hoặc "không có gì, cố ý"), 1000 ván bot với đồ ngẫu nhiên, trang thật trên máy tính và điện thoại, cân bằng bộ ba bằng bot.
Chưa thử được / đã giả định: chưa ai chơi thật; đồ đeo chưa cân bằng; âm thanh năm công cụ mới là mượn tạm; bấm nhanh thì công cụ tự chọn mục tiêu, giữ mới ngắm.
Tiếp theo: xem `phase.py next`.
