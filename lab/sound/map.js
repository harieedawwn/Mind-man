// The recorded job from above in plain shapes. The sound is the point.
const WIDTH = 26; // metres across
const SAYS = { windup: 'lấy đà', commit: 'khoá hướng', strike: 'ra đòn', spot: 'thấy mình', lose: 'mất dấu', break: 'dính đòn mượn' };
const HOT = { lock: '#ffa36b', commit: '#ff5a2e', fire: '#ff5a2e' };

export function drawMap(cv, job, t, names) {
  const c = cv.getContext('2d');
  const w = Math.round(cv.clientWidth * Math.min(3, devicePixelRatio || 1));
  if (cv.width !== w) Object.assign(cv, { width: w, height: Math.round(w * 0.58) });
  const [hx, hy, slow, guards, seals, loot] = job.frames[Math.min(job.frames.length - 1, Math.floor(t / job.every))];
  const u = cv.width / WIDTH;
  const box = (x, y, a, b, color) => {
    c.fillStyle = color;
    c.fillRect(x - a / 2, y - b / 2, a, b);
  };
  const dot = (x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#19161f';
  c.fillRect(0, 0, cv.width, cv.height);
  c.setTransform(u, 0, 0, u, cv.width / 2 - hx * u, cv.height / 2 - hy * u);
  const floor = slow ? '#1d2b35' : '#2b2734';
  for (const [x, y, a, b] of job.rooms) box(x + a / 2, y + b / 2, a, b, floor);
  for (const [x, y, axis] of job.doors) box(x, y, axis === 'x' ? 3 : 2.4, axis === 'x' ? 2.4 : 3, floor);
  for (const [x, y, r] of job.posts) dot(x, y, r, '#6d6580');
  for (const [x, y] of seals) box(x, y, 1.1, 1.1, '#ff5a2e');
  for (const [x, y] of loot) box(x, y, 0.9, 0.7, '#ffc94d');
  c.textAlign = 'center';
  c.font = '600 0.85px Barlow,sans-serif';
  for (const [type, x, y, ang, st] of guards) {
    dot(x, y, 0.78, HOT[st] || '#b3abbd');
    dot(x, y, 0.58, '#0d0b11');
    dot(x + Math.cos(ang) * 0.6, y + Math.sin(ang) * 0.6, 0.2, '#f1ecdf');
    c.fillStyle = '#b3abbd';
    c.fillText(names[job.types[type]][0] + (st === 'down' ? ' (choáng)' : ''), x, y - 1.05);
  }
  dot(hx, hy, 0.45, '#1fa39a');
  const told = job.events.filter((e) => SAYS[e.k] && e.t <= t && e.t > t - 0.7).at(-1);
  if (!told) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.textAlign = 'left';
  c.font = `600 ${cv.width * 0.042}px Barlow,sans-serif`;
  c.fillStyle = '#f1ecdf';
  c.fillText(`${names[told.type][0]} ${SAYS[told.k]}`, cv.width * 0.025, cv.height * 0.95);
}
