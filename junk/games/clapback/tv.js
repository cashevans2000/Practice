import './tv.css';
import { slip, napkin, burst, rays, scrawl, BELL, PLATE, CROWD } from './art.js';

const aloud = (s) => s.replace(/_+/g, 'blank');
const rem = (n) => n + 'rem';
const box = (x, y, w, h) => ({ left: rem(x), top: rem(y), width: rem(w), height: rem(h) });

/** Text that shrinks to fit w x h rem. Only absurdly long words are allowed to break. */
function words(ctx, cls, text, w, h, max, min) {
  const el = ctx.h('div.cb-words', { class: cls, style: { width: rem(w), height: rem(h) } }, text);
  ctx.ui.fit(el, max, min);
  return el;
}
function napkinCard(ctx, text, x, y, w, h, max) {
  const inner = ctx.h('div.cb-mid', words(ctx, 'cb-display', text, w - 5, h - 2.6, max, 1.8));
  const el = ctx.h('div.cb-abs', { style: box(x, y, w, h) }, ctx.h('div.cb-paper', { html: napkin(w, h) }), inner);
  el.say = (t) => { ctx.ui.put(inner, words(ctx, 'cb-display pop', t, w - 5, h - 2.6, max, 1.8)); };
  return el;
}
function shake(el) { el.classList.remove('cb-shake'); void el.offsetWidth; el.classList.add('cb-shake'); }

// ---------- the face-off table: same geometry in vote, reveal and jinx so the change of phase is invisible ----------
const SW = 41, SH = 23, SY = 16.4, SX = [5.2, 49.8];
function table(ctx, v, slips) {
  const cards = slips.map((s, i) => ctx.h('div.cb-abs.cb-slip', { class: i ? 'cb-right' : 'cb-left', style: box(SX[i], SY, SW, SH) },
    ctx.h('div.cb-tilt',
      ctx.h('div.cb-paper', { html: slip(SW, SH) }),
      ctx.h('div.cb-head', ctx.h('span', 'Guest check'), ctx.h('b', String(v.no) + (i ? 'B' : 'A'))),
      ctx.h('div.cb-body', words(ctx, 'cb-display', s.text, SW - 3.6, SH - 7.4, 5.4, 2.2)))));
  const nap = napkinCard(ctx, v.prompt, 9, 2.7, 76, 11.6, 4.2);
  const el = ctx.h('div.cb-table', nap, cards);
  return { el, cards, nap };
}
/** Slam both slips down. Returns ms when the second one has landed. */
function slam(ctx, t, v) {
  t.nap.classList.add('cb-hello');
  void t.nap.offsetWidth;
  t.nap.classList.add('cb-glide');
  ctx.after(Math.max(600, v.slamA - 650), () => t.nap.classList.remove('cb-hello'));
  ctx.sfx('whoosh');
  [v.slamA, v.slamB].forEach((ms, i) => {
    const c = t.cards[i];
    c.style.visibility = 'hidden';
    ctx.after(ms, () => { c.style.visibility = ''; c.classList.add('cb-slam'); ctx.sfx('whoosh'); });
    ctx.after(ms + 200, () => { ctx.sfx('pop'); shake(t.el); });
  });
}
function readOut(ctx, v) {
  let live = true;
  const next = (s) => () => (live ? ctx.say(aloud(s)) : null);
  Promise.resolve(ctx.say(aloud(v.prompt))).then(next(v.slips[0].text)).then(next(v.slips[1].text));
  return () => { live = false; ctx.hush(); };
}
const who = (ctx, id) => ctx.player(id) || { name: '???', avatar: 'duck' };
const NOTES = { safety: 'The kitchen wrote it. Half points.', missing: 'Froze. The kitchen wrote this one.' };

