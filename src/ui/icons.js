// The one family of pictures: solid shapes, one inner tone (.t), a dark contour from the style sheet. Each shows the act.
// The tools and Focus are pictures of their own kind, drawn by tools/tool-art.py: they fill the whole button.
// Box 32 x 32. No line under 3 units. The tools bring their own (src/tools), drawn with the same rules.

import crate from './art/crate.js';
import den from './art/den.js';
import focus from './art/focus.js';
import reliquary from './art/reliquary.js';
import strongbox from './art/strongbox.js';

/** Wraps shapes of a 32 x 32 box. */
export const svg = (inner) =>
  inner.startsWith('<g class="art"')
    ? `<svg class="full" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`
    : `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;

const CORNERS = 'M4 4h10v5H9v5H4zM28 4v10h-5V9h-5V4zM28 28H18v-5h5v-5h5zM4 28V18h5v5h5v5z';
const INWARD = 'M14 14H4V9h5V4h5zM18 14V4h5v5h5v5zM18 18h10v5h-5v5h-5zM14 18v10H9v-5H4v-5z';
const SPEAKER = '<path d="M3 11h6l8-7v24l-8-7H3z"/>';

export const ICONS = {
  focus,
  den,
  crate,
  strongbox,
  reliquary,
  play: '<path d="M8 3.500 28 16 8 28.500z"/><path class="t" d="M8 16h20L8 28.500z"/>',
  pause: '<path d="M6 4h8v24H6zM18 4h8v24h-8z"/>',
  full: `<path d="${CORNERS}"/>`,
  window: `<path d="${INWARD}"/>`,
  settings: '<path d="M3 7h26v4H3zM3 21h26v4H3z"/><path class="t" d="M17 3h7v12h-7zM8 17h7v12H8z"/>',
  sound: `${SPEAKER}<path class="t" d="M20 10.500c4 2.500 4 8.500 0 11zM23 5.500c8 5 8 16 0 21v-4.500c4-3.500 4-8.500 0-12z"/>`,
  silent: `${SPEAKER}<path class="t" d="m20 13 3-3 3 3 3-3 2.500 2.500-3 3.500 3 3.500L29 22l-3-3-3 3-3-3 3-3z"/>`,
  again: '<path d="M16 4a12 12 0 1 1-11.500 8.500l5 1.500A7 7 0 1 0 16 9v5L6.500 7 16 0z"/>',
  // two frames back: the strip of the last seconds, run backwards
  look: '<path d="M2 6h28v20H2z"/><path class="t" d="M5 9h3v3H5zM5 20h3v3H5zM24 9h3v3h-3zM24 20h3v3h-3z"/><path class="t" d="M16 9v14l-6-7zM23 9v14l-7-7z"/>',
  close: '<path d="m5 9 4-4 7 7 7-7 4 4-7 7 7 7-4 4-7-7-7 7-4-4 7-7z"/>',
  // one hit he can take; the two colours of his clothes
  heart:
    '<path d="M16 29C7 22 2 17 2 10.500 2 6 5.500 3 9.500 3c3 0 5.200 1.600 6.500 4 1.300-2.400 3.500-4 6.500-4C26.500 3 30 6 30 10.500 30 17 25 22 16 29z"/><path class="t" d="M16 7c1.300-2.400 3.500-4 6.500-4C26.500 3 30 6 30 10.500 30 17 25 22 16 29z"/><path class="s" d="M27.500 4.700C29 6 30 8 30 10.500 30 17 25 22 16 29v-5c7-5 12-10 11.500-19.300z"/><path class="l" d="M5 10.500C5 7.500 7 5.800 10 6c-2.500 1-3 3-2.500 6.500C6 12.500 5 12 5 10.500z"/>',
  seal: '<path d="M9 3h14l5 7-3 19H7L4 10z"/><path class="t" d="M16 8l6 7-6 9-6-9z"/>',
  cracked:
    '<path d="M9 3h6l-2 8 5 4-4 6 2 8H7L4 10z"/><path d="M18 3h5l5 7-3 19h-6l-2-8 5-6-6-5z"/><path class="t" d="M9 13l5 3-4 6-2-5zM24 12l1 4-3 5-2-1 5-6z"/>',
  broken: '<path d="M9 3h6l-3 8 4 5-5 6 1 7H7L3 10z"/><path class="t" d="M20 3h4l5 7-3 19H16l-1-6 6-7-4-5z"/>',
  chest: '<path d="M3 14C3 7 7 5 10 5h12c3 0 7 2 7 9z"/><path class="t" d="M3 16h26v11H3z"/><path d="M12 13h8v8h-8z"/>',
  gate: '<path d="M4 29V12C4 5 9 2 16 2s12 3 12 10v17h-6V13c0-4-3-5-6-5s-6 1-6 5v16z"/><path class="t" d="M16 12l6 7h-3v10h-6V19h-3z"/>',
  time: '<path d="M16 2a14 14 0 1 1 0 28 14 14 0 0 1 0-28z"/><path class="t" d="M14 7h4v8l6 4-2 3.500-8-5z"/>',
  bag: '<path d="M10 7V2h12v5h-4V5h-4v2z"/><path d="M4 7h24v23H4z"/><path class="t" d="M4 7h24v9l-4 4H8l-4-4z"/><path d="M13 14h6v9h-6z"/>',
  // a guard on his knees, his own mark cracked
  felled: '<path d="M8 4h7l-2 7 4 5-5 6 2 8H2v-7l5-6-2-7z"/><path class="t" d="M19 5h4l4 6-2 6 5 6v7H18l-2-7 5-7-4-5z"/>',
};

/** The seals explained: his blow comes, you step off its line, the stone behind you breaks. Guard, blow, where you were, you, stone. */
export const LESSON = `<svg viewBox="-2 0 150 58" aria-hidden="true">
<path class="r" d="M20 15h70V7l22 14-22 14v-8H20z"/>
<path d="M8 4h18l5 12-4 8 7 14H0l7-14-4-8z"/><path class="d" d="M11 11h13v4H11z"/>
<path class="h ghost" d="M59 5l5 1 7 4 4 7-3 6 3 12H53l3-12-3-6 3-7z"/>
<path class="h" d="M70 29l5 1 7 4 4 7-3 5 4 12H63l4-12-3-5 3-7z"/><path class="d" d="M70 39h4v6h-4zM77 39h4v6h-4z"/>
<path d="M118 3h8l-4 10 6 8-7 7 2 10h-7l-5-24zM133 3h6l7 9-4 26h-14l-1-8 7-9-6-8z"/>
</svg>`;
/** A phone being turned on its side. */
export const TURN = `<svg viewBox="0 0 120 100" aria-hidden="true">
<path class="far" d="M16 6h30a6 6 0 0 1 6 6v64a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z"/>
<path d="M36 50h70a6 6 0 0 1 6 6v32a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6V56a6 6 0 0 1 6-6z"/><path class="d" d="M39 56h58v32H39z"/>
<path class="h" d="M66 58l6 2 7 5 5 8-2 6 3 9H55l3-9-2-6 4-8z"/><path class="d" d="M62 70h5v9h-5zM72 70h5v9h-5z"/>
<path class="g" d="M60 8c20 0 32 8 34 20h9L88 44 74 28h9c-2-7-10-10-23-10z"/>
</svg>`;
/** A thumb stick, for the first seconds on a phone. */
export const STICK = `<path class="t" d="M16 1l5 6H11zM16 31l-5-6h10zM1 16l6-5v10zM31 16l-6 5V11z"/><path d="M16 10a6 6 0 1 1 0 12 6 6 0 0 1 0-12z"/>`;
