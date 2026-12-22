import './tv.css';

const FIRST = 'You all got the same question. Except one of you, because the copier did a thing. We will not be saying who. We are not angry. We are just typing loudly.';
const QUIPS = [ // server.js draws a number below QUIPS (14)
  'The copier sends one wrong memo every single time. Facilities has been told. Facilities has not replied.',
  'Whoever keeps blaming the copier: the copier has feelings, and now a lawyer.',
  'Per my last memo, please read this memo.',
  'Please answer quickly. Some of us eat lunch at 11:15.',
  'If this memo looks wrong to you, it might be. Or you might be.',
  'Someone labeled a yogurt "evidence". We will discuss that later.',
  'Do not compare memos with your neighbor. We can see you. We can always see you.',
  'The stapler is still missing. This is unrelated. For now.',
  'One wrong memo went out. Again. I am smiling as I type this. It is not a real smile.',
  'Reminder: the plant in the lobby is plastic. Stop telling it your problems.',
  'Honesty is our policy. It is taped to the fridge, under the other policies.',
  'I made a chart of who ruins these meetings. You are all on the chart.',
  'Please stop signing my birthday card "who is this".',
  'This memo was printed on both sides to save paper. The other side is also this.',
];
const HOW = { text: 'in your own words', number: 'with a number', pick: 'with the name of a coworker', choice: 'by ticking one of four boxes' };
const PAPER = ['#FFE98A', '#FFFFFF', '#FFB3D1', '#BDF0DA', '#FFD3A1', '#DCCBFF'];
const PINS = ['#F04A2A', '#3D4BE0', '#FFC02E', '#5FD3A6'];
const nameOf = (ctx, id) => (ctx.player(id) || { name: '???' }).name;
const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

// ---------- art ----------
const eye = (x, y, r, cls) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#1B1436" stroke-width="6"/><circle class="${cls}" cx="${x + 5}" cy="${y + 7}" r="${r * 0.45}" fill="#1B1436"/></g>`;
/** The copier. It is the reason we are all here. */
function copier(ctx, jammed) {
  const sheet = (y, r, c) => `<g transform="rotate(${r} 70 ${y})"><path d="M8 ${y}h112v12H8z" fill="${c}" stroke="#1B1436" stroke-width="5"/></g>`;
  const crumple = '<path d="M96 122l22-34 30 14 26-30 34 26 34-14 8 38 26 12-20 20H92z" fill="#fff" stroke="#1B1436" stroke-width="6" stroke-linejoin="round"/><path d="M128 124l14-22 22 12 18-20 20 20 20-4" fill="none" stroke="#1B1436" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
  return ctx.h('div.wm-copier', { class: jammed ? 'jammed' : '', html: `<svg viewBox="0 0 400 400" width="100%" height="100%">
    ${jammed ? crumple : ''}
    <g transform="rotate(${jammed ? -9 : 0} 92 140)"><path d="M92 ${jammed ? 96 : 104}h272q16 0 16 16v28H92z" fill="#8C86B8" stroke="#1B1436" stroke-width="7"/>${eye(190, 92, 34, 'wm-pupil')}${eye(268, 88, 40, 'wm-pupil')}</g>
    <path d="M84 148h304v196q0 14-14 14H98q-14 0-14-14z" fill="#F1EEFA" stroke="#1B1436" stroke-width="7"/>
    <rect x="236" y="168" width="130" height="56" rx="8" fill="#2A1E7A" stroke="#1B1436" stroke-width="6"/>
    <circle cx="256" cy="196" r="9" fill="${jammed ? '#F04A2A' : '#5FD3A6'}"/><path d="M280 ${jammed ? '206q16-18 32 0t32 0' : '190h66M280 204h44'}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    <rect x="236" y="240" width="34" height="24" rx="6" fill="#FFC02E" stroke="#1B1436" stroke-width="5"/><rect x="284" y="240" width="34" height="24" rx="6" fill="#F04A2A" stroke="#1B1436" stroke-width="5"/><rect x="332" y="240" width="34" height="24" rx="6" fill="#5FD3A6" stroke="#1B1436" stroke-width="5"/>
    <path d="M100 192h116v20H100z" fill="#1B1436"/>
    <g class="wm-feed"><path d="M108 204h92v72H108z" fill="${jammed ? '#fff' : '#9DB4FF'}" stroke="#1B1436" stroke-width="5"/><path d="M122 224h62M122 240h62M122 256h36" stroke="#1B1436" stroke-width="5" stroke-linecap="round"/></g>
    <path d="M2 300h130v16H2z" fill="#8C86B8" stroke="#1B1436" stroke-width="6"/>${sheet(286, 0, '#fff')}${sheet(274, 2, '#fff')}${sheet(261, -3, '#9DB4FF')}${sheet(249, 1, '#fff')}
    <path d="M84 292h304" stroke="#1B1436" stroke-width="6"/><path d="M200 326h72" stroke="#1B1436" stroke-width="8" stroke-linecap="round"/>
    <circle cx="124" cy="374" r="16" fill="#1B1436"/><circle cx="348" cy="374" r="16" fill="#1B1436"/></svg>` });
}
let SPECKS = '';
for (let i = 0; i < 150; i++) SPECKS += `<ellipse cx="${(i * 197 + 31) % 900}" cy="${(i * 83 + (i % 7) * 29) % 370}" rx="${3 + (i % 4)}" ry="${1.5 + (i % 3)}" transform="rotate(${(i * 53) % 180} ${(i * 197 + 31) % 900} ${(i * 83 + (i % 7) * 29) % 370})" fill="${i % 3 ? '#B9763D' : '#F0BC86'}"/>`;
const pin = (ctx, i) => ctx.h('i.wm-pin', { style: { background: PINS[i % PINS.length] } });
const stamp = (ctx, text, cls) => ctx.h('div.wm-stamp', { class: cls }, text);
const caseTag = (ctx, v) => ctx.h('div.wm-case', `Case ${v.round} of ${v.rounds}`, v.double ? ctx.h('span.wm-double', 'Double points') : null);

