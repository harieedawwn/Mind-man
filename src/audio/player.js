// Plays cues and music through buses (sfx, music, ui into master). No sound is made here; missing files stay silent.
import { MUSIC, cueFor, cues } from './cues.js';
const OPEN = 18000; // Hz: the room as it is
const UNDER_WATER = 480; // Hz: the room during Focus
const NEAR = 9; // metres at which a sound has half its power
const REPEAT = 0.05; // seconds before the same cue may start again
const FADE = 1.2;

export function makeAudio() {
  let ctx = null;
  let bus = null;
  let room = null; // filter on everything that happens in the room
  let muted = false;
  let slowed = false;
  let song = null; // { state, gain, source }
  const buffers = {};
  const last = {};
  const take = {};

  async function load(file) {
    const answer = await fetch(file);
    if (answer.ok) buffers[file] = await ctx.decodeAudioData(await answer.arrayBuffer());
  }
  function open() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone: play with the side switch on silent
    ctx = new Context({ latencyHint: 'interactive' });
    const gain = (to) => {
      const g = ctx.createGain();
      g.connect(to);
      return g;
    };
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 6;
    limiter.connect(ctx.destination);
    const master = gain(limiter);
    bus = { master, sfx: gain(master), ui: gain(master), music: gain(master) };
    master.gain.value = muted ? 0 : 0.9;
    room = ctx.createBiquadFilter();
    room.type = 'lowpass';
    room.frequency.value = OPEN;
    room.connect(bus.sfx);
    for (const file of Object.values(cues()).flatMap((c) => c.files)) load(`sfx/${file}`).catch(() => {});
  }
  function duck(amount) {
    const t = ctx.currentTime;
    bus.music.gain.cancelScheduledValues(t);
    bus.music.gain.setTargetAtTime(1 - amount, t, 0.02);
    bus.music.gain.setTargetAtTime(1, t + 0.35, 0.4);
  }
  function play(cue, dx = 0, distance = 0) {
    const ready = ctx ? cue.files.filter((f) => buffers[`sfx/${f}`]) : [];
    if (!ready.length || muted || ctx.currentTime - (last[cue.id] ?? -1) < REPEAT) return false;
    last[cue.id] = ctx.currentTime;
    take[cue.id] = ((take[cue.id] ?? -1) + 1) % ready.length;
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    const side = ctx.createStereoPanner();
    source.buffer = buffers[`sfx/${ready[take[cue.id]]}`];
    level.gain.value = cue.gain / (1 + (distance / NEAR) ** 2);
    side.pan.value = Math.max(-0.7, Math.min(0.7, dx / 12));
    source.connect(level).connect(side).connect(room);
    source.start();
    if (cue.duck) duck(cue.duck);
    return true;
  }
  document.addEventListener('visibilitychange', () => {
    if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
  });

  return {
    /** Browsers allow sound only after a touch or a key: call it from both. */
    unlock() {
      try {
        if (!ctx) open();
        else if (ctx.state !== 'running') ctx.resume();
      } catch {
        ctx = null; // no sound on this device; the game goes on
      }
    },
    /** One event from the rules, heard from where the hero stands. */
    event(e, hero) {
      const cue = cueFor(e);
      if (cue) play(cue, e.x - hero.x, Math.hypot(e.x - hero.x, e.y - hero.y));
    },
    /** By id, for the dev page. Returns false when there is nothing to hear. */
    cue: (id) => play(cues()[id]),
    slow(on) {
      if (!ctx || slowed === on) return;
      slowed = on;
      room.frequency.cancelScheduledValues(ctx.currentTime);
      room.frequency.setTargetAtTime(on ? UNDER_WATER : OPEN, ctx.currentTime, on ? 0.05 : 0.16);
    },
    get muted() {
      return muted;
    },
    set muted(v) {
      muted = v;
      if (ctx) bus.master.gain.setTargetAtTime(v ? 0 : 0.9, ctx.currentTime, 0.02);
    },
    volume(name, v) {
      if (ctx) bus[name].gain.setTargetAtTime(v, ctx.currentTime, 0.02);
    },
    /** Crossfades to a state's music, or to silence where there is none. */
    async music(state) {
      if (!(state in MUSIC)) throw new Error(`unknown music state ${state}`);
      if (!ctx || song?.state === state) return;
      const old = song;
      const now = { state, gain: ctx.createGain(), source: null };
      song = now;
      if (old) {
        old.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 3);
        old.source?.stop(ctx.currentTime + FADE * 2);
      }
      if (!MUSIC[state]) return;
      const file = `music/${MUSIC[state]}`;
      if (!buffers[file]) await load(file).catch(() => {});
      if (song !== now || !buffers[file]) return;
      now.source = ctx.createBufferSource();
      now.source.buffer = buffers[file];
      now.source.loop = true;
      now.gain.gain.value = 0;
      now.gain.gain.setTargetAtTime(1, ctx.currentTime, FADE / 3);
      now.source.connect(now.gain).connect(bus.music);
      now.source.start();
    },
  };
}
