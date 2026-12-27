// Gives the cloak what it needs each frame: where chest and hips are, and the legs, arms and bag it must stay out of.
import * as T from 'three';
import { clamp } from '../ease.js';
import { placeOf } from '../limb.js';
import { BAG, RIG } from './rig.js';
const { J, restQ, id } = RIG;
const q1 = new T.Quaternion();
const q2 = new T.Quaternion();
const ARMS = [
  ['r', 'lowerarm_r', 'hand_r'],
  ['l', 'lowerarm_l', 'hand_l'],
];
const BALLS = [
  ['thigh', 'calf', 0.55, 0.085],
  ['thigh', 'calf', 1, 0.08],
  ['calf', 'foot', 0.35, 0.078],
  ['calf', 'foot', 0.75, 0.074],
].flatMap(([from, to, k, r]) => ['_l', '_r'].map((s) => ({ from: from + s, to: to + s, k, r })));
export function drape(a, m, dt) {
  const frame = (name) => {
    const f = { p: new T.Vector3(), q: new T.Quaternion(), rest: J[name] };
    placeOf(a, name, f.p, f.q);
    f.q.multiply(q2.copy(restQ[id[name]]).invert());
    return f;
  };
  const chest = frame('spine_03');
  const hips = frame('pelvis');
  hips.q.slerp(q2.identity(), 0.6);
  const places = {};
  const at = (n) => {
    if (!places[n]) placeOf(a, n, (places[n] = new T.Vector3()), q1);
    return places[n];
  };
  const balls = BALLS.map((b) => ({ r: b.r, at: at(b.from).clone().lerp(at(b.to), b.k) }));
  for (const [k, elbow, hand] of ARMS) {
    if (m.hands[k].w.x > 0.3) continue; // that hand is outside, through the slit
    balls.push({ r: 0.065, at: at(elbow).clone() }, { r: 0.065, at: at(hand).clone() });
  }
  balls.push({ r: 0.17, at: hips.p.clone() });
  a.bone.bag.updateWorldMatrix(true, false); // only what the cloth reads; the renderer does the rest
  const bag = a.bone.bag.matrixWorld;
  const matrix = bag.clone().multiply(new T.Matrix4().makeTranslation(-J.bag.x, -J.bag.y, -J.bag.z));
  const box = {
    matrix,
    inverse: matrix.clone().invert(),
    min: new T.Vector3(-BAG.half - 0.03, BAG.bottom - 0.035, BAG.back),
    max: new T.Vector3(BAG.half + 0.03, BAG.top, BAG.front + 0.06),
  };
  const out = (k) => clamp(m.hands[k].w.x, 0, 1) * 0.65;
  m.cloth.update(dt, { chest, hips, balls, box, part: [Math.max(out('l'), out('r') * 0.8), Math.max(out('r'), out('l') * 0.8)] });
}
