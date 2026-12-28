// Stand-in for the Warden: the Headsman's body in worn teal and old bronze, with the bag he never put down. P16 replaces this file.
import * as T from 'three';
import { Forge } from '../forge.js';
import { IRON, LEATHER } from '../parts.js';
import { shape as headsman } from '../headsman/shape.js';
const TEAL = new T.Color('#1f4d50');
const BRONZE = new T.Color('#8f7448');
const EYE = new T.Color('#f4fbff');

function repaint(geo) {
  const { color, surf } = geo.attributes;
  for (let i = 0; i < color.count; i++) {
    const [r, g, b] = [color.getX(i), color.getY(i), color.getZ(i)];
    const light = (r + g + b) / 3;
    const to = surf.getZ(i) > 0.5 ? EYE : r > b * 1.8 && r > g * 1.8 ? TEAL : surf.getX(i) > 0.4 && light < 0.36 ? BRONZE : null;
    if (!to) continue;
    const k = to === BRONZE ? 0.55 + light * 2 : 1;
    color.setXYZ(i, to.r * k, to.g * k, to.b * k);
  }
  return geo;
}
/** Higher than his head, tied with cord, a chest standing out of it. */
function bag() {
  const f = new Forge();
  const gold = '#c79a4a';
  f.box([0, 1.36, -0.34], [0.56, 0.66, 0.36], '#54381f', LEATHER, 'spine_03', [0.1, 0, 0]);
  f.box([0, 1.36, -0.35], [0.59, 0.07, 0.39], '#2e1e12', LEATHER, 'spine_03', [0.1, 0, 0]);
  f.box([0.13, 1.79, -0.36], [0.38, 0.24, 0.26], '#6b4726', LEATHER, 'spine_03', [0.1, 0.3, 0.22]);
  f.box([0.13, 1.8, -0.36], [0.06, 0.26, 0.28], gold, IRON, 'spine_03', [0.1, 0.3, 0.22]);
  f.box([-0.2, 1.74, -0.33], [0.2, 0.16, 0.2], '#3a2716', LEATHER, 'spine_03', [0.4, -0.3, -0.4]);
  f.box([-0.2, 1.75, -0.33], [0.21, 0.04, 0.21], gold, IRON, 'spine_03', [0.4, -0.3, -0.4]);
  return f.build();
}
export const shape = () => [repaint(headsman()), bag()];
