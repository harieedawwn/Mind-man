# Requests to change a contract
Three lines each: what, why, what you did meanwhile. The manager answers between waves.

**P03 · `bag` in the snapshot's `p`.** `src/core/snapshot.js`: `bag: g.bag`.
Why: the size of the bag on his back.
Meanwhile: `view/people.js` works it out from the chests that are gone.

**P05 · `exit: g.value > 0` in the snapshot.** `src/core/snapshot.js` says `g.prize`.
Why: he may leave with any chest now, not only the great one; his relief at the gate should follow.
Meanwhile: leaving works, only that pose is missing when he carries small chests.

**P05 · `felled` on a guard who is out for the job (P04).** A strongroom opens when no guard with `spaced` and without `q.felled` is left in it.
Why: only blows break seals, so a room without attackers would keep him for ever.
Meanwhile: guards taken out of `g.guards` count too; if P04 names it otherwise, change `canStrike` in `src/core/rooms.js`.

**P05 · notes and goal text (P06).** `ui/words.js` shows the seal note in room 1 and `ui/hud.js` speaks of "the reliquary"; ask `g.level.rooms[g.room].strong` and `g.value` instead.
Why: rooms come from a seed. No reliquary; `strong` rooms have the seals, room 0 is always the gate.
Meanwhile: strongrooms are listed right after the gate, so the note still appears in one. The mute key moved from M to N, M is the map; `#minimap` brings its own styles.
**P04 → actors (P03): show `look`, `mood`, `stance` from the guard snapshot.** What: turn chest, neck and head by `look - ang` (chest a third, clamp about 1.2 rad); `mood` calm, curious, hunting, furious, shaken; `stance` kneel, stand, walk, still, stalk, search, threat, cower, trudge, dazed, felled, and the short gestures double (double take), point, stamp, scream.
Why: the rules already turn the head before the feet and choose gestures, but the picture only shows body angle, pace and place.
Meanwhile: the dev page's "Senses" layer draws the look and says mood, goal and reason.

**P04 → actors: a fallen guard and one with broken armour.** What: `stance: 'felled'` needs one heavy fall and a body that stays; the second borrowed blow needs a part that drops, and a field for it in the snapshot (the rules keep `q.wounds` 0 to 2).
Why: the snapshot shape was fixed, so a player cannot see that armour is broken.
Meanwhile: a felled guard kneels as if asleep, the second blow looks like the first.

**P04 → level and view: columns the Ram can smash.** What: columns as state (like seals) instead of the shared `level.posts`, plus an event and a broken look.
Why: it is the Ram's signature in guards.md, but posts belong to the building, are cached between runs and are baked into the picture.
Meanwhile: he crashes into columns and gets furious; the column stays.

**P04 → bots: a real "stuck" check.** What: in `test/bots/watch.js`, flag a guard with `mind.going` whose goal is over 1.2 m away and who moves less than 0.5 m in 4 s (not dazed, no gesture, not a calm one in another room).
Why: the present check reads `q.time`; for an idle guard that is now only a heartbeat of decisions, so it finds a hung mind but not blocked feet.
Meanwhile: measured once that way over 240 jobs, 176 minutes: none stuck.
