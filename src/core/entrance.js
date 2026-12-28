// The Warden's part of a job: when he steps out, his entrance (nothing else happens in it), the duel, and how it ends.
// How he fights is in guards/warden.js. g.scene = the entrance while it plays, for the picture too.
import { TUNE } from '../content/tuning.js';
import { angDiff, approach, atan2, clamp, cos, dist, sin } from './math.js';
import { drop } from './chests.js';
import { openDoor } from './combat.js';
import { emit } from './events.js';
import { gesture, setMood } from './mood.js';
import { blockedBy, moveBody, placeSafe } from './move.js';
import { believe, isSure, sight } from './senses.js';
import { bringIn } from './threat.js';
const BREATH = 1.1; // seconds between the chest and his steps
const FACE = 5; // metres he keeps to the hero when he stops
const WALK = 3.6; // metres per second
const BEGINS = 0.3; // seconds before he is in the door
const LONG = 2.8;
const BRIEF = 1.3; // from the second time on
const HIS = { kind: 'strongbox', v: 150 }; // what he carried himself

export function callWarden(g) {
  g.hunt.stage = 'called';
  g.hunt.wait = BREATH;
  g.scene = null;
}
export const settled = (g) => g.hunt.stage === 'over';
/** The others keep out of a duel: they stand back and watch. */
export function onlooker(g, q) {
  const { stage, warden } = g.hunt;
  if (q === warden || (stage !== 'duel' && stage !== 'enter')) return false;
  return q.room === g.room && warden.room === g.room && !warden.felled && (stage === 'enter' || isSure(warden.mind));
}

/* ---------- where he comes from ---------- */
/** A door of this room, not the one the hero stands in: [x, y] in the doorway, and the point he walks to. */
function doorway(g) {
  const { p } = g;
  const list = g.doors.filter((d) => d.room === g.room && d.inside && d.link !== g.shutWay);
  const ways = list.map((d) => {
    const [ix, iy] = d.inside;
    const out = dist(d.x - ix, d.y - iy) || 1;
    return { d, from: [d.x + ((d.x - ix) / out) * 1.4, d.y + ((d.y - iy) / out) * 1.4], in: d.inside };
  });
  const entry = g.level.rooms[g.room].entry;
  if (!ways.length) ways.push({ d: null, from: entry, in: entry });
  let best = null;
  let low = Infinity;
  for (const w of ways) {
    const far = dist(w.in[0] - p.x, w.in[1] - p.y);
    if (far < FACE - 0.5) continue;
    const score = Math.abs(far - 9) + (sight(g, ...w.in, p.x, p.y) ? 0 : 4) + (w.in[1] > p.y + 2 ? 3 : 0); // from above he shows his face
    if (score < low) [best, low] = [w, score];
  }
  return best;
}
/** Everybody has finished his blow, and the hero is in a room he can leave. */
function quiet(g) {
  const { p } = g;
  if (g.room < 0 || g.level.rooms[g.room].depth === 0 || g.strong[g.room] === 'shut' || g.lift || p.act === 'hurt') return false;
  return !g.guards.some((q) => q.room === g.room && (q.st === 'commit' || q.st === 'fire') && !q.felled);
}
function begin(g, way) {
  const h = g.hunt;
  const q = h.warden;
  const { p } = g;
  h.stage = 'enter';
  h.times++;
  h.price ||= g.value;
  if (way.d) openDoor(g, g.doors.indexOf(way.d));
  bringIn(g, q, ...way.from, g.room);
  const far = dist(p.x - way.in[0], p.y - way.in[1]);
  const a = atan2(p.y - way.in[1], p.x - way.in[0]);
  let to = way.in;
  for (let on = clamp(far - FACE, 0, 1.5); on > 0; on -= 0.5) {
    const at = [way.in[0] + cos(a) * on, way.in[1] + sin(a) * on];
    if (blockedBy(g, ...at, q.r) || !sight(g, ...way.in, ...at, true)) continue;
    to = at;
    break;
  }
  q.ang = q.mind.look = atan2(way.in[1] - q.y, way.in[0] - q.x) || a;
  Object.assign(q.mind, { mood: 'hunting', why: 'bag', stance: 'stalk', sure: 1, unseen: 0, role: 'press' });
  for (const o of g.guards) {
    if (o.room !== g.room || o === q || o.st !== 'lock') continue;
    Object.assign(o, { st: 'idle', p: 0, time: 0.5 });
    Object.assign(o.mind, { plan: 0, ready: 1 });
  }
  g.scene = { t: 0, long: h.times > 1 ? BRIEF : LONG, id: q.id, by: way.in, to, step: 0 };
  g.buffer = null;
  emit(g, 'warden', q.x, q.y, { id: q.id, type: q.type, times: h.times });
}
/** "brief": he knows this man. "skip": he does not want to see it. Both only shorten. */
export function hurryScene(g, all) {
  if (g.scene) g.scene.long = Math.min(g.scene.long, all ? 0 : BRIEF);
}

