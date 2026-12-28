// The whole round on the page: a job lost and a job done, home, three kinds of chest, keep, buy, merge, dress, the next job. And closed in between.
import assert from 'node:assert/strict';
import { HIDEOUT } from '../../src/content/hideout/index.js';
import { begin } from '../../src/growth/index.js';
import { TOOLS } from '../../src/rules.js';
import { PAGE, frames, layoutProblems, open, waitReady } from './page.js';
const BUDGET = { calls: 90, triangles: 120000 };

const owned = (page) => page.evaluate(() => JSON.parse(localStorage['mindman.save']).owned);
const mode = (page) => page.evaluate(() => [window.__mm.evening.home.on, window.__mm.evening.home.at, window.__mm.evening.home.unbox.mode]);
/** Moves time until this is true: at most so many seconds of the game's time. */
async function until(page, seconds, what, test) {
  for (let i = 0; i < seconds * 3; i++) {
    if (await page.evaluate(test)) return;
    await page.evaluate(() => [1, 2, 3, 4].forEach(() => window.__mm.frame(1 / 12)));
  }
  assert.fail(`${what}: not after ${seconds} s, ${await mode(page)}`);
}
/** Ends the job he is on. */
const finish = (page, state, chests) =>
  page.evaluate(
    ([how, list]) => {
      const { g } = window.__mm.game;
      Object.assign(g, { state: how, cause: 'Test death', carried: list, value: 500, bag: 500 });
    },
    [state, chests],
  );
const chest = (kind, seed, v = 60) => ({ kind, seed, v });
/** Without a graphics card the pictures pile up: wait for the last one, or the next step pays for all of them. */
const drain = (page) =>
  page.evaluate(() => {
    const gl = window.__mm.view.el.getContext('webgl2');
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  });
/** A picture of a sixteenth of the pixels: these tests look at the page, and CI draws without a graphics card. */
const coarse = (page) => page.evaluate(() => window.__mm.view.resize(innerWidth, innerHeight, 0.25));
const press = async (page, what) => {
  await drain(page);
  await page.click(what, { timeout: 15000 });
};
const reopen = async (page) => {
  await page.goto(PAGE);
  await waitReady(page);
  await page.evaluate(() => (window.__mm.hold = true));
  await coarse(page);
  await press(page, '#play');
  await frames(page, 5);
};
/** Opens the chest that waits and keeps one thing. */
async function openOne(page, keep) {
  await until(page, 5, 'a chest waits', () => window.__mm.evening.home.unbox.mode === 'wait');
  await page.mouse.click(300, 90);
  await until(page, 8, 'three things rise', () => window.__mm.evening.home.unbox.mode === 'choose');
  assert.ok((await page.$$('.find')).length >= 3);
  assert.deepEqual(await layoutProblems(page), []);
  await press(page, `[data-item="${keep}"]`);
}

