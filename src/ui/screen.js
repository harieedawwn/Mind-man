// Fits the picture to the screen: size, sharpness, and how many of the screen's frames are drawn. Evenness before sharpness.
const RATES = [60, 72, 90, 120, 144, 165, 240]; // what screens do
const WINDOW = 40; // drawn frames in one average
const STEP = 0.93; // one change of sharpness: small enough not to be seen
const MOST_FPS = 120;

export function makeScreen(onSize) {
  const root = document.documentElement;
  const s = { touch: matchMedia('(pointer: coarse)').matches, fps: 60, refresh: 60, every: 1, sharp: 1 };
  let level = { fps: 60, sharp: [0.6, 1.5], pixels: 2.1e6 };
  let limit = 0; // the player's own, 0 = none
  let halved = false; // this device does not hold 60: an even 30 is better
  let quality = 1; // share of the sharpness the level allows
  let ceiling = 1;
  let good = 0;
  let sum = 0;
  let n = 0;
  let skipped = 0;
  const gaps = [];

  s.layout = () => {
    const [w, h] = [innerWidth, innerHeight];
    root.dataset.touch = s.touch;
    const [least, most] = level.sharp;
    const best = Math.min(devicePixelRatio || 1, most, Math.sqrt(level.pixels / (w * h)));
    s.sharp = Math.max(Math.min(least, best), best * quality);
    s.lowest = s.sharp <= least + 0.001;
    onSize(w, h, s.sharp);
  };
  /** Which frames of the screen are drawn: always every n-th one, so the time between two is the same. */
  function pace() {
    const own = s.refresh / Math.min(level.fps || MOST_FPS, MOST_FPS);
    const every = Math.max(1, Math.round(own - 0.1)) * (halved ? 2 : 1);
    s.every = limit ? Math.max(every, Math.ceil(s.refresh / limit - 0.05)) : every;
  }
  const again = () => {
    sum = n = 0;
  };
  /** Another quality or frame limit: sharpness starts from the top. */
  s.setLevel = (next, fps) => {
    if (next !== level) {
      halved = false;
      quality = ceiling = 1;
      good = 0;
    }
    level = next;
    limit = fps;
    pace();
    again();
    s.layout();
  };
  /** Called for every frame of the screen: is it one to draw? Learns the rate of the screen on the way. */
  s.due = (ms) => {
    if (ms > 1 && ms < 60) gaps.push(ms);
    if (gaps.length >= 60) {
      const quick = gaps.sort((a, b) => a - b)[12];
      gaps.length = 0;
      const rate = RATES.reduce((a, b) => (Math.abs(1000 / quick - b) < Math.abs(1000 / quick - a) ? b : a));
      if (rate > s.refresh) {
        s.refresh = rate;
        pace();
      }
    }
    if (++skipped < s.every) return false;
    skipped = 0;
    return true;
  };
  let tense = 0; // seconds left of the first second of a fight: it belongs to the fight, sharpness waits
  let calm = 9; // seconds since the last sign of one
  s.feel = (events, dt) => {
    tense -= dt;
    calm += dt;
    if (!events.some((e) => e.k === 'wake' || e.k === 'windup' || e.k === 'spot')) return;
    if (calm > 4) tense = 1;
    calm = 0;
  };
  /** Call with the time between drawn frames. True when there is a new average. */
  s.measure = (ms) => {
    if (ms > 120) return false;
    sum += ms;
    if (++n < WINDOW) return false;
    const mean = sum / n;
    const goal = (1000 * s.every) / s.refresh;
    s.fps = Math.round(1000 / mean);
    if (tense > 0) return true; // keeps the sum: acts at the first calm frame
    again();
    if (mean > goal * 1.2) {
      if (good < 0) ceiling = quality; // it was fine until sharpness went up: do not try again
      good = 0;
      if (!s.lowest) quality *= STEP;
      else if (!halved && level.fps && goal < 20) {
        halved = true;
        pace();
      } else return true;
      s.layout();
    } else if (mean < goal * 1.06 && quality < ceiling && ++good > 5) {
      quality = Math.min(ceiling, quality / STEP);
      good = -3;
      s.layout();
    }
    return true;
  };
  addEventListener('resize', s.layout);
  return s;
}
