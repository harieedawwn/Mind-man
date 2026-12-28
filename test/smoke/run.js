// Opens the built page on three screen shapes, presses real buttons, plays a recorded job, checks the drawing budget.
// node test/smoke/run.js [phone-landscape|phone-small|desktop] [playAsPerson|watchReplay|devPage|shell|settingsWork|oldSave|hostile]
// Needs dist/ (npm run build) and a Chrome; without one it is skipped, except in CI.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { decode } from '../../src/rules.js';
import { jobAt, runJob } from '../bots/job.js';
import { FLAGS, PAGE, SHAPES, frames, layoutProblems, open, shots, waitReady } from './page.js';
import { hostile } from './hostile.js';
import { oldSave, settingsWork, shell } from './shell.js';
const BUDGET = { calls: 90, triangles: 120000, script: process.env.CI ? 4 : 8 }; // script: median ms per frame. CI judges; other machines are slower and uneven
async function playAsPerson(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '');
  const start = await page.evaluate(() => ({ ...window.__mm.game.g.p }));
  if (shape === 'desktop') await page.keyboard.press('Enter');
  else await page.tap('#play');
  await frames(page, 2);
  assert.deepEqual(await layoutProblems(page), []);
  if (shape === 'desktop') {
    await page.keyboard.down('KeyW');
    await frames(page, 40);
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyE');
  } else {
    const touch = (type, x, y) =>
      page.dispatchEvent('#stage', type, { pointerId: 5, pointerType: 'touch', clientX: x, clientY: y, bubbles: true });
    await touch('pointerdown', 110, 300);
    await touch('pointermove', 110, 240);
    await frames(page, 40);
    await touch('pointerup', 110, 240);
    await page.tap('[data-tool=barrier]');
  }
  await frames(page, 5);
  const now = await page.evaluate(() => ({ y: window.__mm.game.g.p.y, bars: window.__mm.game.g.bars.length }));
  assert.ok(now.y < start.y - 1, `the hero walked up: ${start.y} to ${now.y}`);
  assert.equal(now.bars, 1, 'the barrier button works');
  assert.deepEqual(await layoutProblems(page), []);
  await page.evaluate(() => {
    window.copied = '';
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => (window.copied = t) } });
  });
  await page.click('#stop');
  await page.click('#pause [data-open=settings]');
  await page.click('#report');
  const report = decode(await page.evaluate(() => window.copied));
  assert.ok(report.ticks > 40 && report.changes.length > 1, 'the bug report holds the game');
  await page.click('#settings-close');
  await page.click('#resume');
  await frames(page, 100);
  if (shots) await page.screenshot({ path: `${shots}/${shape}-play.png` });
  await endings(page);
  assert.deepEqual(errors, []);
  await context.close();
}
/** Dying, looking back, trying again; then getting out and starting over. */
async function endings(page) {
  const title = () =>
    page.evaluate(() =>
      document.getElementById('panel').hidden ? null : document.getElementById('panel').textContent.trim().replace(/\\s+/g, ' '),
    );
  await page.evaluate(() => Object.assign(window.__mm.game.g, { state: 'dead', cause: 'Test death' }));
  await frames(page, 70);
  assert.equal(await title(), 'Test death');
  await page.click('#alt');
  await frames(page, 30);
  await page.click('#main');
  await frames(page, 3);
  assert.deepEqual([await title(), await page.evaluate(() => window.__mm.game.g.state)], [null, 'play']);
  await page.evaluate(() => {
    const { g } = window.__mm.game;
    Object.assign(g, { prize: true, bag: 500, value: 500 });
    const { exit } = g.level;
    Object.assign(g.p, { x: exit.x + exit.w / 2, y: exit.y + exit.h / 2 });
  });
  await frames(page, 5);
  assert.match(await title(), /^5000:0\d0$/, 'bag, time and guards broken');
  await page.click('#main');
  await frames(page, 3);
  assert.deepEqual(await page.evaluate(() => [window.__mm.game.g.heat, window.__mm.game.g.bag]), [1, 0]);
}

