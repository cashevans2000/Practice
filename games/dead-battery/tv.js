import './tv.css';
import { COLORS, LETTERS, glyph, shape, junk, spark, check, cross, signal, wire, poster, wisp, socket, torchLight } from './art.js';
import { clockOf, loop } from './clock.js';

const has = (list, x) => !!list && list.indexOf(x) >= 0;
const nameOf = (ctx, id) => (ctx.player(id) || { name: '???' }).name;
/** "Jo", "Jo and Ty", "Jo, Ty and 3 more" */
function names(ctx, ids, most = 3) {
  const n = ids.map((id) => nameOf(ctx, id));
  if (n.length === 1) return n[0];
  if (n.length <= most) return n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
  return n.slice(0, most - 1).join(', ') + ' and ' + (n.length - most + 1) + ' more';
}
const art = (ctx, cls, html) => ctx.h('div.' + cls, { html });

/** One player's battery. set({charge, dead}) moves the level. */
function battery(ctx, b, { size = 4.3 } = {}) {
  const h = ctx.h, p = ctx.player(b.id) || { name: '???', avatar: 'duck' };
  const av = h('div.db-av'), fill = h('div.db-fill'), pct = h('div.db-pct');
  const el = h('div.db-b', av, h('div.db-shell', h('div.db-cap'), h('div.db-edge'), h('div.db-body', fill, pct)), h('div.db-name', p.name));
  let mood = 'none', mark = null;
  const api = {
    el, id: b.id,
    set(charge, dead) {
      el.classList.toggle('dead', !!dead);
      el.classList.toggle('low', !dead && charge <= 25);
      el.classList.toggle('mid', !dead && charge > 25 && charge <= 50);
      fill.style.transform = 'scaleY(' + (dead ? charge / 30 : charge / 100) + ')';
      pct.textContent = dead ? 'Ghost' : charge + '%';
      const m = dead ? 'asleep' : charge <= 25 ? 'sad' : undefined;
      if (m !== mood) { mood = m; ctx.ui.put(av, ctx.avatar(p.avatar, { size, mood: m }), art(ctx, 'db-wisp', wisp())); }
    },
    mood(m) { mood = 'x'; ctx.ui.put(av, ctx.avatar(p.avatar, { size, mood: m }), art(ctx, 'db-wisp', wisp())); },
    mark(text, kind) { if (mark) el.removeChild(mark); mark = h('div.db-mark.pop', { class: kind || '' }, h('span', text)); el.appendChild(mark); },
    zap() { const z = art(ctx, 'db-zap', spark()); el.appendChild(z); el.classList.add('shake'); setTimeout(() => { if (z.parentNode) el.removeChild(z); el.classList.remove('shake'); }, 600); },
  };
  api.set(b.charge, b.dead);
  return api;
}
/** All batteries side by side at the bottom. */
function lineup(ctx, bats, { before = false, tall = false } = {}) {
  const map = {};
  const el = ctx.h('div.db-line', { class: tall ? 'db-tall' : '' }, bats.map((b) => { const x = battery(ctx, before ? { id: b.id, charge: b.before, dead: b.dead } : b); map[b.id] = x; return x.el; }));
  return { el, map, get: (id) => map[id], ids: bats.map((b) => b.id), each: (fn) => bats.forEach((b) => fn(map[b.id], b)) };
}
const shelf = (ctx) => ctx.h('div.db-shelf');
const top = (ctx, v) => ctx.h('div.db-top', 'Question ' + v.n, ctx.h('span.db-tag', v.cat), v.last ? ctx.h('span.db-tag.hot', 'Last one, double points') : null);
function options(ctx, v) {
  const els = v.opts.map((t, i) => { const b = ctx.h('b', t); ctx.ui.fit(b, 3.2, 1.7); return ctx.h('div.db-opt', { style: { animationDelay: i * 0.05 + 's' } }, ctx.h('div.db-letter', { style: { background: COLORS[i] } }, LETTERS[i]), ctx.h('div.db-text', b)); });
  return { els, el: ctx.h('div.db-opts', els) };
}
function question(ctx, v) { const q = ctx.h('h1', v.q); ctx.ui.fit(q, 4.4, 2.4); return ctx.h('div.db-q', q); }

