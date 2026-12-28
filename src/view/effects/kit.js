// What the tools do in one moment: a wave for Push, rings for Ping, smoke where a shape was struck, dust, a flash around a stopped guard.
import { CEL } from '../palette.js';
import { ease } from '../curves.js';

function wave(f, k, { decal, puff }) {
  const r = f.r ?? 3;
  if (f.ang === undefined || f.round) {
    decal('ring', f.x, f.y, 0, r * 2 + 1, r * 2 + 1, { size: [0.4 + ease(k) * r], p: 1, fill: 1 - k, c: CEL.tool });
    return;
  }
  for (const late of [0, 0.18]) {
    const t = Math.max(0, k - late);
    const d = 0.5 + ease(t) * (r - 0.6);
    for (const by of [-0.56, -0.28, 0, 0.28, 0.56]) {
      const a = f.ang + by; // five straight pieces make the arc
      decal('bar', f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, a + Math.PI / 2, d * 0.27, 1, { c: CEL.tool });
    }
  }
  for (let i = -2; i < 3; i++) {
    const a = f.ang + i * 0.35;
    const d = ease(k) * r;
    puff(f.x + Math.cos(a) * d, 0.25, f.y + Math.sin(a) * d, 0.4 + k * 0.6, 0.55 * (1 - k));
  }
}
function rings(f, k, { decal }) {
  for (const late of [0, 0.22, 0.44]) {
    const t = (k - late) / 0.56;
    if (t > 0 && t < 1) decal('ring', f.x, f.y, 0, 9, 9, { size: [0.3 + ease(t) * 3.6], p: 1, fill: 1 - t, c: CEL.tool });
  }
}
function smoke(f, k, { puff }) {
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 + f.seed;
    const d = ease(k) * 0.9;
    puff(f.x + Math.cos(a) * d, 0.3 + (i % 3) * 0.4 + k * 0.6, f.y + Math.sin(a) * d, 0.7 + k * 0.5, 0.8 * (1 - k));
  }
}
function flash(f, k, { decal }) {
  const size = f.type === 'thaw' ? 0.8 + ease(k) * 0.9 : 1.7 - ease(k) * 0.7; // closes round him, opens again
  decal('ring', f.x, f.y, 0, 4, 4, { size: [size], p: 1, fill: 1 - k, c: CEL.tool });
}
function rope(f, k, { decal }) {
  const [dx, dy] = [f.x2 - f.x, f.y2 - f.y];
  decal('streak', (f.x + f.x2) / 2, (f.y + f.y2) / 2, Math.atan2(dy, dx), Math.hypot(dx, dy), 0.9, { p: k, c: CEL.tool });
}
const DRAW = { push: wave, ping: rings, pop: smoke, thud: smoke, decoy: smoke, still: flash, thaw: flash, tie: rope, snap: rope };

export default {
  id: 'kit',
  life: 0.6,
  on: Object.fromEntries(Object.keys(DRAW).map((type) => [`tool.${type}`, () => (type === 'ping' ? { life: 0.9 } : {})])),
  sample: { type: 'push', ang: 0, r: 3.6 },
  draw(f, k, kit) {
    DRAW[f.type](f, k, kit);
  },
};
