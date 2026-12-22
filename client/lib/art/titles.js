// Title lettering, 480x200. Every game's name is made of its own stuff.
import { INK, C, part, die, P, fill, line, eye, drop, mouth, svg } from './parts.js';
import { setWord, drawWord, drawSeat, glyph } from './letters.js';
import { CAP } from './doodads.js';
let uid = 0;
const at = (x, y, s, rot, body) => `<g transform="translate(${x} ${y})rotate(${rot})scale(${s})">${body}</g>`;

function clapback() {
  const a = 'M8 10L258 4L262 38L284 50L266 62L272 100L258 91L244 102L229 92L215 103L200 93L186 104L171 94L157 105L142 95L128 106L113 96L98 107L84 97L69 108L54 98L40 109L25 99L12 108Z';
  const b = 'M206 88L468 80L474 186L460 177L445 188L431 178L416 189L402 179L387 190L372 180L358 191L343 181L329 192L314 182L300 193L285 183L270 194L256 184L241 195L227 185L212 194L211 158L188 144L209 130Z';
  const w1 = setWord('CLAP', 137, 52, 54, 6, (i) => ({ rot: [-6, 3, -4, 3][i], dy: [3, 0, -1, -3][i] })), w2 = setWord('BACK', 340, 132, 54, 4, (i) => ({ rot: [4, -3, 4, -5][i], dy: [2, 0, 1, -2][i] }));
  return die(P(a) + P(b), 18) + part(a, '#fff', line('M20 92L262 85', 4, '#C3CDE8'), 6.5) + drawWord(w1, () => C.tomato, { die: 0, sw: 0 })
    + part(b, '#FFE98A', line('M224 175L464 168', 4, '#E2BC4A'), 6.5) + drawWord(w2, () => INK, { die: 0, sw: 0 });
}
function fullOfIt() {
  const w = setWord('FULL', 226, 66, 104, 11, (i) => ({ rot: [-6, 4, -3, 5][i], dy: [4, -3, 3, -4][i] }));
  const s = 'M150 128L464 114Q474 128 464 140Q456 152 468 172L158 192Q146 178 156 162Q164 148 150 128Z';
  const w2 = setWord('OFIT', 308, 153, 46, 5, (i) => ({ dx: i > 1 ? 14 : -12, rot: -3, dy: [4, 2, -2, -3][i] }));
  return drawWord(w, () => '#F2B24C', { sw: 7, die: 7, over: (i, q) => { const id = 'jdf' + ++uid; return `<clipPath id="${id}">${drawSeat(q, { sw: 0 })}</clipPath><path clip-path="url(#${id})" d="M${q.x - 70} ${q.y + 16}Q${q.x - 20} ${q.y + 6} ${q.x + 70} ${q.y + 24}V200H${q.x - 70}Z" fill="#D98A22"/>`; } })
    + `<g fill="#F2B24C" stroke="${INK}" stroke-width="5">${die(P('M58 150L78 142L84 158L66 166Z') + P('M100 172L114 166L118 180L104 184Z') + P('M24 142L34 140L34 152L24 152Z'), 16)}<path d="M58 150L78 142L84 158L66 166Z"/><path d="M100 172L114 166L118 180L104 184Z"/><path d="M24 142L34 140L34 152L24 152Z"/></g>`
    + die(P(s), 18) + part(s, '#fff', fill('M154 176L468 156L468 172L158 192Q152 186 154 176Z', '#C3CDE8'), 6.5) + drawWord(w2, () => C.tomato, { die: 0, sw: 0 });
}
function uglyArt() {
  const s = 'M12 20L462 8L472 184L18 194Z';
  const L = [['M36 50C30 112 42 142 68 140C94 138 94 96 90 48', C.tomato], ['M166 68C150 40 110 48 108 92C106 138 142 152 168 130L170 100L142 102', C.cobalt], ['M190 46L196 136L236 128', C.purple], ['M236 38L262 82M294 34L262 82L264 136', '#2FA36B'], ['M288 172L320 78L352 170M300 140L346 136', C.tomato], ['M366 172L364 84C402 68 412 114 370 124L412 168', '#F08A00'], ['M398 90L450 81M424 86L430 166', C.cobalt]];
  return die(P(s), 18) + part(s, '#fff', fill('M472 184L18 194L17 184L471 172Z', '#C3CDE8'), 6.5) + L.map((l) => line(l[0], 22, l[1]) ).join('')
    + '<circle cx="55" cy="66" r="7" fill="none" stroke="#1B1436" stroke-width="4"/><circle cx="74" cy="64" r="8" fill="none" stroke="#1B1436" stroke-width="4"/>' + line('M57 68h.1M73 67h.1', 6) + line('M432 28a13 13 0 1 0 .1 0M432 18v-3M447 27l3 -3M453 43h4M414 27l-4 -4M411 43l-5 1M448 58l3 3', 5, '#F0A800')
    + line('M34 166Q56 154 76 168T124 164T170 168T216 160T262 170', 9, C.mint) + die('<circle cx="240" cy="16" r="18"/>', 14) + eye(240, 16, 18, 70, { w: 5.5 });
}
const NOTE = 'M-46 -44L44 -46L47 26L26 47L-47 45Z';
function wrongMemo() {
  const put = (ch, x, y, r, s, odd) => at(x, y, s, r, die(P(NOTE), 17) + part(NOTE, odd ? C.pink : C.mustard, fill('M47 26L26 47L25 25Z', odd ? '#D9528A' : '#E8971A') + line('M47 26L25 25L26 47', 4.5), 7)
    + (odd ? eye(-15, -6, 21, 60, { w: 5.5, k: .3 }) + eye(19, -8, 17, 120, { w: 5.5, k: .3 }) + mouth(2, 27, 12, 'shock', null, 4.5).replace(/ry="[\d.]+"/, 'ry="9"') : glyph(ch, -2, -3, 60, { sw: 0, fill: INK, wide: ch === 'M' || ch === 'W' ? .86 : 1 })) + (odd ? drop(-40, -52, 6) + drop(44, -34, 5) : ''));
  return 'WRNG'.split('').map((c, i) => put(c, [55, 142, 316, 403][i], [54, 58, 54, 60][i], [-6, 4, -4, 6][i], .92)).join('') + put('O', 229, 52, 3, .92)
    + 'MEM'.split('').map((c, i) => put(c, [98, 187, 276][i], [146, 143, 147][i], [5, -5, 3][i], .92)).join('') + put('O', 370, 143, -7, 1.05, true);
}
const LEVEL = ['#5FD3A6', '#5FD3A6', '#A6DE5A', '#A6DE5A', '#FFC02E', '#FFC02E', '#FF8A2E', '#FF8A2E', '#F04A2A', '#F04A2A', '#F04A2A'];
function deadBattery() {
  const draw = (seats, off) => drawWord(seats, () => '#6C6A85', { sw: 6, die: 6, over: (i, q) => {
    const k = i + off, id = 'jdb' + ++uid, full = [1, .92, .82, .74, .66, .56, .46, .36, .26, .16, 0][k], top = q.y + q.h / 2 - q.h * full;
    return full ? `<clipPath id="${id}">${drawSeat(q, { sw: 0 })}</clipPath><path clip-path="url(#${id})" d="M${q.x - 70} ${top + 3}Q${q.x - 20} ${top - 5} ${q.x} ${top}T${q.x + 70} ${top - 2}V210H${q.x - 70}Z" fill="${LEVEL[k]}"/>` : ''; } });
  const bolt = 'M8 -50L-26 6L-6 4L-14 46L26 -14L4 -10L22 -48Z';
  return draw(setWord('DEAD', 206, 58, 92, 9, (i) => ({ rot: [-3, 2, -2, 3][i] })), 0) + at(428, 56, 1, 16, die(P(bolt), 16) + part(bolt, C.mustard, fill('M4 -10L26 -14L-14 46L-2 4Z', '#E8971A'), 6.5))
    + draw(setWord('BATTERY', 230, 151, 61, 7, (i) => ({ rot: [2, -2, 1, 3, 5, 10, 58][i], dy: [0, 0, 0, 0, 0, 3, 8][i], dx: [0, 0, 0, 0, 0, 2, 8][i] })), 4);
}
function readTheRoom() {
  const put = (ch, x, y, s, r, c, e) => at(x, y, s, r, `<g transform="translate(-50 -50)">${die(P(CAP), 18)}${part(CAP, C.steel, '', 5.5)}</g>` + (e != null ? eye(0, 0, 33, e, { w: 6, k: .5 }) : `<circle r="34" fill="${c}" stroke="#1B1436" stroke-width="5"/>` + glyph(ch, 0, 0, 43, { sw: 4.5, wide: ch === 'M' ? .86 : 1 })));
  const col = [C.tomato, C.mustard, C.sky, C.mint, C.cobalt, C.tomato, C.mustard];
  return 'READTHE'.split('').map((c, i) => put(c, [38, 104, 170, 236, 312, 376, 440][i], [46, 40, 47, 41, 48, 41, 46][i], .72, [-8, 6, -4, 9, -7, 4, -6][i], col[i])).join('')
    + put('R', 98, 142, 1.02, -7, C.purple) + put('O', 194, 145, 1.02, 0, C.mint, 40) + put('O', 290, 142, 1.02, 0, C.mustard, 130) + put('M', 386, 144, 1.02, 7, C.tomato);
}
const T = { clapback, 'full-of-it': fullOfIt, 'ugly-art': uglyArt, 'wrong-memo': wrongMemo, 'dead-battery': deadBattery, 'read-the-room': readTheRoom };
const esc = (s) => s.replace(/[^\w ]/g, '');
function plain(id) {
  const t = esc(String(id).replace(/-/g, ' ')).replace(/\b\w/g, (m) => m.toUpperCase()), size = Math.min(110, 640 / Math.max(t.length, 1));
  return `<text x="240" y="${100 + size * .36}" text-anchor="middle" font-family="'Bowlby One','Arial Black',sans-serif" font-size="${size}" fill="#fff" stroke="${INK}" stroke-width="13" paint-order="stroke">${t}</text>`;
}
export function titleSvg(id) { return svg(480, 200, Object.prototype.hasOwnProperty.call(T, id) ? T[id]() : plain(id), 'style="--t:5.9s;--p:-1.7s"'); }
