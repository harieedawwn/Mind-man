// Players with human limits, for the balance table. Same shape as the characters of brains.js: play(g, job, memory, dice) -> input.
// They act on what they saw a moment ago, watch only so many dangers at once and miss a little. What they want is a plan.
import { guardOf, TOOLS, blockedBy, packAim } from '../../src/rules.js';
import { toward } from './path.js';

/** react: seconds until something seen changes what the hands do. aim: error in radians. follows: dangers watched at once.
 *  look: seconds to read a new room. nerve: how often the right tool comes to mind. baits: uses the guards on the seals.
 *  lapse: share of blows he misreads or sees too late, whatever his speed. An assumption, not a measurement:
 *  the first number to correct when real play is known. */
export const LEVELS = {
  weak: { react: 0.45, aim: 0.4, follows: 1, look: 2.2, nerve: 0.25, lapse: 0.3, baits: false },
  average: { react: 0.3, aim: 0.22, follows: 2, look: 1.4, nerve: 0.55, lapse: 0.14, baits: true },
  good: { react: 0.22, aim: 0.1, follows: 4, look: 0.8, nerve: 0.85, lapse: 0.06, baits: true },
};
/** commons: rooms he searches before going home. strong: strongrooms he enters. stays: goes on with one armour left. */
export const PLANS = {
  careful: { commons: 2, strong: 0, stays: false },
  usual: { commons: 3, strong: 1, stays: false },
  greedy: { commons: 7, strong: 2, stays: false },
  reckless: { commons: 7, strong: 2, stays: true },
};
const HERO = 0.4;
const SCREEN = [11, 7.5];
const MARGIN = 0.25;

const seen = (g) =>
  g.guards
    .filter((q) => !q.felled && Math.abs(q.x - g.p.x) < SCREEN[0] && Math.abs(q.y - g.p.y) < SCREEN[1])
    .map((q) => {
      const ph = { lock: 0, commit: 1, fire: 2 }[q.st];
      const dazed = q.broken > 0 || q.crash > 0;
      const warn = ph !== undefined && !dazed ? guardOf(q).warn(q, Math.min(ph, 1)) : null;
      return { id: q.id, type: q.type, room: q.room, x: q.x, y: q.y, ph, dazed, warn, sees: !!q.mind?.sees };
    });

/** How to leave a shape on the floor: null when he stands clear of it, else { a: direction, need: metres }. */
function wayOut(w, x, y) {
  if (w.k === 'many') {
    let worst = null;
    for (const part of w.parts) {
      const out = wayOut(part, x, y);
      if (out && (!worst || out.need > worst.need)) worst = out;
    }
    return worst;
  }
  if (w.k === 'circle') {
    const d = Math.hypot(x - w.x, y - w.y);
    const need = w.r + HERO + MARGIN - d;
    return need > 0 ? { a: Math.atan2(y - w.y, x - w.x), need } : null;
  }
  if (w.k === 'band') {
    const d = Math.hypot(x - w.x, y - w.y);
    const pad = HERO + MARGIN;
    if (d <= w.inner - pad || d >= w.r + pad) return null;
    const toIn = d - (w.inner - pad);
    const toOut = w.r + pad - d;
    const a = Math.atan2(y - w.y, x - w.x);
    return toIn < toOut ? { a: a + Math.PI, need: toIn } : { a, need: toOut };
  }
  if (w.k === 'fan') {
    const [dx, dy] = [x - w.x, y - w.y];
    const d = Math.hypot(dx, dy);
    const pad = HERO + MARGIN;
    if (d > w.r + pad) return null;
    let da = Math.atan2(dy, dx) - w.ang;
    da -= Math.PI * 2 * Math.round(da / (Math.PI * 2));
    const half = w.wide / 2;
    const angPad = d > 0.2 ? Math.min(Math.PI / 2, pad / d) : Math.PI;
    if (Math.abs(da) > half + angPad) return null;
    const a = Math.atan2(dy, dx);
    const needOut = w.r + pad - d;
    const needSide = (half + angPad - Math.abs(da)) * Math.max(d, 0.5);
    return needOut <= needSide ? { a, need: needOut } : { a: a + (da >= 0 ? Math.PI / 2 : -Math.PI / 2), need: needSide };
  }
  if (w.k !== 'lane') return null;
  const [c, s] = [Math.cos(w.ang), Math.sin(w.ang)];
  const along = (x - w.x) * c + (y - w.y) * s;
  const side = (y - w.y) * c - (x - w.x) * s;
  const need = w.w / 2 + HERO + MARGIN - Math.abs(side);
  if (need <= 0 || along < -0.6 || along > w.len + 1) return null;
  return { a: w.ang + (Math.PI / 2) * (side < 0 ? -1 : 1), need };
}
const SOON = 0.35; // seconds: a shape he is about to run into counts too
/** Out of a shape he stands in, or back from one that lies across his way. */
function escape(w, p) {
  const now = wayOut(w, p.x, p.y);
  if (now) return now;
  const v = Math.hypot(p.vx, p.vy);
  return v > 1 && wayOut(w, p.x + p.vx * SOON, p.y + p.vy * SOON) ? { a: Math.atan2(-p.vy, -p.vx), need: 0.3 } : null;
}
const free = (g, a, d) => !blockedBy(g, g.p.x + Math.cos(a) * d, g.p.y + Math.sin(a) * d, HERO);

