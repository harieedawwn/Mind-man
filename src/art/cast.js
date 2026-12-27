// The five characters. surf = [metal, roughness, glow].
import * as T from 'three';
import { Forge, J, V } from './forge.js';
import { restQ, restP, ID } from './rig.js';
const CLOTH = [0, 0.95, 0], LEATHER = [0.05, 0.6, 0], IRON = [0.85, 0.42, 0], BRONZE = [0.8, 0.38, 0], SKINNY = [0, 0.7, 0], GLOW = [0, 1, 1];
const mix = (a, b, t) => V(a).clone().lerp(V(b), t), add = (a, x, y, z) => V(a).clone().add(new T.Vector3(x, y, z)), TORSO = ['pelvis', 'spine_01', 'spine_02', 'spine_03'], SIDES = [['_l', 1], ['_r', -1]];
const fold = (n, amt) => (a, v) => 1 + Math.sin(a * n + v * 1.3) * amt * v + Math.sin(a * (n * 2 + 1) + 1) * amt * 0.4 * v; // cloth folds deepen toward the hem
const grip = (s) => { const q = restQ[ID['hand' + s]], p = restP[ID['hand' + s]]; const ax = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(q); return { o: p.clone().add(ax(0, 0.085, 0)).add(ax(s === '_l' ? -0.02 : 0.02, 0, 0)), up: ax(0, 0, 1), out: ax(0, 1, 0), side: ax(1, 0, 0) }; };
function limbs(f, o) {
  for (const [s] of SIDES) {
    const th = J['thigh' + s], ca = J['calf' + s], fo = J['foot' + s], ba = J['ball' + s], ua = J['upperarm' + s], la = J['lowerarm' + s], ha = J['hand' + s], L = o.leg, A = o.arm;
    f.loft([[add(th, 0, 0.06, 0), L * 1.18, L * 1.2, o.trouser], [mix(th, ca, 0.35), L * 1.12, L * 1.18], [mix(th, ca, 0.85), L * 0.82, L * 0.84], [mix(ca, fo, 0.05), L * 0.8, L * 0.82], [mix(ca, fo, 0.3), L * 0.86, L * 0.98], [mix(ca, fo, 0.75), L * 0.6, L * 0.64], [fo, L * 0.55, L * 0.6]], { n: 8, c: o.trouser, s: CLOTH, bones: ['pelvis', 'thigh' + s, 'calf' + s, 'foot' + s] });
    f.loft([[mix(ca, fo, 0.22), L * 1.02, L * 1.14, o.boot], [mix(ca, fo, 0.3), L * 0.96, L * 1.06], [mix(ca, fo, 0.8), L * 0.74, L * 0.8], [add(fo, 0, -0.03, 0), L * 0.74, L * 0.82]], { n: 8, c: o.boot, s: LEATHER, bones: ['calf' + s, 'foot' + s] });
    const d = ba.clone().sub(fo); d.y = 0; d.normalize(); const h = (t, y) => new T.Vector3(fo.x + d.x * t, y, fo.z + d.z * t);
    f.loft([[h(-0.09, 0.05), L * 0.5, 0.045, o.boot], [h(0.0, 0.065), L * 0.66, 0.065], [h(0.1, 0.05), L * 0.68, 0.05], [h(0.2, 0.035), L * 0.6, 0.034], [h(0.26, 0.028), L * 0.3, 0.022]], { n: 8, c: o.boot, s: LEATHER, bones: ['foot' + s, 'ball' + s], ref: [0, 1, 0] });
    f.loft([[add(ua, 0, 0.02, 0), A * 1.3, A * 1.3, o.sleeve], [mix(ua, la, 0.4), A * 1.1, A * 1.15], [mix(ua, la, 0.9), A * 0.86, A * 0.9], [mix(la, ha, 0.25), A * 0.92, A * 0.95], [mix(la, ha, 0.85), A * 0.62, A * 0.68]], { n: 8, c: o.sleeve, s: CLOTH, bones: ['clavicle' + s, 'upperarm' + s, 'lowerarm' + s, 'hand' + s] });
    f.loft([[mix(J['clavicle' + s], ua, 0.35), A * 1.1, A * 1.5, o.sleeve], [mix(J['clavicle' + s], ua, 0.75), A * 1.45, A * 1.65], [mix(ua, la, 0.06), A * 1.5, A * 1.55], [mix(ua, la, 0.28), A * 1.16, A * 1.2]], { n: 9, c: o.sleeve, s: CLOTH, bones: ['clavicle' + s, 'upperarm' + s] });
    f.loft([[mix(la, ha, 0.3), A * 1.12, A * 1.14, o.bracer], [mix(la, ha, 0.38), A * 1.06, A * 1.08], [mix(la, ha, 0.9), A * 0.8, A * 0.84]], { n: 8, c: o.bracer, s: o.bracerS || LEATHER, bones: ['lowerarm' + s, 'hand' + s] });
    const G = grip(s), hq = (y, x, z) => ha.clone().addScaledVector(G.out, y).addScaledVector(G.side, x).addScaledVector(G.up, z);
    f.loft([[hq(-0.01, 0, 0), 0.036 * o.hand, 0.042 * o.hand, o.glove], [hq(0.05, 0, 0.004), 0.04 * o.hand, 0.056 * o.hand], [hq(0.11, s === '_l' ? -0.02 : 0.02, 0.004), 0.05 * o.hand, 0.055 * o.hand], [hq(0.135, s === '_l' ? -0.03 : 0.03, 0), 0.03 * o.hand, 0.042 * o.hand]], { n: 7, c: o.glove, s: LEATHER, bones: 'hand' + s });
  }
}
function torso(f, o) {
  const p = J.pelvis, n = J.neck_01, W = o.w, D = o.d, y = (t) => p.y - 0.06 + (n.y - p.y + 0.02) * t, z = (t) => p.z + (n.z - p.z) * t;
  f.loft([[[0, y(-0.06), z(0)], W * 0.8, D * 0.86, o.belt || o.c], [[0, y(0.08), z(0.08)], W * 0.92, D * 0.96, o.belt || o.c], [[0, y(0.28), z(0.28)], W * 0.86, D * 0.9], [[0, y(0.55), z(0.55) + 0.015], W * 1.08, D * 1.1], [[0, y(0.78), z(0.78) + 0.01], W * 1.2, D * 1.08], [[0, y(0.92), z(0.92)], W * 1.02, D * 0.86], [[0, y(1.0), z(1)], W * 0.5, D * 0.58], [[0, y(1.17), z(1) + 0.02], 0.062, 0.068]], { n: 12, up: 1, c: o.c, s: o.s || CLOTH, bones: [...TORSO, 'neck_01'], power: 0.85 });
}
const HEAD = () => add(J.head, 0, 0.075, 0.015);

