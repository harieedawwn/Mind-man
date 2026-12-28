// What a guard sees and hears, and what he therefore believes. Nothing else in the rules may tell him where the hero is.
// Noises are read from the state, not from g.ev, because whoever listens to events empties that list at any time.
import { TUNE } from '../content/tuning.js';
import { TOOLS } from './registry.js';
import { quarry } from './lures.js';
import { angDiff, atan2, dist, segDist } from './math.js';
import { heardAt } from './worn.js';
import { alert, rattle } from './threat.js';
import { tempStone } from './things.js';
const LOUD = { step: 5, tool: 7, chest: 11, crash: 14, seal: 12, break: 11 }; // metres in the open
const THROUGH = 0.7; // how much of that is left behind a wall
const HERO = -1;
const KEEN = 1.6; // thieves hear a bag from further off
const KEEP = 0.5; // seconds a noise hangs in the air
const DOOR_OPEN = 0.7;
const DOOR_REACH = 2.5;
/** Half angle of the cone and its length, by mood. */
export const CONE = {
  calm: [0.95, 15],
  curious: [1.15, 17],
  hunting: [1.5, 20],
  furious: [1.5, 20],
  shaken: [1.5, 20],
};
const JUMP = 0.8; // metres in one slice: further than anybody walks
const BLINK = 0.03; // seconds between two looks
export const FEEL = 1.9; // closer than this he notices without looking

const side = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
const cross = (a, b, c, d, x1, y1, x2, y2) =>
  side(a, b, c, d, x1, y1) * side(a, b, c, d, x2, y2) < 0 && side(x1, y1, x2, y2, a, b) * side(x1, y1, x2, y2, c, d) < 0;

/** Is there nothing solid between two points? Walls, columns, seals, closed doors and temporary stone hide; a hole does not, unless he wants to walk. */
export function sight(g, x1, y1, x2, y2, onFoot = false) {
  const { isFloor, isHole } = g.level;
  for (const o of g.columns) if (o.hp > 0 && segDist(o.x, o.y, x1, y1, x2, y2) < o.r * 0.95) return false;
  for (const s of g.seals) if (s.hp > 0 && segDist(s.x, s.y, x1, y1, x2, y2) < s.r * 0.9) return false;
  if (tempStone(g, x1, y1, x2, y2)) return false;
  for (const d of g.doors) {
    if (d.lift >= DOOR_OPEN) continue;
    const [ex, ey] = d.axis === 'x' ? [0, DOOR_REACH] : [DOOR_REACH, 0];
    if (cross(d.x - ex, d.y - ey, d.x + ex, d.y + ey, x1, y1, x2, y2)) return false;
  }
  const n = Math.ceil(dist(x2 - x1, y2 - y1) / 0.3);
  for (let i = 1; i < n; i++) {
    const x = x1 + ((x2 - x1) * i) / n;
    const y = y1 + ((y2 - y1) * i) / n;
    if (!isFloor(x, y) && (onFoot || !isHole(x, y))) return false;
  }
  return true;
}

const MEET = 13; // metres
/** Are he and the hero in the same fight: in one room, or one of them in a corridor and near. A corridor is no room, and nobody is safe in it. */
export const meets = (g, q) => q.room === g.room || ((g.room < 0 || g.level.roomAt(q.x, q.y) < 0) && dist(q.x - g.p.x, q.y - g.p.y) < MEET);
/** The same, and out of a corridor he must see him: no blow through a corner. */
export const faces = (g, q) => meets(g, q) && (q.room === g.room || sight(g, q.x, q.y, g.p.x, g.p.y));

