// Things in the air or on the floor (slabs, keys, coins, hooks, snares) and the one check for temporary stone.
import { clamp, cos, dist, segDist, sin } from './math.js';
import { emit } from './events.js';
import { guardOf } from './registry.js';
import { isHidden, strike } from './combat.js';
import { setPos, settle } from './move.js';
import { noise } from './senses.js';

export const BAR_HALF = 0.25;
export const PILLAR_HALF = 0.35;
const DOOR_PAD = 1.1;
const DOOR_REACH = 2.6;

const side = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
const cross = (a, b, c, d, x1, y1, x2, y2) =>
  side(a, b, c, d, x1, y1) * side(a, b, c, d, x2, y2) < 0 && side(x1, y1, x2, y2, a, b) * side(x1, y1, x2, y2, c, d) < 0;

/** Reset all short-lived things in the room. Called only by clearRoom. */
export function clearThings(g) {
  g.things = [];
}

/** Add one thing to g.things. Plain data only, so snapshots and hashes stay exact. */
export function addThing(g, o) {
  const item = {
    id: g.nextId++,
    z: 0.2,
    ang: 0,
    spin: 0,
    vx: 0,
    vy: 0,
    t: 1,
    full: o.t ?? 1,
    owner: -1,
    post: false,
    ...o,
  };
  g.things.push(item);
  return item;
}

/** Keep at most `max` things of kind `k` belonging to `owner` (posts only when `postsOnly` is true). */
export function trimThings(g, owner, k, max, postsOnly = true) {
  const mine = g.things.filter((o) => o.owner === owner && o.k === k && (!postsOnly || o.post));
  if (mine.length <= max) return;
  const drop = new Set(mine.slice(0, mine.length - max));
  g.things = g.things.filter((o) => !drop.has(o));
}

/** True while a toppled Pillar lies on the floor acting as a stone wall. */
export function isLying(q) {
  if (q.st !== 'rest' && q.st !== 'fire') return false;
  if (q.felled || q.broken > 0 || q.crash > 0 || !(q.reach > 0.6)) return false;
  if (guardOf(q).move !== 'topple') return false;
  return q.st === 'fire' ? q.front > 0 : q.p < 0.6;
}

/** True if (x, y) sits inside a door's threshold line (open or closed). */
export function nearDoor(g, x, y, pad = DOOR_PAD) {
  for (const d of g.doors) {
    const across = d.axis === 'x' ? x - d.x : y - d.y;
    const along = d.axis === 'x' ? y - d.y : x - d.x;
    if (Math.abs(across) < pad && Math.abs(along) < DOOR_REACH) return true;
  }
  return false;
}

/**
 * The one check for temporary stone (barriers, a lying Pillar, landed slabs) shared by blockedBy, pushOut, reach and sight.
 * Point query when x1 === x2 && y1 === y2; segment query otherwise. Allocates nothing on miss.
 */
export function tempStone(g, x1, y1, x2, y2, r = 0, ignore = null) {
  const point = x1 === x2 && y1 === y2;
  const bars = g.bars;
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (point ? segDist(x1, y1, b.x1, b.y1, b.x2, b.y2) < r + BAR_HALF : cross(b.x1, b.y1, b.x2, b.y2, x1, y1, x2, y2))
      return { k: 'bar', x1: b.x1, y1: b.y1, x2: b.x2, y2: b.y2, r: BAR_HALF, ref: b };
  }
  const guards = g.guards;
  for (let i = 0; i < guards.length; i++) {
    const q = guards[i];
    if (q === ignore || (q.st !== 'rest' && q.st !== 'fire') || !isLying(q)) continue;
    const lx = q.x + cos(q.ang) * q.reach;
    const ly = q.y + sin(q.ang) * q.reach;
    if (point ? segDist(x1, y1, q.x, q.y, lx, ly) < r + PILLAR_HALF : cross(q.x, q.y, lx, ly, x1, y1, x2, y2))
      return { k: 'pillar', x1: q.x, y1: q.y, x2: lx, y2: ly, r: PILLAR_HALF, ref: q };
  }
  const things = g.things;
  if (!things || !things.length) return null;
  for (let i = 0; i < things.length; i++) {
    const o = things[i];
    if (!o.post || o === ignore) continue;
    if (point) {
      const lim = r + o.r;
      const dx = o.x - x1;
      const dy = o.y - y1;
      if (dx > lim || dx < -lim || dy > lim || dy < -lim) continue;
      if (dx * dx + dy * dy < lim * lim) return { k: 'slab', x: o.x, y: o.y, r: o.r, ref: o };
    } else if (segDist(o.x, o.y, x1, y1, x2, y2) < o.r * 0.95) {
      return { k: 'slab', x: o.x, y: o.y, r: o.r, ref: o };
    }
  }
  return null;
}

