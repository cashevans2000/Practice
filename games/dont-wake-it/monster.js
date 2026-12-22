// The gremlins' awful babies. A number goes in, a baby nobody has ever seen comes out, the same one on the TV and on the phone.
const INK = '#2A1410', NS = 'http://www.w3.org/2000/svg';
const rng = (seed) => { let s = (seed * 7919 + 13) >>> 0 || 1; const f = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) / 16777216; }; f(); f(); return f; };
const r1 = (n) => Math.round(n * 10) / 10;
// skin, darker, lighter
const SKINS = [['#F59AB5', '#CF5F84', '#FFD0DC'], ['#C3D34A', '#8C9C1F', '#E8F09A'], ['#8FC7E8', '#4F8FBC', '#CDEBFB'], ['#F2B84B', '#C07F1A', '#FFE0A0'], ['#A98BE0', '#6F50B0', '#D8C7FA'], ['#6FCBA0', '#368F68', '#BDEFD6'], ['#E8A27C', '#B4663C', '#FFD3B8'], ['#D9D2C0', '#A0967C', '#FBF6E8'], ['#E07AC8', '#A3418C', '#FFBDEC'], ['#7FA6A0', '#4A716B', '#BCDAD5']];
const SHAPES = [
  { rx: 58, ry: 74, e: 1, taper: 0.16, tip: 0 }, { rx: 74, ry: 58, e: 0.86, taper: 0.1, tip: 0 }, { rx: 60, ry: 72, e: 1, taper: 0.4, tip: 0 }, { rx: 66, ry: 62, e: 0.6, taper: 0.04, tip: 0 },
  { rx: 60, ry: 66, e: 1, taper: 0.2, tip: 0.28 }, { rx: 46, ry: 84, e: 0.8, taper: 0.06, tip: 0 }, { rx: 68, ry: 64, e: 0.95, taper: -0.14, tip: 0 },
];
const TOPS = ['hair', 'tuft', 'shell', 'antlers', 'bonnet', 'nightcap', 'curlers', 'fin', 'tentacle', 'bow'];
const EYES = [[[0, 0, 27]], [[-23, 0, 20], [24, 4, 13]], [[-26, 5, 15], [2, -12, 18], [29, 7, 12]], [[-30, 6, 11], [-9, -9, 15], [16, -12, 10], [33, 6, 13], [6, 14, 8]], [[-34, 8, 8], [-22, -9, 10], [-4, -17, 9], [15, -13, 11], [31, -1, 9], [-8, 6, 12], [14, 10, 8]], [[-19, -4, 17], [19, -4, 17]], 'stalks'];

