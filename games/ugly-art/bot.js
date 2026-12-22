import { PROMPTS } from './content.js';
import { LO, HI, simplify } from './ink.js';

// ---------- a wobbly little artist ----------
export function doodle(rand) {
  const out = [];
  const R = (a, b) => a + rand(Math.max(1, Math.round(b - a + 1)));
  const fix = (n) => Math.max(LO, Math.min(HI, Math.round(n)));
  const put = (pts, c, s) => { const p = simplify(pts, 1.5, 40).map(fix); if (p.length) out.push([c, s].concat(p)); };
  const shake = () => (rand(100) - 50) / 12;
  const line = (x1, y1, x2, y2, c = 0, s = 1) => { const d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.ceil(d / 22)), p = [], bow = (rand(100) - 50) / 900 * d; for (let i = 0; i <= n; i++) { const t = i / n, b = Math.sin(t * Math.PI) * bow; p.push(x1 + (x2 - x1) * t + shake() - (y2 - y1) / (d || 1) * b, y1 + (y2 - y1) * t + shake() + (x2 - x1) / (d || 1) * b); } put(p, c, s); };
  const oval = (x, y, rx, ry, c = 0, s = 1, from = rand(628) / 100, turn = 6.6) => { const p = [], n = Math.max(8, Math.ceil((rx + ry) / 7)), g = 1 + (rand(9) - 4) / 100; for (let i = 0; i <= n; i++) { const a = from + turn * i / n, k = 1 + (g - 1) * i / n; p.push(x + Math.cos(a) * rx * k + shake(), y + Math.sin(a) * ry * k + shake()); } put(p, c, s); };
  const dot = (x, y, c = 0, s = 1) => put([x, y], c, s);
  const scribble = (x, y, w, h, c = 1, s = 2) => { const p = [], n = Math.max(3, Math.ceil(h / 38)); for (let i = 0; i <= n; i++) { const yy = y + h * i / n; for (let j = 0; j <= 4; j++) p.push(x + (i % 2 ? 1 - j / 4 : j / 4) * w + shake(), yy + j * 3 + shake()); } put(p, c, s); };
  const eyes = (x, y, r) => { [-1, 1].forEach((k) => { if (rand(3)) { oval(x + k * r * 0.4, y, r * 0.17, r * 0.2, 0, 0); } dot(x + k * r * 0.4 + rand(9) - 4, y + rand(9) - 4, 0, 1); }); };
  const mouth = (x, y, r) => { const m = rand(4); if (m === 0) oval(x, y - r * 0.15, r * 0.45, r * 0.3, 0, 1, 0.3, 2.5); else if (m === 1) oval(x, y + r * 0.3, r * 0.4, r * 0.25, 0, 1, 3.5, 2.4); else if (m === 2) oval(x, y + r * 0.05, r * 0.16, r * 0.2, 0, 1); else line(x - r * 0.4, y, x + r * 0.4, y + 8, 0, 1); };
  const hat = (x, y, r) => { line(x - r, y, x + r, y, 1, 1); line(x - r * 0.5, y, x - r * 0.45, y - r * 0.8, 1, 1); line(x - r * 0.45, y - r * 0.8, x + r * 0.5, y - r * 0.8, 1, 1); line(x + r * 0.5, y - r * 0.8, x + r * 0.5, y, 1, 1); scribble(x - r * 0.4, y - r * 0.7, r * 0.8, r * 0.6, 1, 1); };

  const face = (x, y, r) => { oval(x, y, r, r * 1.05); eyes(x, y - r * 0.15, r); mouth(x, y + r * 0.45, r); if (rand(2)) hat(x, y - r * 0.9, r * 0.8); else for (let i = 0; i < 7; i++) line(x - r * 0.7 + i * r * 0.23, y - r * 0.8, x - r * 0.9 + i * r * 0.3 + rand(20), y - r * 1.25 - rand(30), 1, 1); };
  const person = (x, y, h) => { const r = h * 0.17; face(x, y + r, r); line(x, y + r * 2, x, y + h * 0.68); line(x, y + h * 0.45, x - h * 0.24, y + h * (0.3 + rand(30) / 100)); line(x, y + h * 0.45, x + h * 0.24, y + h * (0.3 + rand(30) / 100)); line(x, y + h * 0.68, x - h * 0.16, y + h); line(x, y + h * 0.68, x + h * 0.16, y + h); };
  const beast = (x, y, w) => { const h = w * 0.5; if (rand(2)) scribble(x - w * 0.36, y - h * 0.3, w * 0.7, h * 0.65); oval(x, y, w * 0.5, h * 0.5); const s = rand(2) ? 1 : -1, hx = x + s * w * 0.52, hy = y - h * 0.55, r = w * 0.2; oval(hx, hy, r, r * 0.9); eyes(hx, hy - 8, r); mouth(hx, hy + r * 0.4, r); [-1, 1].forEach((k) => { line(hx + k * r * 0.75, hy - r * 0.6, hx + k * r * 0.7, hy - r * 1.5); line(hx + k * r * 0.7, hy - r * 1.5, hx + k * r * 0.2, hy - r * 0.85); }); for (let i = 0; i < 4; i++) { const lx = x - w * 0.36 + i * w * 0.23; line(lx, y + h * 0.4, lx + rand(16) - 8, y + h * 1.05); } oval(x - s * w * 0.6, y - h * 0.1, w * 0.12, h * 0.3, 0, 1, 0, 4); };
  const fish = (x, y, w) => { scribble(x - w * 0.3, y - w * 0.13, w * 0.6, w * 0.26, 1, 2); oval(x, y, w * 0.5, w * 0.26); line(x + w * 0.46, y, x + w * 0.75, y - w * 0.22); line(x + w * 0.75, y - w * 0.22, x + w * 0.72, y + w * 0.2); line(x + w * 0.72, y + w * 0.2, x + w * 0.46, y); oval(x - w * 0.28, y - w * 0.07, w * 0.06, w * 0.06, 0, 0); dot(x - w * 0.28, y - w * 0.07); mouth(x - w * 0.36, y + w * 0.08, w * 0.12); for (let i = 0; i < 3; i++) oval(x - w * 0.65 - i * 20, y - w * 0.2 - i * 55, 12 + i * 5, 12 + i * 5, 1, 0); };
  const house = (x, y, w) => { const h = w * 0.8; line(x, y, x, y + h); line(x, y + h, x + w, y + h); line(x + w, y + h, x + w, y); line(x - 25, y, x + w + 25, y); line(x - 25, y, x + w / 2, y - w * 0.5, 1, 2); line(x + w / 2, y - w * 0.5, x + w + 25, y, 1, 2); line(x + w * 0.4, y + h, x + w * 0.4, y + h * 0.5); line(x + w * 0.4, y + h * 0.5, x + w * 0.62, y + h * 0.5); line(x + w * 0.62, y + h * 0.5, x + w * 0.62, y + h); oval(x + w * 0.2, y + h * 0.3, w * 0.09, w * 0.09); if (rand(2)) { eyes(x + w * 0.5, y + h * 0.25, w * 0.4); } };
  const sun = (x, y, r) => { oval(x, y, r, r, 1, 1); for (let i = 0; i < 9; i++) { const a = i * 0.7; line(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3, x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 1.75, 1, 1); } if (rand(2)) { eyes(x, y, r); mouth(x, y + r * 0.5, r); } };
  const tree = (x, y, h) => { line(x - 22, y, x - 18, y - h * 0.5); line(x + 22, y, x + 18, y - h * 0.5); for (let i = 0; i < 4; i++) oval(x + [-70, 60, 0, 10][i], y - h * [0.6, 0.62, 0.85, 0.6][i], 85, 75, 1, 1); };
  const car = (x, y, w) => { scribble(x - w * 0.42, y - w * 0.17, w * 0.84, w * 0.16); line(x - w * 0.5, y, x + w * 0.5, y); line(x + w * 0.5, y, x + w * 0.48, y - w * 0.2); line(x + w * 0.48, y - w * 0.2, x + w * 0.25, y - w * 0.22); oval(x, y - w * 0.2, w * 0.27, w * 0.24, 0, 1, 3.14, 3.14); line(x - w * 0.27, y - w * 0.2, x - w * 0.5, y - w * 0.18); line(x - w * 0.5, y - w * 0.18, x - w * 0.5, y); [-1, 1].forEach((k) => { oval(x + k * w * 0.28, y + 8, w * 0.1, w * 0.1, 0, 2); }); face(x, y - w * 0.27, w * 0.08); };
  const ghost = (x, y, h) => { const p = []; const w = h * 0.36; for (let i = 0; i <= 16; i++) { const a = Math.PI + Math.PI * i / 16; p.push(x + Math.cos(a) * w + shake(), y + w + Math.sin(a) * w + shake()); } for (let i = 0; i <= 12; i++) p.push(x + w - i * w / 6, y + h - (i % 2 ? 45 : 0) + shake()); p.push(x - w, y + w); put(p, 0, 1); eyes(x, y + w, w); mouth(x, y + w * 1.5, w); };

  const cast = [() => face(R(380, 620), R(440, 580), R(200, 290)), () => person(R(300, 700), R(120, 200), R(620, 740)), () => beast(R(420, 580), R(500, 600), R(440, 560)), () => fish(R(400, 500), R(380, 600), R(440, 600)), () => house(R(180, 330), R(400, 470), R(380, 480)), () => car(R(440, 560), R(650, 740), R(600, 780)), () => ghost(R(380, 620), R(150, 220), R(560, 680)),
    () => { person(R(220, 300), R(280, 330), 560); beast(R(660, 720), R(660, 700), 320); }, () => { house(120, 520, 300); person(720, 330, 520); }];
  cast[rand(cast.length)]();
  if (rand(2)) sun(rand(2) ? 150 : 850, 150, R(55, 85));
  if (rand(3) === 0) tree(rand(2) ? 120 : 880, 880, R(300, 460));
  if (rand(2)) line(20, 900, 980, 890 + rand(20), 1, 1);
  if (rand(3) === 0) for (let i = 0; i < 6; i++) line(80 + i * 160, 60 + rand(80), 60 + i * 160, 130 + rand(80), 1, 0);
  if (rand(6) === 0) scribble(R(250, 500), R(300, 600), 220, 90, 2, 1);
  return out;
}

