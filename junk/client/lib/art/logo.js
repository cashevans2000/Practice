// The wordmark: a drawer pulled open so far that the word JUNK stands up out of it.
import { INK, C, part, die, P, fill, line, eye, svg } from './parts.js';
import { setWord, drawSeat } from './letters.js';
import { doodadBody } from './doodads.js';
let uid = 0;
const at = (x, y, s, rot, body, cls) => `<g transform="translate(${x} ${y})rotate(${rot})scale(${s})">${cls ? `<g class="${cls}">${body}</g>` : body}</g>`;
const junk = (name, x, y, s, rot) => at(x, y, s, rot, `<g transform="translate(-50 -50)">${doodadBody(name)}</g>`);

const PENCIL = 'M-12 -50Q-12 -60 0 -60Q12 -60 12 -50L13 70L-13 70Z';
const pencil = die(P(PENCIL), 19) + part(PENCIL, C.mint, fill('M4 -36L12 -36L13 70L4 70Z', '#3FA984') + part('M-12 -50Q-12 -60 0 -60Q12 -60 12 -50L12 -42L-12 -42Z', C.pink, '', 6) + part('M-13 -42L13 -42L13 -30L-13 -30Z', C.steel, '', 6), 7);
const SPORK = 'M-26 -20L-27 -52Q-22 -59 -15 -53L-12 -36Q-9 -32 -6 -36L-5 -56Q0 -62 6 -56L7 -36Q10 -32 13 -36L16 -53Q22 -59 28 -52L27 -20Q26 0 11 10L14 70L-13 70L-9 10Q-25 0 -26 -20Z';
const spork = die(P(SPORK), 19) + part(SPORK, '#fff', fill('M22 -56L28 -52L27 -20Q26 0 11 10L14 70L2 70L2 10Q22 -4 22 -56Z', '#C3CDE8'), 7);
const COIL = 'M-14 66L16 58L-15 44L17 34L-15 20L17 10L-14 -4L16 -14L-6 -26L2 -40';
const spring = line(COIL, 27, '#fff') + '<circle cx="2" cy="-58" r="33" fill="#fff"/>' + line(COIL, 14.5) + line(COIL, 5, C.steel) + eye(2, -58, 26, 200, { w: 7.5 });

const TOOTHKEY = 'M-9 70L-9 -58L9 -60L10 -52L30 -53L31 -40L20 -39L21 -31L32 -31L31 -18L10 -17L9 70Z';
const key = die(P(TOOTHKEY), 19) + part(TOOTHKEY, C.sky, fill('M1 -59L9 -60L10 -52L30 -53L31 -44L10 -43L11 -23L31 -23L31 -18L10 -17L9 70L1 70Z', '#2F8CCB'), 7);
const FRONT = 'M26 222L494 214L503 334L18 342Z', IN = 'M27 222L60 156L462 150L493 215Z', HOLE = 'M40 222L72 178L450 173L480 215Z', PULL = 'M210 326L314 324Q314 360 262 361Q212 361 210 326Z';

export function logoSvg() {
  const seats = setWord('JUNK', 266, 160, 124, 10, (i) => ({ wide: [.8, .94, .8, .82][i], rot: [-9, 4, -5, 8][i], dy: [4, 6, -3, 3][i] }));
  const u = seats[1], e1 = [u.x - 31, u.y - 66, 28], e2 = [u.x + 36, u.y - 62, 24];
  // White edges sit behind the drawer, so its dark inside shows between the letters.
  const edges = seats.map((q, i) => `<g class="lg-pop lg-${i}">${drawSeat(q, { fill: '#fff', stroke: '#fff', sw: 15.5 })}${i === 1 ? `<g fill="#fff"><circle cx="${e1[0]}" cy="${e1[1]}" r="${e1[2] + 11}"/><circle cx="${e2[0]}" cy="${e2[1]}" r="${e2[2] + 11}"/></g>` : ''}</g>`).join('');
  const letters = seats.map((q, i) => {
    const id = 'jdl' + ++uid;
    let s = drawSeat(q, { fill: C.mustard, sw: 8.5 }) + `<clipPath id="${id}">${drawSeat(q, { sw: 0 })}</clipPath><path clip-path="url(#${id})" d="M${q.x - 80} ${q.y + 26}Q${q.x} ${q.y + 12} ${q.x + 80} ${q.y + 28}V250H${q.x - 80}Z" fill="#E8971A"/>`;
    // The U is a face: one googly eye on each arm.
    if (i === 1) s += eye(e2[0], e2[1], e2[2], 150, { w: 8 }) + eye(e1[0], e1[1], e1[2], 50, { w: 8 });
    return `<g class="lg-pop lg-${i}">${s}</g>`;
  });
  const word = setWord('DRAWER', 261, 270, 63, 6, (i) => ({ rot: [-3, 2, -2, 2, -3, 3][i], dy: [3, 1, 2, -1, 0, -2][i] }));
  return svg(520, 372, die(P(FRONT) + P(IN) + P(PULL), 24)
    + `<g class="lg-pop lg-4">` + at(86, 84, .92, -17, key) + at(183, 72, .95, -5, spork) + at(330, 74, .98, 11, pencil) + junk('ticket', 474, 74, .74, 30) + junk('paperclip', 268, 66, .62, 14) + '</g>'
    + at(412, 78, .98, 6, spring, 'lg-boing')
    + edges + part(IN, C.tomato, fill(HOLE, INK), 8.5)
    + letters[0] + letters[3] + letters[2] + letters[1]
    + junk('button', 52, 206, .5, 0) + junk('coin', 389, 206, .46, 12) + junk('screw', 214, 206, .5, 40)
    + part(FRONT, C.tomato, fill('M18 326L502 318L503 334L18 342Z', '#BC2C12') + line('M42 236L481 228L488 306', 4.5, '#FF8160'), 8.5)
    + word.map((q) => drawSeat(q, { fill: '#fff', sw: 6 })).join('')
    + part(PULL, C.steel, fill('M212 334L314 332Q310 360 262 361Q218 361 212 334Z', C.steelD), 8.5));
}
