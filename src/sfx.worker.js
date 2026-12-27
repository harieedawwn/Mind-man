import { NAMES, render } from './sfx.js';
for (const n of NAMES) { const takes = render(n); postMessage({ n, takes }, takes.flatMap(({ L, R }) => [L.buffer, R.buffer])); }
