// The bench: chests stand on it, one is opened. The order of the ten seconds: he works the lock, a slit of light tells how good it is
// (colour, strength and above all length), the lid moves in its own way, the things rise. Nothing here knows what he owns.
import * as T from 'three';
import { clamp, ease, overshoot, scatter } from '../curves.js';
import { makeChest } from './chests.js';
import { figure } from './figures.js';
import { LAMPS, rayPaint, setLamp } from './paint.js';
import { build, clear, tube } from './pile.js';
import { BENCH } from './room.js';

/** By how good the best thing is, 0 to 3. The colour is the last thing that tells: first it is how long the light grows. */
const RANK = [
  { colour: '#c9924e', power: 0.75, tell: 0.35, rays: 0.28 },
  { colour: '#ffc22e', power: 1.7, tell: 0.9, rays: 0.62 },
  { colour: '#b78cff', power: 2.3, tell: 1.55, rays: 0.85 },
  { colour: '#fff3c4', power: 3.0, tell: 2.3, rays: 1.1 },
];
const LOCK = { crate: 1.0, strongbox: 1.35, reliquary: 1.25 };
const LID = { crate: 0.55, strongbox: 0.8, reliquary: 0.75 };
const RISE = 0.55;
const GAP = 0.13; // seconds between two things that rise
const HIGH = 1.32; // metres above the bench where they float
const APART = 1.5;
const SIZE = 0.84;
/** Where the chests wait: the first in the middle, the others to the right, then on the floor. [x, y, z, turn] */
const PLACES = [[0, BENCH.top, BENCH.z, 0], [1.02, BENCH.top, BENCH.z - 0.1, -0.35], [2.05, 0, 0.5, -0.5], [2.15, 0, -0.45, 0.4], [-2.05, 0, 0.35, 0.4], [-2.2, 0, -0.55, -0.2]]; // prettier-ignore
const COINS = 14;
const RAYS = 9;

function makeRays() {
  const g = new T.Group();
  const paint = rayPaint();
  paint.vertexColors = true;
  const blade = new T.BufferGeometry();
  blade.setAttribute('position', new T.Float32BufferAttribute([-0.03, 0, 0, 0.03, 0, 0, 0.13, 1, 0, -0.13, 1, 0], 3));
  blade.setAttribute('color', new T.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0], 3)); // it ends in nothing
  blade.setIndex([0, 1, 2, 0, 2, 3]);
  const blades = Array.from({ length: RAYS }, (_, i) => {
    const o = new T.Mesh(blade, paint);
    o.rotation.z = (i - (RAYS - 1) / 2) * 0.3 + (scatter(i) - 0.5) * 0.12;
    g.add(o);
    return o;
  });
  const slit = new T.Mesh(new T.BoxGeometry(1, 1, 1), rayPaint());
  return { g, paint, blades, slit };
}

