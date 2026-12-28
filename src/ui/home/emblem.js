// Turns the flat 32 x 32 pictures of gear, goods, relics, changes and steps into emblems of the tool family (docs/DESIGN.md, Tool pictures):
// torch light in hard bands behind, three tones lit from the top left, a dark contour. One leading colour per kind of thing.
import { svg } from '../icons.js';

/** back: three bands of light. Then the thing: light edge, base, second base, dark edge. */
const LOOKS = {
  goods: { back: ['#231811', '#3d2918', '#5f3f20'], light: '#ffe3ae', base: '#cf8f4e', tone: '#8f5a30', dark: '#6b3f20' },
  gear: { back: ['#0f2226', '#15383a', '#1f5450'], light: '#a6f0d6', base: '#35a58c', tone: '#f0b83e', dark: '#17594f' },
  relic: { back: ['#1d1430', '#322150', '#51367a'], light: '#fffaf0', base: '#e2d6c2', tone: '#a98be0', dark: '#8a7a76' },
  step: { back: ['#1c1c22', '#2f2c30', '#4a413d'], light: '#fff0cf', base: '#d8b27c', tone: '#c4623a', dark: '#87643f' },
};
const OFF = 1.1; // how wide the lit and the dark edge are
let made = 0;

function blob(r, seed, fill) {
  const at = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2;
    const far = r * (1 + 0.05 * Math.sin(i * 2.4 + seed));
    return `${(15 + Math.cos(a) * far).toFixed(1)} ${(14 + Math.sin(a) * far).toFixed(1)}`;
  });
  return `<path d="M${at.join('L')}z" fill="${fill}"/>`;
}
/** kind: goods, gear, relic or step. A picture that already is an emblem stays as it is. */
export function emblem(kind, icon) {
  if (icon.startsWith('<g class="art"')) return svg(icon);
  const c = LOOKS[kind];
  const id = `e${++made}`;
  const thing = `<g style="--b:${c.base};--n:${c.tone}" class="thing">${icon}</g>`;
  const clipped = (inner) => `<g clip-path="url(#${id})">${inner}</g>`;
  const moved = (by, inner) => `<g transform="translate(${by} ${by})">${inner}</g>`;
  const all = (fill) => `<path d="M-9-9h50v50h-50z" fill="${fill}"/>`;
  return `<svg class="full emblem" viewBox="0 0 32 32" aria-hidden="true"><g class="art">
<circle cx="16" cy="16" r="16" fill="${c.back[0]}"/>${blob(13, 1, c.back[1])}${blob(8.6, 3, c.back[2])}
<clipPath id="${id}">${icon}</clipPath><g transform="translate(3.8 3.8) scale(.76)"><g class="edge">${icon}</g>
${clipped(all(c.light))}${moved(OFF, clipped(all(c.dark)))}${moved(OFF, clipped(moved(-2 * OFF, clipped(moved(OFF, thing)))))}</g></g></svg>`;
}
