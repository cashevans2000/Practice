import './phone.css';
import { COLORS, LETTERS, glyph, shape, junk, spark, check, cross, signal, wire, poster, socket } from './art.js';
import { clockOf, loop } from './clock.js';

/** My own battery, on top of every screen. */
function meter(ctx, me) {
  const i = ctx.h('i'), b = ctx.h('b'), el = ctx.h('div.dp-meter', ctx.h('div.dp-shell', i, b), ctx.h('div.dp-tip'));
  const set = (charge, dead) => {
    el.className = 'dp-meter' + (dead ? ' dead' : charge <= 25 ? ' low' : charge <= 50 ? ' mid' : '');
    i.style.transform = 'scaleX(' + (dead ? charge / 30 : charge / 100) + ')';
    b.textContent = dead ? 'Ghost: ' + charge + ' of 30 to come back' : charge + '%';
  };
  set(me.charge, me.dead);
  return { el, set };
}
const icon = (ctx, html) => ctx.h('div.dp-icon.pop', { html });
/** Instant taps: touchstart where there is touch, mousedown elsewhere. */
function press(el, fn) {
  let touched = 0;
  el.addEventListener('touchstart', (e) => { touched = Date.now(); e.preventDefault(); fn(e); }, { passive: false });
  el.addEventListener('mousedown', (e) => { if (Date.now() - touched > 700) fn(e); });
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); fn(e); } });
}
/** Faces to pick from. Used by ghosts (who to haunt) and by safe players (who to bet on). */
function faces(ctx, ids, picked, onPick, cls, once) {
  const el = ctx.h('div.dp-faces', { class: cls || '' }), bs = {};
  const set = (id) => { for (const k in bs) bs[k].classList.toggle('on', k === id); if (once && id) el.classList.add('locked'); };
  ids.forEach((id) => { bs[id] = ctx.h('button', { type: 'button', onclick: () => { if (once && el.classList.contains('locked')) return; set(id); onPick(id); } }, ctx.ui.face(ctx.player(id), { size: 3 })); el.appendChild(bs[id]); });
  set(picked);
  return { el, set };
}
function haunt(ctx, v, title) {
  if (!v.haunts || !v.haunts.length) return null;
  return [ctx.h('div.dp-head', ctx.h('h2', title), ctx.h('p', 'Each right answer sucks 6% out of them. No pick? You get the fullest one.')), faces(ctx, v.haunts, v.haunt, (id) => ctx.send({ haunt: id })).el];
}