const A = ['a sad', 'my uncle\'s', 'the last', 'a very wet', 'an angry', 'grandma\'s', 'a suspicious', 'the king of', 'a small', 'too much'];
const B = ['potato', 'horse', 'lamp', 'birthday', 'dentist', 'cloud', 'sandwich', 'goose', 'weekend', 'wizard', 'bathtub', 'robot'];
const C = ['', '', ' on fire', ' in love', ' at the beach', ' who needs a nap', ' going to school', ' with a secret', ' running late', ' and his lawyer'];
const LONG = ['wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', 'the day my neighbor lost all of his bees'];
const lie = (rand) => (rand(25) === 0 ? LONG[rand(2)] : (A[rand(A.length)] + ' ' + B[rand(B.length)] + C[rand(C.length)]).slice(0, 40));

export default function bot(v, { phase, rand }) {
  if (v.done) return null;
  if (phase === 'draw') {
    if (rand(14) === 0) return { done: true, strokes: [] };
    const s = doodle(rand);
    if (rand(12) === 0) return { strokes: s }; // forgets to hand it in; the draft must count
    return [{ strokes: s.slice(0, Math.ceil(s.length / 2)) }, { done: true, strokes: s }];
  }
  if (phase === 'title') return [{ text: lie(rand) }, { text: lie(rand) }, { text: lie(rand) }];
  if (phase === 'guess') { const ok = v.options.map((_, i) => i).filter((i) => i !== v.own); return { pick: ok[rand(ok.length)] }; }
  if (phase === 'vote') { const ok = v.wall.map((_, i) => i).filter((i) => !v.wall[i].mine); return ok.length ? { pick: ok[rand(ok.length)] } : null; }
  return null;
}

