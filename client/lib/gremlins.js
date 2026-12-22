// The cast. Eight furry things that live in the couch. Everything is drawn in code.
export const GREMLINS = [
  { name: 'Crumb', color: '#FF7A2F', dark: '#C94E12', light: '#FFB27A', shape: [44, 42, 0], top: 'horns', eyes: 2, mouth: 'fang' },
  { name: 'Puddle', color: '#3FA9F5', dark: '#1D74BD', light: '#93D3FF', shape: [50, 35, 6], top: 'stalks', eyes: 2, mouth: 'wide' },
  { name: 'Fern', color: '#5CC24A', dark: '#33882A', light: '#A8E48F', shape: [37, 43, -4], top: 'leaf', eyes: 1, mouth: 'gap' },
  { name: 'Static', color: '#FFD02B', dark: '#CC950B', light: '#FFEB9A', shape: [41, 45, 0], top: 'spikes', eyes: 3, mouth: 'zig' },
  { name: 'Lint', color: '#B58CFF', dark: '#7B4FD0', light: '#DCC8FF', shape: [48, 40, 4], top: 'floppy', eyes: 2, mouth: 'buck' },
  { name: 'Rug', color: '#F2436B', dark: '#B01C42', light: '#FF9DB3', shape: [43, 44, 2], top: 'mop', eyes: 2, mouth: 'under' },
  { name: 'Milk', color: '#FFF3DC', dark: '#C9B48E', light: '#FFFFFF', shape: [40, 41, 0], top: 'bunny', eyes: 2, mouth: 'tiny' },
  { name: 'Mold', color: '#1FC7B0', dark: '#0E8474', light: '#8CEBDD', shape: [46, 42, -2], top: 'horn', eyes: 1, mouth: 'fang' },
];
const INK = '#2A1410', f1 = (n) => Math.round(n * 10) / 10;
function fur([rx, ry, sag], cy) {
  let d = ''; const N = 46;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), k = i % 2 ? 1.075 : 0.97, wob = 1 + 0.02 * Math.sin(a * 5 + rx);
    d += (i ? 'L' : 'M') + f1(60 + (rx + (s > 0 ? sag * s : -sag * -s * 0.4)) * c * k * wob) + ' ' + f1(cy + ry * s * k * wob);
  }
  return d + 'Z';
}
const TOPS = {
  horns: (g, y) => `<path d="M34 ${y + 12}C24 ${y + 2} 22 ${y - 10} 27 ${y - 17}C31 ${y - 8} 38 ${y - 3} 47 ${y + 3}Z" fill="#FFF3DC"/><path d="M86 ${y + 12}C96 ${y + 2} 98 ${y - 10} 93 ${y - 17}C89 ${y - 8} 82 ${y - 3} 73 ${y + 3}Z" fill="#FFF3DC"/>`,
  stalks: (g, y) => `<path d="M46 ${y + 6}Q38 ${y - 8} 34 ${y - 16}M74 ${y + 6}Q82 ${y - 8} 86 ${y - 16}" stroke="${g.dark}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="33" cy="${y - 18}" r="7.5" fill="#FF7FB0"/><circle cx="87" cy="${y - 18}" r="7.5" fill="#FF7FB0"/>`,
  leaf: (g, y) => `<path d="M60 ${y + 6}Q58 ${y - 6} 61 ${y - 12}" stroke="${g.dark}" stroke-width="5" fill="none"/><path d="M61 ${y - 10}C46 ${y - 8} 36 ${y - 14} 34 ${y - 24}C48 ${y - 27} 58 ${y - 21} 61 ${y - 10}C66 ${y - 23} 76 ${y - 26} 88 ${y - 21}C85 ${y - 11} 74 ${y - 6} 61 ${y - 10}Z" fill="#2F8F2A"/>`,
  spikes: (g, y) => `<path d="M32 ${y + 14}L28 ${y - 8}L44 ${y + 3}L48 ${y - 17}L60 ${y}L72 ${y - 17}L76 ${y + 3}L92 ${y - 8}L88 ${y + 14}Z" fill="${g.color}"/>`,
  floppy: (g, y) => `<path d="M30 ${y + 14}C10 ${y + 4} 2 ${y + 22} 6 ${y + 46}C20 ${y + 46} 26 ${y + 34} 36 ${y + 22}Z" fill="${g.dark}"/><path d="M90 ${y + 14}C110 ${y + 4} 118 ${y + 22} 114 ${y + 46}C100 ${y + 46} 94 ${y + 34} 84 ${y + 22}Z" fill="${g.dark}"/>`,
  mop: (g, y) => `<path d="M30 ${y + 24}C22 ${y + 2} 38 ${y - 16} 62 ${y - 15}C84 ${y - 14} 98 ${y + 4} 90 ${y + 26}C84 ${y + 14} 78 ${y + 20} 72 ${y + 12}C66 ${y + 22} 58 ${y + 12} 52 ${y + 20}C46 ${y + 12} 38 ${y + 20} 30 ${y + 24}Z" fill="${g.dark}"/>`,
  bunny: (g, y) => `<path d="M40 ${y + 12}C28 ${y - 6} 28 ${y - 26} 38 ${y - 28}C48 ${y - 28} 52 ${y - 8} 52 ${y + 8}Z" fill="${g.color}"/><path d="M80 ${y + 12}C96 ${y} 104 ${y - 12} 98 ${y - 20}C88 ${y - 26} 72 ${y - 8} 68 ${y + 8}Z" fill="${g.color}"/><path d="M42 ${y + 4}C35 ${y - 8} 34 ${y - 20} 39 ${y - 21}C44 ${y - 20} 46 ${y - 6} 46 ${y + 4}Z" fill="#FFB3C4"/>`,
  horn: (g, y) => `<path d="M49 ${y + 8}L62 ${y - 25}L73 ${y + 8}Z" fill="#FFD02B"/><path d="M53 ${y - 1}L70 ${y - 4}M57 ${y - 11}L67 ${y - 13}" stroke="#CC950B" stroke-width="3"/>`,
};
function eyes(g, y, mood) {
  const at = g.eyes === 1 ? [[60, 15]] : g.eyes === 3 ? [[41, 9], [60, 11.5], [79, 9]] : [[46, 12], [74, 12]];
  return at.map(([x, r], i) => {
    if (mood === 'asleep') return `<path d="M${x - r} ${y}Q${x} ${y + r * 0.9} ${x + r} ${y}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    if (mood === 'dead') return `<path d="M${x - r * 0.6} ${y - r * 0.6}l${r * 1.2} ${r * 1.2}m0 ${-r * 1.2}l${-r * 1.2} ${r * 1.2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    if (mood === 'happy') return `<path d="M${x - r} ${y + 4}Q${x} ${y - r * 1.3} ${x + r} ${y + 4}" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    const R = mood === 'shock' ? r * 1.18 : r, p = mood === 'shock' ? R * 0.3 : R * 0.52, dy = mood === 'sad' ? R * 0.3 : mood === 'mad' ? R * 0.1 : -R * 0.05;
    const lid = mood === 'mad' ? `<path d="M${x - R - 1} ${f1(y - R * (g.eyes === 1 ? 0.95 : x < 60 ? 1.1 : x > 60 ? 0.45 : 0.6))}L${x + R + 1} ${f1(y - R * (g.eyes === 1 ? 0.5 : x < 60 ? 0.45 : x > 60 ? 1.1 : 0.6))}" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/>` : mood === 'sad' ? `<path d="M${x - R - 1} ${y - R * (x < 60 ? 0.2 : 0.95)}L${x + R + 1} ${y - R * (x < 60 ? 0.95 : 0.2)}V${y - R - 4}H${x - R - 1}Z" fill="${g.color}"/>` : '';
    return `<circle cx="${x}" cy="${y}" r="${f1(R)}" fill="#fff"/><g class="pupil"><circle cx="${f1(x + (i ? -1.5 : 1.5))}" cy="${f1(y + dy)}" r="${f1(p)}" fill="${INK}"/><circle cx="${f1(x + p * 0.4)}" cy="${f1(y + dy - p * 0.4)}" r="${f1(p * 0.28)}" fill="#fff"/></g>${lid}`;
  }).join('');
}
function mouth(g, y, mood) {
  const T = '#FFF9EC';
  if (mood === 'asleep') return `<ellipse cx="60" cy="${y + 3}" rx="5" ry="4" fill="${INK}"/>`;
  if (mood === 'shock') return `<ellipse cx="60" cy="${y + 5}" rx="8" ry="11" fill="${INK}"/><path d="M54 ${y + 11}Q60 ${y + 6} 66 ${y + 11}Q60 ${y + 17} 54 ${y + 11}" fill="#F2436B"/>`;
  if (mood === 'sad' || mood === 'dead') return `<path d="M47 ${y + 9}Q60 ${y - 5} 73 ${y + 9}" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  if (mood === 'mad') return `<path d="M42 ${y - 2}H78V${y + 12}H42Z" fill="${INK}"/><path d="M44 ${y}l5 5 5-5 5 5 5-5 5 5 5-5M44 ${y + 10}l5-4 5 4 5-4 5 4 5-4 5 4" fill="none" stroke="${T}" stroke-width="3"/>`;
  const open = `<path d="M41 ${y}Q60 ${y + 5} 79 ${y}Q76 ${y + 19} 60 ${y + 19}Q44 ${y + 19} 41 ${y}Z" fill="${INK}"/><path d="M50 ${y + 15}Q60 ${y + 8} 70 ${y + 15}Q60 ${y + 20} 50 ${y + 15}Z" fill="#F2436B"/>`;
  const smile = `<path d="M44 ${y + 1}Q60 ${y + 14} 76 ${y + 1}" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  return ({
    fang: open + `<path d="M46 ${y + 1}l4 8 4-7ZM74 ${y + 1}l-4 8-4-7Z" fill="${T}"/>`, wide: `<path d="M32 ${y}Q60 ${y + 16} 88 ${y}" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    gap: open + `<path d="M46 ${y + 1}h10v6h-10ZM65 ${y + 2}h9l-1 6h-8Z" fill="${T}"/>`, zig: `<path d="M42 ${y + 4}l6 6 6-6 6 6 6-6 6 6 6-6" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`,
    buck: smile + `<path d="M53 ${y + 7}h6.5v10h-6.5ZM60.5 ${y + 7}h6.5v10h-6.5Z" fill="${T}"/>`, under: smile + `<path d="M50 ${y + 6}l3-9 4 10ZM70 ${y + 6}l-3-9-4 10Z" fill="${T}"/>`, tiny: `<path d="M52 ${y}q4 6 8 0q4 6 8 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  })[g.mouth];
}
/** SVG text of a gremlin, viewBox 0 0 120 130. mood: normal happy sad shock mad asleep dead. feet: false hides them. */
export function gremlinSvg(look, mood = 'normal', { feet = true, w, h } = {}) {
  const g = GREMLINS[look % 8] || GREMLINS[0], cy = 118 - g.shape[1] - 4, top = cy - g.shape[1];
  const ft = feet ? `<ellipse cx="${60 - g.shape[0] * 0.42}" cy="119" rx="13" ry="8" fill="${g.dark}"/><ellipse cx="${60 + g.shape[0] * 0.42}" cy="119" rx="13" ry="8" fill="${g.dark}"/>` : '';
  const under = g.top === 'floppy' || g.top === 'mop';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130" width="${w || '100%'}" height="${h || '100%'}" aria-hidden="true">${ft}${under ? '' : TOPS[g.top](g, top)}<path d="${fur(g.shape, cy)}" fill="${g.color}"/><ellipse cx="60" cy="${cy + g.shape[1] * 0.48}" rx="${g.shape[0] * 0.6}" ry="${g.shape[1] * 0.4}" fill="${g.light}" opacity=".55"/>${under ? TOPS[g.top](g, top) : ''}${eyes(g, cy - g.shape[1] * 0.2 + (g.top === 'mop' ? 5 : 0), mood)}${mouth(g, cy + g.shape[1] * 0.26 + (g.top === 'mop' ? 4 : 0), mood)}</svg>`;
}
/** A gremlin as an element, `size` rem wide. el.mood('shock') changes its face. */
export function gremlin(look, size = 5, mood = 'normal') {
  const el = document.createElement('div'); el.className = 'grem'; el.style.width = size + 'rem'; el.style.height = size * 130 / 120 + 'rem';
  let now; el.mood = (m) => { if (m !== now) { now = m; el.innerHTML = gremlinSvg(look, m); } }; el.mood(mood); return el;
}
/** A gremlin as an image for canvas or a three.js texture. Resolves with a canvas `px` wide. */
export function gremlinCanvas(look, mood = 'normal', px = 256) {
  return new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * 130 / 120); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c); }; im.onerror = no; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(gremlinSvg(look, mood, { w: px, h: Math.round(px * 130 / 120) })); });
}