// ---------- live progress of the mini-games ----------
/** What is inside a player's battery window. Returns {el, set(run), frame(now)}. */
function widget(ctx, v, st) {
  const h = ctx.h, box = h('div.db-w'), note = h('div.db-note');
  const pips = (list) => { const els = list.map((html) => h('i.db-pip', { html })); ctx.ui.put(box, h('div.db-pips', els), note); return els; };
  const upTo = (els, n) => els.forEach((e, i) => e.classList.toggle('on', i < n));
  const many = (n, html) => { const a = []; for (let i = 0; i < n; i++) a.push(html); return a; };
  const slips = (n) => (n ? n + (n === 1 ? ' slip' : ' slips') : '');
  const s = v.shared;
  switch (v.mini.id) {
    case 'pump': {
      const fill = h('div.db-fill'), n = h('div.db-big', '0');
      ctx.ui.put(box, fill, n);
      return { el: box, set(r) { fill.style.transform = 'scaleY(' + Math.min(1, r.n / s.goal) + ')'; n.textContent = String(r.n); st.classList.toggle('done', r.n >= s.goal); } };
    }
    case 'hold': {
      const fill = h('div.db-fill', { style: { transition: 'none', transform: 'scaleY(0)' } }), top_ = 0.72;
      ctx.ui.put(box, fill, h('div.db-target', { style: { bottom: top_ * 100 + '%' } }), note);
      let run = { tries: [], down: null };
      const level = (x) => { fill.style.transform = 'scaleY(' + Math.min(1, (x / s.line) * top_) + ')'; };
      return {
        el: box,
        set(r) { run = r; const l = r.tries[r.tries.length - 1]; if (r.down == null && l != null) level(s.line + l); note.textContent = r.down != null ? 'Holding...' : l == null ? '' : Math.abs(l) <= 0.09 ? 'Perfect!' : Math.abs(l).toFixed(2) + ' s ' + (l < 0 ? 'early' : 'late'); },
        frame(now) { if (run.down != null) level(Math.max(0, now - run.down)); },
      };
    }
    case 'wires': { const e = pips(many(s.len, spark())); return { el: box, set(r) { upTo(e, r.p); note.textContent = slips(r.miss); } }; }
    case 'odd': { const e = pips(many(5, check())); return { el: box, set(r) { upTo(e, r.g); note.textContent = slips(r.miss); } }; }
    case 'torch': { const e = pips(many(5, junk('fuse'))); return { el: box, set(r) { upTo(e, r.got); note.textContent = r.got >= 5 ? 'All of them!' : ''; } }; }
    case 'green': { const e = pips(many(5, signal('go'))); return { el: box, set(r) { upTo(e, r.hits); note.textContent = r.miss ? 'Zapped ' + r.miss + 'x' : ''; } }; }
    case 'math': {
      const e = pips(many(6, check()));
      let n = 0;
      return { el: box, set(r) { r.marks.forEach((ok, i) => { if (i >= n) e[i].innerHTML = ok ? check() : cross(); e[i].classList.add('on'); }); n = r.marks.length; } };
    }
    default: { // cut
      const e = [0, 1, 2, 3, 4].map((i) => h('i', { html: wire(i, 'ok') }));
      ctx.ui.put(box, h('div.db-wirebox', e), note);
      let sig = '';
      return { el: box, set(r) {
        const now = JSON.stringify(r); if (now === sig) return; sig = now;
        e.forEach((x, i) => { x.innerHTML = wire(i, r.boom === i ? 'boom' : has(r.cuts, i) ? 'cut' : 'ok', r.live === i); });
      } };
    }
  }
}

