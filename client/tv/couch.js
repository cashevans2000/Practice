// The lobby: a couch full of gremlins you can bounce and hit with pillows from your phone.
import qrcode from 'qrcode-generator';
import { gremlin } from '../lib/gremlins.js';
import { fitLine } from '../lib/dom.js';
const petals = () => { let s = ''; for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) { const cx = x * 84 + (y % 2 ? 42 : 0), cy = y * 74 + 20; for (let k = 0; k < 6; k++) s += `<ellipse cx="${cx}" cy="${cy - 15}" rx="9" ry="14" transform="rotate(${k * 60} ${cx} ${cy})"/>`; s += `<circle cx="${cx}" cy="${cy}" r="6" fill="#17433F"/>`; } return s; };
const ROOM = `<svg viewBox="0 0 960 540"><rect width="960" height="540" fill="#17433F"/><g fill="#1D4F49">${petals()}</g>
<path d="M120 540L230 170H330L440 540Z" fill="#FFF1D6" opacity=".0"/>
<rect y="372" width="960" height="14" fill="#0F2F2C"/><rect y="386" width="960" height="154" fill="#B4451F"/><g stroke="#9C3816" stroke-width="5">${Array.from({ length: 60 }, (_, i) => `<path d="M${(i * 173) % 960} ${396 + (i * 47) % 140}l6 10"/>`).join('')}</g>
<g><rect x="60" y="248" width="840" height="150" rx="40" fill="#C9871A"/><g stroke="#B27413" stroke-width="8">${[150, 270, 390, 510, 630, 750, 850].map((x) => `<path d="M${x} 256V392"/>`).join('')}</g><g stroke="#DDA136" stroke-width="4"><path d="M70 290H890M70 330H890"/></g></g>
<rect x="40" y="376" width="880" height="86" rx="26" fill="#E2A52B"/><path d="M335 380V458M625 380V458" stroke="#C9871A" stroke-width="6"/>
<rect x="14" y="302" width="74" height="164" rx="34" fill="#E2A52B"/><rect x="872" y="302" width="74" height="164" rx="34" fill="#E2A52B"/><path d="M60 466v24M900 466v24" stroke="#5B2411" stroke-width="16"/></svg>`;
const PILLOW = (c) => `<svg viewBox="0 0 60 60"><path d="M6 8Q30 14 54 6Q48 30 55 54Q30 47 5 53Q12 30 6 8Z" fill="${c}"/><path d="M17 17Q30 21 43 16Q40 30 44 43Q30 39 16 43Q20 30 17 17Z" fill="#FFF1D6"/></svg>`;

