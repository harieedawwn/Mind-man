# Guards: minds, not timers
A guard notices, doubts, believes, wants, and can be fooled. The model is taken from how Halo and later action games solved it (sources in notes.md).

Where it lives: `core/senses.js` (sight, noises, belief), `core/mood.js` (causes, reaction delay, tricks), `core/director.js` (parts, spacing, rest after three blows), `core/attention.js` (order of thinking), `guards/intent.js` (goals with scores and reasons), `guards/nav.js` (ways and exits), `guards/brain.js` (body and blow). One file per guard holds his attack and his `temper` table. His memory is `q.mind`; what they share is `g.wits`.

Numbers of the first version: cone 54 degrees each way and 15 m when calm, 86 degrees and 20 m when hunting; steps carry 5 m, tools 7, chests 11, crashes 14, and 70% of that behind a wall; a trick is remembered 6 s; 12 s out of his room and he goes home, 24 s while he still sees you.

## Five layers, in this order, each small and testable alone
1. **Senses.** Sees in a cone blocked by walls, hears steps, tools, chests and crashes. Knows only what it sensed: a last known position, not yours. So it can be fooled, and it looks where it believes you are.
2. **Mood.** calm → curious → hunting → furious or shaken → calm. Moods change for a cause you can name: found you, lost you, tricked (hit a friend, hit stone, grabbed air), friend broken, you carry a lot. Mood changes posture, pace, spacing, wind-up length and which attacks it dares. It never changes how long the "aim is fixed" moment lasts.
3. **Intent.** Picks one goal by score: search, cut off the exit, flank, drive you toward a friend, guard a chest, wait behind a corner, strike. Position first, attack second.
4. **Director.** Hands out roles so two guards never want the same thing: one presses, one cuts off, one waits. Keeps blows apart in time, builds pressure, then allows a rest. Off-screen guards do not start attacks.
5. **Body.** Everything above is visible: head and chest turn to the target before the feet, a double take, a pointed blade to a friend, a stumble, an angry stamp, breathing. Reaction delay 0.2 to 0.4 s, never two guards on the same frame.

## Order, not noise [U: random must be orderly]
No dice for behaviour. Variety comes from cause and situation; ties are broken by a seeded number from the room, so a replay is identical. **At most one signature habit per guard**, learnable in one meeting:
| Guard | Wants | Temper | Signature | When tricked |
|---|---|---|---|---|
| Headsman | to be exact | cold, proud | walks, never runs; closes the angle so the wall helps him | drops the pause between two blows, once |
| Ram | to hit something | short fuse | smashes columns, so cover shrinks | charges twice in a row, the second one blind |
| Lodestar | to hold you in place | timid, clever | keeps a friend between you and him | flees, throws his ring to cover it |
| Shade | your back | patient, cruel | stands still where you will be; vanishes when watched | shows itself, screams, everyone comes |
| Warden | the bag | respects a good trick | copies the last trick you used against you | salutes, then stops holding back |

They work together through one shared rule each: the Ram uses the Lodestar's pull; the Shade waits behind the Headsman's lane.

## Fairness that stays
Lock (follows you) → Commit (aim fixed, same length every time) → Hit → long recovery. Two blows never land closer than `gap`. The Headsman and, half as much, the Ram aim ahead of a hero who runs (`ahead` in `guards/brain.js`): whoever changes direction once the aim is fixed is safe, whoever runs straight on is not. One floor shape per kind of danger. You can always name why you died.

## Families
`core/families.js`: `q.family` is `watch` or `plinths` (common rooms, half each by seed), `locks` (strongrooms and the prize room) or `stayed` (whoever comes from outside, and the Warden). It is set when a guard is made, follows from the room, and is in the snapshot and in every event that carries a guard's id. A guard's own entry `<job>.<family>` (`guardOf`) may give him another blow: spec/moves.md. `addGuard` and the dev page take `ram.locks` to dress one anywhere.
- **Plinths** at rest (`atRest`: calm and on their post) do not walk, turn or look about; their senses work as anyone's. Whatever wakes one first sends `wake` with `stir`: stone grinds, and he does nothing for 0.55 s and his own reaction time. At rest he faces the camera, so the lit name plate shows; the honest plinths among the columns of common rooms (`posts` with the kind `plinth`) have a dark one.
- **Locks** stop at their door (`stepped` in `guards/brain.js`), a charge too, and take the threshold for any goal beyond it. One who was put outside by a tool goes straight home.
- **Thieves who stayed** drop their chest (75) where they fall.
A room has one family. Thieves who hunt him may walk into any common room.

## Columns
`core/columns.js`: columns are state (`g.columns`, in the order of `level.posts`), like seals. The Ram's charge breaks the one it ends in: event `column`, no more cover, no more obstacle, stays broken after a retry. A room may lose a seeded number of them (`g.spare`), at least one of two and never more than half; the others hold. Ask `g.columns` with `hp > 0`, never `level.posts`, for anything that stands in the way.

## Ways
`guards/nav.js`: a goal behind something shut becomes the nearest place on this side of it (`withinReach`), so he walks up to the door and waits. Friends who meet pass on the same side; pushing in a narrow gap for 0.7 s lets him squeeze by. A friend who already stands on the goal counts as arrived, and so does the nearest he can get to it. Whoever could strike but had no chance for 8 s presses, so nobody holds a place for ever. The bots fail a job when a guard on his way gets nowhere for 4 s.

## Proof
Headless scenes in `test/scenes/guards/`: hears a chest behind a wall and goes to look, not to you; loses you and searches the last place; the second guard takes the other door; a tricked Ram behaves differently for 6 s; two runs with one seed are identical. And one blind test by the user on the dev page: name each guard's temper from 20 seconds of play without attacks.

## Corridors
A corridor is no room, and nobody is safe in it: within 13 m, and seen, a guard strikes there as in a room, and all tools and Focus work there too (`meets`, `faces` in `core/senses.js`). Never compare `q.room` with `g.room` to ask whether two are in the same fight.
