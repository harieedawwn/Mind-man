// The page for choosing the guards: three casts, seen in a line, in a real room, or one at a time; like, not and a note for each.
// Bundled in place by build.mjs, because it uses the game's code.
import { ACTORS } from '../../src/actors/index.js';
import { CASTS } from './casts/index.js';
import { makeRoom } from './room.js';
import { Puppet, makeStage } from './stage.js';
import { makeVerdict } from './verdict.js';
const $ = (s) => document.querySelector(s);
const JOB = { headsman: 'Headsman · cao, chém dài', ram: 'Ram · to ngang, húc', lodestar: 'Lodestar · bay, hút', shade: 'Shade · mảnh, bất ngờ' }; // prettier-ignore
const SMALL = matchMedia('(pointer: coarse)').matches;
const box = $('#view');
const at = { cast: 0, view: 'line', mood: 'calm', guard: 0 };
const stage = makeStage();
let room = null; // made when first asked for: it builds a whole building
let puppets = [];
let turn = 0.5;
let tilt = 1.12;
let held = null;

function pressed(name, value) {
  for (const b of document.querySelectorAll(`[data-${name}]`)) b.setAttribute('aria-pressed', b.dataset[name] === String(value));
}
/** Where they stand: one row on a wide screen, two on a tall one. */
function places(wide) {
  return wide
    ? { hero: [0, 0.9], guards: [[-4.3, 0], [-2.05, -0.2], [2.15, -0.1], [4.3, 0]] } // prettier-ignore
    : { hero: [0, 0.4], guards: [[-1.55, -1.3], [1.6, -1.5], [-1.5, 2.3], [1.6, 2.2]] }; // prettier-ignore
}
let size = [0, 0];
function fit() {
  const [w, h] = [box.clientWidth, box.clientHeight];
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio, SMALL ? 1.75 : 2);
  const changed = w / h > 1.35 !== size[0] / size[1] > 1.35;
  size = [w, h];
  if (at.view === 'room') room?.size(w, h, dpr);
  else stage.size(w, h, dpr);
  return changed;
}
function line() {
  const { hero, guards } = places(size[0] / size[1] > 1.35);
  const list = CASTS[at.cast].guards;
  puppets = [new Puppet(ACTORS.hero, { x: hero[0], y: hero[1] }), ...list.map((g, i) => new Puppet(g.def, { x: guards[i][0], y: guards[i][1], ang: 1.35 }))]; // prettier-ignore
  stage.cast(puppets);
}
function show() {
  const cast = CASTS[at.cast];
  const inRoom = at.view === 'room';
  if (inRoom && !room) room = makeRoom(SMALL);
  box.querySelector('canvas')?.remove();
  box.prepend(inRoom ? room.el : stage.gl.domElement);
  fit();
  if (inRoom) room.show(cast);
  else if (at.view === 'line') line();
  else stage.cast((puppets = [new Puppet(cast.guards[at.guard].def)]));
  $('#who').hidden = at.view !== 'one';
  pressed('cast', at.cast);
  pressed('view', at.view);
  pressed('mood', at.mood);
  pressed('guard', at.guard);
}
function words() {
  const cast = CASTS[at.cast];
  $('#name').textContent = `${cast.letter} · ${cast.name}`;
  $('#idea').textContent = cast.idea;
  $('#later').textContent = cast.later;
  $('#who').replaceChildren(
    ...cast.guards.map((g, i) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: g.name });
      b.dataset.guard = i;
      return b;
    }),
  );
  $('#cards').replaceChildren(
    ...cast.guards.map((g, i) => {
      const card = document.createElement('section');
      const title = Object.assign(document.createElement('h3'), { textContent: g.name });
      const look = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Xem gần', className: 'look' });
      look.setAttribute('aria-label', `Xem gần ${g.name}`);
      look.onclick = () => {
        turn = 0.5;
        Object.assign(at, { view: 'one', guard: i });
        show();
        scrollTo({ top: 0, behavior: 'smooth' });
      };
      const head = document.createElement('header');
      const job = Object.assign(document.createElement('small'), { textContent: JOB[g.job] });
      head.append(title, job, look);
      card.append(head, Object.assign(document.createElement('p'), { textContent: g.about }), verdict(g.def.id, g.name));
      return card;
    }),
    whole(cast),
  );
}
function whole(cast) {
  const card = document.createElement('section');
  card.append(
    Object.assign(document.createElement('h3'), { textContent: `Cả dàn ${cast.letter}` }),
    verdict(cast.id, `cả dàn ${cast.letter}`),
  );
  return card;
}
const verdict = makeVerdict(
  CASTS.flatMap((c) => [
    { id: c.id, title: `${c.letter} ${c.name} · CẢ DÀN` },
    ...c.guards.map((g) => ({ id: g.def.id, title: `${c.letter} ${c.name} · ${g.name} (${g.job})` })),
  ]),
  $('#copy'),
  $('#out'),
);

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cast],[data-view],[data-mood],[data-guard]');
  if (!b) return;
  const { cast, view, mood, guard } = b.dataset;
  if (cast) at.cast = +cast;
  if (view === 'one' && at.view !== 'one') turn = 0.5; // face first
  if (view) at.view = view;
  if (guard) at.guard = +guard;
  if (mood) at.mood = mood;
  if (cast) words();
  if (mood) pressed('mood', mood);
  else show();
});
box.addEventListener('pointerdown', (e) => {
  if (at.view === 'one' && !e.target.closest('button')) held = { x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', (e) => {
  if (!held) return;
  turn -= (e.clientX - held.x) * 0.01;
  tilt = Math.min(1.45, Math.max(0.35, tilt - (e.clientY - held.y) * 0.006));
  held = { x: e.clientX, y: e.clientY };
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => (held = null));
new ResizeObserver(() => {
  if (fit() && at.view === 'line') line();
}).observe(box);

function draw(dt) {
  if (at.view === 'room') return room.draw(dt, at.mood);
  for (const p of puppets) {
    p.mood = at.mood;
    p.step(dt);
  }
  const shape = size[0] / size[1];
  if (at.view === 'line') {
    const wide = shape > 1.35;
    return stage.draw({ at: [0, wide ? 1.0 : 0.8, 0.1], half: wide ? Math.max(2.35, 6.1 / shape) : Math.max(4, 3.4 / shape) });
  }
  if (!held) turn += dt * 0.45;
  const tall = CASTS[at.cast].guards[at.guard].job === 'lodestar' ? 2.5 : 2;
  stage.draw({ at: [0, 1.35, 0], half: tall / Math.min(1, shape), tilt, turn });
}
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!document.hidden) draw(dt);
}
words();
show();
window.lab = { at, draw }; // for the check
requestAnimationFrame(frame);
