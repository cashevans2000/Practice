// Shared bits of the sticker style: ink outline, one flat shade, white die-cut edge, googly eyes.
export const INK = '#1B1436';
export const C = { tomato: '#F04A2A', mustard: '#FFC02E', mint: '#5FD3A6', sky: '#5AB8F5', pink: '#FF7FB0', cobalt: '#3D4BE0', night: '#2A1E7A', white: '#fff', steel: '#DCE1F2', steelD: '#AEB6D3', purple: '#7B4BD6', wood: '#D9965B' };
const n = (v) => Math.round(v * 10) / 10;

/** Fill, then flat shade, then outline on top so the shade never spills. */
export const part = (d, fill, shade = '', w = 5) => `<path d="${d}" fill="${fill}"/>${shade}<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}"/>`;
/** White die-cut edge around markup that has no fill or stroke of its own. */
export const die = (inner, w = 13) => `<g fill="#fff" stroke="#fff" stroke-width="${w}">${inner}</g>`;
export const P = (d) => `<path d="${d}"/>`;
export const O = (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
export const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
export const line = (d, w = 4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;

/**
 * Googly eye. Pupil hangs off-center at angle a and rolls around the middle of the disc.
 * o: { mood, lid (color), w (outline), k (pupil size), side: -1 left eye, 1 right eye }
 */
export function eye(x, y, r, a, o = {}) {
  const m = o.mood, w = o.w || 4.5, side = o.side || -1;
  let k = o.k || 0.5;
  if (m === 'shock') { r *= 1.18; k = 0.24; } else if (m === 'happy') { a = 270 + side * -14; k = 0.54; } else if (m === 'sad') { a = 90 + side * 24; k = 0.5; }
  const disc = `<circle r="${n(r)}" fill="${m === 'asleep' ? o.lid : '#fff'}" stroke="${INK}" stroke-width="${w}"/>`;
  let inner;
  if (m === 'asleep') {
    const s = n(r * 0.66);
    inner = line(`M${-s} ${n(r * 0.12)}Q0 ${n(r * 0.86)} ${s} ${n(r * 0.12)}`, w);
  } else {
    const pr = r * k, off = m === 'shock' ? r * 0.12 : Math.max(0, r - w / 2 - pr - r * 0.07), t = a * Math.PI / 180;
    inner = `<g class="pupil"><circle cx="${n(Math.cos(t) * off)}" cy="${n(Math.sin(t) * off)}" r="${n(pr)}" fill="${INK}"/></g>`;
    if (m === 'sad') inner += lid(r, side < 0 ? 172 : 212, side < 0 ? 328 : 368, o.lid, w);
    if (m === 'happy') inner += lid(r, 42, 138, o.lid, w * 0.85, 0.34);
  }
  return `<g class="eye" transform="translate(${n(x)} ${n(y)})">${disc}${inner}</g>`;
}
// A slice of the disc between two angles, used as an eyelid. bow bends the lid edge.
function lid(r, a1, a2, c, w, bow = 0) {
  const t1 = a1 * Math.PI / 180, t2 = a2 * Math.PI / 180, x1 = Math.cos(t1) * r, y1 = Math.sin(t1) * r, x2 = Math.cos(t2) * r, y2 = Math.sin(t2) * r;
  return `<path d="M${n(x1)} ${n(y1)}A${n(r)} ${n(r)} 0 0 1 ${n(x2)} ${n(y2)}Q${n((x1 + x2) / 2)} ${n((y1 + y2) / 2 - r * bow)} ${n(x1)} ${n(y1)}Z" fill="${c}" stroke="${INK}" stroke-width="${w}"/>`;
}

/** Mouth centered at x,y, half width w. kind is the face at rest; moods replace it. */
export function mouth(x, y, w, kind, mood, sw = 4.5) {
  const p = (d, f = 'none') => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${sw}"/>`;
  const X = (v) => n(x + v * w), Y = (v) => n(y + v * w);
  switch (mood || kind) {
    case 'happy': return p(`M${X(-1.15)} ${Y(-.5)}Q${X(0)} ${Y(-.15)} ${X(1.15)} ${Y(-.55)}Q${X(1.05)} ${Y(1)} ${X(0)} ${Y(1)}Q${X(-1.05)} ${Y(1)} ${X(-1.15)} ${Y(-.5)}Z`, INK) + `<ellipse cx="${X(.1)}" cy="${Y(.6)}" rx="${n(w * .52)}" ry="${n(w * .3)}" fill="#FF7FB0"/>`;
    case 'sad': return p(`M${X(-.9)} ${Y(.6)}Q${X(-.1)} ${Y(-.75)} ${X(.9)} ${Y(.5)}`);
    case 'shock': return `<ellipse cx="${x}" cy="${Y(.15)}" rx="${n(w * .58)}" ry="${n(w * .82)}" fill="${INK}" stroke="${INK}" stroke-width="${sw}"/><ellipse cx="${x}" cy="${Y(.6)}" rx="${n(w * .36)}" ry="${n(w * .28)}" fill="#FF7FB0"/>`;
    case 'asleep': return `<ellipse cx="${x}" cy="${Y(.1)}" rx="${n(w * .42)}" ry="${n(w * .3)}" fill="${INK}" stroke="${INK}" stroke-width="${sw * .8}"/>`;
    case 'smile': return p(`M${X(-1)} ${Y(-.3)}Q${X(.1)} ${Y(.9)} ${X(1)} ${Y(-.4)}`);
    case 'smirk': return p(`M${X(-1)} ${Y(.2)}Q${X(.3)} ${Y(.6)} ${X(1)} ${Y(-.5)}`);
    case 'flat': return p(`M${X(-.9)} ${Y(.15)}L${X(.9)} ${Y(-.12)}`);
    case 'wavy': return p(`M${X(-1.1)} ${Y(.1)}Q${X(-.7)} ${Y(-.6)} ${X(-.3)} ${Y(0)}T${X(.4)} ${Y(0)}T${X(1.1)} ${Y(-.1)}`);
    case 'tongue': return p(`M${X(0)} ${Y(.1)}L${X(.05)} ${Y(1)}Q${X(.45)} ${Y(1.5)} ${X(.8)} ${Y(.9)}L${X(.75)} ${Y(0)}Z`, '#FF7FB0') + p(`M${X(-1)} ${Y(.1)}Q${X(0)} ${Y(.35)} ${X(1.05)} ${Y(-.15)}`);
    case 'teeth': return p(`M${X(-1)} ${Y(-.4)}L${X(1)} ${Y(-.5)}Q${X(1.05)} ${Y(.5)} ${X(.8)} ${Y(.55)}L${X(-.85)} ${Y(.6)}Q${X(-1.1)} ${Y(.3)} ${X(-1)} ${Y(-.4)}Z`, '#fff') + `<path d="M${X(-.33)} ${Y(-.45)}V${Y(.55)}M${X(.33)} ${Y(-.45)}V${Y(.55)}" stroke="${INK}" stroke-width="${sw * .6}"/>`;
    case 'gap': return p(`M${X(-1)} ${Y(-.35)}Q${X(0)} ${Y(-.1)} ${X(1)} ${Y(-.45)}Q${X(.8)} ${Y(.75)} ${X(0)} ${Y(.75)}Q${X(-.85)} ${Y(.75)} ${X(-1)} ${Y(-.35)}Z`, INK) + `<path d="M${X(-.45)} ${Y(-.2)}L${X(-.4)} ${Y(.2)}L${X(.02)} ${Y(.22)}L${X(.05)} ${Y(-.2)}Z" fill="#fff"/>`;
    default: return p(`M${X(-.6)} ${Y(.3)}Q${X(0)} ${Y(-.4)} ${X(.6)} ${Y(.25)}`);
  }
}
/** A tear or drop of sweat. */
export const drop = (x, y, s, c = '#9FE0FF', w = 3.5) => `<path d="M${n(x)} ${n(y)}Q${n(x + s)} ${n(y + s * 1.3)} ${n(x + s * .9)} ${n(y + s * 1.8)}A${n(s * .92)} ${n(s * .92)} 0 1 1 ${n(x - s * .9)} ${n(y + s * 1.8)}Q${n(x - s)} ${n(y + s * 1.3)} ${n(x)} ${n(y)}Z" fill="${c}" stroke="${INK}" stroke-width="${w}"/>`;

export const svg = (vw, vh, body, attrs = '') => `<svg viewBox="0 0 ${vw} ${vh}" width="100%" height="100%" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" ${attrs}>${body}</svg>`;
export function box(cls, w, hgt, html) {
  const el = document.createElement('div');
  el.className = cls; el.style.width = w + 'rem'; el.style.height = hgt + 'rem'; el.innerHTML = html;
  return el;
}
