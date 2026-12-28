Status: DONE
Needs: none
Touches: src/growth/**, src/content/goods/**, src/content/hideout/**, src/content/relics/**, src/core/save.js, test/unit/growth*, test/unit/save*, tools/economy*, package.json
Model: Opus 5.6 · medium — the reason to play again; data and rules that everything later stands on
Chain: no
Deploy: yes
Read: docs/spec/progression.md, docs/spec/contracts.md, docs/spec/balance.md

# P12 · What he owns, and why it is worth it

## Goal
The user asked for many upgrades that feel truly worth it and unlocks that open something. This phase makes that work as rules and data, without a screen: from the chests a job returns to what he can do next time.

## Fixed
- progression.md: three kinds of chest, keep one of three and sell the rest, coin, merging three into the next grade, stations of the hideout, relics on a shelf, insured pocket, rescue job.
- `src/growth/` is pure: `open(chest, owned)`, `keep`, `buy`, `merge`, `equip`, `jobFor(choice)`, `settle(result)`. The screens of P13 and tests call only these. Same input, same result.
- At least 24 hideout steps, 12 relics, 20 goods. Gear and tool changes are written by P14 at the same time: use the registries through their agreed shape and small fixtures in tests until they arrive.
- No dead opening: what he owns shapes what may appear; a duplicate is always useful; bad luck has an end (a counter, stated in the code and later shown).
- Nothing bought is ever useless or needed. No percentages as effects, no waiting time, no second currency.
- Save: a version step with test; closing the game in the middle of an opening loses nothing and doubles nothing.

## Done when
- [x] `npm run sim:economy` plays 50 jobs for a weak, an average and a good player (results drawn from the balance run) and prints per job: opened, bought, new ways to play, coin left. First purchase after job 1, a new tool about every third job early, no three jobs in a row without something new in the first 30
- [x] a test finds no item that is always the best of three, and none never worth keeping
- [x] saves of versions 0, 1 and 2 open; broken saves do not stop the game
- [x] a list of all names and lines in one table in the Log, for the user to read

## Not now
- screens, sounds, gear and tool effects, the Big Job

## Log

**Built.** `src/growth/` (index.js is all that screens may call), 30 steps, 12 relics, 20 goods with pictures, save version 3 (`save.data.owned`, read it through `mend`), `npm run sim:economy [target]` (instant), `npm run sim:record` (plays the 150 bot jobs again, about two minutes; do it after P11). Nothing is visible in the game yet: P13 calls it.

**For P13.** Every action takes what he owns last and returns a new record, or the very same one when it is not possible; save it after each call. Round: `begin` or `mend`, `jobFor(choice, owned)`, `leave(job, owned)`, play, `settle(result, owned)`, `open(chest, owned)`, `owned.bench.items`, `keep(index, owned)`. `offers`, `goal`, `buy`, `merges`, `merge`, `fullSets`, `handIn`, `equip`, `wish`, `redraw` are the stations. `entry(type, id)` gives name, line and picture. A change is `'tool.change'`.

**Released games that do it this way.** One of three: Slay the Spire, Hades. Keep or sell, and build up the house: Moonlighter, Hades (House Contractor). Three equal make a better one: Teamfight Tactics, Triple Town. Harder terms chosen for more pay: Hades (Pact), Deep Rock Galactic.

**Chosen without asking.** Full sets pay a chest, so goods are worth keeping. The extra pay for a hard job is a chest and not better contents, as contracts.md forbids those. A rescue brings the bag home when he gets out of the next job. He starts with 40 coin so that the first step can be paid after job 1 whatever happened. A save nobody can read is copied to `mindman.save.unread` before a new one replaces it.

**Bugs found by the runs, fixed with a test.** Chests came up empty for a hoarder with every good on the shelf; Loose Set with Fair Trade fed itself forever (now two strongboxes); a single grade 1 piece vanished on loading.

**Not tested, or weak.** Gear, five tools and all changes are stand-ins. Chest kinds are guessed from worth until P11 (prize = reliquary, 90 and up = strongbox). Tastes are assumptions: the test proves that five of them differ in what they keep, not what people will like. In 180 simulated lives (three levels, five tastes, twelve seeds) one had three jobs in a row without anything new. The good, greedy player has everything after about 45 jobs and then piles up coin (over 5000): for P15. Relics do nothing until the Big Job exists, and the weak player hardly sees any.

### Economy, bots getting out as often as balance.md asks for
```
weak (weak,careful,0), gets out of 65%
  1  yes      4      4   +4    4    32  boot-rack, doorstep
  2  yes      2      2   +1    5     8  merge-table
  3  yes      5      5   +2    7    92  dark-job
  4    -      4      1   +1    8   132
  5  yes      4      4   +3   11   158  pack-hook
  6  yes      4      4   +2   13   134  night-shift
 10    -      5      3   +0   18   148
 15  yes      4      4   +1   25   262
 20    -      4      2   +2   35   324
 30    -      4      3   +5   52     4  odd-third
 40  yes      4      4   +1   64   320
 50    -      4      2   +0   75   654
weak: new tools after jobs 4, 8, 12, 16, 20; most jobs in a row without anything new, first 30: 1; hideout 20 steps; sets 7; relics 1
average (average,usual,0), gets out of 50%
  1    -      8      1   +2    2    24  boot-rack
  2  yes      8      8   +9   11    66  doorstep, merge-table, dark-job
  3  yes      8      8   +4   15   128  pack-hook, night-shift
  4    -      7      1   +0   15   168
  5  yes      7      7   +4   19    86  grudge, inside-pocket
  6  yes      8      8   +3   22   232  pattern-book
 10    -      7      2   +1   32   264
 15  yes      7      7   +2   44    90  outfits
 20    -      7      2   +4   56     0  odd-third
 30    -      7      3   +1   73   492
 40  yes      8      8   +4   94   208  toolsmith
 50    -      6      2   +1  108  1118
average: new tools after jobs 3, 6, 9, 13, 16; most jobs in a row without anything new, first 30: 0; hideout 26 steps; sets 10; relics 6
good (good,greedy,2), gets out of 50%
  1    -     10      1   +2    2    24  boot-rack
  2  yes     12     12  +10   12   106  doorstep, merge-table, dark-job, pack-hook
  3  yes     17     18  +11   23    46  night-shift, grudge, inside-pocket, pattern-book
  4    -     15      2   +1   24   112
  5  yes     12     13  +10   34   180  hard-door, charm-box
  6  yes     17     19   +7   41    10  standing-order, blueprint, outfits
 10    -     17      2   +0   51   108
 15  yes     13     15   +5   68   120  fair-trade
 20    -     12      2   +0   88   606
 30    -     13      3   +0  115   946
 40  yes     14     19   +0  121  2294  tailor, relic-dealer
 50    -     12      3   +0  123 11484  relic-dealer
good: new tools after jobs 2, 5, 7, 13, 15; most jobs in a row without anything new, first 30: 1; hideout 30 steps, full after job 38; sets 44; relics 12
```
With the chances the bots really have today:
```
weak: new tools after jobs 4, 8, 12, 16, 18; most jobs in a row without anything new, first 30: 0; hideout 23 steps; sets 10; relics 2
average: new tools after jobs 3, 6, 9, 13, 18; most jobs in a row without anything new, first 30: 2; hideout 27 steps; sets 6; relics 5
good: new tools after jobs 2, 5, 9, 11, 13; most jobs in a row without anything new, first 30: 1; hideout 30 steps, full after job 38; sets 38; relics 12
```

### All names and lines
| Where | Name | Line | Price |
|---|---|---|---|
| bench | Second Look | Once a job: put the things back and draw again. | 420 |
| bench | Standing Order | Name a kind of thing: chests that can hold it do. | 300 |
| bench | Wide Tray | Four things rise from a reliquary, not three. | 1500 |
| bench | Two Hands | After each job, keep two things from one chest. | 2600 |
| merge | Merge Table | Three equal pieces become one of the next grade. | 90 |
| merge | Odd Third | The third piece may be another one for the same place. | 520 |
| merge | Recast | Two pieces become one you choose, same place and grade. | 700 |
| tools | Pattern Book | You name the tool whose changes turn up. | 240 |
| tools | Blueprint | You name the tool that turns up next. | 340 |
| tools | Toolsmith | One change or tool for sale after every job. | 800 |
| map | Dark Job | Take a job in blackout. It pays a strongbox. | 110 |
| map | Night Shift | Take a job with patrol change. It pays a strongbox. | 160 |
| map | Hard Door | Ask for more guards. It pays a strongbox. | 260 |
| map | Grudge | After a lost job, go back to the same rooms. | 200 |
| map | Both at Once | Blackout and patrol change together pay a reliquary. | 650 |
| map | Harder Door | Ask for even more guards. It pays a reliquary. | 1300 |
| shelf | Loose Set | Three of the four things make a full set. | 480 |
| shelf | Fair Trade | A full set may pay two strongboxes instead. | 600 |
| shelf | Two for One | Give two relics, choose one. | 560 |
| shelf | Relic Dealer | One relic for sale after every job. | 2000 |
| wardrobe | Boot Rack | You can wear boots, and chests begin to hold them. | 60 |
| wardrobe | Pack Hook | You can change your pack, and chests begin to hold them. | 150 |
| wardrobe | Charm Box | You can wear a charm, and chests begin to hold them. | 280 |
| wardrobe | Outfits | Keep three outfits and change in one tap. | 380 |
| wardrobe | Tailor | One piece of gear for sale after every job. | 700 |
| ledger | Doorstep | Lose a bag and a crate waits at your door. | 80 |
| ledger | Inside Pocket | Caught? The first chest you took stays with you. | 220 |
| ledger | Deep Pocket | Caught? The best chest stays with you instead. | 620 |
| ledger | Rescue Job | Get out of the next job and the lost bag comes too. | 850 |
| ledger | Long Memory | The lost bag waits until you get out. | 3200 |
| relic | Borrowed Bell | Put it down: the guardian turns to the bell, not to you. | 48 |
| relic | Chalk Cross | Mark a seal: his next heavy blow goes there. | 48 |
| relic | Cold Candle | While it burns, you are unseen when you stand still. | 48 |
| relic | Second Shadow | Your shadow takes the next blow for you. | 48 |
| relic | Stopped Watch | Focus does not run out until you are hit. | 48 |
| relic | Glass Key | Opens the way out while seals still stand. | 48 |
| relic | Loaded Die | Throw it: he must repeat his last attack. | 48 |
| relic | Long Thread | A blow puts you back where you tied it, once. | 48 |
| relic | Paper Crown | Put it on a guard: the others go for him. | 48 |
| relic | Empty Cage | Catches one flying attack. Let it out when you like. | 48 |
| relic | Old Invitation | The first guards let you walk past until you take. | 48 |
| relic | Cracked Horn | Blow it: every tool is ready again at once. | 48 |
| goods, dinner set | Salt Cellar, Gravy Boat, Royal Spoon, Cake Dome | Dinner set, one of four. A full set pays a reliquary. | 14, 18, 22, 28 |
| goods, office set | Desk Bell, Brass Stapler, Signing Pen, Name Plate | Office set, one of four. A full set pays a reliquary. | 14, 18, 22, 28 |
| goods, forge set | Tiny Anvil, Iron Rose, Bell Clapper, Furnace Key | Forge set, one of four. A full set pays a reliquary. | 14, 18, 22, 28 |
| goods, toy set | Glass Marble, Tin Soldier, Wind-up Crab, Music Box | Toy set, one of four. A full set pays a reliquary. | 14, 18, 22, 28 |
| goods, mirror set | Silver Comb, Powder Tin, Hand Mirror, Opera Glasses | Mirror set, one of four. A full set pays a reliquary. | 14, 18, 22, 28 |

### Friction
- Longest: an endless loop in my simulated player that I took for slow bots; it cost three timeouts. A step limit in the first version would have shown it at once.
- `node_modules` was there but without `playwright-core`; `check.sh` only installs when the folder is missing.
- The contract does not say how gear registers, what field names its place on the body, or what `chests` means when he is caught (REQUESTS.md).
- "One entry, one file" makes 62 tiny files; a script wrote them. One file per family would read better.
- Reading 20 %, building 50 %, testing 30 %.

### Báo cáo
- **Đã làm**: toàn bộ luật "có gì, mua gì, mở gì" ở nhà (`src/growth/`): 30 bước nâng nhà, 12 cổ vật, 20 món hàng kèm hình, bản lưu phiên bản 3. Chưa có màn hình nào thay đổi.
- **Đã kiểm tra**: `scripts/check.sh` qua; mô phỏng 50 job × 3 người chơi; 180 đời chơi giả lập; trang thật mở được bản lưu cũ, hỏng và mới hơn.
- **Chưa thử được / đã giả định**: trang bị, 5 công cụ mới và mọi biến thể là đồ thế chỗ, chờ P14; loại rương đoán theo giá trị, chờ P11; sở thích người chơi là giả định.
- **Cậu cần làm**: 1. Đọc bảng tên và câu mô tả ở trên, ghi chỗ không ưng vào `docs/INBOX.md`.
- **Link**: `docs/phases/P12-growth.md`
- **Tiếp theo**: P13 · Home, and the moment the lid opens · Opus 5.6 · medium (chờ P11 xong vì cùng sửa `src/audio/cues.js`)
