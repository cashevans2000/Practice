import { avatar } from './avatars.js';
import { doodad, DOODADS } from './art.js';

/**
 * h('div.card.big', {onclick, style:{}, attrs}, ...children) builds a DOM node.
 * Strings become text nodes, so player text is always safe. Never use innerHTML with player text.
 */
export function h(tag, props, ...kids) {
  if (props == null || typeof props !== 'object' || props.nodeType || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const parts = tag.split('.');
  const el = document.createElement(parts[0] || 'div');
  if (parts.length > 1) el.className = parts.slice(1).join(' ');
  for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') for (const s in v) { if (s.slice(0, 2) === '--') el.style.setProperty(s, v[s]); else el.style[s] = v[s]; }
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v; // trusted, authored markup only (SVG art)
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
function add(el, kids) { for (const k of kids) { if (k == null || k === false || k === true) continue; if (Array.isArray(k)) add(el, k); else el.appendChild(k.nodeType ? k : document.createTextNode(String(k))); } }
export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
export function put(el, ...kids) { clear(el); add(el, kids); return el; }

/** True when the person asked their device for less motion. Skip shakes, drops and confetti then. */
export function calm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

// ---------- text that fits ----------
const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('20px "Bowlby One"'), document.fonts.load('800 20px "Bricolage Grotesque Variable"')]).catch(() => {}) : Promise.resolve();
const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
/** Calls run() when el is on screen with a real size, again when the fonts land, and when its text changes. */
function whenLaidOut(el, run) {
  let tries = 0, queued = false, sizing = false;
  const go = () => {
    queued = false;
    if (!el.isConnected || !el.clientWidth) { if (tries++ < 40) setTimeout(ask, 50); return; }
    tries = 0; sizing = true; run(); sizing = false;
  };
  const ask = () => { if (queued || sizing) return; queued = true; requestAnimationFrame(go); };
  ask();
  fonts.then(ask);
  if (window.MutationObserver) new MutationObserver(ask).observe(el, { childList: true, characterData: true, subtree: true });
  el.refit = ask;
}
/**
 * Shrink text until it fits its own box. The element needs a fixed height (or max-height) and width. max/min in rem.
 * Long words shrink instead of being chopped in half; they only break when even `min` is too big.
 * Runs again by itself when the text changes. Call el.refit() if you change the size of the box.
 */
export function fit(el, max, min = 1) {
  const over = () => {
    if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) return true;
    // A centered flex box spills over its top edge, which scrollHeight does not count.
    if (!/flex|grid/.test(getComputedStyle(el).display) || !el.firstChild) return false;
    const r = document.createRange(); r.selectNodeContents(el);
    const k = el.getBoundingClientRect().height / (el.offsetHeight || 1) || 1;
    return r.getBoundingClientRect().height / k > el.clientHeight + 2;
  };
  const search = () => {
    let lo = min, hi = max;
    el.style.fontSize = hi + 'rem';
    if (!over()) return true;
    el.style.fontSize = lo + 'rem';
    if (over()) return false;
    for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; el.style.fontSize = mid + 'rem'; if (over()) hi = mid; else lo = mid; }
    el.style.fontSize = lo + 'rem';
    return true;
  };
  whenLaidOut(el, () => {
    el.style.wordBreak = 'normal'; el.style.overflowWrap = el.style.wordWrap = 'normal';
    if (search()) return;
    el.style.wordBreak = 'break-word'; el.style.overflowWrap = el.style.wordWrap = 'break-word';
    search();
  });
  return el;
}
/**
 * One line of text (a name) that shrinks to the width it is given. If it would get unreadably small it takes two lines instead.
 * floor in rem: default 1.4 on the TV, .75 on a phone. Font size comes from CSS and is the largest it will be.
 */
export function fitName(el, floor) {
  if (floor == null) floor = document.body.classList.contains('tv') ? 1.4 : 0.75;
  el.classList.add('fit-name');
  whenLaidOut(el, () => {
    el.style.fontSize = ''; el.classList.remove('two-lines');
    const full = parseFloat(getComputedStyle(el).fontSize), low = Math.min(full, floor * remPx());
    let k = el.clientWidth / Math.max(1, el.scrollWidth);
    if (k >= 1) return;
    k *= 0.975; // rounding: a name that is half a pixel too wide already gets dots
    for (let i = 0; i < 4 && el.scrollWidth > el.clientWidth && full * k > low; i++) { el.style.fontSize = Math.max(low, full * k) / remPx() + 'rem'; k *= 0.97; }
    if (el.scrollWidth <= el.clientWidth) return;
    el.style.fontSize = low / remPx() + 'rem';
    el.classList.add('two-lines');
  });
  return el;
}

