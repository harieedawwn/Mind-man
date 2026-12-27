// Plays a character from the start of a take, or into a state, up to a time. Shared by the pictures and the measurements.
import { Actor } from '../../src/actors/actor.js';
import { Player } from '../../src/actors/player.js';
const TICK = 1 / 60;

/** o: { take, t, ang, bag, layers, eyes } for one with takes, { state: { st, v, mood, stance... }, t } for a guard, who comes from the state `from`; state.runs: p goes 0 to 1 in this many seconds;
 *  state.sweep: [speed, angle], he looks from side to side as the rules make him do in a search. each(actor, time): called after every frame. */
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
    const own = { ...q };
    if (o.from) Object.assign(q, { wounds: 0 }, o.from);
    for (let i = 0; i < (o.from ? 60 : 20); i++) def.pose(a, q, TICK, 0);
    Object.assign(q, own);
    const end = Math.round((o.t ?? time) / TICK);
    for (let i = 0; i <= end; i++) {
      if (o.runs) q.p = i / n;
      if (q.runs) q.p = Math.min(1, (i * TICK) / q.runs);
      if (q.sweep) q.look = q.ang + Math.sin(i * TICK * q.sweep[0]) * q.sweep[1];
      q.walk += q.v * TICK;
      const v = o.stay ? q.v * Math.min(1, i / 15) : q.v; // in a film he sets off gently
      q.y += v * TICK * Math.sin(q.ang);
      q.x += v * TICK * Math.cos(q.ang);
      def.pose(a, q, TICK, 0);
      each?.(a, i * TICK, q);
    }
  }
  a.g.updateMatrixWorld(true);
  return a;
}
