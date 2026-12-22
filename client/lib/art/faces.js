// The 12 players. Each is drawn on 100x100. parts: [path, fill, shade markup]. eyes: [x, y, r, pupil angle].
import { INK, C, part, die, P, O, fill, line, eye, mouth, drop, svg } from './parts.js';

const lumps = (pts) => pts.map((p, i) => { if (!i) return 'M' + p.join(' '); const q = pts[i - 1], r = Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) * .72 * 10) / 10; return `A${r} ${r} 0 0 1 ${p.join(' ')}`; }).join('');
const PICKLE = lumps([[51, 7], [66, 8], [75, 19], [72, 32], [63, 42], [62, 54], [69, 64], [78, 74], [75, 88], [62, 95], [46, 92], [32, 84], [22, 70], [18, 54], [21, 38], [29, 23], [39, 12], [51, 7]]) + 'Z';

function bill(m) {
  const top = m === 'sad' ? 'M50 44C56 36 70 33 81 37C90 40 97 48 94 53C88 52 80 49 68 50C58 51 48 51 50 44Z' : 'M49 40C58 35 70 34 82 36C92 37 97 41 95 46C90 51 78 53 66 52C55 51 47 47 49 40Z';
  const jaw = m === 'shock' ? 'M54 44C52 72 88 74 89 44Z' : 'M54 45C57 64 83 64 90 44Z';
  return (m === 'happy' || m === 'shock' ? part(jaw, INK, fill(m === 'shock' ? 'M60 62Q71 53 82 61Q72 71 60 62Z' : 'M62 56Q72 50 82 54Q72 63 62 56Z', C.pink), 4.5) : '') + part(top, '#F4682C', '', 4.5) + (m === 'happy' || m === 'shock' || m === 'sad' ? '' : line('M56 44C66 47 80 46 89 43', 3.5));
}
const HOLE = { rest: 'M42 40Q57 41 57 57Q56 72 42 72Q27 71 27 56Q28 40 42 40Z', happy: 'M23 51Q42 46 61 49Q61 74 42 75Q23 75 23 51Z', sad: 'M25 70Q25 48 42 48Q58 48 59 69Q43 59 25 70Z', shock: 'M42 43Q56 44 56 60Q55 78 42 78Q28 77 28 60Q28 44 42 43Z', asleep: 'M33 58Q42 54 51 58Q51 67 42 67Q33 67 33 58Z' };
function hole(m) {
  const d = HOLE[m] || HOLE.rest;
  return line(d, 19) + line(d, 10, C.wood) + fill(d, INK) + (m === 'happy' ? fill('M30 66Q42 56 55 65Q50 73 42 73Q34 73 30 66Z', C.pink) : '');
}
const threads = (y) => line(`M33 ${y}L67 ${y - 2.5}`, 3.5);

