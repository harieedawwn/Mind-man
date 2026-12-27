// The bag as a weight: late, settling, larger with what is in it, standing on the floor when he sits.
import * as T from 'three';
import { clamp, ramp } from '../ease.js';
import { placeOf, turned } from '../limb.js';
import { BAG, RIG } from './rig.js';
import { TUNE } from './tune.js';
const { J, restQ, id } = RIG;
const p1 = new T.Vector3();
const p2 = new T.Vector3();
const q1 = new T.Quaternion();
const q2 = new T.Quaternion();

/** The bag hangs from the shoulders on springs, heavier and larger with what is in it. */
export function load(a, m, p, dt, pick) {
  const { bag } = m;
  const full = 1 - Math.exp(-(p.bag ?? 150) / 260);
  const size = a.layers.springs ? m.size.step(full, dt) : full;
  const hz = TUNE.bagHz * (1 - 0.3 * full);
  const hipV = dt ? (m.springs.y.x - m.hipY) / dt : 0;
  const bump = dt ? clamp((hipV - m.hipV) / dt, -30, 30) : 0;
  m.hipY = m.springs.y.x;
  m.hipV = hipV;
  if (dt && a.layers.springs) {
    bag.pitch.damp = bag.roll.damp = TUNE.bagDamp;
    bag.pitch.v += m.pushZ * 0.16 * dt;
    bag.roll.v += m.pushX * 0.12 * dt;
    bag.y.v -= bump * 0.35 * dt;
    bag.pitch.step(0, dt, hz);
    bag.roll.step(clamp(a.turn * 0.02, -0.12, 0.12), dt, hz);
    bag.y.step(m.springs.bag.x, dt, hz * 1.5);
    bag.pitch.keep(-0.4, 0.3);
    bag.roll.keep(-0.22, 0.22);
    bag.y.keep(-0.045, 0.07);
  }
  const b = a.bone.bag;
  const rest = p1.copy(J.bag).sub(J.spine_03);
  // seated, the bag stands on the floor by itself: it turns upright while he leans on it
  placeOf(a, 'spine_03', p2, q1);
  const chest = q1.multiply(q2.copy(restQ[id.spine_03]).invert());
  const frame = chest.clone();
  rest.y += bag.y.x;
  p2.add(rest.applyQuaternion(chest));
  const seat = clamp(-m.springs.sit.x, 0, 1);
  frame.slerp(turned(-0.12, 0, 0, q2), seat);
  frame.multiply(turned(Math.max(-0.1, bag.pitch.x) + 0.02, 0, bag.roll.x, q2));
  const low = BAG.bottom - J.bag.y;
  const deep = (0.82 + 0.42 * size) * 1;
  const tall = 0.9 + 0.2 * size;
  // never through the floor: whatever would sink is pushed up
  p1.set(0, low * tall, 0).applyQuaternion(frame);
  const back = p1.y + p2.y + Math.min(0, turnedDown(frame, (BAG.back - BAG.front) * deep));
  if (back < 0.01) p2.y += 0.01 - back;
  placeOf(a, 'spine_03', p1, q2);
  const inv = q2.invert();
  b.position.copy(p2.sub(p1).applyQuaternion(inv));
  b.quaternion.copy(inv.multiply(frame));
  b.scale.set(0.88 + 0.3 * size, tall, deep);
  const open = ramp(0.45, 0.9, size);
  a.bone.bag_lid.rotation.set(open * 0.34 + Math.max(0, bag.y.x) * 2.4, 0, 0);
  a.bone.bag_load.scale.setScalar(Math.max(0.01, ramp(0.35, 0.8, size)));
}
/** How far a point `z` behind sinks when the frame tips. */
const turnedDown = (q, z) => new T.Vector3(0, 0, z).applyQuaternion(q).y;
