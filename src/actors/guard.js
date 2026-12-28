// What all guards share when posed: posture from mood (acting.js) between blows, recorded clips inside a blow, dazed, and down for good.
// How each one looks in a mood is in his motion.js.
import { clamp, lerp } from './ease.js';
import { embody, memory, riseOf, think } from './acting.js';
import { mixInto, warmClips } from './mix.js';
import { momentsOf } from './moves.js';
import { cast } from './pose.js';
const BLOW = { lock: 1, commit: 1, fire: 1, rest: 1 };
const LONG_AGO = 99;

/** How far to move him so that no foot is under the floor, or both above it: recorded blows were made for other legs, and a long step lifts both. */
function grounded(m, dt) {
  const { P, J, id } = m.figure;
  let low = 9;
  for (const n of SOLES) low = Math.min(low, P[id[n] * 3 + 1] - J[n].y);
  m.sink += (Math.max(0, low - TOES) - m.sink) * (1 - Math.exp(-dt * 200));
  return Math.max(0, -low) * (1 - m.own) - m.sink; // standing, his feet are on the floor already
}
const TOES = 0.0175; // a foot that rolls lifts its joints this far while the toes stay down
const SOLES = ['foot_l', 'foot_r', 'ball_l', 'ball_r'];
/**
 * part: { idle, walk?, act(a, q, out), clips: names used in act, after?, dazed, fall: lists of moments, and what cast() takes }.
 * act may change out.y (height), out.lean, and ask for clips; out.free = true gives the body back to its posture.
 */
export function guardPose(part) {
  const who = cast(part);
  const dazed = cast({ poses: {}, beats: { dazed: part.dazed, broken: part.broken || part.dazed, fall: part.fall } }).beats;
  warmClips([part.idle, part.walk, ...(part.clips || [])].filter(Boolean));
  return (a, q, dt) => {
    const { st, p } = q;
    const m = (a.acting ||= memory(a, who));
    const out = { y: 0, lean: 0, free: !BLOW[st] };
    if (q.stance !== 'felled') a.loop += dt;
    a.begin();
    const moving = clamp(Math.abs(q.v) / 0.9, 0, 1);
    a.want(part.idle, a.loopT(part.idle), 1.001 - (part.walk ? moving : 0), 6);
    if (part.walk) a.want(part.walk, m.feet.cycle * a.lengthOf(part.walk), moving, 6);
    let extra = null;
    let at = 0;
    if (q.stance === 'felled') {
      m.down = m.down < 0 ? (a.met ? 0 : LONG_AGO) : m.down + dt;
      extra = dazed.fall;
      at = m.down;
    } else {
      m.down = -1;
      if (st === 'broken' || st === 'crash') {
        extra = q.wounds > 1 ? dazed.broken : dazed.dazed;
        at = p;
      } else if ((extra = momentsOf(q.move, st) || null)) at = p;
      else part.act(a, q, out);
    }
    a.wear(q.wounds > 1, a.met, dt);
    a.decor?.userData.wear?.(q);
    a.met = true;
    a.place(q.x, q.y, q.ang, dt);
    const pose = think(a, m, who, q, dt, !!extra || out.free, extra, at);
    a.lean = lerp(a.lean, out.lean, dt * 9);
    a.g.position.y = out.y + riseOf(m);
    a.weigh(dt);
    mixInto(m.figure.L, m.figure.hip, a.list, a.rig.hipScale);
    m.square += ((q.stance === 'rest' || q.stance === 'stir' ? 1 : 0) - m.square) * (1 - Math.exp(-dt * 5));
    if (m.square > 0.01) m.figure.square(m.square);
    embody(a, m, who, q, dt, pose, a.layers.pose ? a.lean : 0);
    if (part.walk && !out.y && !extra) a.g.position.y += grounded(m, dt) * a.g.scale.y;
    a.g.visible = out.y > -3.3;
    part.after?.(a, q, dt, m);
  };
}