const FACES = {
  duck: {
    t: 5.3, lid: '#F09A1A', eyes: [[47, 27, 13.5, 60], [71, 25, 11, 150]],
    parts: [['M7 41C15 51 28 54 39 51C34 46 31 40 31 32C31 17 42 6 58 6C74 6 86 17 86 32C86 38 84 43 80 48C87 52 91 58 91 67C91 84 74 92 51 92C29 92 14 86 9 71C6 61 4 50 7 41Z', '#FFC02E', fill('M9 70C26 84 70 84 91 64C92 84 74 92 51 92C29 92 14 86 9 70Z', '#F09A1A')]],
    over: part('M24 63C33 57 49 58 57 62C57 73 49 80 39 79C31 78 25 72 24 63Z', '#FFD768', '', 4), face: bill,
  },
  battery: {
    t: 7.1, rot: 9, lid: '#3FA984', eyes: [[37, 47, 14.5, 100], [64, 49, 11.5, 65]], mouth: [48, 69, 9.5, 'tongue'],
    parts: [['M38 14L39 4Q49 1 60 4L61 14Z', C.steel], ['M24 16Q49 8 74 15Q77 22 75 32C73 50 77 70 74 91Q49 100 25 92C27 74 21 52 23 33Q22 23 24 16Z', '#5FD3A6', fill('M64 28L75 32C73 50 77 70 74 91Q66 94 56 95C68 74 60 50 64 28Z', '#3FA984') + part('M24 16Q49 8 74 15Q77 22 75 31Q49 39 23 32Q22 23 24 16Z', '#FFC02E', '', 4.5)],
      ['M66 88C72 80 82 84 88 78C94 76 98 82 94 87C98 93 90 98 80 97C70 99 60 96 66 88Z', '#C9F04E']],
    over: line('M44 22L55 22M49.500 17L49.500 28', 4),
  },
  key: {
    t: 6.2, rot: 16, lid: '#2F8CCB', eyes: [[33, 34, 14, 40], [66, 35, 12, 110]], mouth: [50, 54, 7.5, 'smirk'],
    parts: [['M37 19C34 8 41 1 50 1C59 1 66 8 63 19C76 14 89 23 89 36C89 49 74 58 58 54L58 72L74 71L75 80L66 81L66 86L77 86L76 97L57 97L56 101L43 101L42 54C26 58 11 49 11 36C11 23 24 14 37 19Z', '#5AB8F5', fill('M12 42C23 50 39 50 51 56C62 50 78 50 88 42C85 54 72 58 58 54L58 72L74 71L75 80L66 81L66 86L77 86L76 97L57 97L56 101L51 101L50 58L42 54C27 58 14 53 12 42Z', '#2F8CCB') + fill('M50 6A6 6 0 1 0 50.1 6Z', INK)]],
  },
  spork: {
    t: 5.8, rot: -14, lid: '#C3CDE8', eyes: [[37, 35, 13.5, 110], [62, 34, 11.5, 30]], mouth: [50, 52, 7.5, 'gap'],
    parts: [['M19 32L20 5Q26 -1 33 5L35 14Q38 18 41 14L43 3Q50 -3 57 3L59 14Q62 18 65 14L67 5Q74 -1 80 5L81 32C81 48 70 57 59 61C56 64 57 68 58 72L63 97Q50 103 37 97L42 72C43 68 44 64 41 61C30 57 19 48 19 32Z', '#fff', fill('M75 6L80 5L81 32C81 48 70 57 59 61C56 64 57 68 58 72L63 97Q57 100 51 100C54 84 48 70 51 61C68 54 78 40 75 6Z', '#C3CDE8') + line('M50 76L50 89', 3.5, '#AEB6D3')]],
  },
  die: {
    t: 6.7, lid: '#BC2C12', eyes: [[30, 54, 14, 75], [54, 56, 11, 130]], mouth: [40, 77, 8, 'default'],
    parts: [['M13 34L35 11Q38 8 42 8L86 6Q91 6 91 12L93 58Q93 62 90 65L72 87Q69 90 65 90L22 94Q16 94 15 88L11 40Q11 36 13 34Z', '#F04A2A', fill('M13 35L38 9L89 7L66 33Z', '#FF8160') + fill('M66 33L89 7L93 60L70 88Z', '#BC2C12') + line('M13 36L62 32Q66 32 67 36L70 87M66 32L89 8', 4.5)]],
    over: '<g fill="#fff"><ellipse cx="51" cy="20.500" rx="8" ry="4.500"/><ellipse cx="76" cy="60" rx="3.500" ry="6" transform="rotate(12 76 60)"/><ellipse cx="85" cy="33" rx="3.500" ry="6" transform="rotate(12 85 33)"/></g>',
  },
  sock: {
    t: 5.1, lid: '#D9528A', eyes: [[34, 41, 13.5, 20], [59, 39, 11.5, 100]], mouth: [46, 60, 8, 'smile'],
    parts: [['M22 20L65 20C63 36 63 50 67 57C73 63 85 63 92 71C98 81 92 93 79 94C60 96 42 95 32 87C21 78 22 66 22 55Z', '#FF7FB0', fill('M22 66C35 65 46 73 43 92C30 89 20 81 22 66Z', C.purple) + fill('M77 62C91 65 98 76 94 84C91 92 85 94 74 94C81 83 82 72 77 62Z', C.purple) + line('M22 66C35 65 46 73 43 92M77 62C82 72 81 83 74 94', 4) + line('M56 70L62 88', 5, '#FFD0E2')],
      ['M19 6Q42 0 68 5L69 22Q43 28 19 23Z', '#FFC02E', line('M31 5L31 23M44 4L44 24M57 5L57 23', 3.5)]],
  },
  tape: {
    t: 6.4, lid: '#8B5FCF', eyes: [[27, 34, 13.5, 130], [56, 31, 11.5, 60]], face: hole,
    parts: [['M46 12C60 3 78 -1 97 3L93 9L99 14L93 19L98 25L92 31C82 24 72 22 60 24Z', '#E9DAFF'], ['M42 12L58 10C80 10 93 30 93 52C93 76 78 93 57 93L42 93Z', '#E9DAFF', fill('M92 62C90 80 76 93 57 93L42 93L60 80Z', '#BFA0EE')],
      ['M43 12C66 12 79 30 79 52C79 76 64 93 42 93C19 93 5 75 5 52C5 29 20 12 43 12Z', '#C08DFF', fill('M78 44C84 72 62 95 38 93C20 91 9 80 6 64C20 86 68 88 78 44Z', '#8B5FCF')]],
  },
  cork: {
    t: 7.6, lid: '#A9682F', eyes: [[36, 56, 14, 20], [64, 55, 12, 165]], mouth: [50, 75, 8.5, 'wavy'], extra: '<path d="M50 14V40" stroke-width="22"/>',
    parts: [['M20 5Q50 -1 80 6Q86 13 80 21Q50 17 21 21Q14 13 20 5Z', C.cobalt], ['M20 40L15 88Q49 101 85 88L80 40Q50 29 20 40Z', '#D9965B', fill('M21 40Q50 30 79 40Q50 51 21 40Z', '#F0BE8A') + fill('M71 43L80 40L85 88Q72 93 58 95Q74 74 71 43Z', '#A9682F') + fill('M16 83Q49 95 84 83L85 88Q49 101 15 88Z', '#8E2F6B') + line('M21 41Q50 52 79 41', 3.5)]],
    over: line('M50 18V24C62 25 60 33 50 32C41 33 42 38 50 40', 10) + line('M50 18V24C62 25 60 33 50 32C41 33 42 38 50 40', 4, C.steel) + '<g fill="#8A5122"><circle cx="26" cy="76" r="2.200"/><circle cx="74" cy="74" r="2.200"/><circle cx="50" cy="60" r="2"/><circle cx="31" cy="82" r="1.600"/></g>',
  },
  magnet: {
    t: 5.6, rot: -7, lid: '#B01E36', eyes: [[33, 61, 14.5, 330], [66, 60, 12, 200]], mouth: [50, 78, 10, 'teeth'],
    parts: [['M8 12L35 10L37 42C38 50 44 53 50 53C57 53 62 49 62 42L62 9L90 10L92 48C93 74 75 92 50 92C25 92 8 74 8 49Z', '#E8384F', fill('M78 10L90 10L92 48C93 74 75 92 50 92C30 92 17 82 11 66C40 90 84 86 78 10Z', '#B01E36') + part('M8 12L35 10L36 27L8 29Z', C.steel, '', 4.5) + part('M62 9L90 10L91 27L62 26Z', C.steel, '', 4.5)]],
  },
  bulb: {
    t: 6.9, lid: '#E2BC4A', eyes: [[35, 41, 14, 95], [64, 39, 11.5, 45]], mouth: [50, 62, 9, 'wavy'],
    parts: [['M33 76L67 74L66 90Q62 97 56 97L44 97Q37 97 35 91Z', C.steel, threads(83.5) + threads(90)], ['M50 5C26 5 12 21 12 40C12 53 21 60 27 68C30 72 31 75 31 79L69 77C69 74 70 71 73 67C80 59 88 52 88 39C88 20 73 5 50 5Z', '#FFE98A', fill('M52 5C74 6 88 21 88 39C82 38 83 27 74 26C66 26 68 14 60 15C54 15 56 8 52 5Z', '#8E8398') + fill('M88 44C86 54 79 60 73 67C70 71 69 74 69 77L58 78C60 66 80 62 88 44Z', '#E2BC4A')]],
    over: line('M43 77L41 66M57 77L59 65', 3) + line('M20 26L27 25L25 18L32 14', 3.5),
  },
  pickle: {
    t: 6.0, lid: '#578A22', eyes: [[37, 37, 14, 200], [61, 31, 11.5, 70]], mouth: [38, 60, 8, 'smirk'],
    parts: [['M57 9L56 2L66 1L68 10Z', '#578A22'], [PICKLE, '#7FB83A', fill('M22 68C34 84 56 84 78 76L75 88L62 95L46 92L32 84Z', '#578A22')]],
    over: line('M29 52L28 50M53 50L54 53M57 68L60 70M45 77L48 79M66 82L67 84M28 69L30 72', 4.5, '#C2E070'),
  },
  remote: {
    t: 7.3, rot: 11, lid: '#4A4864', eyes: [[36, 29, 14.5, 150], [66, 27, 12, 80]], mouth: [51, 47, 7, 'flat'],
    parts: [['M40 8Q50 -2 60 7Z', C.tomato], ['M29 8Q50 4 71 7L75 44Q71 57 74 70L71 93Q50 98 29 94L26 70Q29 57 26 45Z', '#6C6A85', fill('M66 7L71 7L75 44Q71 57 74 70L71 93Q60 96 48 96C66 80 60 50 66 7Z', '#4A4864')]],
    over: `<g stroke="${INK}" stroke-width="3.500"><circle cx="50" cy="66" r="8.500" fill="#fff"/><circle cx="37" cy="84" r="4.500" fill="${C.tomato}"/><circle cx="50" cy="85" r="4.500" fill="${C.mustard}"/><circle cx="63" cy="84" r="4.500" fill="${C.mint}"/></g>` + fill('M48 62L54 66L48 70Z', INK),
  },
};

