// The map in the corner: rooms he knows as solid shapes, himself, doors, chests, strongrooms, the way out. No words.
// Small it shows what is around him, large (tap or M) all he knows. Reads the state, changes nothing.
import { GUARDS } from '../core/registry.js';
import { ENTERED } from '../core/state.js';
import { $, element } from './dom.js';
const SMALL = 110; // px
const AROUND = 31; // metres across the small map
const MOST = 9; // px per metre at most when it is large
const SHEET = 4; // px per metre of the drawing the map is cut from
const SIGHT = 7; // metres at which guards show in a blackout
const INK = '#07080b';
const COLOUR = {
  plate: 'rgb(9 12 16 / 0.78)',
  plateBig: 'rgb(9 12 16 / 1)',
  corridor: '#343d45',
  seen: '#55616b',
  entered: '#87939a',
  here: '#d6dcda',
  strong: '#6e5120',
  gold: '#ffc22e',
  hero: '#17c3b2',
  guard: '#ff3b1f',
  door: '#f0ece0',
};
const CSS = {
  position: 'fixed',
  right: 'calc(10px + env(safe-area-inset-right))',
  top: 'calc(56px + env(safe-area-inset-top))',
  border: '1.5px solid #39434b',
  borderRadius: '2px',
  background: COLOUR.plate,
  cursor: 'pointer',
  touchAction: 'none',
  lineHeight: '0',
};

