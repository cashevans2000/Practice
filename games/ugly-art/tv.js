import './tv.css';
import { magnet, letters, picture } from './art.js';
import { TIPS } from './content.js';

/** The fridge door everything hangs on. */
function fridge(ctx, root, seed, bare) {
  const { h } = ctx;
  const bits = [[2.5, 6.6, -14], [2.6, 40, 9]].concat(bare ? [] : [[89.6, 47.6, 11]]).map(([x, y, r], i) => { const m = magnet(seed + i * 3, i === 2 ? 4 : 3); m.className += ' ua-loose'; m.style.left = x + 'rem'; m.style.top = y + 'rem'; m.style.transform = `rotate(${r}deg)`; return m; });
  ctx.ui.put(root, h('div.ua-door', h('div.ua-handle')), bits);
}
const who = (ctx, id) => ctx.player(id) || { name: '???', avatar: 'duck' };
const face = (ctx, id, size, mood) => ctx.ui.face(ctx.player(id), { size, mood });

/** The drawing under discussion, always in the same spot. */
function easel(ctx, v, replay) {
  const { h } = ctx;
  const pen = replay ? h('div.ua-pen', { html: '<svg viewBox="0 0 60 60" width="100%" height="100%"><path d="M4 56 10 38 44 4Q48 1 52 5L55 8Q59 12 56 16L22 50Z" fill="#FFC02E" stroke="#1B1436" stroke-width="4" stroke-linejoin="round"/><path class="tip" d="M4 56 10 38 22 50Z" fill="#1B1436" stroke="#1B1436" stroke-width="4" stroke-linejoin="round"/></svg>' }) : null;
  const tip = pen && pen.querySelector('.tip');
  const pic = picture(v.piece, { replay, onTip: (x, y, c) => { pen.style.opacity = 1; pen.style.transform = `translate(${Math.max(0, Math.min(1, x)) * 36.3}rem, ${Math.max(0, Math.min(1, y)) * 36.3}rem)`; tip.setAttribute('fill', c); }, onDone: () => { if (pen) pen.style.opacity = 0; } });
  return h('div.ua-easel', { class: 'tilt-' + (v.number % 3) + (replay ? ' ua-arrive' : '') }, h('div.ua-sheet', pic, v.piece.blank ? h('div.ua-blank', h('p', v.piece.blank)) : null, pen), magnet(v.number, 6.4, 'ua-pin-a'), magnet(v.number + 4, 4.6, 'ua-pin-b'));
}
const strip = (ctx, text, cls, max, min) => { const t = ctx.h('div.ua-text', text); const el = ctx.h('div.ua-strip', { class: cls || '' }, t); ctx.ui.fit(t, max, min); return el; };
const people = (n) => (n === 1 ? '1 person' : n + ' people');
const crowdNote = (n) => (n ? `${n} in the audience ${n === 1 ? 'does' : 'do'} too` : null);

function draw(root, v, ctx) {
  const { h } = ctx;
  ctx.music('think');
  fridge(ctx, root, v.round * 2);
  const map = {};
  const two = v.ids.length > 5;
  const cols = two ? Math.ceil(v.ids.length / 2) : v.ids.length;
  const size = two ? 13.6 : Math.min(20, 85 / cols - 2.4), tall = two ? 15.4 : size * 1.4;
  const wall = h('div.ua-class', { class: two ? 'two' : '', style: { gridTemplateColumns: `repeat(${cols}, ${size + 2}rem)` } }, v.ids.map((id, i) => (map[id] = h('div.ua-desk', { style: { width: size + 'rem', height: tall + 'rem', transform: `rotate(${[-3, 2, -1, 3, -2][i % 5]}deg)` } },
    magnet(i + v.round, two ? 3.4 : 4.6, 'ua-top'), face(ctx, id, size * (two ? 0.5 : 0.62)), h('div.ua-busy', { style: { animationDelay: -i * 0.37 + 's' }, html: '<svg viewBox="0 0 60 60" width="100%" height="100%"><path d="M4 56 10 38 44 4Q48 1 52 5L55 8Q59 12 56 16L22 50Z" fill="#FFC02E" stroke="#1B1436" stroke-width="4" stroke-linejoin="round"/><path d="M4 56 10 38 22 50Z" fill="#1B1436"/></svg>' }), h('div.ua-stamp', 'Done')))));
  const tip = h('div.ua-tip');
  root.appendChild(h('div.ua-head', letters(v.round > 1 ? 'Draw another one' : 'Draw it on your phone')));
  root.appendChild(h('div.ua-mid', wall));
  root.appendChild(tip);
  let n = (v.round * 3 + v.ids.length) % TIPS.length;
  const next = () => { ctx.ui.put(tip, h('div.ua-tape.pop', TIPS[n++ % TIPS.length])); ctx.after(9000, next); };
  next();
  ctx.say(v.round > 1 ? 'Round two. Draw another one.' : 'Look at your phone. Draw what it says. Do not say it out loud.');
  let prev = null;
  const set = (list) => { v.ids.forEach((id) => { const on = list.indexOf(id) >= 0; map[id].classList.toggle('is-done', on); if (on && prev && prev.indexOf(id) < 0) ctx.sfx('submit'); }); prev = list.slice(); };
  set(v.doneIds);
  return (nv) => set(nv.doneIds);
}

