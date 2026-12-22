export default function start(ctx) {
  const n = ctx.h('h2', '0'); ctx.root.classList.add('center'); ctx.root.appendChild(n); ctx.root.appendChild(ctx.h('p', 'Tap anywhere'));
  ctx.press(ctx.root, { down() { ctx.send({ tap: 1 }); ctx.buzz(10); } });
  return { ui(s) { n.textContent = s.n; } };
}