// ---------- the corkboard ----------
const W = 88, H = 35; // rem, inside the frame
/** Where each card goes. Everything on the board is measured from this, including the string. */
function layout(n) {
  const rows = n <= 4 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)];
  const cols = rows[0], slot = W / cols, out = [];
  const w = Math.min(slot - 1.5, 26), h = rows.length > 1 ? 15.6 : n === 4 ? 22 : 24;
  rows.forEach((c, r) => { for (let i = 0; i < c; i++) out.push({ x: (W - c * slot) / 2 + i * slot + (slot - w) / 2, y: (rows.length > 1 ? 1.2 + r * 17 : (H - h) / 2) + ((i + r) % 2) * 0.6, w, h, r: [-1.6, 1.2, -0.7, 1.7, -1.1][(i * 2 + r) % 5] }); });
  return out;
}
function corkboard(ctx, v) {
  const spots = layout(v.board.length), big = v.board.length <= 4 ? 4.4 : v.board.length <= 6 ? 3.6 : 2.9;
  const cards = {};
  const face = { text: 1, number: 2, choice: 1.1, pick: 1.1 }[v.kind];
  const els = v.board.map((b, i) => {
    const s = spots[i], p = ctx.player(b.id) || { name: '???', avatar: 'duck' };
    const words = ctx.h('div.wm-words', b.blank ? 'Left it blank' : v.kind === 'number' ? num(b.text) : b.text);
    const said = b.pick ? ctx.h('div.wm-said.has-face', ctx.avatar((ctx.player(b.pick) || {}).avatar, { size: v.board.length <= 4 ? 9 : 5.4 }), words) : ctx.h('div.wm-said', words);
    const name = ctx.h('div.wm-name', p.name + (b.pick ? ' picked' : ''));
    const who = ctx.h('div.wm-who', ctx.avatar(p.avatar, { size: 2.8 }), name);
    const count = ctx.h('b.wm-count');
    const el = ctx.h('div.wm-card', { class: b.blank ? 'blank' : b.pick ? 'picked' : '', style: { left: s.x + 'rem', top: s.y + 'rem', width: s.w + 'rem', height: s.h + 'rem', transform: `rotate(${s.r}deg)` } },
      ctx.h('div.wm-note', { style: { background: b.blank ? '#E9E6F5' : PAPER[i % PAPER.length] } }, pin(ctx, i), b.pick ? [who, said] : [said, who]), count);
    s.face = b.pick ? 3.2 : s.h - 2.4;
    cards[b.id] = { el, note: el.firstChild, count, spot: s, n: 0 };
    ctx.ui.fit(words, b.pick ? Math.min(3, big) : Math.min(big * face, 7), 1.5);
    ctx.ui.fit(name, 2, 1.4);
    return el;
  });
  const strings = ctx.h('div.wm-strings');
  const inner = ctx.h('div.wm-inner', els, strings);
  return { el: ctx.h('div.wm-cork', ctx.h('div.wm-specks', { html: `<svg viewBox="0 0 900 370" width="100%" height="100%" preserveAspectRatio="none">${SPECKS}</svg>` }), inner), cards, strings };
}
function memoStrip(ctx, v) {
  const q = ctx.h('div.wm-stripq', v.q);
  ctx.ui.fit(q, 3.5, 2);
  return ctx.h('div.wm-strip', ctx.h('div.wm-striphead', ctx.h('span', 'The memo said:'), caseTag(ctx, v)), q);
}
const foot = (ctx, text) => ctx.h('p.wm-foot', text);
const howMany = (v) => (v.wrongs > 1 ? 'Two people got the wrong memo.' : 'Somebody got the wrong memo.');

