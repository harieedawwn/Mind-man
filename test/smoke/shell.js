// The page around the game: title, fullscreen, the turn picture, pause, words on the play screen, each setting by its effect, old saves.
import assert from 'node:assert/strict';
import { SETTINGS } from '../../src/core/save.js';
import { PAGE, SHAPES, frames, layoutProblems, open, spy, waitReady } from './page.js';

const isPhone = (shape) => shape !== 'desktop';
const time = (page) => page.evaluate(() => window.__mm.game.rec.ticks);
const visible = (page, id) => page.evaluate((n) => !document.getElementById(n).hidden, id);
const asked = (page) => page.evaluate(() => window.asked.splice(0));
const touch = (page, type, id, x, y, at = '#stage') =>
  page.dispatchEvent(at, type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true });
/** Words a player can see. Pictures and key caps have none. */
const words = (page) =>
  page.evaluate(() => {
    const out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const { parentElement: el, data } = walk.currentNode;
      if (data.trim() && !el.closest('script, style') && el.checkVisibility({ visibilityProperty: true })) out.push(data.trim());
    }
    return out;
  });

export async function shell(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '', spy);
  const phone = isPhone(shape);
  assert.ok(await visible(page, 'title'), 'it begins with the title');
  await frames(page, 30);
  assert.equal(await time(page), 0, 'the title waits');
  assert.deepEqual(await words(page), [], 'words on the title');
  await (phone ? page.tap('#play') : page.click('#play'));
  assert.deepEqual(await asked(page), phone ? ['full', 'landscape'] : [], 'the first tap');
  await frames(page, 30);
  assert.equal(await time(page), 30, 'the game runs at once');
  if (phone) assert.deepEqual(await words(page), [], 'words on the play screen');
  await page.evaluate(() => {
    const { game, view } = window.__mm;
    game.start({ seed: 5 }); // the first job has no strongroom
    view.build(game.g.level);
    const { g } = game;
    const room = g.strong.findIndex(Boolean);
    const r = g.level.rooms[room];
    window.__mm.game.tick({ move: 0, focus: false, acts: [['jump', room]] });
    Object.assign(g.p, { x: r.x + r.w / 2, y: r.y + r.h / 2, inv: 9 });
    g.cheat.god = true;
  });
  await frames(page, 12);
  assert.ok((await page.$$('#goal .seal')).length, 'the stones to break are shown');
  if (phone) assert.deepEqual(await words(page), [], 'words in a strongroom');
  await fullscreenButton(page, phone);
  await pausing(page);
  if (phone) await upright(page, shape);
  assert.deepEqual(errors, []);
  await context.close();
}
async function fullscreenButton(page, phone) {
  const state = () => page.getAttribute('#corner [data-full]', 'aria-pressed');
  if (!phone) await page.click('#corner [data-full]');
  await asked(page);
  assert.equal(await state(), 'true');
  await page.click('#corner [data-full]');
  assert.deepEqual([await state(), await asked(page)], ['false', ['window']]);
  assert.equal(await page.evaluate(() => window.__mm.pause.frozen), false, 'leaving by the button does not stop the game');
  await touch(page, 'pointerup', 3, 200, 200);
  assert.deepEqual(await asked(page), [], 'left on purpose: a tap does not bring it back');
  await page.click('#corner [data-full]');
  assert.deepEqual(await asked(page), ['full', 'landscape']);
  await page.evaluate(() => document.exitFullscreen()); // the phone's own gesture
  assert.ok(await visible(page, 'pause'), 'thrown out of fullscreen: the game waits');
  await touch(page, 'pointerup', 3, 200, 200);
  assert.deepEqual(await asked(page), ['window', 'full', 'landscape'], 'the next tap brings it back');
  await page.click('#resume');
  await frames(page, 100);
}
async function pausing(page) {
  await page.keyboard.press('Escape');
  const t = await time(page);
  await frames(page, 60);
  assert.equal(await time(page), t, 'pause stops time');
  assert.deepEqual(await layoutProblems(page), []);
  await page.keyboard.press('Escape');
  await frames(page, 30);
  assert.deepEqual([await time(page), await visible(page, 'count')], [t, true], 'a countdown first');
  await frames(page, 80);
  assert.ok((await time(page)) > t, 'then it goes on');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  });
  assert.ok(await visible(page, 'pause'), 'a hidden page pauses');
  assert.equal(await page.evaluate(() => window.mmBack()), 'ask', "the app's back button: paused already, so ask");
  await page.click('#resume');
  await frames(page, 100);
  assert.deepEqual([await page.evaluate(() => window.mmBack()), await visible(page, 'pause')], ['done', true]);
  await page.click('#resume');
  await frames(page, 100);
}
/** Turned in the middle of a job, with a thumb on the stick and a tool held. */
async function upright(page, shape) {
  const { width, height } = SHAPES[shape].viewport;
  const place = () => page.evaluate(() => [window.__mm.game.g.p.x, window.__mm.game.g.p.y, window.__mm.game.g.bars.length]);
  await touch(page, 'pointerdown', 5, 110, 200);
  await touch(page, 'pointermove', 5, 60, 200);
  await frames(page, 5);
  await page.setViewportSize({ width: height, height: width });
  await page.waitForFunction(() => window.__mm.pause.upright);
  assert.ok(await visible(page, 'turn'));
  assert.equal(await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight - 30).closest('#turn')?.id), 'turn');
  const [t, was] = [await time(page), await place()];
  await touch(page, 'pointermove', 5, 200, 200);
  await page.touchscreen.tap(height - 60, width - 60);
  await frames(page, 60);
  assert.deepEqual([await time(page), await place()], [t, was], 'upright nothing moves');
  await page.setViewportSize({ width, height });
  await page.waitForFunction(() => !window.__mm.pause.upright);
  await frames(page, 30);
  assert.deepEqual([await time(page), await visible(page, 'count')], [t, true], 'turned back: the countdown');
  await touch(page, 'pointermove', 5, 200, 200);
  await frames(page, 100);
  assert.ok((await time(page)) > t);
  assert.equal(await page.evaluate(() => window.__mm.input.read().move), 0, 'the old finger is forgotten');
}

