// A bare stage with the game's light, paint and camera angle: puts actors on a floor and draws them. Used by the page and by shots.mjs.
import * as T from 'three';
import { Actor } from '../../src/actors/actor.js';
import { ACTORS } from '../../src/actors/index.js';
import { bodyPaint, building, setAspect } from '../../src/view/paint.js';
import { CEL } from '../../src/view/palette.js';
const CALM = { st: 'idle', p: 0, hurt: 9, tx: 0, ty: 0, v: 0, walk: 0, mood: 'calm', stance: 'stand', wounds: 0 };
export const MOODS = {
  calm: { mood: 'calm', stance: 'stand' },
  hunting: { mood: 'hunting', stance: 'stalk' },
  furious: { mood: 'furious', stance: 'stalk' },
};

/** What the Lodestar's motion turns and shakes; make(): his thing, or nothing. */
const spinner = (make) => (actor) => {
  const o = make ? make(actor, bodyPaint.line) : new T.Object3D();
  Object.assign(o.userData, { speed: 0, wear() {} });
  const lying = new T.Object3D(); // the ring lies round his waist, a little askew; o turns in it
  lying.position.set(0, -0.42, 0.02);
  lying.rotation.set(-1.32, 0.16, 0);
  lying.add(o);
  actor.bone.spine_03.add(lying);
  return o;
};
/** A look for one of the four jobs on that job's own motion. */
export const dress = (job, id, shape, { decor } = {}) => ({
  ...ACTORS[job],
  id,
  shape,
  decor: job === 'lodestar' ? spinner(decor) : undefined,
});

/** One body on the stage. */
export class Puppet {
  constructor(def, { x = 0, y = 0, ang = Math.PI / 2 } = {}) {
    this.a = new Actor(def, bodyPaint);
    this.hero = def.id === 'hero';
    this.q = { ...CALM, id: 1, x, y, ang, look: ang, inv: 0, act: null, actT: 9, bag: 0, prize: false };
    this.mood = 'calm';
  }
  step(dt) {
    const { a, q } = this;
    Object.assign(q, this.hero ? {} : MOODS[this.mood], { look: q.ang });
    a.def.pose(a, q, dt, 0);
  }
}

function floorOf(scene) {
  const g = new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2);
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / 4, -position.getZ(i) / 4);
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(position.count * 3).fill(1), 3));
  g.setAttribute('bake', new T.BufferAttribute(new Float32Array(position.count), 1));
  const o = new T.Mesh(g, building('floor'));
  o.receiveShadow = true;
  scene.add(o);
  return o;
}
export function makeStage(options) {
  const gl = new T.WebGLRenderer({ antialias: true, ...options });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.toneMapping = T.NoToneMapping;
  const scene = new T.Scene();
  scene.background = new T.Color(CEL.bg);
  scene.add(new T.HemisphereLight(...CEL.sky));
  const sun = new T.DirectionalLight(CEL.sun.colour, CEL.sun.power);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 50 });
  scene.add(sun, sun.target);
  const floor = floorOf(scene);
  const cam = new T.PerspectiveCamera(CEL.fov, 1, 1, 200);
  const black = new T.MeshBasicMaterial({ color: '#000', side: T.DoubleSide });
  let cast = [];
  return {
    gl,
    scene,
    cast(list) {
      for (const p of cast) scene.remove(p.a.g);
      cast = list;
      for (const p of cast) {
        scene.add(p.a.g);
        p.a.mat.uniforms.uProbe.value.set(0, 0, 0, 1);
      }
    },
    size(w, h, dpr = 1) {
      gl.setPixelRatio(dpr);
      gl.setSize(w, h, false);
      cam.aspect = w / h;
      setAspect(w / h);
    },
    /** at: [x, height, y] looked at; half: metres from the middle to the top; tilt: 0 = from above; turn: round him. outline: black on grey. */
    draw({ at = [0, 1, 0], half = 2, tilt = CEL.tilt, turn = 0, outline = false }) {
      const [x, y, z] = at;
      const far = half / Math.tan((CEL.fov * Math.PI) / 360);
      sun.target.position.set(x, 0, z);
      sun.position.set(...CEL.sun.dir).normalize().multiplyScalar(20).add(sun.target.position); // prettier-ignore
      cam.near = far * 0.4;
      cam.far = far * 2;
      cam.position.set(x + Math.sin(turn) * Math.sin(tilt) * far, y + Math.cos(tilt) * far, z + Math.cos(turn) * Math.sin(tilt) * far);
      cam.lookAt(x, y, z);
      cam.updateProjectionMatrix();
      floor.visible = !outline;
      scene.overrideMaterial = outline ? black : null;
      scene.background.set(outline ? '#b9b0a6' : CEL.bg);
      gl.render(scene, cam);
    },
  };
}
