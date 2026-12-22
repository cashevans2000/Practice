// Box art, 200x200. The frame is drawn first, the hero can lean out over it.
import { INK, C, part, die, P, fill, line, eye, mouth, drop, svg } from './parts.js';
import { glyph } from './letters.js';
import { CAP } from './doodads.js';
import { faceBody } from './faces.js';

const FRAME = 'M13 14Q100 8 187 12Q193 100 188 187Q100 193 12 189Q7 100 13 14Z';
const frame = (color, deco = '') => die(P(FRAME), 16) + `<path d="${FRAME}" fill="${color}"/>` + deco + line(FRAME, 7);
const at = (x, y, s, rot, body) => `<g transform="translate(${x} ${y})rotate(${rot})scale(${s})">${body}</g>`;

// ---- Clapback: two order slips on a kitchen ticket rail, yelling. Drawn facing right; the other is mirrored.
const slip = (paper, shade, jaw, brow, pupil, tongue) => {
  const d = `M4 0L76 2${jaw}L79 134L70 123L61 135L52 124L43 136L34 124L25 136L16 124L6 134Z`;
  return die(P(d) + '<circle cx="56" cy="32" r="18"/>', 17) + part(d, paper, fill('M4 0L15 0L18 126L16 124L6 134Z', shade) + line('M13 15L28 15M24 104L66 106M24 116L50 117', 4, '#8E8398'), 6.5)
    + tongue + eye(54, 32, 17, pupil, { w: 6 }) + line(brow, 7.5);
};
const clapback = (c) => frame(c, [0, 1, 2, 3, 4, 5, 6].map((i) => fill(`M${10 + i * 26} ${i % 2 ? 160 : 174}h26v14h-26Z`, '#fff')).join('') + fill('M10 152H190V160H10Z', INK))
  + part('M3 22L197 17L197 33L3 38Z', C.steel, fill('M3 31L197 26L197 33L3 38Z', C.steelD), 6.5)
  + `<g transform="translate(15 34)rotate(-5)scale(.9)">${slip('#fff', '#C3CDE8', 'L80 52L38 66L80 96', 'M34 8L74 20', 15, part('M52 76Q62 66 74 74Q80 80 72 88Z', C.pink, '', 5))}</g>`
  + `<g transform="translate(186 27)rotate(6)scale(-.9 .9)">${slip('#FFE98A', '#E2BC4A', 'L80 58L52 70L80 82', 'M36 16L72 4', 60, '')}</g>`
  + line('M100 54L100 46', 6, '#fff');
// ---- Full of It: a folded fortune cookie in 3/4 view. The near end curls in front of the far end; the lie hangs out of the gap.
const FAR = 'M104 66C140 52 180 82 181 120C182 150 168 172 146 188C144 168 132 142 104 120Z';
const HOLLOW = 'M100 104L112 186Q128 164 146 186L142 116Z';
const NEAR = 'M119 61C80 46 13 72 12 126C12 164 58 188 114 191C122 191 124 186 119 180C100 160 96 140 103 120C109 102 124 90 119 61Z';
const TELL = 'M90 108L196 124L191 156L86 142Z';
const finger = (d) => line(d, 25) + line(d, 13, '#fff');
const HAND = 'M-20 12Q-22 -1 -6 -2L12 -2Q25 0 24 15Q24 36 4 38Q-19 37 -20 12Z';
const full = (c) => frame(c)
  + at(162, 42, .92, 10, line('M-6 8Q-2 -14 12 -34M10 8Q4 -14 -10 -34', 37, '#fff') + die(P(HAND), 18) + line('M2 30L-6 66', 37, '#fff') + line('M2 30L-6 66', 25) + line('M2 30L-6 66', 13, C.tomato) + finger('M-6 8Q-2 -14 12 -34') + finger('M10 8Q4 -14 -10 -34') + part(HAND, '#fff', fill('M18 2Q25 6 24 15Q24 36 4 38Q-6 38 -13 32Q18 32 18 2Z', '#C3CDE8'), 6) + line('M-19 14Q-6 22 6 12', 5.5))
  + '<g transform="translate(10 5)scale(.91)">' + die(P(FAR) + P(HOLLOW) + P(NEAR) + P(TELL), 17)
  + part(HOLLOW, '#7A3F10', '', 6.5) + part(FAR, '#F2B24C', fill('M172 92C186 120 180 164 146 188C145 178 142 168 136 158C158 146 172 122 172 92Z', '#D98A22'), 6.5) + fill('M106 98C124 104 138 130 141 172L122 172Z', '#7A3F10') + line('M108 98C126 104 138 132 143 178', 8)
  + part(TELL, '#fff', fill('M90 132L193 146L191 156L86 142Z', '#C3CDE8'), 6) + ['T', 'R', 'U', 'E'].map((l, i) => glyph(l, 123 + i * 18, 127 + i * 2.700, 19, { sw: 0, fill: C.tomato, rot: 9 })).join('')
  + part(NEAR, '#F2B24C', fill('M14 112C24 152 70 172 112 170L119 180C124 186 122 191 114 191C58 188 12 164 12 126Z', '#D98A22') + line('M92 156C82 140 85 122 93 110', 5, '#FFD98F'), 6.5)
  + eye(126, 76, 16, 30, { w: 5.5 }) + eye(89, 77, 21, 330, { w: 5.5 }) + '</g>';

