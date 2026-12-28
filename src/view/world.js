// The building: floors, walls, wall tops, contour edges, props and flames, one group per part that closed doors keep apart (level.zone).
// A part he has not seen is not drawn; it lights up in REVEAL seconds when its door opens. Built once per level.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from './curves.js';
import { dressOf } from './dress/index.js';
import { building, lampsFor } from './paint.js';
import { buildProps } from './props.js';
import { makeFlames } from './flames.js';
import { Quads, floorCell, holeCell, wallCell } from './stonework.js';
const REVEAL = 0.4;
const MOST = 32; // parts a building may have: the length of the shader's list
const OWN = 5.5; // metres his own light reaches in a blackout
const BARE = 100; // added to the part of props: they share the wall's mesh, to draw less often, but not its stones
const SLAB = 0.281; // height of the slab under a column
const SKIN = 4; // cells of wall drawn around a floor

const shared = {
  uSeen: { value: new Float32Array(MOST) },
  uOwn: { value: new T.Vector4() },
  uPool: { value: new T.Vector4() },
  uGloom: { value: 0 },
  uStage: { value: 0 },
};
/** Adds to a building material: the reveal of each part, in a blackout the light he carries (uOwn = x, z, reach, darkness), the cold of
 *  a place that woke (uGloom), and the pool of light of the Warden's entrance (uPool = where the Warden and the hero stand, uStage = how much of it). */
