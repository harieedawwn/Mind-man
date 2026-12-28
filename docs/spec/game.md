# The game
A small hooded thief with a huge backpack robs places he should not be in. He has no weapon. Guards are few, strong and dangerous to each other. He reads the room, slows time, bends the room with tools, fills the backpack with chests and gets home. At home he opens them.
No story text. Landscape only, fullscreen, few words (shell.md). English in-game words, short and plain. Loot is a **chest**, never core, shard or sector.

Marks: [U] the user said it. [M] manager's choice, change it if play proves it wrong and say so in the Log.

## Loop
1. **Home** (hideout): choose place, tools, gear. 2. **Job**: rooms, chests, rising threat, leave when you dare. 3. **Unboxing**: open what you carried. 4. **Spend**: upgrades, merging, new tools. Back to 1.
A normal job is 5 to 9 minutes [M]. Retry or next job starts in under 2 seconds.

## Jobs and rooms [U: Enter the Gungeon structure]
- A place is a graph of hand-made rooms joined by corridors, picked by seed: 7 to 11 rooms, 1 or 2 branches, always one loop. Fixed jobs use a fixed seed plus hand edits; the endless mode uses new seeds [U: both].
- A room is dark and unknown until its door opens; then it is revealed at once. The minimap shows the same.
- **Common rooms never lock.** You may run through; guards follow into the next room, lose you, and go home annoyed. **Strongrooms** (good chests, marked on the door) shut behind you until their seals break. The player chooses to enter, so a locked door never feels unfair [M].
- Seals break only from guard attacks. This is the signature of the game: stand between the blow and the stone, then move. In a strongroom the first blow cracks a stone, the second breaks it; three stones to a room.
- The way out is always known and marked. The deeper the room, the better the chests.
- Rooms change between visits [U]: a job may carry one or two **conditions** (blackout, alarm, fog, broken floor, patrol change), each altering light and one rule.

## Threat [U: bag makes them angrier, then a strong one steps out, then more come]
The value you carry sets Threat 0 to 5, shown on the bag itself, not as a number.
| Threat | What changes |
|---|---|
| 1–2 | guards wake sooner, search longer, share what they saw |
| 3 | **The Warden** steps out: 2.5 s entrance, lights lean, other guards back away and watch. A duel, one very strong guard |
| 4 | beaten, broken or escaped from the Warden: pairs that cover each other start hunting |
| 5 | the place itself turns on you: doors close behind, lights die, everything awake |
Weight slows you a little (at most 12%) and lengthens your stop. The bag visibly swells and shifts.

## Death [U]
Everything carried is lost. Later upgrades soften it: an insured pocket (keeps one chest), a rescue job (the lost bag waits in the next job, once).

## The Big Job [M]
Each place ends in one strongroom with its own boss guardian and three seals only his heaviest blow can break. You prepare with **relics**: rare one-use items kept on a shelf at home, usable only here, two per attempt. Clearing it opens the next place.

## Places [U: not only fantasy, mix eras, few but good]
1. **The Vault**: stone, torches, iron. Exists, gets reworked. 2. **The Office**: a corporate floor after hours; glass, lifts, printers, sprinklers, motion lights. Same guards' roles, dressed for it. 3. **The Forge**: works inside a mountain; presses and hot floors that keep a beat. Later: an overgrown garden.
Each place brings one rule of its own, one new guard and its own light. Add a place only when the last one is good.

## Tools [U: no dash or roll; widen the skill set instead]
Three slots. Start: Swap, Barrier, Anchor. To unlock, in this order: Decoy (your shape runs on), Tether (ties two things), Push, Ping (a sound where you point), Stasis (freeze one guard or one attack), Fade (they lose you for 1.2 s), Breach (a short hole in a wall).
Every tool must touch at least two others and at least two guards in an interesting way. Focus slows time to 18% and refills from risk, never from waiting.

## Removing a guard [U: possible, only with borrowed blows]
First borrowed hit staggers. Second inside the window breaks armour and drops a part. Third takes him out of the job. He falls once, heavily, away from walls, and stays there. The window is 12 s from the last blow; broken armour stays broken. When the last guard of a room who can strike a seal is down, the room's seals crumble, so nobody is ever locked in.
