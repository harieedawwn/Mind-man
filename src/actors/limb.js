// Arms and legs that reach a point (two-bone IK), and places of bones in the space of the body (origin at the feet, +z ahead).
import * as T from 'three';
import { clamp } from './ease.js';
const up = new T.Quaternion();
const root = new T.Vector3();
const dir = new T.Vector3();
const side = new T.Vector3();
const mid = new T.Vector3();
const from = new T.Vector3();
const q1 = new T.Quaternion();
const q2 = new T.Quaternion();
const turn = new T.Quaternion();
const euler = new T.Euler();
/** A turn: forward x, round y, sideways z; writes and returns out. */
export const turned = (x, y, z, out) => out.setFromEuler(euler.set(x, y, z, 'YXZ'));

/** Place of a bone relative to the actor's group. Bones may not be scaled, except the last one. */
export function placeOf(a, name, p, q) {
  const b = a.bone[name];
  p.copy(b.position);
  q.copy(b.quaternion);
  for (let o = b.parent; o !== a.g; o = o.parent) {
    p.applyQuaternion(o.quaternion).add(o.position);
    q.premultiply(o.quaternion);
  }
}
/** Turns a bone so that it has the given turn in the space of the body. */
export function setTurn(a, name, q) {
  const b = a.bone[name];
  if (b.parent === a.g) return b.quaternion.copy(q);
  placeOf(a, b.parent.name, root, up);
  return b.quaternion.copy(up.invert().multiply(q));
}
/** Bends root and middle bone so that the end joint lies at target; pole: where knee or elbow points. Returns the distance missed. */
export function reach(a, names, target, pole) {
  const { J, restQ, id } = a.rig;
  const [A, B, E] = names;
  placeOf(a, A, root, up);
  const l1 = a.bone[B].position.length();
  const l2 = a.bone[E].position.length();
  dir.copy(target).sub(root);
  const far = dir.length();
  const d = clamp(far, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-4);
  dir.divideScalar(far || 1);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  side.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
  mid
    .copy(dir)
    .multiplyScalar(along)
    .addScaledVector(side, Math.sqrt(Math.max(0, l1 * l1 - along * along)));
  from.copy(J[B]).sub(J[A]).normalize();
  side.copy(mid).normalize();
  q1.setFromUnitVectors(from, side).multiply(restQ[id[A]]);
  from.copy(J[E]).sub(J[B]).normalize();
  side.copy(dir).multiplyScalar(d).sub(mid).normalize();
  q2.setFromUnitVectors(from, side).multiply(restQ[id[B]]);
  setTurn(a, A, q1);
  a.bone[B].quaternion.copy(turn.copy(q1).invert().multiply(q2));
  return Math.abs(far - d);
}
