// The Forge: where the gold is melted down. Iron plates on the floor, sooty brick, chains, and metal that glows in the holes.
// Hotter and redder than the Vault, and lit from below: the holes are the lamps here.
import * as T from 'three';
const C = {
  iron: '#4b4a50',
  dark: '#26252a',
  edge: '#77757c',
  brick: '#6d3c30',
  gold: '#d8a13a',
  hot: '#ffb347',
  melt: '#ff7a26',
  copper: '#a65f3a',
  wood: '#5b3d2b',
};

/** A press: a thick iron post in a frame, bolts, a collar still warm. */
function press({ add, box, tube }, p) {
  add(box(1.26, 0.3, 1.26), p.x, 0.15, p.y, C.dark);
  add(tube(0.46, 0.5, 1.9, 8), p.x, 1.2, p.y, C.iron);
  add(tube(0.6, 0.6, 0.2, 8), p.x, 0.62, p.y, C.edge);
  add(tube(0.56, 0.56, 0.16, 8), p.x, 1.62, p.y, C.copper);
  add(box(1.3, 0.34, 1.1), p.x, 2.26, p.y, C.dark);
  for (const k of [-1, 1]) add(tube(0.09, 0.09, 0.16, 6), p.x + k * 0.46, 2.5, p.y + 0.36, C.edge);
}
/** Bars of gold on a pallet, stacked crosswise. */
function ingots({ add, box }, p) {
  add(box(1.3, 0.18, 1.2), p.x, 0.09, p.y, C.wood);
  for (let row = 0; row < 5; row++) {
    for (let i = -1; i <= 1; i++) {
      const across = row % 2;
      add(box(across ? 1.02 : 0.28, 0.24, across ? 0.28 : 1.02), p.x + (across ? 0 : i * 0.35), 0.32 + row * 0.26, p.y + (across ? i * 0.35 : 0), (row + i) % 2 ? C.gold : '#b9822c'); // prettier-ignore
    }
  }
}

export default {
  id: 'forge',
  paint: { floor: '#7c7472', wall: '#8d5b4c' },
  lamp: '#ff6a2c',
  lampPower: 1.25,
  /** Long iron plates, joined like a ship's side; walls of small brick. */
  blocks(kind, rnd) {
    const list = [];
    if (kind === 'floor') {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) list.push({ x: i * 256 + (j % 2) * 128, y: j * 128, w: 256, h: 128, tone: rnd(), tilt: rnd(), rivets: true });
      return list;
    }
    for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) list.push({ x: i * 86 + (j % 2) * 43, y: j * 43, w: 86, h: j === 11 ? 39 : 43, tone: rnd(), tilt: rnd() });
    return list;
  }, // prettier-ignore
  texture: { floor: { wear: 1.4, bevel: 2, tone: 0.18, dirt: 0.2, contrast: 0.6, joint: 0.12 }, wall: { wear: 3, tone: 0.3, dirt: 0.24 } },
  pit: { side: '#8a3a1c', bottom: '#ff8f33', deep: 1.15, stir: '#f26a1e', crust: '#6b2a18', spark: '#ffd98a' }, // molten metal with a skin that breaks
  flame: { kind: 'fire', size: 1.15 },
  column(kit, p, i) {
    (i % 3 === 2 ? ingots : press)(kit, p);
  },
  /** A crucible on a tripod, full to the edge. */
  stand({ add, tube }, p) {
    add(tube(0.2, 0.5, 0.5, 6), p.x, 0.25, p.y, C.dark, { light: 0.5 });
    add(tube(0.44, 0.24, 0.6, 9), p.x, 0.78, p.y, C.iron, { light: 0.7 });
    add(tube(0.47, 0.47, 0.1, 9), p.x, 1.08, p.y, C.edge, { light: 1.4 });
    add(tube(0.37, 0.37, 0.04, 9), p.x, 1.13, p.y, C.hot, { light: 3 });
  },
  /** On the wall, in turn: chains with a hook, a mouth of the furnace, tools in a row. */
  hanging({ add, box, tube, T: three }, x, y, k) {
    if (k % 3 === 0) {
      for (const [dx, n] of [
        [-0.35, 6],
        [0.4, 4],
      ]) {
        // prettier-ignore
        for (let i = 0; i < n; i++) add(new three.TorusGeometry(0.1, 0.035, 4, 7).rotateY(i % 2 ? Math.PI / 2 : 0), x + dx, 2.5 - i * 0.19, y + 0.16, C.edge);
        add(new three.TorusGeometry(0.15, 0.05, 4, 8, Math.PI * 1.4).rotateZ(2.6), x + dx, 2.34 - n * 0.19, y + 0.16, C.copper);
      }
      add(box(1.4, 0.12, 0.16), x, 2.6, y + 0.1, C.dark);
    } else if (k % 3 === 1) {
      add(tube(0.85, 0.85, 0.2, 9).rotateX(Math.PI / 2), x, 1.15, y + 0.06, C.dark);
      add(tube(0.62, 0.62, 0.2, 9).rotateX(Math.PI / 2), x, 1.15, y + 0.1, C.melt, { light: 2.4 });
      for (const dx of [-0.32, 0, 0.32]) add(box(0.09, 1.2, 0.08), x + dx, 1.15, y + 0.24, C.dark, { light: 0.6 });
    } else {
      add(box(1.7, 0.12, 0.12), x, 2.15, y + 0.08, C.wood);
      [0.9, 0.7, 1.05].forEach((h, i) => {
        add(box(0.08, h, 0.07), x - 0.55 + i * 0.55, 2.1 - h / 2, y + 0.16, C.wood);
        add(box([0.4, 0.2, 0.3][i], 0.2, 0.14), x - 0.55 + i * 0.55, 2.1 - h, y + 0.17, C.edge);
      });
    }
  },
  /** The way out: a loading gate under a heavy beam with a pulley. */
  gate({ add, box, tube }, mid, y, w) {
    for (const k of [-1, 1]) {
      add(box(0.6, 2.8, 0.7), mid + k * (w / 2 + 0.1), 1.4, y + 0.1, C.iron);
      for (const h of [0.5, 1.4, 2.3]) add(box(0.7, 0.14, 0.8), mid + k * (w / 2 + 0.1), h, y + 0.1, C.copper);
    }
    add(box(w + 1.3, 0.44, 0.8), mid, 3.0, y + 0.1, C.dark);
    add(tube(0.36, 0.36, 0.2, 10).rotateX(Math.PI / 2), mid, 2.95, y + 0.56, C.gold, { light: 0.8 });
    add(tube(0.14, 0.14, 0.24, 8).rotateX(Math.PI / 2), mid, 2.95, y + 0.58, C.dark);
  },
  dais: C.dark,
};
