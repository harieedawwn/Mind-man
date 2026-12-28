// The Office: a counting house of today, long after closing. Carpet, panels, server racks, one cold tube of light after another.
// Cold where the Vault is warm: the thief's gold and jade and every red warning stand out more here, not less.
import * as T from 'three';
const C = {
  steel: '#5a6673',
  dark: '#1d242d',
  case: '#39444f',
  trim: '#8fa0ad',
  paper: '#e6e3d6',
  leaf: '#3f7a55',
  pot: '#a25a3c',
  glass: '#22405a',
  window: '#ffd27a',
  exit: '#e2483a',
  screen: '#7fe3d0',
};

/** A rack of servers: a dark case, drawers of steel, small lights that are not all green. */
function rack({ add, box, rnd }, p) {
  add(box(1.2, 0.16, 1.1), p.x, 0.08, p.y, C.dark);
  add(box(1.06, 2.2, 0.92), p.x, 1.24, p.y, C.case);
  add(box(1.14, 0.1, 1.0), p.x, 2.38, p.y, C.trim);
  for (let i = 0; i < 6; i++) {
    const y = 0.42 + i * 0.32;
    add(box(0.9, 0.24, 0.08), p.x, y, p.y + 0.47, i % 3 === 1 ? C.steel : C.dark);
    const on = rnd();
    add(box(0.09, 0.09, 0.06), p.x + 0.34, y, p.y + 0.53, on < 0.65 ? C.screen : on < 0.85 ? C.window : C.exit, { light: 2.6 });
    add(box(0.3, 0.05, 0.05), p.x - 0.22, y, p.y + 0.52, C.trim);
  }
}
/** A plant nobody waters, in a pot nobody chose. */
function plant({ add, tube, rnd }, p) {
  add(tube(0.5, 0.36, 0.7, 8), p.x, 0.35, p.y, C.pot);
  add(tube(0.56, 0.56, 0.12, 8), p.x, 0.72, p.y, '#c4775a');
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + rnd();
    const tall = 0.9 + rnd() * 0.7;
    const turn = new T.Matrix4().makeRotationFromEuler(new T.Euler(Math.sin(a) * 0.55, a, Math.cos(a) * 0.55));
    add(
      new T.ConeGeometry(0.17, tall, 3).scale(1, 1, 0.35),
      p.x + Math.cos(a) * 0.3,
      0.85 + tall / 2,
      p.y + Math.sin(a) * 0.3,
      i % 3 ? C.leaf : '#64a06f',
      { turn },
    );
  }
}

export default {
  id: 'office',
  paint: { floor: '#66788a', wall: '#a9b0ad' },
  lamp: '#a9dcff',
  lampPower: 0.82,
  /** Carpet squares laid crosswise; walls of tall panels over a low skirting. */
  blocks(kind, rnd) {
    const list = [];
    if (kind === 'floor') {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) list.push({ x: i * 128, y: j * 128, w: 128, h: 128, tone: (i + j) % 2 ? 0.36 : 0.7, tilt: rnd() });
      return list;
    }
    for (let i = 0; i < 4; i++) {
      list.push({ x: i * 128, y: 0, w: 128, h: 60, tone: 0.2, tilt: 0.5 }, { x: i * 128, y: 60, w: 128, h: 452, tone: 0.55 + rnd() * 0.25, tilt: 0.5 });
    }
    return list;
  }, // prettier-ignore
  texture: {
    floor: { wear: 0.6, bevel: 1, tone: 0.16, dirt: 0.05, contrast: 0.42, joint: 0.55 },
    wall: { wear: 0.5, bevel: 1, tone: 0.14, dirt: 0.04, contrast: 0.4, joint: 0.4 },
  },
  pit: { side: '#3d5568', bottom: '#05080d', lights: C.window }, // the light well: windows of other floors, far down
  flame: { kind: 'tube' },
  column(kit, p, i) {
    (i % 4 === 3 ? plant : rack)(kit, p);
  },
  /** A standing lamp: a thin foot and a wide flat head that glows. */
  stand({ add, box, tube }, p) {
    add(tube(0.3, 0.34, 0.08, 10), p.x, 0.04, p.y, C.dark, { light: 0.4 });
    add(tube(0.045, 0.045, 1.5, 6), p.x, 0.78, p.y, C.trim, { light: 0.4 });
    add(box(1.06, 0.12, 0.4), p.x, 1.56, p.y, C.trim, { light: 0.9 });
    add(box(0.84, 0.04, 0.2), p.x, 1.63, p.y, '#eaf8ff', { light: 2.6 });
    add(box(0.9, 0.06, 0.26), p.x, 1.49, p.y, '#f2fbff', { light: 3.2 });
  },
  /** On the wall, in turn: a window on the sleeping town, a board with a plan, a clock that says it is late. */
  hanging({ add, box, T: three, rnd }, x, y, k) {
    if (k % 3 === 0) {
      add(box(1.7, 1.5, 0.08), x, 1.6, y + 0.05, C.trim);
      add(box(1.54, 1.34, 0.08), x, 1.6, y + 0.08, C.glass, { light: 0.7 });
      for (let i = 0; i < 9; i++) {
        if (rnd() < 0.3) continue;
        add(box(0.13, 0.17, 0.05), x - 0.56 + (i % 5) * 0.28, 1.2 + ((i * 7) % 4) * 0.24, y + 0.13, C.window, { light: 2.2 });
      }
      add(box(0.06, 1.34, 0.1), x, 1.6, y + 0.1, C.trim);
    } else if (k % 3 === 1) {
      add(box(1.8, 1.1, 0.07), x, 1.65, y + 0.05, C.trim);
      add(box(1.66, 0.96, 0.07), x, 1.65, y + 0.08, C.paper);
      const at = [[-0.5, 1.9], [0, 1.72], [0.45, 1.42]]; // prettier-ignore
      at.forEach(([dx, h], i) => add(box(0.34, 0.2, 0.05), x + dx, h, y + 0.13, [C.screen, C.window, C.exit][i]));
    } else {
      add(new three.CylinderGeometry(0.42, 0.42, 0.1, 14).rotateX(Math.PI / 2), x, 1.85, y + 0.07, C.dark);
      add(new three.CylinderGeometry(0.35, 0.35, 0.1, 14).rotateX(Math.PI / 2), x, 1.85, y + 0.1, C.paper);
      add(box(0.05, 0.27, 0.04), x, 1.96, y + 0.17, C.dark);
      add(box(0.2, 0.05, 0.04), x + 0.08, 1.85, y + 0.17, C.exit);
    }
  },
  /** The way out is a lift: two steel wings, a frame, and the sign over it. */
  gate({ add, box }, mid, y, w) {
    for (const k of [-1, 1]) {
      add(box(0.36, 2.7, 0.5), mid + k * (w / 2 + 0.1), 1.35, y + 0.1, C.trim);
      add(box(w * 0.2, 2.5, 0.2), mid + k * w * 0.42, 1.25, y - 0.1, C.steel);
    }
    add(box(w + 0.6, 0.5, 0.6), mid, 2.9, y + 0.1, C.steel);
    add(box(1.5, 0.42, 0.2), mid, 2.92, y + 0.44, C.exit, { light: 2.2 });
    add(box(0.8, 0.08, 0.08), mid - 0.1, 2.92, y + 0.56, C.paper, { light: 3 });
    add(new T.ConeGeometry(0.15, 0.24, 3).rotateZ(-Math.PI / 2), mid + 0.42, 2.92, y + 0.56, C.paper, { light: 3 });
  },
  dais: C.dark,
};
