# Balance
The game is balanced when decisions are, not when numbers are equal. The user calls this very important. Two questions rule: "was it my fault?" and "was more greed worth it?"

## Targets [M] (first guess, corrected by real play)
| | Target |
|---|---|
| First job ever, careful new player | gets out with something 60 to 70% of the time |
| Usual job at the player's level | 45 to 55% get out; strongroom 60% of those who enter |
| Common room | 10 to 15 s, 0 to 1 blow taken by an average player |
| Strongroom | 40 to 75 s; Warden 40 to 60 s |
| Armour | 3; mistakes end a job, one mistake never does |
| Focus | empty about once per strongroom; risk refills most of it |
| Cause of death | no guard above 40% of deaths, none under 10% where he appears |
| Tools | each used in 25% or more of jobs that carry it; no set of three wins 10 points more than the rest |
| Greed | carrying twice the value about halves the chance to get out, and still pays on average for a good player, not for a weak one |

## How
1. **Budgets first.** Each guard has a pressure cost; a room has a pressure budget by depth and place; combinations that multiply each other cost extra. A room's budget decides who is in it, chance does not.
2. **Bots with skill** (`test/bots/people.js`). Three levels made of human limits: reaction 450, 300 or 220 ms, aim error, how many dangers they can follow at once (1, 2, 4), whether they bait seals, and how many blows they misread (30, 14, 6 %: an assumption). Each plays a plan: careful (two common rooms), usual (three and a strongroom), greedy (all he finds, until one armour is left), reckless (all he finds). The first job is played in building 0, like everybody's. `npm run careers` joins this to the home: they spend what they earn and go again. The five characters of `brains.js` look for faults and are too odd to judge balance by. `npm run balance` plays thousands of jobs and prints one table: the targets above beside the measured numbers, and what changed since the last run.
3. **Real players count more than bots.** The game records, on the device only, room times, causes of death, tools used, value carried (`core/diary.js`, the last 40 jobs). The dev page shows them under "Played jobs" and "copy" sends them along. The user's own ten jobs correct the bots.
4. **One change, one reason, one line** in `docs/BALANCE-LOG.md`: number, from, to, why, measured effect.
5. Difficulty grows by new combinations and less time to read, then by speed; never by more life or shorter fixed-aim moments. Heat ("go again, harder") follows this: `reinforce` in `core/state.js` adds guards, `core/director.js` shortens the rests, `guards/brain.js` the waits.
6. Help without shame: after three deaths in the same room, one guard fewer, quietly (`thinOut` in `core/state.js`).
