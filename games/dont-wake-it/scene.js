// The nursery at night. Draws what the rules say; knows no rules itself.
import { baby } from './monster.js';
const W = 96, FLOOR = 49.6;
export const TEMPOS = { still: { word: 'Freeze', spin: 0, sub: 'Do not breathe' }, slow: { word: 'Creep', spin: 0.55, sub: 'They hear everything' }, mid: { word: 'Walk', spin: 1.7, sub: 'Easy does it' }, fast: { word: 'Move it', spin: 7, sub: 'They sleep through this' } };
const TOYS = ['<path d="M0 -9l2.7 5.8 6.3 .7-4.7 4.3 1.3 6.2L0 3.8l-5.6 3.2 1.3-6.2L-9 -2.5l6.3-.7Z" fill="#FFD02B"/>', '<path d="M3 -9A9 9 0 1 0 8 5A7.5 7.5 0 0 1 3 -9Z" fill="#FFF1D6"/>', '<path d="M-9 1C-9 -4 -3 -3 -1 -4C-2 -10 6 -11 7 -6L11 -4L7 -3C8 5 -9 8 -9 1Z" fill="#FF8FB1"/><circle cx="4" cy="-6" r="1.2" fill="#2A1410"/>', '<path d="M-3 -9H4V2C9 3 9 9 4 9H-1C-4 9 -3 4 -3 2Z" fill="#6FCBA0"/><path d="M-3 -6H4V-3H-3Z" fill="#FFF1D6"/>', '<ellipse rx="8" ry="5.5" fill="#FF7A2F"/><path d="M6 0l7 -5v10Z" fill="#FF7A2F"/><circle cx="-4" cy="-1" r="1.3" fill="#2A1410"/>'];
const ROOSTER = '<svg viewBox="0 0 200 200" width="100%" height="100%"><path d="M150 90C190 60 196 20 176 10C176 30 164 36 158 38C164 24 158 12 146 8C148 40 130 60 122 84Z" fill="#1FC7B0"/><path d="M40 78C36 130 60 172 104 172C146 172 166 130 156 84C138 104 104 104 92 80C88 58 84 44 66 40C46 40 40 56 40 78Z" fill="#FFF1D6"/><path d="M48 44C40 26 52 24 56 32C56 16 70 16 70 30C78 18 90 26 82 46Z" fill="#E5383B"/><path d="M42 58L14 50L14 60L30 66L16 76L42 72Z" fill="#FFB02E"/><path d="M42 76C34 84 40 98 50 92C56 86 50 78 42 76Z" fill="#E5383B"/><circle cx="60" cy="56" r="9" fill="#fff"/><circle cx="58" cy="56" r="4.5" fill="#2A1410"/><path d="M88 104C104 132 132 132 146 108C146 138 124 150 108 146C96 142 88 126 88 104Z" fill="#E2A52B"/><path d="M92 170V194M80 196H102M118 170V194M108 196H130" stroke="#FFB02E" stroke-width="7" stroke-linecap="round"/></svg>';
const CRIER = '<svg viewBox="0 0 200 200" width="100%" height="100%"><circle cx="100" cy="106" r="80" fill="#F2B48A"/><path d="M98 28C92 8 116 4 112 18C110 26 102 22 104 16" stroke="#2A1410" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="18" cy="112" r="15" fill="#E09A6E"/><circle cx="182" cy="112" r="15" fill="#E09A6E"/><path d="M48 84Q64 66 80 86M120 86Q136 66 152 84" stroke="#2A1410" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M44 92C10 110 4 150 10 178C28 168 44 140 62 96Z" fill="#8FD6FF"/><path d="M156 92C190 110 196 150 190 178C172 168 156 140 138 96Z" fill="#8FD6FF"/><ellipse cx="100" cy="138" rx="40" ry="34" fill="#5A1020"/><ellipse cx="100" cy="158" rx="22" ry="12" fill="#F2436B"/><path d="M90 106h18v12h-18Z" fill="#FFF9EC"/></svg>';
const STAR = (() => { let p = ''; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832, r = i % 2 ? 0.8 : 1 - (i % 3) * 0.05; p += `${i ? 'L' : 'M'}${(500 + 500 * r * Math.cos(a)).toFixed(0)} ${(200 + 220 * r * Math.sin(a)).toFixed(0)}`; } return p + 'Z'; })();

