# Balance log
One change, one line. Measured with `npm run balance` (people with human limits, `test/bots/people.js`), 60 to 100 jobs a group unless it says otherwise, so a single number is sure to about 10 points. "Usual" = average player, three common rooms and one strongroom, heat 0.

| Date | What | From → to | Why | Measured |
|---|---|---|---|---|
| 27 Dec | Headsman aims ahead of a runner (`lead`) | 0 → 1.25 s | whoever ran was never hit: 1 blow in about 270 | he hits runners; usual gets out 98 → 87 % |
| 27 Dec | stones in a strongroom | 2 → 3 | open after 19 s, target 40 to 75 | 23 s; usual 86 → 79 % |
| 27 Dec | common room: chests | 1 to 2 → every mark (2 to 3), same worth together | nothing to do in a room | 9.5 → 12 s |
| 27 Dec | common room: pressure by depth | round → up (deep rooms get two sooner) | hardly any blows in common rooms | usual 80 → 74 % (within the error) |
| 27 Dec | first attack after being seen (`FIRST`) | 0.8 → 0.4 → 0.8 s | same | no effect, taken back: it would only have been unfair |
| 27 Dec | Ram aims ahead (`lead`) | 0 → 0.5 s | 45 % of blows are his and almost none hit | at 1.0 he alone made 50 % of deaths, so half |
| 28 Dec | strongroom crews | cost 4 to 5 → 5 to 6, new: Headsman, Ram and Shade | 84 % opened it, target 60 | 79 % |
| 28 Dec | heat brings guards and shorter rests | speed only → one more in strongrooms (heat 1, 3), in common rooms (2, 4), rest 2.2 s / (1 + heat / 2), one more attack at once per two heats | heat 0 to 6 made no difference at all | good player 81, 78, 74 % at heat 0, 2, 4 |
| 28 Dec | stones of a strongroom crack, then break | 1 → 2 blows | the room was over before the danger added up; more guards or less rest changed little | 22 → 47 s, opened by 87 → 60 % |
| 28 Dec | a crack does not anger the guard, only a break | furious at each blow on stone → at each stone | six blows land on stone per room now, he would be furious without end | not measured alone |
| 28 Dec | Shade's circle | 1.9 → 1.75 m | half of all deaths were his | 12 of 23 deaths → 7 of 22 |
| 28 Dec | guards who stood still (walls, holes, nobody presses) | see the Log of P08 | faults, not taste | jobs without end 6 → 2 of 2100 |
| 28 Dec | three deaths in one room | nothing → one guard fewer, never the last who can break a stone | rule 6 of balance.md | scene |
| 28 Dec | Threat (`TUNE.threat`) | none → steps at 60, 200, 650, 650 with the Warden behind him, 1300 | greed cost a good player almost nothing | good, greedy against usual: 0.82 → 0.49 |
| 28 Dec | the Warden walks | 3.1 → 3.5 m/s, never as fast as the heaviest bag; second throw every other time | he lost everybody within half a minute | duel 38 s for good and greedy |
| 28 Dec | common room: one crate, the others strongboxes worth 1.6 crates, 0.7 s beside each | crates only → | a moment of standing still | 12 → 14 s, blows 0.13 → 0.20; usual 67 → 58 % |
| 28 Dec | common rooms: pressure at least 2, or always 3; lifting 1.1 s | tried, taken back | first job is too safe | first job 98 to 100 % in every case |
| 28 Dec | last step of Threat; seconds until the first pair, between pairs | 1100 → 1300; 5, 14 → 10, 24 | with P14's tools in, greed brought home less than the usual plan (0.81 to 0.86) | 0.52 of the chance, 1.10 times the worth, 150 jobs each |
| 28 Dec | a guard who cannot get his turn for 1.5 s gives up the blow | waited for ever → | one Ram hung in a crowd (job 806) | scene of bots, job 806 clean |

## Targets missed, and why
Last run, 28 Dec 2026, 200 jobs a group, all of P11 and P14 in:
```
                                               target     now    last
first job, careful: gets out                  60-70 %     100      99  MISSED
usual job, average: gets out                  45-55 %      66      61  MISSED
usual job, good, heat 2: gets out             45-55 %      74      79  MISSED
strongroom opened by those who enter             60 %      65      60  
common room he searches, seconds                10-15      14      14  
common room, blows                                0-1    0.20    0.19  
strongroom, seconds until open                  40-75      47      45  
duel with the Warden, seconds, good and greedy      40-60      36      36  MISSED
Focus empty per strongroom                    about 1    1.08    1.07  
deaths by the headsman                     under 40 %      30      32  
deaths by the headsman where he is          over 10 %      35      38  
deaths by the ram                          under 40 %      24      23  
deaths by the ram where he is               over 10 %      34      34  
deaths in the pull of the lodestar          over 10 %      33      40  
deaths by the shade                        under 40 %      45      45  MISSED
deaths by the shade where he is             over 10 %      59      61  
deaths by the warden                       under 40 %    0.83    0.00  
deaths by the warden where he is            over 10 %     100    0.00  
swap used, average player                   over 25 %      99      99  
barrier used, average player                over 25 %      69      61  
anchor used, average player                 over 25 %      87      88  
weak: chance to get out, greedy / usual     about 0.5    0.00    0.00  MISSED
weak: worth brought home, greedy / usual      under 1    0.00    0.00  
good: chance to get out, greedy / usual     about 0.5    0.48    0.42  
good: worth brought home, greedy / usual       over 1    0.96    0.81  MISSED
1 never finished: usual 143
1400 jobs, 200 per group, in 206s. One group is sure to about 7 points.
```
- **First job, careful: 100 %.** He takes two rooms and is out after 43 s with 0.3 blows a room; it takes three to stop him. Three guards' worth of pressure in every room left him at 98 %. Rooms cannot do it: less armour, a third room before the way out pays, or somebody who hunts him at step 2 could. A choice for P15. The bot also knows every rule; a new person does not.
- **Usual job 66.** It was 58 before P14's tools and the shorter way for guards far off; both make him safer or them more scattered.
- **Greed.** Good: half the chance, and it brings home about as much (0.96 here, 1.10 in 150 other jobs: within the error, so call it even). To make it clearly pay, raise the last step or the reliquaries. Weak: greedy means strongrooms, and he cannot open them.
- **Duel 36 s, target 40 to 60.** Bots run from him instead of fighting; most duels end because he loses them.
- **Deaths by the Warden 1 %** of all: bots read a lone attacker easily, and he knocks chests loose rather than killing. The row "where he is" stands on one or two deaths.
- **Shade 45 % of deaths.** Up from 34 with P14's tools, which answer lanes better than circles. For P15.
- 1 of 1400 never finished: usual, building 143, not looked into.

## P14, sets of three tools
- `tools/swap.js` cooldown 5 to 7 s: with Swap 8.8 points more got out than without; after it 6.9, in the last sample level with the rest.
- `tools/push.js` cooldown 6 to 5 s: with Push 5.1 points fewer got out; in the last sample 62 %, like the others.
- Bots use Barrier and Stasis on a fixed aim also when walking would do (`answer` in `test/bots/people.js`): Barrier 24 to 60 %, Stasis 22 to 42 % of jobs that carry them.

**28 Dec 2026, corridors.** Guards may now strike in corridors and at him in one (`meets`, `faces` in `core/senses.js`); before, a hero in a corridor could not be attacked at all. 350 jobs, before and after: usual job, average player, gets out 66 % to 48 % (wanted 45 to 55); good at heat 2: 70 % to 60 %; first job, careful: 98 % both.
