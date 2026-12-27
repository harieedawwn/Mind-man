// Numbers of the thief's motion. The motion bench edits them live and copies them out.
export const TUNE = {
  stride: 2.5, // two running steps; the rules send a step event every 1.25 m
  sneakStride: 0.84,
  crouch: 0.055, // hips lower in a run
  bob: 0.05,
  sway: 0.075, // hips roll over the foot that carries him
  runLean: 0.2,
  human: 0.42, // how much of the recorded torso turns comes through
  bank: 0.05,
  counter: 0.26,
  brake: 0.048, // leaning back when he stops
  push: 0.5, // how much the late bag shoves the body
  bagHz: 2.1,
  bagDamp: 0.3,
  headTilt: 0.2, // he looks where he goes; the hood's opening leans back by itself
  glance: 0.34, // now and then he looks up and round toward the camera: how far round
  glanceUp: 0.33, // and how far up
  glanceEvery: 7, // seconds between two such looks, at least
  cloth: { hold: [230, 120, 62], loose: [0.08, 0.2, 0.34], air: 6.4, weight: 6, floor: 0.035 },
};
