// What a guard wants right now: every goal gets a score and a reason in words, the best one wins. Position first, then the blow.
import { PI, angDiff, atan2, clamp, cos, dist, sin } from '../core/math.js';
import { blockedBy } from '../core/move.js';
import { mayAttack } from '../core/director.js';
import { onlooker } from '../core/entrance.js';
import { barred } from '../core/families.js';
import { gesture, lose, temper } from '../core/mood.js';
import { isSure, sight } from '../core/senses.js';
import { exitsOf, isShut, withinReach } from './nav.js';
const LOST = 1.2; // seconds without seeing him before a guard walks to the last place
const HOLD = 5; // a guard with another part than "press" keeps to it this long without seeing him
const THERE = 1.4;
const REMOTE = 14;
const FAR_OFF = 'a long way to him still';
const DEEP = 4;
const AUDIENCE = 7; // metres from the middle of a duel

/** The nearest free place on the line from (x, y) back to (bx, by). */
function fit(g, q, x, y, bx, by) {
  for (const k of [1, 0.8, 0.6, 0.4, 0.2]) {
    const px = bx + (x - bx) * k;
    const py = by + (y - by) * k;
    if (g.level.roomAt(px, py) >= 0 && !blockedBy(g, px, py, q.r + 0.2)) return [px, py];
  }
  return [q.x, q.y];
}
/** A place at distance d and angle a from where he believes the hero is. He walks round, never through him. */
function around(c, a, d) {
  const { g, q, m } = c;
  const now = atan2(q.y - m.ay, q.x - m.ax);
  const [wide, every] = c.def.temper.sway;
  const sway = Math.floor(m.moodT / every) % 2 ? wide : -wide; // how restless he is while he waits
  const to = now + clamp(angDiff(a, now), -0.9, 0.9) + sway;
  let first = null;
  for (const by of [0, 0.5, -0.5, 1, -1]) {
    const place = fit(g, q, m.ax + cos(to + by) * d, m.ay + sin(to + by) * d, m.ax, m.ay);
    if (place[0] === q.x && place[1] === q.y) continue; // no room there: he hugs a wall. Another side will do
    first ||= place;
    if (sight(g, ...place, m.ax, m.ay, c.def.ground)) return place; // no use standing where a column hides him, or a hole stops the blow
  }
  return first || [q.x, q.y];
}
const angleFrom = (m, o) => atan2(o.y - m.ay, o.x - m.ax);
const mates = (c) => c.g.guards.filter((o) => o !== c.q && o.mind && !o.felled && o.room === c.q.room && isSure(o.mind));
const presser = (c) => mates(c).find((o) => o.mind.role === 'press');
const nearest = (c, list) => {
  let best = null;
  for (const o of list) if (!best || dist(o.x - c.q.x, o.y - c.q.y) < dist(best.x - c.q.x, best.y - c.q.y)) best = o;
  return best;
};

/** Where each part of the hunt stands. Returns [x, y, why]. */
const PLACES = {
  press(c) {
    const { g, q, m, def } = c;
    const r = g.level.rooms[q.room];
    const mx = r.x + r.w / 2 - m.ax;
    const my = r.y + r.h / 2 - m.ay;
    const a = def.temper.corner && dist(mx, my) > 2 ? atan2(my, mx) : angleFrom(m, q);
    const near = def.temper.corner ? Math.min(2.5, m.waited * 0.3) : 0; // step by step, without hurry
    return [...around(c, a, def.keep - near), def.temper.corner ? 'closing the angle, the wall helps' : 'going at him'];
  },
  cut(c) {
    const { g, q, m } = c;
    const first = presser(c);
    let best = null;
    let low = Infinity;
    for (const e of exitsOf(g.level, q.room)) {
      const mine = dist(e.x - m.ax, e.y - m.ay) - (first ? dist(e.x - first.x, e.y - first.y) * 0.8 : 0) + (isShut(g, e) ? 12 : 0);
      if (mine < low) [best, low] = [e, mine];
    }
    return best ? [...fit(g, q, best.x, best.y, m.ax, m.ay), 'holding the way out'] : PLACES.flank(c);
  },
  flank(c) {
    const o = presser(c) || c.q;
    const a = angleFrom(c.m, o);
    const s = Math.sign(angDiff(angleFrom(c.m, c.q), a)) || 1;
    return [...around(c, a + s * 1.8, c.def.keep), 'coming from the side'];
  },
  drive(c) {
    const o = nearest(c, mates(c));
    return [...around(c, o ? angleFrom(c.m, o) + PI : angleFrom(c.m, c.q), c.def.keep), 'driving him to a friend'];
  },
  guard(c) {
    const { g, q, m } = c;
    const chest = nearest(c, g.loot.filter((l) => g.level.roomAt(l.x, l.y) === q.room)); // prettier-ignore
    if (!chest) return PLACES.back(c);
    const a = atan2(m.ay - chest.y, m.ax - chest.x);
    return [...fit(g, q, chest.x + cos(a) * 1.8, chest.y + sin(a) * 1.8, m.ax, m.ay), 'nobody touches this chest'];
  },
  /** Where he will be: ahead of his run, or behind the lane of the one who presses. Chosen once, then he stands still. */
  lurk(c) {
    const { g, q, m } = c;
    if (m.hold > 0 && m.goal === 'part') return [m.gx, m.gy, m.lurk];
    m.hold = 4;
    const first = presser(c);
    const v = dist(m.mx, m.my);
    m.lurk = v > 1.5 ? 'waiting where he runs to' : first ? 'waiting behind the lane' : 'waiting, still';
    if (v > 1.5) return [...fit(g, q, m.ax + (m.mx / v) * 5.5, m.ay + (m.my / v) * 5.5, m.ax, m.ay), m.lurk];
    const a = first ? angleFrom(m, first) + PI : angleFrom(m, q);
    return [...around(c, a, 4.5), m.lurk];
  },
  shield(c) {
    const o = nearest(c, mates(c));
    if (!o) return PLACES.back(c);
    const a = angleFrom(c.m, o);
    if (dares.open(c)) return PLACES.back(c);
    return [...fit(c.g, c.q, o.x + cos(a) * 2.6, o.y + sin(a) * 2.6, o.x, o.y), 'keeping a friend in between'];
  },
  /** Out of reach, until he is ready to do something. */
  back(c) {
    const near = dares.open(c);
    return [...around(c, angleFrom(c.m, c.q), c.def.keep + (near ? 0 : 2.5)), near ? 'one step closer' : 'keeping his distance'];
  },
};

