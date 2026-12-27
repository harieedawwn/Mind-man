// Plays a character from the start of a take, or into a state, up to a time. Shared by the pictures and the measurements.
import { Actor } from '../../src/actors/actor.js';
import { Player } from '../../src/actors/player.js';
const TICK = 1 / 60;

/** o: { take, t, ang, bag, layers, eyes } for one with takes, { st, p, t, v } for a guard. each(actor, time): called after every frame. */
export function play(def, paint, o, each) {
  const a = new Actor(def, paint);
  a.loop = o.loop ?? 0.4;
  Object.assign(a.layers, o.layers);
  if (def.takes) {
    const take = o.take || 'idle';
    new Player(a, { take, ang: o.ang, bag: o.bag, eyes: o.eyes }).seek(o.t ?? def.takes[take].time, each);
  } else {
    const q = { st: 'idle', p: 0, hurt: 9, id: -1, x: 0, y: 0, tx: 0, ty: 0, ang: o.ang ?? Math.PI / 2, v: 0, walk: 0, ...o.state };
    const time = o.time ?? 1;
    const n = Math.round(time / TICK);
    for (let i = 0; i < 20; i++) def.pose(a, q, TICK, 0);
    const end = Math.round((o.t ?? time) / TICK);
    for (let i = 0; i <= end; i++) {
      if (o.runs) q.p = i / n;
      q.walk += q.v * TICK;
      q.y += q.v * TICK * Math.sin(q.ang);
      q.x += q.v * TICK * Math.cos(q.ang);
      def.pose(a, q, TICK, 0);
      each?.(a, i * TICK, q);
    }
  }
  a.g.updateMatrixWorld(true);
  return a;
}