/** The dangers he is aware of, worst first. */
function dangers(g, m, level) {
  const old = m.eyes[0] || [];
  const list = old.filter((q) => q.warn && q.warn.k !== 'field');
  const near = (q) => Math.hypot(q.x - g.p.x, q.y - g.p.y);
  return list.sort((a, b) => b.ph - a.ph || near(a) - near(b)).slice(0, level.follows);
}
/** His error for this one blow: the hand does not tremble, it is wrong once. */
function errorFor(m, q, level, rnd) {
  const key = `${q.id}:${m.blow}`;
  if (m.errorKey !== key)
    Object.assign(m, { errorKey: key, error: (rnd() + rnd() - 1) * 2 * level.aim, comes: rnd(), misread: rnd() < level.lapse });
  return m.error;
}
const ready = (g, id) => g.loadout.tools.includes(id) && !g.cd[id];
const to = (g, o) => packAim(o.x - g.p.x, o.y - g.p.y);
/** The aim is fixed: what gets him out? One thought per tool, the surest first. other: somebody else to use. late: walking is not enough. */
function answer(g, { q, other, late, baiting, quick }) {
  const { p } = g;
  const near = Math.hypot(q.x - p.x, q.y - p.y);
  const lane = q.warn.k === 'lane';
  if (late && g.anchor && Math.hypot(g.anchor.x - p.x, g.anchor.y - p.y) > 2.5) return ['cast', 'anchor', -1];
  if (other && ready(g, 'swap') && quick) return ['cast', 'swap', to(g, other)];
  if (q.type === 'ram' && ready(g, 'tether') && !baiting) return ['cast', 'tether', to(g, q)];
  if (baiting) return null; // the others would save the stone too
  if ((late || quick) && ready(g, 'barrier') && lane) return ['cast', 'barrier', to(g, q)];
  if ((late || quick) && ready(g, 'stasis')) return ['cast', 'stasis', -1];
  if (near < 3.6 && lane && ready(g, 'push')) return ['cast', 'push', to(g, q)];
  return null;
}
/** He still follows: give him something else to follow. a: the way he runs himself. */
function mislead(g, q, a) {
  const { p } = g;
  if (ready(g, 'decoy')) return ['cast', 'decoy', packAim(-Math.cos(a), -Math.sin(a))];
  if (ready(g, 'ping')) return ['cast', 'ping', packAim(-Math.cos(a), -Math.sin(a))];
  if (ready(g, 'push') && Math.hypot(q.x - p.x, q.y - p.y) < 3.4) return ['cast', 'push', to(g, q)];
  return null;
}
function defend(g, m, level, rnd, list) {
  const { p } = g;
  for (const q of list) {
    const out = escape(q.warn, p);
    if (!out) continue;
    const error = errorFor(m, q, level, rnd);
    if (m.misread) return m.comes < 0.5 ? { x: 0, y: 0, focus: false, acts: [] } : null; // he freezes, or goes on with what he was doing
    let a = out.a + error;
    if (!free(g, a, out.need + 0.2)) a = free(g, a + Math.PI, 1) ? a + Math.PI : a;
    const acts = [];
    const sure = q.ph >= 1;
    if (sure && !m.used && m.comes < level.nerve) {
      const late = out.need > 0.55 || !free(g, a, out.need);
      const other = g.guards.find((o) => o.room === g.room && o.id !== q.id && !o.felled && Math.hypot(o.x - p.x, o.y - p.y) < 9);
      const act = answer(g, { q, other, late, baiting: m.baiting, quick: m.comes < level.nerve * 0.6 });
      if (act) acts.push(act);
      m.used = acts.length > 0;
    } else if (!sure && !m.lied && !m.baiting && m.comes < level.nerve * 0.7) {
      const act = mislead(g, q, a);
      if (act) acts.push(act);
      m.lied = acts.length > 0;
    }
    return { x: Math.cos(a), y: Math.sin(a), focus: sure && g.focus > (g.focusOn ? 0 : 12) && m.comes < level.nerve + 0.25, acts };
  }
  return null;
}

