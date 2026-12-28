// The cel material of the den. Its lamps move and change while he is there, so their light is worked out in the shader, in flat bands,
// and not baked like that of a building.
import * as T from 'three';
export const LAMPS = 8;
/** at: x, y, z and reach. colour: with its power. The last one belongs to the chest that is being opened. */
export const lamps = {
  uAt: { value: Array.from({ length: LAMPS }, () => new T.Vector4(0, -50, 0, 1)) },
  uGlow: { value: Array.from({ length: LAMPS }, () => new T.Color(0, 0, 0)) },
};
export function setLamp(i, x, y, z, reach, colour, power) {
  lamps.uAt.value[i].set(x, y, z, reach);
  lamps.uGlow.value[i].set(colour).multiplyScalar(power);
}
const BANDS = 5;
function lit(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lamps);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; varying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vAt = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec4 uAt[${LAMPS}]; uniform vec3 uGlow[${LAMPS}]; varying float vGlow; varying vec3 vAt;`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        vec3 N = inverseTransformDirection(normal, viewMatrix), sum = vec3(0.);
        for (int i = 0; i < ${LAMPS}; i++) {
          vec3 d = uAt[i].xyz - vAt;
          float far = length(d), k = max(0., 1. - far / uAt[i].w);
          float side = dot(N, d / (far + .001));
          sum += uGlow[i] * k * k * (.3 + .7 * smoothstep(-.02, .05, side)) * (.65 + .35 * smoothstep(.55, .6, side));
        }
        float amount = max(sum.r, max(sum.g, sum.b));
        sum *= floor(amount * ${BANDS}. + .55) / ${BANDS}. / (amount + .0001);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * sum;`,
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.25, vGlow);\n#include <opaque_fragment>',
      );
  };
  return m;
}
let solid = null;
export const denPaint = () => (solid ||= lit(new T.MeshLambertMaterial({ vertexColors: true })));
/** Floor and walls: the stone texture of the buildings. */
export const stonePaint = (map, colour) => lit(new T.MeshLambertMaterial({ map, color: colour }));
/** Light that can be seen: rays and the slit under a lid. */
export const rayPaint = () =>
  new T.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
