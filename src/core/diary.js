// What really happened in the last jobs played on this device: times, blows, tools, how it ended. It never leaves the device by itself;
// the dev page shows it and copies it. The bots of test/bots/balance.js are corrected by it.
import { TOOLS } from './registry.js';
const KEY = 'mindman.diary';
const KEEP = 40; // jobs
const ONE = 1; // decimals of a second are enough

const round = (v) => Number(v.toFixed(ONE));
const TOOL_OF = { swap: 'swap', barrier: 'barrier', plant: 'anchor' };
const KIT = { decoy: 'decoy', tie: 'tether', push: 'push', ping: 'ping', still: 'stasis' }; // by type of the event "tool"

export function openDiary(storage) {
  let jobs = [];
  try {
    const old = JSON.parse(storage.getItem(KEY));
    if (Array.isArray(old)) jobs = old.filter((o) => o && Array.isArray(o.rooms));
  } catch {
    jobs = []; // nothing there, unreadable or blocked
  }
  let game = null; // the state of the job that is being written
  let job = null;
  let before = 0;
  function begin(g) {
    game = g;
    before = g.t;
    job = { seed: g.seed, heat: g.heat, end: 'left', t: 0, value: 0, deaths: [], tools: {}, rooms: [] };
  }
  function keep() {
    if (jobs.at(-1) !== job) jobs = [...jobs, job].slice(-KEEP);
    try {
      storage.setItem(KEY, JSON.stringify(jobs));
    } catch {
      // full or blocked: the game goes on without it
    }
  }
  return {
    get jobs() {
      return jobs;
    },
    /** After every frame of a job a person plays. */
    hear(events, g) {
      if (g !== game) begin(g);
      if (Object.values(g.cheat).some(Boolean)) job.cheated = true;
      const here = g.level.rooms[g.room >= 0 ? g.room : g.checkpoint];
      if (!here || job.cheated) return;
      let r = job.rooms.find((o) => o.i === g.level.rooms.indexOf(here));
      if (!r) job.rooms.push((r = { i: g.level.rooms.indexOf(here), id: here.id, strong: !!here.strong, t: 0, blows: 0 }));
      r.t += Math.max(0, g.t - before);
      before = g.t;
      for (const e of events) {
        if (e.k === 'hurt') r.blows++;
        const tool = e.k === 'tool' ? KIT[e.type] : TOOL_OF[e.k];
        if (tool) job.tools[tool] = (job.tools[tool] || 0) + 1;
        if (e.k === 'dead') job.deaths.push({ room: here.id, cause: g.cause, value: g.value });
        if (e.k !== 'dead' && e.k !== 'out') continue;
        Object.assign(job, { end: e.k, t: round(g.t), value: g.value });
        for (const o of job.rooms) o.t = round(o.t);
        keep();
      }
    },
    clear() {
      jobs = [];
      job = game = null;
      try {
        storage.removeItem(KEY);
      } catch {
        // blocked
      }
    },
    /** For pasting into the chat: a few lines to read, then everything. */
    text() {
      const out = jobs.filter((o) => o.end === 'out');
      const clean = out.filter((o) => !o.deaths.length);
      const used = Object.keys(TOOLS).map((id) => `${id} ${jobs.filter((o) => o.tools[id]).length}`);
      const causes = {};
      for (const d of jobs.flatMap((o) => o.deaths)) causes[d.cause] = (causes[d.cause] || 0) + 1;
      const time = (strong) => {
        const list = jobs.flatMap((o) => o.rooms.filter((r) => r.i && r.strong === strong).map((r) => r.t)).sort((a, b) => a - b);
        return list.length ? `${list[list.length >> 1]} s` : '-';
      };
      return [
        `${jobs.length} jobs, ${out.length} got out, ${clean.length} of them without dying`,
        `common room ${time(false)}, strongroom ${time(true)} (median)`,
        `jobs that used: ${used.join(', ')}`,
        ...Object.entries(causes).map(([cause, n]) => `${n} x ${cause}`),
        JSON.stringify(jobs),
      ].join('\n');
    },
  };
}
