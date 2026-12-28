// What all guards share when posed: posture from mood (acting.js) between blows, recorded clips inside a blow, dazed, and down for good.
// How each one looks in a mood is in his motion.js.
import { clamp, lerp } from './ease.js';
import { cast, embody, memory, riseOf, think } from './acting.js';
import { mixInto, warmClips } from './mix.js';
const BLOW = { lock: 1, commit: 1, fire: 1, rest: 1 };
const LONG_AGO = 99;

/**
 * part: { idle, walk?, act(a, q, out), clips: names used in act, after?, dazed, fall: lists of moments, and what cast() takes }.
 * act may change out.y (height), out.lean, and ask for clips; out.free = true gives the body back to its posture.
 */
export function guardPose(part) {
  const who = cast(part);
  const dazed = cast({ poses: {}, beats: { dazed: part.dazed, broken: part.broken || part.dazed, fall: part.fall } }).beats;
  warmClips([part.idle, part.walk, 'kneel', ...(part.clips || [])].filter(Boolean));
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
      if (st === 'sleep') a.only('kneel', 2, 5);
      else if (st === 'broken' || st === 'crash') {
        extra = q.wounds > 1 ? dazed.broken : dazed.dazed;
        at = p;
      } else part.act(a, q, out);
    }
    a.wear(q.wounds > 1, a.met, dt);
    a.decor?.userData.wear?.(q);
    a.met = true;
    a.place(q.x, q.y, q.ang, dt);
    const pose = think(a, m, who, q, dt, !!extra || (out.free && st !== 'sleep'), extra, at);
    a.lean = lerp(a.lean, out.lean, dt * 9);
    a.g.position.y = out.y + riseOf(m);
    a.weigh(dt);
    mixInto(m.figure.L, m.figure.hip, a.list, a.rig.hipScale);
    embody(a, m, who, q, dt, pose, a.layers.pose ? a.lean : 0);
    a.g.visible = out.y > -3.3;
    part.after?.(a, q, dt, m);
  };
}
