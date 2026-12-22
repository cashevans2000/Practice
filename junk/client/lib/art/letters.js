// Sets words from glyph outlines so every letter can be moved, turned, and painted on its own.
import { GLYPHS } from './glyphs.js';
import { INK } from './parts.js';
const n = (v) => Math.round(v * 100) / 100;
/** One letter centered at x,y with cap height h. attrs is SVG for fill/stroke. sw is outline width in outer units. */
export function glyph(ch, x, y, h, { rot = 0, wide = 1, fill = '#fff', stroke = INK, sw = 6, attrs = '' } = {}) {
  const g = GLYPHS[ch], s = h / 100;
  return `<path d="${g[1]}" transform="translate(${n(x)} ${n(y)})rotate(${rot})scale(${n(s * wide)} ${n(s)})translate(${n(-g[0] / 2)} -50)" fill="${fill}" stroke="${stroke}" stroke-width="${n(sw * 2 / s)}" paint-order="stroke" ${attrs}/>`;
}
/** Positions for a word centered on x. tweak(i, ch) may return { dx, dy, rot, h, wide }. */
export function setWord(word, x, y, h, gap = 0, tweak = () => ({})) {
  const seat = word.split('').map((ch, i) => Object.assign({ ch, h, dx: 0, dy: 0, rot: 0, wide: 1 }, tweak(i, ch)));
  const wOf = (s) => GLYPHS[s.ch][0] * s.h / 100 * s.wide;
  let at = x - (seat.reduce((a, s) => a + wOf(s), 0) + gap * (word.length - 1)) / 2;
  seat.forEach((s) => { s.x = at + wOf(s) / 2 + s.dx; s.y = y + s.dy; at += wOf(s) + gap; });
  return seat;
}
export const drawSeat = (s, o) => glyph(s.ch, s.x, s.y, s.h, Object.assign({ rot: s.rot, wide: s.wide }, o));
/** Whole word: white die-cut layer (die > 0), then ink outline and fill. paint(i, seat) returns the fill color. */
export function drawWord(seats, paint, { sw = 6, die = 6, over } = {}) {
  let s = '';
  if (die) s += seats.map((q) => drawSeat(q, { fill: '#fff', stroke: '#fff', sw: sw + die })).join('');
  return s + seats.map((q, i) => drawSeat(q, { fill: paint(i, q), sw }) + (over ? over(i, q) : '')).join('');
}
