// A body as plain numbers: turns and places of its bones in the space of the body (origin at the feet, +z ahead, +x his left).
// Does what limb.js does, for four guards at once: no objects made, each bone worked out once. Order: read, stand, then arms and legs, write.
const BONES = 23; // the recorded ones; capes and the like hang on them and are not touched here
const TORSO = { pelvis: 0.3, spine_01: 0.25, spine_02: 0.25, spine_03: 0.2 };
const BEND = { spine_01: 0.6, spine_02: 0.5 }; // what a recorded blow adds: its legs stay as they are
const TWIST = { pelvis: 0.05, spine_01: 0.25, spine_02: 0.35, spine_03: 0.35 }; // the hips stay behind the chest

/** out[o] = a[i] * b[j], turns. */
function times(out, o, a, i, b, j) {
  const x = a[i];
  const y = a[i + 1];
  const z = a[i + 2];
  const w = a[i + 3];
  const X = b[j];
  const Y = b[j + 1];
  const Z = b[j + 2];
  const W = b[j + 3];
  out[o] = x * W + w * X + y * Z - z * Y;
  out[o + 1] = y * W + w * Y + z * X - x * Z;
  out[o + 2] = z * W + w * Z + x * Y - y * X;
  out[o + 3] = w * W - x * X - y * Y - z * Z;
}
/** v = the point (x, y, z) turned by q[i]. */
const v = new Float64Array(3);
function turn(q, i, x, y, z) {
  const a = q[i];
  const b = q[i + 1];
  const c = q[i + 2];
  const w = q[i + 3];
  const tx = 2 * (b * z - c * y);
  const ty = 2 * (c * x - a * z);
  const tz = 2 * (a * y - b * x);
  v[0] = x + w * tx + b * tz - c * ty;
  v[1] = y + w * ty + c * tx - a * tz;
  v[2] = z + w * tz + a * ty - b * tx;
}
const t4 = new Float64Array(4);
const u4 = new Float64Array(4);
/** The opposite turn of q[i], in t4. */
function back(q, i) {
  t4[0] = -q[i];
  t4[1] = -q[i + 1];
  t4[2] = -q[i + 2];
  t4[3] = q[i + 3];
}
/** A turn from angles: y first, then x, then z. */
export function euler(out, x, y, z) {
  const a = Math.sin(x / 2);
  const b = Math.sin(y / 2);
  const c = Math.sin(z / 2);
  const A = Math.cos(x / 2);
  const B = Math.cos(y / 2);
  const C = Math.cos(z / 2);
  out[0] = a * B * C + A * b * c;
  out[1] = A * b * C - a * B * c;
  out[2] = A * B * c - a * b * C;
  out[3] = A * B * C + a * b * c;
}
/** The shortest turn from one direction to another, both of length 1. */
function between(out, a, b, c, x, y, z) {
  const w = 1 + a * x + b * y + c * z;
  if (w < 1e-6) return void out.set([0, 1, 0, 0]);
  const l = 1 / Math.sqrt(2 * w);
  out[0] = (b * z - c * y) * l;
  out[1] = (c * x - a * z) * l;
  out[2] = (a * y - b * x) * l;
  out[3] = w * l;
}
/** q[i] moves toward p by k, 0 to 1. */
function toward(q, i, p, k) {
  const s = q[i] * p[0] + q[i + 1] * p[1] + q[i + 2] * p[2] + q[i + 3] * p[3] < 0 ? -k : k;
  const x = q[i] * (1 - k) + p[0] * s;
  const y = q[i + 1] * (1 - k) + p[1] * s;
  const z = q[i + 2] * (1 - k) + p[2] * s;
  const w = q[i + 3] * (1 - k) + p[3] * s;
  const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w);
  q[i] = x * l;
  q[i + 1] = y * l;
  q[i + 2] = z * l;
  q[i + 3] = w * l;
}

