// Connects the parts: rules (game.js), picture (view/), page (ui/), sound (audio/). Owns the frame loop and nothing else.
import { PLACES } from './rules.js';
import { openSave } from './core/save.js';
import { makeGame } from './game.js';
import { makeView } from './view/view.js';
import { makeAudio } from './audio/player.js';
import { $ } from './ui/dom.js';
import { buildTools, drawHud } from './ui/hud.js';
import { makeInput } from './ui/input.js';
import { makeMinimap } from './ui/minimap.js';
import { makeScreen } from './ui/screen.js';
import { copyText, reportText } from './ui/report.js';
import { hideNote, hidePanel, makeStory, panel } from './ui/words.js';
import { startDev } from './dev/index.js';

const query = new URLSearchParams(location.search);
const save = openSave(deviceStorage());
const audio = makeAudio();
const story = makeStory();
const game = makeGame({ place: PLACES[query.get('place')] ? query.get('place') : 'vault' });
let view = null;
let input = null;
let screen = null;
let minimap = null;
let dev = null;
let last = 0;
let heat = 0;
let deadFor = 0;
let ended = false;
let replay = null; // the end panel's short look back: { list, t, loop, shown }

function deviceStorage() {
  try {
    return localStorage;
  } catch {
    return { getItem: () => null, setItem: () => {} };
  }
}
/** Every new beginning goes through here: new job, retry, jump. */
function fresh(change) {
  change?.();
  replay = null;
  ended = false;
  deadFor = 0;
  input.cancelAim();
  hidePanel();
  hideNote();
  game.forget();
  if (view.level === game.g.level) view.reset();
  else {
    view.build(game.g.level);
    view.warm(game.picture());
  }
  story.start(game.g);
}
const restart = (harder) => {
  heat = harder ? heat + 1 : 0;
  fresh(() => game.start({ heat }));
};
function retry() {
  fresh(() => game.tick({ move: 0, focus: false, acts: [['retry']] }));
}
function lookBack(ticks, loop) {
  replay = { list: game.history.slice(-ticks), t: 0, loop, shown: 0 };
  view.reset();
}
function end() {
  const { g } = game;
  ended = true;
  hideNote();
  if (g.state === 'dead') {
    panel(g.cause, 'You keep every stone you broke.', ['Try again', retry], ['Replay', () => lookBack(210, false)]);
    return;
  }
  save.set({ best: Math.max(save.data.best, g.bag) });
  const time = `${Math.floor(g.t / 60)}:${String(Math.floor(g.t % 60)).padStart(2, '0')}`;
  const sub = `${time} inside. ${g.stats.breaks} guards broken.`;
  panel(`Out with ${g.bag}`, sub, ['Go again, harder', () => restart(true)], ['Start over', () => restart(false)]);
  lookBack(360, true);
}

/** The picture of the look back, or null when it is over. */
function pastPicture(dt) {
  const { list } = replay;
  const i = Math.floor(replay.t * 60);
  replay.t += dt;
  if (!list.length || i >= list.length + 45) {
    view.reset();
    if (!replay.loop) return (replay = null);
    replay.t = 0;
    replay.shown = 0;
    return list[0].S;
  }
  const at = Math.min(i, list.length - 1);
  for (; replay.shown <= at; replay.shown++) view.events(list[replay.shown].ev);
  return list[at].S;
}
function frame(dt) {
  const { g } = game;
  const events = game.advance(dt, { read: input.read, waiting: () => input.waiting, aim: input.aiming });
  if (g.state !== 'play') input.cancelAim();
  audio.hear(events, g);
  story.events(events);
  if (!replay) view.events(events);
  if (g.state === 'dead') deadFor += dt;
  const dead = g.state === 'dead' ? Math.max(0.001, Math.min(1, deadFor / 1.4)) : 0;
  const past = replay && pastPicture(dt);
  view.draw(past || game.picture(), dt, past ? 0 : dead);
  if (g.state !== 'play' && !ended && !game.tape && (g.state === 'out' || deadFor > 0.9)) end();
  story.update(g, dt);
  drawHud(g, input.aimTool, screen.touch);
  minimap.draw(g);
  dev?.frame();
}
function loop(now) {
  requestAnimationFrame(loop);
  const ms = now - last;
  last = now;
  if (ms <= 0) return;
  if (screen.measure(ms)) $('perf').textContent = `${view.stats.size.join('×')}  ${screen.fps} fps`;
  if (!window.__mm.hold) frame(Math.min(ms / 1000, 0.05));
}

function setMute(on) {
  audio.mute(on);
  save.set({ mute: on });
  $('mute').setAttribute('aria-pressed', on);
}
const copyReport = () => copyText(reportText(game.g, game.code(), screen.fps), 'Bug report copied. Paste it in the chat.');
function onKey(code) {
  if (code === 'KeyM') minimap.toggle();
  if (code === 'KeyN') setMute(!audio.muted);
  if (code !== 'Enter' || game.g.state === 'play' || game.tape) return;
  if (!ended) end();
  $('main').click();
}

function start() {
  const code = query.has('dev') && query.get('replay');
  let problem = null;
  game.start();
  try {
    if (code) game.load(code);
  } catch (e) {
    problem = `This replay code cannot be read: ${e.message}`;
  }
  view = makeView(game.g.level);
  $('stage').append(view.el);
  screen = makeScreen(view.resize);
  buildTools();
  minimap = makeMinimap();
  input = makeInput({
    toWorld: view.toWorld,
    hero: () => game.g.p,
    playing: () => game.g.state === 'play' && !game.tape,
    onKey,
    onGesture: audio.unlock,
    onTouch() {
      if (screen.touch) return;
      screen.touch = true;
      screen.layout();
    },
  });
  screen.layout();
  view.warm(game.picture());
  setMute(save.data.mute);
  $('mute').onclick = () => setMute(!audio.muted);
  $('report').onclick = copyReport;
  story.start(game.g);
  window.__mm = { game, view, input, screen, frame, hold: false }; // for tests and the console
  if (query.has('dev')) dev = startDev({ game, view, input, audio, fresh, copyReport, problem });
  $('load').hidden = true;
  requestAnimationFrame(loop);
  setTimeout(audio.load, 400); // after the first picture
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (b && !b.closest('#tools')) audio.ui(b.id === 'main' ? 'confirm' : 'press');
  });
}
requestAnimationFrame(() => setTimeout(start, 20)); // lets the loading words appear first
