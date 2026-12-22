import './phone.css';

const line = (v) => (v.kind === 'yesno' ? v.prompt : 'Who is most likely to ' + v.prompt + '?');
const nameOf = (ctx, id) => (ctx.player(id) || { name: '???' }).name;
function done(root, v, ctx) {
  const m = v.mine;
  const note = !m ? 'Keep a straight face.' : v.kind === 'yesno' ? `You said ${m.yes ? 'yes' : 'no'} and guessed ${m.guess}. Keep a straight face.` : m.pick === ctx.me.id ? 'You picked yourself. Respect.' : `You picked ${nameOf(ctx, m.pick)}. Do not look at them.`;
  ctx.ui.put(root, ctx.ui.waiting('Locked in', note, ctx.avatar(ctx.me.avatar, { size: 7 })));
}

export default {
  answer(root, v, ctx) {
    if (v.done) return done(root, v, ctx);
    const { h, ui } = ctx;
    if (v.kind === 'yesno') {
      ui.put(root, ui.ask('True for you?', line(v)), h('div.rr-yn', ui.choices([{ value: true, label: 'Yes, guilty' }, { value: false, label: 'No, not me' }], (yes) => {
        const nums = [];
        for (let i = 0; i <= v.ids.length; i++) nums.push({ value: i, label: String(i) });
        ui.put(root, ui.ask('How many people say yes?', line(v)), h('p.rr-note', yes ? 'You said yes, so that is at least one.' : 'You said no. What about the others?'), h('div.rr-nums', ui.choices(nums, (guess) => ctx.send({ yes, guess }), { columns: 3 })));
      }, { columns: 2 })), h('p.rr-note', 'Nobody sees your answer. Not even later.'));
    } else {
      ui.put(root, ui.ask('Who will the room pick?', line(v)), h('div.rr-people', ui.choices(v.ids.map((id) => ({ value: id, label: [ctx.avatar((ctx.player(id) || {}).avatar, { size: 2.3 }), ui.fitName(h('b', nameOf(ctx, id) + (id === ctx.me.id ? ' (you)' : '')))] })), (pick) => ctx.send({ pick }), { columns: 2 })));
    }
    let was = false;
    return (n) => { if (n.done && !was) { was = true; done(root, n, ctx); } };
  },
  reveal(root, v, ctx) {
    ctx.ui.put(root, ctx.ui.waiting('Look at the TV'));
    ctx.after((v.at || 3000) + 300, () => {
      ctx.ui.put(root, ctx.ui.waiting(v.gain ? '+' + v.gain : 'Nothing this time', v.gain ? 'You know these people too well.' : v.done ? 'These people are a mystery.' : 'You ran out of time.', ctx.avatar(ctx.me.avatar, { size: 7, mood: v.gain ? 'happy' : 'sad' })));
      if (v.gain) ctx.buzz(80);
    });
  },
  scores(root, v, ctx) { ctx.ui.put(root, ctx.ui.waiting('Look at the TV', 'See who knows this room best.')); },
};
