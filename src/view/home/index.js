// His home as a picture: a scene of its own beside the building, with its own camera, lamps and body. ui/home decides what he does there.
import * as T from 'three';
import { CEL } from '../palette.js';
import { clamp } from '../curves.js';
import { makeCasting } from '../quality.js';
import { entry, pictureOf } from '../../growth/index.js';
import { oneOfEach } from './chests.js';
import { figure, medal, plate } from './figures.js';
import { makeTable } from './opening.js';
import { LAMPS, setLamp } from './paint.js';
import { build, chalk, clear, moved } from './pile.js';
import { BENCH, ROOM, SPOTS, firstThings, shell } from './room.js';
import { COMFORT, LIGHTS, STEPS } from './steps.js';
import { makeThief } from './thief.js';
import { HIDEOUT } from '../../content/hideout/index.js';

const STATION = Object.fromEntries(HIDEOUT.map((s) => [s.id, s.station]));
const FLAME = '#ffa64c';
const LANDS = 0.45; // seconds until a new piece stands
const MOVE = 5.5; // how quickly the camera follows
const SKY = 1.25;
const GRATE = 0.75;
const HUSH = 0.62; // how much of the room's light steps back while a chest is opened
const SHEET = 0.42; // part of the screen the sheet of a station covers, on the right

