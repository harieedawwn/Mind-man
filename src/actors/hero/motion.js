// How the thief moves: small, quick, under a load that is always a little late. Order of the layers: recorded turns, pose,
// springs, bag, hands, feet, look, cloth. Numbers are in tune.js and poses.js.
import * as T from 'three';
import { clamp, lerp, ramp } from '../ease.js';
import { Cloth } from '../cloth.js';
import { Feet } from '../feet.js';
import { placeOf, reach, setTurn, turned } from '../limb.js';
import { clipLength, marksOf } from '../mix.js';
import { Spring } from '../spring.js';
import { ACTS, HOP, LEAN, REST, momentOf } from './poses.js';
import { drape } from './drape.js';
import { look } from './face.js';
import { load } from './load.js';
import { CLOAK, RIG, cloakAt } from './rig.js';
import { TUNE } from './tune.js';
const { J, restQ, id } = RIG;

const FEET = { side: 0.118, ahead: 0.1, stagger: 0.035, splay: 0.3, contact: 0.36, limit: 0.26 };
const CHANNELS = Object.keys(REST);
const ARMS = [
  ['r', ['upperarm_r', 'lowerarm_r', 'hand_r'], new T.Vector3(-0.185, 0.55, 0.02), new T.Vector3(-1, -0.2, -0.4)],
  ['l', ['upperarm_l', 'lowerarm_l', 'hand_l'], new T.Vector3(0.185, 0.55, 0.02), new T.Vector3(1, -0.2, -0.4)],
];
const LEGS = [
  ['thigh_l', 'calf_l', 'foot_l'],
  ['thigh_r', 'calf_r', 'foot_r'],
];
const UP = new T.Vector3(0, 1, 0);
const p1 = new T.Vector3();
const p2 = new T.Vector3();
const q1 = new T.Quaternion();
const q2 = new T.Quaternion();

/** Everything he remembers between frames. */
function memory(a) {
  const springs = Object.fromEntries(CHANNELS.map((k) => [k, new Spring(5, 0.75)]));
  const hand = () => ({ w: new Spring(9, 1), at: [0, 1, 2].map(() => new Spring(10, 0.85)) });
  return {
    springs,
    hands: { r: hand(), l: hand() },
    look: new Spring(3, 0.9),
    glance: new Spring(1.6, 1),
    peek: 4,
    eyes: { wide: new Spring(11, 0.7, 1), tall: new Spring(11, 0.7, 1), lid: new Spring(11, 0.9), tilt: new Spring(9, 1) },
    bag: { pitch: new Spring(2, 0.3), roll: new Spring(2, 0.3), y: new Spring(3, 0.35), z: new Spring(3, 0.5) },
    size: new Spring(3.4, 0.35, 0.3),
    feet: new Feet(FEET),
    cloth: new Cloth(a, { name: 'cloak', ...CLOAK, at: cloakAt, tune: TUNE.cloth }),
    vx: 0,
    vz: 0,
    v: 0,
    still: 0,
    blink: 2,
    arrive: 9,
    take: 9,
    hop: 9,
    relief: 0,
    tuck: 0,
    x: null,
    z: null,
    hipV: 0,
    hipY: 0,
  };
}

/** Speeds and what has just happened, read from the snapshot: the rules know nothing about poses. */
function sense(a, m, p, dt, dead) {
  const jumped = m.x !== null && Math.hypot(p.x - m.x, p.y - m.z) > 0.8;
  if (m.x === null || jumped) {
    if (jumped) m.cloth.shift(p.x - m.x, p.y - m.z);
    m.feet.ready = false;
    if (jumped && p.act === 'cast') {
      m.arrive = 0;
      m.cloth.flare(2.6, 1.5, 3.2);
    }
  }
  const was = { vx: m.vx, vz: m.vz };
  if (dt > 0) {
    const real = jumped || m.x === null ? 0 : 1;
    const k = 1 - Math.exp(-dt * 30);
    m.vx += (((p.x - (m.x ?? p.x)) / dt) * real - m.vx) * k;
    m.vz += (((p.y - (m.z ?? p.y)) / dt) * real - m.vz) * k;
    // pushes felt by the load, in his own directions
    const [s, c] = [Math.sin(a.facing ?? 0), Math.cos(a.facing ?? 0)];
    const ax = clamp((m.vx - was.vx) / dt, -40, 40);
    const az = clamp((m.vz - was.vz) / dt, -40, 40);
    m.pushZ = ax * s + az * c;
    m.pushX = ax * c - az * s;
  } else m.pushZ = m.pushX = 0;
  m.x = p.x;
  m.z = p.y;
  m.v = Math.hypot(m.vx, m.vz);
  m.still = m.v < 0.25 && !p.act && !dead && !p.alarm ? m.still + dt : 0;
  if (p.took) m.take = 0;
  for (const k of ['arrive', 'take', 'hop']) m[k] += dt;
  m.relief = p.relief ? m.relief + dt : 0;
}

