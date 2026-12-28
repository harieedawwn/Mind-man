// The Warden: the first thief who stayed. He wants the bag. He throws a blow along the floor that can be thrown back, sweeps whoever
// comes close, and answers the last tool used against him with the same tool, once: the same trick
// does not work twice in a row. When and how he comes: core/entrance.js.
import { PI, angDiff, approach, atan2, cos, dist, segDist, sin } from '../core/math.js';
import { breakGuard, breakSeal, graze, hurt, isHidden, reach } from '../core/combat.js';
import { spill } from '../core/chests.js';
import { emit } from '../core/events.js';
import { strikeDecoys } from '../core/lures.js';
import { gesture, setMood } from '../core/mood.js';
import { blockedBy, placeSafe } from '../core/move.js';
import { isSure, sight } from '../core/senses.js';
import { TUNE } from '../content/tuning.js';
import { ahead, brain, toHero, turn } from './brain.js';
const tune = {
  idle: 1.3,
  lock: 0.85,
  commit: 0.55,
  fire: 2,
  rest: 1.5,
  width: 1.5,
  length: 16,
  speed: 14, // of the blow along the floor
  back: 1.15, // thrown back it is a little faster
  windup: 0.1,
  lead: 0.7,
  near: 3.2, // closer than this he sweeps
  radius: 2.9,
  swept: 0.35, // seconds a sweep takes
  enough: 0.34, // share of the bag that contents him
};
const CAUSE = 'Struck down by the Warden';

/* ---------- the tool he saw last ---------- */
/** What he does with a tool he has learnt. at: when. A tool without an entry only makes him nod: the last one stays in his mind. */
const COPIES = {
  /** Trades places before he aims. */
  swap: {
    at: 'lock',
    use(g, q) {
      const { p } = g;
      const [x, y, x2, y2] = [q.x, q.y, p.x, p.y];
      placeSafe(g, p, x, y);
      placeSafe(g, q, x2, y2);
      p.inv = Math.max(p.inv, TUNE.safeAfterJump);
      q.ang = atan2(p.y - q.y, p.x - q.x);
      Object.assign(q.mind, { ax: p.x, ay: p.y, mx: 0, my: 0, look: q.ang });
      return { x2, y2 };
    },
  },
  /** Leaves a mark, comes close to strike, and is back at it while others would stand open. */
  anchor: {
    at: 'lock',
    use(g, q) {
      const { p } = g;
      const [x, y] = [q.x, q.y];
      const a = atan2(y - p.y, x - p.x);
      const spot = [0, 0.6, -0.6, 1.2, -1.2].map((by) => [p.x + cos(a + by) * 2.6, p.y + sin(a + by) * 2.6]);
      const to = spot.find((s) => !blockedBy(g, ...s, q.r) && g.level.roomAt(...s) === q.room);
      if (!to) return null;
      q.mark = { x, y };
      placeSafe(g, q, ...to);
      return { x2: q.x, y2: q.y };
    },
  },
  /** Raises stone in front of himself when his own blow comes back. */
  barrier: {
    at: 'back',
    use(g, q) {
      const a = q.throwAng;
      const [x, y] = [q.x + cos(a) * 1.3, q.y + sin(a) * 1.3];
      const [nx, ny] = [-sin(a) * 1.5, cos(a) * 1.5];
      g.bars.push({ x1: x + nx, y1: y + ny, x2: x - nx, y2: y - ny, life: 1.6, full: 1.6 });
      return { x2: x, y2: y };
    },
  },
};
function copy(g, q, at) {
  const own = COPIES[q.knows];
  if (own?.at !== at) return false;
  const tool = q.knows;
  const { x, y } = q;
  const done = own.use(g, q);
  if (!done) return false;
  q.knows = '';
  emit(g, 'copy', x, y, { tool, ang: q.ang, ...done });
  return true;
}
/** Sees which tool is used while he hunts: its button cools. He has it once the blow it was meant for is over. */
function learn(g, q) {
  const was = q.cds || {};
  for (const id in g.cd) if (g.cd[id] > (was[id] || 0) + 0.3 && q.room === g.room && isSure(q.mind) && COPIES[id]) q.learning = id;
  q.cds = { ...g.cd };
  if (!q.learning || q.st === 'lock' || q.st === 'commit' || q.st === 'fire') return;
  q.knows = q.learning;
  q.learning = '';
}