export function makeDen(gl) {
  const scene = new T.Scene();
  scene.background = new T.Color(CEL.bg);
  const sky = new T.HemisphereLight('#8a86ad', '#3b3840', SKY);
  scene.add(sky);
  const casting = makeCasting(scene);
  const sun = new T.DirectionalLight('#cfd6ff', GRATE); // what comes through a grate high up on the left
  sun.position.set(-7, 14, 8);
  sun.castShadow = true;
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 40 });
  scene.add(sun, sun.target);
  const cam = new T.PerspectiveCamera(CEL.fov, 1, 1, 100);
  const cues = [];
  const thief = makeThief(scene);
  const table = makeTable(scene, { say: (k) => cues.push(k), took: thief.took });
  scene.add(shell());
  const chalkPaint = new T.LineBasicMaterial({ color: '#f3e6c4', transparent: true });
  let still = null; // all that stands in the room
  let extra = null; // medals on the tool wall
  let ghost = null;
  let fresh = null; // { g, t }: the piece that was just bought
  let shown = '';
  let clock = 0;
  let hush = 0; // 0 to 1: the room holds its breath
  let size = [1, 1];
  let at = 'room';
  let lit = [];
  const eye = { x: 0, y: 1, z: 0, half: 3, pitch: 0.55 };

  /** What he keeps, on the walls and shelves: the parts of plate things. */
  function kept(owned) {
    const out = [];
    const put = (type, id, x, y, z, s, ry = 0) => out.push(...moved(plate(type, entry(type, id).icon), x, y, z, ry, s));
    const wall = ROOM.back;
    Object.keys(owned.relics).slice(0, 7).forEach((id, i) => put('relic', id, -0.55 + i * 0.3, 1.24 + 0.14, wall + 0.24, 0.27, 0.15)); // prettier-ignore
    const goods = [...new Set(owned.goods)];
    const high = owned.home.includes('loose-set');
    goods.slice(0, high ? 14 : 7).forEach((id, i) => put('goods', id, -0.55 + (i % 7) * 0.3, high && i < 7 ? 1.95 : high ? 0.75 : 0.98 - 0.12, wall + (high && i < 7 ? 0.24 : 0.42), 0.25, -0.12)); // prettier-ignore
    const worn = new Set(owned.worn.gear.map((g) => g.id));
    Object.keys(owned.gear).filter((id) => !worn.has(id)).slice(0, 5).forEach((id, i) => put('gear', id, -5.25 + i * 0.32, 1.62, -2.42, 0.42, 0.3)); // prettier-ignore
    return out;
  }
  function medals(owned) {
    const g = new T.Group();
    owned.tools.forEach((id, i) => {
      const change = owned.worn.changes[id];
      const key = change ? `${id}.${change}` : id;
      const m = medal(change ? pictureOf('change', key) : pictureOf('tool', id), key);
      const n = Math.max(3, owned.tools.length);
      const two = n > 4;
      const per = two ? Math.ceil(n / 2) : n;
      const [col, line] = two ? [i % per, Math.floor(i / per)] : [i, 0];
      const s = two ? 0.42 : 0.5;
      m.position.set(-2.35 + (col - (per - 1) / 2) * (1.85 / per), two ? 1.85 - line * 0.46 : 1.62, ROOM.back + 0.16);
      m.scale.setScalar(s);
      m.rotation.x = -0.08;
      g.add(m);
    });
    return g;
  }
  const den = {
    table: {
      get state() {
        return table.state;
      },
      lay: (chests) => table.lay(chests),
      /** items as growth has them. */
      open: (items, rank, again) =>
        table.open(
          items.map(({ type, id }) => ({ type, key: id, icon: pictureOf(type, id) })),
          rank,
          again,
        ),
      give: (picks) => table.give(picks),
      /** Where the chest he opens next stands on the screen. */
      middle: () => project(BENCH.x, BENCH.top + 0.3, BENCH.z + 0.3, SPOTS.opening),
      spots: () => table.spots((x, y, z) => project(x, y, z, SPOTS.opening)),
    },
    /** Has he arrived, and are the chests down? */
    get settled() {
      return thief.still && table.landed;
    },
    scene,
    quality(level) {
      sun.castShadow = level.shadow > 0;
      sun.shadow.mapSize.setScalar(Math.max(1024, level.shadow / 2) || 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      casting({ ...level, solid: level.shadow > 0 });
    },
    resize(w, h) {
      size = [w, h];
      cam.aspect = w / h;
    },
    /** Makes the room true. ghost: the step that waits as a drawing. fresh: the step he just bought. */
    show(owned, now = {}) {
      const key = JSON.stringify([owned.home, owned.tools, owned.worn, owned.relics, owned.goods, Object.keys(owned.gear), now]);
      if (key === shown) return;
      shown = key;
      for (const g of [still, extra, ghost, fresh?.g]) clear(g);
      fresh = ghost = null;
      const mine = owned.home.filter((id) => id !== now.fresh);
      const stations = new Set(owned.home.map((id) => STATION[id]));
      lit = Object.keys(LIGHTS).filter((s) => stations.has(s));
      const parts = [
        ...firstThings(),
        ...mine.flatMap((id) => STEPS[id]),
        ...lit.flatMap((s) => LIGHTS[s][0]),
        ...COMFORT.filter(([n]) => owned.home.length >= n).flatMap(([, list]) => list),
        ...kept(owned),
      ];
      scene.add((still = build(parts)), (extra = medals(owned)));
      if (now.fresh && STEPS[now.fresh]) scene.add((fresh = { g: build(STEPS[now.fresh]), t: 0 }).g);
      if (now.ghost) scene.add((ghost = chalk(STEPS[now.ghost], chalkPaint)));
    },
    /** He is home. brought: chests he comes in with; they are the last ones in the list. */
    enter(owned, brought, drawing) {
      shown = '';
      den.show(owned, { ghost: drawing });
      table.wipe();
      at = 'room';
      aim(1, true);
      if (brought) {
        thief.go(SPOTS.door.stand, true);
        thief.go(SPOTS.bench.stand, false, [4.3, -1.3]); // past the map table
        den.waiting = owned.chests;
        thief.carry(owned.chests.slice(-brought).reduce((n, c) => n + 60 + c.v, 120));
      } else {
        thief.go(SPOTS.bench.stand, true);
        thief.carry(0);
        table.lay(owned.bench ? [owned.bench.chest, ...owned.chests] : owned.chests);
        den.waiting = null;
      }
    },
    cost: { calls: 0, triangles: 0 }, // of the last picture
    waiting: null,
    /** null: the whole room. */
    look(id) {
      at = id || 'room';
      const { stand } = SPOTS[at];
      if (den.waiting && id) putDown(true);
      if (stand) thief.go(stand);
    },
    /** Where a finger finds this station in the room: middle and size on the screen. */
    spot(id) {
      const { look, size: [w, h] } = SPOTS[id]; // prettier-ignore
      const [a, b] = [-w / 2, w / 2].map((by) => project(look[0] + by, look[1], look[2], SPOTS.room));
      const up = project(look[0], look[1] + h / 2, look[2], SPOTS.room);
      return { x: (a.x + b.x) / 2, y: a.y, w: b.x - a.x, h: (a.y - up.y) * 2 };
    },
    /** dt: time of the table, hurried or not. real: time of everything else. Returns the cues that are due. */
    draw(dt, real = dt) {
      clock += real;
      if (den.waiting && thief.still) putDown();
      aim(1 - Math.exp(-real * MOVE));
      const opening = at === 'opening' && table.state !== 'shut' && table.state !== 'empty';
      hush += ((opening ? 1 : 0) - hush) * (1 - Math.exp(-dt * 4));
      lights();
      const mood = table.frame(dt, thief.hand());
      thief.frame(real, mood);
      if (fresh) land(real);
      if (ghost) chalkPaint.opacity = 0.4 + 0.35 * Math.sin(clock * 2.6) ** 2;
      gl.render(scene, cam);
      Object.assign(den.cost, { calls: gl.info.render.calls, triangles: gl.info.render.triangles });
      return cues.splice(0);
    },
    /** Loading screen: everything that can be seen here is drawn once. */
    warm() {
      const all = oneOfEach();
      const medalOne = medal('', 'none');
      const lines = chalk(STEPS['merge-table'], chalkPaint);
      const item = figure({ type: 'relic', icon: entry('relic', 'glass-key').icon });
      if (!still) scene.add((still = build(firstThings())));
      scene.add(all, medalOne, lines, item);
      table.warm(true);
      aim(1, true);
      thief.frame(0.016, null);
      gl.render(scene, cam);
      gl.render(scene, cam);
      table.warm(false);
      for (const o of [all, medalOne, lines, item]) clear(o);
      shown = '';
    },
  };
  function putDown(quick) {
    const list = den.waiting;
    den.waiting = null;
    thief.carry(0);
    table.lay(list, quick ? null : [thief.p.x, 0.9, thief.p.y]);
  }
  function lights() {
    const left = 1 - HUSH * hush;
    if (extra) extra.visible = hush < 0.5; // the medals on the wall would be taken for things that rose
    sky.intensity = SKY * left;
    sun.intensity = GRATE * left;
    const flicker = (i) => left * (1 + 0.05 * Math.sin(clock * 9 + i * 2) + 0.04 * Math.sin(clock * 23 + i));
    setLamp(0, -1.2, BENCH.top + 0.75, BENCH.z + 0.55, 5.2, FLAME, 1.5 * flicker(0));
    setLamp(1, 4.6, 1.2, ROOM.back + 0.5, 4.2, '#ffc985', 0.95 * left);
    for (let i = 2; i < LAMPS - 1; i++) {
      const lamp = lit[i - 2] && LIGHTS[lit[i - 2]][1];
      if (lamp) setLamp(i, ...lamp, FLAME, 1.25 * flicker(i));
      else setLamp(i, 0, -50, 0, 1, '#000000', 0);
    }
  }
  function land(dt) {
    fresh.t += dt;
    const k = clamp(fresh.t / LANDS, 0, 1);
    fresh.g.position.y =
      (1 - k * k) * 0.9 + (k >= 1 ? Math.max(0, 0.06 * Math.sin((fresh.t - LANDS) * 16) * (1 - (fresh.t - LANDS) * 5)) : 0);
    fresh.g.visible = k > 0.05;
  }
  /** Where the camera would stand for a spot: the station in the free part of the screen, the whole room on any shape. */
  function wanted(spot) {
    const { look, half, pitch } = spot;
    const wide = spot === SPOTS.room ? Math.max(half, 6.0 / cam.aspect) : spot === SPOTS.opening ? Math.max(half, 2.35 / cam.aspect) : half;
    const aside = spot === SPOTS.room || spot === SPOTS.opening ? 0 : wide * cam.aspect * SHEET;
    return { x: look[0] + aside, y: look[1], z: look[2], half: wide, pitch };
  }
  function set(to) {
    const D = to.half / Math.tan((CEL.fov * Math.PI) / 360);
    cam.position.set(to.x, to.y + Math.sin(to.pitch) * D, to.z + Math.cos(to.pitch) * D);
    cam.near = D * 0.5;
    cam.far = D * 1.8 + 6;
    cam.lookAt(to.x, to.y, to.z);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  function aim(k, cut) {
    const to = wanted(SPOTS[at]);
    for (const n in eye) eye[n] += (to[n] - eye[n]) * (cut ? 1 : k);
    set(eye);
  }
  const v = new T.Vector3();
  /** spot: as if the camera had arrived there already. */
  function project(x, y, z, spot = null) {
    if (spot) set(wanted(spot));
    v.set(x, y, z).project(cam);
    if (spot) set(eye);
    return { x: ((v.x + 1) / 2) * size[0], y: ((1 - v.y) / 2) * size[1] };
  }
  return den;
}