// ---------- the mini-games ----------
/** Each builds its controls in `box` and returns {update(run), frame(now)}. say(text) writes the line below. */
const PLAY = {
  pump(box, v, ctx, say) {
    const fill = ctx.h('div.dp-fill'), n = ctx.h('div.dp-pump', 'Tap!'), area = ctx.h('div.dp-area', { role: 'button', tabindex: '0', 'aria-label': 'Pump' }, fill, n);
    box.appendChild(area);
    let mine = v.run.n, unsent = 0, last = 0;
    const draw = () => { fill.style.transform = 'scaleY(' + Math.min(1, mine / v.shared.goal) + ')'; if (mine) n.textContent = String(mine); };
    draw();
    const flush = () => { if (unsent && ctx.send({ taps: Math.min(30, unsent) })) unsent = 0; last = Date.now(); };
    press(area, () => { if (box.over) return; mine++; unsent++; draw(); area.classList.add('press'); setTimeout(() => area.classList.remove('press'), 60); ctx.buzz(8); if (mine === v.shared.goal) say('Full! Nice.'); });
    return { frame() { if (unsent && Date.now() - last > 200) flush(); }, end: flush };
  },

  hold(box, v, ctx, say, clock) {
    const fill = ctx.h('div.dp-fill'), cover = ctx.h('div.dp-cover', 'Press and hold here'), area = ctx.h('div.dp-area.hold', { role: 'button', tabindex: '0', 'aria-label': 'Hold to charge' }, fill, cover, ctx.h('div.dp-line', ctx.h('span', 'Let go here')));
    box.appendChild(area);
    const line = v.shared.line;
    let from = null, n = v.run.tries.length;
    const level = (x) => { fill.style.transform = 'scaleY(' + Math.min(1, (x / line) * 0.72) + ')'; };
    const down = () => { if (box.over || from != null || n >= 3) return; from = clock.now(); area.classList.add('on'); cover.style.display = 'none'; ctx.send({ down: true }); say(''); };
    const up = () => {
      if (from == null) return;
      const held = clock.now() - from, off = held - line;
      from = null; n++;
      area.classList.remove('on');
      ctx.send({ up: true, held: Math.round(held * 1000) / 1000 });
      level(held); ctx.buzz(30);
      say(Math.abs(off) <= 0.09 ? 'Perfect!' : (Math.abs(off) < 0.25 ? 'So close, ' : '') + Math.abs(off).toFixed(2) + ' s too ' + (off < 0 ? 'early' : 'late'));
      if (n < 3 && Math.abs(off) > 0.09) { cover.textContent = 'Try ' + (n + 1) + ' of 3. Press and hold'; ctx.after(700, () => { if (from == null) { level(0); cover.style.display = ''; } }); }
    };
    area.addEventListener('touchstart', (e) => { e.preventDefault(); area.t = Date.now(); down(); }, { passive: false });
    ['touchend', 'touchcancel'].forEach((k) => area.addEventListener(k, (e) => { e.preventDefault(); up(); }));
    area.addEventListener('mousedown', () => { if (Date.now() - (area.t || 0) > 700) down(); });
    const mouse = () => { if (Date.now() - (area.t || 0) > 700) up(); };
    window.addEventListener('mouseup', mouse);
    return {
      // Past two thirds of the way the level hides: finish it by feel.
      frame(now) { if (from == null) return; const x = now - from; if (x > line + 0.7) return up(); level(x); if (x > line * 0.62 && cover.style.display === 'none') { cover.style.display = ''; cover.textContent = 'Feel it...'; } },
      end: up, destroy() { window.removeEventListener('mouseup', mouse); },
    };
  },

  wires(box, v, ctx, say) {
    const s = v.shared, pads = ctx.h('div.dp-pads'), bs = [0, 1, 2, 3].map((i) => ctx.h('button', { type: 'button', 'aria-label': 'Wire ' + (i + 1), style: { background: COLORS[i] } }, ctx.h('i', { html: shape(i) })));
    bs.forEach((b, i) => { pads.appendChild(b); press(b, () => { if (!pads.classList.contains('go') || box.over) return; b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 130); ctx.buzz(15); ctx.send({ wire: i }); }); });
    const seq = s.seq || [];
    let at = -2, miss = v.run.miss;
    const pips = [];
    for (let i = 0; i < s.len; i++) pips.push(ctx.h('i', { html: spark() }));
    box.appendChild(pads); box.appendChild(ctx.h('div.dp-pips', pips));
    say('Watch...');
    const update = (r) => { pips.forEach((p, i) => p.classList.toggle('on', i < r.p)); if (r.miss > miss) { miss = r.miss; say(3 - miss ? 'Wrong one! ' + (3 - miss) + (miss === 2 ? ' try left' : ' tries left') : 'Zapped!'); ctx.buzz(120); pads.classList.add('bad'); setTimeout(() => pads.classList.remove('bad'), 320); } };
    update(v.run);
    return {
      update,
      frame(now) {
        if (pads.classList.contains('go')) return;
        if (now >= s.end) { bs.forEach((b) => b.classList.remove('lit')); pads.classList.add('go'); say('Your turn!'); ctx.buzz(40); return; }
        const k = (now - s.from) / s.step, i = Math.floor(k), on = i >= 0 && k - i < 0.78 ? i : -1;
        if (on !== at) { at = on; bs.forEach((b, j) => b.classList.toggle('lit', on >= 0 && seq[on] === j)); }
      },
    };
  },

  odd(box, v, ctx, say) {
    const grid = ctx.h('div.dp-grid'), pips = [0, 1, 2, 3, 4].map(() => ctx.h('i', { html: check() }));
    box.appendChild(grid); box.appendChild(ctx.h('div.dp-pips', pips));
    let g = v.run.g, lock = 0;
    const draw = () => {
      pips.forEach((p, i) => p.classList.toggle('on', i < g));
      const cur = v.shared.grids[g];
      if (!cur) return;
      const cells = [];
      for (let i = 0; i < 16; i++) {
        const b = ctx.h('button', { type: 'button', 'aria-label': 'Spot ' + (i + 1) }, ctx.h('i', { html: glyph(cur.kind, i === cur.at) }));
        press(b, () => {
          if (box.over || Date.now() < lock || v.shared.grids[g] !== cur) return;
          if (!ctx.send({ grid: g, cell: i })) return;
          if (i === cur.at) { g++; ctx.buzz(15); say(['Yep', 'Got it', 'Sharp', 'Eagle eye', 'All five!'][g - 1]); lock = Date.now() + 220; draw(); } else { lock = Date.now() + 550; ctx.buzz(120); say('Not that one'); grid.classList.add('bad'); setTimeout(() => grid.classList.remove('bad'), 500); }
        });
        cells.push(b);
      }
      ctx.ui.put(grid, cells);
    };
    draw();
    return {};
  },

  cut(box, v, ctx, say) {
    const row = ctx.h('div.dp-wires'), walk = ctx.h('button.btn.btn-main.dp-walk', { type: 'button', disabled: true, onclick: () => { if (ctx.send({ stop: true })) walk.disabled = true; } }, 'Cut one first');
    const bs = [0, 1, 2, 3, 4].map((i) => { const b = ctx.h('button', { type: 'button', 'aria-label': 'Wire ' + (i + 1) }); press(b, () => { if (!box.over && !b.used && !walk.off) { b.used = true; ctx.buzz(20); ctx.send({ cut: i }); } }); row.appendChild(b); return b; });
    box.appendChild(row); box.appendChild(walk);
    const keep = [0, 50, 70, 88, 100];
    let sig = '';
    const update = (r) => {
      const now = JSON.stringify(r); if (now === sig) return; const first = !sig; sig = now;
      bs.forEach((b, i) => { const c = r.cuts.indexOf(i) >= 0; b.used = c; b.innerHTML = wire(i, r.boom === i ? 'boom' : c ? 'cut' : 'ok', r.live === i); });
      walk.off = r.out; walk.disabled = r.out || !r.cuts.length;
      if (r.cuts.length && !r.out) walk.textContent = 'Walk away with ' + keep[r.cuts.length] + '%';
      if (r.boom != null) { say('Bzzzt! That was the live one.'); walk.textContent = 'Zapped'; ctx.buzz(350); } else if (r.out) { say('Safe! The star was the live one.'); walk.textContent = 'You keep ' + keep[r.cuts.length] + '%'; } else if (r.cuts.length) say(['', 'Phew.', 'Still breathing.', 'Two left. Really?'][r.cuts.length]); else if (first) say('One of these bites');
    };
    update(v.run);
    return { update };
  },

  green(box, v, ctx, say, clock) {
    const lamp = ctx.h('i', { html: signal('') }), area = ctx.h('div.dp-light', { role: 'button', tabindex: '0', 'aria-label': 'Tap on green' }, lamp), pips = [0, 1, 2, 3, 4].map(() => ctx.h('i', { html: signal('go') }));
    box.appendChild(area); box.appendChild(ctx.h('div.dp-pips', pips));
    const list = v.shared.list, used = {};
    v.run.hits.concat(v.run.bad).forEach((i) => { used[i] = true; });
    let shown = -2, hits = v.run.hits.length;
    const find = (t) => { for (let i = 0; i < list.length; i++) if (t >= list[i].a && t <= list[i].b) return i; return -1; };
    const pip = () => pips.forEach((p, i) => p.classList.toggle('on', i < hits));
    pip();
    press(area, () => {
      if (box.over) return;
      const t = clock.now(); let i = find(t);
      area.classList.add('press'); setTimeout(() => area.classList.remove('press'), 80);
      ctx.send({ at: Math.round(t * 1000) / 1000 });
      if (i > 0 && list[i].k !== 'go' && t < list[i].a + 0.12) return; // a hair late on green: forgiven
      if (i < 0) { for (let j = 0; j < list.length; j++) if (list[j].k === 'go' && t > list[j].b && t <= list[j].b + 0.15) i = j; if (i < 0) return; }
      if (used[i]) return;
      used[i] = true;
      if (list[i].k === 'go') { hits++; pip(); ctx.buzz(15); say(['Zing!', 'Yes!', 'Good one'][hits % 3]); } else { ctx.buzz(200); say(list[i].k === 'stop' ? 'Red! Ouch.' : 'Not green!'); }
    });
    return { frame(now) { const i = find(now); if (i !== shown) { shown = i; lamp.innerHTML = signal(i < 0 ? '' : list[i].k); } } };
  },

  math(box, v, ctx, say) {
    const sum = ctx.h('div.dp-sum'), nums = ctx.h('div.dp-nums'), pips = v.shared.rows.map(() => ctx.h('i', { html: check() }));
    box.appendChild(sum); box.appendChild(nums); box.appendChild(ctx.h('div.dp-pips', pips));
    let i = v.run.marks.length, lock = 0, seen = 0;
    const draw = () => {
      const r = v.shared.rows[i];
      if (!r) { sum.textContent = 'Done!'; ctx.ui.put(nums); return; }
      sum.textContent = r.q;
      ctx.ui.put(nums, r.opts.map((o, k) => { const b = ctx.h('button', { type: 'button' }, String(o)); press(b, () => { if (box.over || v.shared.rows[i] !== r || Date.now() < lock) return; if (!ctx.send({ sum: i, opt: k })) return; lock = Date.now() + 180; i++; ctx.buzz(10); draw(); }); return b; }));
    };
    draw();
    const update = (r) => { for (; seen < r.marks.length; seen++) { pips[seen].innerHTML = r.marks[seen] ? check() : cross(); pips[seen].classList.add('on'); say(r.marks[seen] ? '' : 'Nope'); } };
    update(v.run);
    return { update };
  },

  torch(box, v, ctx, say) {
    const hole = ctx.h('div.dp-hole', { style: { transform: 'translate(50vw, 12rem)' } });
    const items = v.shared.items.map((x) => ctx.h('div.dp-item', { html: junk(x.k), style: { left: x.x * 100 + '%', top: x.y * 100 + '%' } }));
    const area = ctx.h('div.dp-area.dp-dark', items, hole), pips = [0, 1, 2, 3, 4].map(() => ctx.h('i', { html: glyph('fuse') }));
    box.appendChild(area); box.appendChild(ctx.h('div.dp-pips', pips));
    const got = {};
    let n = 0, on = -1, since = 0, x = null, y = null, last = 0;
    const take = (i) => { got[i] = true; n++; items[i].classList.add('got'); pips[n - 1].classList.add('on'); };
    v.run.got.forEach(take);
    const move = (e) => { const p = e.touches ? e.touches[0] : e, r = area.getBoundingClientRect(); if (!p) return; x = Math.max(0, Math.min(r.width, p.clientX - r.left)); y = Math.max(0, Math.min(r.height, p.clientY - r.top - (e.touches ? 26 : 0))); hole.style.transform = 'translate(' + x + 'px,' + y + 'px)'; };
    let dragging = false;
    ['touchstart', 'touchmove'].forEach((k) => area.addEventListener(k, (e) => { e.preventDefault(); move(e); }, { passive: false }));
    area.addEventListener('mousedown', (e) => { dragging = true; move(e); });
    const mm = (e) => { if (dragging) move(e); }, mu = () => { dragging = false; };
    window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu);
    return {
      // Keep the light on a fuse for a moment and it is yours.
      frame() {
        if (x == null || box.over) return;
        const w = area.clientWidth, h = area.clientHeight; let near = -1;
        for (let i = 0; i < 5; i++) if (!got[i]) { const dx = v.shared.items[i].x * w - x, dy = v.shared.items[i].y * h - y; if (dx * dx + dy * dy < 46 * 46) near = i; }
        if (near !== on) { on = near; since = Date.now(); }
        if (on >= 0 && Date.now() - since > 220 && Date.now() - last > 240 && ctx.send({ fuse: on })) { last = Date.now(); take(on); on = -1; ctx.buzz(25); say(n >= 5 ? 'Found them all!' : 5 - n + ' to go'); }
      },
      destroy() { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); },
    };
  },
};

