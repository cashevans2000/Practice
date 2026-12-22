// The big picture, on one canvas in 1920 x 1080 units.
import { f, s, o, INK, treasure } from './art.js';
import { bake, LOOK, LW, PROPS } from './places.js';
const { sin, cos, PI, max, min, abs, sqrt, pow, floor, random } = Math, lerp = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => max(a, min(b, v));
const GORE = ['#E4572E', '#FFE3AE', '#17A398', '#F2B632', '#D9486E', '#F7EBD3', '#3C78A8', '#E4572E'], PATCH = [[0.3, -0.75, '#7BB342', 0.09, 0.2], [0.55, 0.5, '#E86A92', 0.08, 0.24], [0.2, 0.55, '#5B7FDB', 0.07, 0.22], [0.62, -0.35, '#F2B632', 0.07, 0.2], [0.44, 0.02, '#FFF8EA', 0.085, 0.17], [0.38, 1.0, '#7A4A8A', 0.08, 0.2]], HOLES = [[0.33, 0.28], [0.5, -0.62], [0.24, -0.3], [0.58, 0.16], [0.42, 0.82], [0.68, -0.1]];
export function createScene(ctx, R) {
  const G = R.G, cv = ctx.h('canvas.dw-cv'), c = cv.getContext('2d'), ids = G.ids, n = ids.length; ctx.root.appendChild(cv);
  let k = 1, strips = {}, t = 0, alt = 60, seen = 60, far = 0, burn = 0, lean = 0, leanV = 0, shake = 0, cx = 900, tint = 0, flash = 0, phaseT = 0, phase = '', crash = null, freeze = 0, drop = 0;
  const gw = n <= 4 ? 178 : n <= 6 ? 156 : 130, gap = gw * 0.99, BW = n * gap + 70, RIM = 800, BOT = 930, slot = (i) => (i - (n - 1) / 2) * gap;
  const A = {}, bits = [], floats = [], ropes = [0, 0, 0, 0, 0, 0], clouds = [], drops = [], imgs = {}, quiet = ctx.calm();
  ids.forEach((id, i) => { const p = ctx.player(id); A[id] = { id, i, look: p.look, col: p.color, bot: p.bot, y: 0, v: 0, sq: 1, mood: null, mt: 0, dir: 0, dt: 0, tr: { a: 0, v: 0 }, hide: 0, ready: 0 }; });
  for (let i = 0; i < 9; i++) clouds.push({ x: random() * 2400, y: random() * 1300, z: 1.6 + random() * 3, k: random() }); for (let i = 0; i < 90; i++) drops.push([random() * 2100, random() * 1200, 0.5 + random()]);
  function resize() { const w = cv.clientWidth || 1280; cv.width = min(1920, Math.round(w * min(1.5, window.devicePixelRatio || 1))); cv.height = Math.round(cv.width * 9 / 16); k = cv.width / 1920; strips = {}; } resize();
  function img(look, mood, dir) { const key = look + mood + dir; let e = imgs[key]; if (!e) { e = imgs[key] = { ok: 0 }; const im = new Image(), px = Math.round(gw * 1.5 * max(0.7, k)), svg = ctx.gremlinSvg(look, mood, { w: px, h: Math.round(px * 130 / 120) }).split('<g class="pupil">').join(`<g class="pupil" transform="translate(${dir * 5.5} ${dir ? 0 : 1})">`); im.onload = () => { e.ok = 1; e.im = im; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); } return e.ok ? e.im : mood === 'normal' && !dir ? null : img(look, 'normal', 0); }
  ids.forEach((id) => ['normal', 'shock', 'mad', 'happy', 'sad', 'dead'].forEach((m) => { img(A[id].look, m, 0); if (m !== 'dead' && m !== 'happy') { img(A[id].look, m, 1); img(A[id].look, m, -1); } }));
  const text = (q, x, y, px, col, w) => { c.font = px + 'px "Bagel Fat One", sans-serif'; c.textAlign = 'center'; const m = w ? c.measureText(q).width : 0; if (w && m > w) c.font = px * w / m + 'px "Bagel Fat One", sans-serif'; c.fillStyle = col; c.fillText(q, x, y); };
  const puff = (x, y, m, col, v, g) => { for (let i = 0; i < m && bits.length < 170; i++) { const a = random() * 2 * PI, q = v * (0.4 + random()); bits.push({ x, y, vx: cos(a) * q, vy: sin(a) * q, r: 8 + random() * 22, life: 1, col, g: g || 0 }); } };
  const mood = (id, m, d) => { const a = A[id]; if (a) { a.mood = m; a.mt = d; } }, stare = (id, d) => ids.forEach((q) => { const a = A[q]; if (q !== id) { a.dir = Math.sign(A[id].i - a.i); a.dt = d; } });
  const say = (id, q, col) => { const a = A[id], x = cl(cx + slot(a.i), 700, 1400); label(x, q, col); };
  const label = (x, q, col) => { let y = RIM - 372; for (let i = 0; i < 5 && floats.some((e) => abs(e.y - y) < 64); i++) y -= 68; floats.push({ x, y, q, col, life: 2.2 }); };

  // ---------- the balloon ----------
  const prof = (u) => (u < 0.42 ? sqrt(max(0, 1 - pow((0.42 - u) / 0.42, 2))) : 0.17 + 0.83 * pow(max(0, cos((u - 0.42) / 0.58 * PI / 2)), 0.85));
  let sag = 0.3;
  const pt = (u, a) => { const q = sin(a), e = cos(a), rr = 392 * (1 + 0.012 * sin(t * 2)) * (1 - 0.16 * sag); return [prof(u) * q * rr + sag * 24 * sin(u * 11 + a * 4 + t * 1.5) * prof(u) + sag * 62 * (1 - u) * sin(t * 0.9), 34 + 590 * u + sag * 150 * (1 - u) * (1 - u) * (0.55 + 0.45 * e) + sag * 74 * max(0, 1 - u * 3.2) * e * e]; };
  const quad = (u, a, du, da, col) => { c.fillStyle = col; c.beginPath(); [[-1, -1], [0, -1.06], [1, -1], [1.06, 0], [1, 1], [0, 0.96], [-1, 1]].forEach(([x, y], i) => { const p = pt(u + y * du, a + x * da); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); };
  function envelope() {
    const m = GORE.length, w = PI / m;
    for (let g = 0; g < m; g++) {
      const a0 = -PI / 2 + g * w, a1 = a0 + w; c.fillStyle = GORE[g]; c.beginPath(); for (let u = 0; u <= 1.001; u += 1 / 16) { const p = pt(u, a0); u ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } for (let u = 1; u >= -0.001; u -= 1 / 16) { const p = pt(u, a1 + 0.012); c.lineTo(p[0], p[1]); } c.closePath(); c.fill();
      if (g === 1 || g === 5) { c.fillStyle = g === 1 ? '#E4572E' : '#17A398'; for (let j = 1; j < 11; j++) { const p = pt(j / 12 + 0.02, a0 + w * (j % 2 ? 0.32 : 0.7)); c.beginPath(); c.arc(p[0], p[1], 9 * prof(j / 12) + 2, 0, 7); c.fill(); } }
      if (g === 3 || g === 6) for (let j = 1; j < 9; j += 2) quad(j / 10 + 0.02, a0 + w / 2, 0.034, w / 2, g === 3 ? '#DB9A1C' : '#2F6590');
    }
    c.fillStyle = 'rgba(42,24,60,.13)'; c.beginPath(); for (let u = 0; u <= 1.001; u += 1 / 16) { const p = pt(u, 0.72 + 0.2 * sin(u * 3)); u ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } for (let u = 1; u >= 0; u -= 1 / 16) { const p = pt(u, PI / 2); c.lineTo(p[0], p[1]); } c.fill();
    PATCH.forEach((p, i) => { quad(p[0], p[1], p[3], p[4], p[2]); c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (let j = -2; j <= 2; j++) [[j / 2.4, -1], [j / 2.4, 1], [-1, j / 2.4], [1, j / 2.4]].forEach(([x, y]) => { const q1 = pt(p[0] + y * p[3] * (abs(y) === 1 ? 0.82 : 1), p[1] + x * p[4] * (abs(x) === 1 ? 0.84 : 1)), q2 = pt(p[0] + y * p[3] * (abs(y) === 1 ? 1.16 : 1), p[1] + x * p[4] * (abs(x) === 1 ? 1.16 : 1)); c.moveTo(q1[0], q1[1]); c.lineTo(q2[0], q2[1]); }); c.stroke();
      const q = pt(p[0], p[1]); c.save(); c.translate(q[0], q[1]); if (i === 4) { f(c, '#E4572E', 'M-34-20H34V-6C16-4 8 12 6 24H-6C-8 12-16-4-34-6Z'); o(c, '#FFF8EA', -14, -10, 4); o(c, '#FFF8EA', 14, -10, 4); } else if (i === 1) { s(c, '#FFF8EA', 10, 'M-26-20L26 20M26-20L-26 20'); } else if (i === 0) text('OK', 0, 14, 40, '#FFF8EA'); c.restore(); });
    if (sag > 0.25) { c.strokeStyle = `rgba(42,24,50,${min(0.4, (sag - 0.25) * 0.7)})`; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 13; i++) { const u = 0.12 + (i * 0.37 % 0.78), a = -1.3 + (i * 0.83 % 2.5), p = pt(u, a), q = pt(u + 0.07 * sag, a + 0.16), r = pt(u + 0.01, a + 0.34 * sag + 0.1); c.moveTo(p[0], p[1]); c.quadraticCurveTo(q[0], q[1], r[0], r[1]); } c.stroke(); }
    const hn = floor(sag * 7.4 - 0.9); for (let i = 0; i < min(6, hn); i++) { const [u, a] = HOLES[i], p = pt(u, a); c.save(); c.translate(p[0], p[1]); c.rotate(i * 1.3); const z = 0.7 + 0.35 * sag; c.scale(z, z); f(c, '#2A183A', 'M-44-8L-24-30L-8-18L10-40L22-18L46-20L36 6L50 22L22 22L8 40L-6 22L-34 30L-28 8Z'); c.rotate(0.3 * sin(t * 17 + i)); f(c, GORE[(i * 3) % 8], 'M20-22L74-52L64-8L46-4Z'); c.restore(); if (random() < 0.16 && phase === 'fly') bits.push({ x: cx + p[0], y: p[1], vx: (a > 0 ? 1 : -1) * 260 * random(), vy: -120 * random(), r: 12, life: 0.6, col: '#FFFFFF', g: 0 }); }
    const l = pt(1, -PI / 2), r = pt(1, PI / 2); c.fillStyle = '#7A3B2A'; c.fillRect(l[0], l[1] - 8, r[0] - l[0], 22);
  }
  function burner() {
    f(c, '#4B556E', 'M-74 724H74V738H-74Z'); f(c, '#6F7C99', 'M-30 690H30L22 726H-22Z'); f(c, '#C98A2B', 'M34 700H66V726H34ZM-66 704H-38V726H-66Z');
    const b = 0.22 + burn * 0.9, w = sin(t * 31) * 5, y = 690 - 128 * b; if (phase === 'crash' || (phase !== 'fly' && G.crashed)) return;
    [['#E4572E', 34, 1], ['#FFB02E', 23, 0.76], ['#FFF1B0', 11, 0.46]].forEach(([col, q, u]) => { q *= 0.6 + b * 0.8; c.fillStyle = col; c.beginPath(); c.moveTo(-q, 690); c.quadraticCurveTo(-q * 1.1 + w, 690 - 64 * b * u, w * 1.4, 690 - (690 - y) * u); c.quadraticCurveTo(q * 1.1 + w, 690 - 64 * b * u, q, 690); c.fill(); });
  }
  function basket() {
    const L = -BW / 2, W = BW; c.fillStyle = '#A8672F'; c.beginPath(); c.moveTo(L, RIM); c.lineTo(-L, RIM); c.lineTo(-L - 34, BOT); c.lineTo(L + 34, BOT); c.fill();
    c.strokeStyle = '#C98A4B'; c.lineWidth = 13; c.lineCap = 'butt'; c.beginPath(); for (let y = 0; y < 3; y++) for (let x = 0; x < W / 46; x++) if ((x + y) % 2 === 0) { const X = L + 14 + x * 46 + y * 4, Y = RIM + 66 + y * 24; if (X + 40 < -L - 12) { c.moveTo(X, Y); c.lineTo(X + 38, Y); } } c.stroke();
    c.save(); c.translate(L + 92, 0); f(c, '#3C78A8', `M-46 ${RIM + 50}H46V${BOT + 6}H-46Z`); f(c, '#2F6590', `M-34 ${RIM + 60}H34V${BOT - 6}H-34Z`); o(c, '#F2B632', 24, RIM + 92, 6); c.restore();
    c.save(); c.translate(-L - 104, RIM + 90); c.rotate(-0.08); f(c, '#D9DFE8', 'M-58-34H50V34H-58Z'); s(c, '#8C9BB3', 5, 'M-58-12H50M-58 12H50M-30-34V34M0-34V34M28-34V34'); c.restore(); f(c, '#C7CCD6', `M-26 ${RIM + 40}l22-6 34 84-22 6Z`);
    c.fillStyle = '#7A4420'; c.fillRect(L - 14, RIM - 6, W + 28, 52);
    ids.forEach((id) => { const a = A[id], x = slot(a.i), p = G.P[id]; c.save(); c.translate(x, RIM + 20); c.rotate((a.i % 2 ? 1 : -1) * 0.018); c.fillStyle = '#FFF3DC'; c.fillRect(-gap / 2 + 5, -23, gap - 10, 45); text(p.name, 0, 13, 37, p.on ? INK : '#A8957A', gap - 24); c.restore(); });
  }
  function gremlins() {
    const low = alt < 26 && phase === 'fly';
    ids.forEach((id) => {
      const a = A[id], p = G.P[id], x = slot(a.i), m = !p.on ? 'asleep' : a.mt > 0 ? a.mood : low ? 'shock' : /argue|vote/.test(phase) ? (floor(t * 0.4 + a.i * 0.7) % 3 ? 'mad' : 'shock') : G.crashed && phase !== 'score' ? 'sad' : phase === 'fly' && alt < 42 && a.i % 2 ? 'shock' : 'normal', im = img(a.look, m, a.dt > 0 ? a.dir : 0), jig = low && !quiet ? sin(t * 38 + a.i * 2) * 4 : sin(t * 2.2 + a.i) * 2;
      if (a.air) return; const y = RIM + 24 - a.y, h = gw * 130 / 120; if (im) { c.save(); c.translate(x + jig, y); c.rotate((a.dt > 0 ? a.dir * 0.09 : 0) + sin(t * 1.7 + a.i * 2) * 0.03); c.scale(2 - a.sq, a.sq); c.drawImage(im, -gw / 2, -h, gw, h); c.restore(); }
      c.strokeStyle = a.col; c.lineWidth = 17; c.lineCap = 'round'; c.beginPath(); const up = (m === 'shock' || m === 'happy' || m === 'mad') && a.mood !== 'dead'; [-1, 1].forEach((d) => { const X = x + d * gw * 0.42; c.moveTo(X, RIM - 14 - a.y); if (up) c.lineTo(X + d * 12 + sin(t * 24 + a.i + d) * 11, RIM - 82 - a.y + cos(t * 21 + d) * 9); else c.lineTo(X, RIM - 4); }); c.stroke();
      if (!up) { o(c, a.col, x - gw * 0.42, RIM - 6, 14, 11); o(c, a.col, x + gw * 0.42, RIM - 6, 14, 11); }
    });
  }
  function loot() {
    const kk = (n <= 4 ? 1.02 : n <= 6 ? 0.92 : 0.8), hang = G.crashed && crash && crash.t > 0.8 ? 6 : 30;
    ids.forEach((id) => { const a = A[id], p = G.P[id]; if (a.hide > t || (phase === 'pack' && phaseT < 0.7 + a.i * (n > 5 ? 0.75 : 1) - 0.25)) return; const e = phase === 'pack' ? cl((phaseT - 0.45 - a.i * (n > 5 ? 0.75 : 1)) / 0.3, 0, 1) : 1; c.save(); c.translate(slot(a.i), BOT - 6); c.rotate(a.tr.a); s(c, '#E9D3A6', 6, `M0 0V${hang + 8}`); treasure(c, p.treasure[0], 0, hang - (1 - e) * 500, kk, G.crashed ? (a.i % 2 ? 0.3 : -0.4) : 0); c.restore(); });
  }
  // ---------- the ground and the sky ----------
  const HOR = 620, yOf = (z, h) => HOR + (420 + 900 * h / 100) / z;
  function sky(L) {
    c.fillStyle = L.sky[0]; c.fillRect(0, 0, 1920, 1080); for (let i = 1; i < 4; i++) { c.fillStyle = L.sky[i]; c.beginPath(); c.moveTo(0, 1080); const y = 90 + i * 150 - (100 - seen) * 0.5; for (let x = 0; x <= 1920; x += 60) c.lineTo(x, y + sin(x / 310 + i * 2) * 26 + sin(x / 130 + i) * 8); c.lineTo(1920, 1080); c.fill(); }
    if (L.stars) { c.fillStyle = '#FFF1C2'; for (let i = 0; i < 60; i++) { const x = (i * 331) % 1920, y = (i * 197) % 520, r = 2 + (i % 3) + (sin(t * 3 + i) > 0.9 ? 2 : 0); c.fillRect(x, y, r, r); } }
    if (L.orb) { o(c, L.orb[0], L.orb[1], L.orb[2], L.orb[3]); if (L.stars) o(c, L.sky[0], L.orb[1] + 26, L.orb[2] - 14, L.orb[3] * 0.8); }
    clouds.forEach((q) => { const x = ((q.x - far * 60 / q.z) % 2500 + 2500) % 2500 - 280, y = ((q.y + (seen - 50) * 9 / q.z) % 900 + 900) % 900 - 100, z = 2.4 / q.z; c.save(); c.translate(x, y); c.scale(z, z); o(c, L.cloud, 0, 0, 120, 30); o(c, L.cloud, -34, -20, 48, 36); o(c, L.cloud, 26, -30, 58, 46); c.restore(); });
  }
  function ground(front) {
    const id = G.place.id, st = strips[id] || (strips[id] = bake(id, k * 0.9)), L = LOOK[id];
    st.forEach((q, i) => { if ((i === 6) !== front) return; const base = yOf(q.z, seen) + (L.wave > i ? sin(t * 1.6 + i) * 5 / sqrt(q.z) : 0), y = base - q.up; if (y > 1080) return; const sc = 1 + (100 - seen) * 0.0012, off = ((far * 210 / q.z + i * 370) % LW + LW) % LW;
      c.save(); c.translate(960, base); c.scale(sc, sc); for (let j = 0; j < 2; j++) { const X = -off + j * LW - 960; if (X < 1000 && X + LW > -1000) { c.drawImage(q.cv, X, -q.up, LW + 1, q.H); } q.alive.forEach((e) => { const x = X + e.x; if (x > -1200 && x < 1200) { c.save(); c.translate(x, e.y); c.scale(e.sc, e.sc); PROPS[e.n](c, t, e.txt); c.restore(); } }); }
      c.fillStyle = q.col; c.fillRect(-1000, q.amp + 4, 2000, 1200); c.restore(); });
  }
  function weather() {
    const id = G.place.id, v = quiet ? 0.4 : 1;
    if (id === 'sea') { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 4; c.beginPath(); drops.forEach((d) => { const x = ((d[0] - t * 900 * d[2] * v) % 2100 + 2100) % 2100 - 90, y = (d[1] + t * 620 * d[2] * v) % 1200 - 60; c.moveTo(x, y); c.lineTo(x + 44 * d[2], y - 30 * d[2]); }); c.stroke(); }
    else if (id === 'snow') { c.fillStyle = '#FFFFFF'; drops.forEach((d) => { const x = ((d[0] - t * 130 * d[2] + sin(t + d[1]) * 40) % 2100 + 2100) % 2100 - 90, y = ((d[1] + t * 120 * d[2] - (60 - seen) * 8 * d[2]) % 1200 + 1200) % 1200 - 60; c.beginPath(); c.arc(x, y, 3 + d[2] * 3.4, 0, 7); c.fill(); }); }
    else if (id === 'town') { for (let i = 0; i < 4; i++) { const y = 480 + i * 150 + (seen - 50) * (2 + i), x = sin(t * 0.13 + i * 2) * 260; c.fillStyle = 'rgba(190,180,230,.13)'; c.beginPath(); c.ellipse(500 + i * 340 + x, y, 860, 52, 0, 0, 7); c.fill(); } }
    else for (let i = 0; i < 5; i++) bird(((t * 90 + i * 70) % 2300) - 160, 250 + i * 34 + sin(t + i) * 20, 0.32, t * 9 + i);
  }
  function bird(x, y, z, w) { const u = sin(w) * 34; c.save(); c.translate(x, y); c.scale(z, z); c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-50, -40 - u, -120, -10 - u * 1.6); c.quadraticCurveTo(-60, -6 - u * 0.4, -8, 26); c.lineTo(8, 26); c.quadraticCurveTo(60, -6 - u * 0.4, 120, -10 - u * 1.6); c.quadraticCurveTo(50, -40 - u, 0, 0); c.fill(); if (z > 0.6) { o(c, '#fff', 0, 8, 30, 32); o(c, '#FFE066', -10, 0, 9); o(c, '#FFE066', 10, 0, 9); o(c, INK, -9, 1, 4); o(c, INK, 11, 1, 4); f(c, '#F0642F', 'M-12 12L0 40L12 12Z'); } c.restore(); }
  function gauge() {
    const X = 1792, T = 96, B = 960, H = B - T, y = (v) => B - H * v / 100; c.fillStyle = '#FFF3DC'; c.fillRect(X - 44, T - 34, 112, H + 74);
    [[0, 25, '#E4572E'], [25, 55, '#F2B632'], [55, 100, '#7BB342']].forEach(([a, b, col]) => { c.fillStyle = col; c.fillRect(X - 30, y(b), 50, y(a) - y(b)); }); c.fillStyle = INK; for (let i = 0; i <= 20; i++) c.fillRect(X + 24, y(i * 5) - 2, i % 5 ? 18 : 34, i % 5 ? 4 : 7);
    c.save(); c.translate(X + 12, B + 24); c.fillStyle = '#5B3A20'; c.fillRect(-72, -20, 144, 60); text('Ground', 0, 22, 36, '#FFF3DC'); c.restore();
    const my = y(alt), b = alt < 25 ? 1 + 0.1 * sin(t * 14) : 1; c.save(); c.translate(X - 8, my); c.scale(b, b); f(c, INK, 'M-34 0L-64-20V20Z'); c.translate(-104, 0); f(c, '#A8672F', 'M-18 30H18L13 52H-13Z'); s(c, INK, 3, 'M-20 12L-14 30M20 12L14 30'); o(c, '#E4572E', 0, -16, 44, 42); f(c, '#FFE3AE', 'M-14-56C-24-30-22 0-8 25H8C22 0 24-30 14-56Z'); if (alt < 25) { o(c, '#fff', -10, -22, 8); o(c, '#fff', 12, -22, 8); o(c, INK, -10, -20, 4); o(c, INK, 12, -20, 4); } c.restore();
  }
  // ---------- everything, once a frame ----------
  let low2 = 0; const balloonY = () => (1 - seen / 100) * 34 - 18 + sin(t * 1.3) * (G.crashed ? 0 : 9) + drop + low2;
  function tick(dt) {
    const want = cl(G.alt, 0, 100); alt += (want - alt) * min(1, dt * 3.4); seen += (want - seen) * min(1, dt * 1.7); sag += (cl(1 - alt / 78, 0.02, 1) - sag) * min(1, dt * 2); burn = max(0, burn - dt * 1.1); shake = max(0, shake - dt * 2.4); flash = max(0, flash - dt * 2.6);
    const tx = phase === 'brief' ? (n > 5 ? 1330 : 1370) : phase === 'fly' || phase === 'land' || phase === 'crash' ? 880 : 960; cx += (tx - cx) * min(1, dt * 3.2);
    leanV += (-lean * 26 - leanV * 3.2) * dt; lean = cl(lean + leanV * dt, -0.15, 0.15);
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt * 1.3; if (b.life <= 0) { bits.splice(i, 1); continue; } b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    for (let i = floats.length - 1; i >= 0; i--) { const q = floats[i]; q.life -= dt; if (q.life <= 0) floats.splice(i, 1); else q.y -= dt * 22; }
    evT = G.ev ? evT + dt : 0; low2 += ((phase === 'argue' ? 62 : 0) - low2) * min(1, dt * 4);
  }
  function draw() {
    const L = LOOK[G.place.id], amp = quiet ? shake * 6 : shake * 26; c.setTransform(k, 0, 0, k, 0, 0); c.save(); c.translate(sin(t * 71) * amp, cos(t * 63) * amp);
    const zoom = crash && phase === 'crash' ? 1 + 0.16 * min(1, crash.t / 1.4) * max(0, 1 - (crash.t - 5) / 2) : 1; if (zoom !== 1) { c.translate(880, 900); c.scale(zoom, zoom); c.translate(-880, -900); }
    sky(L); ground(false); ground(true); const by = balloonY(), rot = lean + sin(t * 0.8) * 0.012 + (G.crashed ? 0.05 : 0); 
    c.save(); c.translate(cx, by); c.translate(0, 700); c.rotate(rot); c.translate(0, -700);
    const fall = crash ? cl((crash.t - 1) / 2.6, 0, 1) : 0, e = fall * fall * (3 - 2 * fall); c.save(); if (e) { c.translate(e * 60, 640 + e * 190); c.scale(1 + 0.12 * e, 1 - 0.56 * e); c.rotate(e * 1.32); c.translate(0, -640); sag = max(sag, e); } envelope(); c.restore();
    if (e < 0.5) { c.strokeStyle = '#6B4A35'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = -62 + i * 25, b = (-BW / 2 + 14) + i * (BW - 28) / 5; if (ropes[i] > 0) { const w = sin(t * 9 + i) * 22; c.moveTo(a, 636); c.quadraticCurveTo(a + w, 664, a + w * 1.6, 700); c.moveTo(b, RIM); c.quadraticCurveTo(b + w, RIM - 40, b - w, RIM - 68); } else { c.moveTo(a, 636); c.lineTo(b, RIM); } } c.stroke(); }
    c.save(); if (e) { c.translate(e * 40, e * 104); c.rotate(e * 0.5 * (1 - e) * 4); } burner(); c.restore(); gremlins(); basket(); loot(); c.restore();
    if (crash) thrown(by); weather();
    for (let i = 0; i < bits.length; i++) { const b = bits[i]; c.globalAlpha = min(1, b.life * 1.6); c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r * (1.3 - b.life * 0.5), 0, 7); c.fill(); } c.globalAlpha = 1;
    event(); c.restore();
    if (alt < 24 && phase === 'fly') { c.fillStyle = `rgba(228,60,40,${(0.5 + 0.5 * sin(t * 7)) * 0.75 * (1 - alt / 24)})`; c.beginPath(); c.rect(0, 0, 1920, 1080); c.moveTo(50, 40); c.quadraticCurveTo(14, 540, 50, 1040); c.quadraticCurveTo(960, 1070, 1870, 1040); c.quadraticCurveTo(1906, 540, 1870, 40); c.quadraticCurveTo(960, 10, 50, 40); c.fill('evenodd'); }
    if (phase === 'fly' || phase === 'land' || phase === 'crash') gauge();
    if (ctx.players.some((p) => !p.bot) && phase === 'fly') ids.forEach((id) => { const p = G.P[id], q = p.ord; if (!p.bot || !q || !q.said || q.left < 0 || G.ev) return; const a = A[id], x = cx + slot(a.i), y = RIM - 236 - (a.i % 2) * 74, w = 330; bubble(cl(x, 190, 1500), y, w, q.words, x); });
    for (let i = 0; i < floats.length; i++) { const q = floats[i]; c.globalAlpha = min(1, q.life * 2); c.font = '46px "Bagel Fat One", sans-serif'; const w = c.measureText(q.q).width + 44; c.fillStyle = q.col; c.save(); c.translate(q.x, q.y); c.rotate(-0.03); c.fillRect(-w / 2, -44, w, 62); text(q.q, 0, 2, 46, '#FFFFFF'); c.restore(); } c.globalAlpha = 1;
    if (phase === 'verdict') votes(by); if (phase === 'truth') spot(by); if (flash > 0) { c.fillStyle = `rgba(255,255,255,${min(quiet ? 0.3 : 0.9, flash)})`; c.fillRect(0, 0, 1920, 1080); }
    return { low: 1 - alt / 100, burn };
  }
  function bubble(x, y, w, q, px) { c.fillStyle = '#FFF3DC'; c.beginPath(); c.moveTo(x - w / 2 + 22, y - 34); c.lineTo(x + w / 2 - 22, y - 34); c.quadraticCurveTo(x + w / 2, y - 34, x + w / 2, y - 2); c.quadraticCurveTo(x + w / 2, y + 30, x + w / 2 - 22, y + 30); c.lineTo(px + 16, y + 30); c.lineTo(px, y + 58); c.lineTo(px - 16, y + 30); c.lineTo(x - w / 2 + 22, y + 30); c.quadraticCurveTo(x - w / 2, y + 30, x - w / 2, y - 2); c.quadraticCurveTo(x - w / 2, y - 34, x - w / 2 + 22, y - 34); c.fill(); text(q, x, y + 11, 36, INK, w - 26); }
  function thrown(by) { // the crash: everybody leaves the basket, then crawls back
    ids.forEach((id) => { const a = A[id]; if (!a.air) return; const p = a.air, im = img(a.look, p.t > 1 ? 'dead' : 'shock', 0), h = gw * 130 / 120; if (im) { c.save(); c.translate(cx + p.x, p.y + by - 40); c.rotate(p.r); c.drawImage(im, -gw / 2, -h / 2, gw, h); c.restore(); } });
  }
  let evT = 0; function event() {
    const e = G.ev; if (!e) return;
    if (e.k === 'gulls') for (let i = 0; i < 11; i++) { const a = t * (1.5 + (i % 3) * 0.3) + i * 0.57 * PI, g = max(0, 1 - evT) * 1500; bird(cx + cos(a) * (430 + (i % 4) * 90) + g, 600 + sin(a * 1.3 + i) * 260, 0.9 + (i % 3) * 0.22, t * 17 + i); }
    else if (e.k === 'zap') { c.fillStyle = 'rgba(30,18,70,.45)'; c.fillRect(-60, -60, 2040, 1200); if (e.t > e.warn && floor(t * 5) % 3 === 0) { c.strokeStyle = '#FFF1B0'; c.lineWidth = 15; c.lineJoin = 'miter'; c.beginPath(); let x = 200 + (floor(t * 1.7) * 731) % 1500, y = -20; c.moveTo(x, y); for (let i = 0; i < 6; i++) { x += ((i * 97 + floor(t * 5) * 53) % 170) - 85; y += 125; c.lineTo(x, y); } c.stroke(); } }
    else if (e.k === 'leak') { const p = pt(0.5, -0.3), x = cx + p[0], y = p[1] + balloonY(); c.save(); c.translate(x, y); f(c, '#2A183A', 'M-70-12L-38-48L-12-28L16-64L36-28L74-32L58 10L80 36L36 36L12 64L-10 36L-54 48L-44 12Z'); c.restore(); for (let i = 0; i < 4; i++) if (bits.length < 160) bits.push({ x, y, vx: -900 * random() - 200, vy: (random() - 0.6) * 420, r: 26, life: 0.9, col: '#FFFFFF', g: 0 }); }
    else { const L = ids.filter((id) => G.P[id].on), q = L.reduce((x, id) => x + (e.p[id] || 0), 0) / max(1, L.length); for (let i = 0; i < 15; i++) { const z = cl((evT - i * 0.05) * 6, 0, 1) * (i / 15 < 1 - q ? 1 : 0); if (!z) continue; const x = 130 + (i * 397) % 1500, y = 330 + (i * 271) % 560; c.save(); c.translate(x, y); c.scale(z, z); o(c, '#FFD75E', 0, 0, 122, 96); o(c, '#FFD75E', -90, 50, 50, 40); o(c, '#FFD75E', 80, 60, 40, 60); o(c, '#FFE68F', -34, -34, 34, 20); c.restore(); } }
    ids.forEach((id) => { if (e.k !== 'zap' && e.ok[id]) { const a = A[id]; if (a.mood !== 'happy' || a.mt < 0.2) mood(id, 'happy', 0.5); } else if (e.k !== 'zap') mood(id, 'shock', 0.2); else mood(id, e.bad[id] ? 'dead' : 'sad', 0.3); });
  }
  const small = (id, x, y, z) => { const im = img(A[id].look, 'mad', 0); if (im) c.drawImage(im, x - z / 2, y - z * 0.54, z, z * 1.083); };
  function votes(by) {
    const r = G.result; if (!r) return; const x0 = cx + BW / 2 + 150, any = r.votes.some((v) => v.v === 'none'), h = {}; if (any) { c.save(); c.translate(x0, RIM + by); f(c, '#7A4A2A', 'M-9 0H9V250H-9Z'); f(c, '#FFF3DC', 'M-112-36H112V44H-112Z'); text('Nobody', 0, 22, 50, INK); c.restore(); }
    r.votes.forEach((v, i) => { const q = cl((phaseT - 0.6 - i * 0.45) / 0.35, 0, 1), m = h[v.v] || 0; h[v.v] = m + 1; if (!q) return; const x = v.v === 'none' ? x0 : cx + slot(A[v.v].i), y = (v.v === 'none' ? RIM - 90 : RIM - 245) + by - m * 84; o(c, '#1F4F6E', x, y - (1 - q) * 700, 44); small(v.id, x, y - (1 - q) * 700, 66); if (q >= 1 && !v.hit) { v.hit = 1; ctx.sfx('pop'); if (v.v !== 'none') { A[v.v].sq = 0.8; mood(v.v, 'sad', 30); } } });
    const at = 1.6 + r.votes.length * 0.45, z = phaseT - at; r.out.forEach((id, i) => { if (z < 0) return; const a = A[id]; a.hide = t + 1; if (z > 3) return; const u = z / 2.6, x = cx + slot(a.i) + (A[id].i < n / 2 ? -1 : 1) * u * 330, y = 960 - sin(min(1, u * 1.1) * PI) * 620 + max(0, u - 0.62) * 1700, T = r.lost[id]; treasure(c, T[0], x, y - 60, 1 + sin(min(1, u) * PI) * 2.1, u * 7); });
  }
  let spin = 0; function spot(by) {
    const r = G.result, z = phaseT, S0 = r.sinker; if (z > 3.3 && !S0) return; const seq = min(z, 3.1), hop = floor(pow(seq / 3.1, 0.62) * (n * 2 + 5)), who = z > 3.1 && S0 ? A[S0].i : hop % n; if (hop !== spin && z < 3.1) { spin = hop; ctx.sfx('tick'); }
    const x = cx + slot(who), rad = z > 3.1 ? gw * (0.62 + 0.3 * min(1, (z - 3.1) * 5)) : gw * 0.62; c.fillStyle = 'rgba(18,12,34,.84)'; c.beginPath(); c.rect(0, 0, 1920, 1080); c.moveTo(x + rad, 720); c.arc(x, RIM - 60 + by, rad, 0, 7, true); c.fill('evenodd');
  }
  function sim(dt) {
    t += dt; phaseT += dt; tick(dt); const on = phase === 'fly' ? (G.going ? 1 : 0.5) : phase === 'crash' ? 0.1 : 0.4; far += dt * on * (G.crashed ? 0 : 1);
    for (let i = 0; i < 6; i++) ropes[i] = max(0, ropes[i] - dt);
    ids.forEach((id) => { const a = A[id]; a.mt -= dt; a.dt -= dt; if (a.y > 0 || a.v > 0) { a.v -= 1500 * dt; a.y += a.v * dt; if (a.y <= 0) { a.y = 0; a.v = 0; a.sq = 0.78; } } a.sq += (1 - a.sq) * min(1, dt * 9); a.tr.v += (-(a.tr.a + lean) * 30 - a.tr.v * 1.4 + sin(t * 1.9 + a.i * 2) * 0.5) * dt; a.tr.a += a.tr.v * dt;
      if (a.air) { const p = a.air; p.t += dt; p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; if (p.y > 940) { p.y = 940; if (p.vy > 150) { puff(cx + p.x, 1010, 5, '#D8C3A0', 160); p.vy *= -0.42; p.vx *= 0.6; p.w *= 0.5; } else { p.vy = 0; p.vx = 0; p.w = 0; } } if (crash && crash.t > 5.2 + a.i * 0.12) { a.air = null; a.y = 1; a.v = 320; mood(id, 'dead', 5); ctx.sfx('boing'); } } });
    if (crash) { crash.t += dt * (crash.t > 0.7 && crash.t < 1.3 ? 0.35 : 1); drop = min(1, crash.t / 0.9) * 46; if (!crash.hit && crash.t > 0.9) { crash.hit = 1; shake = 1.5; flash = 0.7; api.on.hit(); puff(cx, 1000, 60, '#D8C3A0', 800, 300); puff(cx, 1000, 30, '#FFF3DC', 500, 300); ids.forEach((id) => { const a = A[id]; a.air = { x: slot(a.i), y: RIM - 80, vx: slot(a.i) * 0.5 + (random() - 0.5) * 260, vy: -700 - random() * 330, r: 0, w: (random() - 0.5) * 13, t: 0 }; a.tr.v = (random() - 0.5) * 20; }); } }
  }
  const api = {
    sim, draw, resize, slot: (id) => (cx + slot(A[id].i)) / 20, on: { hit() {} },
    phase(p) { phase = p; phaseT = 0; if (p !== 'fly') floats.length = 0; if (p === 'brief') { crash = null; drop = 0; alt = seen = G.alt; for (let i = 0; i < 6; i++) ropes[i] = 0; ids.forEach((id) => { A[id].air = null; A[id].mt = 0; A[id].hide = 0; }); } if (p === 'crash') crash = { t: 0 }; if (p === 'land') { ids.forEach((id) => { mood(id, 'happy', 3.6); A[id].v = 380 + random() * 200; A[id].y = 1; }); burn = 1; } if (p === 'argue') ids.forEach((id) => mood(id, 'mad', 0.1)); if (p === 'truth' || p === 'score') ids.forEach((id) => { if (p === 'score' || A[id].mt > 9) A[id].mt = 0; }); },
    good(id) { const a = A[id]; burn = min(1.3, burn + 0.85); a.v = 330; a.y = max(a.y, 1); mood(id, 'happy', 0.9); for (let i = 0; i < 5; i++) puff(cx + (random() - 0.5) * BW, 940, 1, '#FFFFFF', 60, -300); },
    miss(id, q) { mood(id, 'sad', 1.8); stare(id, 1.8); ids.forEach((x) => { if (x !== id) mood(x, 'mad', 1.6); }); leanV += (A[id].i < n / 2 ? -1 : 1) * 0.5; shake = max(shake, 0.35); say(id, q, '#C8402A'); },
    boom(q) { shake = 0.7; leanV += 0.8 * (random() < 0.5 ? -1 : 1); puff(cx, 690, 22, '#4B4558', 420, -200); ids.forEach((id) => mood(id, 'shock', 1.4)); label(cx, q, '#5B3A70'); },
    rope() { const i = floor(random() * 6); ropes[i] = 11; leanV += (i < 3 ? -1 : 1) * 1.7; shake = 0.55; ids.forEach((id) => { mood(id, 'shock', 1.5); A[id].v = 260; A[id].y = 1; }); label(cx, 'A rope snapped', '#C8402A'); },
    fails(list) { list.forEach((id) => mood(id, 'sad', 3)); ids.forEach((id) => { if (list.indexOf(id) < 0) { mood(id, list.length ? 'mad' : 'happy', 2.4); if (list.length) { A[id].dir = Math.sign(A[list[0]].i - A[id].i); A[id].dt = 2.4; } } }); if (list.length) shake = 0.6; else burn = 1.2; },
    flash(v) { flash = v; }, mood, stare, hop(id) { A[id].v = 360; A[id].y = 1; }, look: (i, d) => { const q = ids[i]; if (q) stare(q, d); }, moods: (m, d) => ids.forEach((id) => mood(id, m, d)),
  };
  return api;
}