/** A player's face with their name under it. p may be undefined for someone who left. width (rem) gives a long name more room. */
export function face(p, { size = 5, name = true, mood, width = size * 1.35 } = {}) {
  p = p || { name: '???', avatar: 'duck' };
  return h('div.face', { style: { width: width + 'rem' } }, avatar(p.avatar, { size, mood }), name ? fitName(h('div.face-name', p.name)) : null);
}

/** TV: a row of faces that hop up when that player has finished. Returns {el, set(doneIds)}. */
export function doneRow(ctx, ids, done = []) {
  const map = {};
  const width = Math.min(10.5, 88 / Math.max(ids.length, 1) - 0.8); // 10 people fill one line of the TV
  const el = h('div.done-row', ids.map((id) => (map[id] = h('div.done-seat', face(ctx.player(id), { size: 4.6, width })))));
  let prev = null;
  const set = (list) => {
    for (const id of ids) {
      const on = list.indexOf(id) >= 0;
      map[id].classList.toggle('is-done', on);
      if (on && prev && prev.indexOf(id) < 0) ctx.sfx('submit');
    }
    prev = list.slice();
  };
  set(done);
  return { el, set };
}

/** TV: animated standings from Game.board(). Shows old order first, then adds points and re-sorts. Fills the height of the stage. */
export function scoreboard(root, rows, ctx, { title = 'Scores' } = {}) {
  const n = Math.max(rows.length, 1);
  const room = 40.5; // stage height left under the title
  const H = Math.min(8.6, room / n); // height of one row with its gap
  const gap = Math.max(0.45, H * 0.13), font = Math.min(3.6, H * 0.5);
  const before = rows.slice().sort((a, b) => (b.score - b.gain) - (a.score - a.gain));
  const list = h('div.sb-list', { style: { height: n * H - gap + 'rem', marginTop: (room - n * H) * 0.4 + 'rem' } });
  const els = {};
  before.forEach((r, i) => {
    const p = ctx.player(r.id) || { name: '???', avatar: 'duck' };
    const score = h('div.sb-score', { style: { fontSize: font * 1.12 + 'rem', minWidth: font * 3.6 + 'rem' } }, String(r.score - r.gain));
    const el = h('div.sb-row', { style: { height: H - gap + 'rem', fontSize: font + 'rem', transform: `translateY(${i * H}rem)` } }, h('div.sb-face', avatar(p.avatar, { size: H - gap - 0.7 })), fitName(h('div.sb-name', p.name)), r.gain ? h('div.sb-gain', (r.gain > 0 ? '+' : '') + r.gain) : null, score);
    els[r.id] = { el, score };
    list.appendChild(el);
  });
  put(root, h('div.sb', h('h2.sb-title', title), list));
  ctx.after(700, () => { if (rows.some((r) => r.gain)) ctx.sfx('point'); rows.forEach((r) => { els[r.id].el.classList.add('show-gain'); countUp(els[r.id].score, r.score - r.gain, r.score, 800); }); });
  ctx.after(1700, () => { ctx.sfx('whoosh'); rows.forEach((r, i) => { els[r.id].el.style.transform = `translateY(${i * H}rem)`; els[r.id].el.classList.toggle('is-first', r.rank === 1 && r.score > 0); }); });
}
export function countUp(el, from, to, ms) {
  const t0 = Date.now();
  const step = () => { const k = Math.min(1, (Date.now() - t0) / ms); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  step();
}

// ---------- bits of junk ----------
const INK = '#1B1436';
/** One small random thing from the bottom of the drawer. size in rem. */
export function scrap(size = 2.6, i = Math.floor(Math.random() * DOODADS.length)) { return doodad(DOODADS[i % DOODADS.length], size); }
/** TV: junk rains down over the whole stage, once. Draws nothing for people who asked for less motion. */
export function confetti(root, { n = 46, make = scrap } = {}) {
  if (calm()) return null;
  const el = h('div.confetti', { 'aria-hidden': 'true' });
  for (let i = 0; i < n; i++) {
    const far = Math.random();
    el.appendChild(h('div.confetti-bit', { style: { left: Math.random() * 100 + '%', animationDelay: Math.random() * 1.6 + 's', animationDuration: 2.4 + far * 2 + 's' } }, h('div.confetti-spin', { style: { animationDuration: 0.9 + Math.random() * 1.8 + 's', animationDirection: i % 2 ? 'reverse' : 'normal' } }, make(2.8 + far * 2.6, i))));
  }
  root.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 7000);
  return el;
}
/** A paper crown. n > 1 prints how many games this player has won tonight. size in rem. */
export function crown(size = 2.6, n = 0) {
  return h('div.crown', { style: { width: size + 'rem', height: size * 0.78 + 'rem' }, 'aria-label': n > 1 ? n + ' wins' : 'Winner', html: `<svg viewBox="0 0 64 50" width="100%" height="100%"><path d="M5 45V9L19 23 32 4 45 23 59 9V45Z" fill="#FFC02E" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${n > 1 ? '' : `<path d="M14 37H50" stroke="${INK}" stroke-width="4" stroke-dasharray="5 6"/>`}</svg>` }, n > 1 ? h('b', { style: { fontSize: size * 0.42 + 'rem' } }, String(n)) : null);
}
/** A strip from a label maker: white letters punched into dark tape. color: 'ink' | 'tomato' | 'mustard'. */
export function tape(text, color = 'ink') { return h('span.tape', { class: 'tape-' + color }, text); }

