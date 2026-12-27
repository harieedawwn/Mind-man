// One long loop: in through the top row, take the reliquary, out through the bottom row.
export const GW = 86, GH = 46;
const R = (x, y, w, h) => ({ x, y, w, h });
export const HALLS = [
  { id: 'start', ...R(3, 29, 11, 13), guards: [], seals: [], posts: [[4.4, 30.4], [12.6, 30.4], [12.6, 40.6], [4.4, 40.6]], lamps: [[8.5, 30], [8.5, 41]] },
  { id: 'first', ...R(2, 5, 20, 14), door: 0, guards: [['slicer', 16, 9]], seals: [[20.3, 7.4]], loot: [[4, 6.6, 50]], posts: [[7.5, 9], [7.5, 15], [14, 8], [14, 15.6]], lamps: [[3.2, 12], [11, 5.8], [20.8, 15.5]] },
  { id: 'ram', ...R(27, 4, 22, 15), door: 1, guards: [['charger', 42, 11]], seals: [[47.4, 6]], loot: [[28.4, 17.4, 50]], posts: [[33, 8], [33, 15], [40, 6.8], [40, 15.4]], lamps: [[36.5, 4.8], [28, 5.2], [47.8, 17.6], [36.5, 18.2]] },
  { id: 'pull', ...R(54, 4, 24, 15), door: 2, guards: [['slicer', 71, 8], ['magnet', 62, 14]], seals: [[76.4, 6], [56, 17.2]], loot: [[76.5, 17.4, 100]], posts: [[60, 8.6], [66, 11.8], [72, 14.6]], lamps: [[66, 4.8], [55, 5.2], [77, 12], [64, 18.2]] },
  { id: 'vault', ...R(58, 27, 24, 16), door: 3, prize: [74, 35], guards: [['stalker', 68, 32], ['slicer', 78.5, 39.5]], seals: [[59.6, 29], [59.6, 41.2]], posts: [[64, 31.4], [64, 38.8], [70.4, 30], [70.4, 40.2], [77.8, 30.6], [77.8, 40.8]], lamps: [[74, 27.8], [74, 42.2], [59, 35], [81, 35], [66, 27.8]] },
  { id: 'escape', ...R(36, 28, 17, 14), door: 4, guards: [['charger', 40, 35], ['magnet', 45, 31]], seals: [[37.5, 29.6], [37.5, 40.4]], posts: [[42, 31.6], [42, 38.6], [48, 35]], lamps: [[44.5, 28.8], [52, 41], [37, 35]] },
  { id: 'last', ...R(18, 28, 14, 14), door: 5, guards: [['slicer', 21, 32], ['stalker', 25, 38], ['charger', 20, 39]], seals: [[19.4, 29.8], [19.4, 40.4]], posts: [[25, 34.6], [28.4, 39], [28, 30.6]], lamps: [[24.5, 28.8], [31, 41], [18.8, 35]] },
];
const WAYS = [R(6, 19, 4, 10), R(22, 10, 5, 4), R(49, 9, 5, 4), R(68, 19, 4, 8), R(53, 33, 5, 4), R(32, 33, 4, 4), R(14, 33, 4, 4)];
export const WAY_LAMPS = [[6.6, 24], [24.5, 10.6], [51.5, 9.6], [68.6, 23], [55.5, 33.6], [34, 33.6], [16, 33.6]];
/** Doors close the corridor after each hall. axis: 'x' = blocks movement along x. */
export const DOORS = [{ x: 23.5, y: 12, axis: 'x' }, { x: 50.5, y: 11, axis: 'x' }, { x: 70, y: 21.5, axis: 'y' }, { x: 55.5, y: 35, axis: 'x' }, { x: 34.5, y: 35, axis: 'x' }, { x: 16.5, y: 35, axis: 'x' }];
export const EXIT = R(3, 33.5, 1.6, 4);
export const floor = new Uint8Array(GW * GH);
for (const r of [...HALLS, ...WAYS]) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) floor[y * GW + x] = 1;
export const isFloor = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && floor[(y | 0) * GW + (x | 0)] === 1;
export const hallAt = (x, y, m = 0) => HALLS.findIndex((h) => x > h.x + m && x < h.x + h.w - m && y > h.y + m && y < h.y + h.h - m);
export const POSTS = HALLS.flatMap((h) => h.posts.map(([x, y]) => ({ x, y, r: 0.62 })));
export const LAMPS = [...HALLS.flatMap((h) => h.lamps), ...WAY_LAMPS].map(([x, y]) => ({ x, y }));
