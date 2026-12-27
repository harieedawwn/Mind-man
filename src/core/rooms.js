// Which room the hero is in, and what entering one means.
export function followRoom(g) {
  const p = g.p;
  const room = g.level.roomAt(p.x, p.y, 1.2);
  if (room >= 0 && room !== g.room) {
    g.room = room;
    g.checkpoint = room;
  }
  if (room < 0 && g.room >= 0 && g.level.roomAt(p.x, p.y) < 0) g.room = -1;
}