const memo = {};
/** Just the drawing on 100x100, to place inside another picture. */
export function faceBody(id, mood) {
  const f = FACES[id] || FACES.duck;
  const eyeR = mood === 'shock' ? 1.18 : 1;
  let s = die(f.parts.map((p) => P(p[0])).join('') + (f.extra || '') + f.eyes.map((e) => O(e[0], e[1], e[2] * eyeR)).join(''));
  s += f.parts.map((p) => part(p[0], p[1], p[2])).join('') + (f.over || '');
  s += f.face ? f.face(mood) : mouth(f.mouth[0], f.mouth[1], f.mouth[2], f.mouth[3], mood);
  // The farther eye goes first so the big one overlaps it.
  s += eye(f.eyes[1][0], f.eyes[1][1], f.eyes[1][2], f.eyes[1][3], { mood, lid: f.lid, side: 1 }) + eye(f.eyes[0][0], f.eyes[0][1], f.eyes[0][2], f.eyes[0][3], { mood, lid: f.lid, side: -1 });
  if (mood === 'sad') s += drop(f.eyes[0][0] - 8, f.eyes[0][1] + f.eyes[0][2] - 2, 5);
  if (f.rot) s = `<g transform="rotate(${f.rot} 50 50)">${s}</g>`;
  if (mood === 'asleep') s += `<g class="zz">${line('M78 6H92L79 20H93', 11, '#fff')}${line('M78 6H92L79 20H93', 5)}</g>`;
  return s;
}
export function faceSvg(id, mood) {
  const key = id + (mood || ''), t = (FACES[id] || FACES.duck).t;
  return memo[key] || (memo[key] = svg(100, 100, faceBody(id, mood), `style="--t:${t}s;--p:-${(t * .37).toFixed(1)}s"`));
}