/** Every setting is judged by what it does, not by its switch. */
export async function settingsWork(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '', spy);
  await page.click('#play');
  await page.evaluate(() => {
    const { g } = window.__mm.game;
    g.cheat.god = true;
    window.count = (f) => Array.from({ length: 24 }, (_, i) => f(i));
  });
  await frames(page, 3);
  const set = (changes) => page.evaluate((c) => window.__mm.settings.set(c), changes);
  const look = {
    quality: () => [window.__mm.view.stats.shadow, window.__mm.view.stats.size[0]].join(),
    fps: () => window.count(() => window.__mm.screen.due(1000 / 60)).filter(Boolean).length,
    size: () => document.querySelector('[data-tool]').getBoundingClientRect().width,
    side: () => document.querySelector('[data-tool]').getBoundingClientRect().left,
    vibration() {
      window.buzzed = 0;
      window.__mm.game.g.ev.push({ k: 'seal', x: 0, y: 0, ang: 0 });
      window.__mm.frame(1 / 60);
      return window.buzzed;
    },
    /** How far a point of the floor wanders on the screen after a hard knock. */
    shake() {
      const { view, game } = window.__mm;
      const S = game.picture();
      let t = S.t;
      const at = () => (view.draw({ ...S, t: (t += 1 / 60) }, 1 / 60), view.project(game.g.p.x, game.g.p.y).x);
      window.count(at);
      view.events([{ k: 'seal', x: -90, y: -90, ang: 0 }]);
      const all = window.count(at);
      return Math.max(...all) - Math.min(...all) > 2;
    },
    /** Does he flicker after a blow? */
    calm() {
      const { view, game } = window.__mm;
      const S = game.picture();
      const drawn = window.count((i) => {
        view.draw({ ...S, t: S.t + i / 30, p: { ...S.p, inv: 0.8, act: null } }, 1 / 30);
        return view.stats.triangles;
      });
      return Math.max(...drawn) - Math.min(...drawn) > 1000;
    },
    contrast() {
      const { view, game } = window.__mm;
      const { x, y } = game.g.p;
      view.draw({ ...game.picture(), tele: [{ k: 'circle', x, y, r: 2, ph: 1, p: 0.5, id: 1 }] }, 1 / 60);
      const more = view.stats.calls;
      view.draw({ ...game.picture(), tele: [] }, 1 / 60);
      return more - view.stats.calls;
    },
    /** A drag 45 degrees beside a chest: does Swap still mean the chest? */
    async aimHelp() {
      const { g } = window.__mm.game;
      g.guards = [];
      g.loot = [{ x: g.p.x, y: g.p.y - 4, v: 1, r: 0.4, prize: false }];
      const b = document.querySelector('[data-tool=swap]');
      const send = (type, x, y) =>
        b.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      b.setPointerCapture = () => {};
      send('pointerdown', 100, 100);
      send('pointermove', 130, 70);
      const { ang } = window.__mm.input.aiming();
      send('pointercancel', 130, 70);
      return Math.round((ang * 180) / Math.PI);
    },
  };
  const phone = isPhone(shape);
  const tries = {
    quality: [
      ['low', (v) => v.startsWith('0,')],
      ['medium', (v) => v.startsWith('1024,')],
      ['high', (v) => v.startsWith('2048,')],
    ],
    fps: [
      [30, (v) => v === 12],
      [60, (v) => v === 24],
    ],
    size: [
      [1, (v) => v === (phone ? 68 : 58)],
      [1.15, (v) => v > (phone ? 78 : 66)],
    ],
    shake: [
      [1, (v) => v],
      [0, (v) => !v],
    ],
    calm: [
      [false, (v) => v],
      [true, (v) => !v],
    ],
    contrast: [
      [false, (v) => v === 1],
      [true, (v) => v === 2],
    ],
    aimHelp: [
      [false, (v) => v === -45],
      [true, (v) => v === -90],
    ],
  };
  if (phone) {
    const { width } = SHAPES[shape].viewport;
    tries.side = [
      ['left', (v) => v < width / 2],
      ['right', (v) => v > width / 2],
    ];
    tries.vibration = [
      [true, (v) => v === 1],
      [false, (v) => v === 0],
    ];
  }
  for (const [key, list] of Object.entries(tries)) {
    for (const [value, right] of list) {
      await set({ [key]: value });
      const seen = await page.evaluate(look[key]);
      assert.ok(right(seen), `${key} ${value}: ${seen}`);
    }
  }
  const heard = (n, v) =>
    page.waitForFunction(([i, want]) => Math.abs((window.gains[i].gain.goal ?? window.gains[i].gain.value) - want) < 0.02, [n, v], {
      timeout: 5000,
    });
  const BUS = { sound: 2, ui: 3, music: 4 }; // in the order audio/graph.js makes them, after the master
  await page.waitForFunction(() => window.gains.length > 4, null, { timeout: 15000 }); // the sounds have arrived
  for (const [key, i] of Object.entries(BUS)) {
    await set({ [key]: 0.3 });
    await heard(i, 0.3);
  }
  await page.click('#stop');
  await page.click('#pause [data-open=settings]');
  await page.click('[data-set=shake] [data-value="0.5"]');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage['mindman.save']).settings.shake), 0.5, 'the buttons set and save');
  await page.click('#reset');
  assert.deepEqual(await page.evaluate(() => window.__mm.settings.values), { ...SETTINGS });
  for (const [key, i] of Object.entries(BUS)) await heard(i, SETTINGS[key]);
  assert.deepEqual(errors, []);
  await context.close();
}

/** A record written by version 1 of the game: opens, keeps the best, is rewritten. */
export async function oldSave(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '');
  await page.evaluate(() => localStorage.setItem('mindman.save', '{"v":1,"best":730,"mute":true}'));
  await page.goto(PAGE);
  await waitReady(page);
  const now = await page.evaluate(() => [window.__mm.save.data.best, window.__mm.save.data.mute, window.__mm.settings.values]);
  assert.deepEqual(now, [730, true, { ...SETTINGS }]);
  assert.deepEqual(errors, []);
  await context.close();
}
