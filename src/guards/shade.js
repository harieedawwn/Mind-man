// The Shade: sinks into the floor and bursts out where the hero stood a moment ago.
import { PI, angDiff, atan2, cos, dist, sin } from '../core/math.js';
import { strike } from '../core/combat.js';
import { alarm, gesture } from '../core/mood.js';
import { blockedBy, placeSafe } from '../core/move.js';
import { brain, toHero } from './brain.js';
const tune = { idle: 1.6, lock: 1, commit: 0.7, fire: 0.45, rest: 1.7, radius: 1.75, back: 1.7 };

/** Where the hero was `back` seconds ago, if this guard saw it; else where he believes him to be. The trail is kept by this guard only. */
const past = (g, q) => (q.mind.unseen < tune.back && !q.mind.lured && g.trail[0]) || { x: q.mind.ax, y: q.mind.ay };
function remember(g) {
  const last = g.trail.at(-1);
  if (!last || last.t !== g.t) g.trail.push({ t: g.t, x: g.p.x, y: g.p.y });
  while (g.trail.length > 2 && g.trail[0].t < g.t - tune.back) g.trail.shift();
}

const GONE = 1.5; // seconds to sink and come up elsewhere
const eyed = (g, q) => {
  const { p } = g;
  return dist(q.x - p.x, q.y - p.y) < 10 && Math.abs(angDiff(atan2(q.y - p.y, q.x - p.x), p.ang)) < 0.5;
};
/** A free place behind his back, or beside him. */
function behind(g, q) {
  const { p } = g;
  for (const a of [PI, PI - 0.7, PI + 0.7, PI - 1.4, PI + 1.4]) {
    for (const d of [5, 3.6]) {
      const x = p.x + cos(p.ang + a) * d;
      const y = p.y + sin(p.ang + a) * d;
      if (g.level.roomAt(x, y) === q.room && !blockedBy(g, x, y, q.r + 0.1)) return [x, y];
    }
  }
  return [q.x, q.y];
}

export default brain({
  id: 'shade',
  name: 'The Shade',
  r: 0.5,
  falls: -PI / 2, // over his side, seen from where he faces
  keep: 5,
  pace: 1.6,
  spaced: true,
  tune,
  // Patient and cruel: does not move, waits where you will be, cannot bear to be looked at. Fooled, it screams for everyone.
  temper: {
    pace: { calm: 1, curious: 0.9, hunting: 1.7, furious: 2, shaken: 2 },
    round: [[0, 0]], // prettier-ignore
    dwell: 9,
    glance: 0.25,
    sway: [0, 1],
    patience: 14,
    wait: 2.2,
    tricked: 'furious',
    roles: { lurk: 3, cut: 1.4, press: -0.5 },
  },
  dare(g, q, d) {
    const m = q.mind;
    if (m.unseen > 4 || d > 13) return '';
    if (m.mood === 'furious') return 'it is done waiting';
    if (!eyed(g, q)) return 'he looks the other way';
    return m.waited > 2.5 ? 'he will not turn round' : '';
  },
  tricked(g, q) {
    gesture(q, 'scream', 0.9);
    alarm(g, q.room, q.mind.ax, q.mind.ay, q);
  },
  /** Looked at for too long it sinks away and comes up behind him. */
  idle(g, q, dt) {
    const m = q.mind;
    if (m.gone > 0) {
      const above = m.gone > GONE / 2;
      m.gone -= dt;
      q.v = m.vx = m.vy = 0;
      if (above && m.gone <= GONE / 2) placeSafe(g, q, q.tx, q.ty);
      q.ang = toHero(g, q);
      m.look = q.ang;
      Object.assign(m, { gx: q.x, gy: q.y, plan: 0, hold: 4 });
      return true;
    }
    m.shy = Math.max(0, (m.shy || 0) - dt);
    m.watched = m.sees && eyed(g, q) ? m.watched + dt : Math.max(0, m.watched - dt);
    if (m.watched < 0.8 || m.mood === 'furious' || m.shy > 0) return false;
    const [x, y] = behind(g, q);
    Object.assign(q, { tx: x, ty: y }); // prettier-ignore
    Object.assign(m, { gone: GONE, watched: 0, shy: 5, goalWhy: 'seen, so it is gone' });
    return true;
  },
  /** What the picture shows while it is away: the same sinking as before a blow. */
  disguise({ mind, st }) {
    if (st !== 'idle' || !(mind?.gone > 0)) return null;
    const half = GONE / 2;
    return { st: 'lock', p: mind.gone > half ? (GONE - mind.gone) / half : mind.gone / half };
  },
  hidden: (q) => q.st === 'lock' || q.st === 'commit' || q.mind?.gone > 0,
  watch: remember,
  aimAt(g, q) {
    q.tx = past(g, q).x;
    q.ty = past(g, q).y;
  },
  track(g, q, dt) {
    const k = Math.min(1, dt * 5);
    q.tx += (past(g, q).x - q.tx) * k;
    q.ty += (past(g, q).y - q.ty) * k;
  },
  begin(g, q) {
    const from = toHero(g, q);
    placeSafe(g, q, q.tx, q.ty);
    q.ang = from;
    return { x: q.tx, y: q.ty, r: tune.radius };
  },
  land(g, q) {
    const gapTo = (o, r) => dist(o.x - q.tx, o.y - q.ty) - tune.radius - r;
    const heroAng = atan2(g.p.y - q.ty, g.p.x - q.tx);
    strike(g, q, { gapTo, cause: 'Caught by the Shade', ang: q.ang, heroAng });
  },
  warn: (q, ph) => (ph < 2 ? { k: 'circle', x: q.tx, y: q.ty, r: tune.radius } : null),
});
