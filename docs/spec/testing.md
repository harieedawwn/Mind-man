# Testing like a good tester, cheaply
The rules run without a screen, thousands of times faster than play. So machines check everything that has a right answer, and the user is asked only what needs taste.

| Level | When | Limit | What |
|---|---|---|---|
| **Quick** `npm test` | before every push, by `check.sh` | 20 s | unit tests, scenes, 40 bot jobs, budget and import rules |
| **CI** | every push, free | 5 min | 1000 bot jobs over all rooms and conditions, page smoke on a phone, a small phone (both landscape) and desktop, `clipcheck` if actors changed |
| **Balance** `npm run balance [jobs]` | after a change to numbers | 1 min per 600 jobs | people with human limits (`test/bots/people.js`), targets of balance.md beside what was measured |
| **Careers** `npm run careers [lives] [jobs]` | after a change to growth or gear | 2 min for 10 x 30 | the same people earn, spend and go again; every job replayed, every record checked |
| **Tester pass** | once per wave, fresh session | one session | plays with a charter, below |
| **User** | once per wave | 10 min | a short list of taste questions with links |

- **Scenes**: `scene('Ram hits a column', s => s.room('two-columns').guard('ram').run(3).expect(...))`. One rule per scene, reads like a sentence. A bug fix starts as a failing scene.
- **Bots with characters**: rusher, greedy, coward, wanderer, masher (every button at the worst time). Always checked: nobody inside a wall or outside the room, nothing not-a-number, job can be finished, two blows never too close, every death has a cause, no guard stuck longer than 4 s, no state without a way out, the same seed gives the same result.
- **Every failure prints a replay code** (seed, room, inputs). `?dev&replay=<code>` plays it back at any speed; `&last=8` begins eight seconds before its end. The game has "Copy bug report", which gives the same code: the user pastes it, a worker sees exactly what happened. No bug is described in words when it can be replayed.
- **Hostile list** for the tester pass: tool used in the same tick as death, pause, room change and loading; swap onto a door line; two guards on one spot; bag dropped in a doorway; screen turned mid-aim; tab hidden for an hour; 20 fps; both thumbs plus a third finger; save from an old version; storage blocked. As tests: `test/scenes/hostile.test.js` (rules) and `test/smoke/hostile.js` (page); the seams between job and home: `seams` in `test/smoke/home.js` and `test/unit/home-anyhow.test.js`.
- Tests are written against rules, not pixels. Images: one contact sheet per round.
- No test for its own sake: if a check has not failed in two waves and guards nothing dangerous, remove it.
