// Pictures of characters without the game. shoot(shots, folder) returns the files. Shots are described in studio.js.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

export async function shoot(shots, folder) {
  const { outputFiles } = await build({
    entryPoints: ['tools/clipcheck/studio.js'],
    bundle: true,
    write: false,
    format: 'iife',
    loader: { '.json': 'json' },
  });
  mkdirSync(folder, { recursive: true });
  const local = [process.env.CHROME_PATH, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch(local ? { executablePath: local, args } : { channel: 'chrome', args });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(e.message));
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: outputFiles[0].text });
  await page.waitForFunction(() => window.ready);
  const files = [];
  for (const [i, shot] of shots.entries()) {
    const url = await page.evaluate((s) => window.shoot(s), shot);
    const file = path.join(folder, `${String(i).padStart(2, '0')}-${(shot.name || shot.take || 'shot').replace(/\W+/g, '_')}.png`);
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    files.push(file);
  }
  await browser.close();
  return files;
}
