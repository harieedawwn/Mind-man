// What a blow does: to the hero, to a guard, to a seal. Guards decide when and where; this file decides the result.
import { TUNE } from '../content/tuning.js';
import { GUARDS } from './registry.js';
import { clamp, cos, dist, segDist, sin } from './math.js';
import { emit } from './events.js';

export const isHidden = (q) => !!GUARDS[q.type].hidden?.(q);
export const isAwake = (q) => q.st !== 'sleep';
export const addFocus = (g, n) => {
  g.focus = clamp(g.focus + n, 0, 100);
};

export function hurt(g, cause, ang) {
  const p = g.p;
  if (p.inv > 0 || g.state !== 'play' || g.cheat.god) return;
  g.armor--;
  g.stop = 0.13;
  g.cause = cause;
  p.inv = TUNE.safeAfterHit;
  p.act = 'hurt';
  p.actT = 0;
  p.vx += cos(ang) * 7;
  p.vy += sin(ang) * 7;
  emit(g, 'hurt', p.x, p.y, { ang });
  if (g.armor > 0) return;
  g.state = 'dead';
  p.act = 'dead';
  emit(g, 'dead', p.x, p.y);
}
export function graze(g) {
  addFocus(g, TUNE.graze);
  g.stats.grazes++;
  emit(g, 'graze', g.p.x, g.p.y, { ang: g.p.ang });
}

const sealsLeft = (g, room) => g.seals.some((s) => s.room === room && s.hp > 0);
export function openDoor(g, i) {
  const d = g.doors[i];
  if (!d || d.open) return;
  d.open = true;
  emit(g, 'door', d.x, d.y);
}
/** Opens the way on once the seals are broken and, in the prize room, the prize is taken. */
export function checkDoor(g, room) {
  const r = g.level.rooms[room];
  if (!sealsLeft(g, room) && (!r.prize || g.prize)) openDoor(g, r.door);
}
export function breakSeal(g, s, ang) {
  if (s.hp <= 0 || g.room !== s.room) return;
  s.hp = 0;
  s.age = 0;
  s.ang = ang;
  g.stop = 0.1;
  addFocus(g, TUNE.seal);
  emit(g, 'seal', s.x, s.y, { ang });
  checkDoor(g, s.room);
}
export function breakGuard(g, q, ang) {
  if (q.broken > 0) return;
  q.broken = TUNE.stagger;
  q.st = 'rest';
  q.time = 0.4;
  q.hurt = 0;
  q.v = 0;
  g.stop = 0.1;
  g.stats.breaks++;
  addFocus(g, TUNE.broke);
  emit(g, 'break', q.x, q.y, { ang, type: q.type, id: q.id });
}

/** How far a ground strike travels before stone or a barrier stops it. */
export function reach(g, x, y, a, max, w) {
  const c = cos(a);
  const s = sin(a);
  for (let d = 0.6; d < max; d += 0.2) {
    const px = x + c * d;
    const py = y + s * d;
    if (!g.level.isFloor(px, py)) return d;
    for (const o of g.level.posts) if (dist(o.x - px, o.y - py) < o.r + w * 0.15) return d;
    for (const o of g.seals) if (o.hp > 0 && dist(o.x - px, o.y - py) < o.r) return d;
    for (const b of g.bars) if (segDist(px, py, b.x1, b.y1, b.x2, b.y2) < 0.3) return d;
  }
  return max;
}

/** One blow against everyone. gapTo(body, r) is the distance from the blow's shape to that body, below 0 = hit.
 *  ang: direction things fly; heroAng: the same for the hero, when it differs. */
export function strike(g, q, { gapTo, cause, ang, heroAng = ang }) {
  const d = gapTo(g.p, TUNE.radius * 0.6);
  if (!q.hit && d < 0.75) {
    q.hit = true;
    if (d >= 0) graze(g);
    else hurt(g, cause, heroAng);
  }
  for (const o of g.guards) {
    if (o === q || o.room !== q.room || isHidden(o) || o.broken > 0) continue;
    if (gapTo(o, o.r * 0.5) < 0) breakGuard(g, o, ang);
  }
  for (const s of g.seals) if (s.hp > 0 && gapTo(s, s.r) < 0) breakSeal(g, s, ang);
}
