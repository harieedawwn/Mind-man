// The fire on every brazier: one instanced draw of flat, moving flames with a soft glow.
import * as T from 'three';
import { CEL } from './palette.js';
const VS = `varying vec2 q; varying float s;
void main(){
  q = uv * 2. - 1.;
  vec4 c = instanceMatrix * vec4(0., 0., 0., 1.);
  s = c.x * 1.7 + c.z;
  vec4 v = viewMatrix * c;
  v.xy += position.xy * 2.6;
  gl_Position = projectionMatrix * v;
}`;
const FS = `varying vec2 q; varying float s; uniform float uT; uniform vec3 uC;
void main(){
  vec2 p = q;
  p.y += .12;
  p.x += (sin(p.y * 9. - uT * 7. + s) + sin(p.y * 5. - uT * 4.3 + s * 2.)) * .05 * (p.y + .3);
  float y = (p.y + .08) / .62;
  float body = 1. - abs(p.x) / max(.001, .17 * sqrt(max(y, 0.)) * (1. - y) * 2.4);
  float f = step(0., y) * step(y, 1.) * smoothstep(0., .5, body);
  float glow = pow(max(0., 1. - length(q)), 2.4) * (.5 + .05 * sin(uT * 11. + s * 3.));
  gl_FragColor = vec4(mix(uC, vec3(1., .93, .7), smoothstep(.2, .9, body) * (1. - y * .6)) * f + uC * glow, 1.);
}`;
export function makeFlames(scene, lamps) {
  const uniforms = { uT: { value: 0 }, uC: { value: new T.Color(CEL.lamp) } };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: VS,
    fragmentShader: FS,
  });
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, lamps.length);
  lamps.forEach((p, i) => mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(p.x, 1.32, p.y)));
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  scene.add(mesh);
  return (clock) => (uniforms.uT.value = clock);
}