function count(ctx, v) { return ctx.h('div.ua-count', `Drawing ${v.number} of ${v.total}`); }

function title(root, v, ctx) {
  const { h } = ctx;
  ctx.music('think');
  fridge(ctx, root, v.number);
  ctx.sfx('whoosh');
  const row = ctx.ui.doneRow(ctx, v.ids, v.doneIds);
  const name = h('div.ua-by', who(ctx, v.piece.by).name + ' made this');
  root.appendChild(easel(ctx, v, 3000));
  root.appendChild(h('div.ua-side.is-title', count(ctx, v), h('div.ua-artist', ctx.avatar(who(ctx, v.piece.by).avatar, { size: 9 }), name), letters('What is it called?'), h('p.ua-hint', v.piece.blank ? 'Give this blank page the title it deserves.' : 'Make up a title on your phone. Fool the others.')));
  root.appendChild(h('div.ua-foot', row.el));
  ctx.ui.fit(name, 3, 1.8);
  ctx.say(`${who(ctx, v.piece.by).name} made this. What is it called?`);
  return (n) => row.set(n.doneIds);
}

function guess(root, v, ctx) {
  const { h } = ctx;
  ctx.music('vote');
  fridge(ctx, root, v.number);
  const row = ctx.ui.doneRow(ctx, v.ids, v.doneIds);
  const two = v.options.length > 6;
  root.appendChild(easel(ctx, v));
  const list = h('div.ua-options', { class: two ? 'two' : '' }, v.options.map((t, i) => { const s = strip(ctx, t, 'r' + (i % 4), two ? 2.1 : 2.7, 1.5); s.style.animationDelay = 0.15 + i * 0.13 + 's'; return s; }));
  root.appendChild(h('div.ua-side.is-guess', letters('Which is real?', 'h2'), list));
  root.appendChild(h('div.ua-foot', row.el));
  v.options.forEach((_, i) => ctx.after(150 + i * 130, () => ctx.sfx('pop')));
  ctx.say('Which title is real?');
  return (n) => row.set(n.doneIds);
}

