// Shared 3D plumbing: tilted camera that always frames the whole room, telegraphs on the floor, pools.
import * as T from 'three';
export { T };
let gl = null; // both 3D styles share one WebGL context
export function make3D(look) {
  if (!gl) { gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; }
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 200), root = new T.Group(); scene.add(root);
  let w = 1, h = 1, inset = { l: 0, r: 0, t: 0, b: 0 }, key = '', room = null, dist = 40, mid = new T.Vector3();
  const TILT = look.tilt, m = (c, o = 1) => new T.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, side: T.DoubleSide });
  look.setup(scene, T);
  const sun = look.sun; sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun, sun.target);
  const M = { d0: m(look.danger, 0.9), dFill: m(look.danger, 0.42), dFull: m(look.danger, 0.85), hot: m(look.danger), white: m('#ffffff'), force: m(look.force, 0.75), forceFill: m(look.force, 0.12), tool: m(look.tool), loot: m(look.loot), dust: m(look.dust) };
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), disc = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), cube = new T.BoxGeometry(1, 1, 1), bit = look.bit;
  const ringG = (a) => new T.RingGeometry(1 - a, 1, 48).rotateX(-Math.PI / 2), thin = ringG(0.05), wide = ringG(0.12), cyl = new T.CylinderGeometry(1, 1, 1, 32);
  const dashG = (() => { const g = [], n = 18; for (let i = 0; i < n; i++) g.push(new T.RingGeometry(0.95, 1, 4, 1, (i / n) * 6.283, 0.19).rotateX(-Math.PI / 2)); return merge(g); })();
  function merge(list) { const p = [], ix = []; let o = 0; for (const g of list) { p.push(...g.attributes.position.array); ix.push(...[...g.index.array].map((i) => i + o)); o += g.attributes.position.count; } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setIndex(ix); return G; }
  // immediate-mode pool: ask for a mesh each frame, unused ones hide
  const pool = []; let used = 0;
  const put = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => { let o = pool[used]; if (!o) { o = new T.Mesh(geo, mat); pool.push(o); root.add(o); } used++; o.visible = true; o.geometry = geo; o.material = mat; o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); return o; };
  const live = new Map(); let seen;
  const actor = (id, build) => { let o = live.get(id); if (!o) { o = build(); o.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = look.selfShadow; } }); root.add(o); live.set(id, o); } o.visible = true; seen.add(id); return o; };
  function frame(S) { // smallest distance at which every corner of the room is inside the free area
    cam.aspect = w / h; mid.set(S.W / 2, 0, S.H / 2); const v = new T.Vector3(), L = -1 + (2 * inset.l) / w, R = 1 - (2 * inset.r) / w, To = 1 - (2 * inset.t) / h, Bo = -1 + (2 * inset.b) / h;
    cam.clearViewOffset(); let lo = 5, hi = 180, box;
    const test = (D) => { cam.position.set(mid.x, Math.cos(TILT) * D, mid.z + Math.sin(TILT) * D); cam.lookAt(mid); cam.near = D * 0.3; cam.far = D * 2; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); box = [9, -9, 9, -9]; for (const x of [-0.9, S.W + 0.9]) for (const z of [-0.9, S.H + 0.9]) for (const y of [0, 1]) { v.set(x, y, z).project(cam); box = [Math.min(box[0], v.x), Math.max(box[1], v.x), Math.min(box[2], v.y), Math.max(box[3], v.y)]; } return box[1] - box[0] < R - L && box[3] - box[2] < To - Bo; };
    for (let i = 0; i < 24; i++) { const D = (lo + hi) / 2; if (test(D)) hi = D; else lo = D; } test(hi); dist = hi;
    cam.setViewOffset(w, h, (((box[0] + box[1]) / 2 - (L + R) / 2) * w) / 2, (-((box[2] + box[3]) / 2 - (To + Bo) / 2) * h) / 2, w, h); cam.updateMatrixWorld();
    const s = Math.max(S.W, S.H) * 0.62; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 80 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.copy(mid).add(look.sunDir); sun.target.position.copy(mid);
  }
  const ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  return {
    el: gl.domElement, is3D: true,
    resize(cw, ch, dpr, ins) { w = cw; h = ch; inset = ins; gl.setPixelRatio(dpr); gl.setSize(cw, ch); key = ''; },
    draw(S, t) {
      if (key !== S.key + S.exit.open) { key = S.key + S.exit.open; if (room) { root.remove(room); room.traverse((n) => n.geometry && !n.geometry.keep && n.geometry.dispose()); } room = new T.Group(); look.room(room, S); root.add(room); frame(S); gl.shadowMap.type = look.shadowType; gl.toneMapping = T.NoToneMapping; }
      used = 0; seen = new Set(); let y = 0.02;
      for (const q of S.tele) {
        y += 0.006;
        if (q.k === 'beam') {
          const dx = q.x2 - q.x1, dz = q.y2 - q.y1, L = Math.hypot(dx, dz) || 0.01, a = Math.atan2(-dz, dx), cx = (q.x1 + q.x2) / 2, cz = (q.y1 + q.y2) / 2, nx = (-dz / L) * q.w * 0.5, nz = (dx / L) * q.w * 0.5;
          if (q.ph === 0) { const n = Math.ceil(L / 1.1); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; for (const s of [-1, 1]) put(plane, M.d0, q.x1 + dx * f + nx * s, y, q.y1 + dz * f + nz * s, 0.6, 1, 0.09, a); } }
          if (q.ph === 1) { put(plane, M.dFill, cx, y, cz, L, 1, q.w, a); put(plane, M.dFull, cx, y + 0.003, cz, L, 1, q.w * q.p, a); for (const s of [-1, 1]) put(plane, M.hot, cx + nx * s, y + 0.004, cz + nz * s, L, 1, 0.1, a); }
          if (q.ph === 2) { put(cube, M.hot, cx, 0.35, cz, L, 0.7, q.w * 1.1, a); put(plane, M.white, cx, 0.72, cz, L, 1, q.w * 0.55, a); }
        } else if (q.k === 'circle') {
          if (q.ph === 0) put(dashG, M.d0, q.x, y, q.y, q.r, 1, q.r); else { put(disc, M.dFill, q.x, y, q.y, q.r, 1, q.r); put(thin, M.hot, q.x, y + 0.004, q.y, q.r, 1, q.r); if (q.ph === 1) put(disc, M.dFull, q.x, y + 0.002, q.y, q.r * q.p, 1, q.r * q.p); else put(cyl, M.hot, q.x, 0.2, q.y, q.r, 0.4, q.r); }
        } else {
          put(q.ph === 0 ? dashG : thin, M.force, q.x, y, q.y, q.r, 1, q.r);
          if (q.ph === 2) { put(disc, M.forceFill, q.x, y, q.y, q.r, 1, q.r); for (let i = 0; i < 3; i++) { const r = q.r * (1 - ((t * 0.8 + i / 3) % 1)) + 0.05; put(thin, M.force, q.x, y + 0.002, q.y, r, 1, r); } }
        }
      }
      const P = S.p;
      if (S.anchor) { put(wide, M.tool, S.anchor.x, 0.05, S.anchor.y, 0.35 + 0.4 * S.anchor.life, 1, 0.35 + 0.4 * S.anchor.life); put(cube, M.tool, S.anchor.x, 0.25, S.anchor.y, 0.22, 0.5, 0.22, t * 2); }
      if (S.aim) { const a = S.aim, l = Math.hypot(a.dx, a.dy), bar = (x1, z1, x2, z2, W) => put(plane, M.tool, (x1 + x2) / 2, 0.09, (z1 + z2) / 2, Math.hypot(x2 - x1, z2 - z1), 1, W, Math.atan2(-(z2 - z1), x2 - x1)); if (a.target) { bar(P.x, P.y, a.target.x, a.target.y, 0.09); put(thin, M.tool, a.target.x, 0.1, a.target.y, 1.25, 1, 1.25); } else if (a.tool === 'swap' && l > 0.2) bar(P.x, P.y, P.x + (a.dx / l) * 5, P.y + (a.dy / l) * 5, 0.09); if (a.tool === 'barrier') { const nx = l > 0.2 ? a.dx / l : P.fx, ny = l > 0.2 ? a.dy / l : P.fy, cx = P.x + nx * 1.5, cz = P.y + ny * 1.5; bar(cx - ny * 1.7, cz + nx * 1.7, cx + ny * 1.7, cz - nx * 1.7, 0.3); } }
      for (const b of S.bars) { const a = Math.atan2(-(b.y2 - b.y1), b.x2 - b.x1), hgt = Math.min(1, b.life * 6, (1 - b.life) * 30 + 0.2); const o = put(look.barG, look.barM, (b.x1 + b.x2) / 2, hgt * 0.5, (b.y1 + b.y2) / 2, 1, hgt, 1, a); o.castShadow = true; }
      S.cases.forEach((q, i) => { const o = actor('c' + q.v + '_' + i, () => look.case(q.v)); o.position.set(q.x, 0.06 + Math.sin(t * 3 + q.x) * 0.05, q.y); });
      for (const q of S.guards) {
        const o = actor('g' + q.id + q.type, () => look.guard(q.type)); o.position.set(q.x, 0, q.y); let b = Math.sin(t * 6 + q.id) * 0.03; if (q.st === 'commit') b = Math.sin(t * 28) * 0.08; o.scale.set(1 - b, 1 + b, 1 - b);
        const want = q.type === 'charger' && q.st !== 'idle' ? Math.PI / 2 - q.ang : facing(P.x - q.x, P.y - q.y); let da = want - (o.userData.a ?? want); da = Math.atan2(Math.sin(da), Math.cos(da)); o.userData.a = (o.userData.a ?? want) + da * 0.25; o.rotation.set(q.type === 'charger' && q.st === 'fire' ? 0.25 : 0, o.userData.a, q.st === 'broken' ? 0.4 + Math.sin(t * 5) * 0.06 : 0, 'YXZ');
        if (q.st === 'broken') for (let i = 0; i < 3; i++) put(bit, M.loot, q.x + Math.cos(t * 4 + i * 2.1) * 0.8, 2.3, q.y + Math.sin(t * 4 + i * 2.1) * 0.8, 0.14, 0.14, 0.14);
      }
      const o = actor('player', () => look.player()), s = P.moving ? Math.sin(P.walk * 4.2) : 0; let da = facing(P.fx, P.fy) - (o.userData.a ?? 0); da = Math.atan2(Math.sin(da), Math.cos(da)); o.userData.a = (o.userData.a ?? 0) + da * 0.35;
      o.position.set(P.x, Math.abs(s) * 0.1 + (P.dead ? 0.35 : 0), P.y); o.rotation.set(P.dead ? -1.4 : 0, o.userData.a, s * 0.08, 'YXZ'); o.visible = !(P.inv > 0 && Math.floor(t * 18) % 2);
      P.carry.forEach((v, i) => { const q = actor('k' + i + '_' + v, () => look.case(v)); q.scale.setScalar(0.62); q.position.set(P.x, 1.62 + i * 0.44, P.y - 0.28); q.rotation.set(0, o.userData.a, s * 0.06 * (i + 1)); });
      for (const f of S.fx) {
        const p = f.age / f.life, e = 1 - (1 - p) ** 3, mat = M[f.role === 'danger' ? 'hot' : f.role] || M.tool;
        if (f.k === 'ring') { const r = 0.4 + e * 1.1; put(p < 0.5 ? wide : thin, mat, f.x, 0.12, f.y, r, 1, r); } if (f.k === 'line') put(cube, mat, (f.x + f.x2) / 2, 0.6, (f.y + f.y2) / 2, Math.hypot(f.x2 - f.x, f.y2 - f.y), 0.14 * (1 - p), 0.14 * (1 - p), Math.atan2(-(f.y2 - f.y), f.x2 - f.x));
        if (f.k === 'burst') for (let i = 0; i < 10; i++) { const a = i * 0.63 + f.seed, D = e * (1 + ((i * 7) % 5) * 0.35), r = 0.2 * (1 - p); put(bit, mat, f.x + Math.cos(a) * D, 0.4 + Math.sin(p * 3) * (0.5 + (i % 3) * 0.4), f.y + Math.sin(a) * D, r, r, r); }
      }
      for (let i = used; i < pool.length; i++) pool[i].visible = false;
      for (const [id, a] of live) if (!seen.has(id)) a.visible = false;
      const q = S.shake * 0.15; root.position.set(Math.sin(t * 71) * q, 0, Math.cos(t * 83) * q); gl.render(scene, cam);
    },
    toWorld(cx, cy) { const v = new T.Vector3(); ray.setFromCamera({ x: (cx / w) * 2 - 1, y: 1 - (cy / h) * 2 }, cam); ray.ray.intersectPlane(ground, v); return { x: v.x, y: v.z }; },
    project(x, y) { const v = new T.Vector3(x, 0, y).project(cam); return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }; },
  };
}
// Faces stay turned toward the camera, like the 2D styles: a tilted view of the back of a head tells you nothing.
const facing = (dx, dz) => Math.atan2(dx, Math.max(dz, Math.abs(dx) * 0.45 + 0.05));
/** Tiny model builder: parts are [geometry, material, x,y,z, rx,ry,rz, sx,sy,sz]. */
export const build = (parts) => { const g = new T.Group(); for (const [geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] of parts) { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); g.add(o); } return g; };