export class Figure {
  constructor(rig, bones) {
    this.bones = bones.slice(0, BONES);
    this.id = rig.id;
    this.L = new Float64Array(BONES * 4); // turns against the parent
    this.Q = new Float64Array(BONES * 4); // turns in the space of the body
    this.P = new Float64Array(BONES * 3);
    this.hip = new Float64Array(3);
    this.up = this.bones.map((b) => bones.indexOf(b.parent));
    this.at = Float64Array.from(rig.local.flatMap((l) => l.p.toArray()));
    this.restL = Float64Array.from(rig.local.flatMap((l) => l.q.toArray()));
    this.restQ = Float64Array.from(rig.restQ.slice(0, BONES).flatMap((q) => q.toArray()));
    this.J = rig.J;
    this.lean = this.bones.map((b) => TORSO[b.name] || 0);
    this.bend = this.bones.map((b) => BEND[b.name] || 0);
    this.twist = this.bones.map((b) => TWIST[b.name] || 0);
    const limb = (names) => {
      const [A, B, E] = names.map((n) => this.id[n]);
      const [a, b, e] = names.map((n) => rig.J[n]);
      return {
        A,
        B,
        E,
        ab: b.clone().sub(a).normalize().toArray(),
        be: e.clone().sub(b).normalize().toArray(),
        l1: a.distanceTo(b),
        l2: b.distanceTo(e),
      };
    };
    this.limbs = {};
    for (const s of ['_l', '_r']) {
      this.limbs['arm' + s] = limb(['upperarm' + s, 'lowerarm' + s, 'hand' + s]);
      this.limbs['leg' + s] = limb(['thigh' + s, 'calf' + s, 'foot' + s]);
    }
  }
  /** Takes the recorded life out of him: k of the way to the resting body. */
  square(k) {
    for (let i = 0; i < this.L.length; i += 4) {
      for (let n = 0; n < 4; n++) t4[n] = this.restL[i + n];
      toward(this.L, i, t4, k);
    }
  }
  /** Works out every bone. c: { x, y, z: hips moved; lean, roll, twist: torso; blow: bend of the back alone; neck, head: [forward, round, sideways]; shrug, tuck } */
  stand(c) {
    const { L, Q, P, at, up, id, hip } = this;
    for (let i = 0; i < BONES; i++) {
      const p = up[i];
      if (p < 0) {
        for (let k = 0; k < 4; k++) Q[i * 4 + k] = L[i * 4 + k];
        for (let k = 0; k < 3; k++) P[i * 3 + k] = at[i * 3 + k];
        continue;
      }
      if (i === 1) turn(Q, 0, hip[0], hip[1], hip[2]);
      else turn(Q, p * 4, at[i * 3], at[i * 3 + 1], at[i * 3 + 2]);
      P[i * 3] = P[p * 3] + v[0];
      P[i * 3 + 1] = P[p * 3 + 1] + v[1];
      P[i * 3 + 2] = P[p * 3 + 2] + v[2];
      times(Q, i * 4, Q, p * 4, L, i * 4);
      const k = this.lean[i];
      if (k) euler(t4, c.lean * k + c.blow * this.bend[i], c.twist * this.twist[i], c.roll * k);
      else if (i === id.neck_01) euler(t4, c.neck[0], c.neck[1], c.neck[2]);
      else if (i === id.head) euler(t4, c.head[0], c.head[1], c.head[2]);
      else if (i === id.clavicle_l && c.shrug) euler(t4, 0, 0, c.shrug);
      else if (i === id.clavicle_r && c.shrug) euler(t4, 0, 0, -c.shrug);
      else if (c.tuck && (i === id.thigh_l || i === id.thigh_r)) euler(t4, -c.tuck, 0, 0);
      else if (c.tuck && (i === id.calf_l || i === id.calf_r)) euler(t4, c.tuck * 1.5, 0, 0);
      else continue;
      times(Q, i * 4, t4, 0, Q, i * 4);
      if (i !== 1) continue;
      P[3] += c.x;
      P[4] += c.y;
      P[5] += c.z;
    }
  }
  /** A place given for the resting body, carried along by the chest. Answers in `spot`. */
  onChest(x, y, z) {
    const i = this.id.spine_03;
    const j = this.J.spine_03;
    this.chestTurn();
    turn(u4, 0, x - j.x, y - j.y, z - j.z);
    v[0] += this.P[i * 3];
    v[1] += this.P[i * 3 + 1];
    v[2] += this.P[i * 3 + 2];
    return v;
  }
  /** How the chest is turned against its rest, in u4. */
  chestTurn() {
    const i = this.id.spine_03 * 4;
    const r = this.restQ;
    back(r, i);
    times(u4, 0, this.Q, i, t4, 0);
  }
  /** Bends a limb so that its end lies at (x, y, z), the middle joint toward the pole; k: how much of that, against what the clip says. */
  reach(name, x, y, z, px, py, pz, k) {
    const { Q, P, restQ } = this;
    const { A, B, E, ab, be, l1, l2 } = this.limbs[name];
    let dx = x - P[A * 3];
    let dy = y - P[A * 3 + 1];
    let dz = z - P[A * 3 + 2];
    const far = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
    const d = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-3, far));
    dx /= far;
    dy /= far;
    dz /= far;
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const dot = px * dx + py * dy + pz * dz;
    const sx = px - dx * dot;
    const sy = py - dy * dot;
    const sz = pz - dz * dot;
    const l = h / (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1);
    const mx = dx * along + sx * l;
    const my = dy * along + sy * l;
    const mz = dz * along + sz * l;
    between(t4, ab[0], ab[1], ab[2], mx / l1, my / l1, mz / l1);
    times(t4, 0, t4, 0, restQ, A * 4);
    toward(Q, A * 4, t4, k);
    between(t4, be[0], be[1], be[2], (dx * d - mx) / l2, (dy * d - my) / l2, (dz * d - mz) / l2);
    times(t4, 0, t4, 0, restQ, B * 4);
    toward(Q, B * 4, t4, k);
    times(t4, 0, Q, B * 4, this.restL, E * 4); // the end follows, straight
    toward(Q, E * 4, t4, k);
    this.hang(B, A);
    this.hang(E, B);
  }
  /** Puts a joint back at the end of its bone. */
  hang(i, p) {
    const { P, at } = this;
    turn(this.Q, p * 4, at[i * 3], at[i * 3 + 1], at[i * 3 + 2]);
    P[i * 3] = P[p * 3] + v[0];
    P[i * 3 + 1] = P[p * 3 + 1] + v[1];
    P[i * 3 + 2] = P[p * 3 + 2] + v[2];
  }
  /** Points what the hand holds along (x, y, z); it lies along +z in the resting body. */
  aim(name, x, y, z, k) {
    const { E } = this.limbs[name];
    const l = Math.hypot(x, y, z) || 1;
    between(t4, 0, 0, 1, x / l, y / l, z / l);
    times(t4, 0, t4, 0, this.restQ, E * 4);
    toward(this.Q, E * 4, t4, k);
  }
  /** A foot turned forward x and round y; its toes lie flat. */
  sole(name, x, y, k) {
    const { E } = this.limbs[name];
    euler(t4, x, y, 0);
    times(t4, 0, t4, 0, this.restQ, E * 4);
    toward(this.Q, E * 4, t4, k);
    times(t4, 0, this.Q, E * 4, this.restL, (E + 1) * 4);
    toward(this.Q, (E + 1) * 4, t4, k);
    this.hang(E + 1, E);
  }
  /** Hands the turns to the skeleton. The whole body tips over his feet by tilt (forward) and side, and is lifted by lift. */
  write(tilt, side, lift) {
    const { Q, P, up, bones } = this;
    for (let i = 1; i < BONES; i++) {
      const p = up[i] * 4;
      back(Q, p);
      times(t4, 0, t4, 0, Q, i * 4);
      put(bones[i].quaternion, t4);
      if (i !== 1) continue;
      back(Q, 0);
      turn(t4, 0, P[3] - P[0], P[4] - P[1], P[5] - P[2]);
      bones[1].position.set(v[0], v[1], v[2]);
    }
    euler(t4, tilt, 0, side);
    times(t4, 0, t4, 0, Q, 0);
    put(bones[0].quaternion, t4);
    bones[0].position.y = lift;
  }
}
/** Past the setters: each of those also works out Euler angles, which nobody reads and which cost more than all the rest. */
function put(q, t) {
  q._x = t[0];
  q._y = t[1];
  q._z = t[2];
  q._w = t[3];
}
