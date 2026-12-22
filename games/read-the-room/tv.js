import './tv.css';

const line = (v) => (v.kind === 'yesno' ? v.prompt : 'Who is most likely to ' + v.prompt + '?');
const top = (ctx, v) => ctx.h('div.rr-top', `Question ${v.round} of ${v.rounds}`, v.double ? ctx.h('span.rr-double', 'Double points') : null);

const INK = '#1B1436', CAPS = ['#F04A2A', '#FFC02E', '#5FD3A6', '#5AB8F5', '#C9A2FF'];
const teeth = (r1, r2, n) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, r = i % 2 ? r2 : r1; d += (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1); } return d + 'Z'; };
const CAP = teeth(31, 27, 16);
/** A jar that fills with one bottle cap per yes. */
function jar(ctx, n) {
  const spots = []; // two per layer, slightly jumbled
  for (let i = 0; i < n; i++) spots.push({ x: 72 + (i % 2) * 72 + ((i * 13) % 9), y: 294 - Math.floor(i / 2) * 47 - (i % 2) * 8, c: CAPS[i % 5], r: (i * 37) % 60 });
  const cap = (s, i) => `<g class="rr-cap" style="animation-delay:${0.45 + i * 0.32}s"><g transform="translate(${s.x} ${s.y}) rotate(${s.r})"><path d="${CAP}" fill="${s.c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle r="19" fill="none" stroke="${INK}" stroke-width="3"/></g></g>`;
  const glass = 'M38 52Q14 66 14 98V302Q14 332 46 332H174Q206 332 206 302V98Q206 66 182 52Z';
  return ctx.h('div.rr-jar', { html: `<svg viewBox="0 0 220 345" width="100%" height="100%"><path d="${glass}" fill="#fff"/>${spots.map(cap).join('')}<path d="${glass}" fill="none" stroke="${INK}" stroke-width="7"/><path d="M32 112V190" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><rect x="32" y="26" width="156" height="28" rx="8" fill="#fff" stroke="${INK}" stroke-width="7"/></svg>` });
}
/** One vote: a bottle cap seen from the side. */
const flat = (i) => { let d = 'M12 4H108L117 30'; for (let x = 117; x > 3; x -= 11.4) d += `L${(x - 5.7).toFixed(1)} 25L${(x - 11.4).toFixed(1)} 30`; return `<svg viewBox="0 0 120 34" width="100%" height="100%"><path d="${d}Z" fill="${CAPS[i % 5]}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></svg>`; };

export default {
  answer(root, v, ctx) {
    ctx.music('think');
    const row = ctx.ui.doneRow(ctx, v.ids, v.doneIds);
    const q = ctx.h('h1.rr-q', line(v));
    ctx.ui.put(root, top(ctx, v), ctx.h('div.rr-card.pop', ctx.h('i.rr-pin', { html: `<svg viewBox="-34 -34 68 68" width="100%" height="100%"><path d="${CAP}" fill="${CAPS[v.round % 5]}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle r="19" fill="none" stroke="${INK}" stroke-width="3"/></svg>` }), q), ctx.h('p.rr-hint', v.kind === 'yesno' ? 'Answer in secret. Then guess how many people say yes.' : 'Pick the person you think the room will pick.'), ctx.h('div.rr-row', row.el));
    ctx.ui.fit(q, 6.4, 2.8);
    ctx.say(line(v));
    return (n) => row.set(n.doneIds);
  },
  reveal(root, v, ctx) {
    ctx.music('none');
    ctx.sfx('drumroll');
    const r = v.result, h = ctx.h, small = h('div.rr-small', line(v));
    if (v.kind === 'yesno') {
      const num = h('div.rr-num', '?'), tall = Math.min(5.4, 37 / Math.max(1, r.guesses.length));
      const list = h('div.rr-list', r.guesses.map((g) => h('div.rr-guess', { class: g.pts ? 'hit' : '', style: { height: tall - 0.4 + 'rem', fontSize: Math.min(2.3, tall * 0.5) + 'rem' } }, ctx.avatar((ctx.player(g.id) || {}).avatar, { size: tall - 0.7 }), ctx.ui.fitName(h('span.rr-gname', (ctx.player(g.id) || { name: '???' }).name)), h('b', String(g.guess)), h('span.rr-pts', g.pts ? '+' + g.pts : ''))));
      ctx.ui.put(root, top(ctx, v), small, h('div.rr-split', jar(ctx, r.yes), h('div.rr-mid', num, h('p', `of ${r.total} said yes`)), h('div', h('p.rr-said', 'You guessed'), list)));
      for (let i = 0; i < r.yes; i++) ctx.after(700 + i * 320, () => { ctx.sfx('pop'); num.textContent = String(i + 1); });
      ctx.after(r.at - 900, () => { num.textContent = String(r.yes); num.classList.add('pop'); ctx.sfx('ding'); });
      ctx.after(r.at, () => { list.classList.add('show'); ctx.sfx(r.guesses.some((g) => g.pts) ? 'point' : 'buzz'); });
    } else {
      const ids = Object.keys(r.votes).sort(), high = Math.max(1, ...ids.map((id) => r.votes[id]));
      const w = Math.min(13, 86 / Math.max(1, ids.length)), one = Math.min(3.4, 19 / high);
      const cols = {};
      const row = h('div.rr-cols', ids.map((id) => {
        const p = ctx.player(id) || { name: '???', avatar: 'duck' }, n = h('b.rr-n', '0'), pile = h('div.rr-pile', n), look = h('div.rr-look', ctx.avatar(p.avatar, { size: Math.min(7, w - 1) }));
        const el = h('div.rr-col', { style: { width: w + 'rem' } }, pile, look, ctx.ui.fitName(h('p.rr-who', p.name)));
        cols[id] = { el, pile, n, look, p, k: 0 };
        return el;
      }));
      const late = h('p.rr-late');
      ctx.ui.put(root, top(ctx, v), small, row, late);
      // One cap at a time, one layer at a time, so nobody knows which pile keeps growing.
      const drops = [];
      for (let k = 0; k < high; k++) ids.forEach((id) => { if (r.votes[id] > k) drops.push(id); });
      drops.forEach((id, i) => ctx.after(500 + i * 300, () => { const c = cols[id]; c.k++; c.n.textContent = String(c.k); c.pile.insertBefore(h('div.rr-flat', { style: { width: Math.min(8, w - 0.6) + 'rem', height: one + 'rem', marginLeft: ((c.k * 7) % 5 - 2) * 0.16 + 'rem' }, html: flat(i) }), c.n.nextSibling); ctx.sfx('pop'); }));
      ctx.after(r.at, () => {
        ids.forEach((id) => { const win = r.winners.indexOf(id) >= 0; cols[id].el.classList.add(win ? 'win' : 'lose'); if (win) ctx.ui.put(cols[id].look, ctx.avatar(cols[id].p.avatar, { size: Math.min(7, w - 1), mood: 'shock' })); });
        const names = r.winners.map((id) => cols[id].p.name);
        late.textContent = !ids.length ? 'Nobody picked anybody. Bold.' : !names.length ? 'Nobody agrees on anything. No points.' : `The room says ${names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]}. ${r.right === 1 ? '1 person' : r.right + ' people'} saw it coming.`;
        late.classList.add('pop');
        ctx.sfx(names.length ? 'ding' : 'buzz');
      });
    }
    ctx.ui.fit(small, 2.7, 1.7);
  },
  scores(root, v, ctx) { ctx.ui.scoreboard(root, v.board, ctx, { title: v.round === v.rounds - 1 ? 'The next one is worth double' : 'Scores' }); },
};
