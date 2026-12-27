// Draws what the rules see on top of the picture: bodies, attack shapes, senses, paths. Reads the state only.
import { CONE, sight } from '../core/senses.js';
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
  function words(x, y, lines) {
    const s = view.project(x, y, 2.6);
    cx.fillStyle = '#fff';
    cx.strokeStyle = '#000';
    lines.forEach((text, i) => {
      cx.strokeText(text, s.x, s.y + i * 15);
      cx.fillText(text, s.x, s.y + i * 15);
    });
  }
  const DRAW = {
    bodies(g) {
      circle(g.p.x, g.p.y, g.p.r, COLOUR.hero);
      for (const q of g.guards) circle(q.x, q.y, q.r, COLOUR.guard);
      for (const p of g.columns) if (p.hp > 0) circle(p.x, p.y, p.r, COLOUR.solid);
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
    /** The cone he looks through, the place where he believes the hero is, his mood, and what he wants with the reason. */
    senses(g) {
      for (const q of g.guards) {
        const m = q.mind;
        if (!m || (q.room !== g.room && Math.hypot(q.x - g.p.x, q.y - g.p.y) > 20)) continue;
        if (q.felled || q.st === 'sleep') {
          words(q.x, q.y, [`${q.id} ${q.felled ? 'out for the job' : 'asleep'}`]);
          continue;
        }
        const [half, far] = CONE[m.mood];
        const colour = m.sees ? COLOUR.attack : COLOUR.sense;
        const rim = Array.from({ length: 13 }, (_, i) => {
          const a = m.look - half + (half * i) / 6;
          let d = 1;
          while (d < Math.min(far, 9) && sight(g, q.x, q.y, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d)) d += 0.4;
          return [q.x + Math.cos(a) * d, q.y + Math.sin(a) * d];
        });
        path([[q.x, q.y], ...rim], colour, true);
        if (m.mood !== 'calm') {
          path([[q.x, q.y], [m.ax, m.ay]], COLOUR.path); // prettier-ignore
          circle(m.ax, m.ay, 0.5, COLOUR.path);
        }
        const doing = q.broken > 0 ? 'staggered' : q.crash > 0 ? 'stunned' : q.st === 'idle' ? m.role || m.goal : q.st;
        words(q.x, q.y, [
          `${q.id} ${m.mood} (${m.why})${m.beat ? ` · ${m.beat}` : ''}`,
          `${doing}: ${m.goalWhy}`,
          ...(q.wounds ? [q.wounds > 1 ? 'armour broken' : 'hit once'] : []),
        ]);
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