function reveal(root, v, ctx) {
  const { h } = ctx;
  ctx.music('none');
  fridge(ctx, root, v.number, true);
  const frame = easel(ctx, v);
  const side = h('div.ua-side.is-reveal');
  root.appendChild(frame);
  root.appendChild(side);
  let at = -1;
  const crew = (ids, start, mood, tag) => h('div.ua-crew', { class: ids.length > 5 ? 'many' : '' }, ids.map((id, i) => h('div.ua-slap', { style: { animationDelay: start + i * 0.14 + 's' } }, face(ctx, id, ids.length > 5 ? 5 : ids.length > 3 ? 7.4 : 10.5, mood), tag ? h('div.ua-tag', tag) : null)));
  const slaps = (ids, start) => ids.forEach((_, i) => ctx.after(start * 1000 + i * 140, () => ctx.sfx('pop')));
  const show = (n) => {
    if (n.step === at) return;
    at = n.step;
    const s = n.now;
    ctx.hush();
    if (s.k === 'flops') {
      ctx.ui.put(side, letters('Nobody fell for', 'h2'), h('div.ua-flops', { class: s.items.length > 5 ? 'many' : s.items.length < 4 ? 'few' : '' }, s.items.map((o, i) => h('div.ua-flop', { style: { animationDelay: 0.2 + i * 0.3 + 's' } }, strip(ctx, o.text, 'r' + (i % 4), s.items.length < 4 ? 2.6 : 2.1, 1.4), h('div.ua-who', ctx.avatar(who(ctx, o.by).avatar, { size: s.items.length < 4 ? 5 : 3.2, mood: 'sad' }), h('span', who(ctx, o.by).name))))));
      s.items.forEach((_, i) => ctx.after(200 + i * 300, () => ctx.sfx('boing')));
    } else if (s.k === 'fake') {
      const late = 0.9 + s.who.length * 0.14;
      ctx.ui.put(side, h('div.ua-lead', `${people(s.who.length)} fell for`), strip(ctx, s.text, 'big pop', 4, 2), crew(s.who, 0.5, 'shock'), s.crowd ? h('div.ua-aud', crowdNote(s.crowd)) : null,
        h('div.ua-author', { style: { animationDelay: late + 's' } }, s.by ? [ctx.avatar(who(ctx, s.by).avatar, { size: 6, mood: 'happy' }), h('div.ua-wrote', h('small', 'A lie by'), h('b', who(ctx, s.by).name)), h('div.ua-pts', '+' + s.pts)] : [magnet(v.number + 7, 6), h('div.ua-wrote', h('small', 'A lie by'), h('b', 'The fridge'))]));
      ctx.sfx('reveal'); slaps(s.who, 0.5);
      ctx.after(late * 1000, () => ctx.sfx(s.by ? 'point' : 'boing'));
      ctx.say(s.text);
    } else if (s.k === 'drum') {
      ctx.ui.put(side, h('div.ua-drum', letters('The real title is'), h('div.ua-dots', [0, 1, 2].map((i) => { const m = magnet(v.number + i * 2 + 1, 6); m.style.animationDelay = i * 0.15 + 's'; return m; }))));
      ctx.sfx('drumroll');
    } else {
      frame.classList.add('ua-proud');
      const a = who(ctx, v.piece.by);
      ctx.ui.put(side, h('div.ua-lead', 'The real title'), strip(ctx, s.text, 'big real', 4.2, 2), s.who.length ? h('div.ua-lead.ua-in', { style: { animationDelay: '.6s' } }, `${people(s.who.length)} found it`) : h('div.ua-none.ua-in', { style: { animationDelay: '.7s' } }, 'Nobody. Not one person.'),
        s.who.length ? crew(s.who, 0.7, 'happy', '+' + s.pts) : null, s.crowd ? h('div.ua-aud', crowdNote(s.crowd)) : null,
        h('div.ua-author', { style: { animationDelay: 1.3 + s.who.length * 0.14 + 's' } }, ctx.avatar(a.avatar, { size: 6, mood: s.artist ? 'happy' : 'sad' }), h('div.ua-wrote', h('small', s.artist ? 'Understood artist' : 'Misunderstood artist'), h('b', a.name)), s.artist ? h('div.ua-pts', '+' + s.artist) : null));
      ctx.sfx(s.who.length ? 'ding' : 'buzz'); slaps(s.who, 0.7);
      ctx.after(1300 + s.who.length * 140, () => { if (s.artist) ctx.sfx('point'); });
      ctx.say(s.text);
    }
  };
  show(v);
  return show;
}

function vote(root, v, ctx) {
  const { h } = ctx;
  ctx.music('vote');
  fridge(ctx, root, 3, true);
  const n = v.wall.length, W = 84, H = 41.6, label = 5.4;
  let cols = 1, best = 0;
  for (let c = 1; c <= n; c++) { const s = Math.min(W / c - 2.4, H / Math.ceil(n / c) - label - 1); if (s > best) { best = s; cols = c; } }
  best = Math.min(best, 26);
  const cell = W / cols;
  const tally = h('div.ua-tally');
  root.appendChild(h('div.ua-head.is-left', letters('Best in show'), tally));
  root.appendChild(h('div.ua-wall', v.wall.map((a, i) => {
    const t = h('div.ua-name', { style: { width: Math.min(cell - 0.8, best + 4) + 'rem' } }, a.title);
    ctx.ui.fit(t, 1.7, 1.4);
    return h('div.ua-item', { style: { width: cell + 'rem', animationDelay: i * 0.09 + 's' } }, h('div.ua-small', { style: { width: best + 'rem', height: best + 'rem', transform: `rotate(${[-2, 1.5, -1, 2.5][i % 4]}deg)` } }, picture(a), a.blank ? h('div.ua-blank.sm', h('p', a.blank)) : null, magnet(i, 3, 'ua-top'), h('b.ua-num', String(i + 1))), t);
  })));
  v.wall.forEach((_, i) => ctx.after(i * 90, () => ctx.sfx('pop')));
  ctx.say('Best in show. Vote for the drawing that belongs in a gold frame.');
  let was = v.voted;
  const set = (x) => { tally.textContent = x.voted ? `${x.voted} of ${x.voters} votes are in` : 'Pick a number on your phone. Not your own.'; if (x.voted > was) ctx.sfx('submit'); was = x.voted; };
  set(v);
  return set;
}