/** Name tag that appears under a slip. */
function credit(ctx, s, i, { mood, pts, late }) {
  const p = who(ctx, s.author);
  const note = NOTES[s.kind];
  return ctx.h('div.cb-abs.cb-credit', { style: box(SX[i] + 1, 43.4, SW - 2, 7.2) },
    ctx.avatar(p.avatar, { size: 6.4, mood: s.kind === 'missing' ? 'asleep' : mood }),
    ctx.h('div.cb-who', ctx.ui.fitName(ctx.h('div.cb-name', p.name), 1.7), note ? ctx.h('div.cb-note', note) : null),
    pts != null ? ctx.h('div.cb-pts', { class: pts ? '' : 'zero', style: { animationDelay: late + 'ms' } }, pts ? '+' + pts : '0') : null);
}

const TITLES = [null,
  { name: 'The lunch rush', lines: ['Two prompts each, on your phone.', 'Somebody else gets the same ones.', 'Win every single vote for a bonus.'] },
  { name: 'The dinner rush', lines: ['Fresh prompts, new opponents.', 'Everything pays double.'] },
  { name: 'Last call', lines: ['One prompt for the whole table.', '3 votes each. Every vote is 500 points.'] }];

// ---------- order rail layout for the last round ----------
const ROWS = { 1: [1], 2: [2], 3: [3], 4: [4], 5: [5], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [5, 4], 10: [5, 5] };
function places(n, top, bottom, maxW = 29, maxH = 27) {
  const rows = ROWS[Math.min(n, 10)], c = rows[0], gx = 1.7, gy = 3.2;
  const w = Math.min(maxW, (90 - gx * (c - 1)) / c), h = Math.min(maxH, (bottom - top - gy * (rows.length - 1)) / rows.length);
  const y0 = top + (bottom - top - h * rows.length - gy * (rows.length - 1)) / 2;
  const out = [];
  rows.forEach((k, r) => { const x0 = 48 - (w * k + gx * (k - 1)) / 2; for (let i = 0; i < k; i++) out.push({ x: x0 + i * (w + gx), y: y0 + r * (h + gy), w, h, tilt: ((out.length * 37) % 5 - 2) * 0.55 }); });
  return out;
}
function ticket(ctx, text, p, i, head) {
  const foot = p.h > 20 ? 3 : 2.8;
  return ctx.h('div.cb-abs.cb-ticket', { style: box(p.x, p.y, p.w, p.h) },
    ctx.h('div.cb-tilt', { style: { transform: `rotate(${p.tilt}deg)` } },
      ctx.h('div.cb-paper', { html: slip(p.w, p.h) }),
      ctx.h('div.cb-head', head || ctx.h('b', String(i + 1))),
      ctx.h('div.cb-body', { style: { bottom: rem(foot) } }, words(ctx, p.w > 24 ? 'cb-display' : 'cb-plain', text, p.w - 1.8, p.h - 3.4 - foot, p.w > 24 ? 3.6 : p.h > 20 ? 3.4 : 2.9, 1.5))));
}
const token = (ctx, d, size) => (d.crowd ? ctx.h('div.av', { style: { width: rem(size), height: rem(size) }, html: CROWD }) : ctx.avatar(who(ctx, d.id).avatar, { size }));

