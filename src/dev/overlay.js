// Draws what the rules see on top of the picture: bodies, attack shapes, senses, paths. Reads the state only.
import { GUARDS } from '../core/registry.js';
import { snapshot } from '../core/snapshot.js';
import { element } from '../ui/dom.js';
export const LAYERS = { bodies: 'Bodies', attacks: 'Attack shapes', senses: 'Senses', paths: 'Paths' };
const COLOUR = { hero: '#7df0ff', guard: '#ffd23e', solid: '#ff7bd5', attack: '#ff4a2e', sense: '#9dff8a', path: '#ffffff' };
const TRAIL = 240; // ticks

export function makeOverlay({ game, view }) {
  const canvas = element('canvas', { className: 'dev-overlay' });
  document.body.append(canvas);
  const cx = canvas.getContext('2d');
  const on = Object.fromEntries(Object.keys(LAYERS).map((k) => [k, false]));
  const trails = new Map();
  let level = null;

  function path(points, colour, close = false) {
    cx.strokeStyle = colour;
    cx.beginPath();
    points.forEach(([x, y], i) => {
      const s = view.project(x, y);
      if (i) cx.lineTo(s.x, s.y);
      else cx.moveTo(s.x, s.y);
    });
    if (close) cx.closePath();
    cx.stroke();
  }
  function circle(x, y, r, colour) {
    path(
      Array.from({ length: 24 }, (_, i) => [x + Math.cos((i / 24) * Math.PI * 2) * r, y + Math.sin((i / 24) * Math.PI * 2) * r]),
      colour,
      true,
    );
  }
  function words(x, y, text) {
    const s = view.project(x, y, 2.6);
    cx.fillStyle = '#fff';
    cx.strokeStyle = '#000';
    cx.strokeText(text, s.x, s.y);
    cx.fillText(text, s.x, s.y);
  }
  const DRAW = {
    bodies(g) {
      circle(g.p.x, g.p.y, g.p.r, COLOUR.hero);
      for (const q of g.guards) circle(q.x, q.y, q.r, COLOUR.guard);
      for (const p of g.level.posts) circle(p.x, p.y, p.r, COLOUR.solid);
      for (const s of g.seals) if (s.hp > 0) circle(s.x, s.y, s.r, COLOUR.solid);
      for (const b of g.bars)
        path(
          [
            [b.x1, b.y1],
            [b.x2, b.y2],
          ],
          COLOUR.solid,
        );
    },
    attacks(g, S) {
      for (const w of S.tele) {
        if (w.r) circle(w.x, w.y, w.r, COLOUR.attack);
        if (!w.len) continue;
        const [c, s, h] = [Math.cos(w.ang), Math.sin(w.ang), w.w / 2];
        const corner = (u, v) => [w.x + c * u - s * v, w.y + s * u + c * v];
        path([corner(0, h), corner(w.len, h), corner(w.len, -h), corner(0, -h)], COLOUR.attack, true);
      }
    },
    /** Guards know the hero's place while he is in their room; a guard may bring its own senses(g, q) shapes. */
    senses(g) {
      for (const q of g.guards) {
        if (q.room !== g.room) continue;
        const own = GUARDS[q.type].senses?.(g, q);
        for (const s of own || []) circle(s.x, s.y, s.r, COLOUR.sense);
        if (!own && q.st !== 'sleep')
          path(
            [
              [q.x, q.y],
              [g.p.x, g.p.y],
            ],
            COLOUR.sense,
          );
        words(q.x, q.y, `${q.id} ${q.broken > 0 ? 'broken' : q.crash > 0 ? 'crash' : q.st} ${q.time.toFixed(1)}`);
      }
    },
    paths(g) {
      for (const o of [g.p, ...g.guards]) {
        const list = trails.get(o) || [];
        if (list.length > 1) path(list, o === g.p ? COLOUR.hero : COLOUR.path);
      }
    },
  };
  function remember(g) {
    for (const o of [g.p, ...g.guards]) {
      const list = trails.get(o) || [];
      const at = list.at(-1);
      if (!at || at[0] !== o.x || at[1] !== o.y) list.push([o.x, o.y]);
      if (list.length > TRAIL) list.shift();
      trails.set(o, list);
    }
  }
  return {
    on,
    draw() {
      const { g } = game;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (level !== g) trails.clear();
      level = g;
      const any = Object.values(on).some(Boolean);
      canvas.hidden = !any;
      remember(g);
      if (!any) return;
      if (canvas.width !== Math.round(innerWidth * dpr) || canvas.height !== Math.round(innerHeight * dpr)) {
        canvas.width = Math.round(innerWidth * dpr);
        canvas.height = Math.round(innerHeight * dpr);
      }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx.clearRect(0, 0, innerWidth, innerHeight);
      cx.lineWidth = 2;
      cx.font = '600 13px system-ui';
      cx.textAlign = 'center';
      const S = snapshot(g);
      for (const k in DRAW) if (on[k]) DRAW[k](g, S);
    },
  };
}
