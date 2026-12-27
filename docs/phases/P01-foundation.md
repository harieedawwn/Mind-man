Status: CLAIMED 2026-12-27T14:54Z
Needs: none
Touches: src/**, test/**, tools/**, scripts/**, build.mjs, package.json, package-lock.json, .github/**, README.md, docs/CODEMAP.md
Model: Opus 5.6 · medium — decides the shape every later session works in; mistakes here are paid many times
Chain: no
Deploy: yes
Read: docs/spec/architecture.md, docs/spec/testing.md, docs/spec/motion.md#no-clipping-in-three-separate-guarantees, docs/DESIGN.md#look-cel-shading-locked-by-the-user-27-dec-2026

# P01 · Foundation for parallel work

## Goal
The game plays as it does today, in the cel look only, but on a base where several sessions can work at once without meeting, any bug can be replayed from a code, and the user has a page to try everything. The next wave starts on this: guards' brains, hero and motion, rooms and minimap, each in its own folder.

## Fixed
- Layout, import direction, registries, events and determinism as in architecture.md. Split the present dense files; keep behaviour and `TUNE` values. The strengths to preserve: cel shading, contour, stepped torch light, attack effects, baked light, warm-up during loading.
- Remove the Dark, Pixel and Concrete looks and everything only they use. Rename "ink" to "cel".
- `core/move.js` and `placeSafe` are the only writers of positions.
- Replay code: seed plus inputs, short enough to paste in a chat for a two-minute job. Works from bots, from the game's "Copy bug report", and in `?dev&replay=`.
- Dev page (`?dev`, phone and desktop, never in the way of normal play): jump to any room; spawn or remove any guard; no damage, endless Focus, no cooldowns; speed 0 to 2; show bodies, attack shapes, senses and paths; list of effects and of sound cues with play buttons; look at any character with any clip; copy bug report. Lists come from the registries, so later content shows up by itself. Plain, legible, no decoration.
- The rejected sounds stay out: keep the audio player, buses and event-to-cue table, with silence where a sound is missing. Empty music bus and states as in sound.md.
- Drop anything in architecture.md that turns out to cost more than it gives, and say so in the Log.

## Done when
- [ ] `scripts/check.sh` passes in under 40 s and includes import rules, position-writer rule, budgets, scenes and 40 bot jobs with five bot characters
- [ ] CI runs 1000 bot jobs plus a page smoke test on three screen shapes, in under 5 minutes, and prints a replay code for each failure
- [ ] a planted bug (a body pushed into a wall) is caught by a bot, and its code replays the same frame on the dev page
- [ ] `test` proves the same seed and inputs give the same final state after 5 minutes of play
- [ ] adding a dummy tool and a dummy guard takes one new file and one index line each, and both appear on the dev page; then remove them. Name the files in the Log
- [ ] one contact sheet, before and after, of the cel look in four moments: no visible loss
- [ ] `docs/CODEMAP.md` is generated, no source file exceeds 300 lines

## Not now
- new guards, new behaviour, minimap, new models, new effects, home, settings screen
- a framework or TypeScript migration

## Log