/** One vote: a length of red string from the voter's card to the suspect's pin. */
function string(ctx, b, vote, i) {
  const to = b.cards[vote.to].spot, from = vote.by && b.cards[vote.by] ? b.cards[vote.by].spot : null;
  const x1 = from ? from.x + 2.6 : W / 2, y1 = from ? from.y + from.face : H + 1;
  const x2 = to.x + to.w / 2 + ((i % 5) - 2) * 0.45, y2 = to.y + 0.9;
  const len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
  b.strings.appendChild(ctx.h('div.wm-string', { class: vote.by ? '' : 'crowd', style: { left: x1 + 'rem', top: y1 + 'rem', width: len + 'rem', transform: `rotate(${Math.atan2(y2 - y1, x2 - x1)}rad)` } }, ctx.h('i')));
  b.strings.appendChild(ctx.h('div.wm-knot', { style: { left: x1 + 'rem', top: y1 + 'rem' } }));
}

// ---------- unmasking ----------
function badge(ctx, id, text, mood) {
  const p = ctx.player(id) || { name: '???', avatar: 'duck' };
  const name = ctx.h('div.wm-bname', p.name), said = ctx.h('div.wm-bsaid', text);
  ctx.ui.fit(name, 3.4, 1.4);
  ctx.ui.fit(said, 2.2, 1.4);
  return ctx.h('div.wm-badge', ctx.h('i.wm-slot'), ctx.h('div.wm-btop', 'Junk Drawer staff pass'), ctx.h('div.wm-photo', ctx.avatar(p.avatar, { size: 10, mood })), name, said);
}
function sheet(ctx, cls, head, text) {
  const q = ctx.h('div.wm-sheetq', text);
  ctx.ui.fit(q, 3.8, 2);
  return ctx.h('div.wm-sheet', { class: cls }, ctx.h('div.wm-sheethead', head), q);
}

