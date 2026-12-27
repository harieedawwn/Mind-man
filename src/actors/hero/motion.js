// How the thief moves: runs by distance covered, so feet do not slide; the cape follows late.
import { clamp, easeIn, easeOut, lerp } from '../ease.js';
const STRIDE = 3.35;

export function pose(a, p, dt, dead) {
  const run = clamp(p.v / 3.2, 0, 1);
  a.loop += dt;
  a.begin();
  a.want('idle-a', a.loopT('idle-a'), 1 - run, 10);
  a.want('run-anime', a.strideT('run-anime', p.walk, STRIDE), run, 12);
  if (p.act === 'hurt') a.want('hit-knockback', lerp(0, 0.2, p.actT / 0.4), 2.2, 26);
  const fade = 1.6 * (1 - easeIn(Math.min(1, p.actT / 0.5)));
  if (p.act === 'cast') a.want('overhandthrow', lerp(0.36, 0.62, easeOut(Math.min(1, p.actT / 0.4))), fade, 20);
  if (p.act === 'plant') a.want('pick-up', lerp(0.55, 0.95, p.actT / 0.4), fade, 16);
  if (dead) a.only('death-a', 0.4 + dead * 1.5, 14);
  a.place(p.x, p.y, p.ang, dt);
  a.end(dt);
  a.bone.spine_01.rotateZ(clamp(a.turn * 0.03, -0.2, 0.2));
  a.cape(dt, p.v);
}
