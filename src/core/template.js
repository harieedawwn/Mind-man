// Reads the drawing of a room file (content/rooms/<place>/<room>.js), as drawn or mirrored, into cells, marks and doors.
export const SIDES = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const CELL = { '#': 0, '~': 2 }; // everything else is floor

/** Middle of the run of a sign, in metres inside the border. undefined when there is none. */
function middle(line, sign) {
  const from = line.indexOf(sign);
  return from < 0 ? undefined : (from + line.lastIndexOf(sign) + 1) / 2 - 1;
}
/** turn: 1 mirrors left and right, 2 up and down, 3 both. The gate is never turned upside down: its way out is in the north wall. */
export function readRoom(room, turn = 0) {
  const flipX = turn & 1;
  const flipY = turn & 2 && !room.tags.includes('start');
  let grid = room.grid.map((row) => (flipX ? [...row].reverse().join('') : row));
  if (flipY) grid = grid.reverse();
  const column = (i) => grid.map((row) => row.at(i)).join('');
  const inner = grid.slice(1, -1).map((row) => row.slice(1, -1));
  const [w, h] = [inner[0].length, inner.length];
  const doors = { n: middle(grid[0], '+'), e: middle(column(-1), '+'), s: middle(grid.at(-1), '+'), w: middle(column(0), '+') };
  const marks = {};
  inner.forEach((row, y) =>
    [...row].forEach((sign, x) => {
      if (!'.#~'.includes(sign)) (marks[sign] ||= []).push([x + 0.5, y + 0.5]);
    }),
  );
  return {
    ...room,
    w,
    h,
    doors,
    marks,
    exit: middle(grid[0], '='),
    cells: inner.map((row) => [...row].map((sign) => CELL[sign] ?? 1)),
    /** The point this far inside the door of a side. */
    doorPoint(side, deep) {
      if (side === 'n') return [doors.n, deep];
      if (side === 's') return [doors.s, h - deep];
      return side === 'w' ? [deep, doors.w] : [w - deep, doors.e];
    },
  };
}
