# Handoff for the manager chat
**State (28 Dec 2026)**: waves 1 and 2 done and live. Wave 3 written: P11, P12, P14 in parallel; P13 after P12; P15 last. The user liked all three casts: they became three families (DESIGN.md, P16 after P11).

**The user**: writes Vietnamese, blunt, spots lazy choices at once, hates childish or invented looks, wants things explained shortly and light work done without asking. Gives open answers and expects the manager to decide. Limits: about 35% of the week left at the time, doubled allowance, "play freely, do not waste".

**Decided**: see docs/spec/game.md (marks U and M), docs/DESIGN.md, docs/spec/*.md. Not wanted: portrait layout, needless text, thin outline icons, dash or roll, music for now, many places, a long phase board.

**Next step**: when the wave ends, read each Log and its Friction, update docs/RETRO.md and the specs, answer docs/REQUESTS.md, `phase.py archive`, `npm run codemap`, then wave 4 (ROADMAP.md).

**Open**: guards' names stay or change per place; licence of 100STYLE; what the user thinks of the difficulty after the first real playtest.

## 28 Dec 2026, night: handed to Antigravity
Waves 1 to 3 are done and live. The user is short of Claude quota and gives wave 4 to Antigravity (Gemini Neon); he may come back to Claude at any time. Read `docs/ANTIGRAVITY.md` and `docs/ROADMAP.md`.
- He said: keep every guard, old and new, no two with the same blow, no guard bound to a role; finish the look first, mechanics can be built by Neon, because the manager's taste is better.
- So the look of wave 4 exists already: `src/actors/moves.js`, `src/view/{missiles,warnings}.js`, `src/view/dress/`, `tools/tool-art.py`. `guards/moves/quake.js` is the finished example of a new blow.
- Not answered yet: the six questions in `docs/QUESTIONS.md`, whether his sound works on the web page, what he thinks of the Hideout and the openings. Defaults: leave as it is.
- Coming back as manager: `git pull`, `phase.py list`, read each Log and Friction, look at one sheet of what was built, answer REQUESTS, archive, plan.
