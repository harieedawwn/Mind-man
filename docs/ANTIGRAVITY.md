# For Antigravity (Gemini Neon), read once per session
You work on a finished-looking game. Most of its taste has been decided with the user, slowly. Your work is rules, content, balance and wiring; the look is made, and you reuse it.

## Start
`chạy`, `tiếp` or `run` as the whole message: follow `docs/EXECUTOR.md`, with `python3 tools/phase.py next --agent antigravity`.
- Work in a local clone on this computer. Plain `git` for pull and push to `main`; no `claude/*` branches.
- Windows: run commands in Git Bash; if `python3` is missing use `python`. Node 22. `npm ci` first. The page tests need Chrome.
- You have no `critic` or `Explore` helpers: where a file asks for one, look at **one** contact sheet yourself with the list below and make one fix round.
- `docs/phases/archive`, `legacy`, `dist` and `package-lock.json` are not for reading. `docs/CODEMAP.md` is for grep.

## Do not redraw (approved by the user)
Bodies and motion `src/actors/**` (adding a file for a new thing is fine, changing a shape or pose is not) · dresses `src/view/dress/*` · tool and place pictures from `tools/tool-art.py` · hearts, bag and HUD layout · the Hideout's room and the three openings · colours in `src/view/palette.js` · recorded sounds. If one of them is truly broken, write it in the Log and leave it.
If you need a new picture, add it to `tools/tool-art.py` in the same manner. If you need a new prop, build it from the `kit` of a dress. If you need a new guard, use `{ ...ACTORS['ram.locks'], id, shape }`.

## Before you call something done, look at one sheet and answer
1. Can I name the danger, the hero and the loot in one second, at phone size?
2. Is red used for danger only, gold only for loot and the way out?
3. Does anything look like plain boxes, an app icon, or a stock asset?
4. Does the floor shape match exactly what hurts?
5. Is there text that a picture could say?

## What goes wrong most often here
- Comparing `q.room` with `g.room` to ask "are they in one fight": use `meets` or `faces` (`core/senses.js`).
- `GUARDS[q.type]`: use `guardOf(q)`.
- `Math.random`, `Date` or view state in the rules: replays break. The seeded rng is in the state.
- Writing a position directly: only `core/move.js` does.
- Asking the user in the middle. He hates it. Take the sensible option, write it in the Log, go on.
- Calling a thing tested that was not. Say "not tried" plainly; he respects that and catches the other.
- Pushing while another session's CI runs cancels it. Look first: `gh run list` or the Actions page.
- More than three rounds on a number: ask what was never decided, write it in the Log.

## Talking to him
Vietnamese, short, a table when comparing, numbered steps for what he must do. No English terms he did not use. Never blame the tools.
