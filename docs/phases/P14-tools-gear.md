Status: CLAIMED 2026-12-28T01:45Z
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
- [ ] a table of tool against tool and tool against guard with what happens, every cell a scene or "nothing, on purpose"
- [ ] 1000 bot jobs with random loadouts clean, replays exact
- [ ] `npm run balance` with sets of three: no set 10 points above the rest, no tool below 25% use where carried
- [ ] icon sheet read blind by a `critic`; one fix round
- [ ] every tool, change and piece can be given on the dev page

## Not now
- Fade and Breach, prices and unlocking (P12), the look of gear on him

## Log
