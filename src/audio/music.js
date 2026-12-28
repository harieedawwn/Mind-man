// Which music belongs to this moment, and crossfades between states. There is no music yet: every state is silent until a file is named here.
import { isSure } from '../core/senses.js';
/** Files per state in assets/music/. */
export const MUSIC = { home: null, sneak: null, hunted: null, warden: null, bigjob: null, escape: null, unbox: null };
const FADE = 1.2;

/** bigjob and unbox have no place in the rules yet; whoever builds them returns them here. */
export function musicFor(g) {
  if (g.state !== 'play') return 'home';
  if (g.hunt?.stage === 'enter' || g.hunt?.stage === 'duel') return 'warden';
  if (g.prize) return 'escape';
  return g.guards.some((q) => q.room === g.room && !q.felled && q.st !== 'sleep' && q.mind && isSure(q.mind)) ? 'hunted' : 'sneak';
}

export function makeMusic(ctx, out, decode) {
  const songs = {};
  let now = null; // { state, gain, source }
  return async function play(state) {
    if (!(state in MUSIC)) throw new Error(`unknown music state ${state}`);
    if (now?.state === state) return;
    const old = now;
    const mine = (now = { state, gain: null, source: null });
    if (old?.source) {
      old.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 3);
      old.source.stop(ctx.currentTime + FADE * 2);
    }
    const file = MUSIC[state];
    if (!file) return;
    songs[file] ??= decode(`music/${file}`);
    const buffer = await songs[file].catch(() => null);
    if (now !== mine || !buffer) return;
    mine.gain = ctx.createGain();
    mine.gain.gain.value = 0;
    mine.gain.gain.setTargetAtTime(1, ctx.currentTime, FADE / 3);
    mine.source = ctx.createBufferSource();
    Object.assign(mine.source, { buffer, loop: true });
    mine.source.connect(mine.gain).connect(out);
    mine.source.start();
  };
}
