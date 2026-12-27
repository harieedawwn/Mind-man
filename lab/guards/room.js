// The four guards in a real room of the Vault, drawn by the game's own view: he runs his round, they walk, hunt or rage.
import { PLACES, newRun, snapshot } from '../../src/rules.js';
import { clearOf } from '../../src/core/level.js';
import { ACTORS } from '../../src/actors/index.js';
import { makeView } from '../../src/view/view.js';
import { MOODS } from './stage.js';
const TAU = Math.PI * 2;
const HERO = { r: 1.7, v: 2.6 };
const ROUND = 3.6; // metres from the middle at which the guards walk
const PACE = { calm: 0.9, hunting: 1.5, furious: 0 };

/** A room where both circles are free, tried building by building; the same one every time. */
function findPlace() {
  for (let seed = 1; seed < 40; seed++) {
    const g = newRun({ place: PLACES.vault, seed });
    for (const [i, r] of g.level.rooms.entries()) {
      const at = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
      const free = (R, size) => Array.from({ length: 24 }, (_, k) => (k / 24) * TAU).every((a) => clearOf(g.level, at.x + Math.cos(a) * R, at.y + Math.sin(a) * R, size)); // prettier-ignore
      const seen = r.posts.some(([x, y]) => Math.hypot(x - at.x, y - at.y) < 7); // columns in the picture, for size
      if (!r.strong && seen && free(HERO.r, 0.5) && free(ROUND, 0.8)) return { g, room: i, at };
    }
  }
  throw new Error('no room is free enough');
}
export function makeRoom(small) {
  const { g, room, at } = findPlace();
  const view = makeView(g.level);
  if (small) view.quality('medium');
  const base = snapshot(g);
  let cast = [];
  let t = 0;
  let turn = 0; // how far the guards have walked round
  const guards = [];
  return {
    el: view.el,
    show(next) {
      cast = next.guards;
      for (const { def } of cast) ACTORS[def.id] = def;
      guards.length = 0;
      cast.forEach(({ def }, i) => guards.push({ id: `${def.id} ${i}`, type: def.id, room, r: 0.6, p: 0, st: 'idle', hurt: 9, tx: 0, ty: 0, walk: 0, wounds: 0 })); // prettier-ignore
      view.reset();
    },
    size: (w, h, dpr) => view.resize(w, h, dpr),
    draw(dt, mood) {
      t += dt;
      const a = (t * HERO.v) / HERO.r;
      const p = { ...base.p, x: at.x + Math.cos(a) * HERO.r, y: at.y + Math.sin(a) * HERO.r, ang: a + Math.PI / 2, v: HERO.v, walk: t * HERO.v, inv: 0, act: null, actT: 9 }; // prettier-ignore
      const v = PACE[mood];
      turn += (dt * v) / ROUND;
      guards.forEach((q, i) => {
        const b = turn + ((i + 0.5) / 4) * TAU;
        const [x, y] = [at.x + Math.cos(b) * ROUND, at.y + Math.sin(b) * ROUND];
        const toHim = Math.atan2(p.y - y, p.x - x);
        Object.assign(q, MOODS[mood], { x, y, v, walk: q.walk + dt * v, ang: v ? b + Math.PI / 2 : toHim, look: mood === 'calm' ? b + Math.PI / 2 : toHim }); // prettier-ignore
      });
      view.draw({ ...base, t, room, p, guards, loot: [], tele: [], seals: base.seals, bars: [], aim: [] }, dt);
    },
  };
}
