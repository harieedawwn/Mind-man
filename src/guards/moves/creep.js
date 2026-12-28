// Creep: the Herm moves only while not looked at. Looked at, he is stone and cannot be hurt. Unseen he rushes silently, then cuts a wide fan.
import { PI, angDiff, atan2, cos, dist, segDist, sin } from '../../core/math.js';
import { emit } from '../../core/events.js';
import { strike } from '../../core/combat.js';
import { atRest } from '../../core/families.js';
import { quarry } from '../../core/lures.js';
import { react } from '../../core/mood.js';
import { believe, isSure, sight } from '../../core/senses.js';
import { brain, stepped, toHero, turn } from '../brain.js';
import shade from '../shade.js';
const tune = {
  ...shade.tune,
  lock: 0.45,
  commit: 0.45,
  fire: 0.3,
  rest: 1.5,
  radius: 2.2,
  wide: (5 * PI) / 6,
  hit: 0.25,
  gaze: PI / 3,
  far: 14,
};
const CAUSE = 'Caught by the Herm';

/** Pure rule: is the hero looking at this guard (within 60 deg each way, 14 m, and unobstructed sight)? */
export function lookedAt(g, q) {
  const dx = q.x - g.p.x;
  const dy = q.y - g.p.y;
  const d = dist(dx, dy);
  if (d >= tune.far) return false;
  if (d > 0.2 && Math.abs(angDiff(atan2(dy, dx), g.p.ang)) > tune.gaze) return false;
  return sight(g, g.p.x, g.p.y, q.x, q.y);
}

export default brain({
  ...shade,
  id: 'shade.plinths',
  name: 'The Herm',
  move: 'creep',
  keep: 1.6,
  pace: 4.6,
  spaced: true,
  tune,
  temper: {
    ...shade.temper,
    pace: { calm: 1.5, curious: 2.5, hunting: 4.6, furious: 4.6, shaken: 4.6 },
    roles: { press: 3, flank: 1.5, cut: 1 },
  },
  watch: undefined,
  hidden: () => false,
  impervious: (g, q) => q.st === 'idle' && !(q.broken > 0) && !(q.crash > 0) && lookedAt(g, q),
  disguise(q) {
    if (!q.stone || q.st !== 'idle' || q.broken > 0 || q.crash > 0) return null;
    return { stance: atRest(q) ? 'rest' : 'still', look: q.ang, v: 0, mood: 'calm' };
  },
  idle(g, q, dt) {
    const m = q.mind;
    if (q.room === g.room && !isSure(m) && !m.homeward && !m.due && !atRest(q)) {
      const target = quarry(g, q);
      if (target.x < 1e5) react(g, q, { kind: 'spot', by: 'sight', x: target.x, y: target.y });
    }
    if (lookedAt(g, q)) {
      q.stone = true;
      q.v = m.vx = m.vy = 0;
      m.going = false;
      const overlap = g.guards.find((o) => o !== q && !o.felled && dist(o.x - q.x, o.y - q.y) < 0.35);
      if (overlap) {
        let ox = q.x - overlap.x;
        const oy = q.y - overlap.y;
        if (Math.abs(ox) + Math.abs(oy) < 0.01) ox = q.id < overlap.id ? 0.01 : -0.01;
        const d = dist(ox, oy);
        stepped(g, q, (ox / d) * 2 * dt, (oy / d) * 2 * dt);
      }
      m.plan -= dt;
      if (m.plan <= 0) {
        m.plan = 0.4;
        q.time = q.time > 0 ? 0 : tune.idle + g.t * 0.001; // heartbeat while frozen so watchers know his mind is alive
      }
      return true;
    }
    if (q.room === g.room && !isSure(m) && !m.homeward && !m.due) {
      const target = quarry(g, q);
      if (target.x < 1e5) react(g, q, { kind: 'spot', by: 'sight', x: target.x, y: target.y });
    }
    if (q.stone) {
      q.stone = false;
      if (isSure(m)) emit(g, 'wake', q.x, q.y, { type: q.type, id: q.id, stir: true });
      Object.assign(m, { plan: 0, beat: '', beatT: 0 });
    }
    if (q.room === g.room && isSure(m)) {
      const target = quarry(g, q);
      if (target.x < 1e5) {
        believe(m, target.x, target.y);
        m.sees = true;
        m.unseen = 0;
      }
    }
    return false;
  },
  dare(g, q, d) {
    if (lookedAt(g, q) || d > tune.radius + 0.15) return '';
    return sight(g, q.x, q.y, q.mind.ax, q.mind.ay) ? 'in reach while he looks away' : '';
  },
  aimAt(g, q) {
    q.stone = false;
    q.ang = toHero(g, q);
  },
  track(g, q, dt) {
    turn(q, toHero(g, q), 7, dt);
  },
  begin(_, q) {
    q.front = 0;
    return { r: tune.radius, wide: tune.wide };
  },
  fire(g, q) {
    if (q.front >= 1 || q.p < tune.hit) return;
    q.front = 1;
    const half = tune.wide / 2;
    const gapTo = (o, r) => {
      const dx = o.x - q.x;
      const dy = o.y - q.y;
      const d = dist(dx, dy);
      if (d > 0.3 && !sight(g, q.x, q.y, o.x, o.y)) return 9;
      const diff = angDiff(atan2(dy, dx), q.ang);
      if (Math.abs(diff) <= half) return d - tune.radius - r;
      const edge = q.ang + (diff >= 0 ? half : -half);
      return segDist(o.x, o.y, q.x, q.y, q.x + cos(edge) * tune.radius, q.y + sin(edge) * tune.radius) - r;
    };
    strike(g, q, { gapTo, cause: CAUSE, ang: q.ang });
  },
  land: undefined,
  warn: (q, ph) => (ph < 2 || q.front < 1 ? { k: 'fan', x: q.x, y: q.y, ang: q.ang, r: tune.radius, wide: tune.wide } : null),
});
