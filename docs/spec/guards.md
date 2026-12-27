# Guards: why they feel like robots, and the fix
Today each guard is a timer: idle, wind up, hit, rest, repeat. It ignores what happened, looks at nothing, wants nothing. More attacks would not help. The model below is taken from how Halo and later action games solved it (sources in notes.md).

## Five layers, in this order, each small and testable alone
1. **Senses.** Sees in a cone blocked by walls, hears steps, tools, chests and crashes. Knows only what it sensed: a last known position, not yours. So it can be fooled, and it looks where it believes you are.
2. **Mood.** calm → curious → hunting → furious or shaken → calm. Moods change for a cause you can name: found you, lost you, tricked (hit a friend, hit stone, grabbed air), friend broken, you carry a lot. Mood changes posture, pace, spacing, wind-up length and which attacks it dares. It never changes how long the "aim is fixed" moment lasts.
3. **Intent.** Picks one goal by score: search, cut off the exit, flank, drive you toward a friend, guard a chest, wait behind a corner, strike. Position first, attack second.
4. **Director** (exists as attack tokens, extend it). Hands out roles so two guards never want the same thing: one presses, one cuts off, one waits. Keeps blows apart in time, builds pressure, then allows a rest. Off-screen guards do not start attacks.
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
Lock (follows you) → Commit (aim fixed, same length every time) → Hit → long recovery. Two blows never land closer than `gap`. One floor shape per kind of danger. You can always name why you died.

## Proof
Headless scenes in `test/scenes/guards/`: hears a chest behind a wall and goes to look, not to you; loses you and searches the last place; the second guard takes the other door; a tricked Ram behaves differently for 6 s; two runs with one seed are identical. And one blind test by the user on the dev page: name each guard's temper from 20 seconds of play without attacks.