function thief() { // ash-white cloak over dark leather: the one pale figure in the room
  const f = new Forge(), cloak = '#cfd0c6', cloakD = '#8d918b', dark = '#2a2c31';
  limbs(f, { leg: 0.078, arm: 0.052, hand: 0.95, trouser: '#33353b', boot: '#3a2d26', sleeve: '#2d3036', bracer: '#5a4435', glove: '#2b2522' });
  torso(f, { w: 0.155, d: 0.115, c: '#30333a', belt: '#4b382c' });
  f.loft([[[0, 1.02, J.pelvis.z], 0.158, 0.122, '#6b5140'], [[0, 0.965, J.pelvis.z], 0.162, 0.126, '#5a4334']], { n: 12, up: 1, open: 1, c: '#5a4334', s: LEATHER, bones: ['pelvis', 'spine_01'] });
  f.loft([[[0, 0.98, J.pelvis.z], 0.16, 0.125, dark], [[0, 0.8, J.pelvis.z], 0.2, 0.16, dark], [[0, 0.62, J.pelvis.z], 0.235, 0.19, '#1f2125']], { n: 14, up: 1, open: 1, c: dark, s: CLOTH, shape: fold(5, 0.1), bones: ['pelvis', 'thigh_l', 'thigh_r'], gap: (a, v) => Math.abs(Math.sin(a)) > 0.93 && v > 0.3 });
  f.box(add(J.pelvis, -0.17, 0.0, 0.03), [0.07, 0.13, 0.11], '#5a4334', LEATHER, 'pelvis', [0, 0, 0.15]);
  // mantle, then hood with a deep opening
  const n = J.neck_01; f.loft([[[0, n.y + 0.05, n.z + 0.01], 0.075, 0.085, cloak], [[0, n.y - 0.02, n.z], 0.15, 0.125, cloak], [[0, n.y - 0.075, n.z - 0.005], 0.235, 0.15, cloak], [[0, n.y - 0.15, n.z - 0.005], 0.285, 0.175, cloak], [[0, n.y - 0.25, n.z - 0.005], 0.29, 0.19, cloakD]], { n: 20, up: 1, open: 1, c: cloak, s: CLOTH, shape: fold(5, 0.07), bones: ['spine_03', 'neck_01', 'clavicle_l', 'clavicle_r'], drop: (a, v) => (v === 1 ? Math.abs(Math.cos(a)) * 0.1 - Math.abs(Math.sin(a * 6)) * 0.03 : 0) });
  const h = HEAD(); f.loft([[add(h, 0, -0.09, -0.02), 0.085, 0.1, cloakD], [add(h, 0, -0.02, 0.0), 0.118, 0.135, cloak], [add(h, 0, 0.06, -0.005), 0.122, 0.14, cloak], [add(h, 0, 0.13, -0.03), 0.095, 0.115, cloak], [add(h, 0, 0.17, -0.075), 0.045, 0.06, cloak], [add(h, 0, 0.165, -0.13), 0.012, 0.016, cloakD]], { n: 12, up: 1, c: cloak, s: CLOTH, bones: 'head', gap: (a, v) => Math.sin(a) > 0.62 && v > 0.12 && v < 0.62 });
  f.loft([[add(h, 0, -0.08, 0.0), 0.07, 0.08, '#17181b'], [add(h, 0, 0.0, 0.012), 0.092, 0.1], [add(h, 0, 0.09, 0), 0.085, 0.1]], { n: 10, up: 1, c: '#101114', s: SKINNY, bones: 'head' });
  f.box(add(h, 0, 0.022, 0.108), [0.1, 0.014, 0.014], '#e8f4ff', [0, 1, 0.75], 'head');
  cape(f, { w0: 0.2, w1: 0.34, len: 1.02, c: cloak, d: cloakD, rag: 0.05 });
  return f.build();
}
function cape(f, o) {
  const N = 9, M = 8, top = J.neck_01, ids = [];
  for (const side of [1, -1]) { const g = []; for (let j = 0; j <= M; j++) { const v = j / M, row = []; for (let k = 0; k <= N; k++) { const u = (k / N) * 2 - 1, w = o.w0 + (o.w1 - o.w0) * v ** 0.8, x = u * w, bow = (1 - u * u) * 0.05, y = top.y - 0.03 - v * o.len - (j === M ? (k % 2) * (o.rag || 0) : 0), z = top.z - 0.13 - bow + Math.sin(u * 9 + v) * 0.018 * v - v * 0.05 + (Math.abs(u) > 0.8 ? 0.05 : 0) * (1 - v) - (side > 0 ? 0 : -0.012); const t = (v * o.len) / 0.36, a = Math.min(2, Math.floor(t)), b = Math.min(2, a + 1), m = Math.min(1, t - a); const c = new T.Color(o.c).lerp(new T.Color(o.d), v * 0.7 + (side < 0 ? 0.3 : 0)); row.push(push(f, [x, y, z], c, [[a, 1 - m], [b, m]], v, o)); } g.push(row); } ids.push(g); }
  ids.forEach((g, s) => { for (let j = 0; j < M; j++) for (let k = 0; k < N; k++) { const a = g[j][k], b = g[j][k + 1], c = g[j + 1][k], d = g[j + 1][k + 1]; s === 0 ? f.i.push(a, c, b, b, c, d) : f.i.push(a, b, c, b, d, c); } });
}
function push(f, p, col, w, v, o) { f.p.push(...p); f.c.push(col.r, col.g, col.b); f.s.push(...(o.s || CLOTH)); const spine = v < 0.12 ? 0.8 : 0; f.si.push(ID['cape' + w[0][0]], ID['cape' + w[1][0]], ID.spine_03, 0); f.sw.push(w[0][1] * (1 - spine), w[1][1] * (1 - spine), spine, 0); return f.p.length / 3 - 1; }