export async function homeRound(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '');
  await coarse(page);
  await press(page, '#play');
  await frames(page, 5);
  assert.equal(await page.evaluate(() => window.__mm.game.g.seed), 0, 'the first job is the one built by hand');

  // caught: what is lost is shown, and somebody has left a strongbox at home
  await finish(page, 'dead', [chest('crate', 1), chest('strongbox', 2)]);
  await frames(page, 70);
  assert.equal(await page.textContent('#cause'), 'Test death');
  assert.equal((await page.$$('#lost span')).length, 2);
  assert.deepEqual(await layoutProblems(page), []);
  await drain(page);
  const slow = await page.evaluate(() => {
    const t = performance.now();
    document.getElementById('other').click();
    window.__mm.frame(1 / 60);
    return performance.now() - t;
  });
  assert.ok(slow < 1000, `from the end of one job into the next: ${Math.round(slow)} ms`);
  assert.deepEqual([await page.evaluate(() => window.__mm.game.g.state), (await owned(page)).chests.length], ['play', 1]);

  // out: home with three more
  await finish(page, 'out', [chest('crate', 5), chest('strongbox', 6), chest('reliquary', 77, 500)]);
  await drain(page);
  const home = await page.evaluate(() => {
    const t = performance.now();
    window.__mm.frame(1 / 60);
    window.__mm.frame(1 / 60);
    return performance.now() - t;
  });
  assert.ok(home < 500, `home after ${Math.round(home)} ms`);
  assert.equal((await owned(page)).chests.length, 4);
  assert.deepEqual(await layoutProblems(page), []);
  await openOne(page, 0);

  // closed while a chest lies open: the same three things are there again
  await until(page, 5, 'the next one waits', () => window.__mm.evening.home.unbox.mode === 'wait');
  await page.mouse.click(300, 90);
  await frames(page, 10);
  const before = (await owned(page)).bench;
  await reopen(page);
  await press(page, '[data-station=bench]');
  await until(page, 5, 'open as it was', () => window.__mm.evening.home.unbox.mode === 'choose');
  assert.deepEqual((await owned(page)).bench, before);
  await press(page, '[data-item="1"]');
  for (let i = 0; i < 2; i++) await openOne(page, 0);
  await until(page, 4, 'back in the room', () => !window.__mm.evening.home.at);
  const rich = await owned(page);
  assert.deepEqual([rich.chests.length, rich.bench], [0, null]);
  assert.ok(rich.coin > 60, `${rich.coin} coin: the first step can be bought`);

  await spend(page);
  // the fullest room there is, with six chests waiting
  await page.evaluate(
    (all) => {
      const { store, goHome, home } = window.__mm.evening;
      window.before = store.owned;
      store.put({ ...store.owned, ...all });
      goHome();
      home.visit('bench');
      window.__mm.frame(1 / 60);
      home.unbox.press();
      home.unbox.release();
    },
    { home: HIDEOUT.map((s) => s.id), tools: Object.keys(TOOLS), chests: [1, 2, 3, 4, 5, 6].map((seed) => chest('reliquary', seed, 500)) },
  );
  const drawn = await page.evaluate(() => {
    window.__mm.frame(1 / 60);
    return window.__mm.view.den.cost;
  });
  assert.ok(drawn.calls < BUDGET.calls && drawn.triangles < BUDGET.triangles, JSON.stringify(drawn));

  await page.evaluate(() => {
    const { store, goHome } = window.__mm.evening;
    store.put(window.before);
    goHome();
  });

  // four things from a wide tray, opened by a finger that stays down
  await page.evaluate(
    (c) => {
      const { store, home } = window.__mm.evening;
      store.put({ ...store.owned, home: [...store.owned.home, 'wide-tray', 'second-look', 'two-hands'], chests: [c, { ...c, seed: 9 }] });
      home.visit('bench');
    },
    chest('reliquary', 8, 500),
  );
  await page.mouse.move(300, 90);
  await page.mouse.down();
  await page.evaluate(() => [...Array(36)].forEach(() => window.__mm.frame(1 / 20)));
  assert.equal((await mode(page))[2], 'choose', 'held: open in under two seconds');
  await page.mouse.up();
  assert.equal((await page.$$('.find')).length, 4);
  assert.deepEqual(await layoutProblems(page), []);
  const kept = await owned(page);
  await press(page, '[aria-label="Keep two"]');
  await press(page, '[data-item="0"]');
  assert.deepEqual(await owned(page), kept, 'one of two: nothing is decided yet');
  await press(page, '[data-item="2"]');
  assert.equal((await owned(page)).bench, null);
  await openOne(page, 3);
  await until(page, 4, 'back in the room again', () => !window.__mm.evening.home.at);

  // same again: one tap
  const { tools } = (await owned(page)).worn;
  await press(page, '#leave');
  await frames(page, 5);
  const job = await page.evaluate(() => ({
    on: window.__mm.evening.home.on,
    tools: window.__mm.game.g.loadout.tools,
    asked: window.__mm.game.g.conditions,
  }));
  assert.deepEqual(job, { on: false, tools, asked: ['blackout'] });
  assert.deepEqual(await layoutProblems(page), []);
  assert.deepEqual(errors, []);
  await context.close();
  return `home in ${Math.round(home)} ms, ${drawn.calls} calls, ${Math.round(drawn.triangles / 1000)}k triangles`;
}
/** Buys, merges, dresses and asks for a job, each at its station. */
async function spend(page) {
  await press(page, '[data-station=wardrobe]');
  await frames(page, 8);
  await press(page, '[data-buy=boot-rack]');
  assert.ok((await owned(page)).home.includes('boot-rack'));
  assert.deepEqual(await layoutProblems(page), []);
  // the rest of a long evening
  await page.evaluate(() => {
    const { store } = window.__mm.evening;
    store.put({ ...store.owned, coin: 900, tools: ['swap', 'barrier', 'anchor', 'decoy'], gear: { drape: [3, 0, 0, 0] } });
  });
  await press(page, '#back');
  await frames(page, 8);
  await press(page, '[data-station=merge]');
  await press(page, '[data-buy=merge-table]');
  await press(page, '[data-merge=drape]');
  assert.deepEqual((await owned(page)).gear.drape, [0, 1, 0, 0]);
  await press(page, '#back');
  await press(page, '[data-station=wardrobe]');
  await press(page, '[data-wear=drape]');
  assert.deepEqual((await owned(page)).worn.gear, [{ id: 'drape', grade: 2 }]);
  await press(page, '#back');
  // another tool in the second place: two taps, and the door is the third
  await press(page, '[data-carries=barrier]');
  await press(page, '[data-put=decoy]');
  assert.deepEqual((await owned(page)).worn.tools, ['swap', 'decoy', 'anchor']);
  assert.ok(await page.isVisible('#leave'));
  await press(page, '#back');
  await press(page, '[data-station=map]');
  await press(page, '[data-buy=dark-job]');
  await press(page, '[data-ask=blackout]');
  // too dear: nothing happens
  const poor = await owned(page);
  await page.evaluate(() => document.querySelector('.price.short')?.click());
  assert.deepEqual(await owned(page), poor);
  await page.keyboard.press('Escape');
  assert.equal((await mode(page))[1], null, 'Escape leaves the station');
  await frames(page, 8);
}

