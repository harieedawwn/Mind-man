// The cel materials: building (baked torch light in flat bands), bodies (two hard tones), contour line.
import * as T from 'three';
import { CEL } from './palette.js';
import { masonry } from './masonry.js';
const colour = (c, power = 1) => new T.Color(c).multiplyScalar(power);
const glslVec = (c) =>
  `vec3(${new T.Color(c)
    .toArray()
    .map((v) => v.toFixed(3))
    .join(',')})`;

/** Lambert plus the torch light baked into the vertices (attribute "bake"). */
export function building(kind, dress) {
  const map = kind === 'floor' || kind === 'wall' ? masonry(kind, { ...CEL.masonry, ...dress.texture[kind] }, dress.blocks) : null;
  const m = new T.MeshLambertMaterial({
    color: dress.paint[kind],
    vertexColors: true,
    map,
    side: kind === 'prop' ? T.DoubleSide : T.FrontSide,
  });
  const steps = CEL.lampSteps.toFixed(1);
  m.onBeforeCompile = (s) => {
    s.uniforms.uLamp = { value: colour(dress.lamp, dress.lampPower) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float bake; varying float vBake;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLamp; varying float vBake;').replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      float band = floor(vBake * ${steps} + .35) / ${steps};
      vec3 up = normalize((viewMatrix * vec4(.3, 1., .2, 0.)).xyz);
      reflectedLight.indirectDiffuse += diffuseColor.rgb * uLamp * band * (.72 + .28 * dot(normal, up));`,
    );
  };
  return m;
}

const BODY_VS = `#include <common>
#include <skinning_pars_vertex>
attribute vec3 surf;
varying vec3 vN, vC, vS;
#ifdef LINE
uniform float uAspect;
#endif
void main(){
  vC = color; vS = surf;
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vN = mat3(modelMatrix) * objectNormal;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(transformed, 1.);
  #ifdef LINE
  vec3 n = normalize(mat3(viewMatrix) * vN);
  gl_Position.xy += n.xy * LINE * gl_Position.w * vec2(uAspect, 1.);
  #endif
}`;
// surf = metal, roughness, glow. uProbe = amount and direction of the torch light where the body stands.
const BODY_FS = `uniform vec3 uKey, uKeyC, uSky, uShade, uLampC;
uniform vec4 uProbe;
uniform float uFlash, uCalm, uFace;
varying vec3 vN, vC, vS;
void main(){
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 P = normalize(vec3(uProbe.y, .75, uProbe.z) + 1e-4);
  float key = dot(N, uKey), torch = max(dot(N, P) * .75 + .25, 0.) * uProbe.x;
  float light = key * .62 + torch * .55;
  float lit = smoothstep(.16, .19, light), shine = smoothstep(.62, .66, light + vS.x * .1);
  vec3 o = mix(mix(vC * uShade, vC * uSky, .1 * smoothstep(-.12, .16, light)), vC * uKeyC, lit);
  o = mix(o, vC * uKeyC * 1.35 + .07, shine * (.35 + vS.x));
  o = mix(o, o * (uLampC * 1.5 + .25), .4 * min(uProbe.x, 1.) * lit);
  o = mix(o, vC * 1.7 * uFace, vS.z);
  gl_FragColor = vec4(mix(o, vec3(1.), uFlash * uCalm), 1.);
  #include <colorspace_fragment>
}`;
const aspect = { value: 1 }; // height over width of the screen, so the contour is as thick sideways as upward
export const setAspect = (a) => (aspect.value = 1 / a);

const flash = { value: 1 }; // how much of a white flash is shown
export const setFlash = (share) => (flash.value = share);

const line = new T.ShaderMaterial({
  vertexShader: BODY_VS,
  fragmentShader: `void main(){ gl_FragColor = vec4(${glslVec(CEL.line)}, 1.); }`,
  vertexColors: true,
  side: T.BackSide,
  defines: { LINE: CEL.lineWidth },
  uniforms: { uAspect: aspect },
});
const lampOnBodies = { value: colour(CEL.lamp, CEL.body.lampPower) };
/** The lamps of a place shine on everyone in it. */
export const lampsFor = (dress) => lampOnBodies.value.copy(colour(dress.lamp, (CEL.body.lampPower * dress.lampPower) / CEL.lampPower));
function body() {
  const { key, keyPower, sky, shade } = CEL.body;
  const uniforms = {
    uKey: { value: new T.Vector3(...CEL.sun.dir).normalize() },
    uKeyC: { value: colour(key, keyPower) },
    uSky: { value: colour(sky) },
    uShade: { value: colour(shade) },
    uLampC: lampOnBodies,
    uProbe: { value: new T.Vector4() },
    uFlash: { value: 0 },
    uCalm: flash,
    uFace: { value: 1 }, // how bright the light in his face is
  };
  return new T.ShaderMaterial({ vertexShader: BODY_VS, fragmentShader: BODY_FS, vertexColors: true, side: T.DoubleSide, uniforms });
}
/** What an Actor needs to be drawn. */
export const bodyPaint = { body, line };
