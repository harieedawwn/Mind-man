// The Bench: small bare rooms for scenes and for the dev page (?dev&place=bench). Not part of the game.
const room = (id, name, x, more) => ({
  id,
  name,
  x,
  y: 3,
  w: 20,
  h: 14,
  entry: [x + 10, 14],
  guards: [],
  seals: [],
  posts: [],
  lamps: [
    [x + 1, 4],
    [x + 19, 4],
    [x + 1, 16],
    [x + 19, 16],
  ],
  ...more,
});

export default {
  id: 'bench',
  name: 'The Bench',
  w: 98,
  h: 20,
  start: [13, 14, -Math.PI / 2],
  exit: { x: 0, y: 0, w: 0, h: 0 },
  rooms: [
    room('empty', 'Empty room', 3, {}),
    room('two-columns', 'Two columns', 27, {
      posts: [
        [33, 10],
        [41, 10],
      ],
    }),
    room('one-seal', 'One seal and a door', 51, { seals: [[61, 5]], door: 0 }),
    room('chest', 'A chest', 75, { loot: [[85, 6, 50]] }),
  ],
  ways: [
    { x: 23, y: 8, w: 4, h: 4 },
    { x: 47, y: 8, w: 4, h: 4 },
    { x: 71, y: 8, w: 4, h: 4 },
  ],
  doors: [{ x: 73, y: 10, axis: 'x' }],
};