/** The finale: one cable per player, with the outlet at the right. */
function lanes(ctx, v, { from = null } = {}) {
  const h = ctx.h, n = v.lanes.length, H = Math.min(n <= 4 ? 7 : 6, 32 / n), size = Math.min(4.6, H * 0.9), W = 66, T = v.track, map = {};
  const x = (pos) => (pos >= T ? W + 1.6 : (pos / T) * W * 1.0 - size * 0.4 + 0.4);
  const rows = v.lanes.map((l, i) => {
    const p = ctx.player(l.id) || { name: '???', avatar: 'duck' };
    const trail = h('u'), run = h('div.db-run', ctx.avatar(p.avatar, { size, mood: l.ghost ? 'asleep' : undefined }));
    const ticks = []; for (let k = 1; k < T; k++) ticks.push(h('i', { style: { left: (k / T) * 100 + '%' } }));
    const el = h('div.db-lane', { class: l.ghost ? 'ghost' : '', style: { top: i * H + 'rem', height: H + 'rem' } }, h('div.db-lname', p.name), h('div.db-cable', trail, ticks), run);
    const set = (pos) => { run.style.transform = 'translateX(' + x(pos) + 'rem)'; trail.style.transform = 'scaleX(' + Math.min(1, pos / T) + ')'; run.classList.toggle('near', pos === T - 1); };
    map[l.id] = { el, run, set };
    set(from ? from[l.id].from : l.pos);
    return el;
  });
  const socks = v.lanes.map((l, i) => h('div.db-sock', { html: socket(), style: { width: size * 0.9 + 'rem', height: size * 0.9 + 'rem', marginLeft: -size * 0.45 + 'rem', top: 0.3 + i * H + (H - size * 0.9) / 2 + 'rem' } }));
  return { map, el: h('div.db-lanes', { style: { height: n * H + 'rem', bottom: 3.6 + Math.max(0, 32 - n * H) / 2 + 'rem' } }, h('div.db-strip', socks), rows) };
}
function statement(ctx, v, kind) {
  const q = ctx.h('b', v.q), item = ctx.h('h1', v.item);
  ctx.ui.fit(q, 3, 1.8); ctx.ui.fit(item, 6.4, 2.6);
  return ctx.h('div.db-stmt', ctx.h('div.db-stmt-q', q), ctx.h('div.db-item', { class: kind || '' }, item));
}