// ---------- phone parts ----------
/** Phone: text box with a counter and a send button. onSend(text) should ctx.send(...). Draft survives reconnects. */
export function textEntry({ placeholder = '', max = 60, button = 'Send it', onSend, multiline = true, value = '' }) {
  const box = h(multiline ? 'textarea.entry-box' : 'input.entry-box', { placeholder, maxlength: String(max), rows: multiline ? '3' : null, autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'send', 'aria-label': placeholder || 'Your answer' });
  box.value = value;
  const count = h('div.entry-count', String(max - value.length));
  const go = h('button.btn.btn-main', { type: 'button', disabled: !value.trim(), onclick: send }, button);
  const err = h('div.entry-err', { role: 'alert' });
  function send() { const t = box.value.trim(); if (!t) return; err.textContent = ''; onSend(t); }
  box.addEventListener('input', () => { count.textContent = String(max - box.value.length); go.disabled = !box.value.trim(); err.textContent = ''; });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  const el = h('div.entry', h('div.entry-wrap', box, count), err, go);
  keepAboveKeyboard(box, go);
  el.box = box;
  el.error = (msg) => { err.textContent = msg; };
  return el;
}
/** Phone: when `box` gets focus, scroll so that `target` (the send button) is not hidden behind the keyboard. */
export function keepAboveKeyboard(box, target) {
  const vv = window.visualViewport;
  const look = () => {
    if (document.activeElement !== box || !target.isConnected) return;
    const bottom = vv ? vv.height + vv.offsetTop : window.innerHeight;
    const over = target.getBoundingClientRect().bottom + 10 - bottom, room = box.getBoundingClientRect().top - (vv ? vv.offsetTop : 0) - 8;
    if (over > 0) window.scrollBy(0, Math.min(over, Math.max(0, room)));
  };
  box.addEventListener('focus', () => { [120, 350, 700].forEach((ms) => setTimeout(look, ms)); });
}
/** Phone: big buttons. options: [{value, label, disabled, note}]. onPick(value). Locks after one tap unless multi. */
export function choices(options, onPick, { multi = false, columns = 1 } = {}) {
  const el = h('div.choices', { class: columns > 1 ? 'cols-' + columns : '' });
  options.forEach((o) => {
    const b = h('button.btn.choice', { type: 'button', disabled: !!o.disabled, onclick: () => {
      if (el.locked) return;
      if (!multi) { el.locked = true; [].forEach.call(el.children, (c) => { c.disabled = true; }); b.classList.add('picked'); }
      onPick(o.value, b);
    } }, h('span', o.label), o.note ? h('small', o.note) : null);
    el.appendChild(b);
  });
  return el;
}
/** Phone: "you're done, look up" screen. */
export function waiting(title, note, extra) { return h('div.waiting', extra || null, h('h2', title), note ? h('p', note) : null); }
/** Phone: heading + optional prompt card above the controls. */
export function ask(title, prompt) { return h('div.ask', h('h2.ask-title', title), prompt ? h('div.ask-card', prompt) : null); }
