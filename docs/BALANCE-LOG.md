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
| 28 Dec | every step of heat | strongrooms +1 at heat 1, 3, common rooms +1 at 2, 4 → one more guard in every room per step | heat 1 and 2 hardly cost a good player anything and pay a strongbox or a reliquary | good, heat 2: 67 → 62 % (same 150 buildings; within the error) |
| 28 Dec | the plan "greedy" in `people.js` | went on with one armour left → goes home then; the old one is now "reckless" | a good player who carries 1000 and has one armour left leaves; the question is whether greed pays for him | good: greedy 63 % out, 1.1 times the worth; reckless 15 to 17 %, 0.4 times |
| 28 Dec | the row "first job" | random buildings → building 0, the one made by hand, where every player begins | the bots could not even enter it (crash) | 98 → 99 % |
| 28 Dec | tried for the reckless, taken back: hunters at 18 and 45 s for 10 and 24; no shorter rests from Threat; one attacker at a time in corridors; an armour back after the Warden; deeper rooms worth more | - | reckless was at 15 % | each 17 to 29 %: danger after step 3 comes from everywhere, no single number holds it |

## Targets missed, and why
Last run, 28 Dec 2026 (P15), 150 jobs a group. The two rows of the weak were measured again alone with the reckless plan (28 % against 0 %).
```
                                               target     now    last
first job, careful: gets out                  60-70 %      99      98  MISSED
usual job, average: gets out                  45-55 %      59      48  MISSED
usual job, good, heat 2: gets out             45-55 %      62      60  MISSED
strongroom opened by those who enter             60 %      66      54  MISSED
common room he searches, seconds                10-15      14      13  
common room, blows                                0-1    0.20    0.21  
strongroom, seconds until open                  40-75      49      51  
duel with the Warden, seconds, good and greedy      40-60      33      31  MISSED
Focus empty per strongroom                    about 1    1.15    0.93  
deaths by the headsman                     under 40 %      35      33  
deaths by the headsman where he is          over 10 %      44      41  
deaths by the ram                          under 40 %      27      30  
deaths by the ram where he is               over 10 %      38      38  
deaths in the pull of the lodestar          over 10 %      36      45  
deaths by the shade                        under 40 %      34      35  
deaths by the shade where he is             over 10 %      46      62  
deaths by the warden                       under 40 %    3.36    2.17  
deaths by the warden where he is            over 10 %      50    0.00  
swap used, average player                   over 25 %      99     100  
barrier used, average player                over 25 %      75      70  
anchor used, average player                 over 25 %      83      82  
weak: chance to get out, greedy / usual     about 0.5    0.00    0.00  MISSED
weak: worth brought home, greedy / usual      under 1    0.00    0.00  
good: chance to get out, greedy / usual     about 0.5    0.82    0.32  MISSED
good: worth brought home, greedy / usual       over 1    1.11    0.51  
1050 jobs, 150 per group, in 122s. One group is sure to about 8 points.
```
Careers (`npm run careers`, 10 lives of 30 jobs, spending at home in between):
```
career                 jobs     out %  worth home  seconds  gear  changes  steps
0 average, usual         30        57         346      119   8.8      3.1   13.5
1 good, reckless         30        10         222      154   6.7      4.1   11.3
2 weak, careful          30       100         258       43   7.6      1.8   14.0
3 good, usual            30        93         703      117  10.5      5.1   19.4
4 average, greedy        30        47         299      121   9.0      2.9   13.7
5 average, usual         30        47         237      116   9.2      4.5   12.0
6 good, reckless         30         3          76      138   4.7      3.5    8.1
7 weak, careful          30       100         263       42   8.4      1.4   12.7
8 good, usual            30        87         897      132  10.5      2.7   19.2
9 average, greedy        30        70         699      147  12.0      5.8   20.0
jobs 1 to 10            100        56         397      125   3.5      2.0    7.2
jobs 11 to 20           100        69         465      108   9.7      4.0   15.7
jobs 21 to 30           100        59         337      106  13.0      4.5   20.2
ok  10 careers, 300 jobs
```
- **First job, careful: 99 %.** The first building teaches: one guard, then one, and the way back stays open. Two crates and out after 38 s, hardly a blow. Rules strong enough to catch this bot would catch far more real newcomers, who do not know the rules as he does. Left alone until real first jobs are in the diary; question 1 for the user.
- **Usual job 59**, 48 and 54 in samples of 50: 55 to 58 together, at the upper edge. Not touched.
- **Good, heat 2: 62.** One more guard per room and step is all the places of a room allow; faster is not an answer (rule 5 of balance.md).
- **Strongroom opened 66.** 54 in the last run, 60 to 68 before: within the error.
- **Greed.** It pays a good player 1.1 times, if he stops at the last armour. The chance falls to 0.8, not to half: the half is met only by who never stops, and he brings home 0.4 times as much. Knowing when to stop is the skill, so this stays.
- **Weak and greedy: 0 %.** He cannot open strongrooms, and one shut behind him is the end. Question 5.
- **Duel 33 s.** Bots run and he loses them. Question 4.
- **Growth** lifts the chance from 56 to about 60 to 70 %. Those who can ask for heat do.

## P14, sets of three tools
- `tools/swap.js` cooldown 5 to 7 s: with Swap 8.8 points more got out than without; after it 6.9, in the last sample level with the rest.
- `tools/push.js` cooldown 6 to 5 s: with Push 5.1 points fewer got out; in the last sample 62 %, like the others.
- Bots use Barrier and Stasis on a fixed aim also when walking would do (`answer` in `test/bots/people.js`): Barrier 24 to 60 %, Stasis 22 to 42 % of jobs that carry them.

**28 Dec 2026, corridors.** Guards may now strike in corridors and at him in one (`meets`, `faces` in `core/senses.js`); before, a hero in a corridor could not be attacked at all. 350 jobs, before and after: usual job, average player, gets out 66 % to 48 % (wanted 45 to 55); good at heat 2: 70 % to 60 %; first job, careful: 98 % both.
