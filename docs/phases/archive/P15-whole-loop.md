Status: DONE
Needs: P11, P12, P13, P14, P16
Touches: src/**, test/**, tools/**, docs/BALANCE-LOG.md
Model: Opus 5.6 · low — cross-module judgement by fresh eyes; must not be a session that built any of it
Chain: no
Deploy: yes
Read: docs/spec/balance.md, docs/spec/testing.md, docs/spec/contracts.md

# P15 · The loop as one game: balance and tester pass

## Goal
Job, home, unboxing, spending, next job: one game that pulls into another round and stays fair for the first hour.

## Fixed
- As P08: first measure, then one change at a time with its line in `docs/BALANCE-LOG.md`; then the hostile list, only what is new since P08: the seams between job and home, saves in the middle of everything, and replays with loadouts. Report gaps, wrong or lost data, missing edge cases; skip style; fix, each beginning with a failing test.
- Join the economy run and the job bots: bots that spend what they earn, 50 jobs in a row.
- Known: the first job is still got out of 98 times in 100 by careful bots (wanted 60 to 70); being greedy pays a good player 0.5 to 1.1 times, wanted a little over 1.
- The user's "Played jobs" in `docs/INBOX.md`, if there are any, weigh more than bots.

## Done when
- [x] both tables printed, targets met or the reason written
- [x] every item of the hostile list has a line: tried how, result
- [x] 10 careers of 30 jobs with growth clean, replays exact (CI plays 1000 single jobs)
- [x] at most eight questions of taste for the user, each with a link to the moment

## Not now
- new content

## Log
**What changed**
- Rules: every step of heat adds one guard to every room (as far as it has places). Nothing else in the numbers: what was tried and taken back is in `docs/BALANCE-LOG.md`.
- Bots: `npm run careers` joins home and job (`test/bots/career.js`): real jobs with what he owns, an evening at home, the next job. It replays every job and checks every record. The first job of the table is now played in building 0; "greedy" stops at the last armour, the old plan is "reckless"; people at home fit the changes they own; a finishing bot walks up to guards who have not seen him.
- `outcomes.json` recorded again.

**Hostile list, what is new since P08**
| Tried | How | Result |
|---|---|---|
| Ram tied by Shared Fate runs into his friend | careers, jobs 14 and 20 | **bug**: felled, he was "dazed" for ever; only broken, he was down twice. Fixed, two scenes |
| toolsmith while a chest lies open | `home-anyhow.test.js` | **bug**: the same tool or change could be bought and then kept, one of them for nothing. Fixed |
| the same building again (Grudge) while its lost bag waits | same, 60 people pressing everything, 400 turns each | **bug**: two chests with one seed, so the same content twice. Fixed |
| two lost bags with Long Memory | same | **bug**: the second pushed out the first, against its line. Fixed: both wait |
| game open in two tabs | `seams` in `test/smoke/home.js` | **bug**: the older tab wrote its old record over the new one. Fixed: it reads again when the other writes |
| page closed in the middle of a job | `seams` | same building waits, nothing lost |
| home from the pause menu | `seams` | not finished, nothing paid or lost (question 6) |
| the end of a job told twice | `seams` | pays once |
| closed at any moment at home | `home-anyhow.test.js`, reload among the turns | record unchanged |
| replays with tools, changes, gear, conditions, heat | careers, all 300 jobs | exact |
| replay code that is garbage | page | game opens |

**Balance**: both tables and the reasons for every missed target are in `docs/BALANCE-LOG.md`.

**Questions for the user**: `docs/phases/P15-moments.md`, six, five with a link to the moment.

**Assumed, not tested**
- One job running in two tabs pays once, in the tab that ends first; the other one brings nothing.
- The first job stays gentle (99 %) until real first jobs are in the diary. There were no "Played jobs" in the inbox.
- The heat change is within the error of what was measured (67 to 62 %, 150 jobs).
- The final balance table was run just before the Ram fix; its bots carry the three first tools, so no Shared Fate. The two weak rows were measured alone.
- Fallback for the threat alert "next door" is missing in building 0: its rooms name no neighbours. Not changed.

### Friction
- Longest: looking for one number that makes the reckless plan pay. Six tries of 150 jobs, none mattered; asking whether the plan was a sensible person answered it in one.
- Wrong: the "first job" row never played the first job, and the economy bots never fitted a change, which hid the Ram bug.
- Missing: a balance command for one or two groups; I used a script of my own.
- Failed: hunters later, no shorter rests, one attacker in corridors, armour after the Warden, deeper rooms worth more.
- Shares: reading 30 %, measuring and balance 40 %, tests and fixes 30 %.

### Report
**Đã làm** · Bot chơi trọn vòng đi làm, về nhà, tiêu tiền, đi tiếp; sửa 5 lỗi; độ khó cao thêm lính ở mọi phòng. · **Đã kiểm tra** · 10 sự nghiệp x 30 màn sạch, 300 lần phát lại đúng, 1000 màn bot sạch, các đường nối trên trang thật. · **Chưa đạt** · màn đầu 99 % thoát (muốn 60 đến 70), độ khó 2 là 62 %, đấu Warden 33 giây. · **Cậu cần làm** · 1. Trả lời sáu câu trong docs/phases/P15-moments.md. 2. Chơi vài màn rồi dán "Played jobs". · **Tiếp theo** · hết phase sẵn sàng; P16 còn chờ manager chọn cách xử lý thân lính thò ra.
