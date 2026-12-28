// Whom a tool means. One way of aiming for all: with a direction the best thing near that line, without one what helps most by itself.
import { angDiff, atan2, cos, dist, sin } from '../core/math.js';
import { isAwake, isHidden } from '../core/combat.js';
import { meets } from '../core/senses.js';
const CONE = 0.5; // radians off the line that still count
const OFF = 10; // metres a radian off the line is worth
export const ATTACKING = ['lock', 'commit', 'fire'];

export const guardsHere = (g) => g.guards.filter((q) => meets(g, q) && isAwake(q) && !q.felled);
export const seenHere = (g) => guardsHere(g).filter((q) => !isHidden(q));
const isBlow = (q) => ATTACKING.includes(q.st) && !(q.broken > 0 || q.crash > 0);

/** The nearest of a list to a point. */
export function nearest(list, x, y, range = Infinity) {
  let best = null;
  let bestD = range;
  for (const o of list) {
    const d = dist(o.x - x, o.y - y);
    if (d > bestD) continue;
    best = o;
    bestD = d;
  }
  return best;
}
/** The nearest of a list within range, or with a direction the one that lies best on it. */
export function pick(g, list, ang, range, cone = CONE) {
  const { p } = g;
  if (ang === null) return nearest(list, p.x, p.y, range);
  let best = null;
  let bestScore = Infinity;
  for (const o of list) {
    const d = dist(o.x - p.x, o.y - p.y);
    const off = Math.abs(angDiff(atan2(o.y - p.y, o.x - p.x), ang));
    if (d > range || off > cone) continue;
    const score = off * OFF + d * 0.25;
    if (score >= bestScore) continue;
    best = o;
    bestScore = score;
  }
  return best;
}
/** Who is in the middle of a blow, nearest first; else who is nearest. */
export function worst(g, range, list = seenHere(g)) {
  const { p } = g;
  return nearest(list.filter(isBlow), p.x, p.y, range) || nearest(list, p.x, p.y, range);
}
/** Toward the worst danger near him, else where he faces. */
export function toDanger(g, range) {
  const q = worst(g, range);
  return q ? atan2(q.y - g.p.y, q.x - g.p.x) : g.p.ang;
}
/** The hero's gesture for every tool. */
export function gesture(g, ang = null, act = 'cast') {
  const { p } = g;
  if (ang !== null) p.ang = ang;
  p.act = act;
  p.actT = 0;
}
export const point = (g, ang, d) => ({ x: g.p.x + cos(ang) * d, y: g.p.y + sin(ang) * d });
export const lineTo = (g, o) => ({ k: 'line', x: g.p.x, y: g.p.y, x2: o.x, y2: o.y });
export const ringAt = (o, r = 1) => ({ k: 'ring', x: o.x, y: o.y, r });