const FRAME = '<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="M0 0H100V100H0Z M13 13V87H87V13Z" fill="#FFC02E" fill-rule="evenodd" stroke="#1B1436" stroke-width="1.4"/><path d="M4 4H96V96H4Z M9.5 9.5V90.5H90.5V9.5Z" fill="#FFE17A" fill-rule="evenodd" stroke="#1B1436" stroke-width=".9"/><path d="M0 0 13 13M100 0 87 13M0 100 13 87M100 100 87 87" stroke="#1B1436" stroke-width="1"/>' + [[6.5, 6.5], [93.5, 6.5], [6.5, 93.5], [93.5, 93.5], [50, 5.5], [50, 94.5], [5.5, 50], [94.5, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#F2AE00" stroke="#1B1436" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="1.7" fill="#fff" stroke="#1B1436" stroke-width=".8"/>`).join('') + '</svg>';

function best(root, v, ctx) {
  const { h } = ctx;
  ctx.music('none');
  fridge(ctx, root, 5, true);
  if (!v.champs.length) {
    root.appendChild(h('div.ua-center', letters('No votes at all'), h('p.ua-hint', 'The gold frame goes back in the drawer.')));
    ctx.sfx('powerdown');
    return;
  }
  const wait = h('div.ua-center', letters('And the gold frame goes to'), h('div.ua-dots', [0, 1, 2, 3].map((i) => { const m = magnet(i * 3, 7); m.style.animationDelay = i * 0.12 + 's'; return m; })));
  root.appendChild(wait);
  ctx.sfx('drumroll');
  ctx.after(1900, () => {
    root.removeChild(wait);
    const c = v.champs, solo = c.length === 1;
    const framed = (a, size) => h('div.ua-gold', { style: { width: size + 'rem', height: size + 'rem' } }, h('div.ua-canvas-in', picture(a, solo ? { replay: 2200 } : {}), a.blank ? h('div.ua-blank', h('p', a.blank)) : null), h('div.ua-gilt', { html: FRAME }));
    const votes = (a) => (a.votes === 1 ? '1 vote' : a.votes + ' votes');
    if (solo) {
      const a = c[0], name = h('div.ua-champ', who(ctx, a.by).name), t = h('div.ua-text', a.title);
      root.appendChild(h('div.ua-goldspot', framed(a, 46)));
      root.appendChild(h('div.ua-side.is-best', letters('Best in show'), h('div.ua-strip.big.real', t), h('div.ua-artist', ctx.avatar(who(ctx, a.by).avatar, { size: 10, mood: 'happy' }), h('div', name, h('div.ua-votes', votes(a) + (a.crowd ? ', one from the audience' : '')))), h('div.ua-pts.huge', '+' + v.bonus)));
      ctx.ui.fit(t, 3.6, 2); ctx.ui.fit(name, 4, 2);
      ctx.say(`Best in show. ${a.title}, by ${who(ctx, a.by).name}.`);
    } else {
      const size = Math.min(29, 84 / c.length - 3);
      root.appendChild(h('div.ua-head', letters(c.length === 2 ? 'A tie for the frame' : 'So many gold frames')));
      root.appendChild(h('div.ua-ties', c.slice(0, 6).map((a, i) => { const t = h('div.ua-name', { style: { width: size + 'rem', height: '4.4rem' } }, a.title); ctx.ui.fit(t, 2, 1.4); return h('div.ua-item', { style: { width: size + 3 + 'rem', animationDelay: i * 0.25 + 's' } }, framed(a, size), t, h('div.ua-tie-by', ctx.avatar(who(ctx, a.by).avatar, { size: 4 }), h('b', who(ctx, a.by).name), h('span', '+' + v.bonus))); })));
      ctx.say('Best in show is a tie.');
    }
    ctx.sfx('win');
    if (ctx.ui.confetti) ctx.ui.confetti(root, { n: 26, make: (size, i) => magnet(i, size + 0.6) });
  });
}

export default {
  draw,
  pens(root, v, ctx) {
    ctx.music('none');
    fridge(ctx, root, 1);
    root.appendChild(ctx.h('div.ua-center.is-pens', letters('Pens down'), ctx.h('p.ua-hint', 'Let us see what you have done.')));
    ctx.sfx('timeup');
  },
  title, guess, reveal,
  scores(root, v, ctx) {
    const box = ctx.h('div.ua-board');
    fridge(ctx, root, 2);
    root.appendChild(box);
    ctx.ui.scoreboard(box, v.board, ctx, { title: v.more ? 'One more drawing each' : 'Halfway down the fridge' });
  },
  vote, best,
};
