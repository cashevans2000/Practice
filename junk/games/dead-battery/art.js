// Drawings used by both the TV and the phones. All authored markup, no player text in here.
const INK = '#1B1436';
export const LETTERS = ['A', 'B', 'C', 'D'];
export const COLORS = ['#F04A2A', '#FFC02E', '#5FD3A6', '#5AB8F5'];
const line = (w) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const edge = (w) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
export const svg = (inner, box = '0 0 48 48') => `<svg viewBox="${box}" width="100%" height="100%" aria-hidden="true">${inner}</svg>`;

/** Icons for "Odd one out": odd = the wrong one. */
const GLYPH = {
  bolt: (o) => `<g${o ? ' transform="translate(48 0) scale(-1 1)"' : ''}><path d="M30 4 L10 27 H22 L17 44 L38 19 H26 Z" fill="#FFC02E" ${edge(3.5)}/></g>`,
  plug: (o) => `${o ? `<path d="M24 5 V16" ${line(5)}/>` : `<path d="M17 5 V16 M31 5 V16" ${line(5)}/>`}<path d="M10 16 H38 V25 Q38 34 28 35 V44 H20 V35 Q10 34 10 25 Z" fill="#5AB8F5" ${edge(3.5)}/>`,
  bulb: (o) => `<path d="M24 4 A15 15 0 0 1 32 31 V35 H16 V31 A15 15 0 0 1 24 4 Z" fill="${o ? '#FFFFFF' : '#FFE98A'}" ${edge(3.5)}/><path d="M17 40 H31 M20 45 H28" ${line(3.5)}/>${o ? `<path d="M18 13 L25 18 L20 22 L29 27" ${line(3)}/>` : `<path d="M20 30 V22 L24 25 L28 22 V30" ${line(2.5)}/>`}`,
  cell: (o) => `<path d="M19 4 H29 V10 H19 Z" fill="${INK}" ${edge(3)}/><rect x="11" y="10" width="26" height="34" rx="5" fill="#5FD3A6" ${edge(3.5)}/><path d="M17 27 H31${o ? '' : ' M24 20 V34'}" ${line(4.5)}/>`,
  fuse: (o) => `<rect x="4" y="15" width="40" height="18" rx="4" fill="#FFFFFF" ${edge(3.5)}/><path d="M4 15 H13 V33 H4 Z M35 15 H44 V33 H35 Z" fill="#FF7FB0" ${edge(3.5)}/><path d="${o ? 'M14 24 L19 21 M29 27 L34 24' : 'M14 24 Q19 17 24 24 T34 24'}" ${line(3.2)}/>`,
  smile: (o) => `<rect x="6" y="6" width="36" height="36" rx="9" fill="#FFFFFF" ${edge(3.5)}/><path d="M17 15 V23 M31 15 V23" ${line(4.5)}/><path d="${o ? 'M16 35 Q24 26 32 35' : 'M16 30 Q24 39 32 30'}" ${line(3.5)}/>`,
};
export const glyph = (kind, isOdd) => svg((GLYPH[kind] || GLYPH.bolt)(isOdd));

/** A shape per wire color, so nobody has to tell colors apart. */
const SHAPE = [
  '<circle cx="24" cy="24" r="14"/>', '<path d="M24 8 L41 38 H7 Z"/>', '<rect x="11" y="11" width="26" height="26" rx="2"/>', '<path d="M24 5 L42 24 L24 43 L6 24 Z"/>',
];
export const shape = (i) => svg(`<g fill="#fff" ${edge(3.5)}>${SHAPE[i]}</g>`);

const JUNK = {
  sock: `<path d="M17 5 H33 V26 L38 33 Q42 42 32 43 Q22 43 17 32 Z" fill="#FF7FB0" ${edge(3.5)}/><path d="M17 12 H33" ${line(3)}/>`,
  spoon: `<ellipse cx="24" cy="14" rx="9" ry="11" fill="#D8D6E6" ${edge(3.5)}/><path d="M24 25 V44" ${line(5)}/>`,
  key: `<circle cx="15" cy="24" r="10" fill="#5AB8F5" ${edge(3.5)}/><circle cx="15" cy="24" r="3" fill="${INK}"/><path d="M25 24 H43 M36 24 V32 M42 24 V31" ${line(4.5)}/>`,
  bug: `<ellipse cx="24" cy="26" rx="11" ry="14" fill="#7FB83A" ${edge(3.5)}/><path d="M24 14 V40 M13 20 L5 15 M13 28 H4 M14 35 L7 41 M35 20 L43 15 M35 28 H44 M34 35 L41 41" ${line(3)}/>`,
  cork: `<path d="M13 8 H35 L32 41 H16 Z" fill="#D9965B" ${edge(3.5)}/><path d="M20 17 V19 M28 24 V27 M22 31 V33" ${line(3)}/>`,
};
export const junk = (k) => (k === 'fuse' ? glyph('fuse') : svg(JUNK[k] || JUNK.cork));