export function couch(root, { h, clk, join, people, wins, sfx }) {
  const bg = h('div.room-bg', { html: ROOM }); root.appendChild(bg);
  const url = join ? join.url.replace(/^https?:\/\//, '') : '';
  const q = qrcode(0, 'M'); q.addData(join ? join.url + '/' + join.code : 'x'); q.make();
  const foot = h('div.l-foot');
  root.appendChild(h('h1.l-title', 'Living Room', h('span', 'Riot')));
  root.appendChild(h('div.l-join', h('div.txt', h('p', 'Scan this, or go to'), h('p', h('b', url)), h('div.code', join ? join.code : '')), h('div.qr', { html: q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) })));
  root.appendChild(foot);
  const S = {}, air = [], fluff = [];
  function sync() {
    const all = people(), n = all.length;
    for (const id in S) if (!all.some((p) => p.id === id)) { root.removeChild(S[id].el); delete S[id]; }
    all.forEach((p, i) => {
      let s = S[p.id];
      if (s && s.look !== p.look) { root.removeChild(s.el); s = null; }
      if (!s) { const face = gremlin(p.look, 13); s = S[p.id] = { look: p.look, face, el: h('div.seat', face, h('div.wins'), h('div.tag')), x: 48, y: 34, vy: -6, sq: 1, spin: 0, moodT: 0, tx: 48 }; root.appendChild(s.el); }
      s.tx = 48 + (i - (n - 1) / 2) * Math.min(15.5, 80 / n); if (s.y > 30) s.x = s.tx;
      const tag = s.el.lastChild; if (tag.textContent !== p.name) { tag.textContent = p.name; fitLine(tag); }
      s.el.children[1].textContent = wins[p.id] ? wins[p.id] + (wins[p.id] === 1 ? ' win' : ' wins') : '';
      s.on = p.on; s.el.style.opacity = p.on ? 1 : 0.4;
    });
    foot.textContent = n === 0 ? 'Get on the couch.' : n === 1 ? 'One lonely gremlin. Get the others.' : 'Tap your gremlin to jump. Throw pillows. ' + ((people().filter((p) => !p.bot && p.on)[0] || {}).name || 'Somebody') + ' picks the game.';
  }
  function act(id, c) {
    const s = S[id]; if (!s) return;
    if (c.do === 'jump') { if (s.y < 0.5) { s.vy = 26 + Math.random() * 8; s.sq = 1.25; sfx('boing'); } }
    else if (c.do === 'throw' && S[c.at] && c.at !== id && (!s.cool || clk.t > s.cool)) { s.cool = clk.t + 0.35; const el = h('div.pillow', { html: PILLOW(['#FF8FB1', '#B9DB4B', '#3FA9F5', '#F2436B'][Math.floor(Math.random() * 4)]) }); root.appendChild(el); air.push({ el, a: s.x, ay: s.y + 6, to: c.at, k: 0, r: Math.random() * 360 }); sfx('whoosh'); }
  }
  function puff(x, y) { for (let i = 0; i < 9; i++) { const el = h('div.feather'); root.appendChild(el); fluff.push({ el, x, y, vx: (Math.random() - 0.5) * 26, vy: 8 + Math.random() * 16, r: Math.random() * 360, life: 1.3 }); } }
  const put = (el, x, y, r, sx, sy) => { el.style.transform = `translate(${x}rem,${-y}rem) rotate(${r}deg) scale(${sx},${sy})`; };
  clk.loops.push({ sim(dt) {
    for (const id in S) { const s = S[id]; s.x += (s.tx - s.x) * Math.min(1, dt * 8); if (s.y > 0 || s.vy > 0) { s.vy -= 78 * dt; s.y += s.vy * dt; if (s.y <= 0) { s.y = 0; s.vy = 0; s.sq = 0.72; } } s.sq += (1 - s.sq) * Math.min(1, dt * 9); s.spin *= 1 - Math.min(1, dt * 5); if (s.moodT > 0 && (s.moodT -= dt) <= 0) s.face.mood('normal'); if (!s.moodT || s.moodT <= 0) s.face.mood(!s.on ? 'asleep' : s.y > 1 ? 'happy' : 'normal'); }
    for (let i = air.length - 1; i >= 0; i--) { const p = air[i], t = S[p.to]; p.k += dt * 1.9; if (!t || p.k >= 1) { root.removeChild(p.el); air.splice(i, 1); if (t) { t.face.mood('shock'); t.moodT = 0.8; t.spin = p.a < t.x ? 32 : -32; t.vy = Math.max(t.vy, 12); t.sq = 0.7; puff(t.x, t.y + 6); sfx('pop'); } continue; } p.x = p.a + (t.x - p.a) * p.k; p.y = p.ay + (t.y + 5 - p.ay) * p.k + Math.sin(p.k * Math.PI) * 15; p.r += dt * 620; }
    for (let i = fluff.length - 1; i >= 0; i--) { const f = fluff[i]; f.life -= dt; if (f.life <= 0) { root.removeChild(f.el); fluff.splice(i, 1); continue; } f.vx *= 0.96; f.vy = f.vy * 0.95 - 14 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += dt * 200; }
  }, draw() {
    for (const id in S) { const s = S[id]; put(s.el, s.x - 6.5, s.y, s.spin, 2 - s.sq, s.sq); }
    air.forEach((p) => { if (p.x != null) put(p.el, p.x - 3, p.y - 36, p.r, 1, 1); }); fluff.forEach((f) => put(f.el, f.x, f.y - 38, f.r, 1, 1));
  } });
  sync(); return { sync, act };
}
