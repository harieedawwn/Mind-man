// Mind and body of every guard. Between blows he follows his intent (intent.js); a blow is lock (still tracking), commit (aim
// fixed, always the same length), fire, rest (the opening). No drawing.
// A guard is brain({ id, name, r, keep, pace, spaced, tune, temper, dare, ... }) with these optional parts:
//   dare(g, q, d)  why he strikes now, or ''     aimAt(g, q)  start of lock     track(g, q, dt)  during lock
//   begin(g, q)  start of fire, returns strike event fields     fire(g, q, dt)  during fire     steers  true: fire moves the body itself
//   ground  true: a hole stops his blow     falls  which way he goes over, from where he faces (0 = forward)     hidden(q)     warn(q, phase)  floor shape     tricked(g, q, why)     idle(g, q, dt)  true: he is busy with something of his own
import { PI, angDiff, approach, atan2, clamp, cos, dist, sin } from '../core/math.js';
import { emit } from '../core/events.js';
import { moveBody, placeSafe } from '../core/move.js';
import { covers, struck, takeSlot } from '../core/director.js';
import { isHidden } from '../core/combat.js';
import { REST, barred, outOfDoor } from '../core/families.js';
import { judge, setMood } from '../core/mood.js';
import { faces, isSure, meets, sight } from '../core/senses.js';
import { choose } from './intent.js';
import { toward } from './nav.js';
const HEAT = 0.14; // each harder run shortens the waits by this much
const RETHINK = 0.4;
const STEP = 0.08; // seconds between two looks at the way
const ABROAD = 12; // seconds away from his room before he gives up
const QUEUE = 1.5; // seconds he holds a blow back because others strike
const JAM = 0.7; // seconds of pushing against a friend in a narrow place before he squeezes by
const NOT_THERE = 0.4; // seconds without a way to a place he only wants to look at
const NO_WAY = 2; // seconds without a way home before he is put back, if nobody sees it

/** approach() for the few rates used here, worked out once per length of slice. */
const eased = new Map();
let easedFor = 0;
function ease(rate, dt) {
  if (dt !== easedFor) eased.clear();
  easedFor = dt;
  let k = eased.get(rate);
  if (k === undefined) eased.set(rate, (k = approach(rate, dt)));
  return k;
}
export const turn = (q, a, rate, dt) => {
  q.ang += angDiff(a, q.ang) * ease(rate, dt);
};
/** Toward the hero as far as he knows. */
export const toHero = (g, q) => atan2(q.mind.ay - q.y, q.mind.ax - q.x);

const FAR = 5.5; // metres he aims ahead, at most
/** Toward where the hero will be in `t` seconds if he runs on as this guard sees him run. */
export function ahead(g, q, t) {
  const m = q.mind;
  const v = m.sees ? dist(m.mx, m.my) : 0;
  const k = v > 0.5 ? Math.min(t, FAR / v) : 0;
  return atan2(m.ay + m.my * k - q.y, m.ax + m.mx * k - q.x);
}

function enter(g, q, tune, st, quick = 1) {
  q.st = st;
  q.time = tune[st] * quick;
  q.mind.full = q.time;
  q.p = 0;
  if (st === 'lock') emit(g, 'windup', q.x, q.y, { type: q.type, id: q.id });
  if (st === 'commit') emit(g, 'commit', q.x, q.y, { type: q.type, id: q.id });
}

