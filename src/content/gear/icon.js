// Pictures of gear: the outline tells the place on the body, the dark mark inside tells the piece. Same rules as ui/icons.js.
const BODY = {
  cloak: '<path d="M12 2h8l3 6 6 21-6-2-3 3h-8l-3-3-6 2L9 8z"/><path class="t" d="M16 2h4l3 6 6 21-6-2-3 3h-4z"/>',
  pack: '<path d="M11 6V1h10v5h-3.500V4h-3v2z"/><path d="M5 6h22v24H5z"/><path class="t" d="M5 6h22v6H5z"/>',
  boots: '<path d="M8 2h12v14l10 6v8H8z"/><path class="t" d="M8 2h12v5H8z"/>',
  charm:
    '<path d="M10 0h12v3.500l-3 3h-6l-3-3z"/><path class="t" d="M16 5a13 13 0 1 1 0 26 13 13 0 0 1 0-26z"/><path d="M16 8.500a9.500 9.500 0 1 1 0 19 9.500 9.500 0 0 1 0-19z"/>',
};
export const gearIcon = (place, mark) => `${BODY[place]}<path class="d" d="${mark}"/>`;