/** say(cue) is heard at the moment it is called; took(): the thief takes something. */
export function makeTable(scene, { say, took }) {
  let list = []; // { c: chest, from, k: how far it has moved to its place }
  let state = 'empty';
  let t = 0;
  let run = null; // the opening: { rank, items: [group], ends of the parts }
  let gift = null; // the choice: { picks, t }
  let clock = 0;
  const rays = makeRays();
  scene.add(rays.g, rays.slit);
  rays.g.visible = rays.slit.visible = false;
  const coins = Array.from({ length: COINS }, () => {
    const o = build([tube('#ffc22e', 0.085, 0.085, 0.03, 10, 0, 0, 0)]);
    o.visible = false;
    scene.add(o);
    return o;
  });
  const said = new Set();
  const once = (k) => said.has(k) || (said.add(k), say(k));
  const middle = () => list[0]?.c;

  const itemX = (i, n) => (i - (n - 1) / 2) * (n > 3 ? 1.12 : APART);
  function drop(o) {
    clear(o);
  }
  function forget() {
    for (const o of run?.items || []) drop(o);
    run = gift = null;
    said.clear();
    rays.g.visible = rays.slit.visible = false;
    setLamp(LAMPS - 1, 0, -50, 0, 1, '#000000', 0);
  }
  const api = {
    /** empty: nothing on it. shut: a chest waits. busy: it moves. shown: the things float and he may choose. */
    get state() {
      return state;
    },
    get count() {
      return list.length;
    },
    /** The chests he has, in order. Those that stand already move up; new ones come from `from` ([x, y, z]), one after another. */
    lay(chests, from = null) {
      forget();
      const old = list;
      const wanted = chests.slice(0, PLACES.length);
      list = wanted.map((chest, i) => {
        const at = old.findIndex((o) => o.seed === chest.seed);
        const known = at >= 0 && !old[at].opened ? old.splice(at, 1)[0] : null;
        if (known) return Object.assign(known, { from: known.c.g.position.toArray(), k: 0, wait: 0, high: 0.12 });
        const c = makeChest(chest.kind);
        scene.add(c.g);
        const start = from || [PLACES[i][0], PLACES[i][1], PLACES[i][2]];
        return { c, seed: chest.seed, from: start, k: from ? 0 : 1, wait: from ? i * 0.24 : 0, high: 0.9, new: !!from };
      });
      for (const o of old) drop(o.c.g);
      state = list.length ? 'shut' : 'empty';
    },
    get landed() {
      return list.every((o) => o.k >= 1);
    },
    /** things: { type, icon, key } of each. again: it was open already, so they only rise. */
    open(things, rank, again) {
      forget();
      const c = middle();
      const items = things.map((what) => {
        const o = figure(what);
        o.visible = false;
        scene.add(o);
        return o;
      });
      const lock = LOCK[c.kind] || 1;
      const slit = lock + RANK[rank].tell;
      const lid = slit + (LID[c.kind] || 0.6);
      run = { rank, items, lock, slit, lid, up: lid - 0.12 };
      list[0].opened = true;
      c.wake(true);
      t = again ? run.lid - 0.05 : 0;
      if (again) for (const k of [`home.lock.${c.kind}`, `home.tell.${rank}`, `home.lid.${c.kind}`]) said.add(k);
      state = 'busy';
    },
    /** Those he keeps fly to him, the others fall and are coin. */
    give(picks) {
      gift = { picks, t: 0 };
      state = 'busy';
    },
    spots: (project) => {
      const n = run.items.length;
      const [a, b] = [project(0, 0, 0), project(itemX(1, n) - itemX(0, n), 0, 0)];
      return run.items.map((_, i) => ({
        x: project(itemX(i, n), BENCH.top + HIGH, BENCH.z).x,
        w: Math.min(230, Math.abs(b.x - a.x) * 0.94),
      }));
    },
    /** hand: where his bag is; dt runs faster while the player hurries. Returns how the thief should be: work, wait or null. */
    frame(dt, hand) {
      clock += dt;
      stand(dt);
      if (!run) return null;
      t += dt;
      const c = middle();
      const { lock, slit, lid, rank } = run;
      const R = RANK[rank];
      if (t < lock) {
        once(`home.lock.${c.kind}`);
        c.lock(t / lock);
      } else {
        c.lock(1);
        const k = clamp((t - lock) / (slit - lock), 0, 1);
        once(`home.tell.${rank}`);
        const shake = t < slit ? Math.sin(clock * 47) * k * (0.35 + rank * 0.3) : 0;
        if (t < slit) c.crack(ease(k), shake);
        else {
          once(`home.lid.${c.kind}`);
          c.crack(1, 0);
          c.lid(clamp((t - slit) / (lid - slit), 0, 1));
        }
      }
      glow(R, c);
      things(dt, hand);
      return t < lock ? 'work' : t < lid ? 'wait' : null;
    },
    /** Loading screen: what is only seen for a moment is drawn once. */
    warm(on) {
      rays.g.visible = rays.slit.visible = on;
      for (const o of coins) o.visible = on;
    },
    /** Nothing is shown and nothing is remembered. */
    wipe() {
      forget();
      for (const o of list) drop(o.c.g);
      list = [];
      state = 'empty';
      for (const o of coins) o.visible = false;
    },
  };
  function stand(dt) {
    list.forEach((o, i) => {
      const [x, y, z, turn] = PLACES[i];
      const { g } = o.c;
      if ((o.wait -= dt) > 0) {
        g.visible = false;
        return;
      }
      g.visible = true;
      const before = o.k;
      o.k = Math.min(1, o.k + dt / 0.42);
      if (before < 1 && o.k >= 1 && o.new) {
        o.new = false;
        o.hit = 0;
        say(`home.set.${o.c.kind}`);
      }
      const k = o.k;
      const [fx, fy, fz] = o.from;
      o.hit = (o.hit ?? 9) + dt;
      const squash = 1 - 0.1 * Math.max(0, 1 - o.hit / 0.16);
      const hop = o.c.restless && k >= 1 && !o.opened ? restless(clock + i * 0.9) : 0;
      g.position.set(fx + (x - fx) * k, fy + (y - fy) * k + 4 * k * (1 - k) * o.high + hop * 0.12, fz + (z - fz) * k);
      g.rotation.set(0, turn * k + (1 - k) * (o.high > 0.5 ? 4 : 0) + hop * 0.12, hop * 0.07);
      g.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    });
  }
  function glow(R, c) {
    const { lock, slit, lid, rank } = run;
    const grow = ease(clamp((t - lock) / (slit - lock), 0, 1));
    const open = ease(clamp((t - slit) / (lid - slit), 0, 1));
    const fade = 1 - 0.55 * clamp((t - lid) / 1.2, 0, 1);
    const gone = gift ? 1 - clamp(gift.t / 0.5, 0, 1) : 1;
    const pulse = 1 + Math.sin(clock * 5) * 0.05;
    const [w, d, y] = c.slit;
    const power = R.power * 1.25 * (0.5 * grow + 0.5 * open) * fade * gone * pulse;
    setLamp(LAMPS - 1, BENCH.x, BENCH.top + c.high + 0.35, BENCH.z + 0.15, 2.4 + rank * 0.8, R.colour, power);
    rays.g.visible = rays.slit.visible = t > lock && gone > 0;
    rays.slit.position.set(BENCH.x, BENCH.top + y + grow * 0.025, BENCH.z);
    rays.slit.scale.set(w, 0.03 + grow * 0.05, d);
    rays.slit.material.color.set(R.colour);
    rays.slit.material.opacity = 0.95 * grow * gone;
    rays.g.position.set(BENCH.x, BENCH.top + y, BENCH.z - 0.05);
    rays.paint.color.set(R.colour);
    rays.paint.opacity = (0.3 + 0.2 * open) * grow * fade * gone;
    rays.blades.forEach((b, i) => {
      const long = R.rays * (0.75 * grow + 1.5 * open) * (0.75 + 0.5 * scatter(i + 3) + 0.08 * Math.sin(clock * 1.7 + i * 2));
      b.scale.set(0.7 + open * 0.9, long, 1);
      b.rotation.z = (i - (RAYS - 1) / 2) * (0.22 + open * 0.1) + Math.sin(clock * 0.4 + i) * 0.05;
    });
  }
  function things(dt, hand) {
    const n = run.items.length;
    if (gift) gift.t += dt;
    const c = middle();
    run.items.forEach((o, i) => {
      const k = clamp((t - run.up - i * GAP) / RISE, 0, 1);
      o.visible = k > 0;
      if (!o.visible) return;
      if (k > 0) once(`home.rise.${i}`);
      const e = overshoot(k);
      const x = itemX(i, n) * ease(k);
      const y = BENCH.top + c.high * 0.5 + (HIGH - c.high * 0.5) * e + Math.sin(clock * 1.8 + i * 1.3) * 0.025;
      o.position.set(x, y, BENCH.z + 0.1);
      o.scale.setScalar(SIZE * Math.min(1, 0.15 + e * 0.85));
      o.rotation.set(-0.14, (1 - k) * 5 + Math.sin(clock * 0.9 + i) * 0.3, 0);
      if (gift) leave(o, i, x, y, hand);
    });
    if (!gift && t > run.up + (n - 1) * GAP + RISE && state === 'busy') state = 'shown';
    if (!gift) return;
    spill();
    if (gift.t > 0.95) {
      for (const o of coins) o.visible = false;
      forget();
      state = 'empty';
    }
  }
  function leave(o, i, x, y, hand) {
    if (gift.picks.includes(i)) {
      const k = clamp((gift.t - 0.12) / 0.5, 0, 1);
      const e = k * k * (3 - 2 * k);
      if (k >= 1 && !gift.took) took((gift.took = true));
      o.position.set(x + (hand.x - x) * e, y + (hand.y - y) * e + Math.sin(k * Math.PI) * 0.35, BENCH.z + 0.1 + (hand.z - BENCH.z) * e);
      o.scale.setScalar(SIZE * (gift.t < 0.12 ? 1.12 : 1 - 0.8 * e));
      o.rotation.y += k * 7;
      o.visible = k < 1;
    } else {
      const k = clamp(gift.t / 0.3, 0, 1);
      o.position.y = y - k * k * (HIGH - 0.15);
      o.scale.setScalar(SIZE * (1 - 0.6 * k));
      o.visible = k < 1;
    }
  }
  /** What the others were worth: coins that jump off the bench toward his purse at the top left. */
  function spill() {
    const from = run.items.map((_, i) => i).filter((i) => !gift.picks.includes(i));
    coins.forEach((o, j) => {
      const k = clamp((gift.t - 0.26 - scatter(j) * 0.16) / 0.5, 0, 1);
      o.visible = k > 0 && k < 1 && from.length > 0;
      if (!o.visible) return;
      const x = itemX(from[j % from.length], run.items.length);
      const e = k * k;
      o.position.set(
        x + (scatter(j + 5) - 0.5) * 0.7 * ease(k) + (-3.4 - x) * e,
        BENCH.top + 0.1 + Math.sin(ease(k) * 2) * 0.55 + e * 1.9,
        BENCH.z + 0.3,
      );
      o.rotation.set(k * 9 + j, j, k * 5);
    });
  }
  return api;
}
/** Every now and then it hops: what is inside does not like to wait. */
const restless = (clock) => {
  const t = clock % 2.6;
  return t < 0.5 ? Math.abs(Math.sin(t * 12.57)) * (1 - t * 2) : 0;
};