function headsman() { // tall iron hood, long black robe split by a dark red apron, a sword longer than he is
  const f = new Forge(), robe = '#26272d', robeD = '#17181c', red = '#6e1f1c', iron = '#7d838a';
  limbs(f, { leg: 0.085, arm: 0.062, hand: 1.1, trouser: '#1c1d21', boot: '#25211f', sleeve: robe, bracer: iron, bracerS: IRON, glove: '#201d1c' });
  torso(f, { w: 0.18, d: 0.135, c: robe, belt: '#2f2926' });
  const pz = J.pelvis.z; f.loft([[[0, 1.06, pz], 0.175, 0.14, '#3a322d', LEATHER], [[0, 0.98, pz], 0.185, 0.145, robe], [[0, 0.7, pz], 0.255, 0.215, robe], [[0, 0.4, pz], 0.3, 0.27, robe], [[0, 0.16, pz], 0.335, 0.3, robeD]], { n: 20, up: 1, open: 1, c: robe, s: CLOTH, shape: fold(6, 0.09), bones: ['pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'], drop: (a, v) => (v === 1 ? Math.sin(a * 11) * 0.03 : 0) });
  f.loft([[[0, 1.05, pz + 0.12], 0.075, 0.03, red], [[0, 0.75, pz + 0.225], 0.095, 0.022, red], [[0, 0.45, pz + 0.285], 0.115, 0.02, red], [[0, 0.24, pz + 0.32], 0.125, 0.018, '#451312']], { n: 8, up: 1, c: red, s: CLOTH, bones: ['pelvis', 'thigh_l', 'thigh_r'], shape: fold(3, 0.05) });
  for (const [s, k] of SIDES) for (let i = 0; i < 3; i++) { const u = J['upperarm' + s]; f.loft([[[u.x - k * 0.035 + k * i * 0.03, u.y + 0.1 - i * 0.055, u.z], 0.035, 0.05, iron], [[u.x + k * (0.02 + i * 0.028), u.y + 0.075 - i * 0.06, u.z], 0.1, 0.115, iron], [[u.x + k * (0.045 + i * 0.026), u.y + 0.015 - i * 0.062, u.z], 0.112 - i * 0.008, 0.128 - i * 0.01, '#565b61']], { n: 10, up: 1, open: 1, c: iron, s: IRON, bones: i ? 'upperarm' + s : 'clavicle' + s }); }
  const h = HEAD(), n = J.neck_01; f.loft([[[0, n.y - 0.13, n.z + 0.01], 0.2, 0.15, robeD], [[0, n.y - 0.04, n.z + 0.01], 0.145, 0.125, robe], [add(h, 0, -0.08, 0), 0.105, 0.115, robe]], { n: 12, up: 1, open: 1, c: robe, s: CLOTH, bones: ['spine_03', 'neck_01', 'head'] });
  f.loft([[add(h, 0, -0.15, 0.03), 0.075, 0.1, '#4d5257'], [add(h, 0, -0.1, 0.015), 0.112, 0.136, iron], [add(h, 0, 0.02, 0.008), 0.122, 0.146, iron], [add(h, 0, 0.13, 0.0), 0.12, 0.142, iron], [add(h, 0, 0.18, -0.005), 0.1, 0.118, '#8d949b'], [add(h, 0, 0.19, -0.005), 0.02, 0.03, '#8d949b']], { n: 8, up: 1, c: iron, s: IRON, bones: 'head', turn: Math.PI / 8 });
  f.plate([[0.16, -0.02], [0.13, 0.17], [0.03, 0.3], [-0.14, 0.34], [-0.25, 0.22], [-0.2, 0.0], [-0.15, -0.12]], [0, 0, 1], [0, 1, 0], add(h, 0, 0.05, 0), 0.03, '#565b61', IRON, 'head', 0.6); // crest
  f.box(add(h, 0, 0.03, 0.128), [0.135, 0.02, 0.03], '#ff5a2a', GLOW, 'head'); f.box(add(h, 0, -0.045, 0.136), [0.018, 0.13, 0.022], '#4d5257', IRON, 'head');
  const G = grip('_r'), at = (d) => G.o.clone().addScaledVector(G.up, d);
  f.loft([[at(-0.34), 0.02, 0.02, '#3a2a20'], [at(0.12), 0.018, 0.018]], { n: 6, c: '#3a2a20', s: LEATHER, bones: 'hand_r' }); f.loft([[at(-0.4), 0.02, 0.02, iron], [at(-0.37), 0.042, 0.042], [at(-0.33), 0.02, 0.02]], { n: 6, c: iron, s: IRON, bones: 'hand_r' });
  f.plate([[-0.2, -0.02], [0.2, -0.02], [0.23, 0.03], [-0.23, 0.03]], G.out, G.up, at(0.13), 0.05, '#565b61', IRON, 'hand_r', 0.8);
  f.plate([[-0.058, 0], [0.058, 0], [0.068, 0.6], [0.075, 1.32], [0.0, 1.52], [-0.075, 1.32], [-0.068, 0.6]], G.out, G.up, at(0.16), 0.034, '#aeb6bd', [0.95, 0.28, 0], 'hand_r', 0.35);
  return f.build();
}
function ram() { // a wall of bronze and hide, horns first
  const f = new Forge(), bronze = '#9a7142', bronzeD = '#5d4128', hide = '#3b302a', fur = '#574536';
  limbs(f, { leg: 0.118, arm: 0.092, hand: 1.5, trouser: '#2f2824', boot: '#2a211c', sleeve: '#4a3c33', bracer: bronze, bracerS: BRONZE, glove: '#2a211c' });
  torso(f, { w: 0.275, d: 0.215, c: hide, belt: '#2a211c' });
  const pz = J.pelvis.z, sp = J.spine_03; // layered chest and back plates
  f.loft([[[0, 1.1, pz], 0.24, 0.205, bronzeD], [[0, 1.2, pz + 0.01], 0.285, 0.24, bronze], [[0, 1.33, pz + 0.015], 0.325, 0.265, bronze], [[0, 1.45, pz + 0.005], 0.3, 0.23, bronze], [[0, 1.52, pz - 0.01], 0.19, 0.15, bronzeD]], { n: 14, up: 1, open: 1, c: bronze, s: BRONZE, bones: ['spine_01', 'spine_02', 'spine_03'], power: 0.8 });
  for (let i = 0; i < 3; i++) f.loft([[[0, 1.06 - i * 0.12, pz], 0.232 + i * 0.022, 0.195 + i * 0.024, bronze], [[0, 0.93 - i * 0.12, pz], 0.262 + i * 0.024, 0.226 + i * 0.026, bronzeD]], { n: 14, up: 1, open: 1, c: bronze, s: BRONZE, bones: ['pelvis', 'thigh_l', 'thigh_r'], power: 0.85, gap: (a) => i > 0 && Math.abs(Math.cos(a * 1)) < 0.13 });
  for (const [s, k] of SIDES) { const u = J['upperarm' + s]; for (let i = 0; i < 3; i++) f.loft([[[u.x - k * 0.06 + k * i * 0.03, u.y + 0.19 - i * 0.075, u.z], 0.05, 0.07, bronze], [[u.x + k * (0.02 + i * 0.03), u.y + 0.15 - i * 0.08, u.z], 0.165, 0.19, bronze], [[u.x + k * (0.06 + i * 0.03), u.y + 0.045 - i * 0.085, u.z], 0.185 - i * 0.015, 0.21 - i * 0.02, bronzeD]], { n: 12, up: 1, open: 1, c: bronze, s: BRONZE, bones: i ? 'upperarm' + s : 'clavicle' + s }); }
  f.loft([[[0, sp.y + 0.33, pz - 0.05], 0.13, 0.13, fur], [[0, sp.y + 0.27, pz - 0.06], 0.25, 0.21, fur], [[0, sp.y + 0.16, pz - 0.07], 0.33, 0.25, fur], [[0, sp.y + 0.05, pz - 0.08], 0.31, 0.25, '#33281f']], { n: 26, up: 1, open: 1, c: fur, s: CLOTH, bones: ['spine_03', 'clavicle_l', 'clavicle_r'], shape: (a, v) => 1 + (Math.sin(a * 13) * 0.05 + Math.sin(a * 7) * 0.04) * v, drop: (a, v) => (v === 1 ? Math.sin(a * 13) * 0.05 : 0) });
  const h = add(HEAD(), 0, -0.03, 0.05); // wedge helm
  f.loft([[add(h, 0, -0.12, 0.02), 0.11, 0.13, bronzeD], [add(h, 0, -0.03, 0.03), 0.135, 0.165, bronze], [add(h, 0, 0.07, 0.01), 0.135, 0.16, bronze], [add(h, 0, 0.155, -0.02), 0.085, 0.11, bronze], [add(h, 0, 0.185, -0.03), 0.02, 0.03, bronze]], { n: 10, up: 1, c: bronze, s: BRONZE, bones: 'head', shape: (a) => 1 + Math.max(0, Math.sin(a)) ** 6 * 0.28 });
  f.box(add(h, 0.065, 0.02, 0.165), [0.055, 0.016, 0.03], '#ff7a2a', GLOW, 'head', [0, 0.5, -0.25]); f.box(add(h, -0.065, 0.02, 0.165), [0.055, 0.016, 0.03], '#ff7a2a', GLOW, 'head', [0, -0.5, 0.25]);
  for (const [, k] of SIDES) { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = 1.35 + t * 5.0, r = 0.19 - t * 0.075, q = 0.078 * (1 - t) ** 0.7 + 0.006; pts.push([add(h, k * (0.1 + t * 0.19), 0.02 + Math.sin(a) * r, -0.05 + Math.cos(a) * r), q, q, i % 2 ? '#a2937a' : '#b8a88c']); } f.loft(pts, { n: 8, c: '#b8a88c', s: [0, 0.55, 0], bones: 'head', ref: [1, 0, 0] }); }
  return f.build();
}
function lodestar() { // a floating priest: closed robe, blank mask, an iron ring that drags the room toward him
  const f = new Forge(), robe = '#22344a', robeD = '#121c2a', gold = '#b9935a', pz = J.pelvis.z;
  limbs(f, { leg: 0.06, arm: 0.05, hand: 1.05, trouser: robeD, boot: robeD, sleeve: robe, bracer: gold, bracerS: BRONZE, glove: '#c9c2b4' });
  torso(f, { w: 0.155, d: 0.12, c: robe, belt: gold });
  f.loft([[[0, 1.08, pz], 0.15, 0.118, gold, BRONZE], [[0, 1.0, pz], 0.158, 0.125, robe], [[0, 0.7, pz], 0.2, 0.17, robe], [[0, 0.35, pz], 0.25, 0.225, robe], [[0, 0.02, pz - 0.02], 0.3, 0.28, robeD], [[0, -0.18, pz - 0.08], 0.24, 0.24, robeD]], { n: 22, up: 1, open: 1, c: robe, s: CLOTH, shape: fold(7, 0.1), bones: ['pelvis', 'thigh_l', 'thigh_r'], drop: (a, v) => (v === 1 ? Math.sin(a * 9) * 0.09 : 0) });
  for (const [s] of SIDES) { const la = J['lowerarm' + s], ha = J['hand' + s]; f.loft([[mix(la, ha, -0.1), 0.066, 0.07, robe], [mix(la, ha, 0.5), 0.1, 0.12, robe], [mix(la, ha, 0.95), 0.13, 0.18, robeD]], { n: 12, open: 1, c: robe, s: CLOTH, bones: ['upperarm' + s, 'lowerarm' + s], shape: fold(4, 0.06) }); }
  const n = J.neck_01, h = HEAD(); f.loft([[[0, n.y + 0.03, n.z], 0.09, 0.095, gold], [[0, n.y - 0.05, n.z], 0.2, 0.15, gold], [[0, n.y - 0.14, n.z + 0.01], 0.215, 0.165, '#7a5e38']], { n: 14, up: 1, open: 1, c: gold, s: BRONZE, bones: ['spine_03', 'neck_01'] });
  f.loft([[add(h, 0, -0.1, -0.01), 0.09, 0.105, robeD], [add(h, 0, 0.0, -0.01), 0.12, 0.135, robe], [add(h, 0, 0.1, -0.02), 0.115, 0.13, robe], [add(h, 0, 0.165, -0.035), 0.075, 0.09, robe], [add(h, 0, 0.19, -0.06), 0.015, 0.02, robe]], { n: 12, up: 1, c: robe, s: CLOTH, bones: 'head' });
  f.loft([[add(h, 0, -0.13, 0.085), 0.02, 0.02, '#e4dcc8'], [add(h, 0, -0.07, 0.085), 0.064, 0.05], [add(h, 0, 0.02, 0.085), 0.084, 0.06], [add(h, 0, 0.1, 0.075), 0.07, 0.055], [add(h, 0, 0.15, 0.06), 0.03, 0.03]], { n: 12, up: 1, c: '#e4dcc8', s: [0.1, 0.35, 0], bones: 'head' });
  for (const k of [-1, 1]) f.box(add(h, k * 0.034, 0.02, 0.14), [0.034, 0.01, 0.012], '#10141a', CLOTH, 'head', [0, k * 0.35, 0]);
  return f.build();
}
function shade() { // thin, torn, too long in the arm. White mask, two hooked blades
  const f = new Forge(), rag = '#2c2836', ragD = '#15131b', pz = J.pelvis.z;
  limbs(f, { leg: 0.058, arm: 0.042, hand: 0.95, trouser: ragD, boot: '#1c1820', sleeve: '#23202b', bracer: '#6b6356', bracerS: CLOTH, glove: '#3a3440' });
  torso(f, { w: 0.135, d: 0.1, c: '#23202b', belt: ragD });
  f.loft([[[0, 1.04, pz], 0.14, 0.108, ragD], [[0, 0.8, pz], 0.185, 0.16, rag], [[0, 0.52, pz], 0.24, 0.22, ragD]], { n: 18, up: 1, open: 1, c: rag, s: CLOTH, shape: fold(5, 0.14), bones: ['pelvis', 'thigh_l', 'thigh_r'], drop: (a, v) => (v === 1 ? -Math.abs(Math.sin(a * 5)) * 0.22 : 0), gap: (a, v) => v > 0.5 && Math.sin(a * 6) > 0.6 });
  const n = J.neck_01, h = HEAD(); f.loft([[[0, n.y + 0.04, n.z], 0.085, 0.09, rag], [[0, n.y - 0.04, n.z], 0.175, 0.135, rag], [[0, n.y - 0.17, n.z], 0.235, 0.17, rag], [[0, n.y - 0.32, n.z], 0.245, 0.185, ragD]], { n: 20, up: 1, open: 1, c: rag, s: CLOTH, shape: fold(5, 0.08), bones: ['spine_03', 'neck_01', 'upperarm_l', 'upperarm_r'], drop: (a, v) => (v === 1 ? -Math.abs(Math.sin(a * 6)) * 0.16 : 0) });
  f.loft([[add(h, 0, -0.1, -0.02), 0.09, 0.1, ragD], [add(h, 0, 0, -0.01), 0.112, 0.13, rag], [add(h, 0, 0.09, -0.02), 0.108, 0.125, rag], [add(h, 0, 0.16, -0.06), 0.06, 0.08, rag], [add(h, 0, 0.15, -0.15), 0.01, 0.02, ragD]], { n: 12, up: 1, c: rag, s: CLOTH, bones: 'head' });
  f.loft([[add(h, 0, -0.17, 0.09), 0.008, 0.01, '#efe9dc'], [add(h, 0, -0.08, 0.09), 0.046, 0.045], [add(h, 0, 0.02, 0.085), 0.072, 0.058], [add(h, 0, 0.1, 0.07), 0.062, 0.052], [add(h, 0, 0.14, 0.05), 0.03, 0.03]], { n: 10, up: 1, c: '#efe9dc', s: [0, 0.4, 0], bones: 'head' });
  for (const k of [-1, 1]) f.box(add(h, k * 0.03, 0.02, 0.136), [0.02, 0.05, 0.012], '#08080a', CLOTH, 'head', [0, k * 0.4, k * 0.3]);
  for (const [s, k] of SIDES) { const G = grip(s), at = (d) => G.o.clone().addScaledVector(G.up, d); f.loft([[at(-0.1), 0.014, 0.014, '#3a2f2a'], [at(0.08), 0.014, 0.014]], { n: 6, c: '#3a2f2a', s: LEATHER, bones: 'hand' + s }); const o = 1; f.plate([[-0.02, 0], [0.025, 0], [0.05, 0.25], [0.13, 0.48], [0.27, 0.62], [0.08, 0.57], [-0.01, 0.35]].map(([a, b]) => [a * o, b]), G.out, G.up, at(0.08), 0.02, '#b8bfc6', [0.95, 0.25, 0], 'hand' + s, 0.4); }
  cape(f, { w0: 0.18, w1: 0.3, len: 1.05, c: rag, d: ragD, rag: 0.16 });
  return f.build();
}
export const CAST = { thief, slicer: headsman, charger: ram, magnet: lodestar, stalker: shade };
export const SCALE = { thief: 1.22, slicer: 1.42, charger: 1.5, magnet: 1.32, stalker: 1.34 };
