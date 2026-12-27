Status: CLAIMED 2026-12-27T23:43Z
Needs: none
Touches: lab/guards/**
Model: Opus 5.6 · medium — first look of the whole enemy cast; the last two attempts were rejected
Chain: no
Deploy: yes
Read: docs/DESIGN.md, docs/spec/guards.md#order-not-noise-u-random-must-be-orderly

# P10 · Three casts of guards to choose from

## Goal
The user opens one page and sees three really different answers to "who guards this place", each with all four guards standing beside the hero in the game's own light and camera. One of them makes him say "that one". The present models and a Gemini sheet were both rejected as stock fantasy.

## Fixed
- "Guards" in DESIGN.md is the brief: the hero's world, one simple closed mass, one light mark as a face, one strange idea each, threat from proportion, posture and motion. Read its list of what to avoid.
- Each cast has one idea in a sentence that explains all four and could be dressed for an office or a forge later. The three differ in what the guards *are*, not in colour or armour. For each, name two released games whose enemies work by the same principle, and what you took and did not take.
- The four jobs, sizes and weapons' reach stay, so that the rules, floor warnings and P09's acting still fit: Headsman tall with a long blow, Ram wide and charging, Lodestar floating and pulling, Shade thin and sudden.
- Start with outlines: at least eight per guard as black shapes seen from the game camera at 60 px. Keep those told apart at a glance, then model. Real models built with `src/actors/forge.js`, imported read-only, in the game's cel paint, not drawings. Detail enough to judge, not final: silhouette, big shapes, the face, colours.
- The page `lab/guards/`: three casts, switch by a tap; line-up beside the hero, game view in a real room, close view that turns; each guard in calm, hunting and furious using the present motion. Like, not, note per guard, and a button that copies the verdict. Mixing across casts is allowed in the verdict. Phone and desktop.
- Do not change `src/`: P08 is working there.

## Done when
- [ ] sheet of outlines, and one sheet per cast from the game camera beside the hero
- [ ] a `critic` who is not told: tells the four apart by outline at 60 px in every cast; says which cast looks generic. That cast is redone once
- [ ] each guard under 4,000 triangles; the page runs on a phone

## Not now
- putting a cast into the game, new motion, the Warden, places other than the Vault

## Log
