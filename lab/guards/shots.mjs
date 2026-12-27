// Pictures of the casts. node lab/guards/shots.mjs outlines|cast N|close N|count|blind [N] --out sheet.png
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const [what, n = '0'] = process.argv.slice(2);
const out = process.argv[process.argv.indexOf('--out') + 1];
const { outputFiles } = await build({
  entryPoints: ['lab/guards/shots.js'],
  bundle: true,
  write: false,
  format: 'iife',
  loader: { '.json': 'json' },
});
const local = [process.env.CHROME_PATH, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch(local ? { executablePath: local, args } : { channel: 'chrome', args });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
page.on('console', (m) => m.type() === 'error' && console.error(m.text()));
await page.setContent('<body></body>');
await page.addScriptTag({ content: outputFiles[0].text });
await page.waitForFunction(() => window.ready);
const { outlines, casts } = await page.evaluate(() => window.names());
const cast = casts[+n] || [];
const row = (mood, more) => ({ name: mood, who: [['hero', 0, 0.3, 1.4], ...cast.map((id, i) => [id, [-4.4, -2.2, 2.3, 4.5][i], 0, 1.3])], mood, w: 1500, h: 560, half: 2.4, at: [0, 1.4, 0], ...more }); // prettier-ignore
const one = (id, mood, more) => ({ name: `${id.split(' ').at(-1)} ${mood}`, who: [[id, 0, 0]], mood, w: 300, h: 300, half: 1.75, at: [0, 1.1, 0], ...more }); // prettier-ignore
/** half such that a two-metre body is about 60 px high. */
const tiny = { half: 2.1, w: 96, h: 96, outline: true, at: [0, 1.1, 0] };
const SHOTS = {
  outlines: () => outlines.map((id) => ({ ...one(id, 'calm', tiny), name: id.slice(8).replace(/\w+ /, '') })),
  cast: () => [row('calm'), row('hunting'), row('furious')],
  close: () => ['calm', 'hunting'].flatMap((m, i) => cast.map((id) => one(id, m, { tilt: 1.1, turn: i ? 0.9 : 0, w: 380, h: 380, half: 1.8, at: [0, 1.25, 0], who: [[id, 0, 0, 1.2]] }))), // prettier-ignore
  blind: () => casts.flatMap((c, i) => [0, 1, 2, 3].map((k) => (k * 3 + i + 1) % 4).flatMap((k) => ['calm', 'hunting'].map((m) => ({ ...one(c[k], m, tiny), name: `${'ABC'[i]}` })))), // prettier-ignore
};
if (what === 'count') for (const id of casts.flat()) console.log(id, await page.evaluate((s) => window.triangles(s), id));
else {
  const dir = mkdtempSync(path.join(tmpdir(), 'casts-'));
  const files = [];
  for (const [i, shot] of SHOTS[what]().entries()) {
    const url = await page.evaluate((s) => window.shoot(s), shot);
    files.push(path.join(dir, `${String(i).padStart(2, '0')}-${shot.name.replace(/\W+/g, '_')}.png`));
    writeFileSync(files.at(-1), Buffer.from(url.split(',')[1], 'base64'));
  }
  const cols = { outlines: 9, cast: 1, close: 4, blind: 8 }[what];
  console.log(
    execFileSync('python3', ['tools/contact_sheet.py', ...files, '--cols', `${cols}`, '--out', out])
      .toString()
      .trim(),
  );
}
await browser.close();
