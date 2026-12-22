import './tv.css';
import { cookie, sentence } from './cookie.js';

const names = (ctx, ids) => ids.map((id) => (ctx.player(id) || { name: '???' }).name);
const said = (q) => q.replace('____', 'blank');

function top(ctx, v) {
  return ctx.h('div.fo-top', ctx.h('span', `Question ${v.n} of ${v.of}`), v.mult > 1 ? ctx.h('span.fo-mult', v.mult === 2 ? 'Double points' : 'Triple points') : null);
}
/** A red paper placemat with a zigzag cut along its long edges. */
function mat(ctx) {
  let d = 'M0 10';
  for (let i = 0; i < 60; i++) d += ` L${i * 15 + 7.5} 2 L${i * 15 + 15} 10`;
  d += ' L900 310';
  for (let i = 60; i > 0; i--) d += ` L${i * 15 - 7.5} 318 L${i * 15 - 15} 310`;
  return ctx.h('div.fo-mat', { html: `<svg viewBox="-4 -3 908 326" width="100%" height="100%" preserveAspectRatio="none"><path d="${d}Z" fill="#F04A2A" stroke="#1B1436" stroke-width="3.5" stroke-linejoin="round"/></svg>` });
}
const lucky = (i) => [7, 23, 4, 31, 16, 42, 9, 38, 12, 27, 5].slice(i % 6, (i % 6) + 5).join('  ');

