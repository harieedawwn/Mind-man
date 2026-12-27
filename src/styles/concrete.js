// 5. CONCRETE: flat-shaded facets, bare grey yard, one low sun with long hard shadows.
import { make3D, build, T } from './base3d.js';
const box = (w, h, d) => new T.BoxGeometry(w, h, d), cone = (r, h, n = 4) => new T.ConeGeometry(r, h, n), cyl = (a, b, h, n = 6) => new T.CylinderGeometry(a, b, h, n), Q = Math.PI / 4;
export default () => {
  const mat = (c) => new T.MeshLambertMaterial({ color: c, flatShading: true });
  const C = { dark: mat('#3a4046'), darker: mat('#23272b'), white: mat('#f4f3ee'), steel: mat('#8f989e'), floor: mat('#c9c6bd'), wall: mat('#dedbd2'), edge: mat('#b3b0a7'), blue: mat('#1f56e0'), skin: mat('#ffd9b5'), y: mat('#ffb400'), y2: mat('#ff7a00'), y3: mat('#e0106a'), rust: mat('#7a4636') };
  const face = new T.MeshBasicMaterial({ color: '#ff3a1f' }), sun = new T.DirectionalLight('#fff0d6', 3.1);
  return make3D({
    tilt: 0.66, sun, sunDir: new T.Vector3(-18, 15, -9), shadowType: T.PCFShadowMap, selfShadow: false,
    danger: '#ff2f14', force: '#1b2a6b', tool: '#1f56e0', loot: '#ffb400', dust: '#ffffff', bit: new T.TetrahedronGeometry(1.3), barG: box(3.6, 1, 0.42), barM: C.blue,
    setup(s) { s.background = new T.Color('#aeb3b0'); s.add(new T.HemisphereLight('#cfe0f2', '#a89f90', 1.55)); },
    room(g, S) {
      const add = (geo, m, x, y, z, r = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = r; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      add(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), mat('#aeaca4'), S.W / 2, -0.02, S.H / 2).castShadow = false;
      for (let x = 0; x < S.W; x += 2) for (let z = 0; z < S.H; z += 2) { const v = ((x * 7 + z * 13) % 5) / 5; add(new T.PlaneGeometry(1.95, 1.95).rotateX(-Math.PI / 2), v < 0.2 ? mat('#c2bfb6') : v > 0.7 ? mat('#cfccc3') : C.floor, x + 1, 0, z + 1).castShadow = false; }
      add(box(S.W + 1.2, 0.8, 0.6), C.wall, S.W / 2, 0.4, -0.3); add(box(S.W + 1.2, 0.35, 0.6), C.wall, S.W / 2, 0.17, S.H + 0.3); add(box(0.6, 0.6, S.H), C.wall, -0.3, 0.3, S.H / 2); add(box(0.6, 0.6, S.H), C.wall, S.W + 0.3, 0.3, S.H / 2);
      for (const w of S.walls) { add(box(w.w, 1.3, w.h), C.wall, w.x + w.w / 2, 0.65, w.y + w.h / 2); add(box(w.w - 0.3, 0.1, w.h - 0.3), C.edge, w.x + w.w / 2, 1.32, w.y + w.h / 2); }
      const e = S.exit, on = S.exit.open, tall = e.h > e.w, n = 6; for (let i = 0; i < n; i++) add(box(tall ? e.w : e.w / n - 0.12, 0.06, tall ? e.h / n - 0.12 : e.h), on ? C.y : C.steel, e.x + (tall ? e.w / 2 : ((i + 0.5) * e.w) / n), 0.03, e.y + (tall ? ((i + 0.5) * e.h) / n : e.h / 2)).castShadow = false;
    },
    guard: (t) => build({
      slicer: () => [[cone(0.78, 2.7), C.dark, 0, 1.35, 0, 0, Q], [box(0.95, 0.16, 0.95), C.darker, 0, 0.08], [box(0.42, 0.13, 0.1), face, 0, 0.95, 0.37, -0.2]],
      charger: () => [[box(1.45, 0.95, 1.5), C.rust, 0, 0.72, -0.1], [cone(0.95, 0.9), C.darker, 0, 0.72, 0.95, Math.PI / 2, Q, 0, 1, 1, 0.75], [box(0.22, 0.12, 0.06), face, -0.42, 1.05, 0.68], [box(0.22, 0.12, 0.06), face, 0.42, 1.05, 0.68], ...[-1, 1].flatMap((s) => [[cone(0.2, 1), C.white, s * 0.88, 1.35, 0.45, 0.8, 0, -s * 0.4], [box(0.3, 0.3, 0.4), C.darker, s * 0.48, 0.14, 0.35], [box(0.3, 0.3, 0.4), C.darker, s * 0.48, 0.14, -0.5]])],
      magnet: () => [[box(1.9, 0.55, 0.62), C.dark, 0, 0.5], ...[-1, 1].flatMap((s) => [[box(0.55, 0.9, 0.62), C.dark, s * 0.675, 1.1], [box(0.55, 0.4, 0.62), C.white, s * 0.675, 1.72], [box(0.3, 0.24, 0.5), C.darker, s * 0.5, 0.12], [box(0.18, 0.12, 0.06), face, s * 0.25, 0.55, 0.32]])],
      stalker: () => [[cyl(0.4, 0.82, 1.7, 5), C.darker, 0, 0.85], [cone(0.52, 0.8, 5), C.darker, 0, 1.95], [cyl(0.32, 0.32, 0.12, 5), C.white, 0, 1.42, 0.42, 1.35], [box(0.08, 0.22, 0.06), face, -0.11, 1.45, 0.5, -0.2], [box(0.08, 0.22, 0.06), face, 0.11, 1.45, 0.5, -0.2]],
    }[t]()),
    player: () => build([[cyl(0.32, 0.44, 0.62, 6), C.blue, 0, 0.5], [box(0.52, 0.44, 0.46), C.skin, 0, 0.98], [box(0.58, 0.24, 0.54), C.blue, 0, 1.2], [box(0.54, 0.1, 0.22), C.blue, 0, 1.12, 0.32], [box(0.08, 0.13, 0.04), C.darker, -0.13, 0.97, 0.24], [box(0.08, 0.13, 0.04), C.darker, 0.13, 0.97, 0.24], [box(0.2, 0.2, 0.3), C.darker, -0.19, 0.1, 0.03], [box(0.2, 0.2, 0.3), C.darker, 0.19, 0.1, 0.03]]),
    case: (v) => (v === 50 ? build([[cyl(0.32, 0.32, 0.2, 6), C.steel, 0, 0.25, 0, 0.6]]) : build([[box(1, 0.58, 0.6), v === 300 ? C.y3 : v === 200 ? C.y2 : C.y, 0, 0.3], [box(0.4, 0.1, 0.12), C.darker, 0, 0.66], [box(1.02, 0.08, 0.62), C.darker, 0, 0.32]])),
  });
};
