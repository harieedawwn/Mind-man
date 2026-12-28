# Moves: sixteen guards, sixteen blows
The user, 28 Dec 2026: keep every guard, old and new; no two with the same attack; a guard need not stay in the role of his body, if he plays it well.
A guard is `<job>.<family>`. The **job** is his body, gait and brain (temper, `keep`, parts of the hunt). The **move** is his blow. His own file is `src/guards/moves/<move>.js`, registered with the id `<job>.<family>`; `guardOf(q)` finds it, the entry of the job is the fallback. **Copy `quake.js`: it is the finished example**, with its scenes in `test/scenes/moves.test.js`.

## What is already made (do not redraw)
- Picture of all: `docs/ref/moves.jpg` (lock, commit, fire, fire, rest).
- Body: `src/actors/moves.js` has lock, commit, fire and rest of every move below as poses. Put `move: '<name>'` in the guard's file and he does it. See any of them with `node tools/moods.mjs --who shade.locks --set blow --move snare --out sheet.png`. The phases of a pose follow `q.p`, so time your blow to them.
- Floor warnings (`src/view/warnings.js`): `lane {x,y,ang,len,w}`, `circle {x,y,r}`, `fan {x,y,ang,r,wide}`, `band {x,y,r,inner}`, `field`, `many {x,y,parts}`.
- Things (`src/view/missiles.js`), from `g.things`: `slab key coin hook snare`, fields in its header. The rules own `g.things`; the view only draws.
- Effects: `land` and `wave` (cracks, jumping stones). `strike.<move>` looks for its own effect; reuse `crack`, `slam`, `dust`, `gold`, `rubble`, `wave` by adding a line to their `on`.

## Laws for every move
1. Lock follows, commit is fixed for the same time in every mood, then the blow, then a long rest. The floor shape shown is exactly the area that hurts.
2. A blow hurts friends and cracks seals as it hurts him (`strike` in `core/combat.js`). That is how guards are removed; a move that cannot hit a friend must give the player something else (written in the table).
3. Stone, Barrier and columns stop what goes through the air at body height; not what falls from above.
4. Every tool has an answer to every move, and the answer is a scene. Swap: they trade places, the blow stays aimed. Stasis: it hangs. Decoy and Ping: he aims at them. Push turns or shifts it. Tether drags.
5. Nothing hits him from outside the picture. Nothing takes control from him for more than 0.8 s.
6. `spaced: true` for what costs a heart, so blows keep apart.
7. Cause of death in one line: "Pinned by the Pillar".

