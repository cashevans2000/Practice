import './tv.css';
import { createRules } from './rules.js';
import { createScene } from './scene.js';
import { noises } from './sound.js';
import { the, what } from './pool.js';
import { EV_FAIL } from './rules.js';
const EV = { gulls: ['Seagulls!', 'Everybody tap like mad'], zap: ['Lightning!', 'Nobody touch anything'], leak: ['A hole!', 'Everybody hold your thumb on it'], custard: ['Custard!', 'Everybody wipe it off'] };
export default function start(ctx) {
  const { h, root, players, sfx, clear, fitLine } = ctx, snd = noises(ctx), name = (id) => ctx.player(id).name; let scene = null, ui = null, clockEl = null, live = false, shown = null;
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const R = createRules({ players, after: ctx.after, now: ctx.now, rand: ctx.rand, pick: ctx.pick, shuffle: ctx.shuffle, ui: ctx.ui, fx: ctx.fx, on, countdown: ctx.countdown, finish: (rows) => ctx.end(rows) }), G = R.G;
  scene = createScene(ctx, R); ui = h('div.dw-ui'); root.appendChild(ui); scene.on.hit = () => { snd.crash(); ctx.cue(['dw_ow', 'dw_crash'], 'Ow.'); };
  const show = (...k) => { clear(ui); k.forEach((x) => x && ui.appendChild(x)); }, clock = (cls) => ((shown = null), (clockEl = h('div.dw-tclock' + (cls || ''))));
  const pop = (el, ms = 300) => { if (el.animate && !ctx.calm()) el.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1 }, { transform: 'none' }], { duration: ms, easing: 'ease-out' }); return el; };
  const big = (t, cls) => pop(h('h1.dw-big' + (cls || ''), t));
  function on(e, d) {
    if (!scene) return;
    if (e === 'phase') return phase(d);
    if (e === 'say') d.o.words = d.o.c.n + ', ' + what(d.o.c, d.o.v).toLowerCase().replace(/^to (.*)$/, (m, x) => 'to ' + d.o.c.o[d.o.v]) + '!';
    else if (e === 'done') { scene.good(d.id); snd.up(); }
    else if (e === 'miss') { scene.miss(d.id, 'Nobody did ' + the(d.n).replace(/^The /, 'the ')); snd.down(); }
    else if (e === 'boom') { scene.boom(the(d.n) + ' backfired'); snd.boom(); }
    else if (e === 'rope') { scene.rope(); snd.rope(); }
    else if (e === 'event') { const w = EV[d], b = h('div.dw-event', big(w[0]), h('p', w[1])); ui.appendChild(b); sfx('timeup'); ctx.cue('dw_' + d, w[0] + ' ' + w[1]); ({ gulls: snd.gull, zap: snd.thunder, leak: snd.rope, custard: snd.splat })[d](); if (d === 'gulls') [500, 1100, 1900, 2800, 3700].forEach((m) => ctx.after(m, () => G.ev && snd.gull())); if (d === 'zap') [1900, 3000, 4100].forEach((m) => ctx.after(m, () => { if (G.ev) { snd.thunder(); scene.flash(0.7); } })); }
    else if (e === 'eventEnd') { const old = ui.querySelector('.dw-event'); if (old) ui.removeChild(old); const f = d.fail, t = !f.length ? 'Everybody did it. Incredible.' : d.all ? 'Everybody ' + EV_FAIL[d.k] + '.' : f.length > 3 ? f.length + ' people ' + EV_FAIL[d.k] + '.' : list(f.map(name)) + ' ' + EV_FAIL[d.k] + '.', b = h('div.dw-event', big(t, '.dw-res')); fitLine(b.firstChild); ui.appendChild(b); ctx.after(2300, () => { if (b.parentNode === ui) ui.removeChild(b); }); scene.fails(f); if (f.length) { snd.boom(); ctx.cue(f.length ? 'dw_evbad' : 'dw_evgood', t); } else sfx('win'); }
    else if (e === 'good') { scene.hop(d); sfx('pop'); } else if (e === 'slip') sfx('zap');
    else if (e === 'seen' || e === 'ready' || e === 'voted') { sfx('submit'); scene.hop(d); }
    else if (e === 'off') { ctx.music('tense'); live = true; }
  }
  function phase(p) {
    live = p === 'fly' && G.going; scene.phase(p);
    if (p === 'pack') {
      ctx.music('think'); const cap = h('h1.dw-cap'), step = players.length > 5 ? 750 : 1000; show(h('div.dw-top', h('p.dw-sub', 'Everybody packed one precious thing'), cap));
      G.ids.forEach((id, i) => ctx.after(500 + i * step, () => { if (G.phase !== 'pack') return; cap.textContent = name(id) + ' brought ' + G.P[id].treasure[1]; fitLine(cap); pop(cap, 200); scene.hop(id); scene.mood(id, 'happy', 1); sfx('boing'); }));
    } else if (p === 'brief') {
      ctx.music('think'); show(h('div.dw-brief2', h('p.dw-sub', 'Flight ' + G.fl + ' of 3' + (G.fl === 3 ? '. Points count double' : '')), pop(h('h1', G.place.name)), h('p.dw-sky', G.theme ? 'Today a lot of things are called ' + G.theme + '. Sorry.' : G.place.sky), h('div.dw-warn', h('b', 'Peek at your phone.'), h('p', 'There may be a Sinker in this basket. There may be nobody. Hide your screen.'))), clock('.dw-low'));
      ctx.cue('dw_f' + G.fl, 'Flight ' + G.fl + '. ' + G.place.name + '. Peek at your phone, and hide it.');
    } else if (p === 'fly') { ctx.music('none'); show(h('div.dw-left', h('small', 'Land in'), ((shown = null), (clockEl = h('b'))), h('span', G.place.name)));
    } else if (p === 'land') { ctx.music('none'); sfx('win'); show(h('div.dw-top.dw-hi', big('Still flying!'), h('p.dw-sub', Math.round(G.alt) + ' points each. Now, who was trying to stop us?'))); ctx.cue('dw_land', 'Still flying. Somehow.');
    } else if (p === 'crash') { ctx.music('none'); snd.bye(); show(); ctx.after(3700, () => { if (G.phase === 'crash') show(h('div.dw-top.dw-hi', big('We hit the ground'), h('p.dw-sub', 'It took ' + Math.round(G.t) + ' seconds.'))); });
    } else if (p === 'argue') argue();
    else if (p === 'vote') { show(h('div.dw-top', big('Who is the Sinker?'), h('p.dw-sub', 'Vote on your phone. Or say it was nobody.')), clock()); ctx.music('vote'); sfx('timeup'); ctx.cue('dw_vote', 'Who is the Sinker? Vote.'); scene.moods('mad', 12);
    } else if (p === 'verdict') verdict(); else if (p === 'truth') truth(); else if (p === 'score') score();
  }
  function argue() {
    ctx.music('vote'); const line = h('div.dw-line'); show(h('div.dw-top.dw-arg', h('h1', 'Whose fault was that?')), line, clock()); ctx.cue('dw_argue', 'Whose fault was that? Argue.');
    G.clues.forEach((q, i) => ctx.after(900 + i * 3300, () => { if (G.phase !== 'argue') return; const p = q.who && ctx.player(q.who), el = h('div.dw-note', { class: 'n' + i }, h('i'), p ? ctx.gremlin(p.look, 5.2, 'shock') : null, h('p', q.text)); line.appendChild(el); if (el.animate && !ctx.calm()) el.animate([{ transform: 'translateY(-26rem) rotate(9deg)' }, { transform: `translateY(1rem) rotate(${i % 2 ? 3 : -3}deg)` }, { transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)` }], { duration: 420, easing: 'ease-out' }); sfx('reveal'); if (q.who) { scene.stare(q.who, 3); scene.mood(q.who, 'shock', 2.6); G.ids.forEach((id) => { if (id !== q.who) scene.mood(id, 'mad', 2.6); }); } }));
  }
  function verdict() {
    const r = G.result, head = h('h1.dw-big'), sub = h('p.dw-sub'), at = 1600 + r.votes.length * 450; head.textContent = 'The votes'; show(h('div.dw-top', head, sub)); ctx.music('none');
    ctx.after(at - 700, () => { const o = r.out; head.textContent = o.length ? 'You all blame ' + list(o.map(name)) : r.nobody ? 'You blame nobody' : 'You can\'t agree on anything'; fitLine(head); pop(head); sub.textContent = o.length ? 'Goodbye, ' + list(o.map((id) => r.lost[id][1])) : 'Everybody keeps their stuff.'; sfx(o.length ? 'whoosh' : 'powerdown'); if (o.length) { snd.bye(); ctx.cue('dw_blame', 'Goodbye, ' + list(o.map((id) => r.lost[id][1])) + '.'); ctx.after(3300, () => snd.far()); } });
  }
  function truth() {
    const r = G.result, head = h('h1.dw-big'), sub = h('p.dw-sub'); show(h('div.dw-top.dw-hi.dw-dark2', head, sub)); head.textContent = 'And the Sinker was'; sfx('drumroll'); ctx.after(1600, () => sfx('drumroll')); ctx.cue('dw_was', 'And the Sinker was...');
    ctx.after(3150, () => {
      const s = r.sinker; snd.click(); head.textContent = s ? name(s) : 'Nobody'; pop(head, 420); sfx('reveal'); sfx(s ? 'zap' : 'powerdown'); ctx.cue(s ? 'dw_that' : 'dw_nobody', s ? name(s) + '.' : 'Nobody. You are all just bad at this.', { names: s ? [name(s)] : null, always: true });
      if (s) { const t = r.tricks, b = []; if (r.fakes) b.push(r.fakes + (r.fakes === 1 ? ' fake order' : ' fake orders')); if (t[0]) b.push(t[0] + (t[0] === 1 ? ' greasing' : ' greasings')); if (t[1]) b.push(t[1] + (t[1] === 1 ? ' label swap' : ' label swaps')); if (t[2]) b.push(t[2] + (t[2] === 1 ? ' rope cut' : ' ropes cut')); sub.textContent = b.length ? list(b) + '.' : 'Did nothing at all. Got paid anyway.'; G.ids.forEach((id) => scene.mood(id, id === s ? 'happy' : 'mad', 6)); scene.stare(s, 6); for (let i = 0; i < 5; i++) ctx.after(i * 460, () => scene.hop(s)); } else { sub.textContent = 'You are all just bad at this.'; scene.moods('sad', 6); }
    });
  }
  function score() {
    const n = G.ids.length, rows = G.ids.slice().sort((a, b) => G.P[b].score - G.P[a].score), top = Math.max(1, G.P[rows[0]].score); ctx.music('think'); sfx('whoosh');
    show(h('div.dw-score', h('h1', G.fl < 3 ? 'After flight ' + G.fl : 'Final scores'), rows.map((id, i) => { const p = G.P[id], bar = h('i'), num = h('b.n', p.score - p.got + ''), r = h('div.dw-srow', { style: { height: Math.min(10.2, 40 / n) + 'rem' } }, ctx.gremlin(ctx.player(id).look, Math.min(7, 36 / n), i ? 'normal' : 'happy'), h('div.nm', p.name), h('div.bar', bar, h('span', p.why.map((w) => '+' + w[0] + ' ' + w[1]).join('  ') || 'Nothing. Nothing at all.')), num); bar.style.width = 100 * (p.score - p.got) / top + '%'; bar.style.background = ctx.player(id).color; ctx.after(700 + (n - i) * 160, () => { bar.style.width = 100 * p.score / top + '%'; num.textContent = p.score; sfx('point'); }); return r; }), G.fl === 2 ? h('p.dw-sub', 'The last flight counts double. Anybody can still win.') : null));
  }
  R.start(); let beeped = 0;
  ctx.loop((dt) => { R.sim(dt); scene.sim(dt); }, (dt) => {
    const q = scene.draw(); snd.frame(dt, { low: q.low, burn: q.burn, hiss: !!(G.ev && G.ev.k === 'leak'), on: G.phase === 'fly' });
    if (clockEl && clockEl.parentNode) { const v = Math.max(0, Math.ceil(G.phase === 'fly' ? G.len - G.t : G.until - ctx.now())); if (v !== shown) { shown = v; clockEl.textContent = v; clockEl.classList.toggle('hot', v <= 5); if (v <= 5 && v > 0 && v !== beeped && (G.phase === 'argue' || G.phase === 'vote' || (G.phase === 'fly' && live))) { beeped = v; sfx('tick'); } } }
  });
  return { input: R.input, gone: R.gone, back: R.back, resize: scene.resize, destroy() { snd.stop(); } };
}