/** Somebody who reads nothing: he presses only what is ringed or gold. From the end of the first job he must get into the second. */
export async function noReading(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '');
  await coarse(page);
  await press(page, '#play');
  await frames(page, 5);
  await finish(page, 'out', [chest('crate', 5), chest('strongbox', 6)]);
  const did = await page.evaluate(() => {
    const seen = (s) => [...document.querySelectorAll(`#home ${s}`)].find((e) => e.checkVisibility({ visibilityProperty: true }));
    const list = [];
    for (let i = 0; i < 1500; i++) {
      window.__mm.frame(1 / 15);
      const { home } = window.__mm.evening;
      if (!home.on && i > 2) return list;
      if (i % 8) continue;
      if (seen('.tap')) {
        home.unbox.press();
        home.unbox.release();
        list.push('chest');
      } else {
        const b = seen('.find') || seen('.price:not(.short)') || seen('#back') || seen('.spot.now') || seen('#leave.now');
        b?.click();
        if (b) list.push(b.dataset.buy ? 'buy' : b.id || b.dataset.station || 'keep');
      }
    }
    return [...list, 'lost'];
  });
  assert.deepEqual([did.at(-1), did.filter((k) => k === 'chest').length, did.includes('buy')], ['leave', 2, true], did.join(' '));
  assert.equal(await page.evaluate(() => window.__mm.evening.store.owned.jobs), 1);
  assert.deepEqual(errors, []);
  await context.close();
  return did.join(' ');
}

/** The seams between job and home: the page closed in the middle of a job, home without finishing it, and the game open in two tabs. */
export async function seams(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '');
  const seed = (p) => p.evaluate(() => window.__mm.game.g.seed);
  const rich = { ...begin(5), jobs: 4, coin: 500, tools: Object.keys(TOOLS).slice(0, 5), home: ['hard-door'], chests: [chest('crate', 1)] };
  await page.evaluate((owned) => window.__mm.evening.store.put(owned), rich);

  // closed in the middle of a job: the same building waits, nothing is gone, and it pays once
  await reopen(page);
  await press(page, '#leave');
  await frames(page, 5);
  const first = await seed(page);
  await reopen(page);
  assert.deepEqual([(await owned(page)).chests.length, (await owned(page)).job.seed], [1, first]);
  await page.evaluate(() => (window.__mm.evening.home.on ? window.__mm.evening.go() : null));
  await frames(page, 5);
  assert.equal(await seed(page), first, 'he cannot change the building by closing the page');

  // home from the pause menu: the job was not finished, nothing is paid and nothing is lost
  await page.click('#stop');
  await page.click('#go-home');
  await frames(page, 5);
  assert.deepEqual([(await owned(page)).jobs, (await owned(page)).chests.length], [4, 1]);

  // a second tab buys something; the first one must not write its old record over it
  const other = await context.newPage();
  await reopen(other);
  await other.evaluate(() => window.__mm.evening.store.put({ ...window.__mm.evening.store.owned, coin: 77, goods: [] }));
  await page.waitForFunction(() => window.__mm.evening.store.owned.coin === 77, null, { timeout: 5000 });
  await page.evaluate(() => window.__mm.settings.set({ shake: 0.5 }));
  assert.equal((await owned(page)).coin, 77);
  await other.close();

  // out, and the screen of the end shown only once: the same job told twice pays once
  await page.evaluate(() => window.__mm.evening.go());
  await finish(page, 'out', [chest('crate', 5)]);
  await frames(page, 3);
  const paid = await owned(page);
  await page.evaluate(() => window.__mm.evening.end());
  assert.deepEqual([paid.jobs, (await owned(page)).jobs, (await owned(page)).chests.length], [5, 5, paid.chests.length]);
  assert.deepEqual(errors, []);
  await context.close();
}
