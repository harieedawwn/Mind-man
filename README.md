# Mind-man

Top-down heist action. No weapons: read the room, slow time, make the guards hit each other, carry the cases out.

This is a throwaway style test: one set of rules, five looks, switchable while playing (keys 1 to 5).

- `src/sim.js`: all rules and numbers (`TUNE`), no drawing
- `src/styles/`: one file per look, `base2d.js` and `base3d.js` are shared plumbing
- `src/main.js`: input, screen fit, automatic resolution, replay
- `npm ci && npm test && npm run build` writes one self-contained `dist/index.html`