/** A step of his own. A lock stops at his door: true, and he stands where he stood. */
export function stepped(g, q, dx, dy) {
  const { x, y } = q;
  const hit = moveBody(g, q, dx, dy);
  if (!outOfDoor(g, q, x, y)) return hit;
  placeSafe(g, q, x, y);
  return 'door';
}
/** Walks with weight: speed builds up, friends keep a distance. (wx, wy) is the wanted speed. */
function body(g, q, wx, wy, dt) {
  const m = q.mind;
  const k = ease(5, dt);
  m.vx += (wx - m.vx) * k;
  m.vy += (wy - m.vy) * k;
  if (!wx && !wy && Math.abs(m.vx) + Math.abs(m.vy) < 0.03) m.vx = m.vy = 0;
  const v = dist(m.vx, m.vy);
  q.v = v < 0.02 ? 0 : v * (Math.abs(angDiff(atan2(m.vy, m.vx), q.ang)) > 1.8 ? -1 : 1);
  q.walk += q.v * dt;
  const [x, y] = [q.x, q.y];
  let dx = m.vx * dt;
  let dy = m.vy * dt;
  for (const o of g.guards) {
    if (o === q || o.felled || m.squeeze > 0 || isHidden(o) || isHidden(q)) continue;
    let ox = q.x + dx - o.x;
    const oy = q.y + dy - o.y;
    if (Math.abs(ox) + Math.abs(oy) < 0.01) ox = q.id < o.id ? 0.01 : -0.01; // on the very same spot: one to each side
    const d = dist(ox, oy);
    const min = o.r + q.r + 0.5;
    if (d >= min) continue;
    const push = (min - d) * 0.1;
    dx += (ox / d) * push;
    dy += (oy / d) * push;
    const head = (m.vx * ox + m.vy * oy) / (v * d || 1);
    if (head > -0.7) continue;
    dx += (oy / d) * v * dt * 0.7; // face to face: both pass on the same side
    dy -= (ox / d) * v * dt * 0.7;
  }
  if (dx || dy) stepped(g, q, dx, dy);
  m.squeeze -= dt;
  const gain = (q.x - x) * m.vx + (q.y - y) * m.vy; // metres in the wanted direction, times v
  m.jam = v > 0.3 && gain < v * v * dt * 0.3 ? m.jam + dt : Math.max(0, m.jam - dt / 3); // a friend who stands gives way a little and pushes back
  if (m.jam > JAM) Object.assign(m, { jam: 0, squeeze: 1.5 });
}

