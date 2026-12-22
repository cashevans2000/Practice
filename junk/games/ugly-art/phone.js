import './phone.css';
import { createPad, drawing } from './pad.js';
import { PAIRS } from './ink.js';
import { magnet, picture } from './art.js';

const nameOf = (ctx, id) => (ctx.player(id) || { name: '???' }).name;
const wait = (ctx, root, title, note, i) => ctx.ui.put(root, ctx.ui.waiting(title, note, magnet(i, 6)));
const thumb = (d, blank) => { const el = document.createElement('div'); el.className = 'ua-thumb'; el.appendChild(picture(d)); if (blank) el.classList.add('is-blank'); return el; };

const icon = (d) => ({ html: `<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">${d}</svg>` });
const crayon = (c) => icon(`<path d="M12 38V17L17 5Q20 1 23 5L28 17V38Z" fill="${c}" stroke="#1B1436" stroke-width="3" stroke-linejoin="round"/><path d="M12 18H28" stroke="#1B1436" stroke-width="3"/>`);
const rubber = icon('<path d="M5 25 21 7Q24 4 27 7L35 15Q38 18 35 21L21 36H13L5 29Q3 27 5 25Z" fill="#fff" stroke="#1B1436" stroke-width="3" stroke-linejoin="round"/><path d="M14 15 29 28 21 36H13L5 29Q3 27 5 25Z" fill="#FF7FB0" stroke="#1B1436" stroke-width="3" stroke-linejoin="round"/>');
const back = icon('<path d="M15 6 5 15 15 24M6 15H24Q35 15 35 25T24 35H14" fill="none" stroke="#1B1436" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>');
const bin = icon('<path d="M8 12H32L30 36H10ZM5 12H35M15 12V6H25V12M16 19V29M24 19V29" fill="none" stroke="#1B1436" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>');

/** Send the page. Small drawings go often, big ones less so. */
const cargo = (key) => drawing(key);

