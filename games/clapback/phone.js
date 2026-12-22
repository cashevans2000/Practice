import './phone.css';
import { slip, BELL, PLATE, CROWD } from './art.js';

const art = (ctx, svg) => ctx.h('div.cb-art', { html: svg });
const look = (ctx, note) => ctx.ui.waiting('Look at the TV', note, art(ctx, BELL));

/** Prompt napkin + order slip box. One text box is reused for both prompts so the keyboard stays up. */
function kitchen(root, v, ctx, last) {
  let slot = -1, timer = 0, sent = '';
  const step = ctx.h('div.cb-step'), prompt = ctx.h('div.cb-prompt'), cooked = ctx.h('div.cb-cooked');
  const entry = ctx.ui.textEntry({ placeholder: 'Something funny', max: 60, button: 'Order up', value: v.draft || '', onSend: (text) => { clearTimeout(timer); ctx.send({ text, slot }); } });
  // Whatever is in the box counts when the clock runs out.
  entry.box.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { const t = entry.box.value; if (t !== sent) { sent = t; ctx.send({ draft: t, slot }); } }, 600); });
  const help = ctx.h('button.btn.btn-quiet.cb-help', { type: 'button', onclick: () => { help.disabled = true; clearTimeout(timer); ctx.send({ safety: true, slot }); ctx.after(1500, () => { help.disabled = false; }); } }, 'I am frozen. Write one for me', ctx.h('small', 'Half points'));
  const form = ctx.h('div.cb-form', ctx.h('div.cb-line', step), ctx.h('div.cb-nap', prompt), cooked, entry, help);
  ctx.on('reject', (d) => { entry.error(d.msg); ctx.buzz(60); });
  const update = (n) => {
    if (n.done) {
      if (slot !== 'done') { slot = 'done'; clearTimeout(timer); entry.box.blur(); ctx.buzz(40); ctx.ui.put(root, ctx.ui.waiting('Order up!', n.cooked ? 'The kitchen wrote: "' + n.cooked + '"' : last ? 'Now act like you did not write it.' : 'Both orders are in. Watch the others sweat.', art(ctx, BELL))); }
      return;
    }
    if (n.slot === slot) return;
    const first = slot === -1;
    slot = n.slot;
    clearTimeout(timer);
    step.textContent = last ? 'Last call. One order each' : 'Order ' + (slot + 1) + ' of ' + n.of;
    prompt.textContent = n.prompt;
    cooked.textContent = n.cooked ? 'The kitchen wrote: "' + n.cooked + '"' : '';
    if (!first) { sent = ''; entry.box.value = ''; entry.box.dispatchEvent(new Event('input')); clearTimeout(timer); prompt.parentNode.classList.remove('cb-new'); void prompt.offsetWidth; prompt.parentNode.classList.add('cb-new'); ctx.buzz(30); }
  };
  ctx.ui.put(root, form);
  update(v);
  return { update, destroy: () => clearTimeout(timer) };
}

function paperButton(ctx, text, onclick) {
  return ctx.h('button.cb-pick', { type: 'button', onclick }, ctx.h('span.cb-back', { html: slip(21.4, 9, { head: 0, k: 16 }).replace('<svg ', '<svg preserveAspectRatio="none" ') }), ctx.h('span.cb-label', text));
}

function duelVote(root, v, ctx) {
  let mode = '';
  const update = (n) => {
    const m = n.wrote >= 0 ? 'mine' : n.done ? 'done' : n.open ? 'open' : 'wait';
    if (m === mode) return;
    mode = m;
    if (m === 'mine') ctx.ui.put(root, ctx.ui.waiting('You wrote one of these', 'Poker face. Do not laugh at your own joke.', ctx.avatar((ctx.player(ctx.me.id) || {}).avatar, { size: 8 })));
    else if (m === 'done') ctx.ui.put(root, ctx.ui.waiting('Vote is in', 'Look at the TV.', art(ctx, BELL)));
    else if (m === 'wait') ctx.ui.put(root, look(ctx, 'Two orders coming up. Then you vote.'));
    else {
      ctx.buzz(50);
      const list = ctx.h('div.cb-picks');
      n.slips.forEach((s, i) => list.appendChild(paperButton(ctx, s.text, () => {
        if (list.locked) return;
        if (ctx.send({ vote: i }) === false) return;
        list.locked = true;
        list.children[i].classList.add('on');
        list.children[1 - i].classList.add('off');
      })));
      ctx.ui.put(root, ctx.h('div.cb-line', 'Which one is funnier?'), ctx.h('div.cb-mini-prompt', n.prompt), list);
    }
  };
  update(v);
  return update;
}

const PTS = {
  sweep: ['Clean plate!', 'Every single vote. Frame it.'],
  kitchen: 'Half points. The kitchen says you are welcome.',
};
function later(root, v, ctx, make) { ctx.ui.put(root, look(ctx)); ctx.after(v.wait || 0, () => ctx.ui.put(root, make())); }

