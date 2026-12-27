// Draws snapshots. makeView(level) builds everything for a level; events(list) starts effects; draw(S, dt) paints a frame.
import * as T from 'three';
import { CEL } from './palette.js';
import { bakeLight } from './bake.js';
import { buildWorld } from './world.js';
import { makeCamera } from './camera.js';
import { makeDecals } from './decals.js';
import { makeParticles } from './particles.js';
import { makePeople } from './people.js';
import { makeSetpieces } from './setpieces.js';
import { makeEffects } from './effects/index.js';
import { drawWarnings } from './warnings.js';
import { setAspect } from './paint.js';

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
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
  scene.add(sun, sun.target);
  return (x, z) => {
    const gx = Math.round(x); // whole metres, so shadow edges do not crawl
    const gz = Math.round(z);
    sun.target.position.set(gx, 0, gz);
    sun.position.set(gx + dir.x * 34, dir.y * 34, gz + dir.z * 34);
  };
}
function runningDust(p, puff) {
  if (p.v <= 3.4) return;
  const k = (p.walk % 1.25) / 1.25;
  const back = 0.35 + k * 0.5;
  puff(p.x - Math.cos(p.ang) * back, 0.12, p.y - Math.sin(p.ang) * back, 0.25 + k * 0.3, 0.3 * (1 - k));
}

export function makeView(level) {
  const gl = makeRenderer();
  const scene = new T.Scene();
  scene.background = new T.Color(CEL.bg);
  scene.add(new T.HemisphereLight(...CEL.sky));
  const sunAt = makeSun(scene);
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
  const effects = makeEffects(kit);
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
  const stats = { calls: 0, triangles: 0, programs: 0, size: [0, 0] };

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
    camera.update(S, dt, clock, { cut, dead, close: people.guest ? 0.24 : 0 });
    const { target, half } = camera;
    sunAt(target.x, target.z);
    world.update(S, dt, clock, warm);
    const near = (o) => Math.abs(o.x - target.x) < half * 3 && world.shown(o.x, o.y);
    // on the screen, or so close to its edge that a shadow or a sword reaches in: nobody else needs a pose
    const [side, deep] = [half * camera.cam.aspect * 1.15 + 3, half * 1.35 + 4];
    const nearBody = (q) => Math.abs(q.x - target.x) < side && Math.abs(q.y - target.z) < deep && world.shown(q.x, q.y);
    const heroDt = people.guest ? dt : passed || (dead || people.out(S) ? dt : 0);
    if (people.guest) clock += dt - passed;
    const hero = people.draw(S, { dt: passed, heroDt, dead, clock, near: nearBody, puff: kit.puff });
    setpieces.draw(S, clock, near, hero);
    drawWarnings(S, kit.decal);
    effects.draw(passed, S.t);
    if (!dead) runningDust(S.p, kit.puff);
    decals.end(warm);
    particles.end();
    gl.render(scene, camera.cam);
    Object.assign(stats, { calls: gl.info.render.calls, triangles: gl.info.render.triangles, programs: gl.info.programs.length });
  }
  build(level);
  return {
    el: gl.domElement,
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
      stats.size = [Math.round(w * dpr), Math.round(h * dpr)];
    },
    /** Loading screen only: build every character and draw everything once, so nothing compiles during play. */
    warm(S) {
      const { x, y } = S.p;
      const all = {
        ...S,
        bars: [{ x1: x, y1: y, x2: x + 1, y2: y, life: 0.5, full: 5 }],
        loot: [...S.loot, { x, y, prize: false }, { x, y, prize: true }],
        anchor: { x, y, life: 1 },
      };
      people.warm(S);
      last = null;
      draw(all, 0, 0, true);
      draw(all, 0, 0, true); // the first picture has no shadows yet: their shaders come with the second
      last = null;
    },
    /** Things that happened in the rules since the last frame. */
    events(list) {
      for (const e of list) {
        effects.start(e);
        camera.kick(e);
      }
    },
    /** Forget running effects and cut the camera to the hero: a new run, a retry, a replay. */
    reset() {
      last = null;
    },
    draw,
  };
}
