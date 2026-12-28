// Flat shapes on the floor: warnings, cracks, rings. One shader, a pool of planes made while loading.
// draw(kind, x, y, ang, w, h, { size, p, ph, fill, seed, c, c2 }): size = [a, b], measures of the shape; p = progress 0..1.
import * as T from 'three';
const POOL = 32;
const KIND = { lane: 0, circle: 1, field: 2, crack: 3, slam: 4, streak: 5, bar: 6, ring: 7, glow: 8, arc: 9, fan: 10, band: 11 };
const VS = `varying vec2 q; uniform vec4 uD;
void main(){ q = position.xz * uD.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// uD = plane width, height, size a, size b.  uE = progress, phase, fill, seed.
const FS = `varying vec2 q; uniform vec4 uD, uE; uniform vec3 uC, uC2; uniform float uT; uniform int uK;
float h1(float n){ return fract(sin(n * 91.7) * 43758.5); }
float ns(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
float p, ph, fillA, sd, px;
vec3 c;
float lane(){
  float u = q.x + uD.x * .5, v = abs(q.y), W = uD.z * .5, L = uD.w;
  if (u > L || v > W + .1) discard;
  float rim = max(smoothstep(px * 1.2, 0., abs(v - W) - .035), smoothstep(px, 0., abs(u - L) - .04) * step(v, W));
  if (ph > .5) return rim + step(v, W) * mix(fillA, fillA + .4, step(v, W * p));
  float dash = step(.45, fract(u * .9 - uT * .5));
  return rim * mix(.3, .95, dash) * smoothstep(0., .25, p) + fillA * .4 * p * smoothstep(L, 0., u) * step(v, W);
}
float circle(){
  float r = length(q), R = uD.z;
  if (r > R + .1) discard;
  float rim = smoothstep(px * 1.2, 0., abs(r - R) - .04);
  if (ph > .5) return rim + step(r, R) * mix(fillA, fillA + .4, step(r, R * p));
  return rim * mix(.3, .95, step(.5, fract(atan(q.y, q.x) * 2.55 + uT * .25))) * smoothstep(0., .25, p) + step(r, R) * fillA * .5 * p;
}
float field(){
  float r = length(q), R = uD.z, an = atan(q.y, q.x);
  if (r > R) discard;
  float rim = smoothstep(px * 1.5, 0., abs(r - R) - .03);
  if (ph < 1.5) return rim * (.25 + .55 * p) * step(.4, fract(an * 3.183));
  float k = floor(an * 6.366), s = fract(r / R * 1.3 + uT * .55 + h1(k + 40.) * 3.);
  float streak = smoothstep(.72, .95, s) * smoothstep(1., .96, s) * step(.55, h1(k)) * smoothstep(.0, .3, r / R) * (1. - r / R * .6);
  return (rim * .8 + streak * smoothstep(.5, .3, abs(fract(an * 6.366) - .5)) + .10 * (1. - r / R)) * p;
}
float fan(){ // a slice of a circle, u along his aim; size = radius, half the angle
  float r = length(q), R = uD.z, an = abs(atan(q.y, q.x)), H = uD.w, side = (an - H) * r;
  if (r > R + .1 || side > .1) discard;
  float in_ = step(r, R) * step(an, H);
  float rim = max(smoothstep(px * 1.2, 0., abs(r - R) - .04) * step(an, H), smoothstep(px * 1.2, 0., abs(side) - .035) * step(r, R));
  if (ph > .5) return rim + in_ * mix(fillA, fillA + .4, step(r, R * p));
  float dash = step(.45, fract((r + atan(q.y, q.x) * R) * .9 - uT * .5));
  return rim * mix(.3, .95, dash) * smoothstep(0., .25, p) + in_ * fillA * .45 * p * (r / R);
}
float band(){ // danger between two circles, safe inside; size = outer, inner
  float r = length(q), R = uD.z, I = uD.w;
  if (r > R + .1 || r < I - .1) discard;
  float rim = max(smoothstep(px * 1.2, 0., abs(r - R) - .04), smoothstep(px * 1.2, 0., abs(r - I) - .04)), in_ = step(r, R) * step(I, r);
  if (ph > .5) return rim + in_ * mix(fillA, fillA + .4, step(r, mix(I, R, p)));
  return rim * mix(.3, .95, step(.5, fract(atan(q.y, q.x) * 3.8197 + uT * .25))) * smoothstep(0., .25, p) + in_ * fillA * .5 * p;
}
float crack(){
  float u = q.x + uD.x * .5, L = uD.w, f = uE.y;
  if (u > min(L, f) || u < .5) discard;
  float mid = (ns(u * 2.3 + sd) - .5) * .55 + (ns(u * 7. + sd) - .5) * .16, taper = smoothstep(0., .8, f - u) * (1. - .55 * u / L);
  float v = abs(q.y - mid), w = (.08 + .17 * ns(u * 5. + sd * 2.)) * uD.z * taper;
  c = mix(uC, uC2, smoothstep(.15, .55, p));
  return smoothstep(px, 0., v - w * (1. - p * .5)) * (1. - p * p);
}
float slam(){
  float r = length(q), R = uD.z, an = atan(q.y, q.x), e = 1. - pow(1. - min(p * 2.6, 1.), 3.);
  float cr = abs(fract(an * 1.432 + (ns(r * 3. + sd) - .5) * .35) - .5) * r * 4.4;
  float a = smoothstep(px, 0., cr - .07 * (1.2 - r / R)) * step(r, R * e) * step(.25, r) * (1. - p);
  a = max(a, smoothstep(.22, 0., abs(r - R * e)) * (1. - min(p * 2.6, 1.)));
  c = mix(uC, uC2, smoothstep(.1, .5, p));
  return max(a, .5 * step(r, R) * (1. - min(p * 5., 1.)));
}
float streak(){
  float u = q.x / uD.x + .5, v = abs(q.y) / (uD.y * .5);
  return smoothstep(1., 0., v / max(.02, 1. - p)) * (1. - p) * smoothstep(0., .1, u) * .8 * smoothstep(p * 1.2 - .3, p * 1.2, u);
}
float ring(){
  float r = length(q), R = uD.z;
  float a = smoothstep(px * 1.3, 0., abs(r - R) - .035) * step(atan(q.x, q.y) / 6.2832 + .5, p);
  return max(a, .16 * step(r, R)) * fillA;
}
float glow(){ return smoothstep(uD.z, uD.z * .3, length(q)) * .5 * (.75 + .25 * sin(uT * 2.4)); }
float arc(){ return smoothstep(.1, 0., abs(length(q) - .75 - p * .3)) * smoothstep(1.1, .5, abs(atan(q.y, q.x))) * (1. - p); }
void main(){
  p = uE.x; ph = uE.y; fillA = uE.z; sd = uE.w; c = uC; px = fwidth(q.x) + fwidth(q.y);
  float a = uK == 0 ? lane() : uK == 1 ? circle() : uK == 2 ? field() : uK == 3 ? crack() : uK == 4 ? slam() : uK == 5 ? streak()
    : uK == 6 ? step(abs(q.y), .05) * .9 : uK == 7 ? ring() : uK == 8 ? glow() : uK == 9 ? arc() : uK == 10 ? fan() : band();
  if (a < .01) discard;
  gl_FragColor = vec4(c, min(a, 1.));
  #include <colorspace_fragment>
}`;

export function makeDecals(scene) {
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const pool = [];
  let used = 0;
  let clock = 0;
  function grow() {
    const uniforms = { uD: { value: new T.Vector4() }, uE: { value: new T.Vector4() }, uT: { value: 0 }, uK: { value: 0 } };
    uniforms.uC = { value: new T.Color() };
    uniforms.uC2 = { value: new T.Color() };
    const mesh = new T.Mesh(
      plane,
      new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, uniforms }),
    );
    mesh.renderOrder = 1;
    mesh.position.y = 0.02 + pool.length * 0.004;
    pool.push(mesh);
    scene.add(mesh);
  }
  for (let i = 0; i < POOL; i++) grow();
  return {
    begin(now) {
      used = 0;
      clock = now;
    },
    draw(kind, x, y, ang, w, h, { size = [], p = 0, ph = 0, fill = 0, seed = 0, c, c2 = c }) {
      if (used === pool.length) grow();
      const mesh = pool[used++];
      const u = mesh.material.uniforms;
      mesh.visible = true;
      mesh.position.x = x;
      mesh.position.z = y;
      mesh.rotation.y = -ang;
      mesh.scale.set(w, 1, h);
      u.uD.value.set(w, h, size[0] ?? 0, size[1] ?? 0);
      u.uE.value.set(p, ph, fill, seed);
      u.uC.value.set(c);
      u.uC2.value.set(c2);
      u.uK.value = KIND[kind];
      u.uT.value = clock;
    },
    /** warm: show the whole pool once, so that no material is first used during play. */
    end(warm = false) {
      for (let i = used; i < pool.length; i++) pool[i].visible = warm;
    },
  };
}
