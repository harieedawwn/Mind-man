// What Threat and the Warden do to the picture: how low the torches burn, the pool of light round two people, and his blow on its way.
import { CEL } from './palette.js';
import { ease, scatter } from './curves.js';
const GLOOM = [0, 0.12, 0.26, 0.45, 0.6, 0.85]; // how cold the stone gets, by step
const FLAME = [1, 0.95, 0.86, 0.72, 0.6, 0.14]; // how high the torches burn
const NIGHT = 0.8; // at step 5 almost only his own light is left
const SHOWN = 0.34; // seconds until the light has gone to the two of them, and back

/** Eases between the steps. Returns { gloom, flame, night, k (0 to 1: the entrance), x, y, reach, wind (from where), level }. */
export function makeMood() {
  const now = { gloom: 0, flame: 1, night: 0, k: 0, x: 0, y: 0, reach: 6, wind: 0 };
  return (S, dt, cut) => {
    const step = S.threat || 0;
    const soft = cut ? 1 : 1 - Math.exp(-dt * 1.2);
    now.gloom += (GLOOM[step] - now.gloom) * soft;
    now.night += ((step === 5 ? NIGHT : 0) - now.night) * soft;
    const { scene, p } = S;
    now.k = Math.max(0, Math.min(1, now.k + (scene ? dt : -dt) / SHOWN));
    now.flame += (FLAME[step] * (scene ? 0.5 : 1) - now.flame) * (cut ? 1 : 1 - Math.exp(-dt * 5));
    if (scene)
      Object.assign(now, {
        x: (scene.x + p.x) / 2,
        y: (scene.y + p.y) / 2,
        wind: scene.x,
        reach: Math.hypot(scene.x - p.x, scene.y - p.y) / 2 + 2.4,
      });
    return now;
  };
}

/** The cut that runs along the floor: a crescent of broken floor standing up. His it is red, thrown back it is the hero's: pale. */
export function drawBlows(S, { decal, rock, puff }) {
  for (const q of S.guards) {
    const b = q.blow;
    if (!b) continue;
    const ang = b.back ? b.ang + Math.PI : b.ang;
    const [c, s] = [Math.cos(ang), Math.sin(ang)];
    const paint = b.back ? CEL.tool : CEL.danger;
    decal('streak', b.x - c * 1.5, b.y - s * 1.5, ang, 3.4, b.w * 1.3, { p: 0.12, c: paint });
    for (let i = -3; i <= 3; i++) {
      const side = (i / 3) * b.w * 0.62;
      const bow = -((i / 3) ** 2) * 0.75;
      const high = (1.25 - Math.abs(i) * 0.22) * (0.85 + 0.3 * scatter(i + Math.floor(S.t * 24)));
      const [x, y] = [b.x + c * bow - s * side, b.y + s * bow + c * side];
      rock(x, high * 0.4, y, 0.44, high, 0.44, i * 0.4, i % 2 ? paint : CEL.stoneLight);
    }
    for (let i = 0; i < 3; i++)
      puff(b.x - c * (0.7 + i * 0.6), 0.2 + i * 0.12, b.y - s * (0.7 + i * 0.6), 0.7 + i * 0.35, 0.55 - ease(i / 3) * 0.3);
  }
}