export const spark = (fill = '#FFC02E') => svg(`<path d="M24 1 L29 15 L43 7 L34 20 L47 26 L33 29 L38 44 L25 34 L15 47 L15 32 L1 32 L12 23 L3 11 L18 15 Z" fill="${fill}" ${edge(3)}/>`);
export const check = () => svg(`<path d="M9 25 L20 36 L40 12" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 25 L20 36 L40 12" fill="none" stroke="#5FD3A6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
export const cross = () => svg(`<path d="M12 12 L36 36 M36 12 L12 36" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M12 12 L36 36 M36 12 L12 36" fill="none" stroke="#F04A2A" stroke-width="7" stroke-linecap="round"/>`);

/** The light in "Green means go". The shape tells you as much as the color. */
export const signal = (k) => {
  if (k === 'go') return svg(`<circle cx="24" cy="24" r="21" fill="#3FCB7F" ${edge(3)}/><path d="M28 7 L13 26 H22 L19 41 L35 21 H26 Z" fill="#fff" ${edge(2.6)}/>`);
  if (k === 'stop') return svg(`<path d="M15 3 H33 L45 15 V33 L33 45 H15 L3 33 V15 Z" fill="#F04A2A" ${edge(3)}/><path d="M15 15 L33 33 M33 15 L15 33" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`);
  if (k === 'wait') return svg(`<path d="M24 4 L45 42 H3 Z" fill="#FFC02E" ${edge(3)}/><path d="M24 17 V28 M24 35 V35.5" ${line(5)}/>`);
  return svg(`<circle cx="24" cy="24" r="21" fill="#4A3DB0" ${edge(3)}/>`);
};

/** One wire of "Cut the wire": state is 'ok', 'cut' or 'boom'. live marks where the shock was. */
export const wire = (i, state, live) => {
  const c = ['#F04A2A', '#FFC02E', '#5FD3A6', '#5AB8F5', '#FF7FB0'][i];
  const w = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="13"/><path d="${d}" fill="none" stroke="${c}" stroke-width="7"/>`;
  const body = state === 'ok' ? w('M20 0 Q12 40 20 75 T20 150') : `${w('M20 0 Q12 28 22 56')}${w('M17 94 Q26 122 20 150')}`;
  const tip = state === 'cut' ? `<path d="M22 56 L16 64 M22 56 L25 65 M17 94 L13 86 M17 94 L22 85" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>` : '';
  const zap = state === 'boom' || live ? `<g transform="translate(-4 51) scale(1)"><path d="M24 1 L29 15 L43 7 L34 20 L47 26 L33 29 L38 44 L25 34 L15 47 L15 32 L1 32 L12 23 L3 11 L18 15 Z" fill="${state === 'boom' ? '#FFC02E' : '#fff'}" ${edge(3)}/></g>` : '';
  return svg(body + tip + zap, '0 0 40 150');
};

/** Big picture for the instructions of each mini-game. */
export const poster = (id) => {
  const big = {
    pump: `<rect x="22" y="60" width="76" height="46" rx="10" fill="#fff" ${edge(5)}/><path d="M60 58 V22" ${line(9)}/><g class="db-press"><ellipse cx="60" cy="52" rx="26" ry="11" fill="#F04A2A" ${edge(5)}/></g><path d="M60 10 V0 M34 18 L27 10 M86 18 L93 10" stroke="#FFC02E" stroke-width="6" stroke-linecap="round"/>`,
    hold: `<path d="M46 8 H74 V20 H46 Z" fill="${INK}" ${edge(5)}/><rect x="28" y="20" width="64" height="92" rx="12" fill="#fff" ${edge(5)}/><rect x="32" y="52" width="56" height="56" rx="7" fill="#5FD3A6"/><path d="M18 46 H102" fill="none" stroke="#F04A2A" stroke-width="6" stroke-dasharray="11 7"/>`,
    wires: COLORS.map((c, i) => `<g transform="translate(${10 + (i % 2) * 52} ${10 + (i > 1 ? 52 : 0)})"><rect width="46" height="46" rx="9" fill="${c}" ${edge(5)}/><g transform="scale(.96)" fill="#fff" ${edge(4)}>${SHAPE[i]}</g></g>`).join(''),
    odd: [0, 1, 2, 3].map((i) => `<g transform="translate(${8 + (i % 2) * 54} ${8 + (i > 1 ? 54 : 0)})">${GLYPH.smile(i === 2)}</g>`).join(''),
    cut: [0, 1, 2].map((i) => `<g transform="translate(${8 + i * 34} 0) scale(.8)">${wire(i, i === 1 ? 'cut' : 'ok').replace(/<\/?svg[^>]*>/g, '')}</g>`).join(''),
    green: `<g transform="translate(10 2) scale(2.1)">${signal('go').replace(/<\/?svg[^>]*>/g, '')}</g>`,
    math: `<rect x="8" y="16" width="104" height="88" rx="14" fill="#fff" ${edge(5)}/><text x="60" y="78" text-anchor="middle" font-family="Bowlby One, Arial Black, sans-serif" font-size="40" fill="${INK}">7+5</text>`,
    torch: `<path d="M16 60 L112 14 V106 Z" fill="#FFE98A"/><g transform="translate(66 38) scale(.9)">${GLYPH.fuse(false)}</g><rect x="-6" y="46" width="34" height="28" rx="6" fill="#F04A2A" ${edge(5)}/>`,
  };
  return svg(big[id] || big.green, '-8 -6 136 132');
};
/** Wispy tail under a ghost's avatar. */
export const wisp = () => svg('<path d="M4 0 H44 V22 Q38 30 34 21 Q29 12 24 22 Q19 32 14 21 Q9 12 4 24 Z" fill="#C9A2FF" stroke="#1B1436" stroke-width="3" stroke-linejoin="round"/>', '0 0 48 30');
export const socket = () => svg(`<rect x="2" y="2" width="44" height="44" rx="10" fill="#fff" ${edge(3.5)}/><path d="M17 14 V25 M31 14 V25" ${line(5)}/><circle cx="24" cy="34" r="4" fill="${INK}"/>`);
export const torchLight = () => svg(`<g transform="rotate(0)"><rect x="17" y="22" width="26" height="46" rx="5" fill="#F04A2A" ${edge(4)}/><path d="M10 4 H50 L43 24 H17 Z" fill="#fff" ${edge(4)}/><rect x="25" y="34" width="10" height="14" rx="4" fill="#FFC02E" ${edge(3)}/></g>`, '4 0 52 72');
