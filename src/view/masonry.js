// Draws the stone texture of floors and walls: blocks with worn edges, flat tones, dark joints.
import * as T from 'three';
import { seeded } from './curves.js';
const Z = 512;

function makeNoise(rnd) {
  const grids = [8, 16, 32, 64].map((k) => [k, Float32Array.from({ length: k * k }, rnd)]);
  return (x, y) => {
    let sum = 0;
    let w = 0.5;
    for (const [k, a] of grids) {
      const u = (x / Z) * k;
      const v = (y / Z) * k;
      const i = u | 0;
      const j = v | 0;
      const f = u - i;
      const g = v - j;
      const s = f * f * (3 - 2 * f);
      const r = g * g * (3 - 2 * g);
      const at = (I, J) => a[((J + k) % k) * k + ((I + k) % k)];
      sum += w * ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - r) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * r);
      w *= 0.55;
    }
    return sum;
  };
}
/** Rows of blocks: { x, y, w, h, tone, tilt }. */
function layBlocks(isFloor, rnd) {
  const heights = isFloor ? [128, 128, 128, 128] : [86, 85, 86, 85, 85, 85];
  const blocks = [];
  let y = 0;
  heights.forEach((h, row) => {
    const widths = [];
    let x = (row % 2) * (isFloor ? 64 : 50);
    let left = Z;
    while (left > 0) {
      let w = isFloor ? (rnd() < 0.35 ? 64 : 128) : 70 + rnd() * 70;
      if (left - w < 60) w = left;
      widths.push([x, w]);
      x += w;
      left -= w;
    }
    for (const [bx, w] of widths) blocks.push({ x: bx, y, w, h, tone: rnd(), tilt: rnd() });
    y += h;
  });
  return blocks;
}
/** S: CEL.masonry with the changes of a dress; blocks(kind, rnd): its own stones instead of these. */
export function masonry(kind, S, blocks = null) {
  const rnd = seeded(kind === 'floor' ? 11 : 5);
  const noise = makeNoise(rnd);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Z;
  const cx = canvas.getContext('2d');
  const img = cx.createImageData(Z, Z);
  for (const b of blocks ? blocks(kind, rnd) : layBlocks(kind === 'floor', rnd)) {
    for (let j = 0; j < b.h; j++) {
      for (let i = 0; i < b.w; i++) {
        const x = (b.x + i) & 511;
        const y = (b.y + j) & 511;
        const n = noise(x, y);
        const edge = Math.min(i, b.w - i, j, b.h - j) + (n - 0.5) * S.wear;
        const nail = b.rivets && Math.hypot(Math.min(i, b.w - i) - 15, Math.min(j, b.h - j) - 15) < 4.5; // in every corner
        const flat = nail ? 0.15 : Math.min(1, Math.max(0, (edge - 1.5) / S.bevel));
        const height = flat * (1 + (b.tilt - 0.5) * 0.35 * (i / b.w)) + n * S.rough;
        const tone = (0.3 + 0.7 * flat) * (1 - S.tone + b.tone * S.tone * 2) * (1 - S.dirt + n * S.dirt * 2);
        const k = (y * Z + x) * 4;
        img.data[k] = img.data[k + 1] = img.data[k + 2] = (height < 0.35 ? S.joint : 1 - (1 - Math.min(1, tone)) * S.contrast) * 255;
        img.data[k + 3] = 255;
      }
    }
  }
  cx.putImageData(img, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
