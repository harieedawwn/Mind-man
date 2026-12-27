// Sound engine for the audition page: the same graph plays live and renders offline for measuring.
export const DIRS = ['a', 'b', 'c'];
const WET = { a: .30, b: .5, c: .20 };
const CLOSE = 26;            // distance at which a sound has lost about half its level
const SLOW_RATE = .62, SLOW_CUT = 1500;

export async function load(ctx, dir, meta) {
  const get = async n => ctx.decodeAudioData(await (await fetch(n)).arrayBuffer());
  const [buf, room] = await Promise.all([get(`${dir}.mp3`), get(`${dir}-room.mp3`)]);
  // a click sits at exactly 0.1 s; decoders pad mp3 differently, so find it
  const d = buf.getChannelData(0), n = Math.floor(buf.sampleRate * .25); let k = 0;
  for (let i = 1; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i;
  return { buf, room, shift: k / buf.sampleRate - .1, events: meta[dir].events };
}

export function createEngine(ctx, sets) {
  const master = ctx.createGain(); master.gain.value = 1.5;
  const clip = ctx.createWaveShaper(), N = 4097, curve = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 3, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .7 ? a : .7 + .26 * Math.tanh((a - .7) / .26)); }
  clip.curve = curve; const pre = ctx.createGain(); pre.gain.value = 1 / 3;
  master.connect(pre).connect(clip).connect(ctx.destination);
  const bus = {}, live = new Set();
  for (const d of Object.keys(sets)) {
    const out = ctx.createGain(), world = ctx.createBiquadFilter(), conv = ctx.createConvolver(), wet = ctx.createGain();
    world.type = 'lowpass'; world.frequency.value = 20000; world.Q.value = .5;
    conv.buffer = sets[d].room; wet.gain.value = WET[d];
    world.connect(out); wet.connect(conv).connect(out); world.connect(wet); out.connect(master);
    bus[d] = { out, world, wet };
  }
  const dur = (d, ev, take) => { const T = sets[d].events[ev]; return T[take % T.length][1]; };
  /** o.at: function t => {x, y} relative to the listener; o.slow: started inside slow time; o.free: not touched by the slow filter */
  function play(d, ev, take, when, o = {}) {
    const S = sets[d], T = S.events[ev], [t, len] = T[take % T.length], rate = o.slow ? SLOW_RATE : 1, real = len / rate;
    const s = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, send = ctx.createGain();
    s.buffer = S.buf; s.playbackRate.value = rate; lp.type = 'lowpass'; lp.Q.value = .4;
    const put = (at, first) => {
      const p = o.at ? o.at(at) : { x: 0, y: 0 }, r = Math.hypot(p.x, p.y), set = (q, v) => first ? q.setValueAtTime(v, when) : q.linearRampToValueAtTime(v, when + at);
      set(g.gain, 1 / (1 + (r / CLOSE) ** 1.5)); set(lp.frequency, Math.max(1800, 19000 * Math.exp(-r / 38)));
      if (pan) set(pan.pan, Math.max(-.8, Math.min(.8, p.x / 50))); set(send.gain, .35 * (r / CLOSE));
    };
    put(0, true); if (o.at) for (const f of [.25, .5, .75, 1]) put(real * f, false);
    let tail = s.connect(g).connect(lp); if (pan) tail = tail.connect(pan);
    const b = bus[d]; if (o.free) { tail.connect(b.out); } else tail.connect(b.world);
    tail.connect(send).connect(b.wet);
    s.start(when, t + S.shift, len); live.add(s); s.onended = () => { live.delete(s); send.disconnect(); };
    return real;
  }
  function slow(on, when) {
    for (const d in bus) { const f = bus[d].world.frequency; f.setValueAtTime(on ? 20000 : SLOW_CUT, when); f.exponentialRampToValueAtTime(on ? SLOW_CUT : 20000, when + (on ? .35 : .12)); }
  }
  function select(d, fade = .07) {
    for (const k in bus) { const g = bus[k].out.gain, n = ctx.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(k === d ? 1 : 0, n + fade); }
  }
  function stop() {
    const n = ctx.currentTime; for (const s of live) { try { s.stop(n + .06); } catch { /* not started */ } } live.clear();
    for (const k in bus) { const b = bus[k]; b.world.frequency.cancelScheduledValues(n); b.world.frequency.setValueAtTime(20000, n + .07); const g = b.out.gain; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(0, n + .05); }
  }
  return { play, slow, select, stop, dur, bus, SLOW_RATE };
}
