import './phone.css';

const nameOf = (ctx, id) => (ctx.player(id) || { name: '???' }).name;
const stamped = (ctx, title, note) => ctx.h('div.waiting', ctx.h('h2.wm-stamped', title), ctx.h('p', note));
const SHREDDER = '<svg viewBox="0 0 200 180" width="100%" height="100%"><g class="wm-shred"><path d="M52 4h96v70H52z" fill="#fff" stroke="#1B1436" stroke-width="6"/><path d="M68 24h64M68 40h64" stroke="#1B1436" stroke-width="6" stroke-linecap="round"/></g><path d="M20 66h160v50H20z" fill="#8C86B8" stroke="#1B1436" stroke-width="7" stroke-linejoin="round"/><circle cx="82" cy="90" r="15" fill="#fff" stroke="#1B1436" stroke-width="5"/><circle cx="118" cy="90" r="15" fill="#fff" stroke="#1B1436" stroke-width="5"/><circle cx="84" cy="84" r="6" fill="#1B1436"/><circle cx="116" cy="84" r="6" fill="#1B1436"/><path d="M52 118v44M68 118v52M84 118v40M100 118v54M116 118v44M132 118v50M148 118v42" stroke="#1B1436" stroke-width="13" stroke-linecap="round"/><path d="M52 118v44M68 118v52M84 118v40M100 118v54M116 118v44M132 118v50M148 118v42" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>';
const sitOut = (ctx, root) => ctx.ui.put(root, ctx.ui.waiting('You missed this memo', 'You are on the list for the next one.'));

function lineup(ctx, list, onPick) {
  return ctx.ui.choices(list.map((x) => ({ value: x.id, label: nameOf(ctx, x.id), note: x.text == null ? 'Left it blank' : x.text })), onPick, { columns: 2 });
}