export default {
  category(root, v, ctx) {
    ctx.music('none'); ctx.sfx('whoosh');
    ctx.ui.put(root, shelf(ctx), ctx.h('div.db-cat', ctx.h('p', 'Question ' + v.n), ctx.h('h1.pop', v.cat), v.last ? ctx.h('div.db-tag.hot.pop', 'Last question. Double points!') : null), lineup(ctx, v.bats).el);
  },

  question(root, v, ctx) {
    ctx.music('think');
    const line = lineup(ctx, v.bats);
    let prev = v.doneIds;
    const mark = (ids) => ids.forEach((id) => line.get(id) && line.get(id).el.classList.add('is-in'));
    mark(prev);
    ctx.ui.put(root, shelf(ctx), top(ctx, v), question(ctx, v), options(ctx, v).el, line.el);
    ctx.say(v.q);
    return (n) => { if (n.doneIds.length > prev.length) ctx.sfx('submit'); prev = n.doneIds; mark(prev); };
  },

  reveal(root, v, ctx) {
    ctx.music('none');
    ctx.sfx('drumroll');
    const line = lineup(ctx, v.bats, { before: true }), opt = options(ctx, v);
    const right = v.picks.filter((p) => p.i === v.right).map((p) => p.id);
    ctx.ui.put(root, shelf(ctx), top(ctx, v), question(ctx, v), opt.el, line.el);
    opt.els.forEach((el, i) => {
      const who = v.picks.filter((p) => p.i === i);
      if (who.length) el.appendChild(ctx.h('div.db-chips.pop', { style: { animationDelay: 0.3 + i * 0.15 + 's' } }, who.map((p) => ctx.avatar((ctx.player(p.id) || {}).avatar, { size: 3 }))));
    });
    ctx.after(1700, () => {
      ctx.sfx('ding');
      opt.els.forEach((el, i) => {
        el.classList.add(i === v.right ? 'right' : 'wrong');
        if (i === v.right) el.appendChild(ctx.h('div.db-burst.pop', { html: spark() }));
        if (v.crowd) el.appendChild(ctx.h('div.db-share', 'Crowd ' + v.crowd[i] + '%'));
      });
      ctx.say(v.opts[v.right]);
      right.forEach((id) => { const b = line.get(id); if (b) { b.mark('+' + v.gains[id], 'up'); b.el.classList.add('is-in'); } });
    });
    const hurt = v.bats.filter((b) => right.indexOf(b.id) < 0);
    const leechOnly = {}; v.leeches.forEach((l) => { leechOnly[l.to] = (leechOnly[l.to] || 0) + l.n; });
    ctx.after(3000, () => {
      if (hurt.length) ctx.sfx('zap');
      hurt.forEach((b) => { const x = line.get(b.id), after = b.charge + (leechOnly[b.id] || 0); x.zap(); x.set(after, b.dead); if (b.dead) x.mark('Missed', 'ghost'); else x.mark('-' + (b.before - after) + '%', 'down'); });
      if (!hurt.length) ctx.sfx('win');
    });
    ctx.after(4300, () => {
      v.bats.forEach((b) => line.get(b.id).set(b.charge, b.dead));
      if (!v.leeches.length) return;
      ctx.sfx('powerdown');
      const mid = (id) => 48 + (line.ids.indexOf(id) - (line.ids.length - 1) / 2) * 8.9;
      const wiresUp = v.leeches.map((l) => { const a = mid(l.to), b = mid(l.from), up = 35.5 - Math.abs(a - b) * 0.06; const d = `M${a} 42 C${a} ${up} ${b} ${up} ${b} 42`; return `<path d="${d}" fill="none" stroke="#1B1436" stroke-width="1.1"/><path d="${d}" fill="none" stroke="#C9A2FF" stroke-width=".6" stroke-dasharray="1.2 .5"/>`; }).join('');
      root.appendChild(ctx.h('div.db-leech', { html: `<svg viewBox="0 0 96 54" width="100%" height="100%">${wiresUp}</svg>` }));
      v.leeches.forEach((l) => line.get(l.from).mark('Stole ' + l.n + '%', 'ghost'));
      Object.keys(leechOnly).forEach((id) => { const b = line.get(id); b.el.classList.add('shake'); b.mark('-' + leechOnly[id] + '%', 'ghost'); });
    });
  },

  warmup(root, v, ctx) {
    ctx.music('tense'); ctx.sfx(v.surge ? 'win' : 'zap');
    const line = lineup(ctx, v.bats);
    line.each((b) => b.el.classList.add(has(v.who, b.id) ? 'is-in' : 'off'));
    const why = v.surge ? 'Nobody got it wrong. Everyone plays, and charge only goes up.' : v.who.length === 1 ? names(ctx, v.who) + ' has to save that battery alone.' : names(ctx, v.who) + ' can still save their charge.';
    ctx.ui.put(root, shelf(ctx), ctx.h('div.db-warm',
      ctx.h('div.db-warm-txt', ctx.h('span.db-tag', { class: v.surge ? '' : 'hot' }, v.surge ? 'Power surge' : 'Short circuit'), ctx.h('h1.pop', v.mini.title), ctx.h('p', v.mini.rule), ctx.h('p.db-small', why)),
      ctx.h('div.db-poster.pop', { html: poster(v.mini.id) })), line.el);
    ctx.say(v.mini.title + '. ' + v.mini.rule);
    return (n) => n.bets.forEach((b) => { const x = line.get(b.id); if (x && !x.bet) { x.bet = true; x.el.classList.remove('off'); x.mark('Bet is in'); ctx.sfx('submit'); } });
  },

  mini(root, v, ctx) {
    ctx.music('tense');
    const h = ctx.h, n = v.who.length, clock = clockOf(v), S = {};
    const ghost = {}; v.bats.forEach((b) => { ghost[b.id] = b.dead; });
    const stations = v.runs.map((r) => {
      const p = ctx.player(r.id) || { name: '???', avatar: 'duck' };
      const bets = h('div.db-bets'), slot = h('div'), el = h('div.db-st', { class: ghost[r.id] ? 'ghost' : '' }, h('div.db-av', ctx.avatar(p.avatar, { size: n <= 5 ? 6.4 : 4.3, mood: ghost[r.id] ? 'asleep' : undefined })), h('div.db-shell', h('div.db-cap'), h('div.db-edge'), h('div.db-body', slot)), h('div.db-name', p.name), bets);
      const w = widget(ctx, v, el);
      slot.appendChild(w.el);
      S[r.id] = { el, w, bets, nb: 0, done: false, was: '' };
      return el;
    });
    let signalEl = null, shown = '', showEls = null;
    if (v.mini.id === 'green') signalEl = h('div.db-signal', { html: signal('') });
    if (v.mini.id === 'wires' && v.shared.seq) showEls = v.shared.seq.map((c) => h('i', { html: shape(c), style: { background: COLORS[c] } }));
    ctx.ui.put(root, h('div.db-mhead', h('h1', v.mini.title), h('p', v.mini.rule)), signalEl, showEls ? h('div.db-show', showEls) : null, h('div.db-stations', { class: (n <= 5 ? 'big' : '') + (n <= 3 ? ' few' : '') }, stations));
    const update = (nv) => {
      clock.sync(nv, ctx.room.paused);
      nv.runs.forEach((r) => {
        const s = S[r.id]; if (!s) return;
        const sig = JSON.stringify(r);
        if (sig === s.was) return;
        const first = !s.was; s.was = sig;
        s.w.set(r);
        if (r.boom != null && !s.el.classList.contains('boom')) { s.el.classList.add('boom'); if (!first) ctx.sfx('zap'); } else if (!first && v.mini.id !== 'pump') ctx.sfx('pop');
        if (r.done && r.boom == null && !s.done) { s.done = true; s.el.classList.add('done'); if (!first) ctx.sfx('ding'); }
      });
      nv.who.forEach((id) => {
        const on = nv.bets.filter((b) => b.on === id || (nv.who.length === 1 && b.on === 'yes')).map((b) => b.id), s = S[id];
        if (s && on.length !== s.nb) { s.nb = on.length; ctx.ui.put(s.bets, on.map((x) => ctx.avatar((ctx.player(x) || {}).avatar, { size: 2.6 }))); }
      });
    };
    update(v);
    const stop = loop(() => {
      const t = clock.now();
      for (const id in S) if (S[id].w.frame) S[id].w.frame(t);
      if (signalEl) {
        const cur = v.shared.list.filter((x) => t >= x.a && t <= x.b)[0], k = cur ? cur.k + cur.a : '';
        if (k !== shown) { shown = k; signalEl.innerHTML = signal(cur ? cur.k : ''); }
      }
      if (showEls) { const at = Math.floor((t - v.shared.from) / v.shared.step); showEls.forEach((e, i) => { e.classList.toggle('lit', i === at); if (t >= v.shared.end) e.style.display = 'none'; }); }
    });
    return { update, destroy: stop };
  },

  results(root, v, ctx) {
    ctx.music('none'); ctx.sfx('reveal');
    const line = lineup(ctx, v.bats.map((b) => { const r = v.results.filter((x) => x.id === b.id)[0]; return { id: b.id, charge: b.charge, before: r ? r.before : b.charge, dead: b.dead }; }), { before: true, tall: true });
    const word = (s) => (s >= 0.95 ? 'Perfect' : s >= 0.6 ? 'Saved it' : s >= 0.35 ? 'Close one' : 'Fried');
    line.each((b) => { if (!v.results.some((r) => r.id === b.id)) b.el.classList.add('off'); });
    const sub = v.betWins.length ? names(ctx, v.betWins) + (v.betWins.length === 1 ? ' bet right: +150' : ' bet right: +150 each') : v.surge ? 'Free charge for everybody.' : 'Good runs get their charge back. Bad ones lose more.';
    ctx.ui.put(root, shelf(ctx), ctx.h('div.db-rhead', ctx.h('h1', !v.best.length ? 'Nobody saved anything' : names(ctx, v.best, 2) + ' did it best'), ctx.h('p', sub)), line.el);
    ctx.after(900, () => {
      let up = false, down = false;
      v.results.forEach((r) => {
        const b = line.get(r.id), d = r.after - r.before;
        b.set(r.after, r.ghost);
        b.mark(word(r.s));
        if (d > 0) { up = true; b.el.classList.add('is-in'); } else if (d < 0) { down = true; b.zap(); }
        if (!r.ghost && r.after <= 0) b.mood('shock');
        const tag = ctx.h('div.db-mark.low2.pop', { class: r.ghost ? 'ghost' : d < 0 ? 'down' : 'up' }, ctx.h('span', r.ghost ? r.after + ' of 30' : (d > 0 ? '+' : '') + d + '%'));
        b.el.appendChild(tag);
      });
      ctx.sfx(down ? 'zap' : 'point'); if (up && down) ctx.after(450, () => ctx.sfx('point'));
    });
  },

  lights(root, v, ctx) {
    const h = ctx.h;
    const body = (id, dead) => { const p = ctx.player(id) || { name: '???', avatar: 'duck' }; const b = battery(ctx, { id, charge: dead ? 0 : 30, dead: false }, { size: 5 }); b.mood(dead ? 'asleep' : 'happy'); b.el.style.margin = '0 auto'; b.el.removeChild(b.el.lastChild); return h('div.db-corpse', { style: { width: Math.min(11, 78 / Math.max(v.died.length, v.back.length, 1)) + 'rem' } }, b.el, h('div.db-name', p.name)); };
    const alive = () => {
      ctx.sfx('win');
      const t = h('h1', names(ctx, v.back) + (v.back.length === 1 ? ' is' : ' are') + ' back from the dead');
      ctx.ui.fit(t, 6, 3);
      ctx.ui.put(root, h('div.db-dark.db-alive', t, h('div.db-body-row', v.back.map((id) => body(id, false))), h('p.db-rules', 'Three right answers as a ghost, and the juice is back. 30% on the meter.')));
    };
    if (!v.died.length) { ctx.music('none'); return alive(); }
    ctx.music('none'); ctx.sfx('powerdown');
    const n = v.died.length, rx = Math.min(43, Math.max(17, n * 5.6)), t = h('h1', names(ctx, v.died) + (n === 1 ? ' is out of juice' : ' are out of juice'));
    ctx.ui.fit(t, 6, 3);
    ctx.ui.put(root, h('div.db-dark', h('div.db-beam', { html: `<svg viewBox="0 0 96 54" width="100%" height="100%"><path d="M46 54 L${48 - rx} 27 L${48 + rx} 27 L50 54 Z" fill="#B9A24A"/><ellipse cx="48" cy="26" rx="${rx}" ry="13.5" fill="#FFE98A"/></svg>` }), t, h('div.db-body-row', v.died.map((id) => body(id, true))), h('p.db-rules', 'Ghosts answer for half points and suck charge from the living. Three right answers and they are back.')));
    ctx.say(t.textContent);
    if (v.back.length) ctx.after(5200, alive);
  },

  scores(root, v, ctx) { ctx.music('none'); ctx.ui.scoreboard(root, v.board, ctx, { title: 'Scores' }); },

  finale(root, v, ctx) {
    ctx.music('tense'); ctx.sfx('powerdown');
    ctx.ui.put(root, ctx.h('div.db-fin', ctx.h('h1.pop', 'Last Charge'), ctx.h('p', 'Yes or no, fast. Right moves you 1 step, right and quick moves you 2, wrong moves you back.'), ctx.h('p', 'Reach the outlet, get one more right, and you are plugged in. First one wins the game.')), lanes(ctx, v).el);
    ctx.say('Last charge. First one to plug in wins the game.');
  },
  race(root, v, ctx) {
    ctx.music('tense'); ctx.sfx('whoosh');
    const l = lanes(ctx, v);
    let prev = v.doneIds;
    const mark = (ids) => ids.forEach((id) => l.map[id] && l.map[id].run.classList.add('is-in'));
    mark(prev);
    ctx.ui.put(root, statement(ctx, v), l.el);
    ctx.say(v.fresh ? v.q + ' ' + v.item : v.item);
    return (n) => { if (n.doneIds.length > prev.length) ctx.sfx('submit'); prev = n.doneIds; mark(prev); };
  },
  raceout(root, v, ctx) {
    const l = lanes(ctx, v, { from: v.moves }), s = statement(ctx, v, v.yes ? 'yes' : 'no');
    s.appendChild(ctx.h('div.db-verdict.pop', { html: v.yes ? check() : cross() }));
    ctx.sfx(v.yes ? 'ding' : 'buzz');
    ctx.ui.put(root, s, l.el, v.crowd ? ctx.h('div.db-crowd', 'Crowd: ' + v.crowd[v.yes ? 0 : 1] + '% right') : null);
    ctx.after(500, () => {
      ctx.sfx(v.plugged.length ? 'zap' : 'whoosh');
      for (const id in v.moves) {
        const m = v.moves[id], x = l.map[id]; if (!x) continue;
        x.set(m.to);
        if (m.ok == null) continue;
        const d = m.to - m.from;
        x.run.insertBefore(ctx.h('div.db-delta.pop', { class: m.ok ? '' : 'bad', style: m.to > v.track - 3 ? { order: '-1', marginRight: '.4rem' } : {} }, m.to === v.track ? 'Plugged in!' : m.ok && !d ? 'At the outlet' : d === 0 ? 'Oops' : (d > 0 ? '+' : '') + d), null);
      }
    });
  },
  plugin(root, v, ctx) {
    ctx.music('results'); ctx.sfx('win');
    const h = ctx.h, id = v.order[0], p = ctx.player(id) || { name: '???', avatar: 'duck' };
    const t = h('h1', p.name + (v.won ? ' plugs in first!' : ' got the closest')), fill = h('div.db-fill', { style: { transform: 'scaleY(0)' } }), pct = h('div.db-pct', '0%');
    ctx.ui.fit(t, 5.4, 2.8);
    ctx.ui.put(root, shelf(ctx), h('div.db-win', t, h('div.db-win-bat',
      h('div.db-win-spark', { html: spark(), style: { left: '-9rem', top: '4rem' } }), h('div.db-win-spark', { html: spark('#5AB8F5'), style: { right: '-9rem', top: '9rem', animationDelay: '.35s' } }),
      h('div.db-av', ctx.avatar(p.avatar, { size: 12, mood: 'happy' })), h('div.db-shell', h('div.db-cap'), h('div.db-edge'), h('div.db-body', fill, pct)))),
    h('div.db-order', h('h2', 'Everybody else'), v.order.slice(1).map((x, i) => { const q = ctx.player(x) || { name: '???', avatar: 'duck' }; return h('div.db-orow', { style: { animationDelay: 1 + i * 0.12 + 's' } }, h('b', String(i + 2)), ctx.avatar(q.avatar, { size: 3.6 }), h('span', q.name)); })));
    ctx.after(400, () => { ctx.sfx('zap'); fill.style.transform = 'scaleY(1)'; let c = 0; const up = () => { c = Math.min(100, c + 5); pct.textContent = c + '%'; if (c < 100) ctx.after(40, up); }; up(); });
    ctx.say(t.textContent);
  },
};
