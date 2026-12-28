// Chests on the floor: three shapes that can be told apart from the camera before he risks anything, their flight when a blow knocks one
// off a back, and the ring that fills while he lifts a heavy one.
import * as T from 'three';
import { CEL } from './palette.js';
import { ease } from './curves.js';
import { flock, group } from './pieces.js';
const MANY = 24; // of one kind near him at once
const FLIGHT = 0.42; // seconds in the air
const mat = (color, more) => new T.MeshLambertMaterial({ color, flatShading: true, ...more });
const box = (a, b, c) => new T.BoxGeometry(a, b, c);
const tube = (r, h, n) => new T.CylinderGeometry(r, r, h, n);
const shiny = (k) => ({ emissive: new T.Color(CEL.loot), emissiveIntensity: k });

function shapes() {
  const wood = mat('#8a5a30', shiny(0.06));
  const rope = mat('#d8b878', shiny(0.12));
  const iron = mat('#3d424b');
  const brass = mat(CEL.gold, shiny(0.32));
  const gilt = mat('#e0ad45', shiny(0.42));
  const dark = mat('#4b2c1a');
  const line = new T.MeshBasicMaterial({ color: CEL.line, side: T.BackSide });
  const rim = (a, b, c, y) => [box(a + 0.1, b + 0.1, c + 0.1), line, 0, y, 0];
  return {
    // planks and rope, a flat top
    crate: group([
      [box(0.62, 0.44, 0.5), wood, 0, 0.22, 0],
      [box(0.09, 0.47, 0.53), rope, 0.13, 0.225, 0],
      [box(0.65, 0.47, 0.08), rope, 0, 0.225, -0.06],
      rim(0.62, 0.44, 0.5, 0.22),
    ]),
    // a low iron block with one big round lock on its lid
    strongbox: group([
      [box(0.86, 0.44, 0.64), iron, 0, 0.22, 0],
      [box(0.92, 0.1, 0.7), iron, 0, 0.44, 0],
      [tube(0.2, 0.1, 14), brass, 0, 0.53, 0.02],
      [box(0.07, 0.04, 0.2), dark, 0, 0.59, 0.04],
      ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [box(0.13, 0.5, 0.13), brass, x * 0.4, 0.25, z * 0.29])),
      rim(0.9, 0.5, 0.68, 0.25),
    ]),
    // a gilded house for something: steep roof, a ridge with a knob, on feet
    reliquary: group([
      [box(0.86, 0.5, 0.56), gilt, 0, 0.37, 0],
      [box(1, 0.09, 0.7), brass, 0, 0.1, 0],
      [
        tube(0.5, 0.88, 3)
          .rotateZ(Math.PI / 2)
          .rotateX(-Math.PI / 6),
        gilt,
        0,
        0.82,
        0,
      ],
      [box(0.96, 0.07, 0.07), brass, 0, 1.31, 0],
      [new T.OctahedronGeometry(0.13), brass, 0, 1.43, 0],
      ...[-0.24, 0, 0.24].map((x) => [box(0.13, 0.3, 0.05), dark, x, 0.38, 0.28]),
      rim(0.88, 0.52, 0.58, 0.37),
    ]),
  };
}
/** Every now and then it hops: what is inside does not like to wait. */
const restless = (clock, x) => {
  const t = (clock + x * 1.7) % 2.6;
  return t < 0.5 ? Math.abs(Math.sin(t * 12.57)) * (0.5 - t) : 0;
};

export function makeChests(scene, { decal, puff }) {
  const flocks = Object.fromEntries(Object.entries(shapes()).map(([kind, piece]) => [kind, flock(scene, piece, MANY)]));
  const GLOW = { crate: 0.8, strongbox: 1.1, reliquary: 2 };
  return function draw(S, clock, near) {
    for (const o of Object.values(flocks)) o.begin();
    for (const c of S.loot) {
      if (!near(c)) continue;
      const kind = flocks[c.kind] ? c.kind : c.prize ? 'reliquary' : 'crate';
      const k = Math.min(1, (c.age ?? 9) / FLIGHT);
      const hop = kind === 'reliquary' ? restless(clock, c.x) : 0;
      const held = S.lift && S.lift.x === c.x && S.lift.y === c.y ? S.lift.k : 0;
      const x = c.x + ((c.fromX ?? c.x) - c.x) * (1 - k);
      const y = c.y + ((c.fromY ?? c.y) - c.y) * (1 - k);
      const up = 4 * k * (1 - k) * 1.3 + hop * 0.35 + ease(held) * 0.3 + 0.02;
      flocks[kind].put(x, up, y, 0.35 + ((c.x * 7 + c.y * 3) % 1) * 0.5 + (1 - k) * 7 + hop * 0.5 + Math.sin(clock * 34) * 0.05 * held);
      decal('glow', x, y, 0, 4, 4, { size: [GLOW[kind]], c: CEL.loot });
      if (c.age < FLIGHT + 0.3 && k === 1)
        for (let i = 0; i < 4; i++) puff(x + Math.cos(i * 1.6) * 0.5, 0.15, y + Math.sin(i * 1.6) * 0.5, 0.6, 0.6 - (c.age - FLIGHT) * 2);
    }
    for (const o of Object.values(flocks)) o.end();
    if (S.lift) decal('ring', S.lift.x, S.lift.y, 0, 3, 3, { size: [0.95], p: S.lift.k, fill: 1, c: CEL.loot });
  };
}
