// The Headsman: a blow that runs along the floor through everything in its lane.
import { cos, dist, sin } from '../core/math.js';
import { reach, strike } from '../core/combat.js';
import { noise, sight } from '../core/senses.js';
import { ahead, brain, turn } from './brain.js';
const tune = { idle: 2, lock: 1.25, commit: 0.6, fire: 0.6, rest: 1.7, width: 1.15, length: 13, speed: 30, windup: 0.1, lead: 1.25 };

export default brain({
  id: 'headsman',
  name: 'The Headsman',
  r: 0.55,
  keep: 6,
  pace: 1.5,
  spaced: true,
  ground: true, // his blow runs along the floor
  tune,
  // Cold and proud: exact steps, never a run. He would rather wait than miss.
  temper: {
    pace: { calm: 0.9, curious: 1.1, hunting: 1.6, furious: 1.9, shaken: 1.6 },
    round: [[0, 0], [0, 3], [0, 0], [3, 0]], // prettier-ignore
    dwell: 3,
    glance: 0.7,
    sway: [0, 1],
    patience: 9,
    wait: 3,
    corner: true,
    hasty: true,
    tricked: 'furious',
    roles: { press: 2, cut: 1.2, guard: 1 },
    lock: { furious: 0.75 },
  },
  dare(g, q, d) {
    const m = q.mind;
    if (d > 11.5 || m.unseen > 0.5) return '';
    const clean = sight(g, q.x, q.y, m.ax, m.ay, true);
    if (m.waited > (clean ? 3 : 7)) return 'waited long enough';
    if (d < 1.2 || !clean) return '';
    return d < q.r + 7.5 && m.waited > 0.4 ? 'the line is clean' : '';
  },
  track(g, q, dt) {
    turn(q, ahead(g, q, tune.lead), q.p < 0.8 ? 6 : 2.5, dt);
    q.reach = reach(g, q.x, q.y, q.ang, tune.length, tune.width);
  },
  begin(g, q) {
    q.front = 0.6;
    return { len: q.reach, w: tune.width, v: tune.speed };
  },
  /** Stone raised after the aim is fixed still stops the blow. */
  hold(g, q) {
    q.reach = Math.min(q.reach, reach(g, q.x, q.y, q.ang, tune.length, tune.width));
  },
  /** The strike travels: only what its front passes in this slice of time is hit. */
  fire(g, q, dt) {
    if (q.p * tune.fire < tune.windup) return;
    this.hold(g, q);
    const from = q.front;
    q.front = Math.min(q.reach, q.front + tune.speed * dt);
    if (q.front <= from) return;
    const m = q.mind;
    if (q.front === q.reach && !q.hit && !m.fooled && q.reach < tune.length && q.reach < dist(m.ax - q.x, m.ay - q.y) - 1) {
      m.fooled = 'stone';
      noise(g, 'crash', q.x + cos(q.ang) * q.reach, q.y + sin(q.ang) * q.reach, q.id);
    }
    const c = cos(q.ang);
    const s = sin(q.ang);
    const gapTo = (o, r) => {
      const along = (o.x - q.x) * c + (o.y - q.y) * s;
      const side = Math.abs((o.y - q.y) * c - (o.x - q.x) * s);
      return along > from - r - 0.2 && along < q.front + r + 0.2 ? side - tune.width / 2 - r : 9;
    };
    strike(g, q, { gapTo, cause: 'Cut down by the Headsman', ang: q.ang });
  },
  warn: (q, ph) => (ph < 2 ? { k: 'lane', x: q.x, y: q.y, ang: q.ang, len: q.reach, w: tune.width } : null),
});