export default {
  round(root, v, ctx) {
    ctx.music('none');
    const title = v.mult === 1 ? 'Round one' : v.mult === 2 ? 'Double points' : 'Last cookie';
    const note = v.mult === 1 ? 'Three weird facts. Lie like you mean it.' : v.mult === 2 ? 'Round two. Better lies, please.' : 'One question. Triple points. No shame.';
    const row = ctx.h('div.fo-cookies', { class: 'fo-cookies' + v.mult });
    for (let i = 0; i < v.mult; i++) row.appendChild(ctx.h('div.fo-drop', { style: { animationDelay: 0.15 + i * 0.35 + 's' } }, cookie(ctx, v.mult === 3 ? 27 : v.mult === 2 ? 33 : 40)));
    ctx.ui.put(root, ctx.h('div.fo-round', row, ctx.h('h1', title), ctx.h('p', note)));
    for (let i = 0; i < v.mult; i++) ctx.after(450 + i * 350, () => ctx.sfx('boing'));
    ctx.say(title + '. ' + note);
  },

  lie(root, v, ctx) {
    ctx.music('think');
    ctx.sfx('whoosh');
    const row = ctx.ui.doneRow(ctx, v.ids, v.doneIds);
    const q = ctx.h('h1.fo-bigq', ctx.h('span', sentence(ctx, v.q)));
    ctx.ui.put(root, top(ctx, v),
      ctx.h('div.fo-paper', q, ctx.h('div.fo-lucky', 'Lucky numbers  ' + lucky(v.n))),
      ctx.h('div.fo-peek', cookie(ctx, 30)),
      ctx.h('div.fo-ask', ctx.h('h2', 'Fill the blank with a lie'), ctx.h('p', 'Make it sound true. You score when people believe you.')),
      ctx.h('div.fo-row', row.el));
    ctx.ui.fit(q, 5.2, 2.6);
    ctx.say(said(v.q));
    return (n) => row.set(n.doneIds);
  },

  pick(root, v, ctx) {
    ctx.music('vote');
    ctx.sfx('reveal');
    const row = ctx.ui.doneRow(ctx, v.ids, v.doneIds);
    const q = ctx.h('h1.fo-q', ctx.h('span', sentence(ctx, v.q)));
    const lines = Math.ceil(v.options.length / 2), tall = Math.min(8.6, 29.4 / lines);
    const grid = ctx.h('div.fo-grid', v.options.map((o, i) => {
      const t = ctx.h('div.fo-opt-t', { style: { height: tall - 1.5 + 'rem' } }, ctx.h('span', o.t));
      ctx.ui.fit(t, Math.min(3.2, tall * 0.5), 1.5);
      return ctx.h('div.fo-opt', { style: { height: tall - 0.8 + 'rem', animationDelay: 0.15 + i * 0.09 + 's' } }, ctx.h('b', String(i + 1)), t);
    }));
    const hint = ctx.h('p.fo-hint', 'One of these is true. Pick it on your phone.');
    ctx.ui.put(root, top(ctx, v), q, grid, hint, ctx.h('div.fo-row', row.el));
    ctx.ui.fit(q, 3.6, 2);
    ctx.say('Which one is true?');
    const set = (n) => { row.set(n.doneIds); if (n.closing) hint.textContent = 'Everybody picked. Last chance to give a lie a thumbs up.'; };
    set(v);
    return set;
  },

  reveal(root, v, ctx) {
    const q = ctx.h('h1.fo-q', ctx.h('span', sentence(ctx, v.q)));
    const stage = ctx.h('div.fo-stage'), foot = ctx.h('div.fo-foot');
    ctx.ui.put(root, top(ctx, v), q, mat(ctx), stage, foot);
    ctx.ui.fit(q, 3.6, 2);

    const faces = (ids, mood, late) => ctx.h('div.fo-faces', ids.map((id, i) => ctx.h('div.fo-fell', { style: { animationDelay: late + i * 0.13 + 's' } }, ctx.ui.face(ctx.player(id), { size: ids.length > 7 ? 5 : 6, width: Math.min(11, 82 / ids.length), mood }))));
    const crowd = (m) => (m.crowd ? ctx.h('span.fo-crowd', `Audience: ${m.crowd.n} of ${m.crowd.total}`) : null);
    const slipText = (t) => { const e = ctx.h('div.fo-slip-t', ctx.h('span', t)); ctx.ui.fit(e, 5.6, 2.4); return e; };

    function front(m) { return [slipText(m.t), ctx.h('div.fo-lucky', 'Lucky numbers  ' + lucky(m.i + 2))]; }
    function back(m) {
      const n = m.authors.length;
      const who = ctx.h('div.fo-who', n ? names(ctx, m.authors).join(' and ') : 'The house');
      ctx.ui.fit(who, 4.6, 1.8);
      return [
        ctx.h('div.fo-was', ctx.ui.tape('Lie', 'tomato'), ctx.h('span', m.t)),
        ctx.h('div.fo-by', n ? ctx.h('div.fo-by-faces', m.authors.slice(0, 4).map((id) => ctx.avatar((ctx.player(id) || { avatar: 'duck' }).avatar, { size: n > 2 ? 5 : 7, mood: 'happy' }))) : cookie(ctx, 10.5),
          who, ctx.h('div.fo-pts', n ? '+' + m.pts + (n > 1 ? ' each' : '') : 'No points')),
      ];
    }
    let slip = null, cook = null, at = '';

    function lie(m, fresh) {
      if (fresh) {
        slip = ctx.h('div.fo-slip', { class: m.i % 2 ? 'tilt' : '' }, m.open ? back(m) : front(m));
        const line = m.picks.length === 1 ? 'believed it' : 'all believed it';
        ctx.ui.put(stage, slip, faces(m.picks, 'shock', 0.6), ctx.h('p.fo-count', { style: { animationDelay: 0.8 + m.picks.length * 0.13 + 's' } }, m.picks.length === 2 ? 'both believed it' : line, crowd(m)));
        ctx.sfx('whoosh');
        m.picks.forEach((_, i) => ctx.after(620 + i * 130, () => ctx.sfx('pop')));
        if (!m.open) ctx.say(m.t);
        return;
      }
      slip.classList.add('is-edge');
      ctx.after(170, () => {
        ctx.ui.put(slip, back(m));
        slip.classList.remove('is-edge');
        slip.classList.add('is-back');
        ctx.sfx(m.authors.length ? 'point' : 'buzz');
      });
    }
    function truth(m, fresh) {
      if (fresh) {
        cook = cookie(ctx, 46, { crumbs: true });
        ctx.ui.put(stage, ctx.h('div.fo-cook', { class: m.open ? '' : 'is-shaking' }, cook), m.open ? null : ctx.h('p.fo-and', 'And the truth is...'));
        ctx.music('none');
        if (!m.open) { ctx.sfx('drumroll'); return; }
      }
      const box = cook.parentNode, and = stage.querySelector('.fo-and');
      box.classList.remove('is-shaking');
      if (and) stage.removeChild(and);
      cook.classList.add('is-cracked');
      ctx.sfx('zap');
      ctx.after(420, () => {
        cook.classList.add('is-open');
        ctx.sfx('reveal');
        const t = slipText(m.t);
        stage.appendChild(ctx.h('div.fo-truth', t));
        ctx.ui.put(q.firstChild, sentence(ctx, v.q, m.t));
        ctx.say(m.t);
      });
      ctx.after(1250, () => {
        const n = m.picks.length;
        stage.appendChild(n ? faces(m.picks, 'happy', 0) : ctx.h('div.fo-faces', ctx.h('p.fo-none', 'Nobody found it')));
        stage.appendChild(ctx.h('p.fo-count', n ? ctx.h('b', '+' + m.pts + (n > 1 ? ' each' : '')) : 'You are all very good liars.', crowd(m)));
        ctx.sfx(n ? 'win' : 'powerdown');
      });
      ctx.after(2100, () => {
        const u = m.unsold.slice(0, 3);
        ctx.ui.put(foot, m.note ? ctx.h('p.fo-note', m.note) : null,
          u.length ? ctx.h('p.fo-unsold', { class: m.note ? '' : 'big' }, ctx.h('b', 'Nobody bought: '), u.map((x, i) => [i ? ', ' : '', `"${x.t}" (${names(ctx, x.authors).join(' and ')})`]), m.unsold.length > 3 ? `, and ${m.unsold.length - 3} more` : null) : null);
      });
    }
    function show(m) {
      const key = m.i + ':' + m.open;
      if (key === at) return;
      const fresh = at.split(':')[0] !== String(m.i);
      at = key;
      (m.kind === 'truth' ? truth : lie)(m, fresh);
    }
    if (v.m.kind !== 'truth') ctx.music('tense');
    show(v.m);
    return (n) => show(n.m);
  },

  scores(root, v, ctx) {
    ctx.ui.scoreboard(root, v.board, ctx, { title: v.n === v.of ? 'The damage' : v.n === v.of - 1 ? 'Last one is worth triple' : v.n === 3 ? 'Next up, double points' : 'Scores' });
  },
};
