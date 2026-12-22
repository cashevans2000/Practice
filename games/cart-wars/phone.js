import './phone.css';
// One lever, one fat button. Works by feel: wherever the thumb lands is "stop", drag up or down from there.
const TEAMS = ['#E5322D', '#1F66E5', '#3C9414', '#8A33CC'], DARK = ['#A81C18', '#123F98', '#256309', '#5C1C8C'];
export default function start(ctx) {
  const { h, root, me, put } = ctx, wrap = h('div.cp-root'); root.appendChild(wrap);
  let s = null, key = '', offs = [], levers = [], shove = null, tip = null, rat = null, sure = 0, note = null, tipT = null;
  const clean = () => { offs.forEach((f) => f()); offs = []; levers = []; shove = tip = rat = note = null; sure = 0; };
  const nm = (id) => (ctx.player(id) || { name: 'Somebody' }).name, look = (id) => (ctx.player(id) || { look: 0 }).look;

  function lever(k, label) {
    const knob = h('div.cp-knob', h('i'), h('i'), h('i')), fill = h('div.cp-fill'), pad = h('div.cp-pad', h('div.cp-slot'), fill, h('div.cp-up', 'Forward'), h('div.cp-down', 'Back'), knob), box = h('div.cp-lever', h('div.cp-label', label), pad);
    const L = { box, v: 0, sent: 0, at: 0, wait: null, base: 0 };
    const paint = () => { const H = pad.clientHeight || 300, r = H / 2 - 48; knob.style.transform = 'translateY(' + (-L.v * r) + 'px)'; fill.style.height = Math.abs(L.v) * r + 'px'; fill.style.top = (L.v > 0 ? H / 2 - L.v * r : H / 2) + 'px'; };
    const flush = () => { L.wait = null; if (L.v === L.sent) return; L.sent = L.v; L.at = Date.now(); const d = {}; d[k] = L.v; ctx.send(d); };
    const go = (v) => { v = Math.round(ctx.clamp(v, -1, 1) * 10) / 10; if (Math.abs(v) < 0.15) v = 0; if (v === L.v) return; if ((v === 0) !== (L.v === 0) || Math.abs(v) === 1) ctx.buzz(8); L.v = v; paint(); if (L.wait) return; const gap = 55 - (Date.now() - L.at); if (gap <= 0) flush(); else L.wait = setTimeout(flush, gap); };
    L.zero = () => { go(0); }; L.paint = paint; L.stop = () => { if (L.wait) clearTimeout(L.wait); };
    offs.push(ctx.press(pad, { down(p) { const q = (0.5 - p.y) / 0.3; L.base = Math.abs(q) < 0.6 ? 0 : ctx.clamp(q, -1, 1); go(L.base); }, move(p) { go(L.base - p.dy / Math.min(95, p.h * 0.28)); }, up() { go(0); } })); offs.push(L.stop);
    levers.push(L); return box;
  }
  function top(t, sub) { return h('div.cp-top', s.mate ? ctx.gremlin(look(s.mate), 3.4, s.away ? 'asleep' : 'happy') : ctx.gremlin(me.look, 3.4, 'mad'), h('div.cp-who', h('b', ctx.fitLine(h('span', t))), h('span', sub))); }

  function drive() {
    const solo = s.side === 'B', side = h('div.cp-side'); note = h('div.cp-note'); shove = h('div.cp-shove', h('b', 'Shove')); tip = h('span', ''); shove.appendChild(tip);
    offs.push(ctx.press(shove, { down() { if (s.p !== 'go') return; ctx.send({ s: 1 }); ctx.buzz(20); ctx.sfx('submit'); } }));
    if (s.call) { rat = h('button.cp-rat', { type: 'button' }); offs.push(ctx.press(rat, { down() { if (s.called || s.p !== 'go') return; if (!sure) { sure = 1; paint(); ctx.after(2500, () => { if (rat && sure) { sure = 0; paint(); } }); } else { sure = 0; ctx.send({ rat: 1 }); ctx.buzz(40); } } })); }
    const head = top(solo ? 'Just you' : 'With ' + nm(s.mate), solo ? (s.mate ? nm(s.mate) + ' lost their phone. You have both wheels.' : 'Both wheels are yours') : 'They have the ' + (s.side === 'L' ? 'right' : 'left') + ' wheel. Talk!');
    const secret = s.card ? h('div.cp-secret', s.card === 2 ? 'You: fall off. +' + s.worth + ' each.' : 'You: stay in the cart.') : null;
    if (solo) put(wrap, head, h('div.cp-row', lever('l', 'Left wheel'), lever('r', 'Right wheel')), h('div.cp-wide', shove), secret, rat, note);
    else { const a = lever(s.side === 'L' ? 'l' : 'r', s.side === 'L' ? 'Left wheel' : 'Right wheel'); side.appendChild(shove); put(wrap, head, h('div.cp-row', s.side === 'L' ? [a, side] : [side, a]), secret, rat, note); }
    wrap.className = 'cp-root' + (solo ? ' cp-solo' : ''); ctx.after(30, () => levers.forEach((l) => l.paint())); paint();
  }
  function paint() {
    if (!shove) return; shove.classList.toggle('cp-off', s.cool || s.down || s.p !== 'go'); if (!tipT) tip.textContent = s.side === 'B' ? (s.cool ? 'Wait for it' : 'Rocket!') : s.cool ? 'Wait for it' : 'Both at once!';
    const t = s.down ? 'You fell off' : s.goose ? 'Goose is driving! Up is down' : s.p === 'set' ? 'Get ready' : s.p === 'rest' ? 'Time is up' : ''; note.textContent = t; note.style.display = t ? 'block' : 'none'; note.classList.toggle('cp-goose', s.goose);
    if (rat) { rat.textContent = s.called ? 'You called it. Wait for the end.' : sure ? 'Sure? Tap again. One try only.' : 'My partner is the rat'; rat.classList.toggle('cp-off', s.called); rat.classList.toggle('cp-sure', !!sure); }
  }
  function screen(face, title, text, cls) { wrap.className = 'cp-root cp-mid ' + (cls || ''); put(wrap, face, h('h2', title), text ? h('p', text) : null); }

  return {
    ui(n) {
      const was = s; s = n; ctx.background(TEAMS[n.team] || TEAMS[0]); wrap.style.setProperty('--c', TEAMS[n.team]); wrap.style.setProperty('--d', DARK[n.team]);
      const driving = n.p === 'go' || n.p === 'set' || n.p === 'rest', k = (driving ? 'drive' : n.p) + n.r + n.side + n.team + n.away + n.card;
      if (k !== key) {
        key = k; clean(); if (driving) return drive();
        const solo = !n.mate;
        if (n.p === 'team') { const f = h('div.cp-duo', ctx.gremlin(me.look, solo ? 9 : 7), solo ? null : ctx.gremlin(look(n.mate), 7, 'happy')); screen(f, solo ? 'You drive alone' : 'You and ' + nm(n.mate), solo ? 'You get both wheels. No excuses.' : 'You have the ' + (n.side === 'L' ? 'left' : 'right') + ' wheel. Both up is straight ahead.'); }
        else if (n.p === 'card') screen(ctx.gremlin(me.look, 6, 'normal'), n.card === 2 ? 'Secret coupon' : 'Stay in the cart', n.card === 2 ? 'You get ' + n.worth + ' points every time your own cart falls off, the first 3 times. Do not get caught.' : 'You do not have the coupon. Somebody else does. Maybe your partner. Watch them.', 'cp-card');
        else screen(ctx.gremlin(me.look, 9, 'shock'), 'Look at the TV', 'Somebody was a rat.');
      } else if (driving) { if (n.down && was && !was.down) levers.forEach((l) => l.paint()); paint(); }
    },
    fx(d) {
      if (!d || !shove) return;
      if (d.mate) { tipT = 1; tip.textContent = nm(s.mate) + ' hit it. Now!'; shove.classList.add('cp-now'); ctx.buzz(60); ctx.after(650, () => { tipT = null; if (shove) { shove.classList.remove('cp-now'); paint(); } }); }
      else if (d.mine) { tipT = 1; tip.textContent = 'Waiting for ' + nm(s.mate); ctx.after(650, () => { tipT = null; paint(); }); }
      else if (d.hop) { tipT = 1; tip.textContent = 'Too slow. Sad hop.'; ctx.after(900, () => { tipT = null; paint(); }); }
      const c = d.fall ? '#2A1410' : d.win || d.rocket ? '#FFD02B' : d.goose ? '#FFFFFF' : d.hit ? '#FFF1D6' : null; if (d.fall) ctx.buzz(250); else if (d.goose) ctx.buzz(150); else if (d.hit) ctx.buzz(40);
      if (c) { const f = h('div.cp-flash', { style: { background: c } }); wrap.appendChild(f); ctx.after(d.fall ? 260 : 130, () => { if (f.parentNode) f.parentNode.removeChild(f); }); }
    },
    destroy() { clean(); },
  };
}