/** Everything the guards share: noises in the air, who reacted last, who plays which part (director.js). */
export function wits(g) {
  if (!g.wits) g.wits = { t: -1, seq: 0, noises: [], bag: g.bag, walk: g.p.walk, anchor: false, react: -9, roles: 0, pressure: 0, rest: 0 };
  return g.wits;
}
/** by: the id of the guard who made it, -1 for the hero, -2 for stone. */
export function noise(g, kind, x, y, by = HERO, strength = 1) {
  const w = wits(g);
  w.noises.push({ n: ++w.seq, t: g.t, kind, x, y, by, loud: LOUD[kind] * strength });
}
/** A noise of his own, where and how loud his gear lets it be heard. */
function loud(g, kind, strength = 1) {
  const [x, y, share] = heardAt(g, kind);
  noise(g, kind, x, y, HERO, strength * share);
}
/** What the hero did in this slice of time that can be heard. Once per slice. */
export function gather(g, dt) {
  const w = wits(g);
  const { p } = g;
  if (w.noises.length) w.noises = w.noises.filter((n) => g.t - n.t < KEEP);
  if (Math.floor(w.walk / TUNE.stepLength) !== Math.floor(p.walk / TUNE.stepLength))
    loud(g, 'step', (dist(p.vx, p.vy) / TUNE.speed) * rattle(g));
  if ((p.act === 'cast' || p.act === 'plant') && p.actT <= dt * 1.01) loud(g, 'tool');
  if (w.anchor && !g.anchor && g.cd.anchor > (TOOLS.anchor?.cd ?? 0) * 0.8) loud(g, 'tool');
  if (g.bag > w.bag) loud(g, 'chest');
  w.walk = p.walk;
  w.anchor = !!g.anchor;
  w.bag = g.bag;
}

export const isSure = (m) => m.mood === 'hunting' || m.mood === 'furious' || m.mood === 'shaken';
/** Remember a place. It is all he acts on. */
export function believe(m, x, y) {
  m.ax = x;
  m.ay = y;
}

/** One slice of seeing and hearing. Returns null, or what he should react to: { kind: notice or spot, by, x, y }. */
export function sense(g, q, dt) {
  const m = q.mind;
  const p = quarry(g, q); // the hero, or what this guard takes for him
  const d = dist(p.x - q.x, p.y - q.y);
  const [half, far] = CONE[m.mood];
  const inCone = d < FEEL || (d < far && Math.abs(angDiff(atan2(p.y - q.y, p.x - q.x), m.look)) < half);
  if (inCone && g.t >= m.clearT) {
    m.clear = sight(g, q.x, q.y, p.x, p.y);
    m.clearT = g.t + BLINK;
  }
  const clear = (inCone && m.clear) || m.rung;
  const kept = m.sees;
  m.sees = clear && isSure(m);
  m.unseen = m.sees ? 0 : m.unseen + dt;
  let news = null;
  if (m.sees) {
    if (dist(p.x - m.ax, p.y - m.ay) > JUMP)
      m.mx = m.my = 0; // a swap is no run
    else if (kept) {
      m.mx += ((p.x - m.ax) / dt - m.mx) * Math.min(1, dt * 4);
      m.my += ((p.y - m.ay) / dt - m.my) * Math.min(1, dt * 4);
    }
    believe(m, p.x, p.y);
  } else if (clear) {
    const quick = m.mood === 'curious' ? 1.8 : 1;
    m.sure = Math.min(1, m.sure + dt * quick * alert(g) * (d < 4 ? 5 : Math.max(0.9, 2.6 - d * 0.12)));
    if (m.sure >= 1) news = { kind: 'spot', by: 'sight', x: p.x, y: p.y };
    else if (m.sure > 0.35 && m.mood === 'calm') news = { kind: 'notice', by: 'sight', x: p.x, y: p.y };
  } else m.sure = Math.max(0, m.sure - dt * 0.4);
  return news || listen(g, q);
}
function listen(g, q) {
  const m = q.mind;
  let news = null;
  for (const n of g.wits.noises) {
    if (n.n <= m.heard) continue;
    m.heard = n.n;
    if (n.by === q.id || m.sees) continue;
    const d = dist(n.x - q.x, n.y - q.y) / (q.outsider ? KEEN : 1);
    if (d > n.loud || (d > n.loud * THROUGH && !sight(g, q.x, q.y, n.x, n.y))) continue;
    if (!isSure(m)) news = { kind: 'notice', by: 'sound', x: n.x, y: n.y };
    else if (n.by === HERO) {
      believe(m, n.x, n.y);
      m.unseen = Math.min(m.unseen, 0.8);
    }
  }
  return news;
}