// ---- Ugly Art: a terrible drawing, and a fridge magnet that could not be prouder.
const ugly = (c) => frame(c, fill('M10 150Q100 153 190 149L188 156Q100 160 10 157Z', INK) + line('M10 154L190 153', 6))
  + part('M168 40Q180 38 180 48L180 112Q179 122 169 120Q165 80 168 40Z', C.steel, '', 5.5)
  + `<g transform="rotate(-4 90 110)">${die(P('M28 50L148 46L152 172L30 176Z'), 16)}${part('M28 50L148 46L152 172L142 164L132 173L30 176Z', '#fff', fill('M152 172L142 164L132 173Z', '#C3CDE8'), 6)}`
  + line('M34 158Q50 146 66 158T98 156T132 158', 8, '#4FBF4A') + line('M118 66m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M118 50v-1M136 66h3M130 54l3 -3M130 79l3 3M106 53l-3 -3', 6, C.mustard)
  + line('M46 104C50 90 98 88 106 100C114 114 104 128 80 128C56 128 42 120 46 104ZM54 126L50 152M66 128L66 153M90 128L94 152M100 124L108 150M104 102L120 86M120 86C112 74 138 72 138 86C138 98 122 98 120 86', 7, C.purple)
  + line('M46 106Q30 98 34 86M112 80L108 72M124 76L124 68', 6, C.tomato) + line('M126 84h.1M132 84h.1M124 91Q130 95 134 90', 5) + '</g>'
  + at(88, 40, .74, 5, `<g transform="translate(-50 -50)">${faceBody('magnet', 'happy')}</g>`);

// ---- Wrong Memo: everyone is calm except the one in the middle.
const NOTE = 'M-34 -33L33 -35L35 20L20 35L-35 34Z';
const note = (x, y, rot, s, paper, shade, body) => at(x, y, s, rot, die(P(NOTE), 15) + part(NOTE, paper, fill('M35 20L20 35L18 19Z', shade) + line('M35 20L18 19L20 35', 4), 6) + body);
const calm = (a1, a2) => eye(-13, -6, 11, a1, { w: 5 }) + eye(14, -7, 9.5, a2, { w: 5 }) + line('M-8 17Q2 21 11 15', 5);
const memo = (c) => frame(c)
  + note(46, 46, -7, .88, C.mustard, '#E8971A', calm(35, 45)) + note(155, 46, 6, .86, C.mustard, '#E8971A', calm(130, 140)) + note(45, 155, 5, .86, C.mustard, '#E8971A', calm(-45, -35)) + note(156, 155, -5, .88, C.mustard, '#E8971A', calm(215, 225))
  + note(100, 101, 4, 1.22, C.pink, '#D9528A', eye(-14, -8, 14, 120, { w: 4.5, k: .32 }) + eye(15, -9, 12, 60, { w: 4.5, k: .32 }) + mouth(1, 18, 13, 'teeth', null, 4) + drop(-29, -34, 5, '#9FE0FF', 3.5) + drop(33, -22, 4.5, '#9FE0FF', 3.5) + drop(-31, 6, 3.5, '#9FE0FF', 3.5));

