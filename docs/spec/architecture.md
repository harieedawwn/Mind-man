# How the code is laid out
Readers and writers are AI sessions. The aim: change one thing by reading one folder, add one thing by adding one file, and never need the whole project in context.

## Layout (target of P01)
```
src/core/      rules with no drawing: state, step, move, rng, events, director, registry
src/content/   data only: guards, tools, gear, relics, chests, rooms/<place>/, conditions, tuning.js
src/actors/    one folder per character: shape.js, motion.js, voice.js (+ shared forge, rig, clips)
src/guards/    senses, mood, intent, one file per guard's attacks
src/tools/     one file per tool
src/view/      camera, cel materials, world building, effects/ (one file per effect), minimap
src/ui/        hud, home, unbox, settings, one file per screen
src/audio/     buses, player, cue table (event name -> sound)
src/dev/       the dev page, loaded only with ?dev
test/          unit/, scenes/, bots/    tools/   lab/ (throwaway pages)   docs/
```

## Rules
- **Direction**: content ← core ← guards, tools, growth ← view, ui, audio. `core` never imports three.js or the DOM. A check enforces it.
- **Talk through events, not calls.** Core pushes `{k, x, y, ...}`; view, ui and audio listen. All event names and fields live in `src/core/events.js`, with one line of meaning each. No other channel between areas.
- **Registries**: a guard, tool, effect, room, gear piece or cue is one file exporting one object with `id`; `src/<area>/index.js` lists them. The dev page and tests read the registries, so a new thing appears in both by itself.
- **Deterministic**: `step(state, input, dt)` with fixed 1/60 s ticks and one seeded rng inside state. No `Math.random`, `Date`, `performance` in core, guards or tools.
- **Numbers** in `content/tuning.js` or the object's own file, never inline in logic.
- Files under about 250 lines, one statement per line, names that can be grepped, a 1 to 3 line header saying what it is for and what it must not do. The present files pack many statements in a line; that ends with P01.
- `docs/CODEMAP.md` is generated (`npm run codemap`): file, exports, first header line. Grep it instead of opening files.
- State saved on the device goes through `core/save.js` with a version number and a migration test.

## Budget (a check fails when it is broken)
Under 90 draw calls, 120k triangles with shadows, 4 ms of script per frame on the CI machine, 4 MB page without sound and music, nothing compiled or built during play.

## Working at the same time
- A **wave** is a set of phases whose `Touches` do not overlap. Between waves the manager looks, adjusts, and writes the next.
- **Contracts are frozen inside a wave**: `core/events.js`, registry shapes, save format, `docs/spec/**`. Need a change? Add 3 lines to `docs/REQUESTS.md` (what, why, what you did meanwhile), keep going with a local stand-in. Never edit another area to make yours fit.
- Every area can run alone: a fixture state plus the dev page, so nobody waits for anybody.
- Push small and often: `git pull --rebase`, tests, push. A red main is fixed by whoever made it red, before anything else.
- A guard's look can be swapped on the present motion with `{ ...ACTORS['ram.locks'], id, shape }`; blocks to build one from are in `src/actors/kit.js`.
