// The thief at home: he walks to where the player looks, round the bench, and works there. The same body as in a job (actors/hero).
import { Actor } from '../../actors/actor.js';
import { ACTORS } from '../../actors/index.js';
import { bodyPaint } from '../paint.js';
import { clamp } from '../curves.js';
import { BENCH } from './room.js';
import { lamps } from './paint.js';
const SPEED = 3.3;
const AROUND = { x: 1.95, back: -0.78, front: 1.2 }; // the corners he takes to get round the bench

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** Does the straight way from a to b cross the bench? */
function blocked(a, b) {
  for (let k = 0; k <= 1; k += 0.05) {
    const [x, z] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    if (Math.abs(x) < 1.72 && Math.abs(z - BENCH.z) < 0.78) return true;
  }
  return false;
}
function route(from, to) {
  if (!blocked(from, to)) return [to];
  const corners = [-1, 1].flatMap((k) => [AROUND.back, AROUND.front].map((z) => [k * AROUND.x, z]));
  const long = (list) => list.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - list[i - 1][0], p[1] - list[i - 1][1]) : 0), 0);
  const free = (list) => list.every((p, i) => !i || !blocked(list[i - 1], p));
  const ways = corners.flatMap((a) => [[from, a, to], ...corners.filter((b) => b !== a).map((b) => [from, a, b, to])]).filter(free);
  return (ways.sort((a, b) => long(a) - long(b))[0] || [from, to]).slice(1);
}

export function makeThief(scene) {
  const a = new Actor(ACTORS.hero, bodyPaint);
  scene.add(a.g);
  const p = { x: 0, y: -0.7, ang: 1.2, v: 0, walk: 0, inv: 0, act: null, actT: 9, bag: 0, dead: 0, took: false, alarm: null };
  let way = [];
  let face = 1.2;
  let sees = 0; // seconds his eyes stay wide
  /** The two strongest lamps near him, as one direction. */
  function light() {
    let [sum, dx, dz] = [0.34, 0, 0];
    lamps.uAt.value.forEach((at, i) => {
      const c = lamps.uGlow.value[i];
      const [x, z] = [at.x - p.x, at.z - p.y];
      const far = Math.hypot(x, z, at.y - 0.9);
      const k = Math.max(0, 1 - far / at.w) ** 2 * Math.max(c.r, c.g, c.b);
      sum += k;
      dx += (x / (far + 0.2)) * k;
      dz += (z / (far + 0.2)) * k;
    });
    a.mat.uniforms.uProbe.value.set(Math.min(1.5, sum * 1.3), dx * 1.6, dz * 1.6, 1);
  }
  return {
    p,
    a,
    get still() {
      return !way.length;
    },
    /** stand: [x, z, angle]. at_once: he is there already. via: a point he passes first. */
    go([x, z, ang], at_once, via) {
      face = ang;
      if (at_once) {
        Object.assign(p, { x, y: z, ang });
        way = [];
      } else way = Math.hypot(x - p.x, z - p.y) < 0.05 ? [] : via ? [via, ...route(via, [x, z])] : route([p.x, p.y], [x, z]);
    },
    took() {
      p.took = true;
      sees = 0.8;
    },
    /** How full his bag looks, by the worth of what is in it. */
    carry: (v) => (p.bag = v),
    /** Where things go that he takes. */
    hand: () => ({ x: p.x, y: 0.85, z: p.y }),
    /** mood: 'work' at a lock, 'wait' for a lid, or null. */
    frame(dt, mood) {
      if (way.length) {
        const [x, z] = way[0];
        const far = Math.hypot(x - p.x, z - p.y);
        const last = way.length === 1;
        const speed = Math.min(SPEED, last ? 0.5 + far * 5 : SPEED);
        const by = Math.min(far, speed * dt);
        const to = Math.atan2(z - p.y, x - p.x);
        p.ang += turn(p.ang, to) * (1 - Math.exp(-dt * 12));
        if (far > 1e-4) {
          p.x += ((x - p.x) / far) * by;
          p.y += ((z - p.y) / far) * by;
        }
        p.v = speed;
        p.walk += by;
        if (far - by < 0.02) way.shift();
      } else {
        p.v = 0;
        p.ang += turn(p.ang, face) * (1 - Math.exp(-dt * 9));
      }
      if (mood === 'work') {
        p.actT = p.act ? p.actT + dt : 0;
        p.act = 'cast';
        if (p.actT > 0.34) p.actT = 0.06; // one pull after another
      } else p.act = null;
      sees -= dt;
      p.alarm = mood === 'wait' || sees > 0 ? 'seen' : null;
      if (dt) a.def.pose(a, p, dt, 0);
      p.took = false;
      p.ang = clamp(p.ang, -99, 99);
      light();
    },
  };
}