function drawScene(root, v, ctx) {
  let fitPad = () => {}, view = v, pad = null, off = null, sent = '', timer = 0, asked = false;
  const { h } = ctx;

  function studio() {
    leave();
    const tool = (cls, art, label, fn) => h('button.ua-tool', Object.assign({ type: 'button', class: cls, 'aria-label': label, onclick: fn }, art));
    const inks = [0, 1, 2].map((c) => tool('is-ink', c === 2 ? rubber : crayon(PAIRS[v.pair][c]), c === 2 ? 'Eraser' : 'Color ' + (c + 1), () => { pad.setColor(c); mark(); }));
    const sizes = [0, 1, 2].map((s) => tool('is-size', { html: `<i style="width:${[6, 14, 25][s]}px;height:${[6, 14, 25][s]}px"></i>` }, ['Thin', 'Medium', 'Fat'][s], () => { pad.setSize(s); mark(); }));
    const undo = tool('', back, 'Undo', () => pad.undo());
    const wipe = tool('', bin, 'Clear the page', () => pad.clear());
    const done = h('button.btn.btn-main.ua-done', { type: 'button', onclick: hand }, 'Hang it up');
    const say = h('div.ua-say', { role: 'status' });
    pad = createPad({ key: v.key, pair: v.pair, onChange: () => { asked = false; mark(); tell(''); }, onFull: () => { tell('Out of ink. Undo something.'); ctx.buzz(60); } });
    function tell(t) { say.textContent = t; say.classList.toggle('on', !!t); }
    function mark() {
      inks.forEach((b, i) => b.classList.toggle('on', pad.color === i));
      sizes.forEach((b, i) => { b.classList.toggle('on', pad.size === i); b.style.color = pad.color === 2 ? '#FFFFFF' : PAIRS[v.pair][pad.color]; b.classList.toggle('is-rubber', pad.color === 2); });
      undo.disabled = !pad.canUndo();
      wipe.disabled = pad.empty();
      done.textContent = asked ? 'Yes, blank' : 'Hang it up';
    }
    function hand() {
      pad.finish();
      if (pad.empty() && !asked) { asked = true; mark(); tell('Hand in a blank page? Bold.'); return; }
      ctx.send({ done: true, strokes: cargo(v.key) });
    }
    const paper = h('div.ua-paper', magnet(v.pair, 2.6, 'top'), pad.el, say);
    const page = h('div.ua-studio', h('div.ua-brief', h('small', 'Draw this'), h('b', v.title)), paper, h('div.ua-tools', h('div.ua-row', inks, h('span.ua-split'), sizes), h('div.ua-row', undo, wipe, done)));
    ctx.ui.put(root, page);
    mark();
    const layout = () => {
      if (!pad || !page.clientWidth) return; // paused screens are hidden
      const wide = window.innerWidth > window.innerHeight && window.innerHeight < 560;
      page.classList.toggle('wide', wide);
      root.classList.toggle('ua-wide', wide);
      const top = page.getBoundingClientRect().top + (window.pageYOffset || 0);
      const room = window.innerHeight - top - 8;
      const used = page.children[0].offsetHeight + page.children[2].offsetHeight;
      const size = wide ? Math.min(room - 6, page.clientWidth * 0.6) : Math.min(page.clientWidth - 6, room - used - 26);
      pad.resize(Math.max(150, Math.floor(size)));
    };
    fitPad = layout;
    const soon = () => { layout(); setTimeout(layout, 120); setTimeout(layout, 450); };
    window.addEventListener('resize', soon);
    window.addEventListener('orientationchange', soon);
    window.scrollTo(0, 0);
    document.body.classList.add('ua-still');
    soon();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    off = () => { window.removeEventListener('resize', soon); window.removeEventListener('orientationchange', soon); document.body.classList.remove('ua-still'); };
    // Lost everything (new tab, blocked storage)? The server has our last draft.
    if (!pad.canUndo()) ctx.send({ need: true });
    ctx.on('draft', (d) => { if (pad && d.key === v.key) { pad.load(d.strokes); mark(); } });
    beat();
  }
  // The server gets a draft every few seconds, only when something changed. So when time is up, it already has the drawing.
  function beat() {
    clearTimeout(timer);
    fitPad();
    const s = cargo(v.key), sig = JSON.stringify(s);
    if (sent === '' && !s.length) sent = sig;
    if (sig !== sent && window.navigator.onLine !== false && ctx.send({ strokes: s })) sent = sig;
    timer = setTimeout(beat, sig.length > 15000 ? 5000 : 2500);
  }
  function leave() { clearTimeout(timer); if (off) off(); off = null; if (pad) pad.destroy(); pad = null; root.classList.remove('ua-wide'); }
  function gallery() {
    leave();
    const again = h('button.btn.btn-quiet', { type: 'button', onclick: () => ctx.send({ undone: true }) }, 'Wait, one more line');
    ctx.ui.put(root, h('div.waiting', h('div.ua-hung', magnet(v.pair, 2.6, 'top'), thumb({ strokes: drawing(v.key), pair: v.pair })), h('h2', 'It is on the fridge'), h('p', drawing(v.key).length ? 'Nobody knows what it is yet. Perfect.' : 'A blank page. A bold statement.')), again);
  }
  if (view.done) gallery(); else studio();
  return {
    update(n) { if (n.done !== view.done) { view = n; if (n.done) gallery(); else studio(); } view = n; },
    destroy: leave,
  };
}

/** One tap list that unlocks again if the tap never reached the server. */
function pickOne(ctx, make) {
  let at = 0, el = null;
  const box = ctx.h('div');
  const fresh = () => { at = 0; el = make((d) => { at = Date.now(); if (!ctx.send(d)) ctx.after(1500, fresh); }); ctx.ui.put(box, el); };
  fresh();
  return { el: box, check: () => { if (at && Date.now() - at > 1500) fresh(); } };
}
/** Run `live` until the view says done, then `rest`. */
function until(v, live, rest) {
  let done = v.done, tick = null;
  if (done) rest(v); else tick = live(v);
  return (n) => { if (n.done) { if (!done) { done = true; rest(n); } } else if (tick) tick(n); };
}

function wallPicker(ctx, root, v) {
  const p = pickOne(ctx, (send) => {
    const grid = ctx.h('div.ua-grid', { class: v.wall.length > 9 ? 'many' : '' });
    v.wall.forEach((a, i) => grid.appendChild(ctx.h('button.ua-cell', { type: 'button', disabled: a.mine, 'aria-label': 'Drawing ' + (i + 1), onclick: (e) => { if (grid.locked) return; grid.locked = true; e.currentTarget.classList.add('picked'); send({ pick: i }); } }, picture(a), ctx.h('b', String(i + 1)), a.mine ? ctx.h('small', 'Yours') : null)));
    return grid;
  });
  ctx.ui.put(root, ctx.h('h2.ua-h', 'Best in show?'), ctx.h('p.ua-p', 'Tap the one that belongs in a gold frame.'), p.el);
  return p.check;
}

