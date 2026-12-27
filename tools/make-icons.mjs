// Renders assets/icon/*.svg to the pictures the page and the app need. Run by hand after changing an svg: node tools/make-icons.mjs
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
const local = [process.env.CHROME_PATH, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
const browser = await chromium.launch(local ? { executablePath: local } : { channel: 'chrome' });
const page = await browser.newPage();
const uri = (name) => `data:image/svg+xml;base64,${readFileSync(`assets/icon/${name}.svg`).toString('base64')}`;

/** layers: [svg name, size in share of the picture, how far down its middle lies]. round: corner radius in share. */
async function draw(file, size, layers, { round = 0 } = {}) {
  await page.setViewportSize({ width: size, height: size });
  const img = ([name, k, y = 0.5]) =>
    `<img src="${uri(name)}" style="position:absolute;width:${k * 100}%;left:${(1 - k) * 50}%;top:${(y - k / 2) * 100}%">`;
  await page.setContent(
    `<body style="margin:0;background:none"><div style="position:relative;width:${size}px;height:${size}px;overflow:hidden;border-radius:${round * size}px">${layers.map(img).join('')}</div>`,
  );
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, omitBackground: true });
}
const whole = [['back', 1], ['front', 0.94, 0.55]]; // prettier-ignore
for (const size of [192, 512]) await draw(`assets/icon/icon-${size}.png`, size, whole, { round: 0.2 });
await draw('assets/icon/maskable-512.png', 512, [['back', 1], ['front', 0.76, 0.57]]); // prettier-ignore
const res = 'android/res';
await draw(`${res}/drawable-nodpi/icon_back.png`, 432, [['back', 1]]);
await draw(`${res}/drawable-nodpi/icon_front.png`, 432, [['front', 0.68, 0.56]]);
await draw(`${res}/drawable-nodpi/icon_mono.png`, 432, [['mono', 0.6, 0.54]]);
await browser.close();