/* ---------- the blow ---------- */
/** Everyone the blow passes in this slice. mine: it is still his, so it can hurt the hero; thrown back it hurts whoever is there, him too. */
function hits(g, q, gapTo, ang, { mine, self }) {
  if (mine) strikeDecoys(g, q, gapTo);
  if (mine && !q.hit) {
    const d = gapTo(g.p, TUNE.radius * 0.6);
    if (d < 0) {
      q.hit = true;
      const armour = g.armor;
      hurt(g, CAUSE, ang);
      if (g.armor < armour && g.state === 'play') spill(g, ang);
    } else if (d < 0.75 && !q.grazed) {
      q.grazed = true;
      graze(g);
    }
  }
  for (const s of g.seals) if (s.hp > 0 && gapTo(s, s.r) < 0) breakSeal(g, s, ang, q);
  for (const o of g.guards) if (o !== q && !o.felled && !isHidden(o) && gapTo(o, o.r * 0.5) < 0) breakGuard(g, o, ang, q);
  if (!self || gapTo(q, q.r * 0.5) >= 0) return false;
  breakGuard(g, q, ang);
  return true;
}
const between = (q, from, to) => {
  const [c, s] = [cos(q.throwAng), sin(q.throwAng)];
  return (o, r) => {
    const along = (o.x - q.ox) * c + (o.y - q.oy) * s;
    const side = Math.abs((o.y - q.oy) * c - (o.x - q.ox) * s);
    return along > from - r - 0.15 && along < to + r + 0.15 ? side - tune.width / 2 - r : 9;
  };
};
const endOf = (q) => [q.ox + cos(q.throwAng) * q.reach, q.oy + sin(q.throwAng) * q.reach];
const stoneAt = (g, x, y) => g.bars.some((b) => segDist(x, y, b.x1, b.y1, b.x2, b.y2) < 0.55);
function outward(g, q, dt) {
  q.reach = Math.min(q.reach, reach(g, q.ox, q.oy, q.throwAng, tune.length, tune.width));
  const from = Math.min(q.front, q.reach);
  q.front = Math.min(q.reach, q.front + tune.speed * dt);
  const moved = dist(q.x - q.ox, q.y - q.oy) > 0.8; // somebody put him in front of his own blow
  if (hits(g, q, between(q, from, q.front), q.throwAng, { mine: true, self: moved })) return;
  if (q.front < q.reach) return;
  const [x, y] = endOf(q);
  if (!stoneAt(g, x, y)) {
    q.time = 0;
    return;
  }
  q.back = true;
  emit(g, 'return', x, y, { ang: q.throwAng + PI });
}
function homeward(g, q, dt) {
  const from = q.front;
  q.front -= tune.speed * tune.back * dt;
  if (q.front < 2.6 && from >= 2.6 && dist(q.x - q.ox, q.y - q.oy) < 0.8) copy(g, q, 'back');
  const [x, y] = [q.ox + cos(q.throwAng) * q.front, q.oy + sin(q.throwAng) * q.front];
  if (q.front < 2.2 && stoneAt(g, x, y)) {
    q.time = 0; // his own stone took it
    return;
  }
  if (hits(g, q, between(q, q.front, from), q.throwAng + PI, { mine: false, self: true })) return;
  if (q.front < -1.5 || !g.level.isFloor(x, y)) q.time = 0;
}
function sweep(g, q) {
  if (q.swept) return;
  q.swept = true;
  const gapTo = (o, r) => dist(o.x - q.ox, o.y - q.oy) - tune.radius - r;
  const away = atan2(g.p.y - q.oy, g.p.x - q.ox);
  hits(g, q, gapTo, away, { mine: true, self: dist(q.x - q.ox, q.y - q.oy) > 0.8 });
}
/** Where the blow was fixed. It stays there, whatever is done to him. */
function fix(q) {
  if (q.fixed) return;
  Object.assign(q, { fixed: true, ox: q.x, oy: q.y, throwAng: q.ang });
}

/* ---------- what fell off the hero's back ---------- */
const inRoom = (g, q) => g.loot.find((c) => c.loose && g.level.roomAt(c.x, c.y) === q.room);
function claim(g, q) {
  const c = inRoom(g, q);
  if (!c || q.paid || c.free > g.t || dist(c.x - q.x, c.y - q.y) > q.r + 0.55) return false;
  g.loot = g.loot.filter((o) => o !== c);
  q.took = [...(q.took || []), { kind: c.kind, v: c.v, seed: c.seed }];
  emit(g, 'claim', c.x, c.y, { v: c.v, id: q.id });
  gesture(q, 'claim', 1);
  if (q.took.reduce((n, o) => n + o.v, 0) < (g.hunt.price || 0) * tune.enough) return true;
  q.paid = true; // he has what he came for
  Object.assign(q, { hx: q.x, hy: q.y });
  Object.assign(q.mind, { sees: false, trick: 0, due: null, spots: [] });
  setMood(g, q, 'calm', 'paid');
  return true;
}

