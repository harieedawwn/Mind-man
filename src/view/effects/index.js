// Registry of effects. A new one: one file here, one line below.
// Shape: { id, life (seconds), on: { event or event.type (or .tool): (e) => fields to add }, draw(f, k, kit) }
//   f = the event's fields plus age and seed; k = age / life; kit = { decal, rock, puff }
// An event looks for "strike.headsman" first, then for "strike". A strike with a `move` looks only for "strike.<move>".
import column from './column.js';
import crack from './crack.js';
import dust from './dust.js';
import fell from './fell.js';
import gold from './gold.js';
import graze from './graze.js';
import hit from './hit.js';
import kit from './kit.js';
import rubble from './rubble.js';
import slam from './slam.js';
import warp from './warp.js';
import wave from './wave.js';

export const EFFECTS = [crack, column, slam, rubble, hit, dust, fell, warp, gold, graze, kit, wave];

export function makeEffects(kit) {
  let live = [];
  let now = 0;
  const waiting = [];
  return {
    list: EFFECTS,
    clear() {
      live = [];
    },
    /** Begins at the next frame. */
    start(e) {
      for (const def of EFFECTS) {
        const make =
          def.on[`${e.k}.${e.move}`] || (e.k === 'strike' && e.move ? null : def.on[`${e.k}.${e.type || e.tool}`] || def.on[e.k]);
        if (make) waiting.push({ ...e, ...make(e), def, age: 0, seed: null });
      }
    },
    /** One effect by hand, for the dev page and tests. fields may set the age it starts at. */
    play: (def, fields) => waiting.push({ age: 0, seed: null, ...fields, def }),
    draw(dt, t) {
      now = t;
      for (const f of live) f.age += dt;
      for (const f of waiting.splice(0)) {
        f.seed ??= (now * 37) % 10;
        live.push(f);
      }
      live = live.filter((f) => f.age < (f.life || f.def.life));
      for (const f of live) {
        kit.begin();
        f.def.draw(f, f.age / (f.life || f.def.life), kit);
      }
    },
  };
}
