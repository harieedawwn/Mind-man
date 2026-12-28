// Connects the parts: rules (game.js), picture (view/), page (ui/), sound (audio/). Owns the frame loop and nothing else.
import { PLACES } from './rules.js';
import { openDiary } from './core/diary.js';
import { openSave } from './core/save.js';
import { makeGame } from './game.js';
import { makeLookBack } from './lookback.js';
import { makeView } from './view/view.js';
import { LEVELS } from './view/quality.js';
import { makeAudio } from './audio/player.js';
import { $, deviceStorage } from './ui/dom.js';
import { buildTools, drawHud, refuse } from './ui/hud.js';
import { ICONS, TURN, svg } from './ui/icons.js';
import { makeEntrance } from './ui/entrance.js';
import { makeInput } from './ui/input.js';
import { buzz, canBuzz, helpAim } from './ui/input-help.js';
import { makeMinimap } from './ui/minimap.js';
import { makePause } from './ui/pause.js';
import { makeScreen } from './ui/screen.js';
import { inApp, makeFull } from './ui/screen-full.js';
import { makeSettings } from './ui/settings.js';
import { makeMute } from './ui/mute.js';
import { facing, makeMeasure, makeTitle } from './ui/start.js';
import { copyText, reportText } from './ui/report.js';
import { hidePanel, makeStory, panel } from './ui/words.js';
import { startDev } from './dev/index.js';
const MAP_EVERY = 1 / 20; // seconds between two drawings of the small map
const query = new URLSearchParams(location.search);
const save = openSave(deviceStorage());
const diary = openDiary(deviceStorage());
const audio = makeAudio();
const setMute = makeMute(audio, save);
const story = makeStory();
const game = makeGame({ place: PLACES[query.get('place')] ? query.get('place') : 'vault' });
let view = null;
let input = null;
let screen = null;
let minimap = null;
let dev = null;
let pause = null;
let title = null;
let full = null;
let settings = null;
let measuring = null; // finds the quality for this device, on the title
let quality = null; // the name of the level in use
let last = 0;
let deadFor = 0;
let ended = false;
let mapAge = 0;
let stale = false; // the still picture must be drawn again
const entrance = makeEntrance(deviceStorage(), (all) => input.act('hurry', all));
const lookBack = makeLookBack(game, () => view);
/** android/try.sh listens for these. */
const tellApp = (text) => inApp && console.log(`app: ${text}`);
const running = () => game.g.state === 'play' && !title.on;
/** Every new beginning goes through here: new job, retry, jump. */
function fresh(change) {
  change?.();
  lookBack.stop();
  ended = false;
  deadFor = 0;
  mapAge = MAP_EVERY;
  input.cancelAim();
  hidePanel();
  story.hide();
  game.forget();
  if (view.level === game.g.level) view.reset();
  else {
    view.build(game.g.level);
    view.warm(game.picture());
  }
}
const restart = (harder) => fresh(() => game.start({ heat: harder ? game.g.heat + 1 : 0 }));
function retry() {
  fresh(() => game.tick({ move: 0, focus: false, acts: [['retry']] }));
}
function end() {
  const { g } = game;
  ended = true;
  story.hide();
  if (g.state === 'dead') {
    panel({ cause: g.cause, main: ['again', 'Try again', retry], alt: ['look', 'See it again', () => lookBack.start(210, false)] });
    return;
  }
  save.set({ best: Math.max(save.data.best, g.bag) });
  const time = `${Math.floor(g.t / 60)}:${String(Math.floor(g.t % 60)).padStart(2, '0')}`;
  panel({
    tally: [
      ['bag', g.bag, 'Bag'],
      ['time', time, 'Time'],
      ['felled', g.stats.breaks, 'Guards broken'],
    ],
    main: ['play', 'Go again, harder', () => restart(true)],
    alt: ['again', 'Start over', () => restart(false)],
  });
  lookBack.start(360, true);
}
/** Nothing moves: the last picture stays, drawn again only when the screen or the quality changed. */
function still(dt) {
  pause.tick(dt);
  if (stale) view.draw(title.on ? facing(game.picture()) : game.picture(), 0);
  stale = false;
}
function frame(dt) {
  if (pause.frozen) return still(dt);
  if (title.on) return view.draw(facing(game.picture()), dt);
  const { g } = game;
  const events = game.advance(dt, { read: input.read, waiting: () => input.waiting, aim: input.aiming });
  if (g.state !== 'play') input.cancelAim();
  if (events.length && settings.values.vibration && !game.tape) buzz(events);
  screen.feel(events, dt);
  audio.hear(events, g);
  for (const e of events) if (e.k === 'refuse' && !game.tape) denied(e.tool);
  story.events(events);
  if (!game.tape) for (const hear of [diary.hear, entrance]) hear(events, g);
  if (!lookBack.on) view.events(events);
  if (g.state === 'dead') deadFor += dt;
  const dead = g.state === 'dead' ? Math.max(0.001, Math.min(1, deadFor / 1.4)) : 0;
  const past = lookBack.picture(dt);
  view.draw(past || game.picture(), dt, past ? 0 : dead);
  if (g.state !== 'play' && !ended && !game.tape && (g.state === 'out' || deadFor > 0.9)) end();
  story.update(dt);
  drawHud(g, input.aimTool, screen.touch);
  mapAge += dt;
  if (mapAge >= MAP_EVERY) {
    mapAge %= MAP_EVERY;
    minimap.draw(g);
  }
  dev?.frame();
}
function loop(now) {
  requestAnimationFrame(loop);
  if (now <= last || window.__mm.hold || !screen.due(now - (loop.seen || now))) {
    loop.seen = now;
    return;
  }
  loop.seen = now;
  const ms = now - last;
  last = now;
  const began = performance.now();
  frame(Math.min(ms / 1000, 0.05));
  if (title.on && measuring && !pause.frozen && !settings.on) {
    if (!measuring.frame(ms, performance.now() - began)) measuring = null;
  } else if (!pause.frozen && !measuring) screen.measure(ms);
}
/** Low, Medium or High, at once. */
function useQuality(name) {
  if (name !== quality) {
    quality = name;
    view.quality(name);
    view.warm(game.picture());
    stale = true;
  }
  screen.setLevel(LEVELS[name], settings.values.fps);
}
const VOLUMES = { sound: 'sfx', music: 'music', ui: 'ui' };
const setVolumes = () => Object.entries(VOLUMES).forEach(([key, bus]) => audio.setVolume(bus, settings.values[key]));
/** Makes the settings true. */
function apply(v, changed) {
  const root = document.documentElement;
  if (changed.includes('quality') || changed.includes('fps')) {
    if (v.quality !== 'auto') measuring = null;
    useQuality(v.quality === 'auto' ? save.data.measured || 'medium' : v.quality);
  }
  view.setComfort({ shake: v.shake, calm: v.calm, contrast: v.contrast });
  stale = true;
  root.dataset.calm = v.calm;
  root.dataset.side = v.side;
  root.style.setProperty('--k', v.size);
  setVolumes();
}
function measure() {
  measuring = makeMeasure({
    change: useQuality,
    done(name, sure) {
      if (sure) save.set({ measured: name });
      useQuality(name);
    },
  });
}
/** A tool that is not ready or finds nobody: the button shakes and a dull tap is heard. */
function denied(tool) {
  refuse(tool);
  audio.ui('refuse');
}
const copyReport = () => copyText(reportText(game.g, game.code(), screen.fps, audio.status), 'Bug report copied. Paste it in the chat.');
/** Escape and the phone's back button: closes what is open, else pauses. Returns 'ask' when the next step would be to leave. */
function back() {
  if (settings.on) settings.close();
  else if (running() && !pause.open) pause.enter();
  else return 'ask';
  return 'done';
}
function onKey(code) {
  if (code === 'KeyM' && running()) minimap.toggle();
  if (code === 'KeyN') setMute(!audio.muted);
  if (code === 'Escape' && back() === 'ask') pause.resume();
  if (code !== 'Enter' || settings.on) return;
  if (title.on) return title.start();
  if (pause.open) return pause.resume();
  if (game.g.state === 'play' || game.tape) return;
  if (!ended) end();
  $('main').click();
}
/** A phone held upright, or a window that changed its size. */
function onSize() {
  stale = true;
  pause.turned(screen.touch && innerHeight > innerWidth);
}
/** Title, pause, settings, fullscreen. */
function buildShell() {
  $('turn').innerHTML = TURN;
  $('stop').innerHTML = svg(ICONS.pause);
  $('play').innerHTML = $('resume').innerHTML = svg(ICONS.play);
  $('over').innerHTML = svg(ICONS.again);
  title = makeTitle(() => {
    if (measuring) measuring.stop();
    measuring = null;
    view.close = 0;
    tellApp('play');
    view.reset();
    if (screen.touch) full.enter();
  });
  pause = makePause({
    playing: running,
    onFreeze() {
      input.clear();
      tellApp('pause');
    },
  });
  full = makeFull({ onLeft: () => running() && pause.enter() });
  settings = makeSettings({ save, apply, onReport: copyReport, canBuzz });
  for (const b of document.querySelectorAll('[data-open=settings]')) {
    b.innerHTML = svg(ICONS.settings);
    b.onclick = settings.open;
  }
  $('stop').onclick = pause.enter;
  $('resume').onclick = pause.resume;
  $('over').onclick = () => {
    pause.drop();
    restart(false);
  };
  document.addEventListener('visibilitychange', () => document.hidden && running() && !game.tape && pause.enter());
  addEventListener('resize', onSize);
  addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch' && (!title.on || pause.upright)) full.tapped(e);
  });
  window.mmBack = back; // the app's back button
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
  buildTools(game.g.loadout.tools);
  buildShell();
  minimap = makeMinimap();
  input = makeInput({
    toWorld: view.toWorld,
    job: () => game.g,
    playing: () => running() && !game.tape && !pause.frozen,
    help: (tool, dx, dy) => (settings.values.aimHelp ? helpAim(game.g, tool, dx, dy) : [dx, dy]),
    refuse: denied,
    onKey,
    onGesture: audio.unlock,
    onTouch() {
      if (screen.touch) return;
      screen.touch = true;
      screen.layout();
      onSize();
    },
  });
  setMute(save.data.mute);
  apply(settings.values, ['quality']);
  if (!query.has('dev')) {
    title.show();
    view.close = 0.34;
    if (settings.values.quality === 'auto' && !save.data.measured) measure();
  }
  onSize();
  window.__mm = { game, view, input, screen, frame, settings, pause, title, full, save, diary, hold: false }; // for tests and the console
  if (query.has('dev')) dev = startDev({ game, view, input, audio, fresh, copyReport, problem, diary });
  const last = Number(query.get('last')); // ?dev&replay=<code>&last=8 opens the code eight seconds before its end
  if (game.tape && last > 0) fresh(() => game.skipTo(game.tape.ticks - last * 60));
  $('load').hidden = true;
  tellApp(`ready, save ${save.known ? 'found' : 'new'}`);
  requestAnimationFrame(loop);
  setTimeout(audio.load, 400); // after the first picture
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (b && !b.closest('#tools')) audio.ui(b.matches('.go') ? 'confirm' : 'press');
  });
}
requestAnimationFrame(() => setTimeout(start, 20)); // lets the loading picture appear first
