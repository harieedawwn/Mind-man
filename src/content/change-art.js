// The picture of a change: that of its tool, set in a brass ring with one, two or three studs. Used by the page and by the medal in the room.

/** icon: the tool's picture (100 x 100). n: which of its three changes, from 1. */
export function changeArt(icon, n) {
  const studs = Array.from({ length: n }, (_, i) => {
    const x = 50 + (i - (n - 1) / 2) * 17;
    const at = `cx="${x}" cy="${91 - Math.abs(x - 50) * 0.12}"`;
    return `<circle ${at} r="7.5" fill="#0b0e13"/><circle ${at} r="5" fill="#fff0b0"/>`;
  }).join('');
  return `<g class="art"><circle cx="50" cy="50" r="50" fill="#0b0e13"/><circle cx="50" cy="50" r="47" fill="#c79a4a"/>
<path d="M50 3a47 47 0 0 1 0 94z" fill="#8a5b22"/><path d="M13 21A47 47 0 0 1 72 8L68 16A38 38 0 0 0 20 27z" fill="#ffe9ae"/>
<circle cx="50" cy="50" r="38" fill="#0b0e13"/><g transform="translate(15 15) scale(.7)">${icon}</g>${studs}</g>`;
}
