// Fits the picture to the screen, and lowers its sharpness while frames come too slowly.
const PIXELS = 2.1e6; // never draw more than this
const SLOW = 20.5; // ms per frame
const FAST = 17.6;

export function makeScreen(onSize) {
  const root = document.documentElement;
  const s = { touch: matchMedia('(pointer: coarse)').matches, fps: 60 };
  let quality = 1;
  let ceiling = 1;
  let good = 0;
  let sum = 0;
  let n = 0;
  s.layout = () => {
    const [w, h] = [innerWidth, innerHeight];
    root.dataset.touch = s.touch;
    root.dataset.portrait = h > w;
    onSize(w, h, Math.max(0.6, Math.min(devicePixelRatio || 1, Math.sqrt(PIXELS / (w * h))) * quality));
  };
  /** Call with the time between frames. Returns true when there is a new average. */
  s.measure = (ms) => {
    if (ms > 120) return false;
    sum += ms;
    if (++n < 40) return false;
    const mean = sum / n;
    sum = n = 0;
    s.fps = Math.round(1000 / mean);
    if (mean > SLOW && quality > 0.5) {
      if (good < 0) ceiling = quality * 0.85; // it was fine until sharpness went up: do not try again
      quality *= 0.85;
      good = 0;
      s.layout();
    } else if (mean < FAST && quality < ceiling && ++good > 6) {
      quality = Math.min(ceiling, quality / 0.85);
      good = -8;
      s.layout();
    }
    return true;
  };
  addEventListener('resize', s.layout);
  return s;
}