// ---- Dead Battery: fainting, one last spark.
const BOLT = 'M8 -50L-26 6L-6 4L-14 46L26 -14L4 -10L22 -48Z';
const CELL = 'M-34 -44Q0 -54 34 -44Q38 -36 35 -28C33 4 38 30 34 58Q0 70 -33 60C-30 30 -36 2 -35 -28Q-38 -36 -34 -44Z';
const arm = (d) => line(d, 27, '#fff') + line(d, 15) + line(d, 5, C.mint);
const battery = (c) => frame(c, fill('M10 158Q100 150 190 160L188 187Q100 193 12 189Z', C.cobalt) + line('M10 158Q100 150 190 160', 6) + fill('M40 172Q100 160 160 172Q100 184 40 172Z', INK))
  + at(154, 48, 1.05, 24, die(P(BOLT), 17) + part(BOLT, C.mustard, fill('M4 -10L26 -14L-14 46L-2 4Z', '#E8971A'), 6)) + line('M118 24L112 14M184 88L194 94M126 78L120 86', 6, C.mustard)
  + `<g transform="translate(84 108)rotate(-31)">` + arm('M30 6Q58 20 50 52') + line('M-32 30Q-68 6 -24 -17', 27, '#fff')
  + die(P(CELL) + P('M-15 -46L-14 -62Q0 -67 14 -62L15 -46Z'), 17) + part('M-15 -46L-14 -62Q0 -67 14 -62L15 -46Z', C.steel, '', 6)
  + part(CELL, C.mint, fill('M20 -30L35 -28C33 4 38 30 34 58Q18 65 4 65C22 40 16 0 20 -30Z', '#3FA984') + part('M-34 -44Q0 -54 34 -44Q38 -36 35 -28Q0 -16 -35 -28Q-38 -36 -34 -44Z', C.tomato, '', 5.5), 6.5) + line('M-7 -34L7 -34M0 -41L0 -27', 5, '#fff')
  + eye(18, 6, 13, 0, { mood: 'sad', lid: '#3FA984', w: 5, side: 1 }) + eye(-9, 6, 16, 0, { mood: 'sad', lid: '#3FA984', w: 5.5, side: -1 }) + mouth(4, 36, 11, 'shock', null, 5) + line('M-32 30Q-68 6 -24 -17', 15) + line('M-32 30Q-68 6 -24 -17', 5, C.mint) + '</g>';

// ---- Read the Room: caps in a jar, and somebody watching from inside.
const cap = (x, y, rot, c, d) => at(x, y, .46, rot, `<g transform="translate(-50 -50)">${part(CAP, C.steel, `<circle cx="50" cy="50" r="31" fill="${c}" stroke="#1B1436" stroke-width="7"/>`, 9)}</g>`);
const JAR = 'M54 68Q34 76 34 94L36 166Q38 182 56 182L146 181Q164 180 165 165L166 92Q165 75 146 67Z';
const room = (c) => frame(c) + die(P(JAR) + P('M58 36L142 28L146 68L54 68Z') + '<path transform="rotate(-8 100 32)" d="M46 16Q100 10 154 16L157 40Q100 47 43 40Z"/>', 17)
  + `<path d="${JAR}" fill="#CDEBFF"/>` + fill('M36 116L164 112L165 165Q164 180 146 181L56 182Q38 182 36 166Z', INK)
  + cap(63, 104, 10, C.mustard) + cap(137, 101, 20, C.tomato) + cap(100, 97, 4, C.cobalt) + cap(56, 131, 40, C.tomato) + cap(145, 130, 0, C.mint) + cap(62, 160, 14, C.mint) + cap(102, 162, 30, C.tomato) + cap(140, 160, 7, C.mustard)
  + eye(87, 129, 15, 20, { w: 5 }) + eye(114, 128, 13, 50, { w: 5 }) + line(JAR, 7) + line('M46 92L46 118M47 132L47 138', 6.5, '#fff')
  + part('M58 36L142 28L146 68Q100 74 54 68Z', INK) + eye(84, 58, 16, 320, { w: 5 }) + eye(114, 56, 13.5, 350, { w: 5 })
  + `<g transform="rotate(-8 100 32)">${part('M46 16Q100 10 154 16L157 40Q100 47 43 40Z', C.mint, fill('M44 32Q100 38 156 32L157 40Q100 47 43 40Z', '#3FA984') + line('M60 18L59 36M76 17L76 37M92 16L92 38M108 16L108 38M124 17L124 37M140 18L141 36', 4), 6.5)}</g>`;
const dflt = (c) => frame(c) + at(100, 104, 1.5, -6, die(P('M-44 -34L44 -36L42 34L-42 36Z'), 13) + part('M-44 -34L44 -36L42 34L-42 36Z', C.mustard, fill('M-42 18L43 16L42 34L-42 36Z', '#E8971A'), 5) + eye(16, -8, 13, 200) + eye(-14, -6, 16, 60) + mouth(2, 22, 9, 'smirk'));

export const COLORS = { clapback: C.tomato, 'full-of-it': C.mustard, 'ugly-art': C.mint, 'wrong-memo': C.sky, 'dead-battery': C.night, 'read-the-room': C.pink };
export const SCENES = { clapback, 'full-of-it': full, 'ugly-art': ugly, 'wrong-memo': memo, 'dead-battery': battery, 'read-the-room': room };
export function gameSvg(id) { const has = Object.prototype.hasOwnProperty.call(SCENES, id); return svg(200, 200, (has ? SCENES[id] : dflt)(COLORS[has ? id : ''] || C.cobalt), 'style="--t:6.3s;--p:-2.2s"'); }
