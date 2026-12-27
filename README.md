# Mind-man

Top-down heist action. You have no weapon. Walk a long vault, bait the guards into breaking the stone seals, lift the reliquary, get out.

- `npm ci && npm test && npm run build` writes one self-contained `dist/index.html`; `scripts/check.sh` runs everything a push needs
- `dist/index.html?dev` is the dev page: rooms, guards, cheats, speed, overlays, effects, sound cues, characters, replays. `?dev&place=bench` opens bare test rooms
- A bug: pause, settings, "Copy bug report", paste the text. `?dev&replay=<code>` plays it back tick for tick
- `npm run bots 1000` lets bots play; `npm run smoke` presses the real buttons; `npm run fmt` formats; `npm run codemap` rewrites `docs/CODEMAP.md`
- Android test app: https://github.com/harieedawwn/Mind-man/releases/download/app-test/mind-man.apk (built by `android/build.sh` in Actions; `android/try.sh` plays it on an emulator)
- `node test/smoke/speed.js` prints frame times per quality level; `node tools/make-icons.mjs` renders `assets/icon/*.svg`

Where things are: `docs/CODEMAP.md` (grep it). Rules of the layout: `docs/spec/architecture.md`. Direction: `docs/DESIGN.md`. Sources: `assets/CREDITS.md`.
