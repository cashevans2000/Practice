// Loose junk, 100x100 each.
import { INK, C, part, die, P, fill, line, eye, svg } from './parts.js';
/** A bent wire: white edge, ink, then color on top. */
const wire = (d, c, w = 7) => line(d, w + 17, '#fff') + line(d, w + 9) + line(d, w, c);
const cap = 'M50 9' + Array.from({ length: 15 }, (_, i) => { const a = (i + 1) * 24 * Math.PI / 180, m = (i + .5) * 24 * Math.PI / 180; const f = (v) => Math.round(v * 10) / 10; return `Q${f(50 + Math.sin(m) * 47)} ${f(50 - Math.cos(m) * 47)} ${f(50 + Math.sin(a) * 41)} ${f(50 - Math.cos(a) * 41)}`; }).join('') + 'Z';
export const CAP = cap;

const D = {
  paperclip: () => wire('M36 30L36 70Q36 86 51 86Q67 86 67 69L67 28Q67 13 54 13Q42 13 42 27L42 64Q43 73 51 73Q58 72 58 63L58 36', C.sky, 5),
  coin: () => { const o = 'M50 9C74 8 92 26 91 50C91 75 74 92 50 91C25 92 9 74 9 50C8 26 26 9 50 9Z'; return die(P(o)) + part(o, C.mustard, fill('M84 28C97 60 74 92 46 91C28 90 16 80 11 66C36 92 84 78 84 28Z', '#E8971A') + line('M50 20C66 20 80 32 80 50C80 67 67 80 50 80C33 80 20 67 20 50C20 33 34 20 50 20Z', 3.5)) + line('M41 40L49 35L49 64M40 65L59 64', 6); },
  rubberband: () => wire('M24 30C36 10 60 20 58 40C57 56 80 48 84 64C88 82 66 90 54 80C42 70 44 60 30 62C10 64 14 44 24 30Z', C.tomato, 8),
  button: () => { const o = 'M50 9C75 8 92 27 91 51C90 75 73 92 49 91C25 91 8 74 9 49C10 26 26 9 50 9Z'; return die(P(o)) + part(o, C.pink, fill('M86 34C96 64 74 93 46 91C28 90 16 81 11 66C38 90 80 80 86 34Z', '#D9528A') + line('M50 22C66 22 78 34 78 50C78 66 66 78 50 78C34 78 22 66 22 50C22 34 34 22 50 22Z', 3.5)) + `<g fill="${INK}"><circle cx="41" cy="41" r="5.500"/><circle cx="60" cy="42" r="5.500"/><circle cx="40" cy="59" r="5.500"/><circle cx="59" cy="60" r="5.500"/></g>` + line('M41 41L59 60M60 42L40 59', 5, C.white); },
  safetypin: () => wire('M50 24L20 70C12 84 26 94 34 84C40 76 30 68 24 76M34 84L78 42', C.steel, 5) + die(P('M42 12Q56 2 74 12Q92 24 88 44Q84 52 74 48L46 28Q38 20 42 12Z')) + part('M42 12Q56 2 74 12Q92 24 88 44Q84 52 74 48L46 28Q38 20 42 12Z', C.mint, fill('M84 22Q90 34 88 44Q84 52 74 48L60 38Q80 42 84 22Z', '#3FA984')),
  gum: () => { const o = 'M16 58C8 40 22 30 34 34C36 14 60 12 64 28C80 20 96 36 86 52C98 66 82 84 68 76C58 92 38 88 36 76C22 82 10 72 16 58Z'; return die(P(o)) + part(o, '#FF9CC4', fill('M86 52C98 66 82 84 68 76C58 92 38 88 36 76C22 82 10 72 15 60C30 74 72 74 86 52Z', '#E8649A')) + line('M36 46Q44 38 52 45M58 56Q66 50 72 54', 4) + line('M30 44L31 43', 5, '#fff'); },
  ticket: () => { const o = 'M10 34L78 20L81 33Q73 38 77 46Q80 52 86 51L90 65L22 80L19 67Q27 63 24 55Q21 48 13 48Z'; return die(P(o)) + part(o, C.mustard, fill('M86 51L90 65L22 80L19 67Z', '#E8971A') + '<path d="M64 24L74 67" stroke="#1B1436" stroke-width="3.500" stroke-dasharray="5 7"/>') + line('M44 37L48 45L57 44L51 51L56 59L47 56L41 63L40 54L32 50L41 47Z', 3.5) ; },
  thumbtack: () => wire('M46 56L36 90', C.steel, 3) + die(P('M34 12L74 22Q80 26 76 32L68 34L64 52Q76 58 72 68L24 56Q26 46 38 45L42 28L34 22Q30 16 34 12Z')) + part('M34 12L74 22Q80 26 76 32L68 34L64 52Q76 58 72 68L24 56Q26 46 38 45L42 28L34 22Q30 16 34 12Z', C.tomato, fill('M60 26L68 34L64 52Q76 58 72 68L52 63L58 50Z', '#BC2C12')),
  googly: () => die('<circle cx="50" cy="50" r="38"/>') + eye(50, 50, 38, 60, { w: 6, k: .52 }),
  bottlecap: () => die(P(cap)) + part(cap, C.cobalt, '<circle cx="50" cy="50" r="28" fill="#fff" stroke="#1B1436" stroke-width="4"/>') + fill('M50 30L56 44L71 45L59 54L63 69L50 60L37 69L41 54L29 45L44 44Z', C.tomato),
  screw: () => { const o = 'M16 26C22 12 40 6 50 14Q56 20 50 26L47 32L52 37L50 44L58 46L57 53L65 55L64 62L72 65L71 72L78 74L88 92L70 84L68 77L61 78L59 70L52 71L50 63L43 63L42 55L36 55L33 48L27 50Q14 46 16 26Z'; return die(P(o)) + part(o, C.steel, fill('M50 26L47 32L52 37L50 44L58 46L57 53L65 55L64 62L72 65L71 72L78 74L88 92Z', C.steelD)) + line('M24 34L40 18M36 49L48 33M43 58L54 42M51 66L62 51M59 74L69 60', 4); },
  candle: () => { const o = 'M38 40L62 40L60 92Q50 96 40 92Z', f = 'M50 6C62 18 62 32 50 33C38 32 40 18 50 6Z'; return die(P(o) + P(f)) + line('M50 40L50 28', 4) + part(f, C.mustard, fill('M50 18C55 24 55 31 50 32C45 31 45 25 50 18Z', C.tomato), 4.5) + part(o, C.mint, line('M39 58L61 46M39 74L61 62M41 89L60 78', 6, '#fff')); },
};
const ALIAS = { 'googly eye': 'googly', googlyeye: 'googly', eye: 'googly', cap: 'bottlecap', birthdaycandle: 'candle', 'birthday candle': 'candle', pin: 'safetypin', tack: 'thumbtack' };
export const DOODADS = Object.keys(D);
export const doodadBody = (name) => (D[name] || D[ALIAS[name]] || D.button)();
export const doodadSvg = (name) => svg(100, 100, doodadBody(name));
