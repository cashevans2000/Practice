// Fridge parts shared by the TV and the phone: magnets, paper, magnet-letter headings, drawings.
import { h } from '../../client/lib/ui.js';
import { paint, flatten, inkOf, widthOf } from './ink.js';

const K = '#1B1436';
const eye = (x, y, r, px, py) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${K}" stroke-width="4"/><circle cx="${x + px * r}" cy="${y + py * r}" r="${r * 0.48}" fill="${K}"/>`;
const S = `stroke="${K}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const MAGNETS = [
  `<path d="M50 6 62 36 95 38 69 58 78 91 50 72 22 91 31 58 5 38 38 36Z" fill="#FFC02E" ${S}/>${eye(39, 48, 12, 0.2, 0.3)}${eye(61, 51, 8, -0.3, -0.2)}`,
  `<path d="M16 12C10 58 42 92 88 84 92 80 92 74 88 71 58 70 40 48 34 12 28 6 20 6 16 12Z" fill="#FFE04A" ${S}/><path d="M15 14 34 12" ${S}/>${eye(33, 45, 9, 0.3, 0.3)}${eye(49, 61, 12, -0.2, 0.3)}`,
  `<path d="M50 94C20 74 10 52 14 34 32 22 68 22 86 34 90 52 80 74 50 94Z" fill="#F04A2A" ${S}/><path d="M28 28 38 10 50 22 62 8 72 28 50 34Z" fill="#5DB83C" ${S}/><path d="M30 68v2M52 80v2M69 66v2" stroke="#FFE98A" stroke-width="5" stroke-linecap="round"/>${eye(38, 50, 13, 0.1, 0.35)}${eye(64, 49, 9, 0.2, -0.3)}`,
  `<path d="M14 34C6 12 40 6 50 14 60 6 94 12 86 34L82 88H18Z" fill="#E9A85C" ${S}/><path d="M26 38C24 26 42 22 50 28 58 22 76 26 74 38L71 78H29Z" fill="#FFE9BF"/>${eye(38, 46, 9, -0.3, 0.2)}${eye(61, 49, 13, 0.2, 0.3)}<path d="M42 68q8 6 16 0" fill="none" ${S} />`,
  `<path d="M6 50C20 20 54 18 72 42L94 26 90 74 72 58C54 82 20 80 6 50Z" fill="#5AB8F5" ${S}/><path d="M50 32q10 18 0 36" fill="none" ${S}/>${eye(30, 46, 13, -0.1, 0.35)}`,
  `<path d="M50 8C22 8 12 40 14 60 16 82 32 94 50 94S84 82 86 60C88 40 78 8 50 8Z" fill="#fff" ${S}/><circle cx="50" cy="62" r="19" fill="#FFC02E" stroke="${K}" stroke-width="5"/>${eye(37, 37, 9, 0.3, 0.2)}${eye(61, 35, 13, -0.2, 0.3)}`,
  `<path d="M34 56H66V86Q66 94 50 94T34 86Z" fill="#FFF3DC" ${S}/><path d="M6 54C6 22 28 8 50 8S94 22 94 54Q50 66 6 54Z" fill="#FF7FB0" ${S}/><circle cx="50" cy="22" r="6" fill="#fff"/><circle cx="78" cy="42" r="6" fill="#fff"/>${eye(34, 44, 11, 0.2, 0.3)}${eye(60, 46, 8, 0.1, -0.4)}`,
  `<path d="M22 8H78V26H66V64Q66 94 38 94 12 94 10 68H28Q30 77 38 77 47 77 47 64V26H22Z" fill="#7A5BE0" ${S}/>${eye(43, 30, 11, 0.3, 0.3)}${eye(66, 24, 8, -0.3, 0.2)}`,
  `<path d="M6 66 58 14Q92 22 94 58L94 84H6Z" fill="#FFC02E" ${S}/><path d="M6 66H94" ${S}/><circle cx="26" cy="76" r="4" fill="${K}"/><circle cx="74" cy="77" r="5" fill="${K}"/>${eye(50, 46, 12, -0.2, 0.3)}${eye(74, 42, 9, 0.2, 0.3)}`,
  `<path d="M36 94V66H26Q10 66 10 46 10 36 18 36T26 46V50H36V22Q36 8 50 8T64 22V58H74V44Q74 34 82 34T90 44Q90 74 72 74H64V94Z" fill="#2FA66E" ${S}/>${eye(43, 30, 8, 0.3, 0.2)}${eye(58, 34, 11, -0.2, 0.3)}`,
];
export function magnet(i, size, cls) {
  const n = MAGNETS.length;
  return h('div.ua-magnet', { class: cls || '', style: { width: size + 'rem', height: size + 'rem' }, 'aria-hidden': 'true', html: `<svg viewBox="0 0 100 100" width="100%" height="100%">${MAGNETS[((i % n) + n) % n]}</svg>` });
}

const LETTER = ['#F04A2A', '#FFC02E', '#5AB8F5', '#FF7FB0', '#FFFFFF', '#9B7BF0'];
/** A heading made of plastic magnet letters. */
export function letters(text, tag = 'h1') {
  let n = 0;
  return h(tag + '.ua-letters', { 'aria-label': text }, text.split(' ').map((w) => h('span.ua-word', { 'aria-hidden': 'true' }, w.split('').map((c) => { const i = n++; return h('span.ua-letter', { 'data-c': c, style: { color: LETTER[(i * 5 + text.length) % 6], transform: `rotate(${((i * 47) % 13) - 6}deg) translateY(${((i * 29) % 7 - 3) / 60}em)` } }, c); }))));
}

/**
 * A drawing on a canvas that fills its square box, sharp at any size.
 * d = {strokes, pair}. replay: ms the drawing should take to draw itself. onTip(x, y, color) follows the pen in 0..1.
 */
export function picture(d, { replay = 0, onTip, onDone } = {}) {
  const c = h('canvas.ua-pic');
  let px = 0, busy = false;
  const g = c.getContext('2d');
  function size() {
    const w = Math.round(c.clientWidth * Math.min(3, window.devicePixelRatio || 1));
    if (!w) return false;
    px = c.width = c.height = w;
    return true;
  }
  const units = () => g.setTransform(px / 1000, 0, 0, px / 1000, 0, 0);
  const still = () => { units(); d.strokes.forEach((s) => paint(g, s, d.pair)); };
  function play() {
    const lines = d.strokes.map(flatten);
    // Every stroke costs its length plus a little pen-lift, so dots still get their moment.
    const cost = lines.map((l) => l.length / 2 + 6);
    const total = cost.reduce((a, b) => a + b, 0);
    const ms = Math.min(replay, 500 + total * 6);
    let i = 0, k = 0, spent = 0, t0 = 0;
    busy = true;
    const frame = (now) => {
      if (!c.isConnected) return;
      if (!t0) t0 = now;
      const goal = Math.min(1, (now - t0) / ms) * total;
      units();
      g.lineCap = g.lineJoin = 'round';
      while (i < lines.length) {
        const l = lines[i], n = l.length / 2, s = d.strokes[i];
        const to = Math.min(n - 1, Math.floor(goal - spent));
        if (to > k || (k === 0 && to === 0)) {
          g.strokeStyle = inkOf(d.pair, s[0]); g.lineWidth = widthOf(s[0], s[1]);
          g.beginPath(); g.moveTo(l[k * 2], l[k * 2 + 1]);
          for (let j = k + 1; j <= to; j++) g.lineTo(l[j * 2], l[j * 2 + 1]);
          if (to === k) g.lineTo(l[k * 2] + 0.01, l[k * 2 + 1]);
          g.stroke();
          k = to;
          if (onTip) onTip(l[k * 2] / 1000, l[k * 2 + 1] / 1000, inkOf(d.pair, s[0]));
        }
        if (goal - spent < cost[i] && goal < total) break;
        spent += cost[i]; i++; k = 0;
      }
      if (i < lines.length) requestAnimationFrame(frame);
      else { busy = false; size(); still(); if (onDone) onDone(); }
    };
    requestAnimationFrame(frame);
  }
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tries = 0;
  const start = () => {
    if (!c.isConnected || !size()) { if (tries++ < 60) requestAnimationFrame(start); return; }
    if (replay && !calm && d.strokes.length) play(); else { still(); if (onDone) onDone(); }
  };
  requestAnimationFrame(start);
  const again = () => { if (!c.isConnected) { window.removeEventListener('resize', again); return; } setTimeout(() => { if (!busy && c.isConnected && size()) still(); }, 60); };
  window.addEventListener('resize', again);
  return c;
}
