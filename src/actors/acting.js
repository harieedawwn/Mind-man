// Posture from mood: turns `mood`, `stance`, `look` and pace of the snapshot into a body that thinks. Head first, then chest, then feet.
// Knows no character: each guard's poses, gestures and habits are data in his motion.js, so they survive a change of model.
import { angleTo, clamp, ramp } from './ease.js';
import { Feet } from './feet.js';
import { Figure } from './figure.js';

/**
 * Channels of a pose, in metres and radians, for a body of the resting skeleton's size (hip 0.92, shoulder 1.45, arm 0.58):
 * y x z hips; lean roll twist torso; nod tip head; shrug shoulders up; wide feet apart; stagger one foot ahead; lift right foot off the
 * floor; tuck knees drawn up; rise off the ground; flare elbows out; r l = [x, y, z] wrists, carried by the chest;
 * blade bladeL = [x, y, z] where the thing in the hand points; legs 0 = as in the clip.
 * hz: how fast he takes the pose. Life on top: breath [per second, depth], sway [per second, metres], shake 0 to 1.
 * go: what changes while he walks. loop: [[seconds, changes], ...] played round and round.
 */
const SINGLE = [
  'y',
  'x',
  'z',
  'lean',
  'roll',
  'twist',
  'nod',
  'tip',
  'shrug',
  'wide',
  'stagger',
  'lift',
  'tuck',
  'rise',
  'flare',
  'tilt',
  'side',
];
const I = Object.fromEntries(SINGLE.map((k, i) => [k, i]));
const POINTS = { r: SINGLE.length, l: SINGLE.length + 4, blade: SINGLE.length + 8, bladeL: SINGLE.length + 12 }; // three numbers and a weight
const COUNT = SINGLE.length + 16;
const NONE = { breath: [0.25, 1], sway: [0, 0], shake: 0, hz: 3 };
const WEIGHT_HZ = 4;
const GIVE_WAY = 13; // how fast posture lets go when a blow begins
const LOOK_FAR = 1.25;

/** A pose as arrays: to = targets, says = which of them this pose names. */
function plain(pose) {
  const to = new Float64Array(COUNT);
  const says = new Uint8Array(COUNT);
  for (const k in pose) {
    if (k in I) {
      to[I[k]] = pose[k];
      says[I[k]] = 1;
    } else if (k in POINTS) {
      const at = POINTS[k];
      says.fill(1, at, at + 4);
      if (pose[k]) to.set([...pose[k], 1], at);
    }
  }
  return { ...pose, to, says };
}
const moments = (list) => list.map(([until, pose]) => [until, plain(pose)]);
function compile(pose) {
  const { go, loop, ...still } = pose;
  const make = (p) => ({ ...plain({ ...NONE, ...p }), loop: loop && moments(loop) });
  return { still: make(still), go: make({ ...still, ...go }) };
}
/** who: { head: how quick his head is, calm, curious, hunting, furious, shaken, and more poses by stance; beats, fall: lists of moments } */
export function cast(who) {
  const poses = Object.fromEntries(Object.entries(who.poses).map(([k, p]) => [k, compile(p)]));
  const beats = Object.fromEntries(Object.entries(who.beats).map(([k, l]) => [k, moments(l)]));
  return { ...who, poses, beats };
}

export function memory(a, who) {
  return {
    figure: new Figure(a.rig, a.sk.bones),
    x: new Float64Array(COUNT),
    v: new Float64Array(COUNT),
    to: new Float64Array(COUNT),
    feet: new Feet({ side: 0.12, ahead: 0.1, stagger: 0, splay: 0.25, contact: who.stride * 0.51, limit: who.stride * 0.36, ...who.feet }),
    body: { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, v: 0, stride: who.stride || 1.6, beat: null },
    face: { neck: [0, 0, 0], head: [0, 0, 0], x: 0, y: 0, z: 0, lean: 0, blow: 0, roll: 0, twist: 0, shrug: 0, tuck: 0 },
    own: 1, // how much of him is posture, against a recorded blow
    head: 0,
    headV: 0,
    chest: 0,
    beat: '',
    beatT: 0,
    loopT: a.loop,
    life: a.loop * 2,
    down: -1, // seconds since he fell; below 0 = he stands
    px: null,
    pz: null,
  };
}

/** The pose for what he is up to. A mood he cannot hide goes before what he is doing. */
function poseOf(who, q) {
  const { poses } = who;
  const { stance } = q;
  if (stance === 'trudge' || stance === 'cower' || stance === 'still')
    return poses[stance] || poses[stance === 'cower' ? 'shaken' : 'calm'];
  if (stance === 'threat' && q.mood === 'hunting' && poses.threat) return poses.threat;
  return poses[q.mood] || poses.calm;
}
const find = (list, t) => {
  for (const m of list) if (t < m[0]) return m[1];
  return list[list.length - 1][1];
};
function lay(m, pose) {
  for (let i = 0; i < COUNT; i++) if (pose.says[i]) m.to[i] = pose.to[i];
}

