// What a pose is made of, and how the poses and gestures a guard has as data (his motion.js) become arrays that can be moved quickly.
/**
 * Channels of a pose, in metres and radians, for a body of the resting skeleton's size (hip 0.92, shoulder 1.45, arm 0.58):
 * y x z hips; lean roll twist torso; nod tip head; shrug shoulders up; wide feet apart; stagger one foot ahead; lift right foot off the
 * floor; tuck knees drawn up; rise off the ground; flare elbows out; r l = [x, y, z] wrists, carried by the chest;
 * blade bladeL = [x, y, z] where the thing in the hand points; legs 0 = as in the clip.
 * hz: how fast he takes the pose. Life on top: breath [per second, depth], sway [per second, metres], shake 0 to 1.
 * go: what changes while he walks. loop: [[seconds, changes], ...] played round and round.
 */
export const SINGLE = [
  'y',
  'x',
  'z',
  'lean',
  'roll',
  'twist',
  'nod',
  'tip',
  'shrug',
  'wide',
  'stagger',
  'lift',
  'tuck',
  'rise',
  'flare',
  'tilt',
  'side',
];
export const I = Object.fromEntries(SINGLE.map((k, i) => [k, i]));
export const POINTS = { r: SINGLE.length, l: SINGLE.length + 4, blade: SINGLE.length + 8, bladeL: SINGLE.length + 12 }; // three numbers and a weight
export const COUNT = SINGLE.length + 16;
const NONE = { breath: [0.25, 1], sway: [0, 0], shake: 0, hz: 3 };
/** A pose as arrays: to = targets, says = which of them this pose names. */
function plain(pose) {
  const to = new Float64Array(COUNT);
  const says = new Uint8Array(COUNT);
  for (const k in pose) {
    if (k in I) {
      to[I[k]] = pose[k];
      says[I[k]] = 1;
    } else if (k in POINTS) {
      const at = POINTS[k];
      says.fill(1, at, at + 4);
      if (pose[k]) to.set([...pose[k], 1], at);
    }
  }
  return { ...pose, to, says };
}
const moments = (list) => list.map(([until, pose]) => [until, plain(pose)]);
function compile(pose) {
  const { go, loop, ...still } = pose;
  const make = (p) => ({ ...plain({ ...NONE, ...p }), loop: loop && moments(loop) });
  return { still: make(still), go: make({ ...still, ...go }) };
}
/** who: { head: how quick his head is, calm, curious, hunting, furious, shaken, and more poses by stance; beats, fall: lists of moments } */
export function cast(who) {
  const poses = Object.fromEntries(Object.entries(who.poses).map(([k, p]) => [k, compile(p)]));
  const beats = Object.fromEntries(Object.entries(who.beats).map(([k, l]) => [k, moments(l)]));
  return { ...who, poses, beats };
}
