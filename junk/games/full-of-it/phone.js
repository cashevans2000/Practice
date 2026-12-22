import './phone.css';
import { cookie, sentence } from './cookie.js';

const THUMB = '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true"><path d="M4 18h7v17H4zM14 34V19l7-13c3-1 6 1 5 5l-2 6h9c3 0 4 2 4 4l-3 11c-1 2-2 3-4 3H18z" fill="#FFC02E" stroke="#1B1436" stroke-width="3" stroke-linejoin="round"/></svg>';
const list = (a) => (a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

function head(ctx, title, q) { return ctx.h('div.fo-head', ctx.h('h2', title), q ? ctx.h('p.fo-small', sentence(ctx, q)) : null); }

/** The strip of options. mode: 'pick' or 'like'. */
function slips(ctx, v, mode, onTap) {
  const many = v.options.length > 6;
  let locked = false;
  const el = ctx.h('div.fo-slips', { class: many ? 'two' : '' });
  v.options.forEach((o, i) => {
    const off = !!o.mine || (mode === 'like' && i === v.pick);
    if (off && mode === 'like') return;
    const b = ctx.h('button.fo-slipb', { type: 'button', disabled: off, class: (o.t.length > 24 ? 'long' : '') + (off ? ' off' : ''), onclick: () => {
      if (locked) return;
      if (!onTap(i)) return;
      locked = true;
      b.classList.add('on');
      ctx.buzz(30);
    } }, ctx.h('b', String(i + 1)), ctx.h('span', o.t, o.mine ? ctx.h('small', 'Your lie') : null), mode === 'like' ? ctx.h('i', { html: THUMB }) : null);
    el.appendChild(b);
  });
  return el;
}

function pick(root, v, ctx) {
  let state = '';
  const draw = (n) => {
    const s = n.pick === null ? 'pick' : n.like === null && !ctx.crowd ? 'like' : 'done';
    if (s === state) return;
    state = s;
    window.scrollTo(0, 0);
    if (s === 'pick') ctx.ui.put(root, head(ctx, 'Which one is true?', n.q), slips(ctx, n, 'pick', (i) => ctx.send({ pick: i })));
    else if (s === 'like') ctx.ui.put(root, head(ctx, 'Locked in'), ctx.h('p.fo-note', 'You picked "' + n.options[n.pick].t + '". Give one good lie a thumbs up?'), slips(ctx, n, 'like', (i) => ctx.send({ like: i })));
    else ctx.ui.put(root, ctx.ui.waiting('Locked in', 'You picked "' + n.options[n.pick].t + '". Look at the TV.', cookie(ctx, 11)));
  };
  draw(v);
  return draw;
}
function round(root, v, ctx) {
  ctx.ui.put(root, ctx.ui.waiting(v.mult === 1 ? 'Round one' : v.mult === 2 ? 'Double points' : 'Triple points', v.mult === 3 ? 'Last question. Lie big.' : 'Get your best lies ready.', cookie(ctx, 13)));
}

export default {
  round,
  lie(root, v, ctx) {
    let sent = false;
    const done = (n) => { sent = true; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); ctx.ui.put(root, ctx.ui.waiting('Lie locked in', 'Keep a straight face.', ctx.h('div.fo-mine', n.lie))); ctx.buzz(30); };
    if (v.done) { done(v); return undefined; }
    const entry = ctx.ui.textEntry({ placeholder: 'Your lie', max: v.max, button: 'Lock in my lie', multiline: false, onSend: (text) => ctx.send({ text }) });
    ctx.ui.put(root, head(ctx, 'Fill the blank with a lie', v.q), entry);
    ctx.on('reject', (d) => { entry.error(d.msg); entry.box.select(); ctx.buzz(120); });
    return (n) => { if (n.done && !sent) done(n); };
  },
  pick,
  reveal(root, v, ctx) {
    const box = ctx.h('div.fo-news');
    ctx.ui.put(root, ctx.h('div.fo-watch', cookie(ctx, 11), ctx.h('h2', 'Look at the TV')), box);
    let n = 0;
    const add = (e, quiet) => {
      const el = e.k === 'fooled' ? ['good', '+' + e.pts, `You fooled ${e.n} ${e.n === 1 ? 'person' : 'people'}`]
        : e.k === 'found' ? ['good', '+' + e.pts, 'You found the truth']
          : e.k === 'fell' ? ['bad', 'Got you', e.by.length ? 'You fell for a lie by ' + list(e.by) : 'You fell for a house lie']
            : ['', 'The truth', e.a];
      box.insertBefore(ctx.h('div.fo-item', { class: el[0] }, ctx.h('b', el[1]), ctx.h('span', el[2])), box.firstChild);
      if (!quiet && e.k !== 'missed') ctx.buzz(e.k === 'fell' ? [60, 60, 60] : 90);
    };
    const update = (x, quiet) => { while (n < x.news.length) add(x.news[n++], quiet); };
    update(v, true);
    return (x) => update(x);
  },
  scores(root, v, ctx) {
    ctx.ui.put(root, ctx.ui.waiting(v.gain ? '+' + v.gain : 'Nothing this time', v.gain ? (v.rank === 1 ? 'You are in first place.' : 'You have ' + v.score + ' points.') : 'Lie harder.', cookie(ctx, 11)));
  },
};

export const crowd = {
  round,
  lie(root, v, ctx) { ctx.ui.put(root, head(ctx, 'The players are lying', v.q), ctx.ui.waiting('Hang on', 'You get to guess in a moment.', cookie(ctx, 11))); },
  pick,
  reveal(root, v, ctx) {
    const draw = (n) => ctx.ui.put(root, ctx.ui.waiting(n.right === undefined || n.right === null ? 'Look at the TV' : n.right ? 'You found the truth' : 'You fell for a lie', n.right ? 'The players could learn from you.' : null, cookie(ctx, 11)));
    draw(v);
    return draw;
  },
};
