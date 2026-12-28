// What a blow does: to the hero, to a guard, to a seal. Guards decide when and where; this file decides the result.
import { TUNE } from '../content/tuning.js';
import { guardOf } from './registry.js';
import { PI, clamp, cos, dist, segDist, sin } from './math.js';
import { blockedBy } from './move.js';
import { emit } from './events.js';
import { friendDown } from './mood.js';
import { noise } from './senses.js';
import { partner } from './forces.js';
import { strikeDecoys } from './lures.js';
import { breakSlabs, tempStone } from './things.js';
import { grazed, isSpared, wounded } from './worn.js';
const OPEN = 12; // seconds after a stagger in which the next borrowed blow breaks his armour
const BODY = 2.3; // metres a fallen guard covers from where he stood
const ONCE = 0.6; // one blow counts once

export const isHidden = (q) => !!guardOf(q).hidden?.(q);
export const isAwake = (q) => q.st !== 'sleep';
export const addFocus = (g, n) => {
  g.focus = clamp(g.focus + n, 0, 100);
};

export function hurt(g, cause, ang) {
  const p = g.p;
  if (p.inv > 0 || g.state !== 'play' || g.cheat.god) return;
  if (isSpared(g, ang)) return graze(g);
  g.armor--;
  g.stop = 0.13;
  g.cause = cause;
  p.inv = TUNE.safeAfterHit;
  p.act = 'hurt';
  p.actT = 0;
  p.vx += cos(ang) * 7;
  p.vy += sin(ang) * 7;
  emit(g, 'hurt', p.x, p.y, { ang });
  if (g.armor > 0) return wounded(g);
  g.state = 'dead';
  p.act = 'dead';
  emit(g, 'dead', p.x, p.y);
}
export function graze(g) {
  addFocus(g, TUNE.graze);
  g.stats.grazes++;
  grazed(g);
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
/** One blow on a stone. In a strongroom the first one cracks it, the next breaks it. by = null: it falls to pieces at once. */
export function breakSeal(g, s, ang, by = null) {
  if (s.hp <= 0 || g.room !== s.room || g.t - s.hitT < ONCE) return;
  s.hitT = g.t;
  s.hp -= by ? 1 : s.hp;
  if (s.hp > 0) {
    s.ang = ang;
    g.stop = 0.06;
    addFocus(g, TUNE.seal / 3);
    noise(g, 'break', s.x, s.y, -2);
    return emit(g, 'chip', s.x, s.y, { ang });
  }
  if (by) by.mind.fooled ||= 'stone'; // it broke: now he knows what he did
  crumble(g, s, ang);
  g.stop = 0.1;
  addFocus(g, TUNE.seal);
}
function crumble(g, s, ang) {
  s.hp = 0;
  s.age = 0;
  s.ang = ang;
  noise(g, 'seal', s.x, s.y, -2);
  emit(g, 'seal', s.x, s.y, { ang });
  checkDoor(g, s.room);
}
/** A borrowed blow: the first staggers, one more soon after breaks his armour, the next takes him out of the job. */
export function breakGuard(g, q, ang, by = null) {
  if (q.felled || (g.scene && q === g.hunt.warden) || (q.broken > 0 && q.hurt < ONCE)) return; // nothing touches the Warden during his entrance: his own time stands still
  if (by && guardOf(q).impervious?.(g, q)) return;
  if (by) by.mind.fooled = 'friend';
  const last = q.wounds >= 2;
  if (!last) q.wounds = q.open > 0 ? 2 : 1;
  q.open = guardOf(q).window || OPEN;
  q.broken = q.broken > 0 ? Math.max(q.broken, ONCE) : TUNE.stagger; // hit on his knees he does not stay down longer
  q.crash = 0;
  q.st = 'rest';
  q.time = 0.4;
  q.hurt = 0;
  q.v = 0;
  g.stop = 0.1;
  g.stats.breaks++;
  addFocus(g, TUNE.broke);
  noise(g, 'break', q.x, q.y, q.id);
  emit(g, 'break', q.x, q.y, { ang, type: q.type, id: q.id, wounds: q.wounds });
  friendDown(g, q);
  const tied = partner(g, q);
  if (tied) {
    g.rope = null; // it is felt once
    breakGuard(g, tied, ang, by);
  }
  if (last) fell(g, q, ang);
}
/** How far his body can lie in a direction before it meets something solid. */
function roomToLie(g, q, a) {
  let d = 0.6;
  while (d < BODY && !blockedBy(g, q.x + cos(a) * d, q.y + sin(a) * d, 0.3)) d += 0.2;
  return d;
}
/** The way he turns so that he lies on free floor: the smallest turn that will do. */
function turnToFall(g, q) {
  const falls = guardOf(q).falls || 0;
  let best = 0;
  let most = 0;
  for (let i = 0; i < 16; i++) {
    const by = (((i + 1) >> 1) * (i % 2 ? 1 : -1) * PI) / 8;
    const free = roomToLie(g, q, q.ang + falls + by);
    if (free > most + 0.1) [best, most] = [by, free];
    if (free >= BODY) break;
  }
  return q.ang + best;
}
/** He falls once and stays there. The seals of a room hold only as long as someone who can strike them stands. */
function fell(g, q, ang) {
  q.felled = { x: q.x, y: q.y, ang: turnToFall(g, q) };
  q.broken = 0;
  q.st = 'sleep';
  emit(g, 'felled', q.x, q.y, { type: q.type, id: q.id });
  if (g.guards.some((o) => o.home === q.home && !o.felled && guardOf(o).spaced)) return;
  for (const s of g.seals) if (s.room === q.home && s.hp > 0) crumble(g, s, ang);
}

/** How far a ground strike travels before stone or temporary stone stops it. */
export function reach(g, x, y, a, max, w, ignore = null) {
  const c = cos(a);
  const s = sin(a);
  const [ex, ey] = [x + c * max, y + s * max];
  const inLane = (o, r) => segDist(o.x, o.y, x, y, ex, ey) < r;
  const posts = g.columns.filter((o) => o.hp > 0 && inLane(o, o.r + w * 0.15)); // only what can stop it is asked at every step
  const seals = g.seals.filter((o) => o.hp > 0 && inLane(o, o.r));
  const pad = Math.max(0.05, w * 0.15);
  for (let d = 0.6; d < max; d += 0.2) {
    const px = x + c * d;
    const py = y + s * d;
    if (!g.level.isFloor(px, py)) return d;
    for (const o of posts) if (dist(o.x - px, o.y - py) < o.r + w * 0.15) return d;
    for (const o of seals) if (dist(o.x - px, o.y - py) < o.r) return d;
    if (tempStone(g, px, py, px, py, pad, ignore)) return d;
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
  strikeDecoys(g, q, gapTo);
  for (const o of g.guards) {
    if (o === q || o.felled || isHidden(o)) continue;
    if (gapTo(o, o.r * 0.5) < 0) breakGuard(g, o, ang, q);
  }
  for (const s of g.seals) if (s.hp > 0 && gapTo(s, s.r) < 0) breakSeal(g, s, ang, q);
  breakSlabs(g, gapTo, ang, q);
}
