# Requests to change a contract
Three lines each: what, why, what you did meanwhile. The manager answers between waves.

**P12, for P14 and P11: how gear and chests reach home.**
- What: `GEAR` in `core/registry.js`; `register(GEAR, list)` must be called where tools are registered. Each piece has `slot: 'cloak' | 'pack' | 'boots' | 'charm'`. In `result`, `chests` is what was on his back at the end in the order taken, also when `out` is false. `job.conditions` holds only what the player asked for; `[]` leaves the choice to the seed.
- Why: `content/` may not import core, so gear cannot register itself; pocket and rescue need to know what was lost.
- Meanwhile: `tools/economy/fixtures.js` stands in for missing gear, tools and changes; a test in `growth.test.js` fails when `src/content/gear/index.js` exists and nothing is registered.

**P12, for P13: the bag of a rescue job.**
- What: a field in `job` for the bag that lies in the next job, if it should be seen and picked up there.
- Why: progression.md says it waits in the job; the contract has no place for it.
- Meanwhile: getting out of the next job brings it home by itself (`settle`).

**P14, for the owner of `core/events.js`: one event for the new tools.**
- What: `tool: type = decoy, pop, tie, snap, push, thud, ping, still or thaw; ang, x2, y2, r where it has them`.
- Why: five tools need to be seen and heard, and `emit` refuses unknown names.
- Meanwhile: `core/tool-events.js` adds it to the list when the tools load. Move the line over and delete the stand-in.

**P14, for the next sound phase: nine sounds.**
- What: own sounds for `tool.*` in `audio/cues.js` (shape leaves, shape struck, rope tied, rope snaps, push, guard thrown into something, bell, time stops, time goes on).
- Why: they borrow Swap, Barrier, the first chest and others, so two different acts can sound alike.
- Meanwhile: borrowed.

**P14, for the owner of `core/blueprint.js`: conditions a job asks for.**
- What: `makeLevel(place, seed, conditions)`; `[]` leaves the choice to the seed.
- Why: `newRun(job)` and the replay code carry `conditions`, but the building still chooses by itself.
- Meanwhile: `g.conditions` holds the wish and nothing reads it.
**P11, for the manager: what the specs should now say.**
- What: `core/events.js` gained `threat, warden, copy, return, spill, claim, lift, barred`, and `loot`/`prize` carry `kind`. On the floor a chest may also be `loose` (knocked off a back; taken at once). `game.md` and `guards.md` should name the thresholds (`TUNE.threat`), that the Warden is content with a third of the bag, and that the same trick never works on him twice in a row.
- Why: specs and event names are frozen in a wave, and without the events nothing could be shown or heard.
- Meanwhile: the entries are in `events.js`, the numbers in `content/tuning.js`; the specs are untouched. `outcomes.json` of the economy should be recorded again (`npm run sim:record`): chests have kinds now and jobs changed.

**P11, for P14: tools and the Warden.**
- What: a new tool that should be answered needs an entry in `COPIES` of `guards/warden.js` (when, and what he does); without one he ignores it. "Loose Strap" can call `spill` of `core/chests.js`.
- Why: he answers the last tool used on him with the same tool.
- Meanwhile: Swap, Anchor and Barrier are in.
