// Head and eyes: where he looks and what he feels.
import * as T from 'three';
import { angleTo, clamp, ramp } from '../ease.js';
import { placeOf, setTurn, turned } from '../limb.js';
import { EYES } from './poses.js';
import { RIG } from './rig.js';
import { TUNE } from './tune.js';
const { restQ, id } = RIG;
const p1 = new T.Vector3();
const q1 = new T.Quaternion();
const q2 = new T.Quaternion();

/** The head keeps level and glances toward the camera (which looks north from the south), so the eyes stay readable. */
export function look(a, m, p, pick, dt, dead) {
  const s = m.springs;
  placeOf(a, 'spine_03', p1, q1);
  const chest = q1.multiply(q2.copy(restQ[id.spine_03]).invert());
  const toCamera = angleTo(a.facing, 0);
  const want = dead || !a.layers.look ? 0 : clamp(toCamera * TUNE.glance, -0.5, 0.5) * (1 - ramp(2.2, 2.9, Math.abs(toCamera)));
  const idle = m.still > 1 && !dead ? Math.sin(a.loop * 0.7) * Math.max(0, Math.sin(a.loop * 0.31)) * 0.4 : 0;
  const yaw = m.look.step(want + idle + clamp(a.turn * 0.06, -0.4, 0.4), dt);
  const share = dead ? 0.75 : 0.3;
  const base = new T.Quaternion().slerp(chest, share);
  const tilt = a.layers.look ? TUNE.headTilt : 0;
  setTurn(a, 'neck_01', new T.Quaternion().slerp(chest, 0.65).multiply(restQ[id.neck_01]));
  base.multiply(turned(tilt + s.nod.x, yaw, s.tip.x, q2));
  setTurn(a, 'head', base.multiply(restQ[id.head]));

  m.blink -= dt;
  if (m.blink < 0) m.blink = 2.2 + ((a.loop * 7.3) % 3.1);
  const slow = pick.eyes === 'tired';
  const shut = m.blink < (slow ? 0.5 : 0.13) && pick.eyes !== 'wide' && !pick.r;
  const eyes = EYES[p.eyes || (shut ? 'blink' : pick.eyes)] || EYES.neutral;
  for (const k in m.eyes) m.eyes[k].step(eyes[k], dt, shut && !slow ? 22 : 11);
  for (const [n, k] of [
    ['_l', 1],
    ['_r', -1],
  ]) {
    a.bone['eye' + n].scale.set(Math.max(0.05, m.eyes.wide.x), Math.max(0.05, m.eyes.tall.x), 1);
    const lid = a.bone['lid' + n];
    lid.scale.set(1, Math.max(0.001, m.eyes.lid.x), 1);
    // it turns about its top; sliding it back keeps the cut centred on the eye
    const plane = a.bone['eye' + n].quaternion;
    lid.position.copy(a.rig.lidAt[n]).add(p1.set(-Math.sin(-m.eyes.tilt.x * k) * 0.2 * m.eyes.lid.x, 0, 0).applyQuaternion(plane));
    lid.quaternion.copy(plane).multiply(turned(0, 0, -m.eyes.tilt.x * k, q2));
  }
}
