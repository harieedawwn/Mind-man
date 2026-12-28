// Plain copies of what a renderer needs. The view draws snapshots and never touches the state.
import { TUNE } from '../content/tuning.js';
import { guardOf, TOOLS } from './registry.js';
import { atRest } from './families.js';
import { angDiff, dist } from './math.js';
const PHASE = { lock: 0, commit: 1, fire: 2 };

/** How he holds himself, in one word: what his body should say when he is not in the middle of a blow. */
function stanceOf(q) {
  if (q.felled) return 'felled';
  if (q.st === 'sleep' || !q.mind) return 'kneel';
  if (q.broken > 0 || q.crash > 0) return 'dazed';
  if (atRest(q)) return q.mind.due ? 'stir' : 'rest';
  return q.mind.beat || q.mind.stance;
}
function pose(q) {
  const def = guardOf(q);
  const own = {
    id: q.id,
    type: q.type,
    family: q.family,
    carries: !!q.outsider && !q.emptied, // a thief who stayed has a chest with him until he falls
    room: q.room,
    x: q.x,
    y: q.y,
    r: q.r,
    ang: q.ang,
    v: q.v,
    walk: q.walk,
    hurt: q.hurt,
    tx: q.tx,
    ty: q.ty,
    mood: q.mind?.mood ?? 'calm',
    look: atRest(q) ? q.ang : (q.mind?.look ?? q.ang),
    stance: stanceOf(q),
    still: q.still > 0,
    wounds: q.wounds || 0, // 2: his armour is broken
  };
  if (def.move) own.move = def.move; // how the body does it: actors/moves.js
  const blow = def.blow?.(q);
  if (blow) own.blow = blow;
  if (q.close) own.close = true;
  const act = def.disguise?.(q);
  if (act) return { ...own, ...act };
  if (q.broken > 0) return { ...own, st: 'broken', p: 1 - q.broken / TUNE.stagger };
  if (q.crash > 0) return { ...own, st: 'crash', p: 1 - q.crash / def.tune.crash };
  return { ...own, st: q.st, p: q.p };
}
/** Warnings on the floor, one shape per kind of danger. */
function warnings(g) {
  const list = [];
  for (const q of g.guards) {
    const ph = PHASE[q.st];
    if (ph === undefined || q.broken > 0 || q.crash > 0) continue;
    const shape = guardOf(q).warn?.(q, ph);
    if (shape) list.push({ ...shape, id: q.id, ph, p: q.p });
  }
  return list;
}
/** What the tools have put into the room. */
const kitView = (g) => ({
  decoys: g.decoys.map((d) => ({
    x: d.x,
    y: d.y,
    ang: d.ang,
    v: d.still > 0 ? 0 : d.v,
    walk: d.walk,
    still: d.still > 0,
    life: d.life / d.full,
  })),
  rope: g.rope && { x: g.rope.a.x, y: g.rope.a.y, x2: g.rope.b.x, y2: g.rope.b.y, len: g.rope.len, life: g.rope.life / g.rope.full },
  bell: g.bell && { x: g.bell.x, y: g.bell.y, waits: g.bell.waits },
  held: g.worn.held > 0,
  veil: g.worn.veil > 0,
});
/** The entrance, for camera and light: how far it is, and who it is about. */
function stage(g, s) {
  const q = g.hunt.warden;
  return { t: s.t, long: s.long, x: q.x, y: q.y };
}
/** aim: { tool, ang } while a tool is held, ang null when it has no direction yet. */
export function snapshot(g, aim = null) {
  const p = g.p;
  return {
    t: g.t,
    room: g.room,
    focusOn: g.focusOn,
    exit: g.value > 0,
    threat: g.threat,
    scene: g.scene && stage(g, g.scene),
    lift: g.lift && { x: g.lift.x, y: g.lift.y, k: g.lift.t / TUNE.lift },
    duel: g.hunt.stage === 'duel' && g.hunt.warden.room === g.room ? { x: g.hunt.warden.x, y: g.hunt.warden.y } : null,
    waiting: g.t > 0 ? [] : [g.hunt.warden, ...g.hunt.pairs.flatMap((o) => o.who)].map(pose), // built while loading, seen later
    p: { x: p.x, y: p.y, ang: p.ang, v: dist(p.vx, p.vy), walk: p.walk, inv: p.inv, act: p.act, actT: p.actT, prize: g.prize, bag: g.bag },
    guards: g.guards.map(pose),
    columns: g.columns.map((c) => ({ x: c.x, y: c.y, hp: c.hp, age: c.age, ang: c.ang })),
    tele: warnings(g),
    seals: g.seals.map((s) => ({
      x: s.x,
      y: s.y,
      hp: s.hp,
      full: s.full,
      age: s.age,
      ang: s.ang,
      live: s.room === g.room && (!g.level.rooms[s.room].prize || g.prize),
    })),
    doors: g.doors.map((d) => ({ x: d.x, y: d.y, axis: d.axis, lift: d.lift })),
    loot: g.loot.map((c) => ({
      x: c.x,
      y: c.y,
      v: c.v,
      prize: c.prize,
      kind: c.kind,
      age: c.loose ? g.t - c.born : 9,
      fromX: c.fromX,
      fromY: c.fromY,
    })),
    bars: g.bars.map((b) => ({ ...b, life: b.life / b.full })),
    anchor: g.anchor && { ...g.anchor, life: g.anchor.life / g.anchor.full },
    kit: kitView(g),
    things: g.things?.length
      ? g.things.map((o) => ({
          id: o.id,
          k: o.k,
          x: o.x,
          y: o.y,
          z: o.z,
          ang: o.ang,
          spin: o.spin,
          x2: o.x2,
          y2: o.y2,
          open: o.open,
          life: o.full ? o.t / o.full : 1,
        }))
      : [], // what moves throw or leave: view/missiles.js
    aim: aim ? TOOLS[aim.tool]?.aim?.(g, aim.ang) || [] : [],
  };
}