function betting(root, v, ctx, m) {
  const h = ctx.h, one = v.who.length === 1, nm = (ctx.player(v.who[0]) || { name: '???' }).name;
  const foot = h('p.dp-foot');
  let f;
  if (one) f = { el: ctx.ui.choices([{ value: 'yes', label: 'Yes, saves it' }, { value: 'no', label: 'No, gets fried' }], (x) => ctx.send({ bet: x }), { columns: 2 }), set() {} };
  else f = faces(ctx, v.who, v.bet, (id) => ctx.send({ bet: id }), 'bet', true);
  const closed = () => ctx.ui.put(root, m.el, ctx.ui.waiting('You are safe', 'Watch the TV and enjoy the panic.'));
  const update = (n) => {
    if (!n.bet && !n.canBet) return closed();
    if (n.bet) { foot.textContent = 'Bet is in. Watch the TV.'; f.set(n.bet); }
  };
  if (one && v.bet) { ctx.ui.put(root, m.el, ctx.ui.waiting('Bet is in', v.bet === 'yes' ? 'Come on, ' + nm + '!' : 'Sorry, ' + nm + '.')); return; }
  ctx.ui.put(root, m.el, h('div.dp-head', h('span.dp-tag.good', 'You are safe'), h('h2', one ? 'Does ' + nm + ' save it?' : 'Who does it best?'), h('p', 'Bet right for 150 points.')), f.el, foot);
  update(v);
  // The server closes the bets a few seconds in; the last view may be older than that.
  if (ctx.isMini) ctx.after((v.mini.dur * 0.35 - v.t) / v.secs * v.full, () => { if (!foot.textContent) closed(); });
  return update;
}

