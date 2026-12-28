// Draws snapshots. makeView(level) builds everything for a level; events(list) starts effects; draw(S, dt) paints a frame.
import * as T from 'three';
import { CEL } from './palette.js';
import { bakeLight } from './bake.js';
import { buildWorld } from './world.js';
import { makeCamera } from './camera.js';
import { makeDecals } from './decals.js';
import { makeParticles } from './particles.js';
import { makePeople } from './people.js';
import { makeMissiles } from './missiles.js';
import { makeSetpieces } from './setpieces.js';
import { makeEffects } from './effects/index.js';
import { drawWarnings } from './warnings.js';
import { drawBlows, makeMood } from './duel.js';
import { setAspect, setFlash } from './paint.js';
import { LEVELS, makeBlobs, makeCasting, makeThin } from './quality.js';
import { makeDen } from './home/index.js';
import { Cloth } from '../actors/cloth.js';

function makeRenderer() {
  const gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: false });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.toneMapping = T.NoToneMapping;
  return gl;
}
function makeSun(scene) {
  const sun = new T.DirectionalLight(CEL.sun.colour, CEL.sun.power);
  const dir = new T.Vector3(...CEL.sun.dir).normalize();
  sun.castShadow = true;
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
  scene.add(sun, sun.target);
  sun.follow = (x, z) => {
    const gx = Math.round(x); // whole metres, so shadow edges do not crawl
    const gz = Math.round(z);
    sun.target.position.set(gx, 0, gz);
    sun.position.set(gx + dir.x * 34, dir.y * 34, gz + dir.z * 34);
  };
  return sun;
}
function runningDust(p, puff) {
  if (p.v <= 3.4) return;
  const k = (p.walk % 1.25) / 1.25;
  const back = 0.35 + k * 0.5;
  puff(p.x - Math.cos(p.ang) * back, 0.12, p.y - Math.sin(p.ang) * back, 0.25 + k * 0.3, 0.3 * (1 - k));
}

