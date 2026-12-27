Status: CLAIMED 2026-12-27T22:29Z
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
- [ ] film sheet: every guard in calm, curious, hunting, furious, shaken; a `critic` who is not told names the mood of at least 16 of 20; one fix round
- [ ] scenes: column breaks, stops giving cover, the way through is free, replay exact
- [ ] clipcheck numbers for guards no worse than before
- [ ] posing all guards in a room costs no more script per frame than now
- [ ] 1000 bot jobs clean with the new stuck check

## Not now
- new guard models, the Warden, balance

## Log