export default {
  category(root, v, ctx) { ctx.ui.put(root, meter(ctx, v.me).el, ctx.ui.waiting(v.cat, v.last ? 'Last question. Double points!' : v.me.dead ? 'Ghosts get half points, and a snack.' : 'Question ' + v.n + '. Thumb ready?')); },

  question(root, v, ctx) {
    const h = ctx.h, m = meter(ctx, v.me), foot = h('p.dp-foot'), box = h('div.dp-opts');
    let mine = v.pick, hd = false;
    const lock = (i) => { box.classList.add('locked'); els.forEach((e, k) => { e.disabled = true; e.classList.toggle('mine', k === i); }); foot.textContent = 'Locked in. Look at the TV.'; };
    const els = v.opts.map((t, i) => h('button.dp-opt', { type: 'button', onclick: () => { if (mine != null || !ctx.send({ pick: i })) return; mine = i; ctx.buzz(20); lock(i); } }, h('span', { style: { background: COLORS[i] } }, LETTERS[i]), h('b', t)));
    els.forEach((e) => box.appendChild(e));
    ctx.ui.put(root, m.el, h('div.dp-q', v.q), box, foot);
    const update = (n) => {
      if (n.pick != null) { mine = n.pick; lock(n.pick); }
      if (n.done && n.haunts && n.haunts.length && !hd) { hd = true; ctx.ui.put(root, m.el, haunt(ctx, n, 'Locked in. Who do you haunt?')); }
    };
    update(v);
    return update;
  },

  reveal(root, v, ctx) {
    const m = meter(ctx, { charge: v.me.before, dead: v.me.dead });
    ctx.ui.put(root, m.el, ctx.ui.waiting(v.pick == null ? 'Too slow' : 'Is it ' + LETTERS[v.pick] + '?', 'Look at the TV'));
    ctx.after(1800, () => {
      const ok = v.pick === v.right, note = [];
      if (ok) note.push(v.surge ? 'Everyone got it. Power surge!' : v.stole ? 'You sucked ' + v.stole + '% out of someone.' : 'Fast thumb, big brain.');
      else { note.push('It was ' + v.opts[v.right] + '.'); if (v.inMini) note.push(v.me.dead ? 'A Short Circuit could wake you up.' : 'Get ready to save your charge.'); }
      if (v.lost.length) note.push((v.lost.length === 1 ? (ctx.player(v.lost[0]) || { name: 'A ghost' }).name + ' is' : v.lost.length + ' ghosts are') + ' sucking on your battery.');
      ctx.ui.put(root, m.el, ctx.ui.waiting(ok ? 'Right!' : v.pick == null ? 'No answer' : 'Wrong', note.join(' '), [icon(ctx, ok ? check() : cross()), ok ? ctx.h('div.dp-gain', '+' + v.gain) : null]));
      ctx.buzz(ok ? 60 : 250);
    });
    ctx.after(3000, () => m.set(v.me.charge, v.me.dead));
  },

  warmup(root, v, ctx) {
    const m = meter(ctx, v.me), h = ctx.h;
    if (!v.inMini) return betting(root, v, ctx, m);
    ctx.buzz(100);
    ctx.ui.put(root, m.el, h('div.waiting', h('span.dp-tag', { class: v.surge ? 'good' : '' }, v.surge ? 'Power surge' : 'Short circuit'), h('h2', v.mini.title), h('p', v.mini.rule), h('div.dp-poster', { html: poster(v.mini.id) })));
  },

  mini(root, v, ctx) {
    const m = meter(ctx, v.me), h = ctx.h;
    if (!v.inMini) { const c = Object.create(ctx); c.isMini = true; return betting(root, v, c, m); }
    const clock = clockOf(v), box = h('div.dp-game'), line = h('div.dp-say'), say = (t) => { line.textContent = t; };
    if (v.done) { ctx.ui.put(root, m.el, ctx.ui.waiting('Done', 'Look at the TV')); return; }
    ctx.ui.put(root, h('div.dp-rule', v.mini.rule), box, line);
    const g = PLAY[v.mini.id](box, v, ctx, say, clock);
    const finish = (t) => { if (box.over) return; if (g.end) g.end(); box.over = true; if (t) say(t); };
    const stop = loop(() => { const t = clock.now(); if (!box.over && g.frame) g.frame(t); if (t >= v.mini.dur) finish('Time! Look at the TV.'); });
    return {
      update(n) { clock.sync(n, ctx.room.paused); if (g.update) g.update(n.run); if (n.done) { if (v.mini.id !== 'cut' && v.mini.id !== 'hold' && !/!|Zapped/.test(line.textContent)) say('Done!'); box.over = true; } },
      destroy() { stop(); if (g.destroy) g.destroy(); },
    };
  },

  results(root, v, ctx) {
    const r = v.result, m = meter(ctx, r ? { charge: r.before, dead: r.ghost } : v.me);
    if (!r) { ctx.ui.put(root, m.el, ctx.ui.waiting(v.betWon ? 'Good call! +150' : v.bet ? 'Bad bet' : 'Safe', v.betWon ? 'You know a survivor when you see one.' : 'Your battery did not feel a thing.')); return; }
    const d = r.after - r.before;
    ctx.ui.put(root, m.el, ctx.ui.waiting('Look at the TV'));
    ctx.after(900, () => {
      m.set(r.after, r.ghost);
      ctx.buzz(d < 0 ? 200 : 50);
      const t = r.s >= 0.95 ? 'Perfect!' : r.s >= 0.6 ? 'Saved it' : r.s >= 0.35 ? 'Close one' : 'Fried';
      ctx.ui.put(root, m.el, ctx.ui.waiting(t, r.ghost ? (r.after >= v.revive ? 'You feel a tingle...' : r.after + ' of 30 to come back to life.') : r.after <= 0 ? 'Uh oh. Nothing left.' : r.after + '% on the meter.', ctx.h('div.dp-gain', r.ghost ? '+' + d : (d > 0 ? '+' : '') + d + '%')));
    });
  },

  lights(root, v, ctx) {
    const h = ctx.h, m = meter(ctx, v.me);
    if (v.iBack) { ctx.buzz(150); ctx.ui.put(root, m.el, ctx.ui.waiting('You are alive!', 'Back with 30%. Full points again.', icon(ctx, spark()))); return; }
    if (v.iDied) ctx.buzz(500);
    const pick = v.me.dead && haunt(ctx, v, v.iDied ? 'You died. Who do you haunt?' : 'Who do you haunt?');
    if (pick) ctx.ui.put(root, m.el, v.iDied ? h('p.dp-foot', 'Ghosts can still win this. 3 right answers bring you back.') : null, pick);
    else ctx.ui.put(root, m.el, v.me.dead ? ctx.ui.waiting('You are a ghost', 'Half points, but 3 right answers bring you back.') : ctx.ui.waiting('Still alive', 'Somebody is not. Look at the TV.'));
  },
  scores(root, v, ctx) { const pick = v.me.dead && haunt(ctx, v, 'Who do you haunt?'); ctx.ui.put(root, meter(ctx, v.me).el, pick || ctx.ui.waiting('Look at the TV')); },

  finale(root, v, ctx) {
    ctx.ui.put(root, ctx.ui.waiting('Last Charge', v.ghost ? 'You start at the back, but ghosts can still win. Answer fast.' : v.pos >= 4 ? 'You start in front. Answer fast and stay there.' : 'You start on step ' + v.pos + '. Answer fast to move 2 steps at a time.', icon(ctx, socket())));
  },
  race(root, v, ctx) {
    const h = ctx.h, foot = h('p.dp-foot', v.pos === v.track - 1 ? 'Get this right and you win!' : ''), yn = h('div.dp-yn');
    let mine = v.call;
    const lock = (x) => { yn.classList.add('locked'); b[0].classList.toggle('mine', x); b[1].classList.toggle('mine', !x); foot.textContent = 'Locked in'; };
    const b = [true, false].map((x) => h('button', { type: 'button', onclick: () => { if (mine != null || !ctx.send({ yes: x })) return; mine = x; ctx.buzz(20); lock(x); } }, x ? 'Yes' : 'No'));
    b.forEach((e) => yn.appendChild(e));
    ctx.ui.put(root, steps(ctx, v.pos, v.track), h('div.dp-cat', v.q), h('div.dp-item-big', v.item), yn, foot);
    if (mine != null) lock(mine);
    return (n) => { if (n.call != null && mine == null) { mine = n.call; lock(mine); } };
  },
  raceout(root, v, ctx) {
    const m = v.move, d = m.to - m.from;
    ctx.buzz(m.ok ? 40 : 160);
    ctx.ui.put(root, steps(ctx, m.to, v.track), ctx.ui.waiting(m.to >= v.track ? 'Plugged in!' : m.ok == null ? 'Too slow' : m.ok ? (d === 2 ? 'Fast! 2 steps' : d === 1 ? '1 step' : 'At the outlet') : 'Wrong', m.to >= v.track ? 'Look at the TV!' : m.to === v.track - 1 ? 'One more right answer and you win.' : v.item + ': ' + (v.yes ? 'yes.' : 'no.'), icon(ctx, m.to >= v.track ? spark() : m.ok ? check() : cross())));
  },
  plugin(root, v, ctx) {
    const win = v.place === 1;
    ctx.buzz(win ? 400 : 50);
    ctx.ui.put(root, ctx.ui.waiting(win ? 'You win!' : 'Place ' + v.place, win ? '100% charged. Bask in it.' : 'So close to that sweet, sweet electricity.', icon(ctx, win ? spark() : socket())));
  },
};
function steps(ctx, pos, track) { const a = []; for (let i = 1; i < track; i++) a.push(ctx.h('i', { class: i <= pos ? 'on' : '' })); return ctx.h('div.dp-steps', a, ctx.h('b', { html: socket() })); }

