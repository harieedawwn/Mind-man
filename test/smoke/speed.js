// Frame times of the built page under a slowed processor: script and draw submission, not the drawing of the machine's own GPU.
// node test/smoke/speed.js [page.html] [low|medium|high|profile [level]]   Prints a markdown table. Run it alone.
// A number after the level is a limit in ms for 95% of the frames at 4 times slower: over it, the run fails. A page without quality levels gives one row per speed.
import path from 'node:path';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { jobAt, runJob } from '../bots/job.js';
const file = process.argv[2] || 'dist/index.html';
const local = [process.env.CHROME_PATH, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch(local ? { executablePath: local, args } : { channel: 'chrome', args });
const FRAMES = 260;
const code = runJob(jobAt(12)).code;

/** 260 frames of a bot's job at normal speed, one per display frame, so the drawing queue never backs up. */
async function measure(level, slow, profile) {
  const context = await browser.newContext({ viewport: { width: 640, height: 360 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto(`${pathToFileURL(path.resolve(file)).href}?dev&replay=${code}`);
  await page.waitForFunction(() => window.__mm && document.getElementById('load').hidden, null, { timeout: 60000 });
  const cdp = await context.newCDPSession(page);
  await page.evaluate((name) => {
    const m = window.__mm;
    m.hold = true;
    if (name) m.settings.set({ quality: name });
    m.game.skipTo(m.game.tape.ticks - 700);
    m.view.reset();
  }, level);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  if (profile) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
    await cdp.send('Profiler.start');
  }
  const ms = await page.evaluate(async (count) => {
    const out = [];
    for (let i = 0; i < count; i++) {
      await new Promise(requestAnimationFrame);
      const t = performance.now();
      window.__mm.frame(1 / 60);
      if (i > 20) out.push(performance.now() - t);
    }
    return out.sort((a, b) => a - b);
  }, FRAMES);
  if (profile) report((await cdp.send('Profiler.stop')).profile);
  await context.close();
  const at = (k) => ms[Math.floor(ms.length * k)].toFixed(1);
  return [at(0.5), at(0.95), at(0.99)];
}
/** Where the time goes, in ms per frame: with everything it calls, and by itself. */
function report({ nodes, samples, timeDeltas }) {
  const own = new Map();
  samples.forEach((id, i) => own.set(id, (own.get(id) || 0) + timeDeltas[i] / (FRAMES * 1000)));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rows = {};
  (function walk(n, above) {
    const { functionName, lineNumber } = n.callFrame;
    const key = `${functionName || '-'}:${lineNumber}`;
    const row = (rows[key] ||= { key, all: 0, own: 0 });
    let all = own.get(n.id) || 0;
    row.own += all;
    for (const c of n.children || []) all += walk(byId.get(c), [...above, key]);
    if (!above.includes(key)) row.all += all;
    return all;
  })(nodes[0], []);
  const top = Object.values(rows).sort((a, b) => b.all - a.all);
  for (const r of top.slice(0, 70)) console.log(r.all.toFixed(3), r.own.toFixed(3), r.key);
}
if (process.argv[3] === 'profile') console.log(await measure(process.argv[4] || null, 1, true));
else {
  const levels = (await (async () => {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(path.resolve(file)).href);
    await page.waitForFunction(() => window.__mm, null, { timeout: 60000 });
    const has = await page.evaluate(() => !!window.__mm.settings);
    await page.close();
    return has;
  })())
    ? ['low', 'medium', 'high'].filter((l) => !process.argv[3] || process.argv[3] === l)
    : [null];
  console.log('| level | processor | median | 95% | 99% |\n|---|---|---|---|---|');
  for (const level of levels)
    for (const slow of [1, 4, 6]) {
      const found = await measure(level, slow);
      console.log(`| ${level || 'before'} | ${slow}x | ${found.join(' | ')} |`);
      if (slow === 4 && Number(found[1]) > (Number(process.argv[4]) || Infinity)) process.exitCode = 1;
    }
}
await browser.close();