/* ---------- the entrance: no blow, no tool, no clock of his runs ---------- */
export function playScene(g, dt) {
  const s = g.scene;
  const q = g.hunt.warden;
  const { p } = g;
  g.t += dt;
  s.t += dt;
  const slow = 1 - approach(9, dt);
  p.vx *= slow;
  p.vy *= slow;
  moveBody(g, p, p.vx * dt, p.vy * dt);
  p.ang += angDiff(atan2(q.y - p.y, q.x - p.x), p.ang) * approach(7, dt);
  q.v = 0;
  if (s.t > BEGINS) stride(g, s, q, dt);
  if (s.t >= s.long) end(g, s, q);
}
/** In through the door, then toward him, then he stands and wants the bag. */
function stride(g, s, q, dt) {
  const m = q.mind;
  const [x, y] = s.step ? s.to : s.by;
  const left = dist(x - q.x, y - q.y);
  const toHim = atan2(g.p.y - q.y, g.p.x - q.x);
  if (left < 0.15 || s.step > 1) {
    if (s.step < 2) s.step++;
    q.ang += angDiff(toHim, q.ang) * approach(6, dt);
    m.look = toHim;
    if (s.step === 2 && !m.beat && s.long - s.t > 0.3) gesture(q, 'want', 1.1);
    return;
  }
  const a = atan2(y - q.y, x - q.x);
  const v = WALK * (s.long < LONG ? 1.6 : 1);
  q.ang += angDiff(a, q.ang) * approach(8, dt);
  m.look = toHim;
  q.v = v;
  q.walk += v * dt;
  if (moveBody(g, q, cos(a) * Math.min(v * dt, left), sin(a) * Math.min(v * dt, left)) && s.t > BEGINS + 0.6) s.step++;
}
function end(g, s, q) {
  if (s.step < 2) placeSafe(g, q, ...s.to);
  g.scene = null;
  g.hunt.stage = 'duel';
  q.v = 0;
  q.ang = atan2(g.p.y - q.y, g.p.x - q.x);
  believe(q.mind, g.p.x, g.p.y);
  Object.assign(q.mind, { ready: TUNE.wardenWaits, plan: 0, unseen: 0, beatT: q.mind.beat ? 0.5 : 0, look: q.ang });
  g.p.inv = Math.max(g.p.inv, TUNE.safeAfterJump);
}

/* ---------- waiting, and the end of the duel ---------- */
export function tickWarden(g, dt) {
  const h = g.hunt;
  const q = h.warden;
  if (h.stage === 'called') {
    if (g.state !== 'play' || (h.wait -= dt) > 0 || !quiet(g)) return;
    const way = doorway(g);
    if (way) begin(g, way);
    return;
  }
  if (h.stage === 'over' && q.paid && q.broken > 0) {
    q.paid = false; // struck from behind with his chest in his arms: it begins again
    setMood(g, q, 'furious', 'hit');
  }
  if (q.felled && !q.emptied) {
    q.emptied = true;
    const own = { ...HIS, seed: Math.imul(g.seed + 7, 2654435761) >>> 0 };
    [...(q.took || []), own].forEach((c, i) => drop(g, c, q.x, q.y, q.ang + 1.2 + i * 2.1));
  }
  if (h.stage === 'duel' && (q.felled || q.paid || q.mind.mood === 'calm')) h.stage = 'over'; // beaten, content, or he lost him
}