// ---------- the audience ----------
const sit = (root, ctx, a, b, x) => ctx.ui.put(root, ctx.ui.waiting(a, b, x));
export const crowd = {
  category(root, v, ctx) { sit(root, ctx, v.cat, 'Question ' + v.n + '. You play too: the crowd vote goes on the TV.'); },
  question(root, v, ctx) {
    const h = ctx.h, box = h('div.dp-opts'), foot = h('p.dp-foot');
    let mine = null;
    const els = v.opts.map((t, i) => h('button.dp-opt', { type: 'button', onclick: () => { if (mine != null || !ctx.send({ pick: i })) return; mine = i; box.classList.add('locked'); els.forEach((e, k) => e.classList.toggle('mine', k === i)); foot.textContent = 'Vote is in'; } }, h('span', { style: { background: COLORS[i] } }, LETTERS[i]), h('b', t)));
    els.forEach((e) => box.appendChild(e));
    if (v.done) { sit(root, ctx, 'Vote is in', 'Look at the TV'); return; }
    ctx.ui.put(root, h('div.dp-q', v.q), box, foot);
  },
  reveal(root, v, ctx) { sit(root, ctx, 'Look at the TV'); ctx.after(1800, () => sit(root, ctx, v.mine == null ? 'It was ' + LETTERS[v.right] : v.mine === v.right ? 'You got it!' : 'Nope', v.opts[v.right] + (v.crowd ? '. ' + v.crowd[v.right] + '% of the crowd knew.' : ''))); },
  warmup(root, v, ctx) { sit(root, ctx, v.mini.title, 'Watch them sweat on the TV.', ctx.h('div.dp-poster', { html: poster(v.mini.id) })); },
  mini(root, v, ctx) { sit(root, ctx, v.mini.title, 'Yell helpful things.'); },
  results(root, v, ctx) { sit(root, ctx, 'Look at the TV', 'Who made it?'); },
  lights(root, v, ctx) { sit(root, ctx, v.died.length ? 'Lights out' : 'It is alive!', 'Look at the TV'); },
  scores(root, v, ctx) { sit(root, ctx, 'Look at the TV'); },
  finale(root, v, ctx) { sit(root, ctx, 'Last Charge', 'Yes or no, fast. Vote with the crowd.'); },
  race(root, v, ctx) {
    if (v.done) { sit(root, ctx, 'Vote is in'); return; }
    const h = ctx.h, yn = h('div.dp-yn'); let mine = false;
    const b = [true, false].map((x, i) => h('button', { type: 'button', onclick: () => { if (mine || !ctx.send({ yes: x })) return; mine = true; yn.classList.add('locked'); b[i].classList.add('mine'); } }, x ? 'Yes' : 'No'));
    b.forEach((e) => yn.appendChild(e));
    ctx.ui.put(root, h('div.dp-cat', v.q), h('div.dp-item-big', v.item), yn);
  },
  raceout(root, v, ctx) { sit(root, ctx, v.yes ? 'Yes!' : 'No!', v.crowd ? v.crowd[v.yes ? 0 : 1] + '% of the crowd got it.' : v.item); },
  plugin(root, v, ctx) { sit(root, ctx, 'We have a winner', 'Look at the TV'); },
};
