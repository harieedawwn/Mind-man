// The four looks. Same building, same cast, same rules; each look is lighting, paint and line, in the manner of games that already work this way.
import * as T from 'three';
import { stone } from './world.js';
const col = (c) => new T.Color(c);
const envCache = {};
function envMaterials(L) {
  const maps = {}; const tex = (k) => (maps[k] ||= stone(k, L.stone));
  return (kind) => {
    const key = L.id + kind; if (envCache[key]) return envCache[key]; const t = kind === 'floor' || kind === 'wall' ? tex(kind) : null;
    const m = new T.MeshLambertMaterial({ color: L.paint[kind], vertexColors: true, map: t && t[0], normalMap: t && L.stone.normal ? t[1] : null, normalScale: new T.Vector2(L.stone.normal || 1, L.stone.normal || 1), side: kind === 'prop' ? T.DoubleSide : T.FrontSide, flatShading: kind === 'prop' && !!L.flat });
    m.onBeforeCompile = (s) => { s.uniforms.uLamp = { value: col(L.lamp).multiplyScalar(L.lampPower) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float bake; varying float vBake;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLamp; varying float vBake;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nfloat vb = vBake; ${L.steps ? `vb = floor(vb * ${L.steps.toFixed(1)} + .35) / ${L.steps.toFixed(1)};` : ''} reflectedLight.indirectDiffuse += diffuseColor.rgb * uLamp * vb * (.72 + .28 * dot(normal, normalize((viewMatrix * vec4(.3, 1., .2, 0.)).xyz)));`); };
    return (envCache[key] = m);
  };
}
const VS = `#include <common>
#include <skinning_pars_vertex>
varying vec3 vN, vW, vC, vS; attribute vec3 surf;
void main(){ vC = color; vS = surf;
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; vN = mat3(modelMatrix) * objectNormal;
#ifdef HULL
 vec4 c = projectionMatrix * viewMatrix * w; vec3 n = normalize(mat3(viewMatrix) * vN); c.xy += n.xy * HULL * c.w * vec2(uAsp, 1.); gl_Position = c;
#else
 gl_Position = projectionMatrix * viewMatrix * w;
#endif
}`;
const FS = `uniform vec3 uKey, uKeyC, uSky, uGnd, uProbeC, uFlashC; uniform vec4 uProbe, uMono; uniform float uFlash; varying vec3 vN, vW, vC, vS;
void main(){
#ifdef FLAT
 vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
#else
 vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
#endif
 vec3 V = normalize(cameraPosition - vW), P = normalize(vec3(uProbe.y, .75, uProbe.z) + 1e-4); float k = dot(N, uKey), p = max(dot(N, P) * .75 + .25, 0.) * uProbe.x, hi = clamp(vW.y * .5, 0., 1.);
 vec3 c = vC; float lm = dot(vC, vec3(.3, .5, .2)); c = mix(c, uMono.rgb * (.35 + lm * 2.2), uMono.a);
#ifdef TOON
 float lum = k * .62 + p * .55; float a = smoothstep(.16, .19, lum), b = smoothstep(.62, .66, lum + vS.x * .1); float h = step(.55, fract((gl_FragCoord.x + gl_FragCoord.y) / HATCH));
 vec3 dark = c * uGnd; vec3 o = mix(mix(dark, c * uSky, .22 * h * smoothstep(-.12, .16, lum)), c * uKeyC, a); o = mix(o, c * uKeyC * 1.35 + .07, b * (.35 + vS.x)); o = mix(o, o * (uProbeC * 1.5 + .25), .4 * min(uProbe.x, 1.) * a);
#else
 vec3 o = c * (mix(uGnd, uSky, N.y * .5 + .5) * (.45 + .55 * hi) + uKeyC * max(k, 0.) + uProbeC * p);
 vec3 H1 = normalize(uKey + V), H2 = normalize(P + V); float g = mix(90., 8., vS.y); vec3 sc = mix(vec3(.05), c * 1.9, vS.x);
 o += sc * (uKeyC * pow(max(dot(N, H1), 0.), g) * step(0., k) + uProbeC * uProbe.x * pow(max(dot(N, H2), 0.), g)) * (1.2 - vS.y) * 1.6;
 o += (uSky * 1.6 + uKeyC * .35) * pow(1. - max(dot(N, V), 0.), 3.) * (.35 + .65 * max(N.y, 0.)) * RIM;
#endif
 o = mix(o, vC * 1.7, vS.z); o = mix(o, uFlashC, uFlash);
 gl_FragColor = vec4(o, 1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function actorMat(L, asp) {
  return () => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, vertexColors: true, side: T.DoubleSide, defines: { RIM: (L.rim ?? 0.6).toFixed(2), HATCH: '6.', ...(L.toon ? { TOON: 1 } : {}), ...(L.flat ? { FLAT: 1 } : {}) },
    uniforms: { uKey: { value: new T.Vector3(...L.sunDir).normalize() }, uKeyC: { value: col(L.a.key).multiplyScalar(L.a.keyP) }, uSky: { value: col(L.a.sky) }, uGnd: { value: col(L.a.gnd) }, uProbeC: { value: col(L.lamp).multiplyScalar(L.a.lampP) }, uProbe: { value: new T.Vector4() }, uFlash: { value: 0 }, uMono: { value: new T.Vector4(0, 0, 0, 0) }, uFlashC: { value: col('#fff') }, uAsp: asp } });
}
function hullMat(L, asp) { return L.hullW ? new T.ShaderMaterial({ vertexShader: VS.replace('varying vec3 vN', 'uniform float uAsp; varying vec3 vN'), fragmentShader: `void main(){ gl_FragColor = vec4(${col(L.ink).toArray().map((v) => v.toFixed(3)).join(',')}, 1.); }`, vertexColors: true, side: T.BackSide, defines: { HULL: L.hullW }, uniforms: { uAsp: asp } }) : null; }
const D = {
  dark: { // Diablo, Path of Exile, No Rest for the Wicked: moonlight, fire, wet stone
    id: 'dark', name: 'Dark', bg: '#050608', tilt: 0.68, fov: 24, exposure: 1.15, sunDir: [-0.55, 1, -0.42], sun: '#8ea9dc', sunP: 1.6, hemi: ['#5d7296', '#1a1512', 0.9], lamp: '#ff8b3d', lampPower: 3.1, vignette: 0.75,
    paint: { floor: '#8d8b88', wall: '#8a8580', top: '#0d0e11', prop: '#ffffff' }, stone: { wear: 9, bevel: 7, rough: 0.55, depth: 3.2, tone: 0.2, dirt: 0.45, normal: 1.1 }, a: { key: '#a9c0ee', keyP: 1.9, sky: '#66799c', gnd: '#2a2522', lampP: 3.0 }, rim: 0.9,
    props: { stone: '#7b7772', stoneD: '#54514e', stoneL: '#8f8a84', iron: '#2b2a2b', banner: ['#9a2f28', '#47688c', '#8a6a35'], sigil: '#a98a55' }, danger: '#ff3a1c', dangerFill: 0.34, force: '#7fa8e8', tool: '#dff0ff', loot: '#ffc05a', crack: '#ff7a33' },
  ink: { // Hades, Darkest Dungeon, Borderlands: hard two-tone light, heavy black line
    id: 'ink', name: 'Ink', bg: '#0c0f13', tilt: 0.62, fov: 18, exposure: 1, toon: 1, steps: 2.6, hullW: 0.0062, ink: '#07080b', edge: '#07080b', sunDir: [-0.6, 1, 0.25], sun: '#ffe9c9', sunP: 1.25, hemi: ['#5fa0a8', '#3a3a3e', 1.55], lamp: '#ff8434', lampPower: 1.25, vignette: 0.45,
    paint: { floor: '#a3aca0', wall: '#8f9c98', top: '#11151a', prop: '#ffffff' }, stone: { wear: 5, bevel: 1.5, rough: 0.1, depth: 1, tone: 0.22, dirt: 0.12, flat: 0.55, line: 0.16 }, a: { key: '#fff1da', keyP: 1.25, sky: '#9cc4cc', gnd: '#31485a', lampP: 1.1 },
    props: { stone: '#8c8d84', stoneD: '#5d625f', stoneL: '#aaa99c', iron: '#26282d', banner: ['#a8321f', '#1f4a56', '#b57a1f'], sigil: '#f0e2c0' }, danger: '#ff3b1f', dangerFill: 0.42, force: '#1f86a8', tool: '#ffffff', loot: '#ffc22e', crack: '#ffd9a0', hatch: 1 },
  pixel: { // Dead Cells, Hyper Light Drifter: animated models drawn on a small grid with a fixed palette
    id: 'pixel', name: 'Pixel', bg: '#0b0e17', tilt: 0.72, fov: 0, exposure: 1.1, pixel: 252, sunDir: [-0.55, 1, 0.15], sun: '#a9c8e8', sunP: 1.5, hemi: ['#6a86a8', '#1c1a2a', 0.95], lamp: '#ff9440', lampPower: 2.6, vignette: 0.35,
    paint: { floor: '#8a95a0', wall: '#8b94a0', top: '#0b0e17', prop: '#ffffff' }, stone: { wear: 6, bevel: 5, rough: 0.2, depth: 2, tone: 0.3, dirt: 0.25 }, a: { key: '#cfe0f4', keyP: 1.9, sky: '#5d7a9c', gnd: '#2a2638', lampP: 2.2 }, rim: 1.1,
    props: { stone: '#7a8791', stoneD: '#4c5866', stoneL: '#a3b0b4', iron: '#2a2d38', banner: ['#8c2f39', '#2c5a6b', '#8a6a35'], sigil: '#e0c88a' }, danger: '#ff3b30', dangerFill: 0.5, force: '#5fb4e8', tool: '#ecf6f4', loot: '#ffd25a', crack: '#ffb25a' },
  concrete: { // Superhot, Mirror's Edge, Ruiner's white rooms: nothing but form, sun and one red
    id: 'concrete', name: 'Concrete', bg: '#d9d6cf', tilt: 0.66, fov: 22, exposure: 1, flat: 1, sunDir: [-0.95, 0.85, -0.5], sun: '#fff0d8', sunP: 2.6, hemi: ['#dbe6ef', '#a69f95', 1.35], lamp: '#ffd9a8', lampPower: 0.12, vignette: 0, mono: 1,
    paint: { floor: '#cfccc5', wall: '#d8d5ce', top: '#e6e3dc', prop: '#ffffff' }, stone: { wear: 1, bevel: 1.2, rough: 0.05, depth: 1, tone: 0.07, dirt: 0.05, flat: 0.5, line: 0.62 }, a: { key: '#fff0dc', keyP: 1.7, sky: '#aebccb', gnd: '#8f8a84', lampP: 0.1 }, rim: 0,
    props: { stone: '#d6d3cb', stoneD: '#bdbab2', stoneL: '#e6e3da', iron: '#3a3d40', banner: ['#2c3033', '#2c3033'], sigil: '#d9d5cc' }, danger: '#ff2a12', dangerFill: 0.3, force: '#22356e', tool: '#0f5fe0', loot: '#f5a800', crack: '#ff2a12' },
};
for (const L of Object.values(D)) { const asp = { value: 1 }; L.asp = asp; L.wallHigh = 2.7; L.wallLow = 0.9; L.env = envMaterials(L); L.actorMaterial = actorMat(L, asp); L.hull = hullMat(L, asp); }
export const LOOKS = [D.dark, D.ink, D.pixel, D.concrete];