export function crowdBot(v, { phase, rand }) {
  if (v.done) return null;
  if (phase === 'guess') return { pick: rand(v.options.length) };
  if (phase === 'vote') return { pick: rand(v.wall.length) };
  return null;
}

const REAL = new Set(PROMPTS.map((p) => p.title));
/** Does the TV know something it should not? */
export function check(v, phase) {
  if (phase === 'draw' || phase === 'pens' || phase === 'title') {
    const bad = JSON.stringify(v).match(/"[^"]*"/g).map((s) => s.slice(1, -1)).find((s) => REAL.has(s));
    if (bad) return `real title "${bad}" is on the TV in ${phase}`;
    if (phase !== 'title' && JSON.stringify(v).indexOf('strokes') >= 0) return 'drawings are on the TV before they are hung up';
    if (v.options) return 'titles are on the TV while people still write';
  }
  if (phase === 'guess') {
    if (!v.options.every((o) => typeof o === 'string')) return 'an option carries more than its text';
    if (!v.options.some((o) => REAL.has(o))) return 'the real title is missing from the options';
    const extra = Object.keys(v).filter((k) => ['round', 'rounds', 'piece', 'number', 'total', 'ids', 'doneIds', 'options'].indexOf(k) < 0).concat(Object.keys(v.piece).filter((k) => ['by', 'pair', 'strokes', 'blank'].indexOf(k) < 0));
    if (extra.length) return 'unexpected fields while guessing: ' + extra.join(', ');
  }
  if (phase === 'reveal' && v.now.k !== 'real' && JSON.stringify(v).match(/"[^"]*"/g).some((s) => REAL.has(s.slice(1, -1)))) return 'the real title is in the view before its step';
  return null;
}