export default {
  memo(root, v, ctx) {
    ctx.music('think');
    const text = v.round === 1 ? FIRST : QUIPS[v.quip % QUIPS.length];
    const body = ctx.h('div.wm-body', text);
    const row = ctx.ui.doneRow(ctx, v.ids, v.doneIds);
    ctx.ui.put(root,
      ctx.h('div.wm-letter.pop',
        ctx.h('div.wm-lhead', ctx.h('h1', 'Memo'), caseTag(ctx, v)),
        ctx.h('div.wm-lines', ctx.h('p', ctx.h('b', 'To:'), 'All staff'), ctx.h('p', ctx.h('b', 'From:'), 'The office manager'), ctx.h('p', ctx.h('b', 'Re:'), 'The question on your phone')),
        body,
        ctx.h('p.wm-reply', `Reply ${HOW[v.kind]}. Hide your screen.`)),
      copier(ctx), ctx.h('div.wm-row', row.el));
    ctx.ui.fit(body, 2.1, 1.4);
    ctx.say(text);
    return (n) => row.set(n.doneIds);
  },
  pin(root, v, ctx) {
    ctx.music('none');
    const b = corkboard(ctx, v), strip = memoStrip(ctx, v), q = ctx.h('h1', v.q);
    const big = ctx.h('div.wm-big', ctx.h('div.wm-bigcard', pin(ctx, 0), ctx.h('p', 'The memo said:'), q));
    const line = foot(ctx, 'If that is not what you were asked, act natural.');
    [strip, b.el, line].forEach((e) => e.classList.add('wm-hide'));
    v.board.forEach((x) => b.cards[x.id].note.classList.add('wm-hide'));
    ctx.ui.put(root, strip, b.el, line, big);
    ctx.ui.fit(q, 6.4, 3);
    ctx.sfx('reveal');
    ctx.say('The memo said: ' + v.q);
    ctx.after(3300, () => { big.classList.add('out'); [strip, b.el].forEach((e) => e.classList.remove('wm-hide')); ctx.sfx('whoosh'); });
    v.board.forEach((x, i) => ctx.after(3900 + i * 750, () => { const n = b.cards[x.id].note; n.classList.remove('wm-hide'); n.classList.add('wm-land'); ctx.sfx(x.blank ? 'buzz' : 'pop'); }));
    ctx.after(3700 + v.board.length * 750, () => line.classList.remove('wm-hide'));
  },
  discuss(root, v, ctx) {
    ctx.music('tense');
    const b = corkboard(ctx, v), line = foot(ctx, '');
    ctx.ui.put(root, memoStrip(ctx, v), b.el, line);
    ctx.say(howMany(v) + ' Discuss.');
    const set = (n) => { line.textContent = `${howMany(n)} Argue out loud. ` + (n.ready ? `${n.ready} of ${n.staff} ready to vote.` : ''); };
    set(v);
    return set;
  },
  vote(root, v, ctx) {
    ctx.music('vote');
    const b = corkboard(ctx, v), line = foot(ctx, '');
    ctx.ui.put(root, memoStrip(ctx, v), b.el, line);
    ctx.sfx('ding');
    ctx.say('Time to vote.');
    let last = -1;
    const set = (n) => {
      line.textContent = `Vote on your phone. Who got the wrong memo? ${n.votedIds.length} of ${n.staff} votes are in.`;
      if (last >= 0 && n.votedIds.length > last) ctx.sfx('submit');
      last = n.votedIds.length;
      n.votedIds.forEach((id) => { if (b.cards[id]) b.cards[id].el.classList.add('voted'); });
    };
    set(v);
    return set;
  },
  tally(root, v, ctx) {
    ctx.music('none');
    const b = corkboard(ctx, v), t = v.tally, line = foot(ctx, t.votes.length ? 'Here come the votes.' : 'Nobody voted. I am not surprised. I am just tired.');
    ctx.ui.put(root, memoStrip(ctx, v), b.el, line);
    t.votes.forEach((x, i) => ctx.after(900 + i * 600, () => {
      const c = b.cards[x.to];
      if (!c) return;
      string(ctx, b, x, i);
      c.count.textContent = String(++c.n);
      c.count.classList.remove('hit');
      void c.count.offsetWidth; // restart the thump
      c.count.classList.add('on', 'hit');
      ctx.sfx('vote');
      if (!x.by) line.textContent = `The audience votes for ${nameOf(ctx, x.to)}.`;
    }));
    if (t.votes.length) ctx.after(1100 + t.votes.length * 600, () => {
      b.el.classList.add('judged');
      t.top.forEach((id) => b.cards[id].el.classList.add('top'));
      line.textContent = t.top.length > 1 ? 'It is a tie. This is why we cannot have a team lunch.' : `Everyone, please look at ${nameOf(ctx, t.top[0])}.`;
      ctx.sfx('reveal');
    });
  },
  unmask(root, v, ctx) {
    const r = v.result, t = r.t, duo = r.odds.length > 1;
    const title = ctx.h('h1.wm-title');
    const say = (s) => { title.textContent = s; ctx.ui.fit(title, 4.4, 2.4); title.classList.remove('pop'); void title.offsetWidth; title.classList.add('pop'); };
    const names = r.odds.map((o) => nameOf(ctx, o.id)).join(' and ');
    const first = ctx.h('div.wm-spot'), second = ctx.h('div.wm-spot', { class: duo ? 'duo' : '' });
    const memos = ctx.h('div.wm-memos', { class: duo ? 'duo' : '' }), bottom = ctx.h('div.wm-bottom.wm-hide');
    ctx.ui.put(root, title, first, second, memos, bottom);
    const wrote = (s) => (s ? { text: 'Wrote: ', number: 'Wrote: ', pick: 'Picked: ', choice: 'Ticked: ' }[v.kind] + (v.kind === 'number' ? num(s) : s) : 'Left it blank');
    const outcome = (o) => stamp(ctx, o.caught ? 'Guilty' : o.blank ? 'Filed nothing' : 'Got away with it', o.caught ? 'red' : 'blue');
    const thud = () => ctx.sfx('zap');

    // 1. Whoever the room blamed.
    ctx.sfx('drumroll');
    if (r.accused) {
      const n = nameOf(ctx, r.accused), card = badge(ctx, r.accused, wrote(r.accusedText), r.innocent ? 'shock' : undefined);
      first.appendChild(card);
      say('The office blames ' + n);
      ctx.after(t.stamp, () => { card.appendChild(stamp(ctx, r.innocent ? 'Innocent' : 'Guilty', r.innocent ? 'green' : 'red')); thud(); say(r.innocent ? `${n} did nothing wrong. This time.` : `${n} got the wrong memo`); ctx.say(r.innocent ? `${n} is innocent.` : `Guilty. ${n} got the wrong memo.`); });
    } else say(r.tie ? 'It is a tie, so nobody is blamed' : 'Nobody was blamed for anything');
    // 2. The person who really had it.
    if (r.same) ctx.after(t.memos - 500, () => first.classList.add('aside'));
    else {
      ctx.after(t.odd - 1500, () => { first.classList.add('gone'); say('The wrong memo really went to...'); ctx.sfx('drumroll'); });
      ctx.after(t.odd, () => {
        r.odds.forEach((o) => second.appendChild(badge(ctx, o.id, wrote(o.text), o.caught ? 'sad' : 'happy')));
        second.classList.add('in'); say(names + ' had the wrong memo'); ctx.sfx('reveal'); ctx.say(names + '!');
      });
      ctx.after(t.odd + 1100, () => { r.odds.forEach((o, i) => second.children[i].appendChild(outcome(o))); thud(); });
      ctx.after(t.memos - 500, () => second.classList.add('aside'));
    }
    // 3. The two memos, side by side at last.
    ctx.after(t.memos, () => { memos.appendChild(sheet(ctx, 'white', 'Everyone else was asked', v.q)); ctx.sfx('whoosh'); });
    ctx.after(t.wrong, () => { memos.appendChild(sheet(ctx, 'carbon', names + (duo ? ' were asked' : ' was asked'), v.wrong)); ctx.sfx('boing'); ctx.say('But ' + names + (duo ? ' were asked: ' : ' was asked: ') + v.wrong); });
    // 4. Who gets paid.
    ctx.after(t.points, () => {
      const pay = r.odds.map((o) => ctx.h('div.wm-pay', ctx.avatar((ctx.player(o.id) || {}).avatar, { size: 4 }), ctx.h('div', ctx.h('b', '+' + num(o.pts)), ctx.h('span', o.caught ? 'for the votes that missed' : o.pts ? 'for a straight face' : 'you have to answer to win'))));
      const nose = r.right.length ? ctx.h('div.wm-pay', r.right.map((id) => ctx.avatar((ctx.player(id) || {}).avatar, { size: r.right.length > 5 ? 3 : 4 })), ctx.h('div', ctx.h('b', '+' + num(r.rightPts)), ctx.h('span', r.right.length > 1 ? 'each, for a good nose' : 'for a good nose'))) : ctx.h('div.wm-pay', ctx.h('div', ctx.h('span', 'Nobody voted for the right person. Not one of you.')));
      ctx.ui.put(bottom, pay, nose);
      bottom.classList.remove('wm-hide');
      ctx.sfx('point');
    });
  },
  scores(root, v, ctx) { ctx.ui.scoreboard(root, v.board, ctx, { title: v.round === v.rounds - 1 ? 'Last case is worth double' : v.round === v.rounds ? 'Final performance review' : 'Performance review' }); },
  void(root, v, ctx) {
    ctx.music('none'); ctx.sfx('powerdown');
    ctx.ui.put(root, ctx.h('div.wm-void', ctx.h('h1', 'Case closed. Sort of.'), ctx.h('p', `${v.voided.who} had the wrong memo and simply left the building.`), ctx.h('p.wm-was', 'It asked: ', ctx.h('b', v.voided.wrong)), ctx.h('p', 'No points. We are starting over and nobody is allowed to stand up.')), copier(ctx, true));
    ctx.say(v.voided.who + ' had the wrong memo, and left the building.');
  },
  closed(root, v, ctx) {
    ctx.music('none'); ctx.sfx('powerdown');
    ctx.ui.put(root, ctx.h('div.wm-void', ctx.h('h1', 'Office closed'), ctx.h('p', 'You cannot hold a meeting with fewer than three people. That is just a stare.'), ctx.h('p', 'Handing out the final reviews now.')), copier(ctx, true));
  },
};