const JUMP = 0.8; // further than anything moves in one tick: a teleport, not a walk
function between(a, b, k) {
  if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > JUMP) return b;
  const o = { ...b, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  if (b.z !== undefined && a.z !== undefined) o.z = a.z + (b.z - a.z) * k;
  if (b.ang !== undefined) o.ang = a.ang + angDiff(b.ang, a.ang) * k;
  if (b.spin !== undefined && a.spin !== undefined) o.spin = a.spin + (b.spin - a.spin) * k;
  if (b.look !== undefined) o.look = a.look + angDiff(b.look, a.look) * k;
  if (a.blow && b.blow) o.blow = { ...b.blow, x: a.blow.x + (b.blow.x - a.blow.x) * k, y: a.blow.y + (b.blow.y - a.blow.y) * k };
  if (b.walk !== undefined) o.walk = a.walk + (b.walk - a.walk) * k;
  return o;
}
/** The picture between two ticks, so screens that are not at 60 Hz move smoothly. */
export function blend(a, b, k) {
  if (!a || b.t < a.t || k >= 1) return b;
  const old = new Map(a.guards.map((q) => [q.id, q]));
  const warned = new Map(a.tele.map((w) => [w.id, w]));
  const items = a.things?.length && b.things?.length ? new Map(a.things.map((o) => [o.id, o])) : null;
  return {
    ...b,
    t: a.t + (b.t - a.t) * k,
    p: between(a.p, b.p, k),
    guards: b.guards.map((q) => (old.has(q.id) ? between(old.get(q.id), q, k) : q)),
    tele: b.tele.map((w) => (warned.get(w.id)?.ph === w.ph ? between(warned.get(w.id), w, k) : w)),
    things: items ? b.things.map((o) => (items.has(o.id) ? between(items.get(o.id), o, k) : o)) : b.things || [],
  };
}
