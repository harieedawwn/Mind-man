// Hurl: the Bracket tears up a floor slab and throws it in a high arc over walls and friends. Where it lands it stays 9 s as a post.
import { atan2, dist } from '../../core/math.js';
import { addThing } from '../../core/things.js';
import { brain, turn } from '../brain.js';
import lodestar from '../lodestar.js';
const tune = {
  ...lodestar.tune,
  lock: 1.0,
  commit: 0.5,
  fire: 0.7,
  rest: 1.6,
  radius: 1.5,
  range: 11,
  arc: 3.8,
  slabLife: 9,
  slabR: 0.65,
  maxSlabs: 2,
  lead: 0.55,
};
const CAUSE = 'Crushed by the Bracket';

function aimPoint(g, q) {
  const m = q.mind;
  const v = m.sees ? dist(m.mx, m.my) : 0;
  const k = v > 0.5 ? Math.min(tune.lead, 3.2 / v) : 0;
  let tx = m.ax + m.mx * k;
  let ty = m.ay + m.my * k;
  const dx = tx - q.x;
  const dy = ty - q.y;
  const d = dist(dx, dy);
  if (d > tune.range) {
    tx = q.x + (dx / d) * tune.range;
    ty = q.y + (dy / d) * tune.range;
  }
  if (!g.level.isFloor(tx, ty)) [tx, ty] = [m.ax, m.ay];
  return [tx, ty];
}

export default brain({
  ...lodestar,
  id: 'lodestar.plinths',
  name: 'The Bracket',
  move: 'hurl',
  spaced: true,
  keep: 6.5,
  tune,
  dare(g, q, d) {
    const m = q.mind;
    if (m.mood === 'shaken') return m.again && d < tune.range ? 'cover me, I am leaving' : '';
    if (m.unseen > 1 || d > tune.range) return '';
    return m.role === 'shield' ? 'throw over them' : 'tear up the floor';
  },
  aimAt(g, q) {
    const [tx, ty] = aimPoint(g, q);
    q.tx = tx;
    q.ty = ty;
    q.ang = atan2(ty - q.y, tx - q.x);
  },
  track(g, q, dt) {
    const [tx, ty] = aimPoint(g, q);
    const k = Math.min(1, dt * 6);
    q.tx += (tx - q.tx) * k;
    q.ty += (ty - q.ty) * k;
    turn(q, atan2(q.ty - q.y, q.tx - q.x), q.p < 0.8 ? 6 : 2.5, dt);
  },
  begin(g, q) {
    addThing(g, {
      k: 'slab',
      x: q.x,
      y: q.y,
      z: 1.6,
      ang: q.ang,
      spin: 0,
      sx: q.x,
      sy: q.y,
      tx: q.tx,
      ty: q.ty,
      arc: tune.arc,
      t: tune.fire,
      full: tune.fire,
      dur: tune.fire,
      blast: tune.radius,
      postR: tune.slabR,
      postLife: tune.slabLife,
      maxSlabs: tune.maxSlabs,
      post: false,
      owner: q.id,
      cause: CAUSE,
    });
    return { r: tune.radius };
  },
  fire() {},
  warn: (q, ph) => (ph < 2 || q.p < 0.98 ? { k: 'circle', x: q.tx, y: q.ty, r: tune.radius } : null),
});