export function makeMinimap() {
  let box = $('minimap');
  if (!box) document.body.append((box = element('div', { id: 'minimap' })));
  Object.assign(box.style, CSS);
  box.setAttribute('role', 'button');
  box.setAttribute('aria-label', 'Map');
  const canvas = element('canvas');
  const cx = canvas.getContext('2d');
  box.replaceChildren(canvas);
  const sheet = element('canvas');
  const paper = sheet.getContext('2d');
  let drawn = '';
  let level = null;
  let big = false;
  let bounds = null; // of what he knows, in metres

  /** Large it stands in the middle, clear of both thumbs. */
  function toggle() {
    big = !big;
    const middle = {
      left: '50%',
      top: '50%',
      right: 'auto',
      transform: 'translate(-50%, -50%)',
      background: COLOUR.plateBig,
      boxShadow: '0 0 0 100vmax rgb(5 7 10 / 0.5)',
    };
    Object.assign(box.style, { left: 'auto', transform: 'none', boxShadow: 'none' }, CSS, big ? middle : {});
  }
  box.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggle();
  });

  /** Rooms and corridors he knows, drawn again only when that changes. */
  function redraw(g) {
    const zones = new Map(); // part of the building -> colour
    for (const [i, d] of g.doors.entries()) if (d.met) for (const z of level.doors[i].zones) zones.set(z, COLOUR.corridor);
    g.seen.forEach((seen, i) => {
      if (!seen) return;
      const strong = g.strong[i] && g.strong[i] !== 'clear';
      const fill = strong ? COLOUR.strong : seen === ENTERED ? COLOUR.entered : COLOUR.seen;
      zones.set(level.roomZone[i], i === g.room ? COLOUR.here : fill);
    });
    if (g.room < 0) zones.set(level.zoneAt(g.p.x, g.p.y), COLOUR.here); // in a corridor
    sheet.width = level.w * SHEET;
    sheet.height = level.h * SHEET;
    bounds = { x0: level.exit.x, y0: level.exit.y, x1: level.exit.x, y1: level.exit.y };
    for (let y = 0; y < level.h; y++) {
      for (let x = 0; x < level.w; x++) {
        const colour = zones.get(level.zone[y * level.w + x]);
        if (!colour) continue;
        paper.fillStyle = colour;
        paper.fillRect(x * SHEET, y * SHEET, SHEET, SHEET);
        bounds = { x0: Math.min(bounds.x0, x), y0: Math.min(bounds.y0, y), x1: Math.max(bounds.x1, x + 1), y1: Math.max(bounds.y1, y + 1) };
      }
    }
    paper.lineWidth = SHEET;
    paper.strokeStyle = COLOUR.gold;
    level.rooms.forEach((r, i) => {
      if (g.seen[i] && g.strong[i] && g.strong[i] !== 'clear') paper.strokeRect(r.x * SHEET, r.y * SHEET, r.w * SHEET, r.h * SHEET);
    });
    paper.fillStyle = INK;
    for (const p of g.columns)
      if (p.hp > 0 && zones.has(level.zoneAt(p.x, p.y))) paper.fillRect((p.x - 0.5) * SHEET, (p.y - 0.5) * SHEET, SHEET, SHEET);
    g.doors.forEach((d, i) => {
      if (d.open || !level.doors[i].zones.some((z) => zones.has(z))) return;
      const [across, along] = d.strong ? [2, 4] : [1.3, 3];
      const [w, h] = d.axis === 'x' ? [across, along] : [along, across];
      paper.fillStyle = d.strong ? COLOUR.gold : COLOUR.door;
      paper.fillRect((d.x - w / 2) * SHEET, (d.y - h / 2) * SHEET, w * SHEET, h * SHEET);
    });
  }
  /** A shape around (x, y) in px with a dark edge, so it stands off any room. */
  function mark(points, colour, edge = 1.5) {
    cx.beginPath();
    points.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y)));
    cx.closePath();
    cx.lineWidth = edge * 2;
    cx.lineJoin = 'round';
    cx.strokeStyle = INK;
    cx.stroke();
    cx.fillStyle = colour;
    cx.fill();
  }
  const turned = (x, y, a, list) => list.map(([u, v]) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v]);
  const chest = (x, y, k) =>
    mark(
      [
        [x - k, y - k * 0.8],
        [x + k, y - k * 0.8],
        [x + k, y + k * 0.8],
        [x - k, y + k * 0.8],
      ],
      COLOUR.gold,
    );
  function sees(g, q) {
    if (GUARDS[q.type].hidden?.(q)) return false;
    if (level.conditions.includes('blackout') && Math.hypot(q.x - g.p.x, q.y - g.p.y) > SIGHT) return false;
    return level.zoneAt(q.x, q.y) === level.zoneAt(g.p.x, g.p.y);
  }

  function draw(g) {
    const key = `${g.level.zoneAt(g.p.x, g.p.y)}|${g.room}|${g.seen}|${g.strong}|${g.doors.map((d) => (d.open ? 1 : 0)).join('')}|${g.spare}`;
    if (key !== drawn || level !== g.level) {
      level = g.level;
      redraw(g);
      drawn = key;
    }
    const dpr = Math.min(devicePixelRatio || 1, 3);
    const [kw, kh] = [bounds.x1 - bounds.x0 + 8, bounds.y1 - bounds.y0 + 8]; // all he knows, with room for the way out
    const k = big ? Math.min(MOST, (innerHeight * 0.8) / kh, (innerWidth * 0.52) / kw) : SMALL / AROUND;
    const [w, h] = big ? [Math.round(kw * k), Math.round(kh * k)] : [SMALL, SMALL];
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }
    const mid = big ? [(bounds.x0 + bounds.x1) / 2, (bounds.y0 + bounds.y1) / 2] : [g.p.x, g.p.y];
    const at = (x, y) => [w / 2 + (x - mid[0]) * k, h / 2 + (y - mid[1]) * k];
    const unit = big ? 1.5 : 1;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, w, h);
    const [sx, sy] = at(0, 0);
    cx.drawImage(sheet, sx, sy, level.w * k, level.h * k);
    for (const c of g.loot) {
      const room = level.roomAt(c.x, c.y);
      if (room < 0 || g.seen[room]) chest(...at(c.x, c.y), (c.prize ? 4.2 : 2.6) * unit);
    }
    wayOut(at, w, h, unit);
    mark(
      turned(
        ...at(g.p.x, g.p.y),
        g.p.ang,
        [
          [6.5, 0],
          [-4.5, 4.6],
          [-2.2, 0],
          [-4.5, -4.6],
        ].map(([u, v]) => [u * unit * 0.8, v * unit * 0.8]),
      ),
      COLOUR.hero,
      1.2,
    );
    for (const q of g.guards) {
      if (!sees(g, q)) continue;
      const [x, y] = at(q.x, q.y);
      mark(
        Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 0.785) * 3 * unit, y + Math.sin(i * 0.785) * 3 * unit]),
        COLOUR.guard,
      );
    }
  }
  /** A small doorway in gold; at the edge of the map, pointing the way, when it is further off. */
  function wayOut(at, wide, high, unit) {
    const e = level.exit;
    if (!e.h) return;
    const [x, y] = at(e.x + e.w / 2, e.y);
    const m = 16;
    const x1 = Math.min(wide - m, Math.max(m, x));
    const y1 = Math.min(high - m + 4, Math.max(m + 4, y));
    const [w, h] = [4.5 * unit, 8 * unit];
    const inside = x >= 5 && x <= wide - 5 && y >= 9 && y <= high - 3;
    const [ax, ay] = inside ? [x, y] : [x1, y1];
    mark(
      [
        [ax - w, ay + 2],
        [ax - w, ay - h * 0.6],
        [ax - w * 0.5, ay - h],
        [ax + w * 0.5, ay - h],
        [ax + w, ay - h * 0.6],
        [ax + w, ay + 2],
        [ax + w * 0.4, ay + 2],
        [ax + w * 0.4, ay - h * 0.45],
        [ax - w * 0.4, ay - h * 0.45],
        [ax - w * 0.4, ay + 2],
      ],
      COLOUR.gold,
    );
    if (inside) return;
    const a = Math.atan2(y - high / 2, x - wide / 2);
    mark(
      turned(ax + Math.cos(a) * 11, ay - 3 + Math.sin(a) * 11, a, [
        [5, 0],
        [-2, 2.6],
        [-2, -2.6],
      ]),
      COLOUR.gold,
      1,
    );
  }
  return { draw, toggle };
}
