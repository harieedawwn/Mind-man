// The dev page (?dev): a closed button until it is opened. Lists come from the registries, so new content shows up by itself.
import { FAMILIES } from '../core/families.js';
import { GUARDS, guardOf } from '../core/registry.js';
import { TICK } from '../core/step.js';
import { element } from '../ui/dom.js';
import { cues } from '../audio/cues.js';
import { button, row, section, slider, toggle } from './parts.js';
import { makeOverlay, LAYERS } from './overlay.js';
import { lookSection } from './look.js';
import { diarySection } from './diary.js';
import { kitSection } from './kit.js';
import { replaySection } from './replay.js';
import css from './dev.css';
const CHEATS = { god: 'No damage', focus: 'Endless Focus', cooldown: 'No cooldowns', peace: 'No attacks' };
const IDLE = { move: 0, focus: false };

export function startDev(app) {
  const { game, view, input, audio, fresh, copyReport, problem } = app;
  const overlay = makeOverlay(app);
  const status = element('p', { className: 'dev-status' });
  const say = (text) => (status.textContent = text);
  const live = () => game.g;
  /** Dev commands go through the rules as input, so a bug report repeats them. */
  const act = (...a) => {
    if (game.tape) return say('A replay is running: leave it first.');
    game.tick({ ...IDLE, acts: [a] });
  };
  const jump = (i) => {
    if (game.tape) return say('A replay is running: leave it first.');
    fresh(() => game.tick({ ...IDLE, acts: [['jump', i]] }));
  };
  /** Three metres in front of the hero; the rules find the nearest free spot. */
  const ahead = (d = 3) => [
    Math.round((live().p.x + Math.cos(live().p.ang) * d) * 100),
    Math.round((live().p.y + Math.sin(live().p.ang) * d) * 100),
  ];

  function oneTick() {
    speed.set(1);
    const events = game.advance(TICK, { read: input.read, waiting: () => input.waiting, aim: input.aiming });
    speed.set(0);
    view.events(events);
  }
  const speed = slider('Speed', 0, 2, 0.05, 1, (v) => (game.speed = v));
  const guards = section('Guards', [
    row([button(GUARDS.warden.name, () => act('spawn', 'warden', ...ahead()))]),
    ...FAMILIES.map((family) =>
      row(
        ['headsman', 'ram', 'lodestar', 'shade'].map((type) =>
          button(`${guardOf({ type, family }).name.replace('The ', '')} · ${family}`, () => act('spawn', `${type}.${family}`, ...ahead())),
        ),
      ),
    ),
    element('div', { className: 'dev-list' }),
  ]);
  const play = section('Play', [
    speed.el,
    row([button('Pause', () => speed.set(0)), button('One tick', oneTick), button('Normal', () => speed.set(1))]),
    row(Object.entries(CHEATS).map(([k, label]) => toggle(label, false, (on) => act('cheat', k, on ? 1 : 0)))),
    row([200, 650, 1100].map((v) => button(`Carry ${v}`, () => act('worth', v)))), // 650 calls the Warden, in any room but the gate
    row([button('Copy bug report', copyReport)]),
  ]);
  const effects = view.effects.list.map((f) => button(f.id, () => playEffect(f)));
  function playEffect(f) {
    const { p } = live();
    const at = { x: p.x + 2, y: p.y };
    const sample = { ...f.sample };
    if (sample.x2 !== undefined) Object.assign(sample, { x2: at.x + sample.x2, y2: at.y + sample.y2 });
    view.effects.play(f, { ...at, ...sample });
  }
  const sounds = Object.values(cues()).map((c) =>
    button(c.id, () => say(audio.cue(c.id) ? `Playing ${c.id}` : `${c.id}: silent, ${c.why || 'sound is not running yet'}`)),
  );
  const body = element(
    'div',
    { className: 'dev-body', hidden: true },
    status,
    play,
    section('Rooms', [row(live().level.rooms.map((r, i) => button(r.name, () => jump(i))))]),
    guards,
    kitSection({ act, game }),
    section('Show', [row(Object.entries(LAYERS).map(([k, label]) => toggle(label, false, (on) => (overlay.on[k] = on))))]),
    lookSection(app),
    section('Effects', [row(effects)]),
    section('Sound cues', [row(sounds)]),
    diarySection(app),
    replaySection(app, say),
  );
  const open = button('Dev', () => {
    body.hidden = !body.hidden;
    open.setAttribute('aria-expanded', !body.hidden);
  });
  open.classList.add('dev-open');
  const root = element('div', { className: 'dev' }, element('style', { textContent: css }), open, body);
  for (const type of ['pointerdown', 'pointermove', 'contextmenu']) root.addEventListener(type, (e) => e.stopPropagation());
  root.addEventListener('click', (e) => e.target.closest('button')?.blur()); // so the keys go back to the game
  document.body.append(root);
  if (problem) {
    body.hidden = false;
    say(problem);
  }
  if (game.tape) say('Playing a replay code.');

  let listed = '';
  function listGuards() {
    const here = live().guards.filter((q) => q.room === live().room);
    const key = here.map((q) => q.id).join();
    if (key === listed) return;
    listed = key;
    guards.lastChild.replaceChildren(...here.map((q) => button(`Remove ${guardOf(q).name} ${q.id}`, () => act('remove', q.id))));
  }
  return {
    frame() {
      overlay.draw();
      if (!body.hidden) listGuards();
      app.onDevFrame?.();
    },
  };
}
