// The fortune cookie: two halves that fit together along a zigzag, so it can crack open.
const INK = '#1B1436', DOUGH = '#EE9A3A', DARK = '#A9551A', LIGHT = '#FFCB82';
const SEAM = 'L207 128 L186 108 L213 84 L187 62 L200 38';
const HALF = [
  { edge: 'M200 38 C112 14 22 76 20 165 C18 228 84 246 128 217 C164 193 188 170 200 146', fold: 'M44 196 C58 160 120 158 152 194 C118 224 62 232 44 196Z', crease: 'M168 56 C118 66 78 96 66 140', eye: [128, 118], look: [134, 124], dots: '<circle cx="92" cy="92" r="4"/><circle cx="58" cy="158" r="3.5"/><circle cx="166" cy="162" r="4"/>' },
  { edge: 'M200 38 C288 14 378 76 380 165 C382 228 316 246 272 217 C236 193 212 170 200 146', fold: 'M356 196 C342 160 280 158 248 194 C282 224 338 232 356 196Z', crease: 'M232 56 C282 66 322 96 334 140', eye: [272, 118], look: [264, 112], dots: '<circle cx="312" cy="96" r="4"/><circle cx="344" cy="160" r="3.5"/><circle cx="238" cy="160" r="4"/>' },
];
function half(i, eyes) {
  const s = HALF[i], e = s.eye, l = s.look;
  return `<g class="fo-half fo-half${i}">` +
    `<path d="${s.edge} ${SEAM}Z" fill="${DOUGH}"/>` +
    `<path d="${s.fold}" fill="${DARK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` +
    `<path d="${s.crease}" fill="none" stroke="${LIGHT}" stroke-width="11" stroke-linecap="round"/><g fill="${DARK}">${s.dots}</g>` +
    `<path class="fo-seam" d="M200 146 ${SEAM}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<path d="${s.edge}" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>` +
    (eyes ? `<g class="fo-eye"><circle cx="${e[0]}" cy="${e[1]}" r="27" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="${l[0]}" cy="${l[1]}" r="12" fill="${INK}"/></g>` : '') + '</g>';
}
/** width in rem. class "is-cracked" shows the crack, "is-open" throws the halves apart. */
export function cookie(ctx, width, { eyes = true, crumbs = false } = {}) {
  let bits = '';
  if (crumbs) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.2, r = 130 + (i * 47) % 110, s = 7 + (i * 5) % 9;
      bits += `<g class="fo-crumb" style="--x:${Math.round(Math.cos(a) * r * 1.5)}px;--y:${Math.round(Math.sin(a) * r * 0.8)}px;--r:${(i * 83) % 360}deg"><path d="M${200 - s} ${104 + s * 0.6} L${200 - s * 0.3} ${104 - s} L${200 + s} ${104 - s * 0.2} L${200 + s * 0.4} ${104 + s}Z" fill="${i % 3 ? DOUGH : LIGHT}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`;
    }
  }
  // The white die-cut edge is a fat white line behind both halves.
  const rim = `<g class="fo-rim" fill="#fff" stroke="#fff" stroke-width="26" stroke-linejoin="round"><g class="fo-half fo-half0"><path d="${HALF[0].edge} ${SEAM}Z"/></g><g class="fo-half fo-half1"><path d="${HALF[1].edge} ${SEAM}Z"/></g></g>`;
  return ctx.h('div.fo-cookie', { style: { width: width + 'rem', height: width * 0.65 + 'rem' }, html: `<svg viewBox="0 0 400 260" width="100%" height="100%" aria-hidden="true">${rim}${bits}${half(0, eyes)}${half(1, eyes)}</svg>` });
}
/** The question with its blank drawn as a line, or filled in. */
export function sentence(ctx, q, fill) {
  const p = q.split('____');
  return [p[0], fill ? ctx.h('span.fo-fill', fill) : ctx.h('span.fo-blank', { 'aria-label': 'blank' }), p[1]];
}
