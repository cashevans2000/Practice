import './tv.css';
export default function start(ctx) {
  const { h, root, players } = ctx, S = {};
  players.forEach((p) => { S[p.id] = { n: 0, x: 0, el: ctx.gremlin(p.look, 6) }; root.appendChild(h('div.demo-lane', S[p.id].el)); ctx.ui(p.id, { n: 0 }); });
  let going = false; ctx.countdown(() => { going = true; ctx.music('tense'); });
  ctx.loop((dt) => { players.forEach((p) => { const s = S[p.id]; s.x += (s.n * 2.6 - s.x) * Math.min(1, dt * 10); }); }, () => { players.forEach((p) => { S[p.id].el.style.transform = `translateX(${S[p.id].x}rem)`; }); });
  return {
    input(id, d) { if (!going || !d || d.tap !== 1) return; const s = S[id]; s.n++; ctx.ui(id, { n: s.n }); if (s.n >= 30) { going = false; s.el.mood('happy'); ctx.sfx('win'); ctx.after(1200, () => ctx.end(players.map((p) => ({ id: p.id, score: S[p.id].n, note: S[p.id].n + ' taps' })))); } },
    gone(id) { S[id].el.mood('asleep'); }, back(id) { S[id].el.mood('normal'); }, destroy() {},
  };
}