export function makeScene(ctx, P) {
  const { h, put, root, players, clamp, fitLine } = ctx, n = players.length, cw = Math.min(20, 90 / n - 0.4), still = ctx.calm();
  root.classList.add('dwi');
  const back = h('div.dwi-back', { html: `<svg viewBox="0 0 960 540" width="100%" height="100%"><defs><pattern id="dwi-wp" width="80" height="92" patternUnits="userSpaceOnUse"><path d="M4 92V44a36 36 0 0 1 72 0V92H60V46a20 20 0 0 0 -40 0V92Z" class="dwi-p2"/><circle cx="40" cy="58" r="9" class="dwi-p2"/></pattern></defs>
    <rect width="960" height="412" class="dwi-wall"/><rect width="960" height="412" fill="url(#dwi-wp)"/>
    <ellipse cx="480" cy="330" rx="560" ry="150" class="dwi-glow"/><rect y="392" width="960" height="14" fill="#E9CFA0"/><rect y="406" width="960" height="134" class="dwi-floor"/><ellipse cx="480" cy="480" rx="455" ry="58" class="dwi-rug"/><ellipse cx="480" cy="480" rx="390" ry="43" class="dwi-floor"/><ellipse cx="480" cy="480" rx="330" ry="32" class="dwi-rug"/>
    <g><rect x="24" y="28" width="142" height="178" rx="71" fill="#B8712E"/><path d="M34 99a61 61 0 0 1 122 0V196H34Z" fill="#141540"/><g fill="#FFF1D6"><circle cx="52" cy="82" r="2.4"/><circle cx="142" cy="122" r="2.8"/><circle cx="58" cy="172" r="2.2"/><circle cx="134" cy="178" r="2.4"/><circle cx="122" cy="58" r="2"/></g><g id="dwi-moon"></g><path d="M20 196h150v14H20Z" fill="#D9963A"/></g>
    <g><path d="M20 210h30l6 -30h-42Z" fill="#E5383B"/><path d="M35 180C24 160 14 158 10 146M35 180C36 156 34 150 40 138M35 180C46 164 54 162 60 152" stroke="#5CC24A" stroke-width="7" fill="none" stroke-linecap="round"/></g>
    <path d="M898 262H952L1010 470H800Z" fill="#FFD978" opacity=".17"/><g><path d="M925 470V262" stroke="#8A4A1C" stroke-width="7"/><ellipse cx="925" cy="472" rx="26" ry="7" fill="#8A4A1C"/><path d="M898 262L910 216H940L952 262Z" fill="#FFD978"/></g></svg>` });
  const moon = back.querySelector('#dwi-moon');
  // the mobile over the cribs and its sign
  const mob = h('div.dwi-mob', { html: `<svg viewBox="-100 0 200 130" width="100%" height="100%"><path d="M0 0V26" stroke="#E9CFA0" stroke-width="3"/><g id="dwi-arm">${TOYS.map((s) => `<g class="dwi-toy"><path d="M0 0V40" stroke="#E9CFA0" stroke-width="2"/><g class="t">${s}</g></g>`).join('')}<ellipse class="ring" cx="0" cy="32" rx="78" ry="11" fill="none" stroke="#B8712E" stroke-width="6"/></g><circle cx="0" cy="28" r="9" fill="#E5383B"/></svg>` });
  const toys = [].slice.call(mob.querySelectorAll('.dwi-toy')), word = h('b'), sub = h('span'), sign = h('div.dwi-sign', word, sub);
  const clock = h('div.dwi-clock', { html: `<svg viewBox="-50 -50 100 100" width="100%" height="100%"><circle r="48" fill="#B8712E"/><circle r="39" fill="#FFF1D6"/><path class="pie" fill="#FF8FB1"/><path d="M0 -36V-29M36 0H29M0 36V29M-36 0H-29" stroke="#2A1410" stroke-width="5"/><g class="hand"><path d="M0 6V-27" stroke="#2A1410" stroke-width="6" stroke-linecap="round"/></g><circle r="5" fill="#E5383B"/></svg>` });
  const pie = clock.querySelector('.pie'), hand = clock.querySelector('.hand');
  const btext = h('div.dwi-btext'), bsub = h('div.dwi-bsub'), bar = h('div.dwi-bar'), bin = h('div.dwi-bin', btext, bsub), rib = h('div.dwi-rib'), banner = h('div.dwi-banner', h('i.dwi-peg', { style: { left: '6rem' } }), h('i.dwi-peg', { style: { right: '6rem' } }), bin, h('div.dwi-track', bar), rib);
  const lines = h('div.dwi-line'), row = h('div'), mats = h('div'), air = h('div'), cribs = {};
  root.appendChild(back); root.appendChild(lines); root.appendChild(clock); root.appendChild(mob); root.appendChild(sign); root.appendChild(banner); root.appendChild(mats); root.appendChild(row);
  players.forEach((p, i) => {
    const m = baby(P[p.id].baby.dna), g = ctx.gremlin(p.look, cw * 0.5), few = cw > 16, box = h('div.dwi-m', few ? {} : { style: { left: '-4%', width: '92%', height: '98%', bottom: 510 / cw + '%' } }, m.el), nm = fitLine(h('div.dwi-nm', p.name)), mn = fitLine(h('div.dwi-mn', P[p.id].baby.name));
    const el = h('div.dwi-crib', { style: { width: cw + 'rem', height: cw + 'rem', top: FLOOR - cw + 'rem' } },
      h('div.dwi-hb', { style: few ? {} : { height: '132%', top: '-32%' }, html: `<svg viewBox="0 0 200 200" preserveAspectRatio="none" width="100%" height="100%"><path d="M8 196V92Q8 40 60 40H140Q192 40 192 92V196H178V96Q178 56 138 56H62Q22 56 22 96V196Z" fill="#8A4A1C"/><rect x="14" y="112" width="172" height="70" fill="#5E2E16"/></svg>` }), h('div.dwi-g', { style: { left: cw * 0.6 + 'rem', bottom: Math.max(cw * 0.44, 5.7) + 'rem' } }, g), box,
      h('div.dwi-front', { html: `<svg viewBox="0 0 200 104" width="100%" height="100%"><path d="M4 8H196V22H4ZM4 84H196V98H4Z" fill="#D9963A"/>${[8, 32, 56, 80, 104, 128, 152, 176].map((x) => `<rect x="${x}" y="16" width="13" height="74" rx="5" fill="#E9AE55"/>`).join('')}<circle cx="14" cy="8" r="10" fill="#D9963A"/><circle cx="186" cy="8" r="10" fill="#D9963A"/></svg>` }), h('div.dwi-board', nm, mn));
    row.appendChild(el); nm.style.color = '';
    cribs[p.id] = { p, m, g, el, box, mn, x: 0, tx: 0, y: 60, vy: 0, wait: 99, hop: 0, sw: 0, ph: i * 1.7, z: 0, eyes: h('div.dwi-eyes', h('i'), h('i')) };
  });
  root.appendChild(air);
  const dark = h('div.dwi-dark', h('h1'), h('p')); players.forEach((p) => dark.appendChild(cribs[p.id].eyes));
  const boo = h('div.dwi-boo', { html: `<svg viewBox="0 0 1000 400" width="100%" height="100%" preserveAspectRatio="none"><path d="${STAR}" fill="#FFD02B"/><path d="${STAR}" fill="#E5383B" transform="translate(40 16) scale(.92)"/></svg>` }), booM = h('div.dwi-boom'), booA = h('h2'), booB = h('p'); boo.appendChild(booM); const boot = h('div.dwi-boot', booA, booB); boo.appendChild(boot);
  const pest = h('div.dwi-pest'), pestB = h('div'), pestN = h('span'); pest.appendChild(pestB); pest.appendChild(pestN);
  root.appendChild(dark); root.appendChild(boo); root.appendChild(pest);
  let tempo = '', angle = 0, spin = 1, warnT = 0, booT = 0, booK = 0, booBaby = null, shake = 0, ribT = 0, rank = '', pestT = 0, pestX = 1, darkT = 0, beatK = 0, barV = 0, drawn = 0;
  const bits = [], pool = []; for (let i = 0; i < 70; i++) { const e = h('i.dwi-bit'); air.appendChild(e); pool.push(e); }
  function bit(x, y, o) { if (!pool.length) return; const e = pool.pop(), b = Object.assign({ e, x, y, vx: 0, vy: 0, g: 0, life: 1, age: 0, r: 0, vr: 0, s: 1 }, o); e.textContent = o.txt || ''; e.className = 'dwi-bit ' + (o.cls || ''); e.style.background = o.bg || ''; e.style.color = o.fg || ''; e.style.width = e.style.height = o.txt ? '' : (o.size || 1.4) + 'rem'; e.style.borderRadius = o.round ? '50%' : '.3rem'; bits.push(b); }
  const MOONS = { slow: '<path d="M78 112q8 7 16 0M106 112q8 7 16 0" stroke="#8A6A3A" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="100" cy="130" rx="4" ry="3" fill="#8A6A3A"/>', mid: '<path d="M78 110q8 7 16 0" stroke="#8A6A3A" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="114" cy="110" r="7" fill="#fff"/><circle cx="114" cy="111" r="3.5" fill="#2A1410"/><path d="M90 128q10 8 20 0" stroke="#8A6A3A" stroke-width="4" fill="none" stroke-linecap="round"/>', fast: '<path d="M70 102h28l-3 15q-11 7 -21 0ZM102 102h28l-4 15q-11 7 -21 0ZM96 104h8v4h-8Z" fill="#2A1410"/><path d="M84 126h32q-4 18 -16 18t-16 -18Z" fill="#5A1020"/>', still: '<circle cx="86" cy="110" r="9" fill="#fff"/><circle cx="114" cy="110" r="9" fill="#fff"/><circle cx="86" cy="110" r="3" fill="#2A1410"/><circle cx="114" cy="110" r="3" fill="#2A1410"/><ellipse cx="100" cy="134" rx="5" ry="6" fill="#5A1020"/>' };
  /** Biggest size that fits its box. */
  const shrink = (el, box, z) => { for (let i = 0; i < 9; i++) { el.style.fontSize = z + 'rem'; if (box.scrollHeight <= box.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) break; z *= 0.92; } };
  const api = {
    cribs, cw,
    tempo(k) { if (k === tempo) return; tempo = k; root.className = root.className.replace(/ ?dwi-t-\w+/g, '') + ' dwi-t-' + k; word.textContent = TEMPOS[k].word; sub.textContent = TEMPOS[k].sub; moon.innerHTML = '<circle cx="100" cy="118" r="37" fill="#FFE3A8"/><circle cx="122" cy="136" r="5" fill="#F0C97C"/><circle cx="76" cy="136" r="4" fill="#F0C97C"/>' + MOONS[k]; sign.classList.remove('is-warn'); if (sign.animate && !still) sign.animate([{ transform: 'scale(1.35) rotate(-4deg)' }, { transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,1.5,.4,1)' }); },
    warn(to) { warnT = 0.55; sign.classList.add('is-warn'); word.textContent = TEMPOS[to].word + '?'; sub.textContent = 'Something is changing'; },
    sign(on) { sign.classList.toggle('hide', !on); clock.classList.toggle('hide', !on); },
    /** The big quilt. kind: cmd, title or rock */
    banner(kind, text, small, ribbon) {
      banner.className = 'dwi-banner is-' + kind; const L = text.length, z = kind === 'title' ? (L <= 14 ? 9.4 : L <= 24 ? 7.4 : 5.8) : L <= 11 ? 11 : L <= 22 ? 8.4 : L <= 34 ? 7 : L <= 46 ? 6 : 5.2;
      btext.textContent = text; put(bsub, (small || []).map((s) => h('p', s))); rib.classList.toggle('hide', ribbon === false); shrink(btext, bin, z); barV = kind === 'title' ? 0 : 1;
      if (btext.animate && !still) btext.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    },
    bar(k) { barV = k; }, clock(k) { const a = -k * 6.2832, big = k > 0.5 ? 1 : 0; pie.setAttribute('d', k > 0.995 ? 'M0 -34A34 34 0 1 1 -.1 -34Z' : k < 0.01 ? '' : `M0 0V-34A34 34 0 ${big} 0 ${(34 * Math.sin(a)).toFixed(1)} ${(-34 * Math.cos(a)).toFixed(1)}Z`); hand.setAttribute('transform', `rotate(${(-k * 360).toFixed(1)})`); },
    say(t, sec) { rib.textContent = t; rib.style.fontSize = Math.min(2.05, 92 / t.length).toFixed(2) + 'rem'; rib.classList.add('is-hot'); ribT = sec || 2.8; rank = ''; },
    rank(t) { if (ribT > 0 || t === rank) return; rank = t; rib.style.fontSize = ''; rib.classList.remove('is-hot'); rib.textContent = t; },
    /** groups: [[id, id], [id, id]] or one flat group each. mats under teams. */
    place(groups, colors) {
      const gap = colors ? Math.min(3, (92 - n * cw) / Math.max(1, groups.length - 1 + 1)) : Math.min(2.4, (92 - n * cw) / n), inner = colors ? 0 : gap; let total = 0; groups.forEach((g) => { total += g.length * cw + (g.length - 1) * inner; }); total += (groups.length - 1) * gap; let x = (W - total) / 2; ctx.clear(mats);
      groups.forEach((g, i) => { const w = g.length * cw + (g.length - 1) * inner; if (colors) mats.appendChild(h('div.dwi-mat', { style: { left: x - 0.6 + 'rem', width: w + 1.2 + 'rem', background: colors[i] } })); g.forEach((id) => { cribs[id].tx = x; x += cw + inner; }); x += gap - inner; });
    },
    drop(id) { const c = cribs[id]; if (!c.in) { c.in = true; c.x = c.tx; c.y = -46; c.vy = 0; } },
    pop(id, txt, fg) { const c = cribs[id]; c.hop = 1; bit(c.x + cw * 0.5, FLOOR - cw * 1.02, { txt, vy: -2.6, life: 1.2, fg: fg || '#FFE3A8', cls: 'big' }); },
    points(on) { players.forEach((p) => { const c = cribs[p.id]; c.mn.textContent = on ? P[p.id].pts + ' points' : P[p.id].baby.name; c.mn.classList.toggle('pts', !!on); fitLine(c.mn); }); },
    burst(id, cols) { const c = cribs[id]; for (let i = 0; i < 20; i++) { const a = Math.random() * 6.28, v = 12 + Math.random() * 26; bit(c.x + cw / 2, FLOOR - cw * 0.7, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 16, g: 50, life: 1.1, vr: 500, size: 0.8 + Math.random() * 1.8, bg: ctx.pick(cols || ['#FF4A1C', '#FFD02B', '#FFF1D6', '#FF8FB1']), round: i % 2 }); } },
    boo(id, a, b, sec) { booT = sec; booK = 0; booA.textContent = a; booB.textContent = b; shrink(booA, boot, a.length > 22 ? 5.4 : 6.6); booBaby = baby(P[id].baby.dna); put(booM, booBaby.el); shake = still ? 0 : 1; },
    get booing() { return booT > 0; },
    dark(on, big, small) { darkT = on ? 1 : 0; dark.classList.toggle('on', !!on); if (on) { put(dark.firstChild, big); put(dark.childNodes[1], small || ''); } },
    pest(kind, name) { pestB.innerHTML = kind === 0 ? ROOSTER : CRIER; pestN.textContent = name; pestT = 1.9; },
    calm() { pestT = 0; },
    shake(k) { if (!still) shake = Math.max(shake, k); },
    sim(dt) { if (warnT > 0) warnT -= dt; if (booT > 0) booT -= dt; if (pestT > 0) pestT -= dt; if (ribT > 0 && (ribT -= dt) <= 0) { rib.classList.remove('is-hot'); rib.textContent = ''; } },
    draw(dt, t, beat, bump) {
      dt = Math.min(0.12, Math.max(0, t - drawn)); drawn = t; const T = TEMPOS[tempo] || TEMPOS.mid; spin += ((warnT > 0 ? (Math.sin(t * 60) * 9) : T.spin) - spin) * Math.min(1, dt * 9); angle += spin * dt;
      toys.forEach((e, i) => { const a = angle + i * 1.2566, z = Math.sin(a), out = 78 + Math.min(12, Math.abs(spin) * 1.6); e.setAttribute('transform', `translate(${(Math.cos(a) * out).toFixed(1)} ${(32 + z * 11).toFixed(1)})`); e.lastChild.setAttribute('transform', `translate(${(Math.cos(a) * Math.abs(spin) * 1.3).toFixed(1)} ${(46 + Math.sin(t * 2 + i) * 2).toFixed(1)}) rotate(${(Math.sin(t * 1.7 + i) * 12).toFixed(1)}) scale(${(1.35 + z * 0.35).toFixed(2)})`); });
      const pulse = Math.pow(1 - (beat % 1), 3) * (tempo === 'fast' ? 1 : tempo === 'mid' ? 0.35 : 0.12) * (bump ? 1 : 0); beatK = pulse; if (!still) { sign.style.transform = `rotate(${(warnT > 0 ? Math.sin(t * 70) * 5 : Math.sin(t * 1.4) * 1.5).toFixed(2)}deg) scale(${(1 + pulse * 0.08).toFixed(3)})`; moon.setAttribute('transform', `translate(0 ${(-pulse * 9).toFixed(1)})`); }
      bar.style.transform = `scaleX(${clamp(barV, 0, 1).toFixed(3)})`;
            players.forEach((p) => {
        const c = cribs[p.id], s = P[p.id], awake = s.st === 'out' && !s.fade || s.st === 'rock'; c.sw += ((awake ? 1 : s.w) - c.sw) * Math.min(1, dt * 9); c.x += (c.tx - c.x) * Math.min(1, dt * 5);
        if (c.in && (c.y < 0 || c.vy < 0)) { c.vy += 190 * dt; c.y += c.vy * dt; if (c.y > 0) { c.y = 0; if (c.vy > 14) { c.vy *= -0.28; c.hop = 1; if (!c.land) { c.land = 1; ctx.sfx('boing'); } } else c.vy = 0; } }
        c.hop *= Math.pow(0.01, dt); const rock = s.st === 'rock' ? Math.sin(t * 2.6) * 5 : awake ? Math.sin(t * 33) * 1.6 : c.sw > 0.55 ? Math.sin(t * 38) * (c.sw - 0.55) * 3 : 0;
        c.el.style.transform = `translate(${c.x.toFixed(2)}rem,${(c.y - beatK * 0.7).toFixed(2)}rem) rotate(${rock.toFixed(2)}deg) scale(${(1 + c.hop * 0.09).toFixed(3)},${(1 - c.hop * 0.09).toFixed(3)})`;
        c.m.set(c.sw, awake, t + c.ph); c.box.style.transform = awake ? `translateY(${(-cw * 0.16 - Math.abs(Math.sin(t * 7 + c.ph)) * cw * 0.1).toFixed(2)}rem) scale(1.08)` : `translateY(${(-c.sw * cw * 0.05).toFixed(2)}rem)`;
        c.g.mood(s.st === 'gone' ? 'asleep' : s.mood || (awake ? 'dead' : c.sw > 0.6 ? 'shock' : c.sw > 0.32 ? 'sad' : 'normal')); c.g.style.transform = `translateY(${(cw * (0.16 - Math.min(1, c.sw * 1.6) * 0.16) + Math.sin(t * 2 + c.ph) * 0.15).toFixed(2)}rem) rotate(${(6 + c.sw * 6).toFixed(1)}deg)`;
        if (!awake && c.in && (c.z -= dt) < 0) { c.z = 1.5 + c.sw * 3 + Math.random() * 0.6; if (c.sw < 0.6 && !darkT) bit(c.x + cw * 0.3, FLOOR - cw * 0.98, { txt: 'z', vx: -1.2, vy: -2.6, life: 1.7, fg: '#FFF1D6', cls: 'zz', s: 0.8 + Math.random() * 0.6 }); }
        const e = c.eyes.style; e.transform = `translate(${(c.x + cw * 0.42 - 3).toFixed(2)}rem,${FLOOR - cw * 0.78}rem) scale(1,${(s.st === 'live' ? clamp(c.sw * 1.5, 0.06, 1) : 0).toFixed(2)})`;
      });
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.age += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; const k = b.age / b.life; if (k >= 1) { b.e.style.opacity = 0; pool.push(b.e); bits.splice(i, 1); continue; } b.e.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1; b.e.style.transform = `translate(${b.x.toFixed(2)}rem,${b.y.toFixed(2)}rem) rotate(${b.r.toFixed(0)}deg) scale(${(b.s * Math.min(1, b.age * 8)).toFixed(2)})`; }
      if (booT > 0) { booK += (1 - booK) * Math.min(1, dt * 13); if (booT < 0.18) booK = Math.max(0, booT / 0.18); booBaby.set(1, true, t); }
      boo.style.visibility = booT > 0 ? 'visible' : 'hidden'; if (booT > 0) boo.style.transform = `scale(${(booK * (1 + 0.02 * Math.sin(t * 30))).toFixed(3)}) rotate(${((1 - booK) * -14).toFixed(1)}deg)`;
      pestX += ((pestT > 0.25 ? 0 : 1) - pestX) * Math.min(1, dt * 12); pest.style.transform = `translateX(${(pestX * 30).toFixed(2)}rem) rotate(${(Math.sin(t * 26) * 5 * (pestT > 0 ? 1 : 0)).toFixed(1)}deg)`; pest.style.visibility = pestX > 0.98 ? 'hidden' : 'visible';
      shake *= Math.pow(0.03, dt); root.style.transform = shake > 0.02 ? `translate(${(Math.sin(t * 71) * shake * 1.3).toFixed(2)}rem,${(Math.sin(t * 57) * shake).toFixed(2)}rem)` : '';
    },
  };
  api.tempo('mid'); api.sign(false); return api;
}
