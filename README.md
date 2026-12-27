# Mind-man

Top-down heist action. You have no weapon. Walk a long vault, bait the guards into breaking the stone seals, lift the reliquary, get out.

Style test: one game, four looks, switchable while playing (keys 1 to 4).

- `src/level.js`: the map · `src/sim.js`: all rules and numbers, no drawing
- `src/art/cast.js`: the characters · `actor.js`: posing and timing · `world.js`: building and baked light · `look.js`: the four looks · `view.js`: camera, effects, drawing
- `src/sfx.js`: sounds, computed in a worker
- `npm ci && npm test && npm run build` writes one self-contained `dist/index.html`

See `docs/DESIGN.md` for direction and budget, `assets/CREDITS.md` for sources.
