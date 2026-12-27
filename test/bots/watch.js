// What must always be true, whoever plays. watch(g) returns a function to call after every tick; it answers with the problem or null.
import { GUARDS, blockedBy } from '../../src/rules.js';
import { TUNE } from '../../src/content/tuning.js';
const SLACK = 0.05;
const STUCK = 4.2;
const where = (o) => `${o.type || 'hero'} at ${o.x.toFixed(2)}, ${o.y.toFixed(2)}`;

export function watch() {
  let lastBlow = -Infinity;
  const since = new Map();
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
    for (const q of g.guards) {
      const now = q.room !== g.room ? 'away' : q.broken > 0 ? 'broken' : q.crash > 0 ? 'crash' : q.st;
      const was = since.get(q.id);
      if (!was || was.now !== now || was.hold !== q.time > was.time)
        since.set(q.id, { now, t: g.t, time: q.time, hold: q.time > (was?.time ?? 0) });
      else if (now !== 'away' && now !== 'sleep' && g.t - was.t > STUCK) return `${q.type} stuck in ${now} for ${STUCK}s`;
    }
    return null;
  }
  check.deaths = () => deaths;
  return check;
}
