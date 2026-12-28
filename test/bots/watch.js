// What must always be true, whoever plays. watch(g) returns a function to call after every tick; it answers with the problem or null.
import { GUARDS, blockedBy } from '../../src/rules.js';
import { segDist } from '../../src/core/math.js';
import { TUNE } from '../../src/content/tuning.js';
const SLACK = 0.05;
const STUCK = 4.2;
const FAR = 1.2; // a goal closer than this is as good as reached
const HELD = 4; // seconds on the way without getting anywhere
const where = (o) => `${o.type || 'hero'} at ${o.x.toFixed(2)}, ${o.y.toFixed(2)}`;

/** The ring of a Lodestar drags friends too: against it nobody gets anywhere. */
const dragged = (g, q) =>
  g.guards.some(
    (o) => o !== q && o.type === 'lodestar' && o.st === 'fire' && Math.hypot(o.x - q.x, o.y - q.y) < GUARDS.lodestar.tune.radius,
  );

/** He is on his way somewhere, by his own will, with nothing that would excuse standing still. */
const walking = (g, q) =>
  q.mind?.going &&
  q.st === 'idle' &&
  !q.felled &&
  !(q.still > 0 || q.shove || g.rope?.a === q || g.rope?.b === q) && // nor would a tool
  !g.bars.some((b) => segDist(q.x, q.y, b.x1, b.y1, b.x2, b.y2) < q.r + 0.6) && // a barrier is there to hold him
  !dragged(g, q) &&
  !(q.broken > 0 || q.crash > 0 || q.mind.beatT > 0) &&
  !(q.mind.mood === 'calm' && q.room !== g.room) &&
  Math.hypot(q.mind.gx - q.x, q.mind.gy - q.y) > FAR;

export function watch() {
  let lastBlow = -Infinity;
  const since = new Map();
  const feet = new Map(); // guard -> where and when he last got anywhere
  let deaths = 0;
  function check(g) {
    for (const e of g.ev) {
      if (e.k !== 'strike' || !GUARDS[e.type].spaced) continue;
      if (g.t - lastBlow < TUNE.gap - 0.05) return `two blows ${(g.t - lastBlow).toFixed(2)}s apart`;
      lastBlow = g.t;
    }
    for (const o of [g.p, ...g.guards]) {
      if (!Number.isFinite(o.x + o.y + o.ang)) return `not a number: ${where(o)}`;
      const what = blockedBy(g, o.x, o.y, o.r, SLACK);
      if (what && (what !== 'bar' || o === g.p)) return `inside a ${what}: ${where(o)}`;
    }
    for (const c of g.loot) if (blockedBy(g, c.x, c.y, 0.05) === 'wall') return `chest inside a wall at ${c.x}, ${c.y}`;
    if (!(g.focus >= 0 && g.focus <= 100)) return `Focus is ${g.focus}`;
    if (g.state === 'dead' && !g.cause) return 'death without a cause';
    if (g.state === 'dead') deaths++;
    for (const id of feet.keys()) if (!g.guards.some((q) => q.id === id)) (feet.delete(id), since.delete(id)); // out of the building for now
    for (const q of g.guards) {
      const at = feet.get(q.id);
      if (!at || !walking(g, q) || Math.hypot(q.x - at.x, q.y - at.y) > 0.5) feet.set(q.id, { x: q.x, y: q.y, t: g.t });
      else if (g.t - at.t > HELD) return `blocked for ${HELD}s on the way to ${q.mind.goal}: ${where(q)}`;
      const now = q.room !== g.room ? 'away' : q.still > 0 ? 'still' : q.broken > 0 ? 'broken' : q.crash > 0 ? 'crash' : q.st;
      const was = since.get(q.id);
      const again = was && q.broken > was.broken; // struck once more in the moment he got up
      if (was) was.broken = q.broken;
      if (was && g.scene) was.t = g.t; // the entrance of the Warden holds everybody, also one who is down
      if (!was || again || was.now !== now || was.hold !== q.time > was.time)
        since.set(q.id, { broken: q.broken, now, t: g.t, time: q.time, hold: q.time > (was?.time ?? 0) });
      else if (now !== 'away' && now !== 'sleep' && g.t - was.t > STUCK) return `${q.type} stuck in ${now} for ${STUCK}s`;
    }
    return null;
  }
  check.deaths = () => deaths;
  return check;
}
