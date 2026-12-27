// The Web Audio side: buses, the stone room, slow time, and the orders of mixer.js. The same graph plays live and renders to a file.
//   voices → world or danger → slow filter → sfx ─┐
//   free voices (the slow time itself) ──────→ sfx ─┼→ master → soft ceiling → out
//   ui, music ──────────────────────────────────────┘
const WET = 0.3;
const DRIVE = 1.5; // level into the soft ceiling when everything is at full volume
const OPEN = 20000;
const SLOW_CUT = 1500; // Hz during slow time
const TOP = 3; // the ceiling's curve covers -3 to 3
export const BUSES = ['master', 'sfx', 'ui', 'music'];

function ceiling(ctx) {
  const shaper = ctx.createWaveShaper();
  const n = 4097;
  shaper.curve = Float32Array.from({ length: n }, (_, i) => {
    const x = ((i / (n - 1)) * 2 - 1) * TOP;
    const a = Math.abs(x);
    return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26));
  });
  return shaper;
}
/** A click sits at exactly 0.1 s of the file. Decoders pad mp3 differently: this is how far off this one is. */
function paddingOf(buffer) {
  const d = buffer.getChannelData(0);
  const n = Math.floor(buffer.sampleRate * 0.19);
  let k = 0;
  for (let i = 1; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i;
  return k / buffer.sampleRate - 0.1;
}

export function makeGraph(ctx, { quarry, room }) {
  const gain = (to, value = 1) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const shaper = ceiling(ctx);
  shaper.connect(ctx.destination);
  const master = gain(gain(shaper, DRIVE / TOP));
  const bus = { master, sfx: gain(master), ui: gain(master), music: gain(master) };
  const slowed = ctx.createBiquadFilter();
  slowed.type = 'lowpass';
  slowed.frequency.value = OPEN;
  slowed.Q.value = 0.5;
  slowed.connect(bus.sfx);
  const hall = ctx.createConvolver();
  hall.buffer = room;
  hall.connect(bus.sfx);
  const wet = gain(hall, WET);
  slowed.connect(wet);
  const danger = gain(slowed);
  const world = gain(slowed);
  const songs = gain(bus.music); // what the music states play into; ducked with the world
  const padding = paddingOf(quarry);
  const live = new Map();

  const act = {
    start(o) {
      const source = ctx.createBufferSource();
      const level = ctx.createGain();
      const cut = ctx.createBiquadFilter();
      const side = ctx.createStereoPanner();
      const send = ctx.createGain();
      source.buffer = quarry;
      source.playbackRate.value = o.rate;
      level.gain.value = o.gain;
      cut.type = 'lowpass';
      cut.Q.value = 0.4;
      cut.frequency.value = o.cut;
      side.pan.value = o.pan;
      send.gain.value = o.send;
      const to = o.ui ? bus.ui : o.free ? bus.sfx : o.danger ? danger : world;
      source.connect(level).connect(cut).connect(side).connect(to);
      side.connect(send).connect(wet);
      source.start(o.at, o.offset + padding, o.length);
      live.set(o.id, { source, level, cut, side, send });
      source.onended = () => {
        live.delete(o.id);
        send.disconnect();
        side.disconnect();
      };
    },
    level(o) {
      live.get(o.id)?.level.gain.setTargetAtTime(o.gain, o.at, 0.015);
    },
    place(o) {
      const v = live.get(o.id);
      if (!v) return;
      v.level.gain.setTargetAtTime(o.gain, o.at, 0.05);
      v.cut.frequency.setTargetAtTime(o.cut, o.at, 0.05);
      v.side.pan.setTargetAtTime(o.pan, o.at, 0.05);
      v.send.gain.setTargetAtTime(o.send, o.at, 0.05);
    },
    stop(o) {
      const v = live.get(o.id);
      if (!v) return;
      v.level.gain.setTargetAtTime(0, o.at, o.fade / 3);
      v.source.stop(o.at + o.fade * 2);
    },
    duck(o) {
      for (const { gain: g } of [world, songs]) {
        g.cancelScheduledValues(o.at);
        g.setTargetAtTime(o.to, o.at, 0.015);
        g.setTargetAtTime(1, o.at + o.hold, 0.15);
      }
    },
  };
  return {
    bus,
    songs,
    run: (orders) => orders.forEach((o) => act[o.do](o)),
    slow(on, at) {
      const f = slowed.frequency;
      f.cancelScheduledValues(at);
      f.setTargetAtTime(on ? SLOW_CUT : OPEN, at, on ? 0.09 : 0.04);
    },
  };
}
