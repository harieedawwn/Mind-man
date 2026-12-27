# Requests to change a contract
Three lines each: what, why, what you did meanwhile. The manager answers between waves.

**P05 · notes and goal text (P06).** `ui/words.js` shows the seal note in room 1 and `ui/hud.js` speaks of "the reliquary"; ask `g.level.rooms[g.room].strong` and `g.value` instead.
Why: rooms come from a seed. No reliquary; `strong` rooms have the seals, room 0 is always the gate.
Meanwhile: strongrooms are listed right after the gate, so the note still appears in one. The mute key moved from M to N, M is the map; `#minimap` brings its own styles.

**P09 → rules: a fallen guard and the wall.** `core/combat.js` `fell()`: say which way he falls (away from the nearest wall).
Why: he goes over by a body length in the way he faces; close to a wall part of him ends up inside it.
Meanwhile: he falls the way he faces.

**P09 → sound (P07): two new moments.** Event `column` (a column falls: heavy stone, 0.5 s after it three drums land) and `break` with `wounds: 2` (metal gives way and rings on the floor).
Why: both are silent now.
Meanwhile: only picture and shake.