export default {
  draw: drawScene,
  pens(root, v, ctx) {
    // Whatever was drawn since the last draft goes in now.
    if (!v.handed) { const s = cargo(v.key); if (s.length) ctx.send({ strokes: s }); }
    ctx.buzz(120);
    wait(ctx, root, 'Pens down', 'Look at the TV.', v.pair);
  },
  title(root, v, ctx) {
    let entry = null;
    ctx.on('reject', (d) => { if (entry) { entry.error(d.msg); ctx.buzz(60); } });
    return until(v, () => {
      entry = ctx.ui.textEntry({ placeholder: 'a fake title', max: 40, button: 'Stick it on', onSend: (text) => ctx.send({ text }) });
      entry.box.setAttribute('rows', '2');
      ctx.ui.put(root, ctx.h('div.ua-ask', v.blank ? null : thumb({ strokes: v.thumb, pair: v.pair }), ctx.h('div', ctx.h('h2.ua-h', `What did ${nameOf(ctx, v.by)} draw?`), ctx.h('p.ua-p', 'Make up a title that sounds real.'))), entry);
    }, (n) => {
      entry = null;
      if (n.artist) ctx.ui.put(root, ctx.ui.waiting('This one is yours', 'Do not tell them what it is.', ctx.h('div.ua-strip', n.title)));
      else ctx.ui.put(root, ctx.ui.waiting('Your lie is on the fridge', 'Act natural.', n.mine ? ctx.h('div.ua-strip', n.mine) : null));
    });
  },
  guess(root, v, ctx) {
    return until(v, () => {
      const p = pickOne(ctx, (send) => ctx.ui.choices(v.options.map((t, i) => ({ value: i, label: t, disabled: i === v.own, note: i === v.own ? 'You wrote this' : null })), (pick) => send({ pick }), { columns: v.options.length > 5 ? 2 : 1 }));
      p.el.className = 'ua-titles' + (v.options.length > 5 ? ' tight' : '');
      ctx.ui.put(root, ctx.h('h2.ua-h', 'Which title is real?'), p.el);
      return p.check;
    }, (n) => {
      if (n.artist) ctx.ui.put(root, ctx.ui.waiting('Poker face', 'The more people find your real title, the more you score.', ctx.h('div.ua-strip', n.title)));
      else ctx.ui.put(root, ctx.ui.waiting('Locked in', 'Look at the TV.', n.pick != null ? ctx.h('div.ua-strip', n.options[n.pick]) : null));
    });
  },
  reveal(root, v, ctx) {
    let shown = false;
    const go = (n) => {
      if (n.over && !shown) {
        shown = true;
        ctx.after(1500, () => {
          const g = n.gain;
          if (g) ctx.buzz(80);
          ctx.ui.put(root, ctx.h('div.waiting', magnet(g ? 0 : 6, 5), ctx.h('h2.ua-big', g ? '+' + g.pts : 'Nothing'), g ? g.why.map((w) => ctx.h('p', w)) : ctx.h('p', 'Art is hard.')));
        });
      }
    };
    wait(ctx, root, 'Look at the TV', 'Somebody is about to be found out.', v.round + 2);
    go(v);
    return go;
  },
  scores(root, v, ctx) { wait(ctx, root, 'Look at the TV', v.round < v.rounds ? 'Another round of art is coming.' : null, 1); },
  vote(root, v, ctx) { return until(v, () => wallPicker(ctx, root, v), (n) => wait(ctx, root, 'Vote is in', `You picked number ${n.pick + 1}.`, 0)); },
  best(root, v, ctx) {
    wait(ctx, root, 'Look at the TV', 'The judges are pretending to think.', 3);
    ctx.after(3400, () => { if (!v.won) return; ctx.buzz(200); ctx.ui.put(root, ctx.h('div.waiting', magnet(0, 7), ctx.h('h2.ua-big', '+' + v.won), ctx.h('p', 'Best in show. Put it in the will.'))); });
  },
};

export const crowd = {
  guess(root, v, ctx) {
    return until(v, () => {
      const p = pickOne(ctx, (send) => ctx.ui.choices(v.options.map((t, i) => ({ value: i, label: t })), (pick) => send({ pick }), { columns: v.options.length > 5 ? 2 : 1 }));
      p.el.className = 'ua-titles' + (v.options.length > 5 ? ' tight' : '');
      ctx.ui.put(root, ctx.h('h2.ua-h', 'Which title is real?'), p.el);
      return p.check;
    }, () => wait(ctx, root, 'Locked in', 'The TV shows what the audience picked.', 4));
  },
  vote(root, v, ctx) { return until(v, () => wallPicker(ctx, root, v), () => wait(ctx, root, 'Vote is in', 'The audience favorite gets one extra vote.', 0)); },
};
