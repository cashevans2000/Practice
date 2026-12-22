// The drawing pad. Knows about fingers and pixels, nothing about the game.
import { h } from '../../client/lib/ui.js';
import { session } from '../../client/lib/store.js';
import { LO, HI, MAX_POINTS, MAX_STROKES, paint, simplify, countPoints } from './ink.js';

const CLEAR = 0; // a marker in the history: everything before it is wiped (and undo brings it back)
const STORE = 'ugly_pad';

/** The history lives here too, so it survives a rebuilt screen; sessionStorage lets it survive a page refresh. */
let memory = { key: null, hist: [] };
export function recall(key) {
  if (memory.key === key) return memory.hist;
  const s = session.get(STORE);
  memory = { key, hist: s && s.key === key && Array.isArray(s.hist) ? s.hist.filter((x) => x === CLEAR || (Array.isArray(x) && x.length >= 4)) : [] };
  return memory.hist;
}
/** What is on the page right now. */
export function drawing(key) {
  const hist = recall(key);
  return hist.slice(hist.lastIndexOf(CLEAR) + 1);
}

const own = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); return () => el.removeEventListener(type, fn, opts); };
const HARD = { passive: false };

/** createPad({key, pair, onChange(), onFull()}) -> {el, setColor, setSize, undo, clear, load, resize(px), canUndo(), empty(), destroy()} */
export function createPad({ key, pair, onChange, onFull }) {
  recall(key);
  const view = h('canvas.ua-canvas', { 'aria-label': 'Drawing pad' });
  const el = h('div.ua-pad', view);
  const g = view.getContext('2d');
  // Everything finished is kept on a second canvas, so a frame only has to paint the live stroke.
  const done = document.createElement('canvas');
  const dg = done.getContext('2d');
  let px = 0, color = 0, pen = 1;
  let live = null; // {id, raw: [x,y,...] in page units, color, size, lastX, lastY}
  let dirty = false, raf = 0, dead = false, lastPen = 0;
  const offs = [];

  const strokes = () => drawing(key);
  const units = (c) => c.setTransform(px / 1000, 0, 0, px / 1000, 0, 0);

  function rebuild() {
    if (!px) return;
    dg.setTransform(1, 0, 0, 1, 0, 0);
    dg.fillStyle = '#FFFFFF';
    dg.fillRect(0, 0, px, px);
    units(dg);
    strokes().forEach((s) => paint(dg, s, pair));
    show();
  }
  function show() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(done, 0, 0);
    if (live) { units(g); paint(g, [live.color, live.size].concat(live.raw), pair); }
  }
  function later() {
    if (dirty) return;
    dirty = true;
    raf = requestAnimationFrame(() => { dirty = false; if (!dead) show(); });
  }
  function resize(css) {
    const next = Math.round(css * Math.min(3, window.devicePixelRatio || 1));
    view.style.width = view.style.height = css + 'px';
    if (next === px) return;
    px = view.width = view.height = done.width = done.height = next;
    rebuild();
  }
  function changed() { session.set(STORE, memory); onChange(); }

  // ---- strokes ----
  function begin(id, x, y) {
    const now = strokes();
    if (now.length >= MAX_STROKES || countPoints(now) >= MAX_POINTS - 4) { onFull(); return; }
    live = { id, raw: [], color, size: pen, lastX: -1e4, lastY: -1e4, thin: 400 };
    add(x, y);
  }
  function add(x, y, last) {
    if (!live) return;
    const r = view.getBoundingClientRect();
    if (!r.width) return;
    const dx = x - live.lastX, dy = y - live.lastY;
    if (dx * dx + dy * dy < (last ? 0.5 : 4)) return; // under 2px is just a finger breathing
    live.lastX = x; live.lastY = y;
    live.raw.push(Math.max(LO, Math.min(HI, (x - r.left) / r.width * 1000)), Math.max(LO, Math.min(HI, (y - r.top) / r.height * 1000)));
    if (live.raw.length / 2 > live.thin) { live.raw = simplify(live.raw, 1, 24); live.thin = live.raw.length / 2 + 400; } // endless scribbles stay fast
    later();
  }
  function finish() {
    if (!live) return;
    const l = live;
    live = null;
    if (!l.raw.length) return;
    let room = MAX_POINTS - countPoints(strokes());
    let pts = simplify(l.raw, 1.3, 30);
    if (pts.length / 2 > room) pts = simplify(l.raw, 4, 60);
    if (pts.length / 2 > room) { pts = pts.slice(0, room * 2); onFull(); }
    const s = [l.color, l.size].concat(pts);
    memory.hist.push(s);
    units(dg);
    paint(dg, s, pair);
    show();
    changed();
  }
  function drop() { live = null; later(); }

  // ---- fingers. One at a time: the first one draws, the rest are ignored. ----
  const palm = (w, hgt) => Math.max(w || 0, hgt || 0) > 72;
  if (window.PointerEvent) {
    offs.push(own(view, 'pointerdown', (e) => {
      if (live || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.pointerType === 'pen') lastPen = Date.now();
      if (e.pointerType === 'touch' && (palm(e.width, e.height) || Date.now() - lastPen < 3000)) return;
      e.preventDefault();
      begin(e.pointerId, e.clientX, e.clientY);
      try { view.setPointerCapture(e.pointerId); } catch (x) { /* it is already gone */ }
    }));
    offs.push(own(view, 'pointermove', (e) => {
      if (!live || e.pointerId !== live.id) return;
      e.preventDefault();
      let list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if (!list || !list.length) list = [e];
      for (let i = 0; i < list.length; i++) add(list[i].clientX, list[i].clientY);
    }));
    const up = (e) => { if (live && e.pointerId === live.id) { if (e.type === 'pointerup') add(e.clientX, e.clientY, true); finish(); } };
    offs.push(own(window, 'pointerup', up), own(window, 'pointercancel', up));
    offs.push(own(view, 'lostpointercapture', (e) => { if (live && e.pointerId === live.id) finish(); }));
  } else {
    const find = (e) => { for (let i = 0; i < e.changedTouches.length; i++) if (live && e.changedTouches[i].identifier === live.id) return e.changedTouches[i]; return null; };
    offs.push(own(view, 'touchstart', (e) => { const t = e.changedTouches[0]; if (live || palm(t.radiusX * 2, t.radiusY * 2)) return; begin(t.identifier, t.clientX, t.clientY); }, HARD));
    offs.push(own(view, 'touchmove', (e) => { const t = find(e); if (t) add(t.clientX, t.clientY); }, HARD));
    offs.push(own(view, 'touchend', (e) => { const t = find(e); if (t) { add(t.clientX, t.clientY, true); finish(); } }, HARD));
    offs.push(own(view, 'touchcancel', (e) => { if (find(e)) finish(); }, HARD));
    offs.push(own(view, 'mousedown', (e) => { if (!live && e.button === 0) { e.preventDefault(); begin('mouse', e.clientX, e.clientY); } }));
    offs.push(own(window, 'mousemove', (e) => { if (live && live.id === 'mouse') add(e.clientX, e.clientY); }));
    offs.push(own(window, 'mouseup', (e) => { if (live && live.id === 'mouse') { add(e.clientX, e.clientY, true); finish(); } }));
  }
  // The page itself must hold still: no scrolling, pull-to-refresh, pinching, magnifier or text selection.
  const still = (e) => { if (e.cancelable) e.preventDefault(); };
  offs.push(own(view, 'touchstart', still, HARD), own(document, 'touchmove', still, HARD));
  offs.push(own(document, 'gesturestart', still, HARD), own(document, 'selectstart', still), own(view, 'contextmenu', still), own(view, 'dragstart', still));
  // A call, a notification, the app switcher: keep what was drawn so far.
  offs.push(own(document, 'visibilitychange', () => { if (document.hidden) finish(); }), own(window, 'pagehide', finish));

  return {
    el,
    setColor(c) { color = c; }, setSize(s) { pen = s; },
    get color() { return color; }, get size() { return pen; },
    undo() { if (live) return drop(); if (!memory.hist.length) return; memory.hist.pop(); rebuild(); changed(); },
    clear() { finish(); if (!strokes().length) return; memory.hist.push(CLEAR); const cut = memory.hist.indexOf(CLEAR); if (memory.hist.filter((x) => x === CLEAR).length > 3) memory.hist.splice(0, cut + 1); rebuild(); changed(); },
    /** Strokes from the server, for a phone that lost its memory. Never overwrites local work. */
    load(list) { if (memory.hist.length || !Array.isArray(list) || !list.length) return; memory.hist = list; rebuild(); session.set(STORE, memory); },
    canUndo: () => memory.hist.length > 0,
    empty: () => !strokes().length,
    finish, resize,
    destroy() { finish(); dead = true; cancelAnimationFrame(raf); offs.forEach((f) => f()); },
  };
}