const FIRST = ['Gary', 'Kevin', 'Linda', 'Steve', 'Doug', 'Brenda', 'Keith', 'Barb', 'Nigel', 'Denise', 'Phil', 'Trevor', 'Janet', 'Craig', 'Gladys', 'Norm', 'Debbie', 'Clive', 'Ron', 'Maureen'];
const NAMES = [(f) => 'Wet ' + f, (f) => 'Moist ' + f, (f) => f + ' Two', (f) => 'Big ' + f, (f) => 'Not ' + f, (f) => 'Half ' + f, (f) => 'Loose ' + f, (f) => 'Old ' + f, (f) => 'Sticky ' + f, (f) => 'Baby ' + f, (f) => 'Crusty ' + f, (f) => f + ' Again', (f) => 'Extra ' + f, (f) => 'Sir ' + f, (f) => 'Lumpy ' + f, (f) => 'Warm ' + f, (f) => f + ' Junior', (f) => 'Bald ' + f, (f) => 'Spare ' + f, (f) => 'Cousin ' + f];
/** n babies: different names, bodies, eyes and skins inside one game. */
export function litter(n) {
  const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const range = (k) => mix(Array.from({ length: k }, (_, i) => i)), f = mix(FIRST.slice()), t = mix(NAMES.slice()), sk = range(SKINS.length), sh = range(SHAPES.length), ey = range(EYES.length), to = range(TOPS.length), out = [];
  for (let i = 0; i < n; i++) out.push({ name: t[i](f[i]), dna: [Math.floor(Math.random() * 1e6), sk[i], sh[i % sh.length], ey[(i + (i >= ey.length ? 3 : 0)) % ey.length], to[i]] });
  return out;
}
function outline(s, R, cx, cy) {
  const N = 26, p = [], a3 = R() * 6.3, a5 = R() * 6.3, k3 = 0.02 + R() * 0.05, k5 = 0.01 + R() * 0.03;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), pw = (v) => (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), s.e), w = 1 + k3 * Math.sin(a * 3 + a3) + k5 * Math.sin(a * 5 + a5);
    const up = n < 0 ? -n : 0; p.push([cx + s.rx * pw(c) * (1 + s.taper * n) * w * (1 - s.tip * up * 0.8), cy + s.ry * pw(n) * w - s.tip * s.ry * Math.pow(up, 7)]);
  }
  let d = ''; for (let i = 0; i < N; i++) { const a = p[i], b = p[(i + 1) % N], mx = r1((a[0] + b[0]) / 2), my = r1((a[1] + b[1]) / 2); d += i ? `Q${r1(a[0])} ${r1(a[1])} ${mx} ${my}` : `M${mx} ${my}`; }
  return { d: d + `Q${r1(p[0][0])} ${r1(p[0][1])} ${r1((p[0][0] + p[1][0]) / 2)} ${r1((p[0][1] + p[1][1]) / 2)}Z`, top: Math.min(...p.map((q) => q[1])) };
}
const top = (k, y, c, R) => ({
  hair: `<path d="M100 ${y + 8}C98 ${y - 12} 82 ${y - 16} 86 ${y - 26}C91 ${y - 36} 106 ${y - 28} 98 ${y - 20}" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  tuft: `<path d="M82 ${y + 12}L74 ${y - 14}L92 ${y - 2}L98 ${y - 28}L108 ${y - 3}L126 ${y - 18}L118 ${y + 12}Z" fill="${c[1]}"/>`,
  shell: `<path d="M64 ${y + 18}C66 ${y - 14} 84 ${y - 26} 101 ${y - 26}C120 ${y - 26} 136 ${y - 12} 138 ${y + 18}L126 ${y + 7}L114 ${y + 19}L101 ${y + 6}L88 ${y + 19}L76 ${y + 7}Z" fill="#FFF3DC"/><circle cx="88" cy="${y - 7}" r="4" fill="#E9CFA0"/><circle cx="113" cy="${y - 11}" r="5.5" fill="#E9CFA0"/>`,
  antlers: `<path d="M80 ${y + 10}C70 ${y - 4} 66 ${y - 12} 66 ${y - 26}M69 ${y - 8}L54 ${y - 15}M120 ${y + 10}C130 ${y - 4} 134 ${y - 12} 134 ${y - 26}M131 ${y - 8}L147 ${y - 17}" stroke="#FFF3DC" stroke-width="8" fill="none" stroke-linecap="round"/>`,
  bonnet: [0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${r1(100 - 48 * Math.cos(i * Math.PI / 6))}" cy="${r1(y + 27 - 33 * Math.sin(i * Math.PI / 6))}" r="13" fill="#FFF3DC"/>`).join('') + `<path d="M54 ${y + 28}C58 ${y - 14} 142 ${y - 14} 146 ${y + 28}C130 ${y + 8} 70 ${y + 8} 54 ${y + 28}Z" fill="#8FC7E8"/>`,
  nightcap: `<path d="M62 ${y + 19}C64 ${y - 12} 96 ${y - 36} 146 ${y - 20}C158 ${y - 14} 163 ${y} 162 ${y + 14}C148 ${y - 2} 138 ${y - 2} 137 ${y + 17}Z" fill="#E5383B"/><path d="M58 ${y + 20}C80 ${y + 7} 120 ${y + 7} 142 ${y + 20}L139 ${y + 7}C118 ${y - 5} 82 ${y - 5} 61 ${y + 7}Z" fill="#FFF3DC"/><circle cx="162" cy="${y + 19}" r="10" fill="#FFF3DC"/>`,
  curlers: [74, 100, 126].map((x, i) => `<rect x="${x - 12}" y="${y - (i === 1 ? 17 : 8)}" width="24" height="17" rx="8" fill="#FF8FB1"/><path d="M${x - 5} ${y - (i === 1 ? 17 : 8)}v17M${x + 4} ${y - (i === 1 ? 17 : 8)}v17" stroke="#C94E7A" stroke-width="3"/>`).join(''),
  fin: `<path d="M72 ${y + 16}C74 ${y - 10} 96 ${y - 34} 128 ${y - 32}C116 ${y - 18} 118 ${y - 2} 130 ${y + 16}Z" fill="${c[1]}"/>`,
  tentacle: `<path d="M94 ${y + 10}C88 ${y - 16} 118 ${y - 16} 110 ${y - 32}" stroke="${c[0]}" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="110" cy="${y - 34}" r="11" fill="#FFD02B"/>`,
  bow: `<path d="M100 ${y}L70 ${y - 18}C62 ${y - 8} 62 ${y + 8} 70 ${y + 16}ZM100 ${y}L130 ${y - 18}C138 ${y - 8} 138 ${y + 8} 130 ${y + 16}Z" fill="#F2436B"/><circle cx="100" cy="${y}" r="9" fill="#B01C42"/>`,
}[k]);
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mixc = (a, b, k) => { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',') + ')'; };
let uid = 0;
/** A living baby. el is an svg (viewBox 0 0 200 230). set(w, awake, t): w 0..1 how close to waking, t seconds. */
export function baby(dna) {
  const R = rng(dna[0]), c = SKINS[dna[1] % SKINS.length], s = SHAPES[dna[2] % SHAPES.length], cx = 100, cy = 200 - s.ry, id = 'dwb' + (++uid);
  const o = outline(s, R, cx, cy), stalks = EYES[dna[3]] === 'stalks', slim = s.rx < 50 ? 0.78 : s.taper > 0.3 ? 0.86 : 1;
  const ey0 = cy - s.ry * (s.taper > 0.3 ? 0.12 : 0.24), list = stalks ? [[-30, o.top - ey0 - 20, 17], [32, o.top - ey0 - 8, 13]] : EYES[dna[3]];
  const flip = R() < 0.5 ? -1 : 1, eyes = list.map((e) => ({ x: r1(cx + e[0] * flip * slim), y: r1(ey0 + e[1]), r: e[2] * (stalks ? 1 : 0.9 + R() * 0.2) })), peek = Math.floor(R() * eyes.length);
  const my = r1(cy + s.ry * (stalks ? 0.02 : 0.3)), low = Math.floor(R() * 3), marks = Math.floor(R() * 4), teeth = Math.floor(R() * 4), bubble = R() < 0.65, arms = R() < 0.25 ? 4 : 2, feet = 2 + (R() < 0.3 ? 1 : 0), breath = 0.85 + R() * 0.4, ph = R() * 6;
  let deco = '';
  if (marks === 0) for (let i = 0; i < 9; i++) deco += `<circle cx="${r1(cx + (R() - 0.5) * s.rx * 2)}" cy="${r1(cy + (R() - 0.5) * s.ry * 2)}" r="${r1(4 + R() * 9)}" fill="${c[1]}" opacity=".55"/>`;
  if (marks === 1) for (let i = 0; i < 4; i++) deco += `<path d="M20 ${r1(cy - s.ry * 0.7 + i * s.ry * 0.42)}q20 -14 40 0t40 0t40 0t40 0" stroke="${c[1]}" stroke-width="8" fill="none" opacity=".45"/>`;
  if (marks === 2) deco += `<ellipse cx="${cx + 24 * flip}" cy="${r1(cy - s.ry * 0.2)}" rx="38" ry="44" fill="${c[2]}" opacity=".7"/>`;
  if (marks === 3) for (let i = 0; i < 6; i++) { const x = r1(cx + (R() - 0.5) * s.rx * 1.7), y = r1(cy + (R() - 0.4) * s.ry * 1.5); deco += `<circle cx="${x}" cy="${y}" r="6" fill="${c[1]}"/><path d="M${x} ${y}l3 -11" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`; }
  const ly = r1(cy + s.ry * 0.56), lows = [
    `<path d="M10 ${ly}Q100 ${ly + 15} 190 ${ly}V230H10Z" fill="#FFF3DC"/><path d="M${cx - 13} ${ly + 13}h26" stroke="#8B8F9C" stroke-width="5" stroke-linecap="round"/><circle cx="${cx - 14}" cy="${ly + 13}" r="6" fill="#F2436B"/>`,
    `<path d="M10 ${ly + 4}L36 ${ly + 4}L50 ${ly - 9}L66 ${ly + 8}L82 ${ly - 7}L99 ${ly + 9}L115 ${ly - 8}L132 ${ly + 7}L148 ${ly - 8}L164 ${ly + 5}L190 ${ly}V230H10Z" fill="#FFF3DC"/><circle cx="${cx - 26}" cy="${ly + 21}" r="6" fill="#E9CFA0"/><circle cx="${cx + 20}" cy="${ly + 26}" r="8" fill="#E9CFA0"/>`,
    `<ellipse cx="${cx}" cy="${ly + 6}" rx="${r1(s.rx * 0.62)}" ry="${r1(s.ry * 0.36)}" fill="${c[2]}" opacity=".85"/><path d="M${cx - 4} ${ly + 11}l8 6m0 -6l-8 6" stroke="${c[1]}" stroke-width="3.5" stroke-linecap="round"/>`];
  let armS = ''; for (let i = 0; i < arms; i++) { const L = i % 2 ? 1 : -1, x = r1(cx + L * s.rx * 0.86), y = r1(cy + s.ry * (i > 1 ? 0.34 : 0.06)); armS += `<g data-a="${x} ${y} ${L}"><path d="M${x} ${y}q${L * 16} 6 ${L * 20} 22" stroke="${c[1]}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M${x + L * 20} ${y + 22}l${L * 7} 5m${-L * 8} -4l1 10" stroke="${c[1]}" stroke-width="5" stroke-linecap="round"/></g>`; }
  let footS = ''; for (let i = 0; i < feet; i++) footS += `<ellipse cx="${r1(cx + (i - (feet - 1) / 2) * (feet === 3 ? 34 : 54))}" cy="203" rx="19" ry="10" fill="${c[1]}"/>`;
  const eyeS = eyes.map((e) => `${stalks ? `<path d="M${cx + (e.x - cx) * 0.5} ${o.top + 16}L${e.x} ${e.y}" stroke="${c[1]}" stroke-width="12" stroke-linecap="round"/>` : ''}<circle cx="${e.x}" cy="${e.y}" r="${r1(e.r * 1.16)}" fill="${c[1]}"/><path data-c="1" d="M${r1(e.x - e.r)} ${e.y + 1}q${r1(e.r)} ${r1(e.r * 0.85)} ${r1(e.r * 2)} 0" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/><ellipse data-w="1" cx="${e.x}" cy="${e.y}" rx="${r1(e.r)}" ry="0" fill="#fff"/><ellipse data-p="1" cx="${e.x}" cy="${e.y}" rx="0" ry="0" fill="${INK}"/>`).join('');
  const el = document.createElementNS(NS, 'svg'); el.setAttribute('viewBox', '-10 -14 220 230'); el.setAttribute('width', '100%'); el.setAttribute('height', '100%'); el.style.overflow = 'visible';
  el.innerHTML = `<defs><clipPath id="${id}"><path d="${o.d}"/></clipPath></defs><g data-g="all">${footS}<g data-g="breathe">${armS}${TOPS[dna[4]] === 'tentacle' || TOPS[dna[4]] === 'fin' ? top(TOPS[dna[4]], o.top, c, R) : ''}<path data-g="skin" d="${o.d}" fill="${c[0]}"/><g clip-path="url(#${id})">${deco}${lows[low]}</g>${TOPS[dna[4]] === 'tentacle' || TOPS[dna[4]] === 'fin' ? '' : top(TOPS[dna[4]], o.top + 2, c, R)}${eyeS}<g data-g="mouth"><ellipse data-g="hole" cx="${cx}" cy="${my}" rx="8" ry="4" fill="#5A1020"/><ellipse data-g="tongue" cx="${cx}" cy="${my}" rx="0" ry="0" fill="#F2436B"/><path data-g="teeth" fill="#FFF9EC"/></g><circle data-g="bubble" cx="${cx + 13}" cy="${my - 11}" r="0" fill="#D8F3FF" opacity=".85"/><path data-g="drool" d="M${cx + 7} ${my + 2}q5 12 0 17q-7 -4 0 -17Z" fill="#BFE9FF"/></g></g>`;
  const q = (k) => el.querySelector(`[data-g="${k}"]`), all = q('all'), br = q('breathe'), skin = q('skin'), hole = q('hole'), tongue = q('tongue'), tooth = q('teeth'), bub = q('bubble'), drool = q('drool');
  const A = [].slice.call(el.querySelectorAll('[data-a]')).map((n) => ({ n, p: n.getAttribute('data-a').split(' ').map(Number) })), Cc = el.querySelectorAll('[data-c]'), Ww = el.querySelectorAll('[data-w]'), Pp = el.querySelectorAll('[data-p]');
  const set = (n, k, v) => { const key = '_' + k; if (n[key] !== v) { n[key] = v; n.setAttribute(k, v); } };
  let twitch = 0, last = 0, look = 0, phase = ph;
  return { el, dna, skin: c, cx, cy, top: o.top, breath, set(w, awake, t) {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
    if (!awake && Math.random() < dt * (0.12 + w * w * 5)) twitch = 1; twitch *= Math.pow(0.02, dt);
    phase += dt * breath * (1 + w * 1.4) * 2.1; const bt = phase, b = Math.sin(bt), big = 0.03 + 0.012 * (1 - w);
    if (awake) {
      const j = Math.sin(t * 47), k = Math.sin(t * 31 + 1); set(all, 'transform', `rotate(${r1(k * 7)} 100 200) translate(${r1(j * 4)} ${r1(-Math.abs(Math.sin(t * 9)) * 16)})`);
      set(br, 'transform', `translate(0 200) scale(${r1((1 + 0.05 * j) * 100) / 100} ${r1((1.06 - 0.06 * j) * 100) / 100}) translate(0 -200)`);
    } else {
      const sh = w > 0.55 ? (w - 0.55) * 7 * Math.sin(t * 41) : 0; set(all, 'transform', `rotate(${r1(twitch * 6 * Math.sin(t * 34) + (w > 0.3 ? Math.sin(t * 2.3) * w * 4 : 0))} 100 200) translate(${r1(sh)} 0)`);
      set(br, 'transform', `translate(100 200) scale(${Math.round((1 - b * big * 0.6) * 1000) / 1000} ${Math.round((1 + b * big) * 1000) / 1000}) translate(-100 -200)`);
    }
    set(skin, 'fill', awake ? (Math.sin(t * 12) > 0 ? '#FF3B1F' : '#FF6A2A') : mixc(c[0], '#FF4A1C', Math.round(Math.max(0, w - 0.12) * 0.95 * 24) / 24));
    A.forEach(({ n, p }, i) => set(n, 'transform', `rotate(${r1(awake ? -p[2] * (105 + 40 * Math.sin(t * 23 + i * 2)) : -p[2] * (b * 4 + twitch * 30 + w * 22))} ${p[0]} ${p[1]})`));
    look += ((w > 0.5 || awake ? Math.sin(t * 5.3) : Math.sin(t * 0.8)) - look) * Math.min(1, dt * 8);
    eyes.forEach((e, i) => {
      const op = awake ? 1.22 : i === peek ? Math.min(1, Math.max(0, (w - 0.26) * 2.2)) * (0.92 + 0.08 * b) : Math.min(0.9, Math.max(0, (w - 0.68) * 3)), ry = r1(e.r * op), p = e.r * (awake ? 0.3 : 0.5);
      set(Ww[i], 'ry', op < 0.08 ? 0 : ry); set(Ww[i], 'rx', r1(e.r * (awake ? 1.18 : 1))); set(Cc[i], 'visibility', op < 0.08 ? 'visible' : 'hidden');
      set(Pp[i], 'rx', op < 0.08 ? 0 : r1(Math.min(p, ry * 1.4))); set(Pp[i], 'ry', op < 0.08 ? 0 : r1(Math.min(p, ry * 0.88))); set(Pp[i], 'cx', r1(e.x + look * e.r * 0.36));
    });
    const mw = awake ? 37 + 4 * Math.sin(t * 27) : 8 + 5 * Math.max(0, b) + w * 5, mh = awake ? 27 + 8 * Math.sin(t * 19) : 3 + 7 * Math.max(0, b) * (1 - w * 0.6);
    const y = awake ? my + 8 : my; set(hole, 'cy', r1(y)); set(hole, 'rx', r1(Math.min(mw, s.rx * 0.72))); set(hole, 'ry', r1(mh)); const X = Math.min(mw, s.rx * 0.72);
    set(tongue, 'rx', awake ? r1(X * 0.5) : 0); set(tongue, 'ry', awake ? r1(mh * 0.42) : 0); set(tongue, 'cy', r1(y + mh * 0.52));
    const T = (x, yy, ww, hh) => `M${r1(x - ww / 2)} ${r1(yy)}h${r1(ww)}l${r1(-ww * 0.18)} ${r1(hh)}h${r1(-ww * 0.64)}Z`, u = y - mh * 0.94;
    set(tooth, 'd', awake ? (teeth === 0 ? T(100, u, 13, 14) : teeth === 1 ? T(91, u, 11, 12) + T(109, u, 11, 12) : teeth === 2 ? [80, 93, 107, 120].map((x) => T(x, u + Math.abs(x - 100) * 0.16, 8, 11)).join('') : T(86, u + 1, 12, 17) + T(116, u + 3, 7, 7)) : teeth === 0 ? T(100, y - 4, 7, 5) : 'M0 0');
    set(bub, 'r', bubble && !awake && w < 0.6 ? r1(4 + 11 * Math.max(0, -Math.sin(bt - 0.6)) * (1 - w)) : 0); set(drool, 'visibility', awake || w > 0.5 ? 'hidden' : 'visible');
    return b;
  } };
}
