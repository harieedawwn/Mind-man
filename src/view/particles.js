// Stones and dust: two instanced draws, filled anew every frame. No memory between frames.
import * as T from 'three';
import { CEL } from './palette.js';
import { clamp } from './curves.js';
const STONES = 140;
const PUFFS = 60;
const PUFF_VS = `attribute float fade; varying vec2 q; varying float f, s;
void main(){
  q = uv * 2. - 1.; f = fade;
  vec4 c = instanceMatrix * vec4(0., 0., 0., 1.);
  s = c.x * 3.;
  vec4 v = viewMatrix * c;
  v.xy += position.xy * length(instanceMatrix[0].xyz);
  gl_Position = projectionMatrix * v;
}`;
const PUFF_FS = `varying vec2 q; varying float f, s; uniform vec3 uC;
void main(){
  float r = length(q) + .05 * sin(atan(q.y, q.x) * 3. + s);
  float a = step(r, .35 + f * .5) * .85 * step(.08, f);
  if (a < .01) discard;
  gl_FragColor = vec4(uC, a);
  #include <colorspace_fragment>
}`;

export function makeParticles(scene) {
  const stones = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.5, 0),
    new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }),
    STONES,
  );
  const m = new T.Matrix4();
  const at = new T.Vector3();
  const size = new T.Vector3();
  const turn = new T.Quaternion();
  const euler = new T.Euler();
  const colour = new T.Color();
  stones.castShadow = true;
  stones.frustumCulled = false;
  stones.setColorAt(0, colour);
  const fade = new T.InstancedBufferAttribute(new Float32Array(PUFFS), 1);
  const card = new T.PlaneGeometry(1, 1);
  card.setAttribute('fade', fade);
  const uniforms = { uC: { value: new T.Color(CEL.dust) } };
  const puffs = new T.InstancedMesh(
    card,
    new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms, vertexShader: PUFF_VS, fragmentShader: PUFF_FS }),
    PUFFS,
  );
  puffs.frustumCulled = false;
  puffs.renderOrder = 4;
  scene.add(stones, puffs);
  return {
    begin() {
      stones.count = 0;
      puffs.count = 0;
    },
    /** A stone at (x, height, y) with three sizes, a turn and a colour. */
    rock(x, h, y, sx, sy, sz, r, c) {
      if (stones.count >= STONES || sy < 0.01) return;
      m.compose(at.set(x, h, y), turn.setFromEuler(euler.set(r, r * 1.7, r * 0.6)), size.set(sx, sy, sz));
      stones.setMatrixAt(stones.count, m);
      stones.setColorAt(stones.count++, colour.set(c));
    },
    /** A round cloud of dust; f = how much is left, 1 to 0. */
    puff(x, h, y, s, f) {
      if (puffs.count >= PUFFS) return;
      puffs.setMatrixAt(puffs.count, m.makeScale(s, s, s).setPosition(x, h, y));
      fade.array[puffs.count++] = clamp(f, 0, 1);
    },
    end() {
      for (const a of [stones.instanceMatrix, stones.instanceColor, puffs.instanceMatrix, fade]) a.needsUpdate = true;
    },
  };
}