/** On his post he faces the middle of his room. */
function middle(g, q) {
  const r = g.level.rooms[q.room];
  const dx = r.x + r.w / 2 - q.x;
  const dy = r.y + r.h / 2 - q.y;
  return dist(dx, dy) < 2 ? PI / 2 : atan2(dy, dx);
}
/** Where the head turns. The feet follow later, so you see what he has noticed before he acts on it. */
function attend(g, q, def, dt, going) {
  const m = q.mind;
  const base = m.goal === 'post' || m.goal === 'home' ? (going ? atan2(m.vy, m.vx) : q.ang) : toHero(g, q);
  let to = base;
  if (m.beat === 'double') to = m.beatT > 0.3 || m.beatT < 0.16 ? toHero(g, q) : toHero(g, q) + 1.1;
  else if (m.goal === 'search') to = going ? atan2(m.vy, m.vx) : base + sin(m.scan * 2.2) * 1.3;
  else if (m.goal === 'post' && !going) to = middle(g, q) + sin(m.scan * def.temper.glance) * (m.leg % 2 ? 1.2 : -1.2);
  m.scan += dt;
  m.look += angDiff(to, m.look) * ease(m.beat ? 16 : 9, dt);
  const slow = m.goal === 'post' && !going ? 0.8 : 3.4;
  if (slow < 1 && q.family === 'plinths') return turn(q, REST, slow, dt); // stone minds the room as anyone does, but nothing of it moves
  turn(q, going && !isSure(m) ? atan2(m.vy, m.vx) : m.look, m.beat === 'double' ? 1 : slow, dt);
}
/** A friend already stands where he wants to be. */
function crowded(g, q) {
  const m = q.mind;
  for (const o of g.guards) {
    if (o === q || o.felled || isHidden(o)) continue;
    const near = o.r + q.r + 0.7;
    if (dist(o.x - q.x, o.y - q.y) < near && dist(o.x - m.gx, o.y - m.gy) < near) return true;
  }
  return false;
}
/** Arrived: look about, then the next place. */
function arrived(g, q, def, dt) {
  const m = q.mind;
  if (m.goal === 'home') Object.assign(m, { homeward: false, abroad: 0, plan: 0 });
  if (m.goal === 'post' && m.scan > def.temper.dwell) Object.assign(m, { leg: m.leg + 1, scan: 0, plan: 0 });
  if (m.goal === 'search' && m.scan > 1.4 && m.spots.length) {
    m.spots.shift();
    Object.assign(m, { leg: m.leg + 1, scan: 0, plan: 0 });
  }
}
function walk(g, q, def, dt) {
  const m = q.mind;
  let d = dist(m.gx - q.x, m.gy - q.y);
  if (d < 4 && m.goal !== 'home' && crowded(g, q)) d = 0;
  if (d < 0.35) m.going = false;
  else if (d > 0.9) m.going = true;
  const still = !m.going || m.beatT > 0;
  let [wx, wy] = [0, 0];
  if (!still) {
    if (g.t >= m.wayT) {
      m.way = toward(g, q, m.gx, m.gy);
      m.wayT = g.t + STEP;
    }
    const { way } = m;
    m.blocked = way ? 0 : m.blocked + dt;
    if (way && d < 2 && dist(way[0] - q.x, way[1] - q.y) < 0.3)
      m.going = false; // the nearest he can get: a closed door or a stone has the rest
    else if (way) {
      const a = atan2(way[1] - q.y, way[0] - q.x);
      const v = def.temper.pace[m.goal === 'home' ? 'hunting' : m.mood] * m.haste * Math.min(1, d + 0.25);
      wx = cos(a) * v;
      wy = sin(a) * v;
    }
  } else if (d <= 0.9) arrived(g, q, def, dt);
  if (m.goal === 'search' && !still) m.scan = 0;
  body(g, q, wx, wy, dt);
  attend(g, q, def, dt, !still && dist(m.vx, m.vy) > 0.3);
  if (m.blocked > (m.goal === 'search' ? NOT_THERE : NO_WAY)) stranded(g, q);
}
/** No way to where he wants to be: another idea, or, on the way to his post and out of sight, back at once. */
function stranded(g, q) {
  const m = q.mind;
  m.blocked = 0;
  if (m.goal === 'home' || m.goal === 'post') {
    if (q.room === g.room && sight(g, q.x, q.y, g.p.x, g.p.y)) Object.assign(m, { homeward: false, abroad: 0 });
    else placeSafe(g, q, q.hx, q.hy);
  } else if (m.goal === 'search') m.spots.shift();
  m.plan = 0;
}
/** Limits of a hunt: how long he looks, how far he goes. */
function limits(g, q, dt) {
  const m = q.mind;
  if (m.mood === 'curious') {
    if (m.leg > 0 || !m.going || m.moodT > ABROAD) m.left -= dt; // the way to the first place does not count
    if (m.left <= 0 || (!m.spots.length && m.goal === 'search' && m.leg > 0)) {
      m.homeward = q.room !== q.home;
      setMood(g, q, 'calm', 'bored');
    }
  }
  if (q.outsider && m.homeward) Object.assign(q, { hx: q.x, hy: q.y }); // he belongs nowhere: he stays where he lost him
  const strayed = !m.homeward && barred(g, q, q.x, q.y);
  if ((q.room === q.home && !strayed) || q.outsider) {
    m.abroad = 0;
    return;
  }
  m.abroad += dt;
  if (m.homeward || (!strayed && m.abroad < (m.sees ? ABROAD * 2 : ABROAD))) return;
  Object.assign(m, { homeward: true, sure: 0, trick: 0, sees: false });
  setMood(g, q, 'calm', 'far');
}

