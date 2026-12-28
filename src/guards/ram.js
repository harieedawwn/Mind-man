// The Ram: a charge that ends in the first solid thing. Slow to start, then unstoppable.
import { PI, atan2, cos, dist, pow16, sin } from '../core/math.js';
import { emit } from '../core/events.js';
import { TUNE } from '../content/tuning.js';
import { breakGuard, breakSeal, graze, hurt, isHidden, reach } from '../core/combat.js';
import { struck } from '../core/director.js';
import { breakColumn } from '../core/columns.js';
import { gesture, judge } from '../core/mood.js';
import { noise, sight } from '../core/senses.js';
import { breakSlab, tempStone } from '../core/things.js';
import { ahead, brain, stepped, turn } from './brain.js';
const tune = {
  idle: 1.7,
  lock: 1.15,
  commit: 0.55,
  fire: 4,
  rest: 1.3,
  width: 1.5,
  speed: 13.5,
  ramp: 0.42,
  crash: 2.3,
  stride: 1.6,
  lead: 0.5,
};

function crash(g, q) {
  if (q.felled || q.broken > 0) return; // the friend he ran into was tied to him: he is down already
  q.st = 'rest';
  q.time = 0.5;
  q.crash = tune.crash;
  q.hurt = 0;
  q.v = 0;
  judge(g, q);
  struck(g, q);
  q.mind.ready = tune.idle * 0.5;
  noise(g, 'crash', q.x, q.y, q.id);
  emit(g, 'crash', q.x + cos(q.ang) * q.r, q.y + sin(q.ang) * q.r, { ang: q.ang });
}
/** Whoever stands in the way is run over. A near miss only counts once he is past. */
function touchHero(g, q) {
  if (q.hit) return;
  const dx = g.p.x - q.x;
  const dy = g.p.y - q.y;
  const d = dist(dx, dy);
  q.near = Math.min(q.near, d);
  if (d < q.r + TUNE.radius * 0.7) {
    hurt(g, 'Run over by the Ram', q.ang);
    q.hit = true;
  } else if (q.near < q.r + TUNE.radius + 0.6 && dx * cos(q.ang) + dy * sin(q.ang) < 0 && !q.grazed) {
    graze(g);
    q.grazed = true;
  }
}

export default brain({
  id: 'ram',
  name: 'The Ram',
  r: 0.75,
  falls: PI / 2, // over his side, seen from where he faces
  keep: 7,
  pace: 1.4,
  spaced: true,
  ground: true, // he runs, so a hole stops him
  steers: true,
  tune,
  // Short fuse: cannot stand still, goes straight at things, forgets quickly. Made a fool of, he charges again at once, blind.
  temper: {
    pace: { calm: 1.9, curious: 2.6, hunting: 2.4, furious: 3.2, shaken: 2.4 },
    round: [[0, 0], [2.5, 0], [-2.5, 0]], // prettier-ignore
    dwell: 0.7,
    glance: 2.4,
    sway: [0.45, 0.9],
    bluff: true,
    patience: 5,
    wait: 1.2,
    hasty: true,
    tricked: 'furious',
    friend: 'furious',
    roles: { press: 1.8, drive: 1.6, cut: 0.8, flank: 1 },
    eager: { hunting: 1.25, furious: 2 },
    lock: { furious: 0.65 },
  },
  dare(g, q, d) {
    const m = q.mind;
    if (m.unseen > (m.mood === 'furious' ? 4 : 0.3)) return '';
    const pull = g.guards.find((o) => o.type === 'lodestar' && o.st === 'fire' && o.room === q.room);
    if (pull) return 'the ring holds him for me';
    if (d < 2.2 && m.waited < 1.5) return '';
    if (m.waited < 6 && !sight(g, q.x, q.y, m.ax, m.ay, true)) return ''; // a hole lies in between: he goes round
    return m.mood === 'furious' ? 'enough of this' : 'he is in front of me';
  },
  tricked(g, q) {
    gesture(q, 'stamp', 0.6);
  },
  aimAt(g, q) {
    q.blind = q.mind.again;
    q.tx = q.mind.ax;
    q.ty = q.mind.ay;
  },
  track(g, q, dt) {
    turn(q, q.blind ? atan2(q.ty - q.y, q.tx - q.x) : ahead(g, q, tune.lead), q.p < 0.8 ? 6 : 2.5, dt);
    q.reach = reach(g, q.x, q.y, q.ang, 30, tune.width);
  },
  begin(g, q) {
    q.v = 0;
    q.near = 9;
    q.grazed = false;
  },
  fire(g, q, dt) {
    const t = q.p * tune.fire;
    q.v = tune.speed * Math.min(1, pow16(Math.max(0, t / tune.ramp)) + 0.08);
    const before = q.walk;
    const hit = stepped(g, q, cos(q.ang) * q.v * dt, sin(q.ang) * q.v * dt);
    q.walk += q.v * dt;
    if (Math.floor(before / tune.stride) !== Math.floor(q.walk / tune.stride)) emit(g, 'hoof', q.x, q.y, { ang: q.ang });
    touchHero(g, q);
    for (const o of g.guards) {
      if (o === q || o.felled || isHidden(o) || dist(o.x - q.x, o.y - q.y) >= o.r + q.r) continue;
      breakGuard(g, o, q.ang, q);
      return crash(g, q);
    }
    for (const s of g.seals) {
      if (s.hp <= 0 || dist(s.x - q.x, s.y - q.y) >= s.r + q.r + 0.12) continue;
      breakSeal(g, s, q.ang, q);
      return crash(g, q);
    }
    if (hit === 'bar') {
      const stone = tempStone(g, q.x, q.y, q.x, q.y, q.r + 0.25, q);
      if (stone?.k === 'pillar') breakGuard(g, stone.ref, q.ang, q);
      else if (stone?.k === 'slab') breakSlab(g, stone.ref, q.ang, q);
    }
    if (hit === 'post' || hit === 'bar') q.mind.fooled ||= 'stone';
    if (hit === 'post') breakColumn(g, q.x, q.y, q.r, q.ang);
    if (hit || q.time <= 0) crash(g, q);
  },
  warn: (q, ph) => (ph < 2 ? { k: 'lane', x: q.x, y: q.y, ang: q.ang, len: q.reach, w: tune.width } : null),
});