function lit(kind, dress) {
  const m = building(kind, dress);
  const inner = m.onBeforeCompile;
  m.onBeforeCompile = (s, gl) => {
    inner(s, gl);
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute float part; varying float vBare; uniform float uSeen[${MOST}]; varying float vSeen; varying vec2 vAt;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvBare = step(${BARE}., part); vSeen = uSeen[int(mod(part, ${BARE}.) + .5)]; vAt = position.xz;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec4 uOwn, uPool; uniform float uGloom, uStage; varying float vBare; varying float vSeen; varying vec2 vAt;',
      )
      .replace('#include <map_fragment>', 'if (vBare > .5) diffuseColor.rgb = vec3(1.);\nelse {\n#include <map_fragment>\n}')
      .replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>
        float own = floor(clamp(1. - length(vAt - uOwn.xy) / uOwn.z, 0., 1.) * 4. + .6) / 4.;
        float pool = floor(clamp(1.45 - min(length(vAt - uPool.xy) / 3.7, length(vAt - uPool.zw) / 3.), 0., 1.) * 3. + .5) / 3.;
        if (vBake < -.5) gl_FragColor.rgb = vColor.rgb; // PLAIN: a wall top or a line, no light on it
        else gl_FragColor.rgb *= vSeen * mix(vec3(1.), mix(vec3(.05, .07, .11), vec3(1.35, 1.02, .7), own), uOwn.w) * mix(vec3(1.), vec3(.6, .66, .86), uGloom) * mix(vec3(1.), mix(vec3(.3, .34, .46), vec3(1.2, 1.12, 1.), pool), uStage);`,
      );
  };
  return m;
}
const materials = {}; // made once per dress: the stone textures take a moment
const paints = (dress) => (materials[dress.id] ||= { floor: lit('floor', dress), wall: lit('wall', dress) });
const SHADOW = { floor: [false, true], wall: [true, true] };

/** Which part a wall or hole belongs to: that of the nearest floor. -1 = too far from any. */
function owners(level) {
  const { w, h } = level;
  const owner = Int16Array.from(level.zone);
  let edge = [];
  owner.forEach((z, k) => z >= 0 && edge.push(k));
  for (let ring = 0; ring < SKIN; ring++) {
    const next = [];
    for (const k of edge) {
      const x = k % w;
      const y = (k / w) | 0;
      for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) {
        for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) {
          const to = j * w + i;
          if (owner[to] >= 0) continue;
          owner[to] = owner[k];
          next.push(to);
        }
      }
    }
    edge = next;
  }
  return owner;
}

export function buildWorld(level, lightAt) {
  if (level.zoneCount > MOST) throw new Error(`${level.zoneCount} parts, the shader knows ${MOST}`);
  const dress = dressOf(level);
  lampsFor(dress);
  const group = new T.Group();
  const rnd = seeded(9);
  const L = [0, 0, 0, 0];
  const light = { lit: (x, y) => lightAt(x, y, L)[0], open: (x, y) => lightAt(x, y, L)[3] };
  const owner = owners(level);
  const parts = Array.from({ length: level.zoneCount }, () => ({
    quads: { floor: new Quads(), wall: new Quads() },
    group: new T.Group(),
    seen: 0,
  }));
  for (let y = 0; y < level.h; y++) {
    for (let x = 0; x < level.w; x++) {
      const part = parts[owner[y * level.w + x]];
      if (!part) continue;
      if (level.isFloor(x, y)) floorCell(level, part.quads, light, x, y);
      else if (level.isHole(x, y)) holeCell(level, part.quads, x, y, dress.pit);
      else wallCell(level, part.quads, light, rnd, x, y);
    }
  }
  const { props, spans } = buildProps(level, lightAt, rnd, dress);
  const columns = spans.map(([part, from, to]) => ({ part, from, to, down: false, at: null, was: null }));
  const clocks = [];
  parts.forEach((part, i) => {
    const add = (kind, geo) => {
      const o = new T.Mesh(geo, paints(dress)[kind]);
      [o.castShadow, o.receiveShadow] = SHADOW[kind];
      o.matrixAutoUpdate = false;
      part.group.add(o);
    };
    const mark = (geo, value) =>
      geo.setAttribute('part', new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(value), 1));
    if (part.quads.floor.index.length) add('floor', mark(part.quads.floor.geometry(), i));
    const solid = [mark(part.quads.wall.geometry(), i)];
    if (props.has(i)) solid.push(mark(props.get(i), i + BARE));
    const wall = mergeGeometries(solid);
    const before = solid[0].attributes.position.count;
    for (const c of columns.filter((o) => o.part === i)) {
      c.at = wall.attributes.position;
      c.from = (c.from + before) * 3;
      c.to = (c.to + before) * 3;
      c.was = c.at.array.slice(c.from, c.to);
    }
    add('wall', wall);
    const lamps = level.lamps.filter((p) => Math.max(0, level.zoneAt(p.x, p.y)) === i);
    if (lamps.length) {
      clocks.push(makeFlames(part.group, lamps, dress));
      const mesh = part.group.children.at(-1);
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius += 2; // the flame is drawn larger than its plane
      mesh.frustumCulled = true;
    }
    group.add(part.group);
  });
  /** A fallen column is pressed into the floor where it stood: a low slab is all that is left of it in the building's mesh. */
  function press(c, down) {
    c.down = down;
    for (let k = 0; k < c.was.length; k += 3)
      c.at.array[c.from + k + 1] = !down ? c.was[k + 1] : c.was[k + 1] > SLAB ? -1 : c.was[k + 1] * 0.2;
    c.at.addUpdateRange(c.from, c.to - c.from);
    c.at.needsUpdate = true;
  }
  const dark = level.conditions.includes('blackout') ? 1 : 0;

  return {
    group,
    dark,
    /** Is this point in a part he has seen? */
    shown(x, y) {
      const part = parts[owner[Math.max(0, y | 0) * level.w + (x | 0)]];
      return !!part && part.group.visible;
    },
    /** all: draw everything, for the loading screen. */
    update(S, dt, clock, all, mood) {
      const see = (z) => z >= 0 && (parts[z].seen ||= 0.01);
      see(level.zoneAt(S.p.x, S.p.y));
      S.doors.forEach((d, i) => d.lift > 0 && level.doors[i].zones.forEach(see));
      parts.forEach((part, i) => {
        if (part.seen) part.seen = Math.min(1, part.seen + dt / REVEAL);
        part.group.visible = all || part.seen > 0;
        shared.uSeen.value[i] = part.seen;
      });
      shared.uOwn.value.set(S.p.x, S.p.y, OWN, Math.max(dark, mood.night));
      shared.uPool.value.set(mood.x, mood.y, mood.hx, mood.hy);
      shared.uStage.value = mood.k;
      shared.uGloom.value = mood.gloom;
      S.columns.forEach((c, i) => c.hp > 0 === columns[i].down && press(columns[i], c.hp <= 0));
      for (const tick of clocks) tick(clock, mood);
    },
    dispose() {
      group.traverse((o) => {
        o.geometry?.dispose();
        if (o.isInstancedMesh) {
          o.material.dispose();
          o.dispose();
        }
      });
    },
  };
}