/** Moves every channel toward its target. Exact enough for the slowest phone: at most 1/60 s at a time. */
function settle(m, dt, hz, springs) {
  const { x, v, to } = m;
  if (!springs) return void x.set(to);
  const n = Math.max(1, Math.ceil(dt * 62));
  const h = dt / n;
  const w = hz * 6.283;
  const ww = w * w * h;
  const drag = 1 / (1 + 1.45 * w * h);
  for (let i = 0; i < SINGLE.length; i++) {
    if (to[i] === x[i] && v[i] === 0) continue;
    for (let k = 0; k < n; k++) {
      v[i] = (v[i] + ww * (to[i] - x[i])) * drag;
      x[i] += v[i] * h;
    }
    if (Math.abs(v[i]) < 1e-4 && Math.abs(to[i] - x[i]) < 1e-4) {
      x[i] = to[i];
      v[i] = 0;
    }
  }
  const come = 1 - Math.exp(-dt * Math.max(WEIGHT_HZ, hz) * 2.2);
  for (let i = SINGLE.length; i < COUNT; i++) {
    const point = i - SINGLE.length;
    if (point % 4 < 3) {
      const on = SINGLE.length + (point & ~3) + 3;
      if (!to[on]) continue; // a hand that is let go stays where it was while its weight fades
      if (x[on] < 0.03) {
        x[i] = to[i];
        v[i] = 0;
        continue;
      }
    }
    if (point % 4 === 3) {
      x[i] += (to[i] - x[i]) * come;
      continue;
    }
    for (let k = 0; k < n; k++) {
      v[i] = (v[i] + ww * (to[i] - x[i])) * drag;
      x[i] += v[i] * h;
    }
  }
}

/**
 * The frame's posture, worked out before the clips are blended: which pose, where in a gesture, where he looks.
 * free: he is not in the middle of a blow. extra: moments that replace the pose (dazed, fallen).
 */
export function think(a, m, who, q, dt, free, extra, at) {
  const on = a.layers;
  m.own += ((free && on.pose ? 1 : 0) - m.own) * (1 - Math.exp(-dt * GIVE_WAY));
  const set = poseOf(who, q);
  const pose = Math.abs(q.v) > 0.35 ? set.go : set.still;
  let hz = pose.hz;
  m.to.set(pose.to);
  if (pose.loop) {
    m.loopT = (m.loopT + dt) % pose.loop[pose.loop.length - 1][0];
    const moment = find(pose.loop, m.loopT);
    lay(m, moment);
    hz = moment.hz || hz;
  }
  if (who.beats[q.stance]) {
    m.beatT = m.beat === q.stance ? m.beatT + dt : 0;
    m.beat = q.stance;
    const moment = find(who.beats[m.beat], m.beatT);
    lay(m, moment);
    hz = moment.hz || hz;
  } else m.beat = '';
  if (extra) {
    const moment = find(extra, at);
    m.to.fill(0);
    lay(m, moment);
    hz = moment.hz || 4;
  }
  settle(m, dt, hz, on.springs);
  m.life += dt;
  look(m, who, q, dt, extra || !on.look);
  return pose;
}
/** Head first and quick, chest a third of the way and late. The feet follow when the rules turn the body. */
function look(m, who, q, dt, blind) {
  const off = blind || q.look === undefined ? 0 : angleTo(q.look, q.ang);
  const to = clamp(off, -LOOK_FAR, LOOK_FAR);
  const n = Math.max(1, Math.ceil(dt * 62));
  const h = dt / n;
  const w = who.head * 6.283;
  for (let k = 0; k < n; k++) {
    m.headV = (m.headV + w * w * (to - m.head) * h) / (1 + 1.3 * w * h);
    m.head += m.headV * h;
  }
  m.chest += (to * 0.34 - m.chest) * (1 - Math.exp(-dt * 5));
}