/** The corner that is furthest from the hero and not behind him. */
function corner(c) {
  const { g, q, m } = c;
  const r = g.level.rooms[q.room];
  let best = null;
  let top = -Infinity;
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]) {
    const [x, y] = fit(g, q, r.x + (i ? r.w - 2 : 2), r.y + (j ? r.h - 2 : 2), q.x, q.y);
    const s = dist(x - m.ax, y - m.ay) - Math.abs(angDiff(atan2(y - m.ay, x - m.ax), angleFrom(m, q))) * 2.5;
    if (s > top) [best, top] = [[x, y], s];
  }
  return best;
}

/** Places worth a look after he is gone: the last one, behind the columns near it, the way he may have left. */
function spots(g, q) {
  const m = q.mind;
  const list = [[m.ax, m.ay]];
  const near = g.columns.filter((p) => p.hp > 0 && dist(p.x - m.ax, p.y - m.ay) < 9);
  near.sort((a, b) => dist(a.x - m.ax, a.y - m.ay) - dist(b.x - m.ax, b.y - m.ay));
  for (const p of near.slice(0, 3)) {
    const a = atan2(p.y - q.y, p.x - q.x);
    list.push(fit(g, q, p.x + cos(a) * 1.9, p.y + sin(a) * 1.9, m.ax, m.ay));
  }
  if (m.why === 'lost') for (const e of exitsOf(g.level, q.room).filter((o) => !isShut(g, o))) list.push([e.x, e.y]);
  const others = g.guards.filter((o) => o !== q && o.mind && !o.felled && o.mind.mood === 'curious' && o.mind.goal === 'search');
  return list.filter(([x, y], i) => i === 0 || others.every((o) => dist(o.mind.gx - x, o.mind.gy - y) > 3)).slice(0, 4);
}
function search(c) {
  const { g, q, m } = c;
  if (!m.spots.length && m.goal !== 'search') m.spots = spots(g, q);
  const [to] = m.spots;
  const first = m.why === 'heard' ? 'what was that noise?' : m.why === 'glimpse' ? 'did something move there?' : 'he was here a moment ago';
  return to ? [...to, m.leg ? 'he must be behind something' : first] : [q.x, q.y, 'looking about once more'];
}

/** Far off and in another room his part does not matter yet: straight to where he is, or two ways round of the same length would hold him. */
function onHisWay({ g, q, m }) {
  const near = m.goalWhy === FAR_OFF ? REMOTE - 4 : REMOTE; // once on his way he goes on, or he would turn round at the edge for ever
  if (m.sees || dist(m.ax - q.x, m.ay - q.y) < near || g.level.roomAt(m.ax, m.ay) === q.room) return null;
  return [m.ax, m.ay, FAR_OFF];
}
/** Out of the way of the two who matter, as far as the room allows. */
function aside({ g, q }) {
  const w = g.hunt.warden;
  const [mx, my] = [(w.x + g.p.x) / 2, (w.y + g.p.y) / 2];
  const a = atan2(q.y - my, q.x - mx);
  const d = Math.max(AUDIENCE, dist(q.x - mx, q.y - my));
  const up = clamp(sin(a) * d, -DEEP, DEEP); // still in the picture, which is wider than high
  return [...fit(g, q, mx + cos(a) * d, my + up, q.x, q.y), 'this one is not mine'];
}