/* ---------- where he wants to go ---------- */
const chestsIn = (g, room) => g.loot.filter((c) => g.level.roomAt(c.x, c.y) === room);
/** The nearest room he has not dealt with, counted in doors: he does not know the building, only what joins where he stands. */
function nextRoom(g, m, wants) {
  const { rooms } = g.level;
  if (!rooms[0].next) return rooms.findIndex((r, i) => i && !m.done.has(i) && wants(r)); // laid by hand: one long loop, in this order
  const queue = [Math.max(0, m.lastRoom ?? 0)];
  const known = new Set(queue);
  for (const i of queue) {
    if (i && !m.done.has(i) && wants(rooms[i])) return i;
    for (const n of rooms[i].next) if (!known.has(n)) known.add(n) && queue.push(n);
  }
  return -1;
}
function choose(g, m, plan) {
  if (g.room >= 0) m.lastRoom = g.room;
  if (m.target > 0 && !chestsIn(g, m.target).length && g.strong[m.target] !== 'shut') {
    m.done.add(m.target);
    m[g.level.rooms[m.target].strong ? 'strong' : 'commons']++;
    m.target = 0;
  }
  if (g.strong[g.room] === 'shut') return (m.target = g.room);
  if (!plan.stays && g.armor < 2 && g.value > 0) return (m.target = -1);
  if (m.target) return m.target;
  m.target = m.commons < plan.commons ? nextRoom(g, m, (r) => !r.strong) : -1;
  if (m.target < 0 && m.strong < plan.strong) m.target = nextRoom(g, m, (r) => r.strong);
  return m.target;
}
/** In the building laid by hand every room bars the next one until its own stones are broken. The only way on: even who never baits tries. */
const barred = (g, m) => {
  const { rooms } = g.level;
  return !rooms[0].next && m.target > g.room && g.room > 0 && !g.doors[rooms[g.room].door]?.open;
};
/** Between a guard and a stone, close to the stone. A new pair when this one does not work. */
function baitAt(g, m) {
  const seals = g.seals.filter((s) => s.room === g.room && s.hp > 0);
  const strikers = g.guards.filter((q) => q.room === g.room && !q.felled && guardOf(q).spaced);
  if (!seals.length || !strikers.length) return null;
  if (strikers.every((q) => q.mind.mood === 'calm' || q.mind.mood === 'curious')) {
    const q = strikers[0]; // nobody is after him: he shows himself
    const a = Math.atan2(g.p.y - q.y, g.p.x - q.x);
    const d = Math.hypot(g.p.x - q.x, g.p.y - q.y);
    return d > 4 ? [q.x + Math.cos(a) * 3.5, q.y + Math.sin(a) * 3.5] : null;
  }
  if (g.t > (m.pairT ?? -1)) Object.assign(m, { pairT: g.t + 7, pair: (m.pair ?? -1) + 1 });
  const q = strikers.find((o) => o.st === 'lock' || o.st === 'commit') || strikers[m.pair % strikers.length];
  const byWay = seals.map((s) => [Math.hypot(s.x - g.p.x, s.y - g.p.y), s]).sort((a, b) => a[0] - b[0]);
  const s = byWay[Math.floor(m.pair / 2) % byWay.length][1];
  const a = Math.atan2(q.y - s.y, q.x - s.x) + ((m.pair % 5) - 2) * 0.12; // what failed from here may work from over there
  for (const by of [0, 0.35, -0.35, 0.7, -0.7]) {
    const [x, y] = [s.x + Math.cos(a + by) * 1.9, s.y + Math.sin(a + by) * 1.9];
    if (!blockedBy(g, x, y, HERO)) return [x, y];
  }
  return null;
}
function steer(g, m, [tx, ty], stop = 0.3) {
  const { p } = g;
  const [x, y] = toward(g, p.x, p.y, tx, ty);
  if (Math.hypot(tx - p.x, ty - p.y) < stop) return { x: 0, y: 0 };
  const a = Math.atan2(y - p.y, x - p.x) + (m.tick % 90 < 10 ? m.lurch : 0);
  return { x: Math.cos(a), y: Math.sin(a) };
}

