// What Low, Medium and High change in the picture. Never here: rules, floor warnings, contours, anything he needs to survive.
import * as T from 'three';
import { CEL } from './palette.js';

/**
 * fps: what is aimed for (0 = as fast as the screen). sharp: [least, most] pixels per css pixel, pixels: never more than this.
 * shadow: size of the map, 0 = a blob under each body. solid: walls and things cast shadows too. share: of dust and rubble. cloth: rounds.
 */
export const LEVELS = {
  low: { fps: 60, sharp: [0.55, 1], pixels: 1.0e6, shadow: 0, solid: false, share: 1 / 3, cloth: 1 },
  medium: { fps: 60, sharp: [0.7, 1.5], pixels: 1.6e6, shadow: 1024, solid: false, share: 2 / 3, cloth: 2 },
  high: { fps: 0, sharp: [0.8, 2], pixels: 3.2e6, shadow: 2048, solid: true, share: 1, cloth: 3 },
};

// One depth material per kind of mesh. Sharing one makes three.js look its program up again at every change of kind, every frame.
const depth = { skinned: new T.MeshDepthMaterial(), many: new T.MeshDepthMaterial(), plain: new T.MeshDepthMaterial() };

/** Keeps every mesh of the scene, now and later, casting what the level allows. */
export function makeCasting(scene) {
  let level = LEVELS.high;
  const visit = (o) => {
    if (!o.isMesh || o.material === undefined) return;
    if (o.userData.casts === undefined) {
      o.userData.casts = o.castShadow;
      o.customDepthMaterial = depth[o.isSkinnedMesh ? 'skinned' : o.isInstancedMesh ? 'many' : 'plain'];
    }
    o.castShadow = o.userData.casts && (level.solid || !!o.isSkinnedMesh);
  };
  scene.addEventListener('childadded', (e) => e.child.traverse(visit));
  return (next) => {
    level = next;
    scene.traverse(visit);
  };
}

/** Low: one soft dark spot under each body, all in one draw. */
export function makeBlobs(scene) {
  const MOST = 24;
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uC: { value: new T.Color(CEL.line) } },
    vertexShader: `varying vec2 q;
void main(){ q = position.xz * 2.; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 q; uniform vec3 uC;
void main(){
  gl_FragColor = vec4(uC, .5 * smoothstep(1., .45, length(q)));
  #include <colorspace_fragment>
}`,
  });
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material, MOST);
  const m = new T.Matrix4();
  mesh.frustumCulled = false;
  mesh.renderOrder = 0.5; // under the warnings
  mesh.count = 0;
  scene.add(mesh);
  const put = (x, y, r) => {
    if (mesh.count < MOST) mesh.setMatrixAt(mesh.count++, m.makeScale(r * 2.6, 1, r * 2.6).setPosition(x, 0.015, y));
  };
  return (S, on, near) => {
    mesh.visible = on;
    if (!on) return;
    mesh.count = 0;
    put(S.p.x, S.p.y, 0.4);
    for (const q of S.guards) if (near(q)) put(q.x, q.y, q.r);
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/** Leaves out a part of the dust and stones of effects. begin() before each effect, so the same ones stay out in every frame. */
export function makeThin(kit) {
  const thin = { ...kit, share: 1 };
  let n = 0;
  const kept = () => Math.floor(++n * thin.share) !== Math.floor((n - 1) * thin.share);
  thin.begin = () => (n = 0);
  thin.rock = (...a) => kept() && kit.rock(...a);
  thin.puff = (...a) => kept() && kit.puff(...a);
  return thin;
}
