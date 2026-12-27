// A cloak: short chains hung in a ring from the chest. Simulated on the floor's scale, so it keeps its own inertia; kept out of
// legs, bag and floor by planes, not by luck. Bones: `${name}${chain}_${joint}`, children of the actor's group.
import * as T from 'three';
import { clamp } from './ease.js';
const STEP = 1 / 120;
const v = new T.Vector3();
const n = new T.Vector3();
const d = new T.Vector3();
const from = new T.Vector3();
const spread = new T.Vector3();
const UP = new T.Vector3(0, 1, 0);
const back = new T.Matrix4();

export class Cloth {
  /** How often each link is pulled straight per step: fewer on weak devices (view/quality.js). */
  static rounds = 3;
  /** at(u, v): rest shape. tune: { hold: [per joint], loose: [furthest from the rest shape, per joint], air, weight, floor } */
  constructor(a, { name, chains, joints, at, tune }) {
    this.a = a;
    this.tune = tune;
    this.chains = chains;
    this.rows = joints + 1;
    this.points = [];
    for (let i = 0; i < chains; i++) {
      for (let j = 0; j <= joints; j++) {
        const rest = new T.Vector3(...at(i / (chains - 1), j / joints));
        const out = new T.Vector3(rest.x, 0, rest.z).normalize();
        const bone = a.bone[`${name}${i}_${j}`];
        this.points.push({ i, j, rest, out, bone, p: rest.clone(), old: rest.clone(), goal: new T.Vector3(), n: new T.Vector3() });
      }
    }
    this.links = [];
    const link = (p, q, soft) => p && q && this.links.push({ p, q, len: p.rest.distanceTo(q.rest), soft });
    for (const p of this.points) {
      if (p.j < joints) link(p, this.get(p.i, p.j + 1), 0);
      if (p.j) link(p, p.i < chains - 1 && this.get(p.i + 1, p.j), 0.22);
    }
    this.left = 0;
    this.ready = false;
    this.free = 0; // just thrown: may fly further than it hangs
  }
  get(i, j) {
    return this.points[i * this.rows + j];
  }
  /** The wearer has jumped: the cloth comes along. */
  shift(x, z) {
    for (const p of this.points) {
      p.p.x += x;
      p.p.z += z;
      p.old.x += x;
      p.old.z += z;
    }
  }
  /** Throws the hem outward and round: it opens like a bell and shows the lining. */
  flare(out, up, spin) {
    this.free = 0.8;
    for (const p of this.points) {
      const k = (p.j / (this.rows - 1)) * STEP;
      v.copy(p.n).multiplyScalar(out * k);
      v.x += p.n.z * spin * k;
      v.z -= p.n.x * spin * k;
      v.y += up * k;
      p.old.sub(v);
    }
  }
  /**
   * chest, hips: { p, q } frames, q relative to rest, in the space of the group. balls: [{ at, r }] body parts to stay out of.
   * part: how far the front opens, on the first and the last chain's side, in radians.
   * box: { frame { p, q }, origin (rest), min, max } the bag.
   */
  update(dt, { chest, hips, balls, box, part = [0, 0] }) {
    const { a, rows } = this;
    const toFloor = a.g.matrixWorld;
    for (const p of this.points) {
      const k = p.j / (rows - 1);
      const [first, last] = [Math.max(0, 1 - p.i / 3), Math.max(0, 1 - (this.chains - 1 - p.i) / 3)];
      spread.copy(p.rest).applyAxisAngle(UP, part[0] * first - part[1] * last);
      p.goal.copy(spread).sub(chest.rest).applyQuaternion(chest.q).add(chest.p);
      v.copy(spread).sub(hips.rest).applyQuaternion(hips.q).add(hips.p);
      p.goal.lerp(v, k * 0.75).applyMatrix4(toFloor);
      p.n.copy(p.out).transformDirection(toFloor);
      if (!this.ready) p.old.copy(p.p.copy(p.goal));
    }
    this.ready = true;
    this.free *= Math.exp(-dt * 5);
    for (const b of balls) b.w = (b.w || new T.Vector3()).copy(b.at).applyMatrix4(toFloor);
    this.left = Math.min(this.left + dt, 0.1);
    const total = Math.floor(this.left / STEP);
    for (let s = 0; s < total; s++) this.tick(balls, box, (s + 1) / total);
    this.left -= total * STEP;
    this.write();
  }
  tick(balls, box, share) {
    const { hold, loose, air, weight, floor } = this.tune;
    const keep = Math.exp(-air * STEP);
    for (const p of this.points) {
      if (!p.j) {
        p.p.lerp(p.goal, share); // the shoulder edge moves with the chest, spread over the steps of this frame
        continue;
      }
      v.copy(p.p).sub(p.old).multiplyScalar(keep);
      p.old.copy(p.p);
      d.copy(p.goal)
        .sub(p.p)
        .multiplyScalar(hold[p.j - 1]);
      d.y -= weight;
      p.p.add(v).addScaledVector(d, STEP * STEP);
    }
    for (let round = 0; round < Cloth.rounds; round++) {
      for (const { p, q, len, soft } of this.links) {
        d.copy(q.p).sub(p.p);
        const far = d.length() || 1e-6;
        const want = soft ? clamp(far, len * (1 - soft * 1.6), len * (1 + soft)) : len;
        if (want === far) continue;
        d.multiplyScalar((far - want) / far);
        if (!p.j) q.p.sub(d);
        else {
          p.p.addScaledVector(d, 0.5);
          q.p.addScaledVector(d, -0.5);
        }
      }
      for (const p of this.points) {
        if (!p.j) continue;
        d.copy(p.p).sub(p.goal);
        const edge = (p.i && p.i < this.chains - 1 ? 1 : 0.6) * (1 + this.free); // the front edges have a neighbour on one side only
        const far = d.length() / (loose[p.j - 1] * edge);
        if (far > 1) p.p.copy(p.goal).addScaledVector(d, 1 / far);
        this.clear(p, balls, box, floor);
      }
    }
  }
  /** Out of the legs along the cloth's own outward direction, out of the bag by the nearest free face, off the floor. */
  clear(p, balls, box, floor) {
    for (const b of balls) {
      d.copy(p.p).sub(b.w);
      const out = d.dot(p.n);
      if (out > b.r || out < -0.3 || Math.abs(d.y) > b.r + 0.1) continue;
      const aside = Math.hypot(d.x - p.n.x * out, d.z - p.n.z * out);
      if (aside > b.r + 0.07) continue;
      p.p.addScaledVector(p.n, (b.r - out) * 0.7);
    }
    if (box) {
      v.copy(p.p).applyMatrix4(box.inverse);
      const { min, max } = box;
      if (v.x > min.x && v.x < max.x && v.y > min.y && v.y < max.y && v.z > min.z && v.z < max.z) {
        if (max.z - v.z < v.y - min.y) v.z = max.z;
        else v.y = min.y;
        p.p.copy(v.applyMatrix4(box.matrix));
      }
    }
    if (p.p.y < floor) p.p.y = floor;
  }
  write() {
    back.copy(this.a.g.matrixWorld).invert();
    for (const p of this.points) {
      if (!p.bone) continue;
      const next = this.get(p.i, p.j + 1);
      p.bone.position.copy(p.p).applyMatrix4(back);
      n.copy(next.p).applyMatrix4(back).sub(p.bone.position).normalize();
      from.copy(next.rest).sub(p.rest).normalize();
      p.bone.quaternion.setFromUnitVectors(from, n);
    }
  }
}
