// The thief's own proportions on the shared bone names, in metres, and the extra bones that no clip moves: cloak, bag, eyes.
import { makeRig } from '../rig.js';

/** The cloak: a ring of short chains. u runs round the body from one front edge to the other, v from shoulder to hem. */
export const CLOAK = { chains: 12, joints: 3 };
export const OPENING = -0.1; // the front slit sits a little to his right
const line = (list, v) => {
  const at = v * (list.length - 1);
  const i = Math.min(list.length - 2, Math.floor(at));
  return list[i] + (list[i + 1] - list[i]) * (at - i);
};
const ROWS = {
  y: [0.85, 0.62, 0.4, 0.2],
  side: [0.225, 0.3, 0.355, 0.4],
  front: [0.165, 0.235, 0.3, 0.35],
  back: [0.15, 0.18, 0.215, 0.34], // flat under the bag, then out again
};
/** Rest shape of the cloth. */
export function cloakAt(u, v) {
  const gap = 0.05 + 0.24 * v;
  const a = OPENING + gap + u * (Math.PI * 2 - gap * 2);
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const fold = 1 + (Math.sin(a * 7 + 0.6) * 0.035 + Math.sin(a * 3) * 0.02) * v * v;
  const deep = line(c > 0 ? ROWS.front : ROWS.back, v);
  const corner = Math.exp(-((Math.min(u, 1 - u) / 0.07) ** 2)) * v * v;
  return [s * line(ROWS.side, v) * fold, line(ROWS.y, v) - corner * 0.012 + Math.sin(a * 5) * 0.008 * v, c * deep * fold - 0.005];
}
const cloak = [];
for (let i = 0; i < CLOAK.chains; i++)
  for (let j = 0; j < CLOAK.joints; j++)
    cloak.push({ name: `cloak${i}_${j}`, parent: null, at: () => cloakAt(i / (CLOAK.chains - 1), j / CLOAK.joints) });

/** The bag: a tall box. Its bone sits at the top edge on his back, where the straps hold it. */
export const BAG = { top: 1.1, bottom: 0.5, front: -0.205, back: -0.47, half: 0.255 };
/** The black face inside the hood: a plane that looks up at the camera. Points on it are (x, up along the plane, out of it). */
export const FACE = { y: 1.155, z: 0.155, tilt: 0.42 };
export const onFace = (x, up, out = 0) => {
  const [s, c] = [Math.sin(FACE.tilt), Math.cos(FACE.tilt)];
  return [x, FACE.y + up * c + out * s, FACE.z - up * s + out * c];
};
export const EYE = { x: 0.078, up: 0.012, wide: 0.036, tall: 0.082 };
const eyes = [
  ['_l', 1],
  ['_r', -1],
].flatMap(([s, k]) => [
  { name: 'eye' + s, parent: 'head', at: () => onFace(EYE.x * k, EYE.up, 0.004), tilt: -FACE.tilt },
  { name: 'lid' + s, parent: 'head', at: () => onFace(EYE.x * k, EYE.up + EYE.tall * 1.45, 0.012), tilt: -FACE.tilt },
]);

export const RIG = makeRig({
  hip: 0.46,
  size: {
    spine_01: 0.82,
    spine_02: 0.82,
    spine_03: 0.82,
    neck_01: 0.82,
    head: 0.6,
    clavicle: 0.82,
    upperarm: 0.8,
    lowerarm: 0.72,
    hand: 0.7,
    thigh: 1.12,
    calf: 0.52,
    foot: 0.49,
    ball: 0.62,
  },
  extra: [
    ...cloak,
    { name: 'bag', parent: 'spine_03', at: () => [0, 0.9, BAG.front] },
    { name: 'bag_lid', parent: 'bag', at: () => [0, BAG.top - 0.01, BAG.front] },
    { name: 'bag_load', parent: 'bag', at: () => [0, BAG.top - 0.1, (BAG.front + BAG.back) / 2] },
    ...eyes,
  ],
});
/** Where the eyelids sit on the head bone. */
RIG.lidAt = Object.fromEntries(
  ['_l', '_r'].map((s) => [s, RIG.J['lid' + s].clone().sub(RIG.J.head).applyQuaternion(RIG.restQ[RIG.id.head].clone().invert())]),
);
