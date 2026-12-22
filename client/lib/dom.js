/** h('div.card.big', {onclick, style:{}, attrs}, ...children). Strings become text nodes, so names are always safe. `html:` is for your own SVG only. */
export function h(tag, props, ...kids) {
  if (props == null || typeof props !== 'object' || props.nodeType || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const parts = tag.split('.'), el = document.createElement(parts[0] || 'div');
  if (parts.length > 1) el.className = parts.slice(1).join(' ');
  for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') for (const s in v) { if (s.slice(0, 2) === '--') el.style.setProperty(s, v[s]); else el.style[s] = v[s]; }
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids); return el;
}
function add(el, kids) { for (const k of kids) { if (k == null || k === false || k === true) continue; if (Array.isArray(k)) add(el, k); else el.appendChild(k.nodeType ? k : document.createTextNode(String(k))); } }
export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
export function put(el, ...kids) { clear(el); add(el, kids); return el; }
export const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * Finger on an element, many at once (a real multi-touch controller). Works on iOS 12, which has no pointer events.
 * press(el, {down({x,y,dx,dy,w,h}), move(sameThing), up(sameThing)}). x,y are 0..1 inside el; dx,dy are px since the finger went down.
 * The class "is-down" is on el while it is held. Returns a function that removes it.
 */
export function press(el, { down, move, up } = {}) {
  let id = null, sx = 0, sy = 0, last = null;
  const at = (x, y) => { const r = el.getBoundingClientRect(); return (last = { x: (x - r.left) / (r.width || 1), y: (y - r.top) / (r.height || 1), dx: x - sx, dy: y - sy, w: r.width, h: r.height }); };
  const start = (i, x, y) => { if (id !== null) return; id = i; sx = x; sy = y; el.classList.add('is-down'); if (down) down(at(x, y)); };
  const drag = (i, x, y) => { if (i === id && move) move(at(x, y)); };
  const end = (i) => { if (id === null || (i !== id && i !== '*')) return; id = null; el.classList.remove('is-down'); if (up) up(last); };
  const L = [];
  const on = (t, n, f, o) => { t.addEventListener(n, f, o); L.push(() => t.removeEventListener(n, f, o)); };
  el.style.touchAction = 'none';
  const each = (f) => (e) => { if (e.cancelable) e.preventDefault(); for (let i = 0; i < e.changedTouches.length; i++) { const t = e.changedTouches[i]; f(t.identifier, t.clientX, t.clientY); } };
  on(el, 'touchstart', each(start), { passive: false }); on(el, 'touchmove', each(drag), { passive: false });
  on(el, 'touchend', each(end), { passive: false }); on(el, 'touchcancel', each(end), { passive: false });
  on(el, 'mousedown', (e) => { if (e.button) return; e.preventDefault(); start('m', e.clientX, e.clientY); });
  on(window, 'mousemove', (e) => drag('m', e.clientX, e.clientY)); on(window, 'mouseup', () => end('m'));
  on(window, 'blur', () => end('*')); on(document, 'visibilitychange', () => { if (document.hidden) end('*'); });
  on(el, 'contextmenu', (e) => e.preventDefault());
  return () => { end('*'); L.forEach((f) => f()); };
}
/** One line of text that shrinks to its box. Font size from CSS is the maximum. */
export function fitLine(el, min = 0.6) {
  el.style.whiteSpace = 'nowrap'; el.style.overflow = 'hidden'; el.style.paddingBottom = '.16em'; el.style.marginBottom = '-.16em'; // keeps the tails of g and y
  const run = () => { if (!el.isConnected) return; el.style.fontSize = ''; const full = parseFloat(getComputedStyle(el).fontSize); let k = 1; for (let i = 0; i < 5 && el.scrollWidth > el.clientWidth + 1 && k > min * 0.5; i++) { k *= Math.min(0.97, el.clientWidth / el.scrollWidth); el.style.fontSize = full * k + 'px'; } };
  requestAnimationFrame(run); if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  return el;
}
