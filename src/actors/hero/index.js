// The thief.
import { Object3D } from 'three';
import { shape } from './shape.js';
import { pose } from './motion.js';
import { BAG, RIG } from './rig.js';
import { TAKES } from './takes.js';
import { TUNE } from './tune.js';

/** Where the great chest rides: lashed on top of the bag. The view hangs it there at its own offset. */
function mount(actor) {
  const o = new Object3D();
  o.position.set(0, 0.42, 0.1);
  actor.bone.bag.add(o);
  return o;
}
export default {
  decor: mount,
  id: 'hero',
  scale: 1,
  rig: RIG,
  shape,
  pose,
  tune: TUNE,
  mantle: 0.69,
  core: { torso: 0.115, leg: 0.06 },
  bag: { at: RIG.J.bag.toArray(), min: [-BAG.half, BAG.bottom, BAG.back], max: [BAG.half, BAG.top, BAG.front] },
  takes: TAKES,
};
