// Shared canvas plumbing: fit the room into the free area of the screen, whatever its size.
export const PAD = 0.9; // wall thickness drawn around the room
export function fit(S, w, h, inset) {
  const aw = w - inset.l - inset.r, ah = h - inset.t - inset.b;
  const s = Math.min(aw / (S.W + PAD * 2), ah / (S.H + PAD * 2));
  return { s, x: inset.l + (aw - s * S.W) / 2, y: inset.t + (ah - s * S.H) / 2 };
}
export function make2D(paintFloor, paint) {
  const el = document.createElement('canvas'), ctx = el.getContext('2d', { alpha: false });
  let w = 1, h = 1, d = 1, inset, f = { s: 1, x: 0, y: 0 }, floor = null, floorKey = '';
  return {
    el,
    resize(cw, ch, dpr, ins) { w = cw; h = ch; d = dpr; inset = ins; el.width = Math.round(cw * dpr); el.height = Math.round(ch * dpr); floorKey = ''; },
    draw(S, time) {
      f = fit(S, w, h, inset);
      const k = f.s * d, key = S.key + S.exit.open;
      if (key !== floorKey) { // everything that never moves is painted once
        floorKey = key; floor = floor || document.createElement('canvas'); floor.width = el.width; floor.height = el.height;
        const c = floor.getContext('2d'); c.setTransform(k, 0, 0, k, f.x * d, f.y * d);
        paintFloor(c, S, { x: -f.x / f.s, y: -f.y / f.s, w: w / f.s, h: h / f.s }, k);
      }
      const q = S.shake * 0.12, sx = Math.sin(time * 71) * q * k, sy = Math.cos(time * 83) * q * k;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(floor, 0, 0);
      ctx.setTransform(k, 0, 0, k, f.x * d + sx, f.y * d + sy);
      paint(ctx, S, time, k);
    },
    toWorld: (cx, cy) => ({ x: (cx - f.x) / f.s, y: (cy - f.y) / f.s }),
    project: (x, y) => ({ x: x * f.s + f.x, y: y * f.s + f.y }),
  };
}
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
/** Everything that stands up, back to front. */
export function standing(S) {
  return [
    ...S.walls.map((o) => ['wall', o, o.y + o.h]), ...S.cases.map((o) => ['case', o, o.y + 0.3]),
    ...S.guards.map((o) => ['guard', o, o.y + o.r * 0.7]), ['player', S.p, S.p.y + 0.35],
    ...S.bars.map((o) => ['bar', o, (o.y1 + o.y2) / 2]),
  ].sort((a, b) => a[2] - b[2]);
}
export const nearEnd = (b, f) => ({ x: b.x1 + (b.x2 - b.x1) * f, y: b.y1 + (b.y2 - b.y1) * f });