export default {
  round(root, v, ctx) {
    ctx.music('none');
    const t = TITLES[v.round];
    ctx.ui.put(root,
      ctx.h('div.cb-abs.cb-bell', { style: box(5, 11, 34, 30), html: BELL }),
      ctx.h('div.cb-abs.cb-round', { style: { left: '43rem', top: '6.4rem', width: '50rem' } },
        ctx.h('div.cb-kicker', `Round ${v.round} of 3`), ctx.h('h1.pop', t.name)),
      ctx.h('div.cb-abs.cb-rules', { style: box(43, 30.2, 47, t.lines.length > 2 ? 17 : 13) }, ctx.h('div.cb-paper', { html: napkin(47, t.lines.length > 2 ? 17 : 13) }), ctx.h('div.cb-mid', ctx.h('div', t.lines.map((l) => ctx.h('p', l))))));
    ctx.sfx('ding');
    ctx.after(500, () => ctx.sfx('ding'));
    ctx.say(t.name + '. ' + t.lines.join(' '));
  },

  write(root, v, ctx) {
    ctx.music('think');
    const n = v.ids.length, col = Math.min(20, 91 / n), tw = Math.min(14, col - 1.6), th = 10.6;
    const slots = {};
    const count = ctx.h('div.cb-count');
    ctx.ui.put(root,
      ctx.h('div.cb-abs.cb-top', { style: { left: '4rem', top: '3rem', width: '80rem' } }, ctx.h('h1', 'Be funny on your phone'), count),
      ctx.h('div.cb-abs.cb-rail', { style: box(-1, 15.4, 98, 1.5) }),
      v.ids.map((id, i) => {
        const x = 48 + (i - (n - 1) / 2) * col;
        const s = [0, 1].map((k) => ctx.h('div.cb-abs.cb-mini', { style: Object.assign(box(x - tw / 2, 14.7 + k * (th + 1.2), tw, th), { transform: `rotate(${((i * 3 + k * 5) % 5 - 2) * 1.1}deg)` }) }, ctx.h('div.cb-hole'), ctx.h('div.cb-in', ctx.h('div.cb-paper', { html: slip(tw, th, { head: 2 }) }), ctx.h('div.cb-scrawl', { html: scrawl(i * 2 + k + 1) }))));
        const f = ctx.h('div.cb-abs.cb-cook', { style: { left: rem(x - col / 2), top: '39.4rem', width: rem(col) } }, ctx.ui.face(who(ctx, id), { size: n > 7 ? 5.4 : 6.6, width: col - 0.8 }));
        slots[id] = { s, f };
        return [s, f];
      }));
    let prev = null;
    const update = (w) => {
      let up = 0;
      w.ids.forEach((id) => {
        const m = w.made[id];
        up += m;
        slots[id].s.forEach((el, k) => el.classList.toggle('in', k < m));
        slots[id].f.classList.toggle('done', m >= 2);
        if (prev && prev[id] < m) ctx.sfx('submit');
      });
      prev = w.made;
      count.textContent = up === w.ids.length * 2 ? 'Order up!' : `${up} of ${w.ids.length * 2} orders in`;
    };
    update(v);
    return update;
  },

  empty(root, v, ctx) {
    ctx.music('none');
    ctx.sfx('powerdown');
    ctx.ui.put(root, ctx.h('div.cb-abs.cb-plate', { style: box(6, 11, 32, 32), html: PLATE }), ctx.h('div.cb-abs.cb-round', { style: { left: '43rem', top: '14rem', width: '48rem' } }, ctx.h('h1.pop', 'Nobody ordered anything'), ctx.h('p.cb-kicker', 'The kitchen cleaned this plate for nothing.')));
    ctx.say('Nobody ordered anything.');
  },

  vote(root, v, ctx) {
    ctx.music('vote');
    const t = table(ctx, v, v.slips);
    const seats = [];
    for (let i = 0; i < v.seats; i++) seats.push(ctx.h('i.cb-seat', { html: '<svg viewBox="0 0 40 40" width="100%" height="100%"><circle cx="20" cy="20" r="17" fill="#FFC02E" stroke="#1B1436" stroke-width="3.5"/><circle cx="14" cy="18" r="6" fill="#fff" stroke="#1B1436" stroke-width="2.5"/><circle cx="26" cy="18" r="6" fill="#fff" stroke="#1B1436" stroke-width="2.5"/><circle cx="15" cy="20" r="2.6" fill="#1B1436"/><circle cx="25" cy="16" r="2.6" fill="#1B1436"/></svg>' }));
    const label = ctx.h('div.cb-cta');
    const foot = ctx.h('div.cb-abs.cb-foot', { style: box(14, 43.2, 68, 8) }, label, ctx.h('div.cb-seats', seats));
    ctx.ui.put(root, t.el, foot);
    let stop = () => {};
    if (!v.open) { slam(ctx, t, v); stop = readOut(ctx, v); }
    let open = null, cast = v.cast;
    const update = (w) => {
      if (w.open !== open) {
        open = w.open;
        foot.classList.toggle('on', open);
        label.textContent = w.crowd ? 'Which one wins? Vote on your phone. Audience too.' : 'Which one wins? Vote on your phone.';
        if (open) ctx.sfx('ding');
      }
      seats.forEach((s, i) => s.classList.toggle('in', i < w.cast));
      if (w.cast > cast) ctx.sfx('vote');
      cast = w.cast;
    };
    update(v);
    return { update, destroy: () => stop() };
  },

  reveal(root, v, ctx) {
    ctx.music('none');
    const r = v.result;
    const t = table(ctx, v, r.slips);
    const at = (ms) => ({ animationDelay: ms + 'ms' });
    const rows = [0, 1].map((side) => {
      const mine = r.drops.map((d, i) => ({ d, i })).filter((x) => x.d.side === side);
      const gap = Math.min(5.6, (SW - 2) / Math.max(1, mine.length));
      return ctx.h('div.cb-abs.cb-votes', { style: box(SX[side] + SW / 2 - (gap * mine.length) / 2, 37, gap * mine.length, 5.4) }, mine.map((x, k) => ctx.h('div.cb-abs.cb-vote', { style: Object.assign(box(k * gap + (gap - 5.3) / 2, ((x.i * 7) % 3 - 1) * 0.35, 5.3, 5.3), at(700 + x.i * r.step)) }, token(ctx, x.d, 5.3))));
    });
    const tags = r.slips.map((s, i) => ctx.h('div.cb-abs.cb-pct', { class: r.lead === i ? 'win' : '', style: Object.assign(box(i ? 84 : 2, 8.6, 10, 10), at(r.tPct)) }, ctx.h('div.cb-paper', { html: burst(r.lead === i ? '#FFC02E' : '#fff') }), ctx.h('b', { class: s.pct === 100 ? 'full' : '' }, s.pct + '%')));
    const names = r.slips.map((s, i) => { const c = credit(ctx, s, i, { mood: r.lead === i ? 'happy' : r.sweep ? 'shock' : undefined, pts: s.pts + s.bonus, late: r.tPts - r.tWho }); return c; });
    ctx.ui.put(root, t.el, rows, r.total ? tags : null);
    if (r.drops.length) ctx.sfx('drumroll');
    r.drops.forEach((_, i) => ctx.after(700 + i * r.step + 160, () => ctx.sfx('vote')));
    ctx.after(r.tPct, () => {
      if (r.lead >= 0) { t.cards[r.lead].classList.add('cb-won'); t.cards[1 - r.lead].classList.add('cb-lost'); }
      if (r.line && !r.sweep) t.nap.say(r.line);
      ctx.sfx(r.lead >= 0 ? 'ding' : 'boing');
    });
    if (r.sweep) {
      const w = r.slips[r.lead];
      ctx.after(r.tPct + 700, () => {
        ctx.sfx('win');
        t.cards[1 - r.lead].appendChild(ctx.h('div.cb-stamp', ctx.h('span', r.sent)));
        const over = ctx.h('div.cb-sweep', ctx.h('div.cb-abs.cb-star', { style: box(17, -4, 62, 62), html: burst('#FFC02E', 22, 0.86) }), ctx.h('div.cb-abs.cb-bigplate', { style: box(34.5, 3.5, 27, 27), html: PLATE }), ctx.h('div.cb-abs.cb-yell', { style: { left: '3rem', right: '3rem', top: '30rem' } }, ctx.h('h1', r.line), ctx.h('p', w.bonus ? `Every single vote. +${w.bonus} bonus` : 'Every single vote.')));
        root.appendChild(over);
        shake(t.el);
        ctx.say(r.line);
        ctx.after(2050, () => over.classList.add('out'));
        ctx.after(2400, () => { if (over.parentNode) over.parentNode.removeChild(over); });
      });
    } else if (r.line) ctx.after(r.tPct + 200, () => ctx.say(r.line));
    ctx.after(r.tWho, () => { names.forEach((n) => root.appendChild(n)); ctx.sfx('reveal'); });
    ctx.after(r.tPts, () => ctx.sfx(r.slips.some((s) => s.pts) ? 'point' : 'buzz'));
  },

  jinx(root, v, ctx) {
    ctx.music('none');
    const t = table(ctx, v, v.slips);
    ctx.ui.put(root, t.el);
    slam(ctx, t, v);
    const stop = readOut(ctx, v);
    ctx.after(v.slamB + 1300, () => {
      ctx.sfx('zap');
      t.cards[0].classList.add('cb-meet-l'); t.cards[1].classList.add('cb-meet-r');
      root.appendChild(ctx.h('div.cb-abs.cb-jinx', { style: box(32, 11.5, 32, 32) }, ctx.h('div.cb-paper', { html: burst('#FF7FB0', 14, 0.78) }), ctx.h('b', 'Jinx!')));
      shake(t.el);
    });
    ctx.after(v.slamB + 2500, () => {
      ctx.sfx('buzz');
      t.nap.say(v.line);
      v.slips.forEach((s, i) => root.appendChild(credit(ctx, s, i, { mood: 'shock', pts: 0, late: 300 })));
      stop();
      ctx.say(v.line);
    });
    return { destroy: stop };
  },

  scores(root, v, ctx) {
    ctx.music('none');
    ctx.ui.scoreboard(root, v.board, ctx, { title: v.round === 1 ? 'Next round pays double' : 'One order left' });
  },

  fwrite(root, v, ctx) {
    ctx.music('think');
    const row = ctx.ui.doneRow(ctx, v.ids, v.doneIds);
    ctx.ui.put(root, ctx.h('div.cb-abs.cb-top', { style: { left: '4rem', top: '3rem', width: '80rem' } }, ctx.h('h1', 'Last call for everybody')),
      napkinCard(ctx, v.prompt, 7, 13.4, 82, 24, 6.4), ctx.h('div.cb-abs', { style: { left: '2.5rem', right: '2.5rem', top: '41.6rem' } }, row.el));
    ctx.say(aloud(v.prompt));
    return (n) => row.set(n.doneIds);
  },

  fvote(root, v, ctx) {
    ctx.music('vote');
    const at = places(v.slips.length, 14, 46.4);
    const cards = v.slips.map((s, i) => ticket(ctx, s.text, at[i], i));
    const faces = {};
    const small = ctx.h('div.cb-small', v.ids.map((id) => (faces[id] = ctx.h('span', ctx.avatar(who(ctx, id).avatar, { size: 3.4 })))));
    ctx.ui.put(root, napkinCard(ctx, v.prompt, 9, 2.7, 76, 8.6, 3.4), cards,
      ctx.h('div.cb-abs.cb-strip', { style: box(13, 47.9, 80, 4) }, ctx.h('span', '3 votes each. Pile them up or spread them out.'), small));
    cards.forEach((c, i) => { c.classList.add('cb-slam'); c.style.animationDelay = 300 + i * 260 + 'ms'; ctx.after(460 + i * 260, () => ctx.sfx('pop')); });
    let prev = v.doneIds;
    const update = (w) => { w.ids.forEach((id) => faces[id].classList.toggle('in', w.doneIds.indexOf(id) >= 0)); if (w.doneIds.length > prev.length) ctx.sfx('vote'); prev = w.doneIds; };
    update(v);
    return update;
  },

  freveal(root, v, ctx) {
    ctx.music('none');
    const r = v.result, at = places(r.slips.length, 14, 46.4);
    const heads = [];
    const cards = r.slips.map((s, i) => {
      const p = at[i], mine = r.drops.map((d, k) => ({ d, k })).filter((x) => x.d.side === i);
      const size = p.w > 24 ? 4.8 : p.h > 20 ? 4.4 : 3.7, gap = Math.min(size + 0.1, (p.w - 1 - size) / Math.max(1, mine.length - 1));
      const x0 = (p.w - (gap * (mine.length - 1) + size)) / 2;
      const c = ticket(ctx, s.text, p, i);
      heads.push(c.querySelector('.cb-head'));
      mine.forEach((x, k) => c.appendChild(ctx.h('div.cb-abs.cb-vote', { style: Object.assign(box(x0 + k * gap, p.h - size * 0.66, size, size), { animationDelay: 900 + x.k * r.step + 'ms' }) }, token(ctx, x.d, size))));
      return c;
    });
    const all = ctx.h('div.cb-table', napkinCard(ctx, v.prompt, 9, 2.7, 76, 8.6, 3.4), cards);
    ctx.ui.put(root, all);
    if (r.drops.length) ctx.sfx('drumroll');
    r.drops.forEach((_, i) => { if (r.step > 140 || i % 2 === 0) ctx.after(1050 + i * r.step, () => ctx.sfx('vote')); });
    r.slips.forEach((s, i) => ctx.after(r.tWho + i * 260, () => {
      ctx.sfx('pop');
      const p = s.author ? who(ctx, s.author) : null;
      ctx.ui.put(heads[i], p ? ctx.avatar(p.avatar, { size: 2.5 }) : null, ctx.ui.fitName(ctx.h('span.cb-hname', p ? p.name : 'The kitchen'), 1.4));
      if (s.author && s.votes) cards[i].appendChild(ctx.h('div.cb-tag.pop', '+' + s.pts));
    }));
    ctx.after(r.tBest, () => {
      if (!r.best.length) { ctx.sfx('buzz'); all.firstChild.say('Zero votes. The kitchen is closed.'); return; }
      ctx.sfx('win');
      const n = r.best.length, one = n === 1;
      const spots = one ? [{ x: 13, y: 15, w: 70, h: 24, tilt: -1.2 }] : places(n, 13, 44, n === 2 ? 42 : 29, 26);
      const big = ctx.h('div.cb-table.cb-finale', ctx.h('div.cb-abs.cb-rays', { style: box(-12, -33, 120, 120), html: rays() }), ctx.h('h1.cb-abs.cb-best', one ? 'Order of the night' : 'A tie for order of the night'),
        r.best.map((i, k) => {
          const s = r.slips[i], p = s.author ? who(ctx, s.author) : { name: 'The kitchen', avatar: null };
          const c = ticket(ctx, s.text, spots[k], i, one ? ctx.h('span', 'Guest check') : [p.avatar ? ctx.avatar(p.avatar, { size: 2.5 }) : null, ctx.h('span.cb-hname', p.name)]);
          if (one) ctx.ui.fit(c.querySelector('.cb-words'), 6.4, 2.4);
          else if (s.pts) c.appendChild(ctx.h('div.cb-tag', '+' + s.pts));
          c.classList.add('cb-slam');
          return c;
        }),
        one ? winner(ctx, r.slips[r.best[0]]) : null);
      ctx.ui.put(root, big);
      ctx.say(r.slips[r.best[0]].text);
    });
  },
};
function winner(ctx, s) {
  const p = s.author ? who(ctx, s.author) : null;
  return ctx.h('div.cb-abs.cb-champ', ctx.h('div.cb-plaque', p ? ctx.avatar(p.avatar, { size: 8, mood: 'happy' }) : ctx.h('div', { style: { width: '8rem', height: '7rem' }, html: BELL }), ctx.h('div.cb-who', ctx.ui.fitName(ctx.h('div.cb-name', p ? p.name : 'The kitchen'), 2), ctx.h('div.cb-note', p ? `${s.votes} vote${s.votes === 1 ? '' : 's'}` : 'Beaten by a premade joke. Everybody go home.')), p ? ctx.h('div.cb-pts', { style: { animationDelay: '900ms' } }, '+' + s.pts) : null));
}
