// Puts seals, doors, chests, barriers and the anchor where the snapshot says, with their own small motions.
import { CEL } from './palette.js';
import { clamp, overshoot, scatter } from './curves.js';
import * as pieces from './pieces.js';
import { makeChests } from './chests.js';
const MANY = 32; // doors near him at once
const DAYLIGHT = '#ffd58a';
const TWIST = 0.27; // metres of rope per piece

export function makeSetpieces(scene, kit) {
  const { decal, rock, puff } = kit;
  let level = null;
  const made = { seal: [], door: [], bar: [] };
  const gates = {
    3: pieces.flock(scene, pieces.door({ axis: 'x', wide: 3 }), MANY),
    4: pieces.flock(scene, pieces.door({ axis: 'x' }), MANY),
  };
  const chests = makeChests(scene, kit);
  const spike = pieces.spike();
  const carried = pieces.chest(true);
  carried.scale.setScalar(0.4);
  const day = pieces.daylight();
  const bell = pieces.bell();
  const twists = pieces.flock(scene, pieces.twist(), 64);
  scene.add(spike, bell, day, carried); // carried: only until the first picture, so the quality rules see it
  const piece = (list, i, make) => {
    if (!list[i]) scene.add((list[i] = make()));
    list[i].visible = true;
    return list[i];
  };
  const glow = (x, y, r, c) => decal('glow', x, y, 0, 4, 4, { size: [r], c });

  function seals(S, clock, near) {
    S.seals.forEach((s, i) => {
      const o = piece(made.seal, i, pieces.seal);
      const { mark, standing, split } = o.userData;
      o.visible = near(s);
      o.position.set(s.x, 0, s.y);
      for (const c of standing) c.visible = s.hp > 0;
      const cracked = s.hp > 0 && s.hp < s.full;
      split.visible = cracked;
      o.rotation.set(cracked ? Math.sin(s.ang) * 0.09 : 0, 0, cracked ? -Math.cos(s.ang) * 0.09 : 0); // it leans the way it was hit
      mark.color.set(CEL.danger).multiplyScalar(s.live ? 0.75 + 0.25 * Math.sin(clock * 2.4) : 0.18);
      if (s.live && s.hp > 0) glow(s.x, s.y, 1.7, CEL.danger);
      if (s.hp > 0 && !cracked) return;
      for (let k = 0; k < (cracked ? 3 : 7); k++) {
        const a = k * 0.9 + i;
        const r = (cracked ? 0.8 : 0.25) + scatter(k + i) * 0.45;
        rock(s.x + Math.cos(a) * r, 0.16, s.y + Math.sin(a) * r, 0.42, 0.34, 0.38, a, CEL.stone);
      }
    });
  }
  /** What is left of a smashed column: its drums in pieces, thrown the way he ran, low enough to walk over. */
  function columns(S, near) {
    S.columns.forEach((c, i) => {
      if (c.hp > 0 || c.age < 0.55 || !near(c)) return;
      for (let k = 0; k < 8; k++) {
        const side = (scatter(k * 3 + i) - 0.5) * 1.7;
        const far = scatter(k + i) * 2.1 - 0.3;
        const size = 0.8 - 0.2 * (k % 3);
        const [x, y] = [c.x + Math.cos(c.ang) * far - Math.sin(c.ang) * side, c.y + Math.sin(c.ang) * far + Math.cos(c.ang) * side];
        rock(x, 0.05, y, size, size * 0.55, size * 0.8, k * 0.4, k % 2 ? CEL.stoneLight : '#c4c2b4');
      }
    });
  }
  /** Common doors are drawn together; a strongroom's has a sign and is a piece of its own. */
  function doors(S, clock, near) {
    gates[3].begin();
    gates[4].begin();
    S.doors.forEach((d, i) => {
      const { strong, auto } = level.doors[i];
      const down = d.lift < 0.12 ? d.lift * 0.4 : d.lift;
      const moving = d.lift > 0 && d.lift < 0.95;
      const [ax, ay] = d.axis === 'x' ? [1, 0] : [0, 1];
      const known = near({ x: d.x - ax, y: d.y - ay }) || near({ x: d.x + ax, y: d.y + ay }); // from either side
      const at = [d.x + (moving ? Math.sin(clock * 60) * 0.015 : 0), -down * down * (strong ? 3.6 : 2.7), d.y];
      if (strong) {
        const o = piece(made.door, i, () => pieces.door({ axis: d.axis, wide: 3, strong }));
        o.visible = d.lift < 1 && known;
        o.position.set(...at);
      } else if (d.lift < 1 && known) gates[auto ? 3 : 4].put(...at, d.axis === 'y' ? Math.PI / 2 : 0);
      if (!moving || !known) return;
      for (let k = 0; k < 4; k++) {
        const along = k - 1.5;
        puff(d.x + (d.axis === 'y' ? along : 0), 0.15, d.y + (d.axis === 'x' ? along : 0), 0.6 + scatter(k) * 0.4, 0.45 * (1 - d.lift));
      }
    });
    gates[3].end();
    gates[4].end();
  }
  function barriers(S) {
    for (const o of made.bar) o.visible = false;
    S.bars.forEach((b, i) => {
      const o = piece(made.bar, i, pieces.barrier);
      const age = (1 - b.life) * b.full;
      const up = Math.max(0, Math.min(overshoot(age / 0.28), b.life * b.full * 2.2)); // rises fast, sinks at the end
      o.position.set((b.x1 + b.x2) / 2, -1.5 * (1 - up), (b.y1 + b.y2) / 2);
      o.rotation.y = -Math.atan2(b.y2 - b.y1, b.x2 - b.x1);
      if (age >= 0.3) return;
      for (let k = 0; k < 5; k++) puff(b.x1 + ((b.x2 - b.x1) * k) / 4, 0.15, b.y1 + ((b.y2 - b.y1) * k) / 4, 0.5 + age * 2, 0.6 - age * 2);
    });
  }
  function anchor(S) {
    spike.visible = !!S.anchor;
    if (!S.anchor) return;
    spike.position.set(S.anchor.x, 0, S.anchor.y);
    decal('ring', S.anchor.x, S.anchor.y, 0, 2, 2, { size: [0.62], p: S.anchor.life, fill: 1, c: CEL.tool });
  }
  /** Straight when it pulls, on the floor in between when it is slack. */
  function rope({ rope: r }) {
    twists.begin();
    if (r) {
      const [dx, dy] = [r.x2 - r.x, r.y2 - r.y];
      const d = Math.hypot(dx, dy);
      const slack = clamp(1 - d / r.len, 0, 1);
      const n = Math.min(60, Math.ceil(d / TWIST));
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const sag = 4 * k * (1 - k);
        const aside = Math.sin(k * Math.PI * 2) * slack * 0.8;
        twists.put(
          r.x + dx * k - (dy / (d || 1)) * aside,
          0.75 - sag * Math.min(0.68, slack * 2.5),
          r.y + dy * k + (dx / (d || 1)) * aside,
          -Math.atan2(dy, dx),
        );
      }
      const thin = r.life < 0.2 ? r.life * 5 : 1; // it says when it is about to end
      for (const [x, y] of [[r.x, r.y], [r.x2, r.y2]]) decal('ring', x, y, 0, 3, 3, { size: [0.8], p: thin, fill: 0.8, c: CEL.tool }); // prettier-ignore
    }
    twists.end();
  }
  function leftByTools(S, clock) {
    rope(S.kit);
    const b = S.kit.bell;
    bell.visible = !!b;
    if (b) {
      bell.position.set(b.x, 0, b.y);
      bell.rotation.z = b.waits ? 0 : Math.sin(clock * 26) * 0.25;
      decal('ring', b.x, b.y, 0, 2, 2, { size: [0.5], p: 1, fill: 0.7, c: CEL.tool });
    }
    for (const q of S.guards) if (q.still) stopped(q, clock);
    if (S.kit.held) stopped(S.p, clock);
  }
  /** Time does not pass here: a pale disc under him, broken into hours. */
  function stopped({ x, y, r = 0.4 }, clock) {
    decal('ring', x, y, 0, 5, 5, { size: [r + 0.75], p: 1, fill: 1, c: CEL.tool });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.floor(clock * 2) * 0.13;
      decal('bar', x + Math.cos(a) * (r + 0.75), y + Math.sin(a) * (r + 0.75), a, 0.45, 1, { c: CEL.tool });
    }
  }
  /** The way out glows: faintly while he has nothing to carry out. */
  function wayOut(S, near) {
    const e = level.exit;
    const at = { x: e.x + e.w / 2, y: e.y + e.h / 2 + 0.7 };
    day.visible = e.w > e.h && near(at);
    day.position.set(at.x, 0, e.y + 0.05);
    if (e.h && near(at)) glow(at.x, at.y, 2.6, DAYLIGHT);
  }
  return {
    /** A new building: its doors are other doors. */
    build(next) {
      level = next;
      for (const o of made.door.splice(0)) {
        if (!o) continue;
        scene.remove(o);
        o.traverse((m) => m.geometry?.dispose());
      }
      for (const list of Object.values(made)) for (const o of list) if (o) o.visible = false;
    },
    draw(S, clock, near, hero) {
      if (carried.parent !== hero.bone.spine_03) {
        hero.bone.spine_03.add(carried);
        carried.position.set(0, -0.16, -0.24);
        carried.rotation.set(0.1, 0, 0);
      }
      carried.visible = !!S.p.prize;
      seals(S, clock, near);
      columns(S, near);
      wayOut(S, near);
      doors(S, clock, near);
      chests(S, clock, near);
      barriers(S);
      anchor(S);
      leftByTools(S, clock);
    },
  };
}
