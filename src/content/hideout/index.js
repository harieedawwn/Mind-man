// Steps of the hideout, bought once with coin and seen in the room. Shape { id, name, line, icon, station, price, after?, gear? }.
// after: steps that come first. gear: the place of the body it opens.
import secondLook from './second-look.js';
import standingOrder from './standing-order.js';
import wideTray from './wide-tray.js';
import twoHands from './two-hands.js';
import mergeTable from './merge-table.js';
import oddThird from './odd-third.js';
import recast from './recast.js';
import patternBook from './pattern-book.js';
import blueprint from './blueprint.js';
import toolsmith from './toolsmith.js';
import darkJob from './dark-job.js';
import nightShift from './night-shift.js';
import hardDoor from './hard-door.js';
import grudge from './grudge.js';
import bothAtOnce from './both-at-once.js';
import harderDoor from './harder-door.js';
import looseSet from './loose-set.js';
import fairTrade from './fair-trade.js';
import twoForOne from './two-for-one.js';
import relicDealer from './relic-dealer.js';
import bootRack from './boot-rack.js';
import packHook from './pack-hook.js';
import charmBox from './charm-box.js';
import outfits from './outfits.js';
import tailor from './tailor.js';
import doorstep from './doorstep.js';
import insidePocket from './inside-pocket.js';
import deepPocket from './deep-pocket.js';
import rescueJob from './rescue-job.js';
import longMemory from './long-memory.js';

export const HIDEOUT = [
  secondLook,
  standingOrder,
  wideTray,
  twoHands,
  mergeTable,
  oddThird,
  recast,
  patternBook,
  blueprint,
  toolsmith,
  darkJob,
  nightShift,
  hardDoor,
  grudge,
  bothAtOnce,
  harderDoor,
  looseSet,
  fairTrade,
  twoForOne,
  relicDealer,
  bootRack,
  packHook,
  charmBox,
  outfits,
  tailor,
  doorstep,
  insidePocket,
  deepPocket,
  rescueJob,
  longMemory,
];