/** The moment he is in: channel targets, eyes, and how much of him is walking. */
function choose(m, p, dead, run, sneak) {
  const lean = m.still > 7 && p.act === null;
  if (m.still > 3 && m.still < 6 && m.hop > 9) m.hop = 0;
  if (dead) return momentOf(ACTS.dead, dead);
  if (p.act === 'hurt') return momentOf(ACTS.hurt, p.actT);
  if (m.arrive < 0.5) return momentOf(ACTS.arrive, m.arrive);
  if (p.act === 'cast' || p.act === 'plant') return momentOf(ACTS[p.act], p.actT);
  if (m.take < 0.6) {
    const t = momentOf(ACTS.take, m.take);
    const k = 1 - 0.6 * run; // on the run he only dips
    return { ...t, y: t.y * k, lean: t.lean * k, r: run < 0.4 ? t.r : null, l: run < 0.4 ? t.l : null };
  }
  if (m.relief) return momentOf(ACTS.relief, m.relief);
  if (lean) return LEAN;
  if (m.hop < 0.5) return { ...momentOf(HOP, m.hop), eyes: 'neutral' };
  return {
    hz: 4,
    eyes: p.alarm === 'aim' ? 'narrow' : p.alarm ? 'wide' : 'neutral',
    lean: sneak * 0.2,
    y: -0.06 * sneak,
    nod: -0.08 * sneak,
  };
}

export function pose(a, p, dt, dead) {
  const m = (a.memory ||= memory(a));
  const on = a.layers;
  a.loop += dt;
  a.place(p.x, p.y, p.ang, dt);
  sense(a, m, p, dt, dead);
  const run = ramp(1.5, 3.4, m.v);
  const sneak = ramp(0.15, 0.7, m.v) * (1 - run);
  const pick = on.pose ? choose(m, p, dead, run, sneak) : {};
  walk(a, m, p, dt, dead);
  turns(a, m, p, dt, run, sneak, dead);
  body(a, m, pick, dt, run, dead);
  load(a, m, p, dt, pick);
  if (!p.clip || on.pose) hands(a, m, pick, dt);
  if (!p.clip || on.feet) legs(a, m, on.feet);
  look(a, m, p, pick, dt, dead);
  if (!on.cloth) return;
  drape(a, m, dt);
}

function walk(a, m, p, dt, dead) {
  const stride = lerp(TUNE.sneakStride, TUNE.stride, ramp(0.9, 3.3, m.v));
  const beat = m.v > 3 && p.walk !== undefined ? p.walk / TUNE.stride : null;
  const shift = clamp((m.springs.z?.x || 0) * 0.5, -0.04, 0.04);
  if (dt || !m.feet.ready) m.feet.update({ x: p.x, z: p.y, yaw: a.facing, vx: m.vx, vz: m.vz, v: dead ? 0 : m.v, stride, beat, shift }, dt);
}
/** Recorded turns of hips and chest, in step with his own feet. */
function turns(a, m, p, dt, run, sneak, dead) {
  const gait = (name) => ((m.feet.cycle + marksOf(name).contactL / clipLength(name)) % 1) * clipLength(name);
  a.begin();
  if (p.clip) a.want(p.clip, p.clipT, 1, 12);
  else {
    a.want('idle-a', a.loopT('idle-a'), Math.max(0, 1 - run - sneak) + 0.001, 10);
    a.want('walk-cautious', gait('walk-cautious'), sneak, 10);
    a.want('jog', gait('jog'), run, 12);
  }
  a.end(dt);
  const amount = p.clip ? 1 : TUNE.human * (dead ? 0.2 : 1);
  for (const n of ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r']) {
    const b = a.bone[n];
    b.quaternion.slerp(a.rig.local[id[n]].q, 1 - amount);
  }
}
function body(a, m, pick, dt, run, dead) {
  const s = m.springs;
  const hz = pick.hz || 4;
  const step = Math.cos((m.feet.cycle * 2 - 0.14) * Math.PI * 2); // 1 when a foot carries him
  const breath = Math.sin(a.loop * 1.9);
  const brake = clamp(m.pushZ * TUNE.brake, -0.42, 0.2);
  const late = a.layers.springs ? -m.bag.pitch.x * TUNE.push : 0;
  const extra = {
    y: -0.018 - run * (TUNE.crouch + TUNE.bob * step) + (1 - run) * breath * 0.004,
    z: -s.lean.x * TUNE.counter, // hips go back when the head goes forward
    lean: run * TUNE.runLean + brake + late + (1 - run) * breath * 0.018,
    roll:
      run * TUNE.sway * Math.sin((m.feet.cycle + 0.18) * Math.PI * 2) +
      clamp(-a.turn * TUNE.bank * Math.min(1, m.v / 2), -0.3, 0.3) +
      (a.layers.springs ? m.bag.roll.x * 0.3 : 0),
    twist: clamp(a.turn * 0.05, -0.35, 0.35),
  };
  for (const k of CHANNELS) {
    const to = (pick[k] || 0) + (extra[k] || 0);
    const quick = k === 'y' && !dead ? Math.max(hz, 7 * run) : hz;
    if (a.layers.springs) s[k].step(to, dt, quick);
    else s[k].set(to);
  }
  const hip = a.bone.pelvis;
  p1.set(0, J.pelvis.y + s.y.x, J.pelvis.z + s.z.x);
  hip.position.copy(p1).applyQuaternion(q1.copy(restQ[0]).invert());
  // the whole torso turns about the hips, each joint a share, in the space of the body
  const shares = [
    ['pelvis', 0.3],
    ['spine_01', 0.25],
    ['spine_02', 0.25],
    ['spine_03', 0.2],
  ];
  for (const [n, k] of shares) {
    placeOf(a, n, p1, q1);
    setTurn(a, n, turned(s.lean.x * k, s.twist.x * k, s.roll.x * k, q2).multiply(q1));
  }
}

