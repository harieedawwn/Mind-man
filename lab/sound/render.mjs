// Renders job.json to a sound file through the page's own code and measures it. node lab/sound/render.mjs <out folder> [picture.png]
// "loud together" is counted from the orders the graph really got, not from what the mixer believes.
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import SOUNDS from '../../src/audio/sounds.json' with { type: 'json' };
import { LOUD } from '../../src/audio/mixer.js';
const [folder, picture] = process.argv.slice(2);
const RATE = 44100;
const TYPES = { html: 'text/html', js: 'text/javascript', mp3: 'audio/mpeg', woff2: 'font/woff2' };
const made = await build({ entryPoints: ['lab/sound/page.js'], bundle: true, write: false, format: 'esm' });
const server = createServer((q, a) => {
  const path = q.url.endsWith('/') ? `${q.url}index.html` : q.url;
  if (!/^\/(sfx|lab)\/[\w./-]+$/.test(path) || path.includes('..')) return a.writeHead(404).end();
  a.setHeader('content-type', TYPES[path.split('.').at(-1)] || 'application/octet-stream');
  a.end(path.endsWith('page.js') ? made.outputFiles[0].text : readFileSync(path.replace(/^\/sfx/, 'assets/sfx').replace(/^\/lab/, 'lab')));
}).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://localhost:${server.address().port}/lab/sound/`);
const got = await page.evaluate(async () => {
  const { orders, left, right } = await window.__lab.render();
  const pcm = new Int16Array(left.length * 2);
  let peak = 0;
  for (let i = 0; i < left.length; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    pcm[2 * i] = left[i] * 32767;
    pcm[2 * i + 1] = right[i] * 32767;
  }
  const url = await new Promise((done) => {
    const r = new FileReader();
    r.onload = () => done(r.result);
    r.readAsDataURL(new Blob([pcm]));
  });
  return { orders, peak, data: url.split(',')[1] };
});
if (picture) {
  await page.evaluate(() => {
    document.querySelector('#at').value = 81.6;
    document.querySelector('#at').oninput();
  });
  await page.click('.pad:nth-child(3)');
  await page.waitForTimeout(400);
  await page.screenshot({ path: picture, fullPage: true });
}
await browser.close();
server.close();

const pcm = Buffer.from(got.data, 'base64');
const head = Buffer.alloc(44);
head.write('RIFF');
head.writeUInt32LE(36 + pcm.length, 4);
head.write('WAVEfmt ', 8);
head.writeUInt32LE(16, 16);
head.writeUInt16LE(1, 20);
head.writeUInt16LE(2, 22);
head.writeUInt32LE(RATE, 24);
head.writeUInt32LE(RATE * 4, 28);
head.writeUInt16LE(4, 32);
head.writeUInt16LE(16, 34);
head.write('data', 36);
head.writeUInt32LE(pcm.length, 40);
writeFileSync(`${folder}/job.wav`, Buffer.concat([head, pcm]));

const voices = new Map();
for (const o of got.orders) {
  if (o.do === 'start') {
    const { loud, takes } = SOUNDS[o.sound];
    const body = takes.find((t) => t[0] === o.offset)[2];
    voices.set(o.id, { ...o, loud, end: o.at + body / o.rate, levels: [[o.at, o.gain]] });
  } else if (o.do === 'stop') voices.get(o.id).end = Math.min(voices.get(o.id).end, o.at);
  else if (o.id) voices.get(o.id).levels.push([o.at, o.gain]);
}
const seconds = pcm.length / 4 / RATE;
const together = [0, 0, 0, 0, 0];
let running = 0;
for (let t = 0; t < seconds; t += 0.01) {
  let loud = 0;
  let all = 0;
  for (const v of voices.values()) {
    if (v.at > t || v.end <= t) continue;
    all++;
    const level = v.levels.filter(([at]) => at <= t + 0.03).at(-1)?.[1] ?? v.gain;
    if (v.loud + 20 * Math.log10(level) >= LOUD) loud++;
  }
  together[Math.min(4, loud)] += 0.01;
  running = Math.max(running, all);
}
const used = {};
for (const v of voices.values()) used[v.sound] = (used[v.sound] || 0) + 1;
console.log(`${seconds.toFixed(1)} s, ${voices.size} sounds, peak ${got.peak.toFixed(3)}, most voices at once ${running}`);
console.log(`seconds with 0, 1, 2, 3, 4+ loud sounds: ${together.map((s) => s.toFixed(1)).join('  ')}`);
console.log(
  Object.entries(used)
    .map(([k, n]) => `${k} ${n}`)
    .join(', '),
);
for (const e of errors) console.log(`FAIL ${e}`);
process.exitCode = errors.length || got.peak >= 0.99 || together[3] + together[4] > 0 ? 1 : 0;
