# The shell: screen, words, icons, speed, app
## Screen [U]
Landscape only. The first tap ("tap to play" is a picture, not a sentence) enters fullscreen and locks landscape; coming back to the game after leaving fullscreen does it again on the next tap. A **fullscreen button** (picture only) is always in reach: on the first picture, in pause and in a corner of the play screen; it shows whether fullscreen is on, enters and leaves it, and leaving through it is respected until the next start. It is hidden only where the browser has no fullscreen, and in the app. **The game cannot be played upright**: a phone held that way shows one drawing, turn it, over everything; the job is paused, no touch reaches the game, and it resumes by the usual countdown when turned. iPhone may do without fullscreen; do not spend time on it. Aspect 4:3 to 21:9. The portrait layout and its test go away.

## Few words [U]
A picture is used wherever it can be understood without reading. Tool buttons, armour, Focus, threat, bag and minimap have **no text** (the user has asked for this twice: the labels Swap, Barrier, Anchor, Focus, and "1 seal left", are still there today). Keys show their letter only on desktop, small. Words stay for: names in the hideout, one-line effects of an upgrade, settings, the cause of death. No tips paragraph; a rule is taught by the room. Every wordless button keeps an `aria-label`. A tool's name appears once, when it is first obtained.

## Icons [U: beautiful, not thin]
One family drawn for this game: solid shapes with one cut-out or one inner tone, contour as in the cel look, thick enough to read at 24 px (no stroke under 3 px at 32 px). Each shows the act, not a symbol for it: Swap is two figures crossing, not two arrows. Outline icon sets are out. Judge on one sheet: 24, 32 and 64 px, on light and dark, beside each other. Two readings by the `critic` agent: "what does each do?" without being told.

## Speed: Low, Medium, High [U]
First start measures the device for about two seconds on the title picture and picks one; the player can change it at once without a reload.
| | Low | Medium | High |
|---|---|---|---|
| for | weak phones | ordinary phones | good phones, desktop |
| frames | steady 30 or 60, whichever holds | 60 | screen rate up to 120 |
| sharpness | adaptive, floor 0.55 | adaptive, up to 1.5 | adaptive, up to 2 |
| shadows | one soft blob per body | one map 1024, bodies only | one map 2048, everything |
| cloth, dust, rubble | fewer links, a third | two thirds | all |
These are starting numbers. **Never different between levels**: rules, warnings on the floor, contour of guards and hero, anything needed to survive.
Smooth means even: frame times matter more than their average. Fixed 60 Hz rules with drawing in between exists already. No work that makes garbage in the loop, nothing built during play, input read at the last moment, sharpness changes in small steps and never during a fight's first second. Measured on CI by slowing the processor 4 times: 95% of frames under 20 ms of script and draw submission at Low.

## App [U]
An Android app that is the same page, stored inside, with nothing to download at start. It will not draw faster than Chrome by itself; it feels smoother because there is no browser bar, no network, a true immersive landscape screen, the full screen rate (90/120 Hz) and sustained performance mode. One small activity with a WebView and local files; no framework unless it pays for itself.
- Built and signed by GitHub Actions, at a fixed link; a newer one installs over the older. Test key in the repo, app id ending in `.test`; the real shop key is never in the repo.
- Back button: pause, then ask. Save survives updates. Sound stops when the app is hidden.
- Icon from `docs/ref/icon-*`: adaptive (separate back and front), monochrome version, splash with the same picture. Also favicon and web manifest.

## Tool buttons
- The pictures: DESIGN.md, Tool pictures. Hearts are gold and green, the colours of his clothes.
- A tool that is not ready answers a press at once: the button shakes, a dull tap, no slow time, no picture of the aim. A tool that finds nobody does the same and costs nothing.
- The sound button is on the title and in the pause, so a saved mute is seen. The bug report says why there is no sound.