/** One blow shatters a landed slab. */
export function breakSlab(g, slab, ang, by = null) {
  if (!slab.post) return;
  slab.post = false;
  slab.t = 0;
  if (by?.mind) by.mind.fooled ||= 'stone';
  noise(g, 'break', slab.x, slab.y, -2);
  emit(g, 'chip', slab.x, slab.y, { ang });
}

/** Called by strike() so any blow hitting a landed slab shatters it at once. */
export function breakSlabs(g, gapTo, ang, by = null) {
  if (!g.things?.length) return;
  let broke = false;
  for (const o of g.things) {
    if (!o.post) continue;
    if (gapTo(o, o.r) < 0) {
      breakSlab(g, o, ang, by);
      broke = true;
    }
  }
  if (broke) g.things = g.things.filter((o) => o.t > 0);
}

function landSlab(g, o) {
  const [tx, ty] = [o.tx, o.ty];
  noise(g, 'crash', tx, ty, o.owner);
  emit(g, 'land', tx, ty, { type: 'lodestar', id: o.owner, r: o.blast });
  const owner = g.guards.find((q) => q.id === o.owner) || { id: o.owner, mind: {} };
  const gapTo = (b, r) => dist(b.x - tx, b.y - ty) - o.blast - r;
  strike(g, owner, { gapTo, cause: o.cause || 'Crushed by the Bracket', ang: o.ang });
  const stands = g.level.isFloor(tx, ty) && !nearDoor(g, tx, ty);
  if (!stands) {
    emit(g, 'chip', tx, ty, { ang: o.ang });
    return null;
  }
  const post = { ...o, x: tx, y: ty, z: 0.17, spin: 0, vx: 0, vy: 0, arc: 0, post: true, r: o.postR, t: o.postLife, full: o.postLife };
  return post;
}

function settleAround(g, x, y, r) {
  if (dist(g.p.x - x, g.p.y - y) < r + g.p.r + 0.1) settle(g, g.p);
  for (const q of g.guards) {
    if (q.felled || q.still > 0 || isHidden(q)) continue;
    if (dist(q.x - x, q.y - y) < r + q.r + 0.1) settle(g, q);
  }
}

/** Advance every flying and standing thing by dt seconds. */
export function stepThings(g, dt) {
  if (!g.things?.length) return;
  const list = g.things;
  let dirty = false;
  const landed = [];
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    if (o.t <= 0) {
      dirty = true;
      continue;
    }
    const nt = o.t - dt;
    if (o.arc > 0 && !o.post) {
      if (nt <= 0) {
        o.t = 0;
        dirty = true;
        const post = landSlab(g, o);
        if (post) landed.push(post);
      } else {
        const u = clamp(1 - nt / o.dur, 0, 1);
        setPos(o, o.sx + (o.tx - o.sx) * u, o.sy + (o.ty - o.sy) * u);
        o.z = 1.6 * (1 - u) + 0.17 * u + 4 * o.arc * u * (1 - u);
        o.spin += 6 * dt;
        o.t = nt;
      }
      continue;
    }
    if (o.vx || o.vy) {
      const nx = o.x + o.vx * dt;
      const ny = o.y + o.vy * dt;
      if (nt <= 0 || !g.level.isFloor(nx, ny) || tempStone(g, nx, ny, nx, ny, o.r || 0.2)) {
        o.t = 0;
        dirty = true;
      } else {
        setPos(o, nx, ny);
        o.spin += (o.spinV || 0) * dt;
        o.t = nt;
      }
      continue;
    }
    o.t = nt;
    if (nt <= 0) {
      o.post = false;
      dirty = true;
    }
  }
  if (dirty || landed.length) g.things = list.filter((o) => o.t > 0).concat(landed);
  for (const post of landed) {
    if (post.maxSlabs) trimThings(g, post.owner, post.k, post.maxSlabs, true);
    settleAround(g, post.x, post.y, post.r);
  }
}
