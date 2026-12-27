// Puts seals, doors, chests, barriers and the anchor where the snapshot says, with their own small motions.
import { CEL } from './palette.js';
import { overshoot, scatter } from './curves.js';
import * as pieces from './pieces.js';

export function makeSetpieces(scene, kit) {
  const { decal, rock, puff } = kit;
  const made = { seal: [], door: [], chest: [], bigChest: [], bar: [] };
  const spike = pieces.spike();
  const carried = pieces.chest(true);
  carried.scale.setScalar(0.4);
  scene.add(spike);
  const piece = (list, i, make) => {
    if (!list[i]) scene.add((list[i] = make()));
    list[i].visible = true;
    return list[i];
  };
  const glow = (x, y, r, c) => decal('glow', x, y, 0, 4, 4, { size: [r], c });

  function seals(S, clock, near) {
    S.seals.forEach((s, i) => {
      const o = piece(made.seal, i, pieces.seal);
      const { mark, standing } = o.userData;
      o.visible = near(s);
      o.position.set(s.x, 0, s.y);
      for (const c of standing) c.visible = s.hp > 0;
      mark.color.set(CEL.danger).multiplyScalar(s.live ? 0.75 + 0.25 * Math.sin(clock * 2.4) : 0.18);
      if (s.live && s.hp > 0) glow(s.x, s.y, 1.7, CEL.danger);
      if (s.hp > 0) return;
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9 + i;
        const r = 0.25 + scatter(k + i) * 0.45;
        rock(s.x + Math.cos(a) * r, 0.16, s.y + Math.sin(a) * r, 0.42, 0.34, 0.38, a, CEL.stone);
      }
    });
  }
  function doors(S, clock, near) {
    S.doors.forEach((d, i) => {
      const o = piece(made.door, i, () => pieces.door(d.axis));
      const down = d.lift < 0.12 ? d.lift * 0.4 : d.lift;
      const moving = d.lift > 0 && d.lift < 0.95;
      o.visible = d.lift < 1 && near(d);
      o.position.set(d.x + (moving ? Math.sin(clock * 60) * 0.015 : 0), -down * down * 2.7, d.y);
      if (!moving) return;
      for (let k = 0; k < 4; k++) {
        const along = k - 1.5;
        puff(d.x + (d.axis === 'y' ? along : 0), 0.15, d.y + (d.axis === 'x' ? along : 0), 0.6 + scatter(k) * 0.4, 0.45 * (1 - d.lift));
      }
    });
  }
  function chests(S, clock) {
    for (const o of [...made.chest, ...made.bigChest]) o.visible = false;
    const n = { chest: 0, bigChest: 0 };
    for (const c of S.loot) {
      const kind = c.prize ? 'bigChest' : 'chest';
      const o = piece(made[kind], n[kind]++, () => pieces.chest(c.prize));
      o.position.set(c.x, (c.prize ? 0.3 : 0.08) + Math.sin(clock * 1.5 + c.x) * 0.04, c.y);
      o.rotation.y = 0.5 + Math.sin(clock * 0.6) * 0.15;
      glow(c.x, c.y, c.prize ? 2 : 1.1, CEL.loot);
    }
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
  return {
    draw(S, clock, near, hero) {
      if (carried.parent !== hero.bone.spine_03) {
        hero.bone.spine_03.add(carried);
        carried.position.set(0, -0.16, -0.24);
        carried.rotation.set(0.1, 0, 0);
      }
      carried.visible = !!S.p.prize;
      seals(S, clock, near);
      doors(S, clock, near);
      chests(S, clock);
      barriers(S);
      anchor(S);
    },
  };
}
