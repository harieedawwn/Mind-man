// Plays many rooms with a random bot and checks rules that must always hold.
import { newRun, enterRoom, step, cast, snapshot, W, H, TUNE } from '../src/sim.js';
let dead = 0, out = 0, breaks = 0, secs = 0;
const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } };
for (let run = 0; run < 150; run++) {
  const g = newRun(); g.depth = 1 + (run % 5); enterRoom(g);
  let mx = 1, my = 0;
  for (let i = 0; i < 60 * 90 && g.state === 'play'; i++) {
    if (i % 20 === 0) {
      const goal = g.exit.open && (g.p.carry.length > 1) ? { x: 0.8, y: 7 } : g.cases[0] || { x: 0.8, y: 7 };
      const a = Math.atan2(goal.y - g.p.y, goal.x - g.p.x) + (Math.random() - 0.5) * 2.6; mx = Math.cos(a); my = Math.sin(a);
    }
    if (Math.random() < 0.02) cast(g, ['swap', 'barrier', 'anchor'][i % 3], Math.random() - 0.5, Math.random() - 0.5);
    secs += step(g, { mx, my, focus: i % 200 < 20, aiming: false }, 1 / 60);
    for (const o of [g.p, ...g.guards]) ok(Number.isFinite(o.x + o.y) && o.x > -0.01 && o.x < W + 0.01 && o.y > -0.01 && o.y < H + 0.01, 'inside the room');
    ok(g.focus >= 0 && g.focus <= 100, 'focus range');
    const n = g.guards.filter((q) => q.type !== 'magnet' && q.broken <= 0 && (q.st === 'commit' || q.st === 'fire')).length;
    ok(n <= TUNE.maxCommit, 'attack tokens');
    if (i % 30 === 0) { snapshot(g, true, { tool: 'swap', dx: 1, dy: 0 }); snapshot(g, false, null); }
  }
  if (g.state === 'dead') { dead++; ok(g.cause, 'death has a cause'); } if (g.state === 'out') out++;
  breaks += g.stats.breaks;
}
console.log(`ok  dead ${dead}  out ${out}  timeout ${150 - dead - out}  breaks ${breaks}  avg ${(secs / 150).toFixed(1)}s`);
