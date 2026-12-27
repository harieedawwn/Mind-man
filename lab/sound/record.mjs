// Writes job.json: one bot job as the ear and the map of the page need it. node lab/sound/record.mjs [job number]
// The events are kept, not the replay code, because a code stops working when the rules change.
import { writeFileSync } from 'node:fs';
import { GUARDS, PLACES, decode, newRun, playback, step } from '../../src/rules.js';
import { sight } from '../../src/core/senses.js';
import { jobAt, runJob } from '../../test/bots/job.js';
const n = Number(process.argv[2] ?? 71);
const EVERY = 6; // ticks between two pictures
const { code } = runJob(jobAt(n));
const rec = decode(code);
const g = newRun({ ...rec.setup, place: PLACES[rec.setup.place] });
const types = Object.keys(GUARDS);
const r2 = (v) => Math.round(v * 100) / 100;
const events = [];
const frames = [];
const next = playback(rec);
let tick = 0;
for (let input = next(); input; input = next(), tick++) {
  step(g, input);
  for (const { k, x, y, type, id, mood, ang } of g.ev) {
    const { p } = g;
    const e = { t: r2(tick / 60), k, dx: r2(x - p.x), dy: r2(y - p.y), type, id, mood, ang: ang === undefined ? ang : r2(ang) };
    if (!sight(g, x, y, p.x, p.y)) e.wall = 1;
    if (g.focusOn) e.slow = 1;
    events.push(e);
  }
  g.ev.length = 0;
  if (tick % EVERY) continue;
  const near = (o) => Math.abs(o.x - g.p.x) < 16 && Math.abs(o.y - g.p.y) < 10;
  frames.push([
    r2(g.p.x),
    r2(g.p.y),
    g.focusOn ? 1 : 0,
    g.guards.filter(near).map((q) => [types.indexOf(q.type), r2(q.x), r2(q.y), r2(q.ang), q.felled || q.broken > 0 ? 'down' : q.st]),
    g.seals.filter((s) => s.hp > 0 && near(s)).map((s) => [r2(s.x), r2(s.y)]),
    g.loot.filter(near).map((c) => [r2(c.x), r2(c.y)]),
  ]);
}
const rooms = g.level.rooms.map(({ x, y, w, h }) => [x, y, w, h].map(r2));
const posts = g.level.posts.map((o) => [r2(o.x), r2(o.y), r2(o.r)]);
const doors = g.doors.map((d) => [r2(d.x), r2(d.y), d.axis]);
writeFileSync(
  new URL('job.json', import.meta.url),
  JSON.stringify({ job: n, seconds: r2(tick / 60), every: EVERY / 60, types, events, frames, rooms, posts, doors, code }),
);
console.log(`job ${n}: ${(tick / 60).toFixed(0)} s, ${events.length} events`);
