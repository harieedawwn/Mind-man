// Things that moves throw, leave or lay: slabs, keys, coins, the hook on its chain, snares. The rules say where (snapshot `things`), this draws them.
// A thing: { k, x, y, z = height, ang, spin, x2, y2 (hook: where the chain begins), open (snare), life 0..1 }. One mesh per kind, so many cost one draw call.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CEL } from './palette.js';
const MOST = 40;
const LINKS = 60;
const STEP = 0.24; // metres of chain per link
const box = (a, b, c) => new T.BoxGeometry(a, b, c);
const torus = (r, t, n = 10, arc) => new T.TorusGeometry(r, t, 4, n, arc);
/** parts: [geometry, colour]. One geometry with a colour per corner. */
function paint(parts) {
  return mergeGeometries(
    parts.map(([geo, c]) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      const { r, g: gr, b } = new T.Color(c);
      const list = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < list.length; i += 3) list.set([r, gr, b], i);
      g.deleteAttribute('uv');
      return g.setAttribute('color', new T.BufferAttribute(list, 3));
    }),
  );
}
const iron = '#7b828c';
const dark = '#3c4149';
const SHAPES = {
  // a floor stone, torn out: five uneven sides, the top paler
  slab: () => paint([[new T.CylinderGeometry(0.62, 0.7, 0.34, 5).rotateY(0.3), '#75697a'], [new T.CylinderGeometry(0.5, 0.58, 0.1, 5).rotateY(0.3).translate(0, 0.2, 0), '#a498a4']]), // prettier-ignore
  key: () =>
    paint([
      [
        torus(0.2, 0.065, 8)
          .rotateX(Math.PI / 2)
          .translate(-0.42, 0, 0),
        CEL.gold,
      ],
      [box(0.78, 0.11, 0.11).translate(0.12, 0, 0), CEL.gold],
      [box(0.1, 0.09, 0.26).translate(0.44, 0, 0.14), CEL.gold],
      [box(0.1, 0.09, 0.2).translate(0.24, 0, 0.11), CEL.gold],
    ]),
  coin: () => paint([[new T.CylinderGeometry(0.17, 0.17, 0.07, 8), CEL.loot], [new T.CylinderGeometry(0.1, 0.1, 0.09, 6), '#b9791a']]), // prettier-ignore
  // the bow of a padlock, open side first
  hook: () =>
    paint([
      [
        torus(0.34, 0.1, 9, Math.PI)
          .rotateX(Math.PI / 2)
          .rotateY(-Math.PI / 2),
        iron,
      ],
      [box(0.36, 0.2, 0.2).translate(0.16, 0, 0.34), iron],
      [box(0.2, 0.2, 0.2).translate(0.08, 0, -0.34), iron],
    ]),
  link: () =>
    paint([
      [
        torus(0.11, 0.035, 6)
          .rotateX(Math.PI / 2)
          .scale(1.35, 1, 0.8),
        iron,
      ],
    ]),
  // flat jaws round a small bright plate: seen, if one looks
  snare: () =>
    paint([
      ...Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return [new T.ConeGeometry(0.07, 0.24, 4).rotateZ(-1.1).translate(0.5, 0.09, 0).rotateY(a), i % 2 ? iron : dark];
      }),
      [
        torus(0.54, 0.05, 10)
          .rotateX(Math.PI / 2)
          .translate(0, 0.05, 0),
        dark,
      ],
      [new T.CylinderGeometry(0.15, 0.17, 0.06, 6).translate(0, 0.04, 0), CEL.loot],
    ]),
  shut: () =>
    paint(
      Array.from({ length: 8 }, (_, i) => [
        new T.ConeGeometry(0.08, 0.62, 4)
          .rotateZ(0.35)
          .translate(0.3, 0.34, 0)
          .rotateY((i / 8) * Math.PI * 2),
        i % 2 ? iron : dark,
      ]),
    ),
};

export function makeMissiles(scene) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const edge = new T.MeshBasicMaterial({ color: CEL.line, side: T.BackSide });
  const at = new T.Object3D();
  const kinds = {};
  for (const [k, make] of Object.entries(SHAPES)) {
    const geo = make();
    const most = k === 'link' ? LINKS : MOST;
    const skin = new T.InstancedMesh(geo, mat, most);
    const line = new T.InstancedMesh(geo, edge, most);
    skin.castShadow = true;
    for (const o of [skin, line]) {
      o.frustumCulled = false;
      o.count = 0;
      scene.add(o);
    }
    kinds[k] = { skin, line, most, n: 0 };
  }
  function put(k, x, z, y, ang, spin = 0, size = 1) {
    const o = kinds[k];
    if (!o || o.n >= o.most) return;
    at.position.set(x, z, y);
    at.rotation.set(0, -ang, spin);
    at.scale.setScalar(size);
    at.updateMatrix();
    o.skin.setMatrixAt(o.n, at.matrix);
    at.scale.setScalar(size * 1.14);
    at.updateMatrix();
    o.line.setMatrixAt(o.n++, at.matrix);
  }
  return {
    /** warm: every kind once, while loading, so that nothing is built during play. */
    draw(things = [], decal, warm = false) {
      for (const k in kinds) kinds[k].n = 0;
      if (warm) for (const k in kinds) put(k, 0, -5, 0, 0);
      for (const o of things) {
        const { x, y, z = 0.2, ang = 0, spin = 0 } = o;
        put(o.k === 'snare' && !o.open ? 'shut' : o.k, x, o.k === 'snare' ? 0 : z, y, ang, spin);
        if (z > 0.4) decal('glow', x, y, 0, 1.6, 1.6, { size: [0.7], c: '#000000' }); // its shadow says where it is
        if (o.k !== 'hook' || o.x2 === undefined) continue;
        const [dx, dy] = [x - o.x2, y - o.y2];
        const n = Math.min(LINKS, Math.floor(Math.hypot(dx, dy) / STEP));
        for (let i = 0; i < n; i++)
          put('link', o.x2 + (dx * i) / n, z + 0.35 * (1 - i / n), o.y2 + (dy * i) / n, Math.atan2(dy, dx), (i % 2) * 1.2);
      }
      for (const { skin, line, n } of Object.values(kinds))
        for (const m of [skin, line]) {
          m.count = n;
          m.visible = n > 0;
          m.instanceMatrix.needsUpdate = true;
        }
    },
  };
}
