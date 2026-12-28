// How a place looks. A place of the rules names its dress (`dress` in content/rooms/<place>/index.js); without one it is the Vault's.
// A dress: { id, paint { floor, wall }, lamp, lampPower, blocks(kind, rnd) stones of the texture, texture { floor, wall } changes to CEL.masonry,
//   pit { side, bottom } colours of a hole or null, flame { size, core, cool } , wind: do lamps bend, column(kit), lamp stand(kit), hanging(kit), gate(kit), tall? }
// kit = { add, box, tube, T, rnd }. The rules never read it: the same room can wear any dress.
import vault from './vault.js';
import office from './office.js';
import forge from './forge.js';

export const DRESSES = Object.fromEntries([vault, office, forge].map((d) => [d.id, d]));
export const dressOf = (level) => DRESSES[level.dress] || vault;
