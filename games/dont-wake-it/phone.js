import './phone.css';
import { mind } from './wake.js';
import { baby, mixc } from './monster.js';
import * as Z from './sound.js';

const TEMPO = { slow: 'Creep', mid: 'Walk', fast: 'Move it', still: 'Freeze' };
const HECK = ['Rooster', 'Crying baby', 'Fake freeze'], COOL = 8000;
const sky = (w) => (w < 0.35 ? mixc('#1E2A5A', '#54398C', w / 0.35) : w < 0.7 ? mixc('#54398C', '#B4530F', (w - 0.35) / 0.35) : mixc('#B4530F', '#DB2230', (w - 0.7) / 0.3));

export default function start(ctx) {
  const { h, put, root, press, clamp, motion, send } = ctx, m = mind(), clock = () => Date.now() / 1000, t0 = clock();
  let s = {}, B = null, epoch = null, awakeAt = 0, last = clock(), lastRead = -9, up = null, tilt = 0, raf = 0, sentAt = 0, sent = '', bg = '', prevB = 0, rising = false, grunted = false, screamAt = 0, cmd = 0, coolTo = 0, foot = '', holding = false, dead = false, asked = 0;
  const F = { on: false, x: 0, y: 0, lx: 0, ly: 0, v: 0, off: 9, a: 0, tx: 0, ty: 0, bx: 0, by: 0 };
  root.classList.add('dwp');
  const word = h('div.dwp-word'), sub = h('div.dwp-sub'), pill = h('div.dwp-pill'), body = h('div.dwp-body'), ring = h('div.dwp-ring', h('span', 'Thumb here')), stage = h('div.dwp-stage', body, ring), bottom = h('div.dwp-foot'), card = h('div.dwp-card.hide');
  [stage, word, sub, pill, bottom, card].forEach((e) => root.appendChild(e));

  // ---------- sensors ----------
  const off = motion.watch((r) => {
    const t = clock(), dt = clamp(t - lastRead, 0.004, 0.1); lastRead = t; m.feel(r.shake, dt);
    if (up) { const d = clamp(up[0] * r.up[0] + up[1] * r.up[1] + up[2] * r.up[2], -1, 1); tilt += (Math.acos(d) / dt - tilt) * Math.min(1, dt * 5); } up = r.up;
  });
  /** Real readings in the last 2 seconds. A phone that said it has sensors gets 2 seconds to prove it. */
  const sensor = () => clock() - lastRead < 2 || (ctx.hasMotion && lastRead < 0 && clock() - t0 < 2);
  const ask = () => { if (motion.alive || clock() - asked < 5) return; asked = clock(); motion.ask(); };
  if (ctx.hasMotion) ask(); // after a reload: Android just works, an iPhone wants a tap (below)
  root.addEventListener('touchend', ask); root.addEventListener('click', ask);
  const at = (p) => { F.x = p.x * p.w; F.y = p.y * p.h; };
  const unpress = press(stage, { down(p) { at(p); F.lx = F.x; F.ly = F.y; F.on = true; }, move: at, up() { F.on = false; F.off = 0; } });
  const hide = () => send({ hid: document.hidden ? 1 : 0 }); document.addEventListener('visibilitychange', hide);
  /** No sensor: the belly wanders, the thumb follows. Being off it or jerky counts as movement. */
  function thumb(dt, W, H) {
    const T = s.T, live = s.st === 'live' || s.st === 'prac', sp = !live || T === 'still' ? 0 : T === 'slow' ? 0.55 : T === 'fast' ? 1.5 : 0.95; F.a += dt * sp;
    F.tx = W * (0.5 + 0.2 * Math.sin(F.a * 0.9) + 0.05 * Math.sin(F.a * 2.3)); F.ty = H * (0.5 + 0.13 * Math.sin(F.a * 0.63 + 1) + 0.03 * Math.sin(F.a * 1.9));
    const v = Math.sqrt((F.x - F.lx) * (F.x - F.lx) + (F.y - F.ly) * (F.y - F.ly)) / dt; F.lx = F.x; F.ly = F.y; F.v += ((F.on ? v : 0) - F.v) * Math.min(1, dt * 9); F.off = F.on ? 0 : F.off + dt;
    const d = Math.sqrt((F.x - F.bx) * (F.x - F.bx) + (F.y - F.by) * (F.y - F.by)) / 66; F.good = F.on && d < 1.1;
    const j = m.jolt; m.feel(F.on ? 0.4 + 1.25 * Math.min(4, d * d) + Math.max(0, F.v - 320) / 140 : F.off < 0.7 ? 0.5 : 5.5, dt); m.jolt = j;
  }

  // ---------- the bottom of the screen ----------
  const say = (...t) => put(bottom, t.map((x, i) => h(i ? 'p' : 'h2', x)));
  function footer() {
    const thumbs = !sensor(), key = [s.p, s.st, s.x, thumbs, s.ms && s.ms.i, s.cl && s.cl.i, s.hk, s.pts, s.tm && s.tm.n.join()].join('|'); if (key === foot) return; foot = key; root.classList.toggle('is-thumb', thumbs); holding = false; card.classList.add('hide');
    bottom.className = 'dwp-foot'; const name = s.b ? s.b.n : '';
    if (s.cl && s.st === 'live') { bottom.classList.add('tall'); const b = h('button.btn.dwp-me', { type: 'button' }, 'That was me'); press(b, { down() { send({ me: 1 }); b.textContent = 'Shameless'; b.disabled = true; ctx.sfx('submit'); ctx.buzz(20); } }); put(bottom, h('h2', `${s.cl.n} woke up. Was that you?`), b); return; }
    if (s.st === 'out') {
      if (!s.hk) { say(`${name} is awake.`, 'So is everyone.'); return; }
      bottom.classList.add('tall'); put(bottom, h('h2', s.r === 1 ? 'Ruin it for them. Back in 8.' : 'Ruin it for the rest'), HECK.map((t, i) => { const fill = h('i'), b = h('button.dwp-heck.c' + i, { type: 'button' }, fill, h('span', t)); press(b, { down() { if (Date.now() < coolTo) return; coolTo = Date.now() + COOL; send({ heck: i }); ctx.sfx('submit'); ctx.buzz(20); } }); return b; })); return;
    }
    if (s.st === 'rock') { say('Rock it. Slow and smooth.', thumbs ? 'Drag your thumb slowly, side to side.' : 'Like a real baby. Not like a drink.'); return; }
    if (s.st === 'prac') { say(s.x === 'still' ? 'Hold still' : thumbs ? 'Follow its belly' : 'Now walk, gently', thumbs ? 'No motion sensor here, so keep your thumb on its belly.' : 'Watch it stir if you go too fast.'); return; }
    if (s.st === 'live') {
      if (s.ms) {
        bottom.classList.add('mid'); const b = h('button.btn', { type: 'button' }, 'Hold to see your mission'), e = h('button.dwp-small', { type: 'button' }, 'Whisper it'), k = h('button.dwp-small', { type: 'button' }, 'Another one');
        press(b, { down() { holding = true; put(card, h('small', 'Secret mission'), h('h2', s.ms ? s.ms.t : ''), h('p', 'No touching their phone. No shoving.')); card.classList.remove('hide'); }, up() { holding = false; card.classList.add('hide'); } });
        press(e, { down() { if (s.ms) ctx.say(s.ms.t); e.textContent = 'To your ear'; } }); press(k, { down() { send({ skip: 1 }); k.textContent = 'Fine'; } });
        put(bottom, b, h('div.dwp-two', e, k)); return;
      }
      if (thumbs) say('Thumb on the belly', 'Follow it smoothly. Do not let go.'); else if (s.tm && s.tm.n.length) say(`Stay hooked to ${s.tm.n.join(' and ')}`); else put(bottom); return;
    }
    if (s.p === 'meet') { say(`This is ${name}.`, thumbs ? 'It lives in your phone. This phone has no motion sensor, so you will keep a thumb on its belly.' : 'It lives in your phone now. Turn your sound up, it snores.'); return; }
    if (s.p === 'prac' || s.st === 'gone') { say(`${name} missed you.`); return; }
    say(s.x || 'Relax. It is safe for now.', s.pts ? `You have ${s.pts} points.` : 'Watch the TV.');
  }

  // ---------- every frame ----------
  function frame() {
    if (dead) return; raf = requestAnimationFrame(frame); const t = clock(), dt = clamp(t - last, 0.001, 0.1); last = t; if (!B) return;
    const W = stage.clientWidth || 375, H = stage.clientHeight || 600, sens = sensor(), live = s.st === 'live', out = s.st === 'out', rock = s.st === 'rock', wild = out || rock || (live && awakeAt);
    if (!sens) thumb(dt, W, H); else { F.tx += (W * 0.5 - F.tx) * 0.2; F.ty += (H * 0.47 - F.ty) * 0.2; }
    let woke = false;
    if (rock) { if (sens) m.sway(dt, tilt); else m.rock = clamp(m.rock + (F.on && F.v > 45 && F.v < 650 ? dt / 2.4 : F.v >= 650 ? -dt * 0.5 : -dt * 0.08), 0, 1); }
    else if (live || s.st === 'prac') { if (!awakeAt) woke = m.tick(dt, live, sens); if (!live) { m.w = Math.min(m.w, 0.9); woke = false; } } else m.w = Math.max(0, m.w - dt);
    if (woke) { awakeAt = t; send({ woke: 1, e: epoch, j: Math.round(m.jolt * 10) / 10 }); ctx.buzz([80, 60, 200]); }
    else if (live && awakeAt && t - awakeAt > 2.5) { awakeAt = t; send({ woke: 1, e: epoch }); } // the TV did not hear it: say it again
    if ((live && !awakeAt) || s.st === 'prac' || rock) {
      const d = { w: Math.round(m.w * 50) / 50, e: epoch, j: Math.round(m.jolt * 10) / 10, a: m.time > 3 ? Math.round(m.sum / m.time * 100) / 100 : 0 }; if (rock) d.k = Math.round(m.rock * 50) / 50;
      const key = d.w + '|' + (d.k || 0); if (t - sentAt > 1 || (key !== sent && t - sentAt > 0.1)) { sentAt = t; sent = key; send(d); }
    }
    // the creature
    const w = wild ? 1 : m.w, b = B.set(w, wild && !(rock && m.rock > 0.75), t - t0 + 1), small = out && t - awakeAt > 2.6, tall = bottom.offsetHeight, room = H - 74 - tall, free = sens || out || (s.st === 'rest' || s.p === 'meet'), size = Math.min(W * (free ? 1.12 : 0.84), room * 0.93) * (small ? 0.92 : 1);
    const cy = free ? 74 + room / 2 : clamp(74 + room / 2 + (F.ty - H / 2), 74 + size * 0.5, Math.max(74 + size * 0.5, 74 + room - size * 0.47)), cx = free ? W / 2 : clamp(F.tx, size * 0.44, W - size * 0.44), sway = rock ? Math.sin(t * 2.6) * 14 : 0; F.bx = cx; F.by = cy + size * 0.18;
    body.style.width = body.style.height = size.toFixed(0) + 'px'; body.style.transform = `translate(${(cx - size / 2 + sway).toFixed(1)}px,${(cy - size * 0.5).toFixed(1)}px) rotate(${(sway * 0.6).toFixed(1)}deg)`;
    ring.style.transform = `translate(${(F.bx - 52).toFixed(1)}px,${(F.by - 52).toFixed(1)}px)`; ring.classList.toggle('ok', !!F.good); ring.classList.toggle('hide', sens || out || s.st === 'rest' || s.p === 'meet' && s.st !== 'prac');
    // color of the whole screen, for people looking from odd angles
    const flick = wild && !ctx.calm() && (rock || t - awakeAt < 3) && Math.sin(t * 15) > 0, c = out && small ? '#5E1326' : wild ? (rock && m.rock > 0.75 ? '#54398C' : flick ? '#FF7A1F' : '#DB2230') : s.T === 'still' && live ? '#07060F' : sky(Math.round(m.w * 25) / 25); if (c !== bg) { bg = c; ctx.background(c); }
    const txt = wild ? (rock ? ['Rock it', 'Slower', 'It likes that', 'Almost'][m.level() > 4.4 && sens ? 1 : m.rock > 0.7 ? 3 : m.rock > 0.15 ? 2 : 0] : 'It is awake') : s.T === 'still' && live ? 'Freeze' : m.lonely && live ? 'Pick me up' : live || s.st === 'prac' ? (m.w < 0.2 ? 'Fast asleep' : m.w < 0.42 ? 'Stirring' : m.w < 0.72 ? 'One eye open' : 'Nearly awake') : 'Shhh'; if (word.textContent !== txt) word.textContent = txt;
    if (out && s.hk) { const k = clamp((coolTo - Date.now()) / COOL, 0, 1), f = bottom.querySelectorAll('.dwp-heck i'); for (let i = 0; i < f.length; i++) f[i].style.transform = `scaleX(${k.toFixed(3)})`; }
    noise(t, b, w, wild, rock); footer();
  }
  function noise(t, b, w, wild, rock) {
    const a = ctx.audioOut(), f = (s.b && s.b.f) || 130; if (!a) return; const T = a.ctx.currentTime + 0.01, per = 3 / (B.breath * (1 + w * 1.4));
    if (wild) { if (!screamAt || (rock && t - screamAt > 2.4)) { screamAt = t; Z.scream(a.ctx, a.out, T, rock && m.rock > 0.4 ? 0.3 : 0.9, f * 1.7); } return; } screamAt = 0;
    const now = b > prevB; prevB = b; if (now !== rising) { rising = now; const v = s.st === 'live' || s.p === 'meet' || s.st === 'prac' ? 0.8 : 0.35; if (now) Z.snoreIn(a.ctx, a.out, T, v, f, per * 0.42); else Z.snoreOut(a.ctx, a.out, T, v, f, per * 0.4, w < 0.5); }
    if (w > 0.5 && !grunted) { grunted = true; Z.grunt(a.ctx, a.out, T, 0.8, f); } else if (w < 0.3) grunted = false;
  }
  raf = requestAnimationFrame(frame);

  return {
    ui(n) {
      const old = s; s = n; if (!n.b) return;
      if (!B || B.name !== n.b.n) { B = baby(n.b.d); B.name = n.b.n; put(body, B.el); }
      if (n.st === 'prac' && old.st !== 'prac') { m.lim = n.L; m.fresh(); if (sensor()) m.practice(); }
      if (old.st === 'prac' && n.st !== 'prac') { if (sensor() && m.cal) m.learn(); m.cal = null; }
      if (n.L) m.lim = n.L;
      if (n.e !== epoch) { epoch = n.e; m.fresh(); if (old.st === 'rock' && n.st === 'live') m.w = 0.3; awakeAt = 0; cmd = n.c; }
      if (n.st === 'out' && !awakeAt) awakeAt = clock();
      if (n.st === 'rock' && old.st !== 'rock') m.rock = 0;
      if (n.c !== cmd) { // a new command. Did you even move for the last one?
        if (old.mv && n.st === 'live' && old.st === 'live' && sensor() && m.moved < 0.15 && !awakeAt) { m.w = Math.min(0.92, m.w + 0.3); send({ lazy: 1 }); }
        cmd = n.c; m.moved = 0;
      }
      if (n.T !== old.T && n.st === 'live') ctx.buzz(n.T === 'still' ? 60 : 25);
      sub.textContent = n.b.n; pill.textContent = TEMPO[n.T] || ''; pill.className = 'dwp-pill t-' + n.T + (n.st === 'live' ? '' : ' hide'); footer();
    },
    fx() {},
    destroy() { dead = true; cancelAnimationFrame(raf); off(); unpress(); document.removeEventListener('visibilitychange', hide); },
  };
}
