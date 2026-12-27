// A small stage in the browser for characters without the game: same materials, light and camera angle. Used by tools/clipcheck.mjs.
import * as T from 'three';
import { ACTORS } from '../../src/actors/index.js';
import { bodyPaint, building, setAspect } from '../../src/view/paint.js';
import { CEL } from '../../src/view/palette.js';
import { play } from './play.js';

const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFShadowMap;
gl.toneMapping = T.NoToneMapping;
document.body.append(gl.domElement);
const scene = new T.Scene();
scene.background = new T.Color(CEL.bg);
scene.add(new T.HemisphereLight(...CEL.sky));
const sun = new T.DirectionalLight(CEL.sun.colour, CEL.sun.power);
sun.position.set(...CEL.sun.dir).multiplyScalar(20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.002;
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 50 });
scene.add(sun, sun.target);

function floorOf() {
  const g = new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2);
  const n = g.attributes.position.count;
  const uv = g.attributes.uv;
  for (let i = 0; i < n; i++) uv.setXY(i, g.attributes.position.getX(i) / 4, -g.attributes.position.getZ(i) / 4);
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('bake', new T.BufferAttribute(new Float32Array(n), 1));
  const o = new T.Mesh(g, building('floor'));
  o.receiveShadow = true;
  scene.add(o);
  return o;
}
const floor = floorOf();
const cam = new T.PerspectiveCamera(CEL.fov, 1, 1, 200);
const VIEWS = {
  game: [0, CEL.tilt],
  front: [0, 1.45],
  side: [Math.PI / 2, 1.45],
  back: [Math.PI, 1.45],
  three: [0.62, 1.32],
  ref: [-0.5, 1.45],
};

/**
 * shot: { id, take or state, t, ang (0 = east), view, size: picture edge in px, tall: metres seen from middle to top, torch 0..1, bag, eyes }
 * Returns a PNG data address.
 */
window.shoot = (shot) => {
  const { id = 'hero', view = 'game', size = 300, tall = 1.15, torch = 0, ang = Math.PI / 2, wide = size, middle = 0.62 } = shot;
  const a = play(ACTORS[id], bodyPaint, { ...shot, ang });
  scene.add(a.g);
  const piece = a.armour?.piece.g;
  if (piece) scene.add(piece);
  a.mat.uniforms.uProbe.value.set(torch, torch * 0.8, torch * 0.6, 1);
  floor.geometry.attributes.bake.array.fill(torch);
  floor.geometry.attributes.bake.needsUpdate = true;
  floor.visible = shot.floor !== false;
  scene.background.set(shot.floor === false ? '#777777' : CEL.bg);
  const { x, z } = shot.stay ? { x: 0, z: 0 } : a.g.position; // stay: the camera does not follow him
  sun.target.position.set(x, 0, z);
  sun.position
    .set(...CEL.sun.dir)
    .normalize()
    .multiplyScalar(20)
    .add(sun.target.position);
  const [turn, tilt] = VIEWS[view];
  const D = tall / Math.tan((CEL.fov * Math.PI) / 360);
  cam.aspect = wide / size;
  cam.near = D * 0.5;
  cam.far = D * 1.8;
  cam.position.set(x + Math.sin(turn) * Math.sin(tilt) * D, middle + Math.cos(tilt) * D, z + Math.cos(turn) * Math.sin(tilt) * D);
  cam.lookAt(x, middle, z);
  cam.updateProjectionMatrix();
  setAspect(wide / size);
  gl.setPixelRatio(1);
  gl.setSize(wide, size);
  gl.render(scene, cam);
  scene.remove(a.g);
  if (piece) scene.remove(piece);
  return gl.domElement.toDataURL('image/png');
};
window.ready = true;