function finalVote(root, v, ctx) {
  const max = v.votes;
  let picks = (v.mine || []).slice(), shown = '';
  const rows = [];
  const go = ctx.h('button.btn.btn-main', { type: 'button', onclick: () => { if (picks.length === max) ctx.send({ votes: picks, send: true }); } });
  const draw = () => {
    const k = max - picks.length;
    rows.forEach((r) => {
      const n = picks.filter((x) => x === r.i).length;
      r.el.classList.toggle('on', n > 0);
      r.el.classList.toggle('full', !k && !n);
      r.minus.style.visibility = n ? 'visible' : 'hidden';
      [].forEach.call(r.dots.children, (d, j) => d.classList.toggle('on', j < n));
    });
    go.disabled = k > 0;
    go.textContent = k ? k + (k === 1 ? ' vote left' : ' votes left') : 'Send my votes';
  };
  const keep = () => { ctx.send({ votes: picks }); draw(); };
  const list = ctx.h('div.cb-list');
  v.slips.forEach((s, i) => {
    if (i === v.wrote) return;
    const dots = ctx.h('span.cb-dots', [0, 1, 2].map(() => ctx.h('i')));
    const minus = ctx.h('button.cb-minus', { type: 'button', 'aria-label': 'Take one vote back', onclick: () => { const at = picks.lastIndexOf(i); if (at >= 0) { picks.splice(at, 1); keep(); } } }, 'Undo');
    const el = ctx.h('div.cb-row', ctx.h('button.cb-add', { type: 'button', onclick: () => { if (picks.length >= max) { ctx.buzz(60); return; } picks.push(i); ctx.buzz(20); keep(); } }, ctx.h('b', String(i + 1)), ctx.h('span.cb-rowtext', s.text), dots), minus);
    rows.push({ i, el, dots, minus });
    list.appendChild(el);
  });
  const update = (n) => {
    const m = n.done ? 'done' : 'open';
    if (m === shown) return;
    shown = m;
    if (n.done) return ctx.ui.put(root, ctx.ui.waiting('Votes are in', 'Look at the TV.', art(ctx, BELL)));
    ctx.ui.put(root, ctx.h('div.cb-line', 'Tap to vote. Pile them up if you want.'), list, ctx.h('div.cb-bar', go));
    draw();
  };
  update(v);
  return update;
}

export default {
  round(root, v, ctx) { ctx.ui.put(root, look(ctx, v.round === 1 ? 'Prompts are coming to this phone.' : v.round === 2 ? 'Everything pays double now.' : 'One last order.')); },
  write: (root, v, ctx) => kitchen(root, v, ctx, false),
  fwrite: (root, v, ctx) => kitchen(root, v, ctx, true),
  empty(root, v, ctx) { ctx.ui.put(root, ctx.ui.waiting('Nobody ordered', 'Not one word. Impressive, in a way.', art(ctx, PLATE))); },
  vote: duelVote,
  reveal(root, v, ctx) {
    later(root, v, ctx, () => {
      const g = v.got, w = ctx.ui.waiting;
      if (!g) return v.backed === 'win' ? w('Good taste', 'You backed the winner.') : v.backed === 'lose' ? w('Bold choice', 'You backed the other one.') : v.backed === 'tie' ? w('Dead even', 'Half the room agrees with you.') : w('No vote', 'Next time, tap one before the clock runs out.');
      if (g.kind === 'missing') return w('You ran out of time', 'The kitchen covered for you. It kept the points.');
      if (g.pts) ctx.buzz(g.sweep ? 300 : 90);
      if (g.sweep) return w(PTS.sweep[0], g.kind === 'safety' ? PTS.kitchen : PTS.sweep[1], ctx.h('div.cb-score', '+' + g.pts));
      if (!g.pts) return w('Nothing this time', 'They will get it on the drive home.');
      return w(g.pct + '% of the votes', g.kind === 'safety' ? PTS.kitchen : g.pct > 50 ? 'That one landed.' : g.pct === 50 ? 'So close to being right.' : 'A few people have taste.', ctx.h('div.cb-score', '+' + g.pts));
    });
  },
  jinx(root, v, ctx) { later(root, v, ctx, () => { if (v.jinxed) ctx.buzz(300); return v.jinxed ? ctx.ui.waiting('Jinx!', 'You two wrote the same thing. Zero points each.') : ctx.ui.waiting('Jinx!', 'Same joke, twice. No vote on this one.'); }); },
  scores(root, v, ctx) { ctx.ui.put(root, look(ctx, 'Try not to gloat.')); },
  fvote: finalVote,
  freveal(root, v, ctx) {
    later(root, v, ctx, () => {
      const g = v.got;
      if (!g) return ctx.ui.waiting('You skipped the last order', 'Bold strategy.');
      if (!g.votes) return ctx.ui.waiting('No votes', 'Ahead of your time.');
      ctx.buzz(120);
      return ctx.ui.waiting(g.votes + (g.votes === 1 ? ' vote' : ' votes'), 'Somebody gets you.', ctx.h('div.cb-score', '+' + g.pts));
    });
  },
};

const seat = (root, ctx, note) => ctx.ui.put(root, ctx.ui.waiting('You are in the audience', note, art(ctx, CROWD)));
export const crowd = {
  round(root, v, ctx) { seat(root, ctx, 'You vote too. The whole audience counts as one extra voter.'); },
  write(root, v, ctx) { seat(root, ctx, 'They are writing. You vote soon.'); },
  fwrite(root, v, ctx) { seat(root, ctx, 'One prompt, everybody answers. You pick a favorite next.'); },
  vote: (root, v, ctx) => duelVote(root, v, ctx),
  fvote(root, v, ctx) {
    const done = () => ctx.ui.put(root, ctx.ui.waiting('Vote is in', 'The favorite of the audience gets one extra vote.'));
    if (v.done) return done();
    let was = false;
    const list = ctx.h('div.cb-list', v.slips.map((s, i) => ctx.h('div.cb-row', ctx.h('button.cb-add', { type: 'button', onclick: () => { if (!was) ctx.send({ vote: i }); } }, ctx.h('b', String(i + 1)), ctx.h('span.cb-rowtext', s.text)))));
    ctx.ui.put(root, ctx.h('div.cb-line', 'Pick your favorite'), list);
    return (n) => { if (n.done && !was) { was = true; done(); } };
  },
};