/** Every other throw is followed by a second one, and once he has stopped holding back every one is. */
function twice(q) {
  q.second = !q.second && (q.mind.mood === 'furious' || (q.throws = (q.throws || 0) + 1) % 2 === 0);
  q.mind.again = q.second;
}

export default brain({
  id: 'warden',
  name: 'The Warden',
  r: 0.75,
  keep: 5.5,
  pace: 3,
  spaced: true,
  ground: true,
  window: 45, // seconds a stagger is remembered: only borrowed blows hurt him, and they are rare
  tune,
  // He was the best of them. Follows without running, wastes nothing, and nods to whoever makes a fool of him.
  temper: {
    pace: { calm: 1.2, curious: 2, hunting: 3.5, furious: 3.75, shaken: 3 },
    round: [[0, 0]], // prettier-ignore
    dwell: 9,
    glance: 0.4,
    sway: [0.35, 2.4],
    patience: 14,
    wait: 0.4,
    hasty: true,
    tricked: 'furious',
    hurt: 'furious',
    roles: { press: 4 },
    eager: { furious: 1.9 },
    lock: { furious: 0.7 },
  },
  claims: (g, q) => !q.paid && inRoom(g, q),
  dare(g, q, d) {
    const m = q.mind;
    if (m.unseen > 0.6 || d > 13) return '';
    if (d < tune.near) return 'too close';
    if (!sight(g, q.x, q.y, m.ax, m.ay, true)) return '';
    return d < 9 || m.waited > 1.2 ? 'give it back' : '';
  },
  tricked(g, q, why) {
    q.mind.again = false; // first the nod, then the blow
    if (why !== 'air') gesture(q, 'salute', 1.1);
  },
  idle(g, q) {
    return claim(g, q);
  },
  aimAt(g, q) {
    q.mark = null;
    copy(g, q, 'lock');
    q.close = dist(g.p.x - q.x, g.p.y - q.y) < tune.near && q.mind.sees;
    Object.assign(q, { fixed: false, back: false, swept: false, grazed: false, front: 0 });
  },
  track(g, q, dt) {
    if (q.close) return turn(q, toHero(g, q), 6, dt);
    turn(q, ahead(g, q, tune.lead), q.p < 0.8 ? 7 : 3, dt);
    q.reach = reach(g, q.x, q.y, q.ang, tune.length, tune.width);
  },
  hold(g, q) {
    fix(q);
    if (!q.close) q.reach = Math.min(q.reach, reach(g, q.ox, q.oy, q.throwAng, tune.length, tune.width));
  },
  begin(g, q) {
    fix(q);
    q.front = 0.7;
    if (q.close) return { x: q.ox, y: q.oy, r: tune.radius };
    twice(q);
    return { x: q.ox, y: q.oy, ang: q.throwAng, len: q.reach, w: tune.width, v: tune.speed };
  },
  fire(g, q, dt) {
    const t = q.p * tune.fire;
    if (t < tune.windup) return;
    if (q.close) {
      sweep(g, q);
      if (t > tune.swept) q.time = 0;
    } else if (q.back) homeward(g, q, dt);
    else outward(g, q, dt);
  },
  watch(g, dt) {
    for (const q of g.guards) {
      if (q.type !== 'warden' || !q.mind || q.felled) continue;
      learn(g, q);
      if (q.mark && q.st === 'rest' && !(q.broken > 0)) {
        const { x, y } = q;
        placeSafe(g, q, q.mark.x, q.mark.y);
        q.mark = null;
        emit(g, 'copy', x, y, { tool: 'anchor', ang: q.ang, x2: q.x, y2: q.y });
      }
      if (q.broken > 0) q.mark = null;
      if (q.st === 'idle' && q.paid) q.ang += angDiff(q.mind.look, q.ang) * approach(2, dt);
    }
  },
  /** For the picture: where his blow is now. */
  blow(q) {
    if (q.st !== 'fire' || q.close || q.p * tune.fire < tune.windup || q.broken > 0) return null;
    const [c, s] = [cos(q.throwAng), sin(q.throwAng)];
    return { x: q.ox + c * q.front, y: q.oy + s * q.front, ang: q.throwAng, w: tune.width, back: q.back };
  },
  warn(q, ph) {
    if (ph > 1) return null;
    const [x, y, ang] = q.fixed && ph ? [q.ox, q.oy, q.throwAng] : [q.x, q.y, q.ang];
    return q.close ? { k: 'circle', x, y, r: tune.radius } : { k: 'lane', x, y, ang, len: q.reach, w: tune.width };
  },
});
