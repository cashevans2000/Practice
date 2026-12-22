import './phone.css';
import { treasure } from './art.js';
import * as I from '../../client/lib/audio/synth.js';
const TILE = ['#E4572E', '#17A398', '#F2B632', '#5B7FDB', '#E86A92', '#7BB342'], NS = 'http://www.w3.org/2000/svg';
const el = (n, a, ...kids) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); kids.forEach((k) => e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k)); return e; };
const svg = (...k) => el('svg', { viewBox: '0 0 160 124', class: 'dw-svg' }, ...k), tx = (e, s) => e.setAttribute('transform', s), cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const ICON = ['<path d="M12 2C17 9 20 12 20 16a8 8 0 0 1-16 0C4 12 7 9 12 2Z"/>', '<path d="M7 3L1 9l6 6v-4h9V7H7ZM17 9v4H8v4h9v4l6-6Z"/>', '<path d="M4 3l9 9 7-9 2 2-7 9 3 3a4 4 0 1 1-3 3l-3-4-3 4a4 4 0 1 1-3-3l3-3L2 5Z"/>'];

export default function start(ctx) {
  const { h, put, clear, press, fitLine, send, buzz } = ctx, root = ctx.root; root.classList.add('dw-p'); ctx.background('#243049');
  let S = {}, mode = '', tiles = [], order = null, raf = 0, last = 0, dead = false, evEl = null, evId = 0, tick = null, clockEl = null, clockEnd = 0, screws = null;
  const T = () => Date.now() / 1000;
  const note = (fn) => { const b = ctx.audioOut(); if (b) try { fn(b.ctx, b.out, b.ctx.currentTime + 0.002); } catch (e) { /* silent phone */ } };
  const S1 = { clunk: () => note((c, o, t) => { I.knock(c, o, t, 0.9, { f: 300 }); I.tin(c, o, t + 0.01, 0.4, { f: 420, d: 0.08 }); }), click: (k) => note((c, o, t) => I.knock(c, o, t, 0.5, { f: 900 + (k || 0) * 90 })), pump: (k) => note((c, o, t) => { I.squeak(c, o, t, 0.6, { f: 320 + k * 70 }); I.kick(c, o, t, 0.4); }), charge: (k) => note((c, o, t) => I.pop(c, o, t, 0.4, { f: 240 + k * 420 })), did: () => note((c, o, t) => { I.knock(c, o, t, 0.8, { f: 520 }); I.tine(c, o, t + 0.03, 0.6, { f: 880, len: 0.15 }); }), slip: () => note((c, o, t) => { I.slide(c, o, t, 0.35, { from: 700, to: 90, len: 0.35, cut: 1400 }); I.pop(c, o, t + 0.3, 0.7, { f: 200 }); }), chain: () => note((c, o, t) => { I.wind(c, o, t, 0.8, { from: 900, to: 200, len: 0.7, peak: 0.2 }); I.coin(c, o, t, 0.6, { f: 700, d: 0.5 }); }), screw: () => note((c, o, t) => I.squeak(c, o, t, 0.35, { f: 900 })), tap: () => note((c, o, t) => I.clap(c, o, t, 0.6)) };
  const anim = (e, frames, ms) => { if (e && e.animate && !ctx.calm()) e.animate(frames, { duration: ms, easing: 'ease-out' }); };

  // ---------- the toys. Each gets (tile, c, fire) and returns {node, set(v), step(dt)} ----------
  const KIND = {
    hold(t, c, fire) {
      const ring = el('circle', { cx: 80, cy: 62, r: 50, class: 'dw-ring', 'stroke-dasharray': 314, 'stroke-dashoffset': 314, transform: 'rotate(-90 80 62)' }), cap = el('g', {}, el('circle', { cx: 80, cy: 58, r: 38, fill: '#FFF3DC' }), el('ellipse', { cx: 70, cy: 44, rx: 15, ry: 8, fill: '#fff' }));
      let k = 0, on = false, beep = 0; const n = svg(el('circle', { cx: 80, cy: 62, r: 50, class: 'dw-dark' }), ring, el('circle', { cx: 80, cy: 65, r: 39, fill: '#C9A777' }), cap);
      press(t, { down() { on = true; S1.clunk(); }, up() { on = false; } });
      return { n, step(dt) { if (on && k >= 0) { k += dt / 0.95; if (k > beep) { beep += 0.2; S1.charge(k); } if (k >= 1) { k = -1; fire(1); S1.did(); } } if (!on) { k = Math.max(0, k < 0 ? 0 : k - dt * 3); beep = 0; } ring.setAttribute('stroke-dashoffset', 314 * (1 - (k < 0 ? 1 : k))); tx(cap, on ? 'translate(0 7)' : ''); } };
    },
    pump(t, c, fire) {
      const rod = el('g', {}, el('rect', { x: 74, y: 22, width: 12, height: 60, fill: '#D9DFE8' }), el('rect', { x: 40, y: 8, width: 80, height: 22, rx: 11, fill: '#FFF3DC' })), liq = el('rect', { x: 48, y: 116, width: 64, height: 0, fill: '#FFE066' });
      let k = 0, y = 0, idle = 0; const n = svg(rod, el('rect', { x: 40, y: 54, width: 80, height: 68, rx: 8, class: 'dw-dark' }), liq);
      press(t, { down() { y = 1; idle = 0; k++; S1.pump(k); buzz(8); if (k >= 6) { k = 0; fire(1); S1.did(); anim(n, [{ transform: 'scale(1.08,.94)' }, { transform: 'none' }], 200); } } });
      return { n, step(dt) { y = Math.max(0, y - dt * 7); idle += dt; if (idle > 1.4 && k > 0) k = Math.max(0, k - dt * 5); tx(rod, 'translate(0 ' + y * 26 + ')'); const q = 60 * Math.min(1, k / 6); liq.setAttribute('height', q); liq.setAttribute('y', 118 - q); } };
    },
    crank(t, c, fire) {
      const arm = el('g', {}, el('rect', { x: -9, y: -9, width: 60, height: 18, rx: 9, fill: '#D9DFE8' }), el('circle', { cx: 44, cy: 0, r: 19, fill: '#FFF3DC' }), el('circle', { cx: 0, cy: 0, r: 13, fill: '#8C9BB3' })), ring = el('circle', { cx: 80, cy: 62, r: 55, class: 'dw-ring', 'stroke-dasharray': 346, 'stroke-dashoffset': 346, transform: 'rotate(-90 80 62)' });
      let a = -0.7, sum = 0, was = null, idle = 0, notch = 0; const n = svg(el('circle', { cx: 80, cy: 62, r: 55, class: 'dw-dark' }), ring, arm);
      const ang = () => { const r = n.getBoundingClientRect(); return (p) => { const q = t.getBoundingClientRect(); return Math.atan2(q.top + p.y * q.height - r.top - r.height / 2, q.left + p.x * q.width - r.left - r.width / 2); }; };
      let at = null; press(t, { down(p) { at = ang(); was = at(p); a = was; S1.click(); }, move(p) { if (was === null) return; const b = at(p); let d = b - was; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; was = b; a = b; sum += d; idle = 0; const m = Math.floor(Math.abs(sum) / 0.8); if (m !== notch) { notch = m; S1.click(m % 8); buzz(4); } if (Math.abs(sum) > 14) { sum = 0; notch = 0; fire(1); S1.did(); } }, up() { was = null; } });
      return { n, step(dt) { idle += dt; if (was === null && idle > 1.2 && sum) { sum *= 1 - Math.min(1, dt * 5); } tx(arm, 'translate(80 62) rotate(' + a * 57.3 + ')'); ring.setAttribute('stroke-dashoffset', 346 * (1 - Math.min(1, Math.abs(sum) / 14))); } };
    },
    chain(t, c, fire) {
      const g = el('g', {}), links = []; for (let i = 0; i < 6; i++) links.push(el('ellipse', { cx: 80, cy: -44 + i * 15, rx: i % 2 ? 4 : 7, ry: 10, fill: 'none', stroke: '#D9DFE8', 'stroke-width': 4 })); links.forEach((l) => g.appendChild(l));
      g.appendChild(el('path', { d: 'M80 40L110 80H50Z', fill: '#FFF3DC' })); g.appendChild(el('rect', { x: 46, y: 74, width: 68, height: 16, rx: 8, fill: '#C9A777' }));
      let y = 0, v = 0, on = false, done = false; const n = svg(el('rect', { x: 58, y: 0, width: 44, height: 12, rx: 6, class: 'dw-dark' }), g, el('path', { d: 'M22 60v38m-11-12l11 13 11-13M138 60v38m-11-12l11 13 11-13', class: 'dw-hint' }));
      press(t, { down() { on = true; done = false; S1.click(); }, move(p) { if (done) return; y = cl(p.dy * 0.62, 0, 42); if (y >= 30) { done = true; on = false; fire(1); S1.chain(); buzz(20); } }, up() { on = false; } });
      return { n, step(dt) { if (!on) { v += (-y * 260 - v * 11) * Math.min(dt, 0.03); y += v * Math.min(dt, 0.03); } else v = 0; tx(g, 'translate(0 ' + y + ')'); } };
    },
    lever(t, c, fire) {
      const m = c.o.length, Y = (i) => 20 + i * (84 / (m - 1)), knob = el('g', {}, el('rect', { x: 12, y: -8, width: 44, height: 16, rx: 8, fill: '#D9DFE8' }), el('circle', { cx: 34, cy: 0, r: 17, fill: '#FFF3DC' }));
      const lab = c.o.map((x, i) => el('text', { x: 66, y: Y(i) + 7, class: 'dw-t' }, x)), n = svg(el('rect', { x: 26, y: 8, width: 16, height: 108, rx: 8, class: 'dw-dark' }), ...lab, knob);
      let v = c.v, y = Y(v), on = false; const near = (p) => { const q = t.getBoundingClientRect(), r = n.getBoundingClientRect(), k = Math.min(r.width / 160, r.height / 124); return (q.top + p.y * q.height - r.top - r.height / 2) / k + 62; }, idx = (yy) => cl(Math.round((yy - 20) / (84 / (m - 1))), 0, m - 1);
      let hov = v; const drag = (p) => { y = cl(near(p), 14, 110); const i = idx(y); if (i !== hov) { hov = i; S1.click(i * 2); paint(); } }, paint = () => lab.forEach((e, i) => e.setAttribute('class', 'dw-t' + (i === hov ? ' on' : '')));
      press(t, { down(p) { on = true; drag(p); }, move: drag, up() { on = false; v = hov; S1.clunk(); fire(v); } }); paint();
      return { n, set(x) { v = hov = x; paint(); }, step(dt) { if (!on) y += (Y(v) - y) * Math.min(1, dt * 18); tx(knob, 'translate(0 ' + y + ')'); } };
    },
    dial(t, c, fire) {
      const A = [-135, -45, 45, 135], at = [[4, 20, 'start'], [156, 20, 'end'], [156, 116, 'end'], [4, 116, 'start']], hand = el('g', {}, el('circle', { cx: 0, cy: 0, r: 31, fill: '#FFF3DC' }), el('rect', { x: 2, y: -6, width: 36, height: 12, rx: 6, fill: '#2A1820' }));
      const lab = c.o.map((x, i) => el('text', { x: at[i][0], y: at[i][1], 'text-anchor': at[i][2], class: 'dw-t' }, x)), n = svg(el('circle', { cx: 80, cy: 63, r: 40, class: 'dw-dark' }), hand, ...lab);
      let v = c.v, a = A[v], hov = v; const paint = () => lab.forEach((e, i) => e.setAttribute('class', 'dw-t' + (i === hov ? ' on' : '')));
      const go = (p) => { const q = t.getBoundingClientRect(), r = n.getBoundingClientRect(), x = q.left + p.x * q.width - r.left - r.width / 2, y = q.top + p.y * q.height - r.top - r.height / 2, i = y < 0 ? (x < 0 ? 0 : 1) : x < 0 ? 3 : 2; if (i !== hov) { hov = i; S1.click(i * 2); paint(); } };
      press(t, { down: go, move: go, up() { v = hov; S1.clunk(); fire(v); } }); paint();
      return { n, set(x) { v = hov = x; paint(); }, step(dt) { let d = A[hov] - a; d = ((d + 540) % 360) - 180; a += d * Math.min(1, dt * 16); tx(hand, 'translate(80 63) rotate(' + a + ')'); } };
    },
    switch(t, c, fire) {
      const knob = el('g', {}, el('circle', { cx: 0, cy: 46, r: 27, fill: '#FFF3DC' }), el('path', { d: 'M-7 36v20M0 36v20M7 36v20', stroke: '#C9A777', 'stroke-width': 4 })), lab = c.o.map((x, i) => el('text', { x: i ? 154 : 6, y: 110, 'text-anchor': i ? 'end' : 'start', class: 'dw-t' }, x));
      let v = c.v, x = v ? 108 : 52; const n = svg(el('rect', { x: 18, y: 12, width: 124, height: 68, rx: 34, class: 'dw-dark' }), knob, ...lab), paint = () => lab.forEach((e, i) => e.setAttribute('class', 'dw-t' + (i === v ? ' on' : '')));
      press(t, { down() { v = v ? 0 : 1; paint(); S1.clunk(); buzz(15); fire(v); } }); paint();
      return { n, set(q) { v = q; paint(); }, step(dt) { x += ((v ? 108 : 52) - x) * Math.min(1, dt * 22); tx(knob, 'translate(' + x + ' 0)'); } };
    },
  };
  function tile(c, i, wide) {
    const box = h('div.dw-tile', { class: wide ? 'wide' : '', style: { background: TILE[(c.i + i) % TILE.length] } }), plate = h('div.dw-plate'), pad = h('div.dw-pad'); let hold = 0;
    const me = { i: c.i, box, name: '', toy: null, slip(v) { hold = 0; me.toy.set && me.toy.set(v); }, sync(q) { if (q.n !== me.name) { me.name = q.n; plate.textContent = q.n; fitLine(plate, 0.9); } box.classList.toggle('greasy', !!q.g); box.classList.toggle('wonky', !!q.w); if (me.toy.set && T() > hold && !pad.classList.contains('is-down')) me.toy.set(q.v); } };
    me.toy = KIND[c.k](pad, c, (v) => { hold = T() + 0.8; send({ c: i, v }); anim(box, [{ transform: 'scale(.965)' }, { transform: 'none' }], 140); });
    pad.appendChild(me.toy.n); box.appendChild(plate); box.appendChild(pad); box.appendChild(h('div.dw-goo', { html: '<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 0H100V12C96 30 90 30 86 14C80 6 74 38 68 24C62 6 54 12 48 34C42 38 40 10 32 12C24 14 24 28 18 26C10 24 10 8 0 14Z" fill="#B9DB4B"/></svg>' })); me.sync(c); return me;
  }

  // ---------- flying ----------
  function flyUi(s) {
    const key = 'fly' + s.fl + s.panel.map((c) => c.i).join();
    if (mode !== key) {
      mode = key; clear(root); evEl = null; root.className = 'layer dw-p dw-fly';
      const bar = h('div.dw-fill'), nm = h('div.dw-on'), ac = h('div.dw-oa'), card = h('div.dw-order', bar, h('div.dw-ot', nm, ac)); order = { card, bar, nm, ac, i: null, end: 0, tot: 1 };
      screws = [0, 1, 2].map((k) => { const slot = h('i'), hit = h('div.dw-screw', h('b', slot), h('span', { html: `<svg viewBox="0 0 24 24" fill="#8FA0BF">${ICON[k]}</svg>` })), q = { slot, hit, k: 0, a: 90, on: false }; press(hit, { down() { q.on = true; q.k = 0; q.beep = 0; }, up() { q.on = false; } }); return q; });
      const pan = h('div.dw-panel'); tiles = s.panel.map((c, i) => { const w = tile(c, i, s.panel.length === 3 && i === 0); pan.appendChild(w.box); return w; });
      root.appendChild(card); root.appendChild(h('div.dw-screws', screws.map((q) => q.hit))); root.appendChild(pan);
    }
    s.panel.forEach((c, i) => tiles[i] && tiles[i].sync(c));
    const o = s.ord;
    if (o) { if (o.i !== order.i) { order.nm.textContent = o.n; order.ac.textContent = o.a + (o.dot ? '.' : ''); fitLine(order.nm, 0.9); fitLine(order.ac, 0.9); order.card.className = 'dw-order live'; anim(order.card, [{ transform: 'translateY(-30px) rotate(-3deg)' }, { transform: 'none' }], 200); note((c, q, t) => { I.knock(c, q, t, 0.7, { f: 660 }); I.knock(c, q, t + 0.09, 0.8, { f: 880 }); }); buzz(30); } order.end = T() + o.left; order.tot = o.tot; order.i = o.i; order.pause = s.ev ? 1 : 0; }
    else { if (order.i !== null || !order.nm.textContent) { order.nm.textContent = s.go ? 'Listen.' : 'Learn your panel.'; order.ac.textContent = s.go ? 'Somebody is shouting' : 'It is all yours'; fitLine(order.nm, 0.9); fitLine(order.ac, 0.9); order.card.className = 'dw-order'; } else if (s.go && order.nm.textContent !== 'Listen.') { order.nm.textContent = 'Listen.'; order.ac.textContent = 'Somebody is shouting'; } order.i = null; }
    if (s.cd != null) order.cd = T() + s.cd;
    if (s.ev && s.ev.i !== evId) { evId = s.ev.i; event(s.ev); } else if (!s.ev && evEl) { const e = evEl; evEl = null; if (e.parentNode) root.removeChild(e); tick = null; }
  }
  // ---------- everybody at once ----------
  const EV = { gulls: ['Seagulls!', 'Tap like mad'], zap: ['Lightning!', 'Hands off. Touch nothing.'], leak: ['A hole!', 'Hold your thumb on it'], custard: ['Custard!', 'Wipe it all off'] };
  function event(e) {
    if (evEl && evEl.parentNode) root.removeChild(evEl); const t0 = T() + e.warn, big = h('div.dw-evb'), box = (evEl = h('div.dw-ev.' + 'dw-' + e.k, h('h2', EV[e.k][0]), h('p', EV[e.k][1]), big)); root.appendChild(box); buzz(120); note((c, o, t) => { I.kazoo(c, o, t, 0.8, { f: 440, len: 0.12 }); I.kazoo(c, o, t + 0.16, 0.8, { f: 587, len: 0.2 }); });
    let n = 0, over = false, sent = 0; const say = (p) => { if (over) return; if (p >= 1) { over = true; send({ e: e.i, p: 1 }); box.classList.add('ok'); box.children[1].textContent = 'Good. Yell at the others.'; S1.did(); tick = null; } else if (T() - sent > 0.2) { sent = T(); send({ e: e.i, p: Math.round(p * 100) / 100 }); } }, live = () => T() > t0;
    if (e.k === 'gulls') { const g = h('div.dw-gull', { html: '<svg viewBox="0 0 200 150"><path d="M100 70C70 10 30 10 4 40C40 36 60 60 74 92ZM100 70C130 10 170 10 196 40C160 36 140 60 126 92Z" fill="#fff"/><path d="M100 50C74 50 66 80 72 108C78 132 122 132 128 108C134 80 126 50 100 50Z" fill="#fff"/><path d="M4 40C20 30 30 30 40 34L30 44ZM196 40C180 30 170 30 160 34L170 44Z" fill="#7C8AA0"/><circle cx="86" cy="76" r="12" fill="#FFE066"/><circle cx="114" cy="76" r="12" fill="#FFE066"/><circle cx="88" cy="78" r="5" fill="#2A1820"/><circle cx="112" cy="78" r="5" fill="#2A1820"/><path d="M84 92L100 124L116 92Z" fill="#F0642F"/></svg>' }), bar = h('div.dw-mash', h('i')); big.appendChild(g); big.appendChild(bar); press(box, { down() { if (!live() || over) return; n++; S1.tap(); buzz(8); bar.firstChild.style.height = Math.min(100, n * 5) + '%'; anim(g, [{ transform: `rotate(${n % 2 ? 14 : -14}deg) scale(.86)` }, { transform: 'none' }], 130); say(n / 20); } }); }
    else if (e.k === 'leak') { const hole = h('div.dw-hole', { style: { left: [16, 34, 52][e.x] + '%' }, html: '<svg viewBox="0 0 120 120"><path d="M60 4L72 30L104 18L92 48L118 62L90 72L100 104L68 92L56 116L46 90L16 100L28 70L2 56L30 46L20 16L48 30Z" fill="#fff" opacity=".35"/><circle cx="60" cy="60" r="34" fill="#132033"/></svg>' }); let on = false; big.appendChild(hole); press(hole, { down() { on = true; S1.clunk(); }, up() { on = false; } }); tick = (dt) => { if (!live() || over) return; n = on ? n + dt : 0; hole.style.transform = on ? 'scale(.9)' : `scale(${1 + 0.06 * Math.sin(T() * 22)})`; box.style.setProperty('--k', n / 2.4); if (on || sent) say(n / 2.4); }; }
    else if (e.k === 'custard') { const N = 14, blobs = []; for (let i = 0; i < N; i++) { const b = h('i', { style: { left: 6 + (i % 4) * 23 + (i % 3) * 3 + '%', top: 4 + Math.floor(i / 4) * 24 + (i % 2) * 5 + '%' } }); b.hp = 3; big.appendChild(b); blobs.push(b); } const wipe = (p) => { if (!live() || over) return; const r = box.getBoundingClientRect(), X = r.left + p.x * r.width, Y = r.top + p.y * r.height; blobs.forEach((b) => { if (b.hp <= 0) return; const q = b.getBoundingClientRect(); if (Math.abs(q.left + q.width / 2 - X) < 52 && Math.abs(q.top + q.height / 2 - Y) < 52) { b.hp -= 1; b.style.opacity = b.hp / 3; if (b.hp <= 0) { n++; S1.charge(n / N); say(n / N); } } }); }; press(box, { down: wipe, move: wipe }); }
    else { const g = h('div.dw-bolt', { html: '<svg viewBox="0 0 120 160"><path d="M70 2L14 92H54L40 158L108 62H66L92 2Z" fill="#FFE066"/></svg>' }); big.appendChild(g); press(box, { down() { if (T() < t0 + 0.5 || over) return; over = true; send({ e: e.i, bad: 1 }); box.classList.add('fried'); box.children[1].textContent = 'You touched it.'; buzz(300); ctx.sfx('zap'); } }); }
  }

  // ---------- the quiet screens ----------
  const canvas = (id, size) => { const c = document.createElement('canvas'); c.width = c.height = size * 2; c.style.width = c.style.height = size + 'px'; const g = c.getContext('2d'); treasure(g, id, size, size * 0.12, size * 2 / 124, 0); return c; };
  const page = (cls, ...k) => { clear(root); root.className = 'layer dw-p dw-page ' + cls; evEl = null; tick = null; clockEl = null; k.forEach((x) => (Array.isArray(x) ? x : [x]).forEach((y) => y && root.appendChild(y))); };
  const clock = (left) => { clockEnd = T() + left; return (clockEl = h('div.dw-clock')); };
  function peek(s) {
    const bad = s.role === 'sinker', row = (i, t) => h('div.dw-row', h('span', { html: `<svg viewBox="0 0 24 24" fill="#2A1820">${ICON[i]}</svg>` }), h('p', t));
    const paper = h('div.dw-paper', h('h2', bad ? 'You are the Sinker' : 'You are loyal'), h('p.dw-lead', bad ? 'The ground pays you to bring us down. Orders that end with a full stop are fake. Shout those too.' : 'Keep us in the air. Shout your orders. Somebody may be paid by the ground. Or nobody is.'),
      row(0, bad ? 'Hold this screw a second: greases a thing on some phone.' : 'You have three screws. They do nothing. Fiddle all you like.'), row(1, bad ? 'This one swaps two labels. Then wait for it to recharge.' : 'If your labels swap, they lie for a bit. Trust the thing.'), row(2, bad ? 'This one cuts a rope. Look sad about it.' : 'If a rope goes, look at everyone\'s thumbs.'));
    const cover = h('div.dw-cover', h('b', 'Hold to peek'), h('p', 'Hide it from the others. Read all of it.')), box = h('div.dw-peek', paper, cover, h('div.dw-thumb', h('i'), h('b', 'Thumb here'))); let t = null;
    press(box, { down() { box.classList.add('open'); ctx.sfx('pop'); t = ctx.after(1100, () => send({ peek: 1 })); }, up() { box.classList.remove('open'); if (t) t(); } });
    page('dw-brief', h('h3', 'Flight ' + s.fl + ' of 3'), box, clock(s.left));
  }
  function ui(s) {
    S = s; if (s.ph === 'fly') return flyUi(s); const k = s.ph + s.fl; const same = mode === k; if (s.ph !== 'vote' && s.ph !== 'argue' && same) return; mode = k;
    if (s.ph === 'pack') page('', h('h3', 'You brought'), canvas(s.t[0], 210), h('h2', s.t[1]), h('p', 'It means everything to you. If they blame you, it goes overboard.'));
    else if (s.ph === 'brief') peek(s);
    else if (s.ph === 'land') page('dw-good', h('h2', 'We made it'), h('p', 'Still in the air. Somebody take the credit.'));
    else if (s.ph === 'crash') { page('dw-bad', h('h2', 'We hit it'), h('p', 'The ground. All of it.')); buzz(500); anim(root, [{ transform: 'translate(12px,9px)' }, { transform: 'translate(-11px,-8px)' }, { transform: 'translate(8px,-6px)' }, { transform: 'none' }], 500); }
    else if (s.ph === 'argue') { if (same) { const b = root.querySelector('.btn'); if (b && s.ready) { b.disabled = true; b.textContent = 'Waiting for the slow ones'; } return; } page('', h('h2', 'Argue'), h('p', 'Look at the TV. Then look at them. Say it out loud.'), clock(s.left), h('button.btn', { type: 'button', disabled: !!s.ready, onclick: () => { send({ ready: 1 }); ctx.sfx('submit'); } }, 'I know who it was')); }
    else if (s.ph === 'vote') {
      if (!same) { const pick = (v) => () => { if (S.mine) return; send({ vote: v }); ctx.sfx('vote'); buzz(25); }, w = s.who.length; page('dw-vote', h('h3', 'Who is the Sinker?'), h('div.dw-who' + (w > 4 ? '.many' : ''), s.who.map((id) => { const p = ctx.player(id); return h('button', { type: 'button', 'data-v': id, onclick: pick(id) }, ctx.gremlin(p.look, w > 4 ? 3.6 : 5.4), fitLine(h('b', p.name))); })), h('button.dw-none', { type: 'button', 'data-v': 'none', onclick: pick('none') }, 'Nobody. We\'re just bad.')); }
      if (s.mine) { const b = root.querySelectorAll('[data-v]'); for (let i = 0; i < b.length; i++) b[i].classList.add(b[i].getAttribute('data-v') === s.mine ? 'on' : 'off'); }
    } else if (s.ph === 'verdict') page(s.boot ? 'dw-bad' : '', h('h2', s.boot ? 'They blamed you' : 'Look up'), h('p', s.boot ? 'Say goodbye to ' + s.boot + '.' : 'The votes are in.'));
    else if (s.ph === 'truth') page('', h('h2', 'And the truth is'), h('p', 'On the TV. Watch their faces.'));
    else if (s.ph === 'score') page('dw-good', h('h2.dw-num', '+' + s.got), (s.why || []).map((w) => h('p.dw-why', h('b', '+' + w[0]), ' ' + w[1])), h('p', s.score + ' altogether. ' + (s.rank === 1 ? 'You are winning.' : 'You are number ' + s.rank + '.')));
  }
  function fx(d) {
    if (!d) return; const at = (i) => tiles.filter((x) => x.i === i)[0];
    if (d.slip) { const x = at(d.slip); if (x) { x.slip(d.v); S1.slip(); anim(x.box, [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }], 300); toast(x.box, 'It slipped'); } }
    else if (d.ok) { const x = at(d.ok); if (x) { ctx.sfx('ding'); toast(x.box, 'Yes!'); } }
    else if (d.boom) { const x = at(d.boom); if (x) { ctx.sfx('buzz'); toast(x.box, 'It backfired', 1); anim(x.box, [{ transform: 'scale(1.1)' }, { transform: 'scale(.92)' }, { transform: 'none' }], 350); buzz(200); } }
    else if (d.grease) { const x = at(d.grease); if (x) { S1.pump(1); toast(x.box, 'Greasy!'); } }
    else if (d.swap) { d.swap.forEach((i) => { const x = at(i); if (x) toast(x.box, 'Labels swapped!', 1); }); ctx.sfx('boing'); buzz(80); }
    else if (d.done && order) { stamp('Done', '#7BB342'); ctx.sfx('point'); } else if (d.dead && order) { stamp('Too late', '#E4572E'); ctx.sfx('buzz'); buzz(150); }
  }
  function toast(box, t, bad) { const e = h('div.dw-toast', { class: bad ? 'bad' : '' }, t); box.appendChild(e); anim(e, [{ transform: 'scale(.4)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], 220); ctx.after(1100, () => { if (e.parentNode) e.parentNode.removeChild(e); }); }
  function stamp(t, c) { const e = h('div.dw-stamp', { style: { background: c } }, t); order.card.appendChild(e); anim(e, [{ transform: 'scale(1.6) rotate(-6deg)' }, { transform: 'rotate(-3deg)' }], 160); ctx.after(650, () => { if (e.parentNode) e.parentNode.removeChild(e); }); }
  function frame() {
    if (dead) return; raf = requestAnimationFrame(frame); const t = T(), dt = Math.min(0.05, t - last || 0.016); last = t;
    if (tick) tick(dt);
    if (clockEl) { const n = Math.max(0, Math.ceil(clockEnd - t)); if (clockEl.n !== n) { clockEl.n = n; clockEl.textContent = n; } }
    if (mode.slice(0, 3) !== 'fly') return;
    for (let i = 0; i < tiles.length; i++) tiles[i].toy.step(dt);
    if (order.i !== null) { if (order.pause) order.end += dt; const k = cl((order.end - t) / order.tot, 0, 1); order.bar.style.transform = 'scaleX(' + k + ')'; order.bar.style.background = k > 0.5 ? '#B9DB4B' : k > 0.25 ? '#FFC93C' : '#FF7A59'; order.card.classList.toggle('late', k < 0.25); } else order.bar.style.transform = 'scaleX(0)';
    screws.forEach((q) => { const flat = t < (order.cd || 0); if (q.on) { q.k += dt; q.a += dt * 400; if (q.k > q.beep) { q.beep += 0.25; S1.screw(); } if (q.k > 0.85) { q.on = false; send({ scr: screws.indexOf(q) }); S1.click(4); buzz(12); } } else { const to = Math.round((q.a - (flat ? 0 : 90)) / 180) * 180 + (flat ? 0 : 90); q.a += (to - q.a) * Math.min(1, dt * 12); } q.slot.style.transform = 'rotate(' + q.a + 'deg)'; });
  }
  raf = requestAnimationFrame(frame);
  return { ui, fx, destroy() { dead = true; cancelAnimationFrame(raf); } };
}