export function brain(def) {
  const { tune } = def;
  const quickness = (q) => def.temper.lock?.[q.mind.mood] ?? 1;
  function ponder(g, q, dt) {
    const m = q.mind;
    const eager = (1 + g.heat * HEAT) * (def.temper.eager?.[m.mood] ?? 1);
    m.ready -= dt * eager;
    m.waited = m.ready > 0 ? 0 : m.waited + dt;
    m.tired -= dt;
    m.hold -= dt;
    if (m.beatT > 0 && (m.beatT -= dt) <= 0) m.beat = '';
    limits(g, q, dt);
    if (def.idle?.(g, q, dt)) return;
    m.plan -= dt;
    if (m.plan <= 0) {
      m.plan = RETHINK;
      q.time = q.time > 0 ? 0 : tune.idle + g.t * 0.001; // a heartbeat: it flips with every decision, so a watcher sees a mind that hangs
      if (choose(g, q, def)) return strike(g, q);
      m.wayT = 0;
    }
    walk(g, q, def, dt);
  }
  function strike(g, q) {
    def.aimAt?.(g, q);
    q.mind.waited = 0;
    q.mind.again = false;
    q.mind.queued = 0;
    enter(g, q, tune, 'lock', quickness(q));
  }
  function think(g, q, dt) {
    const m = q.mind;
    q.hurt += dt;
    if (q.broken > 0 || q.crash > 0) {
      if (q.broken > 0) q.broken -= dt;
      else q.crash -= dt;
      q.v = m.vx = m.vy = 0;
      return;
    }
    if (q.st === 'lock' && (!meets(g, q) || g.cheat.peace)) {
      Object.assign(m, { ready: 1, plan: 0 }); // the hero left: no blow without a warning he can see
      enter(g, q, tune, 'idle');
    }
    const steady = q.st === 'fire' || q.st === 'commit'; // these two never get shorter, or the warning would lie
    if (q.st === 'idle') return ponder(g, q, dt);
    q.time -= dt * (steady ? 1 : 1 + g.heat * HEAT);
    q.p = clamp(1 - q.time / m.full, 0, 1);
    if (q.st === 'lock') def.track(g, q, dt);
    if (q.st === 'commit') def.hold?.(g, q);
    if (q.st === 'fire') {
      def.fire?.(g, q, dt);
      if (def.steers) return;
    }
    m.look = q.ang;
    body(g, q, 0, 0, dt);
    if (q.time <= 0) next(g, q);
  }
  function next(g, q) {
    const m = q.mind;
    if (q.st === 'lock') {
      if (def.spaced && !takeSlot(g, tune.commit)) {
        q.time = 0.05;
        if ((m.queued += 0.05) < QUEUE) return;
        Object.assign(m, { ready: 1, plan: 0 }); // the others always came first: he lets it be
        enter(g, q, tune, 'idle');
      } else enter(g, q, tune, 'commit');
    } else if (q.st === 'commit') {
      enter(g, q, tune, 'fire');
      q.hit = false;
      const shape = def.begin(g, q);
      emit(g, 'strike', q.x, q.y, { type: q.type, id: q.id, ang: q.ang, move: def.move, ...shape });
      def.land?.(g, q);
    } else if (q.st === 'fire') {
      judge(g, q);
      struck(g, q);
      const hasty = m.again && def.temper.hasty;
      enter(g, q, tune, 'rest', hasty || m.mood === 'shaken' ? 0.3 : 1);
      m.ready = hasty ? 0 : tune.idle * 0.7;
    } else {
      const hasty = m.again && def.temper.hasty && faces(g, q) && isSure(m) && !g.cheat.peace && !covers(g, q);
      if (hasty) return strike(g, q);
      enter(g, q, tune, 'idle');
      m.plan = 0;
    }
  }
  function watch(g, dt) {
    g.cheat.peace ??= false; // "no attacks", for the dev page and for judging tempers
    def.watch?.(g, dt);
  }
  return { spaced: false, steers: false, ...def, think, watch };
}
