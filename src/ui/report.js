// "Copy bug report": what a worker needs to see exactly what happened. The replay code is the important line.
import { toast } from './words.js';
/* global __BUILD__ */
export const BUILD = typeof __BUILD__ === 'undefined' ? 'dev' : __BUILD__;

export function reportText(g, code, fps, sound) {
  const room = g.level.rooms[g.room]?.id || 'corridor';
  const screen = `${innerWidth}x${innerHeight}@${devicePixelRatio}`;
  const state = g.state === 'play' ? 'playing' : `${g.state}${g.cause ? ` (${g.cause})` : ''}`;
  return `Mind-man bug, build ${BUILD}, ${room}, ${state}, ${screen}, ${fps} fps, sound ${sound}\n?dev&replay=${code}`;
}
export async function copyText(text, done) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const box = document.createElement('textarea'); // older browsers and pages without https
    box.value = text;
    document.body.append(box);
    box.select();
    document.execCommand('copy');
    box.remove();
  }
  toast(done);
}
