// The fire on every brazier: one instanced draw of flat, moving flames with a soft glow.
import * as T from 'three';
const VS = `varying vec2 q; varying float s, w; uniform vec2 uWind;
void main(){
  q = uv * 2. - 1.;
  vec4 c = instanceMatrix * vec4(0., 0., 0., 1.);
  s = c.x * 1.7 + c.z;
  w = uWind.y * (c.x < uWind.x ? 1. : -1.) * (.75 + .25 * sin(s));
  vec4 v = viewMatrix * c;
  v.xy += position.xy * 2.6;
  gl_Position = projectionMatrix * v;
}`;
const FS = `varying vec2 q; varying float s, w; uniform float uT, uHigh, uTube; uniform vec3 uC;
void main(){
  vec2 p = q;
  p.y += .12;
  p.x += w * max(0., p.y + .05) * 1.5;
  p.x += (sin(p.y * 9. - uT * 7. + s) + sin(p.y * 5. - uT * 4.3 + s * 2.)) * .05 * (p.y + .3);
  float y = (p.y + .08) / (.62 * uHigh);
  float body = 1. - abs(p.x) / max(.001, .17 * sqrt(max(y, 0.)) * (1. - y) * 2.4);
  float f = step(0., y) * step(y, 1.) * smoothstep(0., .5, body);
  float glow = pow(max(0., 1. - length(q)), 2.4) * (.5 + .05 * sin(uT * 11. + s * 3.));
  if (uTube > .5) { // a cold tube: no flame, a flat halo, and now and then one of them blinks
    f = 0.;
    float bad = step(.8, fract(s * 3.7)) * step(.93, fract(uT * .37 + s)) * step(.5, fract(uT * 9.));
    glow = pow(max(0., 1. - length(q * vec2(.8, 1.5))), 2.) * .5 * (1. - bad);
  }
  gl_FragColor = vec4(mix(uC, vec3(1., .93, .7), smoothstep(.2, .9, body) * (1. - y * .6)) * f + uC * glow * uHigh, 1.);
}`;
export function makeFlames(scene, lamps, dress) {
  const tube = dress.flame?.kind === 'tube';
  const uniforms = {
    uT: { value: 0 },
    uC: { value: new T.Color(dress.lamp) },
    uHigh: { value: 1 },
    uWind: { value: new T.Vector2() },
    uTube: { value: tube ? 1 : 0 },
  };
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
  /** mood: how high they burn, and during his entrance they all bend toward the one who came in. */
  return (clock, mood) => {
    uniforms.uT.value = clock;
    uniforms.uHigh.value = Math.max(0.08, mood.flame);
    uniforms.uWind.value.set(mood.wind, mood.k);
  };
}