export function person(level, plan) {
  return (g, job, m, rnd) => {
    m.eyes ||= [];
    m.done ||= new Set();
    m.commons ??= 0;
    m.strong ??= 0;
    m.eyes.push(seen(g));
    while (m.eyes.length > level.react * 60) m.eyes.shift();
    if (m.tick % 90 === 0) m.lurch = (rnd() - 0.5) * 2.4; // people are not exact, and it frees them from corners
    const list = dangers(g, m, level);
    if (!list.length) Object.assign(m, { blow: (m.blow || 0) + 1, used: false, lied: false, misread: false });
    if (g.room >= 0 && !(m.read ||= new Set()).has(g.room)) {
      m.read.add(g.room);
      m.readT = g.t + level.look * (g.room ? 1 : 0.5);
    }
    const target = choose(g, m, plan);
    const baiting = (g.strong[g.room] === 'shut' && level.baits) || barred(g, m);
    const spot = baiting && baitAt(g, m);
    m.baiting = !!spot; // his own barrier would save the stone too
    // at the stone he waits until the aim is fixed; from the Shade he walks off at once, it strikes where he stood
    const urgent = list.filter((q) => q.ph >= 1 || !spot || q.warn.k === 'circle');
    const act = defend(g, m, level, rnd, urgent);
    if (act) return act;
    const acts = [];
    if (spot) {
      if (!g.anchor && ready(g, 'anchor') && rnd() < level.nerve * 0.01) acts.push(['cast', 'anchor', -1]);
      return { ...steer(g, m, spot), focus: false, acts };
    }
    if (g.t < m.readT && g.strong[g.room] !== 'shut') return { x: 0, y: 0, focus: false, acts };
    const { exit, rooms } = g.level;
    if (target < 0) return { ...steer(g, m, [exit.x + exit.w / 2, exit.y + exit.h / 2], 0), focus: false, acts };
    const chest = g.room === target && chestsIn(g, target)[0];
    if (!chest && g.strong[g.room] === 'shut') {
      // he does not know what to do here: keeps moving, from corner to corner
      const r = rooms[g.room];
      if (g.t > (m.roamT ?? -1)) Object.assign(m, { roamT: g.t + 2, roam: [r.x + 1.5 + rnd() * (r.w - 3), r.y + 1.5 + rnd() * (r.h - 3)] });
      return { ...steer(g, m, m.roam), focus: false, acts };
    }
    if (chest && ready(g, 'swap') && list.length && Math.hypot(chest.x - g.p.x, chest.y - g.p.y) > 4 && rnd() < level.nerve * 0.04)
      acts.push(['cast', 'swap', packAim(chest.x - g.p.x, chest.y - g.p.y)]);
    return { ...steer(g, m, chest ? [chest.x, chest.y] : rooms[target].entry), focus: false, acts };
  };
}
export const TOOL_IDS = Object.keys(TOOLS);