/** Lays the posture over the blended clips and writes the skeleton. lean: what a blow adds. */
export function embody(a, m, who, q, dt, pose, lean) {
  const { figure: f, x, face: c, own } = m;
  const t = m.life;
  const alive = m.down < 0;
  const [rate, deep] = pose.breath;
  const breath = alive ? Math.sin(t * rate * 6.283) * deep * own : 0;
  const swing = alive && pose.sway[1] ? Math.sin(t * pose.sway[0] * 6.283) * pose.sway[1] * own : 0;
  const shake = alive ? pose.shake * own : 0;
  const s1 = shake && Math.sin(t * 71) * shake;
  const s2 = shake && Math.sin(t * 53 + 1) * shake;
  const bend = x[I.lean] * own;
  const going = who.feet ? Math.min(1, m.body.v) : 0; // long steps need lower hips
  c.y = (x[I.y] + breath * 0.006 - going * 0.065) * own;
  c.x = x[I.x] * own + swing;
  c.z = (x[I.z] - bend * 0.17) * own; // hips go back when the head goes forward
  c.lean = bend - breath * 0.022;
  c.blow = lean;
  c.roll = x[I.roll] * own - swing * 0.9 + s1 * 0.012;
  c.twist = (x[I.twist] + m.chest) * own + s2 * 0.012;
  c.shrug = x[I.shrug] * own * 0.6 + breath * 0.05;
  c.tuck = x[I.tuck] * own;
  const nod = x[I.nod] * own - (bend + lean) * 0.6 + breath * 0.02;
  const round = (m.head - m.chest) * own;
  const tip = x[I.tip] * own;
  c.neck[0] = nod * 0.45;
  c.neck[1] = round * 0.4;
  c.neck[2] = tip * 0.4;
  c.head[0] = nod * 0.55 + s2 * 0.03;
  c.head[1] = round * 0.6 + s1 * 0.05;
  c.head[2] = tip * 0.6;
  f.stand(c);
  arm(m, '_r', -1, POINTS.r, POINTS.blade, s1, breath);
  arm(m, '_l', 1, POINTS.l, POINTS.bladeL, s2, breath);
  if (who.feet) legs(a, m, dt, q);
  f.write(x[I.tilt] * own, x[I.side] * own, 0);
}
function arm(m, s, k, at, blade, tremble, breath) {
  const { figure: f, x, own } = m;
  const w = x[at + 3] * own;
  if (w < 0.01) return;
  const p = f.onChest(x[at] + tremble * 0.012, x[at + 1] + breath * 0.012, x[at + 2]);
  const out = x[I.flare];
  f.reach('arm' + s, p[0], p[1], p[2], k * (0.35 + out), out - 0.9, -0.45, w);
  const b = x[blade + 3] * own;
  if (b < 0.01) return;
  const [sin, cos] = [Math.sin(m.chest + x[I.twist]), Math.cos(m.chest + x[I.twist])]; // it swings round with the chest
  const [bx, by, bz] = [x[blade], x[blade + 1] + tremble * 0.02, x[blade + 2]];
  f.aim('arm' + s, bx * cos + bz * sin, by, bz * cos - bx * sin, b);
}
/** Feet stay where they stand until they lift; in a blow or a fall the clip has them. */
function legs(a, m, dt, q) {
  const { feet, body: b, figure: f, x } = m;
  const size = a.g.scale.x;
  const k = a.layers.feet ? ramp(0.55, 1, m.own) * (m.down < 0 ? 1 : Math.max(0, 1 - m.down * 4)) : 0;
  const [px, pz] = [m.px ?? q.x, m.pz ?? q.y];
  const jump = Math.hypot(q.x - px, q.y - pz) > 0.8;
  if (dt > 0) {
    const ease = 1 - Math.exp(-dt * 14);
    b.vx += ((jump ? 0 : (q.x - px) / dt) - b.vx) * ease;
    b.vz += ((jump ? 0 : (q.y - pz) / dt) - b.vz) * ease;
  }
  m.px = q.x;
  m.pz = q.y;
  b.x = q.x;
  b.z = q.y;
  b.yaw = a.facing;
  b.v = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
  feet.o.side = (0.1 + x[I.wide]) * size;
  feet.o.stagger = x[I.stagger] * size;
  if (k < 0.02 || jump) feet.reset(b);
  else feet.update(b, dt);
  if (k < 0.02) return;
  const [sin, cos] = [Math.sin(a.facing), Math.cos(a.facing)];
  const { J } = a.rig;
  for (let i = 0; i < 2; i++) {
    const o = feet.list[i];
    const s = i ? '_r' : '_l';
    const dx = (o.x - q.x) / size;
    const dz = (o.z - q.y) / size;
    const lift = i ? x[I.lift] : 0;
    const { roll } = o;
    const yaw = o.yaw - a.facing;
    // the ankle, behind and above the ball of the foot, turned with the sole
    const back = J.foot_l.z - J.ball_l.z;
    const up = J.foot_l.y - J.ball_l.y;
    const [sr, cr] = [Math.sin(roll), Math.cos(roll)];
    const ry = up * cr - back * sr;
    const rz = up * sr + back * cr;
    const fx = dx * cos - dz * sin + rz * Math.sin(yaw);
    const fz = dx * sin + dz * cos + rz * Math.cos(yaw);
    const y = J.ball_l.y + o.up / size + (roll > 0 ? 0.06 : -0.15) * sr + ry + (o.kick || 0) * 0.13 + lift;
    f.reach('leg' + s, fx, y, fz, (i ? -1 : 1) * (0.2 + x[I.wide] * 1.6), 0, 1, k);
    f.sole('leg' + s, roll, yaw, k);
  }
}
export const riseOf = (m) => m.x[I.rise] * m.own;
