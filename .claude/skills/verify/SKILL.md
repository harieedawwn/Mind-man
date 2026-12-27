---
name: verify
description: Checks a change by really running this project the way a person uses it. Run before committing code and before marking a phase DONE.
---
1. `scripts/check.sh` (returns at once if this exact code already passed).
2. Go through the part that changed as a user would, once: start the app in the background, drive it with a short script, include one thing that should fail or be refused.
3. Show evidence as text (assertion output, `tools/imgdiff.py`). Only for a new look: one contact sheet.
Commands for this repo: `npm ci`; `npm run build`; open `dist/index.html?dev` with Playwright and `$CHROME_PATH` (flags `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`); jump to a room and drive with keys or `window.__mm`.
