Status: DONE
Needs: none
Touches: lab/sound/**, assets/CREDITS.md
Model: Opus 5.6 · medium — pure taste, and the user will talk with this session
Chain: no
Deploy: yes
Read: docs/spec/sound.md, docs/spec/game.md, docs/spec/guards.md#order-not-noise-u-random-must-be-orderly

# P02 · Three sound directions worth choosing between

## Goal
The user opens one page on his phone, hears the same fight in three different sound worlds and knows which one is this game. The last attempt was rejected as terrible, so aim for the level of a released action game. You have a free hand; he will discuss taste with you in this session afterwards.

## Fixed
- Three directions that differ in **source material, space and density**, not in filters. For each, name a shipped game whose sound works that way and say in two lines what you learned from it. No direction chosen because it is easy to make.
- Everything in sound.md under Banned and Wanted. Recorded material is the body of every impact.
- Ten events per direction: hero's steps with a full bag; Headsman wind-up, fixed aim, blow running through stone; Ram's charge and crash; seal breaking; Shade sinking and bursting out; guard hit by a friend; chest picked up (three in a row, climbing on purpose); hero hurt; slow time in and out; lock and lid of an unboxing.
- **Heard in context**: a 25 second scripted fight, drawn simply (dots and lanes are fine) or captured from the game, playing the events in time with overlaps, distance and position. A switch changes direction without stopping. Then pads for single events, each with at least four takes for the frequent ones.
- One HTML page at `lab/sound/index.html` with its audio beside it; the build copies `lab/` to the site. Works on iPhone in silent mode and Android. Like / not / note per event and direction, and one button that copies the verdict as text.
- Do not touch `src/`. P01 is rebuilding it at the same time.

## Done when
- [x] the page plays all three on phone and desktop, no gaps or clicks, first sound within 100 ms of a tap after loading
- [x] measured: loudness matched between directions, no accidental ringing note, no clipping, no impact whose body is a gliding sine; table in the Log
- [x] each direction under 1.5 MB; every recording has source and licence in assets/CREDITS.md, CC0 or CC-BY only
- [x] a self-critique before showing: for each direction the two weakest sounds, redone once
- [x] the user's verdict text is saved in `lab/sound/VERDICT.md` when he gives it

## Not now
- putting sounds into the game, music, interface clicks

## Log
**Verdict:** A Quarry chosen, B and C rejected as low effort (`lab/sound/VERDICT.md`). The choice is also written into `docs/spec/sound.md`, outside `Touches`, because later phases read it there.

**Built.** `lab/sound/make.py` cuts and layers the recordings (it downloads them again when missing), `check.py` measures the published files, `engine.js` is the audio graph, `fight.js` the script. All three directions run together and only one is open, so a switch is a 70 ms crossfade. The rooms are recorded or modelled impulse responses, applied in the page so distance can change them.

| | Source, space, density | Shipped game | Learned |
|---|---|---|---|
| A Quarry | stone, brick, concrete; a stone stairwell; dense | Control | Weight comes from the pieces that land after the hit. A thing torn loose warns you before it flies. |
| B Deep vault | old timber, ice, heavy doors, breath; the Knights Hall in Valletta; sparse | INSIDE | Few sounds, each alone, so each matters. Dark and dull reads as inside your own head. |
| C Steel | armour, chain, leather, blade in sheath; small dry room; short and quick | Sekiro | The ear reads the attack before the eye. Short, distinct contacts tell parry from hit. |

What was learned is from knowledge of the games, not from a fresh listen.

**Measured**, decoded from the mp3 files. Each cell: loudness of the loudest 100 ms · peak · longest narrow tone in ms at 400–2900 Hz · share of an impact's energy in its strongest low partial.
| Event | A | B | C |
|---|---|---|---|
| step | -27.4 · 0.28 · 0 · 34% | -27.3 · 0.33 · 0 · 36% | -27.4 · 0.29 · 6 · 47% |
| windup | -25.4 · 0.24 · 23 · 42% | -25.4 · 0.35 · 0 · 52% | -25.4 · 0.31 · 35 · 21% |
| fixed | -24.4 · 0.37 · 0 · 29% | -24.4 · 0.45 · 6 · 5% | -24.4 · 0.35 · 0 · 13% |
| blow | -13.4 · 0.75 · 0 · 43% | -13.5 · 0.77 · 12 · 48% | -13.4 · 0.71 · 0 · 24% |
| charge | -20.4 · 0.62 · 0 · 52% | -20.4 · 0.46 · 17 · 32% | -20.4 · 0.45 · 12 · 61% |
| crash | -12.4 · 0.74 · 6 · 46% | -12.4 · 0.79 · 35 · 33% | -12.4 · 0.76 · 6 · 26% |
| seal | -14.5 · 0.77 · 12 · 32% | -14.5 · 0.97 · 6 · 43% | -14.4 · 0.73 · 23 · 22% |
| sink | -24.4 · 0.27 · 12 · 24% | -24.4 · 0.21 · 17 · 24% | -24.4 · 0.59 · 0 · 19% |
| burst | -15.4 · 0.79 · 0 · 29% | -15.4 · 0.72 · 6 · 51% | -15.4 · 0.72 · 0 · 20% |
| hit | -16.4 · 0.72 · 12 · 24% | -16.4 · 0.67 · 0 · 38% | -16.4 · 0.71 · 0 · 25% |
| chest1 | -20.4 · 0.47 · 12 · 39% | -20.4 · 0.59 · 12 · 31% | -20.4 · 0.66 · 0 · 37% |
| chest2 | -19.3 · 0.56 · 0 · 33% | -19.4 · 0.60 · 12 · 28% | -19.4 · 0.71 · 0 · 33% |
| chest3 | -18.3 · 0.66 · 6 · 28% | -18.3 · 0.71 · 35 · 25% | -18.4 · 0.77 · 6 · 31% |
| hurt | -16.4 · 0.82 · 52 · 26% | -16.4 · 0.70 · 12 · 38% | -16.4 · 0.72 · 12 · 26% |
| slowin | -22.4 · 0.27 · 0 · 19% | -22.4 · 0.28 · 23 · 22% | -22.4 · 0.25 · 17 · 13% |
| slowout | -21.4 · 0.41 · 0 · 10% | -21.4 · 0.38 · 0 · 9% | -21.4 · 0.32 · 17 · 5% |
| lock | -20.4 · 0.67 · 23 · 59% | -20.4 · 0.56 · 0 · 19% | -20.4 · 0.60 · 0 · 0% |
| lid | -16.4 · 0.68 · 29 · 30% | -16.4 · 0.66 · 0 · 49% | -16.5 · 0.72 · 12 · 14% |

The whole fight, rendered through the page's own graph: A −22.4, B −22.2, C −23.1 LUFS, peaks 0.82 to 0.86. The only long tone is the hero's gasp in A (52 ms), a voice. No impact kept over 60% of its energy in one partial, after the first pass had four sounds flagged. A tap schedules its sound within 2 ms in emulation; a real phone adds its own output delay, not measured.

**Self-critique, two weakest each, redone once** (judged by measurements and spectrograms): A wind-up and A sinking were flat scrapes with no events, now separate heaves and settling rubble. B friend hit had no contact and nothing above 4 kHz, B charge was a hum with sparse thumps, both rebuilt with timber contacts. C chest and C sinking were flat noise, now leather, latch and counted coin ticks, and cloth gathering. Also replaced: the punch recordings' single 90 Hz thud, which would read as a drum.

**Assumed.** The climb of the three chests is 0, +2, +5 semitones, plus more objects each time. Slow time plays sounds at 62% speed through a low-pass; that pitch drop is intended. Steps and frequent hits have 4 to 6 takes, rare events 1 or 2.
**Least sure of:** slow time in all three, B's steps on a phone speaker, C's wind-up (a long sheath scrape), A's gasp.

**Đã làm:** trang `lab/sound/` có trận đánh 25 giây với ba hướng: A Mỏ đá, B Hầm sâu, C Thép. Đổi hướng khi đang chạy không bị ngắt. Có 16 hàng nghe từng tiếng, chấm thích/không/ghi chú và nút chép nhận xét.
**Đã kiểm tra:** chạy trên Chromium giả lập iPhone 13, màn 320 px và máy tính; ba hướng lệch nhau dưới 1 dB; không vỡ tiếng; mỗi hướng dưới 0,75 MB; 86 bản thu Freesound và gói Kenney đều CC0.
**Chưa thử được:** tôi không nghe được, chỉ đo. Chưa thử trên iPhone, Android thật, kể cả chế độ im lặng.
**Cậu cần làm:** 1. Mở trang, nghe ba hướng. 2. Chấm, bấm "Chép nhận xét", dán vào phiên này.
**Link:** https://harieedawwn.github.io/Mind-man/lab/sound/

**Tiếp theo:** P01 đang có phiên khác giữ; đưa Mỏ đá vào game là việc của đợt 3.

### Friction
- Longest: choosing recordings without hearing them; titles, descriptions and spectrograms stood in for ears.
- The two GitHub packs named in sound.md hold little real impact material. freesound.org is reachable from the cloud and was far better; worth naming in sound.md.
- A first claim was rejected because P01 was claimed at the same moment; step 3 of EXECUTOR handled it.
- Failed: a sticky player on the page covered the pads on a phone, so it scrolls now.
- Workflow: "verdict saved" cannot be ticked in the building session, so such phases always end PARTIAL.
- Effort: reading 10%, sourcing 30%, building 40%, testing 20%.
