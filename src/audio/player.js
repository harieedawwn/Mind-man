// The sound of the game as the page uses it: loads after the first picture, starts with the first touch, listens to the events of the rules.
import { UI_CUES, cueFor, cues } from './cues.js';
import { BUSES, makeGraph } from './graph.js';
import { makeMixer, uiOrder } from './mixer.js';
import { makeMusic, musicFor } from './music.js';
import { sight } from '../core/senses.js';
const RATE = 44100;

/** Decodes without an open sound device, so it can happen before the first touch and never during a fight. */
export async function decode(file) {
  const answer = await fetch(file);
  if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  return new Offline(2, 1, RATE).decodeAudioData(await answer.arrayBuffer());
}
export async function loadSounds(folder = 'sfx') {
  const [quarry, room] = await Promise.all([decode(`${folder}/quarry.mp3`), decode(`${folder}/room.mp3`)]);
  return { quarry, room };
}

export function makeAudio() {
  let ctx = null;
  let graph = null;
  let sounds = null;
  const mixer = makeMixer();
  let music = null;
  let muted = false;
  let slowed = false;
  let song = '';
  let loading = null;
  let trouble = '';
  const volumes = Object.fromEntries(BUSES.map((b) => [b, 1]));

  const levelOf = (name) => (name === 'master' && muted ? 0 : volumes[name]);
  function applyVolume(name) {
    graph?.bus[name].gain.setTargetAtTime(levelOf(name), ctx.currentTime, 0.02);
  }
  /** Needs both the first touch and the files, whichever comes last. */
  function connect() {
    if (!ctx || !sounds || graph) return;
    graph = makeGraph(ctx, sounds);
    music = makeMusic(ctx, graph.songs, decode);
    for (const name of BUSES) graph.bus[name].gain.value = levelOf(name);
  }
  const running = () => graph && ctx.state === 'running';
  const play = (e, from) => running() && graph.run(mixer.hear(e, from, ctx.currentTime));

  document.addEventListener('visibilitychange', () => {
    if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
  });
  return {
    /** Call once the first picture is on the screen. Without files the game stays silent and goes on. */
    load() {
      if (location.protocol === 'file:') return null; // a page opened from disk may not fetch
      loading ??= loadSounds()
        .then((s) => {
          sounds = s;
          trouble = '';
          connect();
        })
        .catch((e) => {
          trouble = String(e.message || e);
          loading = null; // the next touch tries again
        });
      return loading;
    },
    /** Browsers allow sound only after a touch or a key, and phones only when the finger lifts: call it from all of them. */
    unlock() {
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone: play with the side switch on silent
        ctx ??= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
        if (ctx.state !== 'running') ctx.resume().catch(() => {});
        connect();
        if (trouble && !loading) this.load();
      } catch {
        ctx = null; // no sound on this device; the game goes on
      }
    },
    /** Once per frame: what happened, heard from where the hero stands. */
    hear(events, g) {
      if (!running()) return;
      const { p } = g;
      for (const e of events) {
        const cue = cueFor(e);
        if (!cue?.sound && !cue?.climb) continue;
        const wall = !cue.near && !sight(g, e.x, e.y, p.x, p.y);
        play(e, { dx: e.x - p.x, dy: e.y - p.y, wall, slow: g.focusOn });
      }
      if (slowed !== g.focusOn) graph.slow((slowed = g.focusOn), ctx.currentTime);
      const state = musicFor(g);
      if (state !== song) music((song = state));
    },
    /** At home: a cue by its id, close by. */
    say: (k) => play({ k }, { dx: 0, dy: 0, wall: false, slow: false }),
    /** 'press' or 'confirm'. */
    ui(id) {
      if (running()) graph.run([uiOrder(UI_CUES[id], ctx.currentTime)]);
    },
    /** By cue id, for the dev page. Returns false when there is nothing to hear. */
    cue(id) {
      const cue = cues()[id];
      if (cue.why || !running()) return false;
      const [k, a, b] = id.split('.');
      const e = k === 'mood' ? { k, mood: a, type: b, id: 0 } : { k, type: a, id: 0 };
      play(e, { dx: 0, dy: 0, wall: false, slow: false });
      return true;
    },
    /** bus: master, sfx, ui or music. v: 0 to 1. May be called before any sound is loaded. */
    setVolume(bus, v) {
      if (!(bus in volumes)) throw new Error(`unknown bus ${bus}`);
      volumes[bus] = Math.max(0, Math.min(1, v));
      applyVolume(bus);
    },
    mute(on) {
      muted = on;
      applyVolume('master');
    },
    /** One word for the bug report: why there is sound or none. */
    get status() {
      return trouble || (muted && 'muted') || (!sounds && 'loading') || ctx?.state || 'before the first touch';
    },
    get muted() {
      return muted;
    },
    set muted(on) {
      this.mute(on);
    },
  };
}