## The sixteen
Times: lock · commit · fire · rest in seconds. Distances in metres. All first values: tune by play and bots, keep the idea.
| id | Name | Move | What happens | Times | How he is played against |
|---|---|---|---|---|---|
| headsman.watch | The Headsman | long cut | done | | stand so a friend is in the lane |
| ram.watch | The Ram | charge | done | | lead him into stone, seals, friends |
| lodestar.watch | The Lodestar | ring | done | | his pull bends a charge |
| shade.watch | The Shade | from below | done | | it comes up where you were |
| headsman.plinths | The Pillar | `topple` | falls full length, lane 5 x 1.7. Then lies there for 60 % of the rest **as a wall**: nobody walks or shoots through him, blows stop at him | 1.1 · .55 · .35 · 2.4 | cover you make yourself; a friend charging into him breaks him |
| ram.plinths | The Altar | `quake` | **done, the example**: circle 2.2, then a band 3.5 to 5.6, safe between | 1.05 · .55 · .95 · 1.7 | stand in the gap, friends do not know it |
| lodestar.plinths | The Bracket | `hurl` | tears up a slab, throws it in a high arc over walls and friends to where he will be; circle 1.5. **The slab stays 9 s as a post** (`g.things`, blocks like a column, breaks at one blow). Two slabs per Bracket at most | 1.0 · .5 · .7 flight · 1.6 | cover for free, and the first blow on it is wasted |
| shade.plinths | The Herm | `creep` | moves only while he is **not looked at**: the hero looks where he runs (60 degrees each way). Looked at, he is stone and cannot be hurt. Unseen 4.6 m/s, silent, a grind at every start. In reach: fan 2.2, 150 degrees. No noticing distance: he comes from anywhere in the room | .45 · .45 · .3 · 1.5 | running away is what lets him come; walk toward him; a friend's blow finds him when he strikes |
| headsman.locks | The Door | `slam` | hinge = one edge of his body. Swings a fan of 120 degrees, r 3.2, stops, swings back over the same fan 0.45 s later | 1.0 · .5 · .9 · 1.6 | step in behind the first swing and out; behind the hinge is safe |
| ram.locks | The Padlock | `shackle` | throws his hook along a lane 9 x .8 at 16 m/s. Whatever it meets first, hero, guard, chest or seal, is hauled to 1.6 m before him in 0.6 s, then he snaps shut: circle 1.7. The hook does not hurt, the snap does | .95 · .5 · .55 + haul · 1.9 | put a friend in the lane: he hauls him in and breaks him. Any jump tool frees the hero |
| lodestar.locks | The Ring of Keys | `boomerang` | three keys on lanes 25 degrees apart, 7.5 long, .7 wide; they hang there .35 s and come back **to where he is now**, faster | 1.0 · .5 · .55 out, .4 back · 1.3 | moved by Push or Swap he pulls the keys through whoever is between |
| shade.locks | The Picklock | `snare` | does not strike. Lays a snare every 4 s where the hero is likely to go: doors, chests, seals; at most 4. Whoever steps in, hero or guard, stands still .8 s and it snaps loudly. Seen: a small bright plate. Flees when near | .7 · .3 · .2 · .6 | lure a Ram over one: he trips and is dazed. `spaced: false` |
| headsman.stayed | The Trunk | `trade` | points at him, a thin line joins the two; at the blow they **change places**, and .35 s later he cuts a circle of 2.0 round himself | 1.1 · .5 · .35 · 1.9 | know what aims at him, it will hit you; or stand so that he lands in a friend's lane |
| ram.stayed | The Sack | `scatter` | spits what he swallowed: fan 5.5, 70 degrees, 9 coins at 15 m/s, each with a gap a body fits through at the far end. Coins stay 6 s and are worth 2 each | 1.1 · .55 · .4 · 2.2 | far out there are gaps; each volley makes him poorer and you richer |
| lodestar.stayed | The Magpie | `snatch` | climbs (cannot be hit), dives along a lane 10 x 1.2. Hits: no heart, but the **best loose chest leaves the bag** and he flies for the farthest door. 7 s to stop him; a blow, Push, Tether or Stasis makes him drop it. Escaped: it lies in his home room | 1.1 · .5 · .55 · 1.4 | a chase inside the fight. Diving at nothing he crashes, 2 s |
| shade.stayed | The Heir | `copies` | three of him start from one spot, 20 degrees apart, and run lanes 6 x .9. Only one has his eye lit and hurts; the others are smoke | .6 · .5 · .5 · 1.5 | read the eye; Focus shows it in peace |
| warden | The Warden | his own | done | | |

## Notes for the difficult ones
- **topple**: while he lies, `g.bars`-like: add his length as a segment to what `blockedBy` and `sight` ask, through one function for "temporary stone" that `hurl` uses too. Never let him fall onto a door line or into a wall: shorten the lane with `reach()`.
- **creep**: "looked at" is a rule: angle from the hero's `ang`, `sight`, and within 14 m. His stillness must survive replays: no timers from the view.
- **boomerang, hurl, scatter**: one small file `src/core/things.js` moves and ends all of them (`{ k, x, y, z, ang, spin, vx, vy, t, owner }`), is cleared by `clearRoom`, is in the hash. No other place writes `g.things`.
- **snatch**: uses the same way out of the bag as the Warden's knock (`drops`), never the prize, and never a chest from an insured pocket.
- **trade**: places through `placeSafe`; both keep facing where they looked. Not while a strongroom's wall is moving.
