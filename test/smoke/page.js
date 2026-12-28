// What the page tests share: screen shapes, opening the built page with a stopped clock, moving time, looking for layout faults.
import { existsSync } from 'node:fs';
import path from 'node:path';
export const SHAPES = {
  'phone-small': { viewport: { width: 640, height: 360 }, hasTouch: true, isMobile: true },
  'phone-landscape': { viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true },
  desktop: { viewport: { width: 1280, height: 720 } },
};
export const PAGE = 'https://mindman.test/'; // answered from dist/ below: from disk a page may not fetch its sounds
const serve = (route) => {
  const file = path.join('dist', new URL(route.request().url()).pathname.slice(1) || 'index.html');
  return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
};
export const FLAGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
export const shots = process.env.SMOKE_SHOTS; // folder for pictures, optional
export const waitReady = (page) =>
  page.waitForFunction(() => window.__mm && document.getElementById('load').hidden, null, { timeout: 60000 });

/** prepare(page): before the page loads. */
export async function open(browser, shape, query, prepare) {
  const context = await browser.newContext(SHAPES[shape]);
  await context.route(`${PAGE}**`, serve);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 400)));
  await prepare?.(page);
  await page.goto(PAGE + query);
  await waitReady(page);
  await page.evaluate(() => (window.__mm.hold = true)); // from here on the test moves time
  return { page, context, errors };
}
export const frames = (page, n, speed = 1) =>
  page.evaluate(
    ([count, fast]) => {
      window.__mm.game.speed = fast;
      for (let i = 0; i < count; i++) window.__mm.frame(1 / 60);
    },
    [n, speed],
  );

/** Everything that can be pressed is on the screen, big enough, and not under something else. */
export const layoutProblems = (page) =>
  page.evaluate(() => {
    const out = [];
    const over = ['settings', 'pause', 'title'].map((id) => document.getElementById(id)).find((el) => !el.hidden); // what lies on top
    const all = [...(over || document).querySelectorAll('button')].filter(
      (b) => b.checkVisibility({ visibilityProperty: true }) && !b.closest('.dev-body'),
    );
    const boxes = all.map((b) => ({ name: b.id || b.dataset.tool || b.textContent, r: b.getBoundingClientRect(), b }));
    const touch = document.documentElement.dataset.touch === 'true';
    /** Further down in a list that scrolls. */
    const below = (b, r) => {
      const list = b.closest('#station')?.getBoundingClientRect();
      return list && (r.top < list.top || r.bottom > list.bottom);
    };
    for (const { name, r, b } of boxes) {
      if (below(b, r)) continue;
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`${name} is off the screen`);
      if (touch && Math.min(r.width, r.height) < 36) out.push(`${name} is too small`);
      if (r.top > innerHeight && b.closest('#settings')) continue; // further down in the list
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!b.contains(top)) out.push(`${name} is covered by ${top?.id || top?.className}`);
    }
    return out;
  });

/** Listens in on what the page asks of the browser. */
export const spy = (page) =>
  page.addInitScript(() => {
    window.asked = [];
    let on = null;
    const say = () => document.dispatchEvent(new Event('fullscreenchange'));
    Object.defineProperty(document, 'fullscreenEnabled', { get: () => true });
    Object.defineProperty(document, 'fullscreenElement', { get: () => on });
    Element.prototype.requestFullscreen = async function () {
      window.asked.push('full');
      on = this;
      say();
    };
    document.exitFullscreen = async () => {
      window.asked.push('window');
      on = null;
      say();
    };
    ScreenOrientation.prototype.lock = async (way) => window.asked.push(way);
    window.buzzed = 0;
    Navigator.prototype.vibrate = () => ++window.buzzed;
    window.gains = [];
    // The level a bus is sent to. Not gain.value: without a sound device (CI) the clock of the sound stands still.
    const send = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (to, ...more) {
      this.goal = to;
      return send.call(this, to, ...more);
    };
    const make = BaseAudioContext.prototype.createGain;
    BaseAudioContext.prototype.createGain = function () {
      const g = make.call(this);
      window.gains.push(g);
      return g;
    };
  });