export default {
  memo(root, v, ctx) {
    if (v.out) return sitOut(ctx, root);
    const finish = () => ctx.ui.put(root, stamped(ctx, 'Filed', 'Do not discuss your memo with anyone. Including yourself.'));
    if (v.done) return finish();
    const page = ctx.h('div.wm-page', ctx.h('div.wm-pagehead', ctx.h('b', 'Memo'), ctx.h('span', `To: ${nameOf(ctx, ctx.me.id)}`)), ctx.h('div.wm-pageq', v.q));
    let entry = null, body;
    if (v.kind === 'text') body = entry = ctx.ui.textEntry({ placeholder: 'Keep it short', max: 40, button: 'File it', onSend: (text) => ctx.send({ text }) });
    else if (v.kind === 'number') {
      body = entry = ctx.ui.textEntry({ placeholder: '0', max: 4, button: 'File it', multiline: false, onSend: (s) => { if (/^\d{1,4}$/.test(s)) ctx.send({ n: Number(s) }); else entry.error('Whole numbers only, 0 to 9999.'); } });
      entry.classList.add('wm-number');
      entry.box.setAttribute('inputmode', 'numeric');
      entry.box.setAttribute('pattern', '[0-9]*');
    } else if (v.kind === 'pick') body = ctx.ui.choices(v.ids.map((id) => ({ value: id, label: nameOf(ctx, id) + (id === ctx.me.id ? ' (you)' : '') })), (pick) => ctx.send({ pick }), { columns: 2 });
    else body = ctx.ui.choices(v.options.map((label, i) => ({ value: i, label })), (choice) => ctx.send({ choice }));
    ctx.ui.put(root, page, body);
    ctx.on('reject', (d) => { if (entry) entry.error(d.msg); });
    let was = false;
    return (n) => { if (n.done && !was) { was = true; if (entry) entry.box.blur(); finish(); } };
  },
  pin(root, v, ctx) { if (v.out) return sitOut(ctx, root); ctx.ui.put(root, ctx.ui.waiting('Look at the TV', 'Your memo has been shredded. Company policy.', ctx.h('div.wm-shredder', { html: SHREDDER }))); },
  discuss(root, v, ctx) {
    if (v.out) return sitOut(ctx, root);
    const body = ctx.h('div.wm-talk');
    let sig = '';
    const draw = (n) => {
      const s = n.done + ':' + n.waiting;
      if (s === sig) return;
      sig = s;
      const mine = ctx.h('div.wm-page', ctx.h('div.wm-pagehead', ctx.h('span', 'You wrote')), ctx.h('div.wm-pageq', n.mine || 'Nothing. You left it blank. Good luck.'));
      if (n.done) ctx.ui.put(body, ctx.ui.waiting('You are ready', n.waiting ? `Keep arguing. Still waiting for ${n.waiting}.` : 'Here we go.'));
      else ctx.ui.put(body, ctx.h('h2', 'Argue out loud'), ctx.h('p', 'The TV shows what the memo asked. If you were asked something else, tell no one.'), mine, ctx.h('button.btn.btn-main', { type: 'button', onclick: (e) => { e.currentTarget.disabled = true; if (!ctx.send({ ready: true })) e.currentTarget.disabled = false; } }, 'I am ready to vote'));
    };
    ctx.ui.put(root, body);
    draw(v);
    return draw;
  },
  vote(root, v, ctx) {
    if (v.out) return sitOut(ctx, root);
    const finish = () => ctx.ui.put(root, stamped(ctx, 'Vote filed', 'Avoid eye contact.'));
    if (v.done) return finish();
    ctx.buzz(60);
    ctx.ui.put(root, ctx.h('h2.wm-ask', 'Who got the wrong memo?'), v.wrongs > 1 ? ctx.h('p.wm-two', 'Two people did. Either one counts.') : null, ctx.h('div.wm-lineup', lineup(ctx, v.list, (vote) => ctx.send({ vote }))));
    let was = false;
    return (n) => { if (n.done && !was) { was = true; finish(); } };
  },
  tally(root, v, ctx) { if (v.out) return sitOut(ctx, root); ctx.ui.put(root, ctx.ui.waiting('Look at the TV', 'The string is coming out.')); },
  unmask(root, v, ctx) {
    if (v.out) return sitOut(ctx, root);
    ctx.ui.put(root, ctx.ui.waiting('Look at the TV'));
    ctx.after(v.at, () => {
      const pts = v.gain ? '+' + v.gain : null;
      let title, note;
      if (v.odd) {
        title = v.odd.caught ? 'They caught you' : 'You got away with it';
        note = v.odd.blank ? 'You had the wrong memo and wrote nothing. No points for that.' : v.odd.caught ? 'You had the wrong memo. It showed.' : 'You had the wrong memo and a very calm face.';
        if (v.odd.blank && !v.odd.caught) title = 'Well, that was you';
      } else if (v.right) { title = 'Good nose'; note = `You voted for ${nameOf(ctx, v.voted)}. Correct.`; } else if (v.voted) { title = 'Wrong person'; note = `${nameOf(ctx, v.voted)} did nothing. ${nameOf(ctx, v.voted)} will remember this.`; } else { title = 'You did not vote'; note = 'It has been noted. In pen.'; }
      ctx.ui.put(root, ctx.ui.waiting(title, note, pts ? ctx.h('div.wm-gain', pts) : null));
      if (pts) ctx.buzz(80);
    });
  },
  scores(root, v, ctx) { ctx.ui.put(root, ctx.ui.waiting('Look at the TV', 'Your performance is being reviewed.')); },
  void(root, v, ctx) { ctx.ui.put(root, ctx.ui.waiting('Never mind', 'That case is closed. A new memo is coming.')); },
  closed(root, v, ctx) { ctx.ui.put(root, ctx.ui.waiting('Office closed', 'Not enough staff.')); },
};

// The audience: one vote between all of them, open from the discussion on.
function jury(root, v, ctx) {
  let sig = null;
  const draw = (n) => {
    const s = n.mine + '|' + n.list.length;
    if (s === sig) return;
    sig = s;
    const el = lineup(ctx, n.list, (vote) => ctx.send({ vote }));
    n.list.forEach((x, i) => { if (x.id === n.mine) el.children[i].classList.add('picked'); });
    ctx.ui.put(root, ctx.h('h2.wm-ask', 'Who got the wrong memo?'), ctx.h('p.wm-two', n.mine ? 'Vote in. You can still change it.' : 'The audience gets one vote, together.'), ctx.h('div.wm-lineup', el));
  };
  draw(v);
  return draw;
}
export const crowd = {
  discuss: jury,
  vote: jury,
  fallback(root, v, ctx) { ctx.ui.put(root, ctx.ui.waiting('You are the audience', 'Watch the TV. When they argue, you vote.')); },
};
