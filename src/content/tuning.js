// Numbers shared by the rules. Numbers of one guard or one tool live in its own file.
export const TUNE = {
  radius: 0.4,
  speed: 4.5,
  accel: 13,
  turn: 11,
  armor: 3,
  slow: 0.18, // game speed during Focus
  focusStart: 70,
  focusCost: 6,
  focusDrain: 20,
  graze: 12,
  broke: 25,
  seal: 15,
  chest: 20,
  safeAfterHit: 1.5,
  safeAfterJump: 0.2,
  stagger: 3.6,
  gap: 0.75, // two attacks never land closer together than this
  castBuffer: 0.15, // a tool pressed this long too early still works
  pickUp: 0.9,
  lift: 0.7, // seconds beside a heavy chest
  still: 0.9, // metres per second that still count as standing
  heavy: 1500, // a bag worth this much weighs all it can
  slowed: 0.12, // of his speed, under a full bag
  threat: [60, 200, 650, 650, 1300], // value carried that calls for each step; the fourth also needs the Warden behind him
  wardenWaits: 0.9, // seconds between his entrance and his first blow
  stepLength: 1.25,
};
