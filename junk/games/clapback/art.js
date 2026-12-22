// Takeout paper: order slips, napkins, a bell, a plate. All drawn to size so ink lines keep one thickness.
const INK = '#1B1436';
const r1 = (n) => Math.round(n * 10) / 10;

/** Torn order slip, w x h in rem. */
export function slip(w, h, { fill = '#DDF5E1', line = '#A5DAB5', head = 3, k = 10 } = {}) {
  const W = w * k, H = h * k, n = Math.max(5, Math.round(W / (1.7 * k))), t = W / n, d = 0.9 * k;
  let p = `M${0.5 * k} 0H${W - 0.5 * k}Q${W} 0 ${W} ${0.5 * k}V${H - d}`;
  for (let i = n; i > 0; i--) p += `L${r1(t * (i - 0.5))} ${H}L${r1(t * (i - 1))} ${H - d}`;
  p += `V${0.5 * k}Q0 0 ${0.5 * k} 0Z`;
  let rules = '';
  for (let y = head * k + 2.6 * k; y < H - 1.6 * k; y += 2.6 * k) rules += `M${0.3 * k} ${r1(y)}H${r1(W - 0.3 * k)}`;
  const s = Math.max(2.4, 0.3 * k);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" style="overflow:visible"><path d="${p}" fill="none" stroke="#fff" stroke-width="${1.15 * k}" stroke-linejoin="round"/><path d="${p}" fill="${fill}"/><path d="${rules}" stroke="${line}" stroke-width="${0.13 * k}"/>${head ? `<path d="M0 ${head * k}H${W}" stroke="${INK}" stroke-width="${0.2 * k}"/>` : ''}<path d="${p}" fill="none" stroke="${INK}" stroke-width="${s}" stroke-linejoin="round"/></svg>`;
}

/** Paper napkin with an embossed border and a wavy edge. */
export function napkin(w, h, { k = 10 } = {}) {
  const W = w * k, H = h * k, step = 2.1 * k, dip = 0.35 * k;
  const nx = Math.round(W / step), ny = Math.max(2, Math.round(H / step)), sx = W / nx, sy = H / ny;
  let p = 'M0 0';
  for (let i = 0; i < nx; i++) p += `q${r1(sx / 2)} ${-dip * 2} ${r1(sx)} 0`;
  for (let i = 0; i < ny; i++) p += `q${dip * 2} ${r1(sy / 2)} 0 ${r1(sy)}`;
  for (let i = 0; i < nx; i++) p += `q${r1(-sx / 2)} ${dip * 2} ${r1(-sx)} 0`;
  for (let i = 0; i < ny; i++) p += `q${-dip * 2} ${r1(-sy / 2)} 0 ${r1(-sy)}`;
  const m = 0.75 * k;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" style="overflow:visible"><path d="${p}Z" fill="#fff" stroke="${INK}" stroke-width="${Math.max(2.4, 0.3 * k)}" stroke-linejoin="round"/><rect x="${m}" y="${m}" width="${W - m * 2}" height="${H - m * 2}" rx="${0.6 * k}" fill="none" stroke="#C9C6D8" stroke-width="${0.22 * k}" stroke-linecap="round" stroke-dasharray="0.1 ${0.62 * k}"/></svg>`;
}

/** Spiky price-tag star. */
export function burst(fill = '#FFC02E', points = 16, dent = 0.82) {
  let p = '';
  for (let i = 0; i < points * 2; i++) { const a = Math.PI * i / points, r = i % 2 ? 46 * dent : 46; p += (i ? 'L' : 'M') + r1(50 + r * Math.sin(a)) + ' ' + r1(50 - r * Math.cos(a)); }
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible"><path d="${p}Z" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="${p}Z" fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
}