const GOALS = [
  { id: 'watch', score: ({ g, q, hunting }) => (hunting && onlooker(g, q) ? 95 : 0), place: aside, stance: 'still' },
  {
    id: 'claim', // a chest that fell off his back
    score: ({ g, q, def, hunting }) => (hunting && def.claims?.(g, q) ? 92 : 0),
    place: ({ g, q, def }) => {
      const c = def.claims(g, q);
      return [c.x, c.y, 'that is what he came for'];
    },
    stance: 'stalk',
  },
  {
    id: 'home',
    score: ({ m }) => (m.homeward ? 100 : 0),
    place: ({ q }) => [q.hx, q.hy, 'far enough, back to the post'],
    stance: 'trudge',
  },
  {
    id: 'flee',
    score: ({ m }) => (m.mood === 'shaken' ? 70 : 0),
    place: (c) => [...(mates(c).length ? PLACES.shield(c) : corner(c)).slice(0, 2), 'get away from him'],
    stance: 'cower',
  },
  { id: 'strike', score: (c) => (c.dare ? 90 : 0), place: ({ q, dare }) => [q.x, q.y, dare], stance: 'threat' },
  {
    id: 'chase',
    score: ({ m, hunting }) => (hunting && m.unseen >= LOST ? (m.role === 'press' || m.unseen > HOLD ? 60 : 40) : 0),
    place: ({ m }) => [m.ax, m.ay, 'to the place he saw him last'],
    stance: 'stalk',
  },
  {
    id: 'bluff', // the short fuse: runs at him, stops short, stamps, goes back
    score: ({ m, def }) => (def.temper.bluff && m.sees && m.waited > 1 && m.waited % 3.6 < 1.4 ? 55 : 0),
    place: (c) => [...around(c, angleFrom(c.m, c.q), 2.4), 'cannot stand still any longer'],
    stance: 'threat',
    haste: 1.6,
  },
  {
    id: 'part',
    score: ({ hunting }) => (hunting ? 50 : 0),
    place: (c) => onHisWay(c) || (PLACES[c.m.role] || PLACES.press)(c),
    stance: 'stalk',
  },
  { id: 'search', score: ({ m }) => (m.mood === 'curious' ? 30 : 0), place: search, stance: 'search' },
  { id: 'post', score: () => 10, place: post, stance: 'stand' },
];
/** Nothing is wrong: each has his own way of keeping watch. */
function post({ g, q, m, def }) {
  if (q.family === 'plinths') return [q.hx, q.hy, 'a plinth among plinths'];
  const { round } = def.temper;
  const [dx, dy] = round[m.leg % round.length];
  return [...fit(g, q, q.hx + dx, q.hy + dy, q.hx, q.hy), 'keeping watch'];
}

/** Just inside the door that is nearest to a place out there: a lock goes no further. */
function threshold(c, x, y) {
  const { g, q } = c;
  let best = null;
  for (const e of exitsOf(g.level, q.home)) if (!best || dist(e.gx - x, e.gy - y) < dist(best.gx - x, best.gy - y)) best = e;
  return best ? withinReach(g, q, best.x, best.y) : [q.x, q.y];
}

/** May he strike, and why does he want to? Empty: no. */
function dares(c) {
  const { g, q, m, def } = c;
  if (!c.hunting || m.ready > 0 || m.beatT > 0 || !mayAttack(g, q)) return '';
  const others = mates(c).length > 0;
  if (others && m.role !== 'press' && m.mood === 'hunting' && m.waited < def.temper.wait) return '';
  return def.dare(g, q, dist(m.ax - q.x, m.ay - q.y)) || '';
}
/** Could he strike this moment, if he stood right? */
dares.open = ({ g, q, m }) => m.ready <= 0 && mayAttack(g, q);
/** Decide. Returns true if he starts a blow. */
export function choose(g, q, def) {
  const m = q.mind;
  const c = { g, q, m, def, hunting: isSure(m) };
  const arrived = dist(m.ax - q.x, m.ay - q.y) < THERE || m.blocked > 1 || (m.short && dist(m.gx - q.x, m.gy - q.y) < 1);
  if (c.hunting && m.unseen > LOST && ((m.goal === 'chase' && arrived) || m.unseen > temper(q).patience + 4)) {
    lose(g, q);
    c.hunting = false;
  }
  c.dare = dares(c);
  let best = null;
  let top = 0;
  for (const goal of GOALS) {
    const s = goal.score(c);
    if (s > top) [best, top] = [goal, s];
  }
  const fresh = best.id !== m.goal;
  if (fresh) Object.assign(m, { leg: 0, scan: 0, blocked: 0 });
  const [wx, wy, goalWhy] = best.place(c);
  let [gx, gy] = [wx, wy];
  if (barred(g, q, wx, wy)) [gx, gy] = threshold(c, wx, wy);
  else if (best.id !== 'home' && best.id !== 'post') [gx, gy] = withinReach(g, q, wx, wy);
  if (m.goal === 'bluff' && fresh) gesture(q, 'stamp', 0.5);
  Object.assign(m, { goal: best.id, goalWhy, gx, gy, short: gx !== wx || gy !== wy, haste: best.haste ?? 1 });
  const pace = dist(gx - q.x, gy - q.y) > 0.9;
  m.stance = best.id === 'post' && pace ? 'walk' : best.id === 'part' && !pace && m.role === 'lurk' ? 'still' : best.stance;
  return best.id === 'strike';
}
