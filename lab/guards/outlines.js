// First thoughts: many quick bodies per guard, judged only as black shapes from the game's camera (shots.mjs --outlines).
import { Forge } from '../../src/actors/forge.js';
import { CORE, SIDE, TAU, arms, box, held, hoop, legs, plate, ring, rod, solid, tube, v } from './kit.js';
const C = '#777';
const X = v(1, 0, 0);
const Y = v(0, 1, 0);
const Z = v(0, 0, 1);
const HIPS = ['pelvis', 'thigh_l', 'thigh_r'];
const sword = (f, w = 0.07, tip = 0) => (rod(f, '_r', -0.36, 0.16, 0.022, C), held(f, '_r', [[-w, 0.14], [w, 0.14], [w, 1.5], [tip, 1.68], [-w, 1.5]], 0.04, C)); // prettier-ignore
const hook = (f, q) => held(f, q, [[-0.03, 0.06], [0.04, 0.06], [0.06, 0.34], [0.26, 0.7], [0.03, 0.5]], 0.03, C, { hub: [0.03, 0.4] }); // prettier-ignore

const headsman = {
  'door leaf': (f) => {
    legs(f, [0.07, 0.06, 0.06], C);
    arms(f, [0.07, 0.055, 0.05, 0.07], C);
    solid(f, [box(0.35, 0.33, 0.1), box(1.9, 0.33, 0.1), box(2.08, 0.2, 0.1)], C, CORE);
    sword(f, 0.05);
  },
  'door on one shoulder': (f) => {
    legs(f, [0.07, 0.06, 0.06], C);
    arms(f, [0.07, 0.055, 0.05, 0.07], C);
    solid(f, [ring(0.6, 0.17, 0.14), ring(1.5, 0.2, 0.14), ring(1.75, 0.1, 0.1)], C, CORE);
    solid(f, [box(0.4, 0.3, 0.06, { x: 0.22, z: -0.24 }), box(2.3, 0.3, 0.06, { x: 0.12, z: -0.24 })], C, CORE);
    sword(f, 0.05);
  },
  'gate with teeth': (f) => {
    legs(f, [0.06, 0.05, 0.05], C);
    arms(f, [0.06, 0.05, 0.05, 0.06], C);
    for (let i = -2; i <= 2; i++) tube(f, [v(i * 0.14, 0.2 + Math.abs(i) * 0.08, 0), v(i * 0.14, 2.1 - Math.abs(i) * 0.1, 0)], [0.01, 0.035], C, CORE); // prettier-ignore
    for (const y of [0.7, 1.2, 1.7]) tube(f, [v(-0.34, y, 0), v(0.34, y, 0)], [0.04, 0.04], C, CORE);
    sword(f, 0.05);
  },
  'broken monolith': (f) => {
    legs(f, [0.1, 0.09, 0.09], C, { foot: 0.09 });
    arms(f, [0.1, 0.08, 0.06, 0.08], C);
    solid(f, [box(0.32, 0.34, 0.24), box(1.3, 0.28, 0.2), box(2.05, 0.23, 0.17, { tilt: [0.2, 0.9] })], C, CORE);
    sword(f, 0.08);
  },
  obelisk: (f) => {
    legs(f, [0.1, 0.09, 0.09], C, { foot: 0.09 });
    arms(f, [0.09, 0.07, 0.05, 0.07], C);
    solid(f, [box(0.25, 0.36, 0.3), box(0.55, 0.26, 0.24), box(2.0, 0.17, 0.16), box(2.25, 0.03, 0.03, { cut: 0.01 })], C, CORE);
    sword(f, 0.08);
  },
  'three drums': (f) => {
    legs(f, [0.1, 0.09, 0.09], C, { foot: 0.09 });
    arms(f, [0.09, 0.07, 0.05, 0.07], C);
    solid(f, [ring(0.35, 0.28, 0.26), ring(0.95, 0.27, 0.25)], C, 'pelvis');
    solid(f, [ring(1.0, 0.24, 0.22, { x: 0.06 }), ring(1.5, 0.23, 0.22, { x: 0.06 })], C, CORE);
    solid(f, [ring(1.55, 0.25, 0.23, { x: -0.05 }), ring(2.1, 0.24, 0.22, { x: -0.05 })], C, 'head');
    sword(f, 0.08);
  },
  'tower of chests': (f) => {
    legs(f, [0.075, 0.065, 0.06], C);
    arms(f, [0.07, 0.055, 0.05, 0.07], C);
    solid(f, [ring(0.45, 0.28, 0.24), ring(1.0, 0.2, 0.17), ring(1.5, 0.23, 0.16), ring(1.62, 0.12, 0.12)], C, [...HIPS, CORE]);
    solid(f, [ring(1.5, 0.12, 0.12, { z: 0.02 }), ring(1.8, 0.1, 0.12, { z: 0.02 })], C, 'head');
    [[1.0, 0.27, 0], [1.4, 0.22, 0.05], [1.78, 0.26, -0.04], [2.14, 0.17, 0.04]].forEach(([y, w, x]) => solid(f, [box(y, w, 0.15, { x, z: -0.32 }), box(y + 0.33, w, 0.15, { x, z: -0.32 })], C, CORE)); // prettier-ignore
    sword(f, 0.05);
  },
  'coat on a yoke': (f) => {
    legs(f, [0.07, 0.06, 0.06], C);
    arms(f, [0.06, 0.05, 0.05, 0.07], C);
    solid(f, [ring(0.2, 0.34, 0.28), ring(1.0, 0.2, 0.17), ring(1.6, 0.2, 0.15), ring(1.95, 0.4, 0.13), ring(2.02, 0.38, 0.1)], C, [...HIPS, CORE]); // prettier-ignore
    sword(f, 0.05);
  },
  'candle snuffer': (f) => {
    legs(f, [0.07, 0.06, 0.06], C);
    arms(f, [0.06, 0.05, 0.05, 0.07], C);
    solid(f, [ring(0.25, 0.32, 0.28), ring(1.1, 0.2, 0.17), ring(1.6, 0.17, 0.15), ring(2.1, 0.07, 0.07, { z: 0.02 }), ring(2.45, 0.02, 0.02, { z: 0.16 })], C, [...HIPS, CORE]); // prettier-ignore
    sword(f, 0.05);
  },
};
const ram = {
  padlock: (f) => {
    legs(f, [0.11, 0.1, 0.1], C, { foot: 0.1 });
    arms(f, [0.11, 0.1, 0.1, 0.14], C);
    solid(f, [box(0.55, 0.42, 0.24, { cut: 0.12 }), box(1.4, 0.48, 0.28, { cut: 0.12 }), box(1.52, 0.4, 0.22, { cut: 0.12 })], C, CORE);
    hoop(f, v(0, 1.5, -0.02), 0.3, 0.08, X, Y, C, CORE, { from: 0, to: Math.PI, squash: 1.35 });
  },
  'padlock, shackle ahead': (f) => {
    legs(f, [0.11, 0.1, 0.1], C, { foot: 0.1 });
    arms(f, [0.11, 0.1, 0.1, 0.14], C);
    solid(f, [ring(0.55, 0.36, 0.3), ring(0.9, 0.5, 0.36), ring(1.35, 0.5, 0.36), ring(1.62, 0.3, 0.24)], C, CORE);
    hoop(f, v(0, 1.3, 0.2), 0.36, 0.085, X, v(0, 0.45, 0.9).normalize(), C, CORE, { from: 0, to: Math.PI, squash: 1.2 });
  },
  strongbox: (f) => {
    legs(f, [0.11, 0.1, 0.1], C, { foot: 0.1 });
    arms(f, [0.1, 0.1, 0.1, 0.15], C);
    solid(f, [box(0.5, 0.5, 0.34), box(1.3, 0.5, 0.34)], C, CORE);
    solid(f, [box(1.32, 0.53, 0.37), box(1.5, 0.5, 0.3), box(1.6, 0.42, 0.12)], C, CORE);
  },
  'block on its corner': (f) => {
    legs(f, [0.12, 0.1, 0.1], C, { foot: 0.1 });
    arms(f, [0.13, 0.12, 0.12, 0.19], C, { n: 4 });
    const p = [
      [0, 0.5],
      [0.58, 1.05],
      [0.05, 1.72],
      [-0.56, 1.2],
    ];
    solid(
      f,
      [-0.32, 0.36].map((z) => p.map(([x, y]) => v(x, y, z))),
      C,
      CORE,
    );
  },
  'wall with fists': (f) => {
    legs(f, [0.12, 0.1, 0.1], C, { foot: 0.1 });
    arms(f, [0.14, 0.13, 0.13, 0.21], C, { n: 4 });
    solid(f, [box(0.6, 0.36, 0.26), box(1.15, 0.54, 0.34), box(1.62, 0.6, 0.3, { tilt: [-0.25, 0.1] })], C, CORE);
  },
  millstone: (f) => {
    legs(f, [0.11, 0.1, 0.1], C, { foot: 0.1 });
    arms(f, [0.12, 0.11, 0.11, 0.17], C);
    plate(f, Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * TAU) * 0.62, Math.sin((i / 14) * TAU) * 0.62]), X, Y, v(0, 1.18, 0), 0.4, C, CORE, { bevel: 0.08 }); // prettier-ignore
  },
  'sack over everything': (f) => {
    legs(f, [0.1, 0.09, 0.08], C, { foot: 0.085 });
    arms(f, [0.09, 0.08, 0.08, 0.12], C);
    solid(f, [ring(0.55, 0.36, 0.32), ring(0.85, 0.52, 0.48, { z: -0.08 }), ring(1.35, 0.56, 0.52, { z: -0.12 }), ring(1.75, 0.4, 0.38, { z: -0.12 }), ring(1.95, 0.14, 0.14, { z: -0.1 })], C, CORE); // prettier-ignore
  },
  'sack dragged behind': (f) => {
    legs(f, [0.1, 0.09, 0.08], C, { foot: 0.085 });
    arms(f, [0.1, 0.09, 0.08, 0.12], C);
    solid(f, [ring(0.6, 0.27, 0.24), ring(1.4, 0.38, 0.28), ring(1.65, 0.16, 0.16)], C, CORE);
    solid(f, [ring(1.05, 0.26, 0.22, { z: -0.5 }), ring(1.3, 0.62, 0.42, { z: -0.5 }), ring(1.7, 0.6, 0.4, { z: -0.45 }), ring(2.0, 0.24, 0.2, { z: -0.32 })], C, CORE); // prettier-ignore
  },
};
const lodestar = {
  'ring of keys': (f) => {
    arms(f, [0.05, 0.045, 0.045, 0.06], C);
    solid(
      f,
      [ring(-0.1, 0.02, 0.02), ring(0.6, 0.17, 0.12), ring(1.35, 0.24, 0.13), ring(1.85, 0.12, 0.1), ring(1.95, 0.04, 0.04)],
      C,
      CORE,
    );
    const at = v(0, 1.62, -0.3);
    hoop(f, at, 0.92, 0.04, X, Y, C, CORE);
    for (const a of [-2.7, -2.2, -1.1, -0.5, 0.1]) {
      const d = v(Math.cos(a), Math.sin(a), 0);
      tube(
        f,
        [
          at.clone().addScaledVector(d, 0.9),
          at
            .clone()
            .addScaledVector(d, 1.0)
            .add(v(0, -0.5, 0)),
        ],
        [0.03, 0.03],
        C,
        CORE,
      );
      const e = at
        .clone()
        .addScaledVector(d, 1.0)
        .add(v(0.07, -0.42, 0));
      solid(
        f,
        [box(e.y - 0.1, 0.08, 0.02, { x: e.x, z: e.z, cut: 0.01 }), box(e.y + 0.04, 0.08, 0.02, { x: e.x, z: e.z, cut: 0.01 })],
        C,
        CORE,
      );
    }
  },
  bell: (f) => {
    arms(f, [0.05, 0.045, 0.045, 0.06], C);
    solid(f, [ring(0.3, 0.46, 0.42), ring(0.5, 0.36, 0.33), ring(1.2, 0.26, 0.23), ring(1.65, 0.2, 0.18), ring(1.8, 0.07, 0.07)], C, CORE);
    tube(f, [v(0, 0.35, 0), v(0, 0.05, 0), v(0, -0.12, 0)], [0.04, 0.05, 0.11], C, CORE);
    hoop(f, v(0, 1.95, 0), 0.17, 0.04, X, Y, C, CORE);
  },
  'hanging cage': (f) => {
    arms(f, [0.05, 0.045, 0.045, 0.06], C);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const p = (r, y) => v(Math.cos(a) * r, y, Math.sin(a) * r);
      tube(f, [p(0.05, 0.0), p(0.3, 0.3), p(0.36, 1.1), p(0.22, 1.7), p(0.03, 2.0)], [0.03, 0.03, 0.03, 0.03, 0.03], C, CORE);
    }
    hoop(f, v(0, 0.75, 0), 0.36, 0.04, X, Z, C, CORE);
  },
  'hanging root of rock': (f) => {
    arms(f, [0.06, 0.05, 0.045, 0.07], C);
    solid(f, [ring(-0.15, 0.02, 0.02), ring(0.5, 0.15, 0.14, { x: 0.03 }), ring(1.1, 0.27, 0.22), ring(1.6, 0.4, 0.3), ring(1.8, 0.34, 0.26, { tilt: [0.1, 0.2] })], C, CORE); // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const a = 0.4 + (i / 7) * TAU;
      const [x, y, r] = [Math.cos(a) * 0.98, 1.6 + Math.sin(a) * 0.98, 0.08 + (i % 3) * 0.05];
      solid(f, [ring(y - r, r * 0.5, r * 0.4, { n: 5, x, z: -0.3 }), ring(y, r, r * 0.7, { n: 5, x, z: -0.3 }), ring(y + r, r * 0.4, r * 0.4, { n: 5, x, z: -0.3 })], C, CORE); // prettier-ignore
    }
  },
  'split stone': (f) => {
    arms(f, [0.06, 0.05, 0.045, 0.07], C);
    for (const k of [1, -1]) {
      const p = [
        [0.05, 0.2],
        [0.3, 0.6],
        [0.42, 1.4],
        [0.2, 2.05],
        [0.05, 1.7],
      ];
      solid(
        f,
        [-0.16, 0.14].map((z) => p.map(([x, y]) => v(k * x, y + k * 0.08, z))),
        C,
        CORE,
      );
    }
  },
  'floating discs': (f) => {
    arms(f, [0.06, 0.05, 0.045, 0.07], C);
    [[0.15, 0.12], [0.45, 0.2], [0.78, 0.29], [1.14, 0.24], [1.5, 0.34], [1.85, 0.16]].forEach(([y, r]) => solid(f, [ring(y, r, r * 0.9), ring(y + 0.2, r, r * 0.9)], C, CORE)); // prettier-ignore
  },
  'carried off by his stone': (f) => {
    legs(f, [0.055, 0.05, 0.045], C, { foot: 0.05 });
    arms(f, [0.055, 0.05, 0.045, 0.06], C);
    solid(f, [ring(0.7, 0.18, 0.15), ring(1.4, 0.16, 0.13), ring(1.75, 0.09, 0.1)], C, CORE);
    solid(f, [ring(1.5, 0.3, 0.24, { z: -0.35 }), ring(1.75, 0.62, 0.46, { z: -0.4 }), ring(2.15, 0.55, 0.42, { z: -0.4 }), ring(2.45, 0.24, 0.2, { z: -0.36 })], C, CORE); // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const a = -0.3 + (i / 5) * (Math.PI + 0.6);
      const d = v(Math.cos(a), Math.sin(a), 0);
      const o = v(0, 1.95, -0.4);
      tube(f, [o.clone().addScaledVector(d, 0.4), o.clone().addScaledVector(d, 0.85 + (i % 2) * 0.22)], [0.04, 0.015], C, CORE);
    }
  },
  'cloak full of air': (f) => {
    legs(f, [0.05, 0.045, 0.04], C, { foot: 0.05 });
    arms(f, [0.05, 0.045, 0.04, 0.06], C);
    solid(f, [ring(0.75, 0.5, 0.45), ring(1.0, 0.62, 0.55), ring(1.45, 0.52, 0.45), ring(1.75, 0.2, 0.18), ring(1.9, 0.08, 0.08)], C, CORE);
  },
};
const shade = {
  key: (f) => {
    arms(f, [0.045, 0.035, 0.03, 0.045], C);
    legs(f, [0.05, 0.04, 0.035], C, { foot: 0.04 });
    solid(f, [ring(0.5, 0.05, 0.05), ring(1.5, 0.08, 0.07), ring(1.6, 0.08, 0.07)], C, ['pelvis', CORE, 'spine_03']);
    hoop(f, v(0, 1.85, 0), 0.2, 0.05, X, Y, C, 'head');
    solid(f, [box(0.5, 0.17, 0.03, { x: 0.18, cut: 0.01 }), box(0.66, 0.17, 0.03, { x: 0.18, cut: 0.01 })], C, 'pelvis');
    solid(f, [box(0.76, 0.12, 0.03, { x: 0.14, cut: 0.01 }), box(0.9, 0.12, 0.03, { x: 0.14, cut: 0.01 })], C, 'pelvis');
    SIDE.forEach(([q]) => hook(f, q));
  },
  'bent pick': (f) => {
    arms(f, [0.045, 0.035, 0.03, 0.045], C);
    legs(f, [0.05, 0.04, 0.035], C, { foot: 0.04 });
    tube(f, [v(0, 0.55, 0), v(0, 1.2, -0.05), v(0, 1.8, -0.12), v(0, 2.15, 0), v(0, 2.2, 0.26), v(0, 1.98, 0.42)], [0.06, 0.09, 0.08, 0.07, 0.06, 0.02], C, ['pelvis', CORE, 'spine_03', 'head']); // prettier-ignore
    SIDE.forEach(([q]) => hook(f, q));
  },
  'key with a flag': (f) => {
    arms(f, [0.045, 0.035, 0.03, 0.045], C);
    legs(f, [0.05, 0.04, 0.035], C, { foot: 0.04 });
    solid(f, [ring(0.5, 0.05, 0.05), ring(1.6, 0.08, 0.07)], C, ['pelvis', CORE, 'spine_03']);
    solid(f, [box(1.62, 0.26, 0.05), box(2.05, 0.2, 0.05), box(2.12, 0.1, 0.05)], C, 'head');
    SIDE.forEach(([q]) => hook(f, q));
  },
  splinter: (f) => {
    arms(f, [0.05, 0.035, 0.03, 0.04], C, { n: 4 });
    legs(f, [0.055, 0.04, 0.03], C, { foot: 0.04, n: 4 });
    const p = [
      [-0.02, 0.45],
      [0.16, 1.2],
      [0.12, 1.7],
      [-0.1, 2.35],
      [-0.14, 1.3],
    ];
    solid(
      f,
      [-0.07, 0.05].map((z) => p.map(([x, y]) => v(x, y, z))),
      C,
      CORE,
    );
    SIDE.forEach(([q]) => hook(f, q));
  },
  'crossed flakes': (f) => {
    arms(f, [0.05, 0.035, 0.03, 0.04], C, { n: 4 });
    legs(f, [0.055, 0.04, 0.03], C, { foot: 0.04, n: 4 });
    for (const k of [1, -1]) tube(f, [v(-0.16 * k, 0.5, 0), v(0.02 * k, 1.35, 0), v(0.26 * k, 2.15 - (k < 0 ? 0.3 : 0), -0.05)], [0.03, [0.1, 0.05], 0.01], C, CORE, { n: 4 }); // prettier-ignore
    SIDE.forEach(([q]) => hook(f, q));
  },
  'empty bag for a head': (f) => {
    arms(f, [0.045, 0.035, 0.03, 0.045], C);
    legs(f, [0.05, 0.04, 0.035], C, { foot: 0.045 });
    solid(f, [ring(0.55, 0.16, 0.13), ring(1.45, 0.12, 0.1)], C, ['pelvis', CORE, 'spine_03']);
    solid(f, [ring(1.42, 0.16, 0.13), ring(1.75, 0.15, 0.13), ring(2.0, 0.14, 0.06, { z: -0.08 }), ring(2.12, 0.15, 0.04, { z: -0.3 }), ring(1.9, 0.14, 0.03, { z: -0.55 })], C, 'head'); // prettier-ignore
    SIDE.forEach(([q]) => hook(f, q));
  },
  'scarf longer than he is': (f) => {
    arms(f, [0.045, 0.035, 0.03, 0.045], C);
    legs(f, [0.05, 0.04, 0.035], C, { foot: 0.045 });
    solid(f, [ring(0.6, 0.12, 0.1), ring(1.4, 0.14, 0.1), ring(1.55, 0.19, 0.17), ring(1.7, 0.12, 0.12), ring(1.86, 0.08, 0.09)], C, ['pelvis', CORE, 'head']); // prettier-ignore
    for (const k of [1, -1]) tube(f, [v(0.05 * k, 1.5, -0.15), v(0.12 * k, 1.2, -0.45), v(0.22 * k, 0.7, -0.6), v(0.4 * k, 0.15, -0.95)], [[0.07, 0.02], [0.09, 0.02], [0.1, 0.02], [0.02, 0.01]], C, CORE); // prettier-ignore
    SIDE.forEach(([q]) => hook(f, q));
  },
  'folded stalker': (f) => {
    arms(f, [0.04, 0.03, 0.03, 0.045], C);
    legs(f, [0.05, 0.04, 0.035], C, { foot: 0.045 });
    solid(f, [ring(0.3, 0.05, 0.05), ring(0.9, 0.13, 0.1), ring(1.5, 0.3, 0.09), ring(1.62, 0.05, 0.06), ring(1.9, 0.04, 0.05)], C, ['pelvis', CORE, 'head']); // prettier-ignore
    SIDE.forEach(([q]) => hook(f, q));
  },
};
const make = (draw) => () => {
  const f = new Forge();
  draw(f);
  return f.build();
};
export const OUTLINES = Object.entries({ headsman, ram, lodestar, shade }).flatMap(([job, all]) =>
  Object.entries(all).map(([name, draw]) => ({ job, name, shape: make(draw) })),
);
