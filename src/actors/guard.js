// What all guards share when posed: kneeling asleep, staggered, standing, walking. Attacks are in each motion.js.
import { clamp, lerp } from './ease.js';

/** part: { idle, walk?, stride?, act(a, q, out) }. act may change out.y (height), out.lean, and ask for clips. */
export const guardPose = (part) => (a, q, dt) => {
  const { st, p } = q;
  const out = { y: 0, lean: 0 };
  a.loop += dt;
  a.begin();
  if (st === 'sleep') a.want('kneel', 2, 1, 5);
  else if (st === 'broken') {
    const up = clamp((p - 0.82) / 0.18, 0, 1);
    a.want('hit-knockback', 0.17, p < 0.05 ? 1 : 0, 24);
    a.want('tired-kneeling', a.loopT('tired-kneeling', 0.5), p >= 0.05 ? 1 - up : 0, 7);
    a.want(part.idle, a.loopT(part.idle), up, 7);
  } else {
    const moving = clamp(Math.abs(q.v) / 0.9, 0, 1);
    a.want(part.idle, a.loopT(part.idle), 1 - moving, 6);
    if (part.walk) a.want(part.walk, a.strideT(part.walk, q.walk, part.stride), moving, 6);
    part.act(a, q, out);
  }
  a.place(q.x, q.y, q.ang, dt);
  a.g.position.y = out.y;
  a.lean = lerp(a.lean, out.lean, dt * 9);
  a.end(dt);
  if (a.lean && a.layers.pose) {
    a.bone.spine_01.rotateX(a.lean * 0.6);
    a.bone.spine_02.rotateX(a.lean * 0.5);
    a.bone.neck_01.rotateX(-a.lean * 0.5);
  }
  a.g.visible = out.y > -3.3;
  part.after?.(a, q, dt);
};
