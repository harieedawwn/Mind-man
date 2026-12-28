// The hostile list of docs/spec/testing.md, the part that needs a page: fingers, turning, slow frames, spoiled or blocked storage.
import assert from 'node:assert/strict';
import { PAGE, SHAPES, frames, open, waitReady } from './page.js';
const finger = (page, type, id, x, y, at = '#stage') =>
  page.evaluate(
    ([kind, pointerId, clientX, clientY, where]) => {
      const el = document.querySelector(where);
      el.setPointerCapture = () => {};
      el.dispatchEvent(
        new PointerEvent(kind, { pointerId, pointerType: 'touch', clientX, clientY, button: 0, bubbles: true, cancelable: true }),
      );
    },
    [type, id, x, y, at],
  );
const state = (page) =>
  page.evaluate(() => {
    const { game, input } = window.__mm;
    const { p, bars, cd } = game.g;
    return { x: p.x, y: p.y, bars: bars.length, cd: { ...cd }, aim: input.aiming(), ticks: game.rec.ticks, focus: input.read().focus };
  });

async function fingers(page, shape) {
  const { width, height } = SHAPES[shape].viewport;
  await finger(page, 'pointerdown', 1, 110, 200);
  await finger(page, 'pointermove', 1, 60, 200);
  await finger(page, 'pointerdown', 2, width - 60, 200, '[data-tool=barrier]');
  await finger(page, 'pointermove', 2, width - 120, 200, '[data-tool=barrier]');
  await finger(page, 'pointerdown', 3, 300, 100); // a third one lands on the picture
  await finger(page, 'pointermove', 3, 380, 100);
  const before = await state(page);
  await frames(page, 30);
  const both = await state(page);
  assert.ok(both.x < before.x - 0.5, 'the first thumb still steers');
  assert.equal(both.aim?.tool, 'barrier', 'the second still aims');
  await finger(page, 'pointerup', 3, 380, 100);
  await finger(page, 'pointerup', 1, 60, 200);
  await frames(page, 2);
  assert.equal((await state(page)).aim?.tool, 'barrier', 'lifting the others does not let go of the tool');
  // turned while he aims: no tool goes off, not now and not after turning back
  await page.setViewportSize({ width: height, height: width });
  await page.waitForFunction(() => window.__mm.pause.upright);
  await finger(page, 'pointerup', 2, 100, 100, '[data-tool=barrier]');
  await page.setViewportSize({ width, height });
  await page.waitForFunction(() => !window.__mm.pause.upright);
  await frames(page, 110);
  const after = await state(page);
  assert.deepEqual([after.bars, after.cd.barrier, after.aim, after.focus], [0, 0, null, false], 'turned in the middle of an aim');
  await finger(page, 'pointerdown', 4, width - 60, 200, '[data-tool=swap]');
  await finger(page, 'pointercancel', 4, width - 60, 200, '[data-tool=swap]'); // a call comes in
  await frames(page, 2);
  assert.deepEqual([(await state(page)).cd.swap, (await state(page)).aim], [0, null]);
}
/** A tool pressed in the very moment the page is hidden does not go off when he comes back. */
async function hidden(page) {
  await page.evaluate(() => {
    const press = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    for (const el of [document.body]) {
      el.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true }));
      press('keyup', 'KeyE');
    }
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  });
  const { ticks } = await state(page);
  await page.evaluate(() => window.__mm.frame(3600)); // an hour later
  assert.equal((await state(page)).ticks, ticks, 'time stood still');
  await page.click('#resume');
  await frames(page, 100);
  const now = await state(page);
  assert.ok(now.ticks > ticks && now.ticks < ticks + 60);
  assert.equal(now.bars, 0, 'no tool from before the break');
}
/** 20 pictures a second play the same game as 60. */
async function slowFrames(page) {
  const end = (dt) =>
    page.evaluate((step) => {
      const { game } = window.__mm;
      game.start({ seed: 5 });
      const read = () => ({ move: 40, focus: false, acts: [] });
      for (let t = 0; t < 8 - 1e-6; t += step) game.advance(step, { read, waiting: () => false, aim: () => null });
      return [game.rec.ticks, game.g.p.x, game.g.p.y];
    }, dt);
  const [quick, slow] = [await end(1 / 60), await end(1 / 20)];
  assert.ok(Math.abs(quick[0] - slow[0]) <= 1 && Math.hypot(quick[1] - slow[1], quick[2] - slow[2]) < 0.1, `${quick} and ${slow}`);
}
const block = (page) =>
  page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    }),
  );
const SPOILED = [
  '{"v":2,"best":"many","settings":{"quality":"ultra","sound":null,"size":-5,"shake":"x"},"measured":"gone"}',
  '{"v":2,"settings":null}',
  '{"v":-3}',
  '[]',
  '{"v":2,"set',
];
async function storage(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '', block);
  await page.click('#play');
  await frames(page, 5);
  await page.evaluate(() => {
    window.__mm.settings.set({ shake: 0.5 });
    Object.assign(window.__mm.game.g, { state: 'dead', cause: 'Test' });
  });
  await frames(page, 70);
  assert.deepEqual(errors, [], 'storage blocked');
  await context.close();
  const next = await open(browser, shape, '');
  for (const text of SPOILED) {
    await next.page.evaluate((t) => localStorage.setItem('mindman.save', t), text);
    await next.page.goto(PAGE);
    await waitReady(next.page);
    await next.page.click('#play');
    await next.page.evaluate(() => (window.__mm.hold = true));
    await frames(next.page, 3);
    const size = await next.page.evaluate(() => document.querySelector('[data-tool]').getBoundingClientRect().width);
    assert.ok(size > 40 && size < 90, `${text}: buttons of ${size} px`);
    assert.deepEqual(next.errors, [], text);
  }
  await next.context.close();
}
export async function hostile(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '');
  await page.click('#play');
  await frames(page, 5);
  if (shape !== 'desktop') await fingers(page, shape);
  await hidden(page);
  await slowFrames(page);
  assert.deepEqual(errors, []);
  await context.close();
  await storage(browser, shape);
}
