// A bot walks the whole loop, baiting attacks into the seals. Checks rules that must always hold.
import { newRun, retry, step, cast, snapshot, TUNE } from '../src/sim.js';
import { HALLS, isFloor, EXIT } from '../src/level.js';
const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } };
const WAY = [[8, 24], [8, 16], [21, 12], [25, 12], [29, 12], [47, 11], [51.5, 11], [56, 11], [70, 17.5], [70, 23], [70, 28.5], [74, 35], [60, 35], [55, 35], [51, 35], [38, 35], [34, 35], [30, 35], [20, 35], [16, 35], [12, 35.5], [3.8, 35.5]];
let done = 0, deaths = 0, time = 0, minGap = 9; const N = 24;
for (let run = 0; run < N; run++) {
  const g = newRun(run % 3); let wp = 0, i = 0, sx = 1, last = -9, seen = new Set(); const rnd = (() => { let s = run * 977 + 13; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  for (; i < 60 * 900 && g.state !== 'out'; i++) {
    if (g.state === 'dead') { ok(g.cause, 'death has a cause'); deaths++; retry(g); }
    const p = g.p, hall = g.hall, seal = g.seals.find((s) => s.hall === hall && s.hp > 0), needPrize = HALLS[hall]?.prize && !g.prize; let tx, ty;
    if (seal && !needPrize && hall > 0) { // stand in front of the seal, step aside when the aim is fixed
      const q = g.guards.find((o) => o.hall === hall && o.type !== 'magnet' && (o.st === 'commit' || o.st === 'lock')) || g.guards.find((o) => o.hall === hall && o.type !== 'magnet');
      const a = Math.atan2(q.y - seal.y, q.x - seal.x); tx = seal.x + Math.cos(a) * 2; ty = seal.y + Math.sin(a) * 2;
      const hot = g.guards.find((o) => o.hall === hall && o.type !== 'magnet' && o.st === 'commit'); if (hot) { if (hot.type === 'stalker') { const b = Math.atan2(p.y - hot.ty, p.x - hot.tx); tx = p.x + Math.cos(b) * 3; ty = p.y + Math.sin(b) * 3; } else { tx = p.x - Math.sin(hot.ang) * 3 * sx; ty = p.y + Math.cos(hot.ang) * 3 * sx; if (!isFloor(tx, ty)) sx = -sx; } }
    } else { while (wp < WAY.length - 1 && Math.hypot(WAY[wp][0] - p.x, WAY[wp][1] - p.y) < 1.2) wp++; [tx, ty] = WAY[wp]; if (needPrize) [tx, ty] = HALLS[hall].prize; }
    const d = Math.hypot(tx - p.x, ty - p.y) || 1, j = i % 90 < 12 ? (rnd() - 0.5) * 3 : 0; let mx = (tx - p.x) / d, my = (ty - p.y) / d; if (d < 0.3) mx = my = 0; [mx, my] = [mx * Math.cos(j) - my * Math.sin(j), mx * Math.sin(j) + my * Math.cos(j)];
    if (rnd() < 0.004) cast(g, ['swap', 'barrier', 'anchor'][i % 3], rnd() - 0.5, rnd() - 0.5);
    time += step(g, { mx, my, focus: i % 400 < 30, aiming: false }, 1 / 60);
    for (const e of g.ev) if (/(slicer|stalker)-fire/.test(e.k)) { if (last > 0) minGap = Math.min(minGap, g.t - last); last = g.t; } g.ev.length = 0;
    for (const o of [g.p, ...g.guards]) ok(Number.isFinite(o.x + o.y) && isFloor(o.x, o.y), 'stays on the floor ' + JSON.stringify([o.x, o.y, o.type]));
    ok(g.focus >= 0 && g.focus <= 100, 'focus range'); if (i % 50 === 0) snapshot(g, { tool: 'swap', dx: 1, dy: 0 });
  }
  if (g.state === 'out') done++; else console.log('stuck', run, 'hall', g.hall, 'wp', wp, g.p.x.toFixed(1), g.p.y.toFixed(1), g.seals.filter((s) => s.hall === g.hall).map((s) => s.hp));
}
ok(done >= N * 0.9, `loop can be finished (${done}/${N})`); ok(minGap > 0.3, 'hits are spaced ' + minGap);
console.log(`ok  finished ${done}/${N}  deaths ${(deaths / N).toFixed(1)} per run  ${(time / N).toFixed(0)}s per run  closest hits ${minGap.toFixed(2)}s apart`);
