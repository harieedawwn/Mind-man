Status: TODO
Needs: P20, P22
Touches: src/audio/**, lab/sound/**, test/unit/audio.test.js
Model: Antigravity · Gemini Neon · medium — sorting and measuring recorded sounds
Chain: no
Deploy: yes
Read: docs/ANTIGRAVITY.md, docs/spec/sound.md, docs/REQUESTS.md

# P24 · Sounds for what is new

## Goal
Every move, tool and place has a sound of its own that can be told apart with closed eyes.

## Fixed
- Direction "Quarry" is approved: recorded stone, iron, wood, cloth. Take from the recordings in the repo first, then CC0 ones in the same manner as `lab/sound/make.py` documents. No synthesised sounds: the user rejected them as drums.
- Needed: the wind-up and blow of the 12 new moves (each wind-up different, since they are learned by ear), nine tool sounds (REQUESTS.md), beam tripped, the beat of the Forge, the room tone of the Office.
- Hooks for music exist; no music is made.
- A page `/lab/sound/` lists the new ones with a play button and a place for his verdict.

## Done when
- [ ] every event and move has a cue of its own: test
- [ ] loudness within the rules of sound.md: test
- [ ] the page is live

## Not now
- music

## Log