/** A bot's job, watched on the page: it must end the same, inside the budget, with nothing compiled on the way. */
async function watchReplay(browser, shape) {
  const n = { 'phone-small': 1, 'phone-landscape': 12, desktop: 3 }[shape];
  const { page, context, errors } = await open(browser, shape, `?dev&replay=${runJob(jobAt(n)).code}`);
  const seen = await page.evaluate(() => {
    const { game, view } = window.__mm;
    const max = { calls: 0, triangles: 0, before: view.stats.programs, after: 0, frames: 0 };
    const ms = [];
    game.skipTo(game.tape.ticks - 60 * 20); // the last twenty seconds are drawn
    view.reset();
    game.speed = 6;
    while (!game.tape.done && max.frames < 400) {
      const t = performance.now();
      window.__mm.frame(1 / 60);
      ms.push(performance.now() - t);
      max.frames++;
      max.calls = Math.max(max.calls, view.stats.calls);
      max.triangles = Math.max(max.triangles, view.stats.triangles);
    }
    max.after = view.stats.programs;
    return { ...max, script: ms.sort((a, b) => a - b)[ms.length >> 1], same: game.tape.same, guards: game.g.guards.length };
  });
  assert.equal(seen.same, true, 'the replay ended as recorded');
  assert.ok(seen.calls < BUDGET.calls, `${seen.calls} draw calls`);
  assert.ok(seen.triangles < BUDGET.triangles, `${seen.triangles} triangles`);
  assert.equal(seen.after, seen.before, 'a shader was compiled during play');
  assert.ok(seen.script < BUDGET.script, `${seen.script.toFixed(1)} ms of script per frame`);
  assert.deepEqual(errors, []);
  await context.close();
  return `${seen.calls} calls, ${Math.round(seen.triangles / 1000)}k triangles, ${seen.script.toFixed(1)} ms`;
}

/** Every button of the dev page, then the planted bug seen through its code. */
async function devPage(browser, shape) {
  const { page, context, errors } = await open(browser, shape, '?dev');
  await page.click('.dev-open');
  await page.evaluate(() => document.querySelectorAll('.dev details').forEach((d) => (d.open = true)));
  if (shape === 'desktop') {
    await page.click('.dev-body button:has-text("The gate")');
    await page.keyboard.press('KeyE');
    await frames(page, 3);
    assert.equal(await page.evaluate(() => window.__mm.game.g.bars.length), 1, 'keys still play the game after a dev button');
  }
  const labels = await page.$$eval('.dev-body button', (all) => all.map((b) => b.textContent));
  for (const want of ['The gate', 'The Ram', 'No damage', 'Bodies', 'crack', 'strike.ram', 'Copy bug report'])
    assert.ok(labels.includes(want), `dev page lists ${want}`);
  const skip = /report|played jobs|Play this code|Go to|Leave/;
  await page.evaluate((source) => {
    let kit = 0;
    for (const b of document.querySelectorAll('.dev-body button')) {
      if (new RegExp(source).test(b.textContent) || !b.isConnected) continue;
      b.click(); // what he brings changes the rules at once: a picture for every eighth of those 64 is enough
      if (!b.title || kit++ % 8 === 0) window.__mm.frame(1 / 60);
    }
    for (const s of document.querySelectorAll('.dev-body select')) {
      for (const o of s.options) {
        s.value = o.value;
        s.dispatchEvent(new Event('change'));
        if (s.options.length < 20 || o.index % 9 === 0) window.__mm.frame(1 / 60);
      }
    }
    // without a graphics card the pictures pile up: wait for the last one here, or leaving the page has to
    const gl = window.__mm.view.el.getContext('webgl2');
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }, skip.source);
  assert.deepEqual(await layoutProblems(page), []);
  if (shots) await page.screenshot({ path: `${shots}/${shape}-dev.png` });
  const planted = runJob({ ...jobAt(0), room: 4 }, { 60: [['shove', 4, 6600, 2640]] });
  await page.goto(`${PAGE}?dev&replay=${planted.code}`);
  await waitReady(page);
  await page.evaluate(() => (window.__mm.hold = true));
  await frames(page, 30, 6);
  const end = await page.evaluate(() => ({
    same: window.__mm.game.tape.same,
    shade: window.__mm.game.g.guards[4],
    ticks: window.__mm.game.rec.ticks,
  }));
  assert.deepEqual([end.same, end.shade.x, end.shade.y, end.ticks], [true, planted.g.guards[4].x, planted.g.guards[4].y, planted.ticks]);
  if (shots) await page.screenshot({ path: `${shots}/${shape}-planted.png` });
  assert.deepEqual(errors, []);
  await context.close();
}

const local = [process.env.CHROME_PATH, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const wanted = process.argv[2] ? [process.argv[2]] : Object.keys(SHAPES);
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch(local ? { executablePath: local, args: FLAGS } : { channel: 'chrome', args: FLAGS }).catch((e) => {
  if (process.env.CI) throw e;
  console.log('skipped: no Chrome here, set CHROME_PATH. CI runs this part.');
  process.exit(0);
});
let failed = 0;
for (const shape of wanted) {
  for (const part of [playAsPerson, shell, settingsWork, oldSave, hostile, watchReplay, devPage].filter(
    (f) => !process.argv[3] || f.name === process.argv[3],
  )) {
    const t = performance.now();
    const answer = await part(browser, shape).then(
      (more) => `ok   ${shape} ${part.name} ${more || ''}`,
      (e) => {
        failed++;
        return `FAIL ${shape} ${part.name}: ${e.message}`;
      },
    );
    console.log(`${answer} (${((performance.now() - t) / 1000).toFixed(1)}s)`);
  }
}
await browser.close();
process.exitCode = failed ? 1 : 0;