function hands(a, m, pick, dt) {
  placeOf(a, 'spine_03', p1, q1);
  const chest = q1.multiply(q2.copy(restQ[id.spine_03]).invert()).clone();
  const at = p1.clone();
  // running, he holds his arms high under the mantle, out of the way of the flying cloth
  m.tuck = lerp(m.tuck, Math.max(ramp(0.6, 2.2, m.v), ramp(2, 6, Math.abs(a.turn))), dt * 12);
  for (const [k, bones, rest, pole] of ARMS) {
    const h = m.hands[k];
    const to = pick[k];
    const w = a.layers.springs ? h.w.step(to ? 1 : 0, dt, to ? 9 : 4) : h.w.x;
    if (!a.layers.springs) h.w.set(to ? 1 : 0);
    const inside = rest
      .clone()
      .lerp(p2.set(rest.x * 0.95, 0.7, 0.13), m.tuck)
      .sub(J.spine_03)
      .applyQuaternion(chest)
      .add(at);
    if (to) h.at.forEach((s, i) => s.step(to[i], dt));
    else if (w < 0.05) h.at.forEach((s, i) => s.set(inside.getComponent(i)));
    const reachTo = new T.Vector3(...h.at.map((s) => s.x));
    reachTo.applyAxisAngle(UP, m.springs.twist.x * 0.6); // the slit turns with the chest
    const goal = reachTo.lerp(inside, 1 - clamp(w, 0, 1));
    goal.y = Math.max(goal.y, 0.08);
    const elbow = pole.clone().lerp(p2.set(pole.x * 0.5, -1, -0.3), clamp(w, 0, 1));
    reach(a, bones, goal, elbow.applyQuaternion(chest));
    a.bone[bones[2]].quaternion.copy(a.rig.local[id[bones[2]]].q);
  }
}
function legs(a, m, locked) {
  const seat = m.springs.sit.x;
  LEGS.forEach((bones, i) => {
    const s = i ? '_r' : '_l';
    const f = m.feet.list[i];
    const [sin, cos] = [Math.sin(a.facing), Math.cos(a.facing)];
    const [dx, dz] = [f.x - m.x, f.z - m.z];
    const yaw = f.yaw - a.facing;
    const ball = J['ball' + s];
    const foot = new T.Vector3().copy(J['foot' + s]).sub(ball);
    let [x, z, roll] = [dx * cos - dz * sin, dx * sin + dz * cos, f.roll];
    let y = ball.y + f.up + (f.roll > 0 ? 0.06 : -0.15) * Math.sin(f.roll); // rolls over the tip of the toes
    if (!locked) [x, z, y, roll] = [ball.x, ball.z, ball.y, 0];
    if (seat > 0) {
      // on his knees: the feet trail behind, toes down
      const k = clamp(seat, 0, 1);
      z = lerp(z, m.springs.z.x - 0.16, k);
      roll = lerp(roll, 1.35, k);
      y = lerp(y, ball.y + 0.062, k);
    } else if (seat < 0) z = lerp(z, 0.27 + 0.03 * f.k, clamp(-seat, 0, 1));
    turned(roll, yaw, 0, q1);
    foot.applyQuaternion(q1).add(p1.set(x, y, z));
    foot.y += f.kick * 0.13;
    const pole = p2.set(f.k * 0.25, 0, 1);
    reach(a, bones, foot, pole);
    setTurn(a, bones[2], q1.multiply(q2.copy(restQ[id[bones[2]]])));
  });
}
