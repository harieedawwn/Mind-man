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
