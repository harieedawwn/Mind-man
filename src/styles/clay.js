// 4. CLAY: hand-made modelling clay on a tabletop, soft warm light, tilted camera.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { make3D, build, T } from './base3d.js';
const lump = (g, a = 0.035) => { // finger dents, so nothing looks machine made
  const p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 4.1 + v.y * 2.3) * Math.sin(v.y * 3.7 + v.z * 3.1) * Math.cos(v.z * 4.3 + v.x * 1.7); v.multiplyScalar(1 + (n * a) / Math.max(0.35, v.length())); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
const box = (w, h, d, r = 0.12) => lump(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1))), ball = (r) => lump(new T.SphereGeometry(r, 22, 16)), cap = (r, l) => lump(new T.CapsuleGeometry(r, l, 6, 16)), cone = (r, h) => lump(new T.ConeGeometry(r, h, 18, 3));
export default () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) { const v = 110 + Math.random() * 36; x.strokeStyle = `rgba(${v},${v},${v},.35)`; x.lineWidth = 1 + Math.random() * 3; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 14, Math.random() * 6, Math.random() * 6 + 1); x.stroke(); }
  const bump = new T.CanvasTexture(cv); bump.wrapS = bump.wrapT = T.RepeatWrapping;
  const mat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.82, bumpMap: bump, bumpScale: 1.6 });
  const C = { teal: mat('#2f9e97'), cream: mat('#fbf0da'), black: mat('#2b2530'), brown: mat('#b4552d'), tan: mat('#f0b98a'), blue: mat('#4a63c9'), grey: mat('#d5d8dc'), plum: mat('#6c4a73'), wall: mat('#e2875a'), rim: mat('#c96f47'), coral: mat('#f2583a'), y1: mat('#ffc62e'), y2: mat('#ff9a2e'), y3: mat('#e84f82'), part: mat('#9aa3aa'), red: mat('#e02d1b') };
  const sun = new T.DirectionalLight('#ffe7c4', 2.7), eye = ball(0.13), pin = ball(0.065);
  const eyes = (y, z, g, s = 1) => [-1, 1].flatMap((k) => [[eye, C.cream, k * g, y, z, 0, 0, 0, s, s, s], [pin, C.black, k * g, y, z + 0.11 * s, 0, 0, 0, s, s, s]]);
  return make3D({
    tilt: 0.6, sun, sunDir: new T.Vector3(-9, 20, 7), shadowType: T.PCFSoftShadowMap, selfShadow: true,
    danger: '#e5301c', force: '#2f62d8', tool: '#ffffff', loot: '#ffc62e', dust: '#fbe3c0', bit: ball(1), barG: box(3.8, 1, 0.5, 0.2), barM: C.cream,
    setup(s) { s.background = new T.Color('#e9c08e'); s.add(new T.HemisphereLight('#fff6ea', '#d08a5a', 1.5)); },
    room(g, S) {
      const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      const table = add(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), mat('#e9c08e'), S.W / 2, -0.35, S.H / 2); table.castShadow = false;
      const f = new T.PlaneGeometry(S.W, S.H, S.W * 2, S.H * 2).rotateX(-Math.PI / 2), uv = f.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * S.W * 0.22, uv.getY(i) * S.H * 0.22); add(f, mat('#a9c49a'), S.W / 2, 0, S.H / 2).castShadow = false;
      const roll = (l, x, z, t) => { const o = add(cap(0.42, l), C.rim, x, 0.1, z); if (t) o.rotation.z = Math.PI / 2; else o.rotation.x = Math.PI / 2; };
      roll(S.W + 0.4, S.W / 2, -0.4, 1); roll(S.W + 0.4, S.W / 2, S.H + 0.4, 1); roll(S.H + 0.4, -0.4, S.H / 2, 0); roll(S.H + 0.4, S.W + 0.4, S.H / 2, 0);
      for (const w of S.walls) add(box(w.w, 1.15, w.h, 0.3), C.wall, w.x + w.w / 2, 0.5, w.y + w.h / 2);
      const e = S.exit; add(box(e.w, 0.12, e.h, 0.06), S.exit.open ? C.y1 : mat('#8ba880'), e.x + e.w / 2, 0, e.y + e.h / 2); if (S.exit.open) for (const s of [-1, 0, 1]) add(ball(0.2), C.cream, e.x + e.w / 2 + (e.w > e.h ? s * 0.8 : 0), 0.05, e.y + e.h / 2 + (e.h > e.w ? s * 0.8 : 0)).scale.y = 0.4;
    },
    guard: (t) => build({
      slicer: () => [[cone(0.66, 2.1), C.teal, 0, 1.0], [cone(0.17, 0.75), C.cream, 0, 2.2], [ball(0.32), C.cream, 0, 0.95, 0.27], [ball(0.17), C.black, 0, 0.97, 0.5], [new T.TorusGeometry(0.62, 0.13, 10, 24), C.cream, 0, 0.18, 0, Math.PI / 2]],
      charger: () => [[ball(0.86), C.brown, 0, 0.85, -0.05, 0, 0, 0, 1.08, 0.9, 1.1], [ball(0.42), C.tan, 0, 0.62, 0.72, 0, 0, 0, 1.15, 0.75, 0.7], [pin, C.black, -0.15, 0.68, 1.02], [pin, C.black, 0.15, 0.68, 1.02], ...eyes(1.1, 0.72, 0.3, 1.1), ...[-1, 1].flatMap((s) => [[cone(0.24, 0.95), C.cream, s * 0.88, 1.5, 0.25, 0.5, 0, -s * 0.75], [cap(0.2, 0.15), C.black, s * 0.45, 0.2, 0.4], [cap(0.2, 0.15), C.black, s * 0.45, 0.2, -0.45]])],
      magnet: () => [[lump(new T.TorusGeometry(0.66, 0.3, 14, 24, Math.PI)), C.blue, 0, 0.95, 0, 0, 0, Math.PI], ...[-1, 1].flatMap((s) => [[cap(0.3, 0.35), C.blue, s * 0.66, 1.2], [lump(new T.CylinderGeometry(0.32, 0.32, 0.42, 18, 2)), C.grey, s * 0.66, 1.72]]), ...eyes(0.55, 0.28, 0.26, 1.15)],
      stalker: () => [[cap(0.6, 0.75), C.plum, 0, 0.95], [lump(new T.CylinderGeometry(0.62, 0.85, 0.5, 18, 2)), C.plum, 0, 0.25], [ball(0.42), C.cream, 0, 1.2, 0.36, 0, 0, 0, 0.95, 1.15, 0.6], [pin, C.black, -0.15, 1.24, 0.6, 0, 0, 0, 1.3, 2.4, 0.8], [pin, C.black, 0.15, 1.24, 0.6, 0, 0, 0, 1.3, 2.4, 0.8]],
    }[t]()),
    player: () => build([[cap(0.4, 0.3), C.cream, 0, 0.6], [lump(new T.SphereGeometry(0.46, 20, 12, 0, 6.3, 0, 1.6)), C.coral, 0, 0.86], [new T.TorusGeometry(0.43, 0.1, 10, 22), C.coral, 0, 0.86, 0, Math.PI / 2], [ball(0.13), C.cream, 0, 1.36], [pin, C.black, -0.15, 0.68, 0.38, 0, 0, 0, 1.2, 1.5, 1], [pin, C.black, 0.15, 0.68, 0.38, 0, 0, 0, 1.2, 1.5, 1], [ball(0.15), C.black, -0.19, 0.1, 0.06], [ball(0.15), C.black, 0.19, 0.1, 0.06]]),
    case: (v) => (v === 50 ? build([[lump(new T.TorusGeometry(0.24, 0.12, 10, 18)), C.part, 0, 0.3, 0, 0.6]]) : build([[box(1, 0.6, 0.62, 0.12), v === 300 ? C.y3 : v === 200 ? C.y2 : C.y1, 0, 0.32], [new T.TorusGeometry(0.17, 0.06, 8, 16, Math.PI), C.black, 0, 0.6], [box(0.2, 0.2, 0.1, 0.04), C.cream, 0, 0.36, 0.32]])),
  });
};