export function makeView(first) {
  const gl = makeRenderer();
  const scene = new T.Scene();
  scene.background = new T.Color(CEL.bg);
  scene.add(new T.HemisphereLight(...CEL.sky));
  const casting = makeCasting(scene);
  const sun = makeSun(scene);
  const comfort = { shake: 1, contrast: false, calm: false };
  const size = { w: 0, h: 0, exit: null }; // of the building
  let built = null;
  let world = null;
  let light = null;
  const lightAt = (x, y, out) => light(x, y, out);
  const decals = makeDecals(scene);
  const particles = makeParticles(scene);
  const camera = makeCamera();
  const people = makePeople(scene, size, lightAt);
  const kit = { decal: decals.draw, rock: particles.rock, puff: particles.puff };
  const setpieces = makeSetpieces(scene, kit);
  const missiles = makeMissiles(scene);
  const mood = makeMood();
  const thin = makeThin(kit);
  const effects = makeEffects(thin);
  const blobs = makeBlobs(scene);
  let level = null; // of quality
  const den = makeDen(gl); // his home: a scene of its own in the same picture
  const stats = { calls: 0, triangles: 0, programs: 0, size: [0, 0], shadow: 0 };
  /** Stronger warnings: a dark edge beneath, a fuller colour on top. */
  function warning(kind, x, y, ang, w, h, o) {
    if (!comfort.contrast || o.c === CEL.tool) return decals.draw(kind, x, y, ang, w, h, o);
    const [a, b] = o.size;
    decals.draw(kind, x, y, ang, w + 0.5, h + 0.5, { ...o, size: [a + 0.3, b], p: 1, ph: 2, fill: 0.5, c: CEL.line });
    decals.draw(kind, x, y, ang, w, h, { ...o, fill: 0.8, c: o.c === CEL.danger ? CEL.dangerStrong : o.c });
  }
  /** Low, Medium or High. Builds shaders: call it on the title, in the settings or while loading, then warm(). */
  function quality(name) {
    level = LEVELS[name];
    sun.castShadow = level.shadow > 0;
    sun.shadow.mapSize.setScalar(level.shadow || 1024);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    casting(level);
    thin.share = level.share;
    stats.shadow = level.shadow;
    Cloth.rounds = level.cloth;
    den.quality(level);
  }
  /** Puts up another building. Loading screen only. */
  function build(next) {
    if (world) {
      scene.remove(world.group);
      world.dispose();
    }
    size.w = next.w;
    size.h = next.h;
    size.exit = next.exit;
    light = bakeLight(next);
    world = buildWorld(next, lightAt);
    scene.add(world.group);
    setpieces.build(next);
    built = next;
    last = null;
  }
  let clock = 0;
  let last = null; // game time of the last frame

  function draw(S, dt, dead = 0, warm = false) {
    let passed = last === null ? 0 : S.t - last;
    const cut = last === null || passed < 0 || passed > 0.3;
    last = S.t;
    if (cut) {
      passed = 0;
      effects.clear();
    }
    clock += passed || (dead ? dt : 0);
    decals.begin(clock);
    particles.begin();
    camera.update(S, dt, clock, { cut, dead, close: people.guest ? 0.24 : view.close });
    const { target, half } = camera;
    sun.follow(target.x, target.z);
    world.update(S, dt, clock, warm, mood(S, dt, cut));
    const near = (o) => Math.abs(o.x - target.x) < half * 3 && world.shown(o.x, o.y);
    // on the screen, or so close to its edge that a shadow or a sword reaches in: nobody else needs a pose
    const [side, deep] = [half * camera.cam.aspect * 1.15 + 3, half * 1.35 + 4];
    const nearBody = (q) => Math.abs(q.x - target.x) < side && Math.abs(q.y - target.z) < deep && world.shown(q.x, q.y);
    const posing = people.guest || view.close; // no game time passes, he does move
    const heroDt = posing ? dt : passed || (dead || people.out(S) ? dt : 0);
    if (posing) clock += dt - passed;
    const hero = people.draw(S, { dt: passed, heroDt, dead, clock, near: nearBody, puff: kit.puff });
    setpieces.draw(S, clock, near, hero);
    missiles.draw(S.things, decals.draw, warm);
    blobs(S, !level.shadow, nearBody);
    drawWarnings(S, warning);
    drawBlows(S, kit);
    effects.draw(passed, S.t);
    if (!dead) runningDust(S.p, kit.puff);
    decals.end(warm);
    particles.end();
    gl.render(scene, camera.cam);
    Object.assign(stats, { calls: gl.info.render.calls, triangles: gl.info.render.triangles, programs: gl.info.programs.length });
  }
  quality('high');
  build(first);
  const view = {
    /** The title: the camera comes near him. 0 = play. */
    close: 0,
    comfort,
    quality,
    /** shake 0 to 1, contrast: strong warnings, calm: no flashes. */
    setComfort(changes) {
      Object.assign(comfort, changes);
      setFlash(comfort.calm ? 0.18 : 1);
      people.calm = comfort.calm;
    },
    el: gl.domElement,
    den,
    get level() {
      return built;
    },
    build,
    stats,
    people,
    effects,
    project: camera.project,
    toWorld: camera.toWorld,
    resize(w, h, dpr) {
      setAspect(w / h);
      camera.resize(w, h);
      gl.setPixelRatio(dpr);
      gl.setSize(w, h, false);
      den.resize(w, h);
      stats.size = [Math.round(w * dpr), Math.round(h * dpr)];
    },
    /** Loading screen only: build every character and draw everything once, so nothing compiles during play. */
    warm(S) {
      const { x, y } = S.p;
      const like = S.waiting[0] || S.guards[0];
      // one who wears loose things: their shader must exist even if nobody in this building has any
      const loose = like && { ...like, x, y, room: S.room, id: 'loose', type: 'lodestar', family: 'locks', st: 'idle' };
      const all = {
        ...S,
        guards: loose ? [...S.guards, loose] : S.guards,
        bars: [{ x1: x, y1: y, x2: x + 1, y2: y, life: 0.5, full: 5 }],
        loot: [...S.loot, ...['crate', 'strongbox', 'reliquary'].map((kind) => ({ x, y, kind }))],
        anchor: { x, y, life: 1 },
        kit: { ...S.kit, decoys: [0, 1].map(() => ({ ...S.p, v: 0 })), rope: { x, y, x2: x + 2, y2: y, len: 3, life: 1 }, bell: { x, y } },
      };
      people.warm(S);
      den.warm();
      last = null;
      draw(all, 0, 0, true);
      draw(all, 0, 0, true); // the first picture has no shadows yet: their shaders come with the second
      last = null;
    },
    /** Things that happened in the rules since the last frame. */
    events(list) {
      for (const e of list) {
        effects.start(e);
        camera.kick(e, comfort.shake);
      }
    },
    /** Forget running effects and cut the camera to the hero: a new run, a retry, a replay. */
    reset() {
      last = null;
    },
    draw,
  };
  return view;
}
