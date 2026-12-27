/* global __SFX_WORKER__ */
let ctx = null, out = null, lp = null; const buf = {}, last = {}, take = {};
export const sound = {
  muted: false,
  unlock() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { return; }
    lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; out = ctx.createGain(); out.gain.value = 0.9; const c = ctx.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 6; lp.connect(out).connect(c).connect(ctx.destination);
    const w = new Worker(URL.createObjectURL(new Blob([__SFX_WORKER__], { type: 'text/javascript' }))); // made off the main thread, so the game never stalls
    w.onmessage = ({ data: { n, takes } }) => { buf[n] = takes.map(({ L, R }) => { const b = ctx.createBuffer(2, L.length, 48000); b.copyToChannel(L, 0); b.copyToChannel(R, 1); return b; }); };
  },
  play(e, p) {
    if (!ctx || this.muted || !buf[e.k]) return; const t = ctx.currentTime; if (t - (last[e.k] || 0) < 0.05) return; last[e.k] = t; const own = !e.x && !e.y, dx = own ? 0 : e.x - p.x, d = own ? 0 : Math.hypot(dx, e.y - p.y), i = (take[e.k] = ((take[e.k] || 0) + 1) % buf[e.k].length);
    const s = ctx.createBufferSource(), g = ctx.createGain(), n = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); s.buffer = buf[e.k][i]; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = 1 / (1 + (d / 9) ** 2); if (n.pan) n.pan.value = Math.max(-0.7, Math.min(0.7, dx / 12)); s.connect(g).connect(n).connect(lp); s.start();
  },
  slow(on) { if (!ctx || this.was === on) return; this.was = on; lp.frequency.cancelScheduledValues(ctx.currentTime); lp.frequency.setTargetAtTime(on ? 480 : 18000, ctx.currentTime, on ? 0.05 : 0.16); }, // Focus puts the room under water
};
addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
