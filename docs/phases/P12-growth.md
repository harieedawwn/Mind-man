Status: CLAIMED 2026-12-28T01:45Z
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
- [ ] `npm run sim:economy` plays 50 jobs for a weak, an average and a good player (results drawn from the balance run) and prints per job: opened, bought, new ways to play, coin left. First purchase after job 1, a new tool about every third job early, no three jobs in a row without something new in the first 30
- [ ] a test finds no item that is always the best of three, and none never worth keeping
- [ ] saves of versions 0, 1 and 2 open; broken saves do not stop the game
- [ ] a list of all names and lines in one table in the Log, for the user to read

## Not now
- screens, sounds, gear and tool effects, the Big Job

## Log