/** Flat sunburst for the big win. */
export function rays(n = 14) {
  let p = '';
  for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n, b = a + Math.PI / n; p += `M50 50L${r1(50 + 50 * Math.cos(a))} ${r1(50 + 50 * Math.sin(a))}L${r1(50 + 50 * Math.cos(b))} ${r1(50 + 50 * Math.sin(b))}Z`; }
  return `<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="M-20-20H120V120H-20Z" fill="#FFC02E"/><path d="${p}" fill="#FFD873"/></svg>`;
}

const eye = (x, y, r, px, py) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="${r1(r / 4.5)}"/><circle cx="${r1(x + px * r)}" cy="${r1(y + py * r)}" r="${r1(r * 0.45)}" fill="${INK}"/>`;

/** The service bell. It has seen things. */
export const BELL = `<svg viewBox="0 0 300 260" width="100%" height="100%" style="overflow:visible"><g stroke="${INK}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"><g class="cb-ding"><path d="M150 52V30" fill="none"/><rect x="122" y="8" width="56" height="26" rx="13" fill="#FFC02E"/><path d="M36 190Q36 54 150 54T264 190Z" fill="#fff"/><path d="M66 176Q70 104 118 82" fill="none" stroke="#C9C6D8"/></g><rect x="14" y="188" width="272" height="34" rx="17" fill="#FFC02E"/><path d="M46 222H254L246 246H54Z" fill="${INK}"/></g><g class="cb-ding">${eye(116, 130, 32, 0.25, -0.3)}${eye(188, 126, 38, -0.3, 0.32)}<path d="M126 172Q152 188 180 170" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/></g><g class="cb-rings" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"><path d="M34 66Q14 88 10 116"/><path d="M266 66Q286 88 290 116"/><path d="M58 28Q34 42 22 58"/><path d="M242 28Q266 42 278 58"/></g></svg>`;

/** A plate somebody clearly licked. */
export const PLATE = `<svg viewBox="0 0 300 300" width="100%" height="100%" style="overflow:visible"><circle cx="150" cy="150" r="146" fill="none" stroke="#fff" stroke-width="16"/><circle cx="150" cy="150" r="140" fill="#fff" stroke="${INK}" stroke-width="8"/><circle cx="150" cy="150" r="104" fill="#EAF7FF" stroke="${INK}" stroke-width="5"/>${eye(112, 96, 27, 0.2, -0.35)}${eye(186, 92, 33, -0.35, 0.2)}<path d="M108 206Q150 246 194 204Z" fill="${INK}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M142 226Q140 262 160 262T180 216Z" fill="#FF7FB0" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/></svg>`;

/** The audience votes as one lump with too many eyes. */
export const CROWD = `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible"><path d="M12 88Q4 58 20 50Q20 26 42 30Q54 8 72 26Q94 28 90 52Q100 70 90 88Z" fill="#C9A2FF" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${eye(34, 48, 11, 0.2, -0.2)}${eye(60, 40, 13, -0.2, 0.3)}${eye(78, 60, 10, 0.3, 0)}${eye(28, 72, 9, -0.2, 0.2)}${eye(55, 70, 12, 0.1, -0.3)}</svg>`;

/** Unreadable waiter handwriting. seed keeps it the same between redraws. */
export function scrawl(seed, rows = 3) {
  let s = seed * 7919 + 13, p = '';
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let r = 0; r < rows; r++) {
    let x = 8;
    const y = 16 + r * 24, end = 60 + rnd() * 32;
    p += `M${x} ${y}`;
    while (x < end) { const w = 5 + rnd() * 6; p += `q${r1(w / 2)} ${r1(rnd() > 0.5 ? -14 * rnd() - 4 : 9 * rnd() + 3)} ${r1(w)} 0`; x += w; if (rnd() > 0.8) { x += 6; p += `M${r1(x)} ${y}`; } }
  }
  return `<svg viewBox="0 0 100 ${rows * 24 + 4}" width="100%" height="100%"><path d="${p}" fill="none" stroke="#3D4BE0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
