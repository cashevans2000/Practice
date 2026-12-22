// Cart Wars physics. Pure numbers, no DOM: x is right, z is toward the couch, heading h points along (cos h, sin h).
export const T = 1.6; // one roof tile
const VMAX = 7.4, WMAX = 2.9, R = 0.95, OFF = 0.6, LEN = 65;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v), k = (r, dt) => 1 - Math.exp(-r * dt);
export const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

/** carts: [{pids: [left, right]}] (the same id twice for someone alone). say(name, data) gets every event. lead() -> index of the leading cart. */
export function makeWorld({ carts, round, say, lead, rnd = Math.random, length = LEN }) {
  const n = carts.length, nx = n > 3 ? 15 : n > 2 ? 14 : 12, nz = n > 3 ? 9 : n > 2 ? 8 : 7;
  const w = { round, nx, nz, t: 0, left: length, length, ring: 0, over: false, tiles: [], walls: [], vents: [], hens: [], rain: [], goose: null, beltK: 1, carts: [] };
  const ice = round === 1, belts = round === 2, between = (a, b) => a + rnd() * (b - a);
  const cx = (i) => (i - (nx - 1) / 2) * T, cz = (j) => (j - (nz - 1) / 2) * T;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) w.tiles.push({ i, j, x: cx(i), z: cz(j), s: 0, t: 0, ring: Math.min(i, j, nx - 1 - i, nz - 1 - j) });
  const tile = (x, z) => { const i = Math.floor(x / T + nx / 2), j = Math.floor(z / T + nz / 2); return i < 0 || j < 0 || i >= nx || j >= nz ? null : w.tiles[j * nx + i]; };
  const solid = (x, z) => { const t = tile(x, z); return !!t && t.s < 2; };
  w.solid = solid;
  w.half = () => ({ x: (nx / 2 - w.ring) * T, z: (nz / 2 - w.ring) * T });
  // belts: every band of rows runs its own way
  const band = []; for (let j = 0; j < nz; j++) band.push(nz === 7 ? [1, 1, -1, -1, -1, 1, 1][j] : nz === 8 ? [1, 1, -1, -1, 1, 1, -1, -1][j] : [1, 1, -1, -1, 0, 1, 1, -1, -1][j]);
  w.belt = (z) => { const j = Math.floor(z / T + nz / 2); return belts && j >= 0 && j < nz ? band[j] * 1.3 * w.beltK : 0; };
  w.band = band;
  if (round === 0) {
    const mid = (nx - 1) / 2, add = (x, z, side) => w.walls.push({ x, z, side, dead: false });
    for (let i = 0; i < nx; i++) { const d = Math.abs(i - mid); if (d > nx * 0.36 || d < 1.6) { add(cx(i), cz(0) - T / 2, 'n'); if (d > nx * 0.36) add(cx(i), cz(nz - 1) + T / 2, 's'); } }
    for (let j = 0; j < nz; j++) if (j === 0 || j === nz - 1) { add(cx(0) - T / 2, cz(j), 'w'); add(cx(nx - 1) + T / 2, cz(j), 'e'); }
    w.vents = [{ x: 0, z: 0, r: 0.95, hit: 0 }, { x: -T * nx * 0.27, z: T * nz * 0.2, r: 0.8, hit: 0 }, { x: T * nx * 0.27, z: -T * nz * 0.2, r: 0.8, hit: 0 }];
  }
  carts.forEach((c, i) => {
    const a = Math.PI + (i / n) * Math.PI * 2 + (n > 2 ? 0.5 : 0), h = w.half();
    const x = Math.cos(a) * h.x * 0.62, z = Math.sin(a) * h.z * 0.55;
    w.carts.push({ i, pids: c.pids, solo: c.pids[0] === c.pids[1], x, z, y: 0, h: Math.atan2(-z, -x), vx: 0, vz: 0, om: 0, L: 0, R: 0, l: 0, r: 0, state: 'on', st: 0, stun: 0, rocket: 0, cool: 0, press: null, flat: 0, prot: 1.5, last: null, chick: -9, hop: 0, immune: 0, falls: 0 });
  });
  const by = (pid) => w.carts.filter((c) => c.pids.indexOf(pid) >= 0)[0];
  w.cartOf = by;
  w.lever = (pid, side, v) => { const c = by(pid); if (!c) return; if (side === 'l') c.L = v; else c.R = v; };
  /** Both partners within 0.6 s: rocket. One alone: a hop. */
  w.shove = (pid, alone) => {
    const c = by(pid); if (!c || w.over || c.state !== 'on' || c.cool > 0 || c.flat > 0) return;
    if (c.solo || alone || (c.press && c.press.pid !== pid)) { c.press = null; c.rocket = 0.42; c.cool = c.solo || alone ? 4 : 2.6; c.stun = 0; say('rocket', { c }); }
    else if (!c.press) { c.press = { pid, t: 0 }; say('wait', { c, pid }); }
  };
  const knock = (c, vx, vz, stun) => { c.vx += vx; c.vz += vz; const s = Math.hypot(c.vx, c.vz); if (s > 17) { c.vx *= 17 / s; c.vz *= 17 / s; } c.stun = Math.max(c.stun, stun); };

  function drive(c, dt) {
    const g = w.goose && w.goose.on && w.goose.c === c ? -1 : 1, off = c.flat > 0 || w.over;
    const L = off ? 0 : (g < 0 ? -c.L : c.L), Rr = off ? 0 : (g < 0 ? -c.R : c.R);
    c.l += (L - c.l) * k(14, dt); c.r += (Rr - c.r) * k(14, dt);
    const fx = Math.cos(c.h), fz = Math.sin(c.h), b = w.belt(c.z), loose = c.stun > 0 ? 0.22 : 1;
    let vf = (c.vx - b) * fx + c.vz * fz, vs = -(c.vx - b) * fz + c.vz * fx;
    if (c.rocket > 0) { vf += (16 - vf) * k(11, dt); vs *= Math.exp(-6 * dt); }
    else { vf += ((c.l + c.r) / 2 * VMAX - vf) * k((ice ? 2.1 : 4) * loose, dt); vs *= Math.exp(-(ice ? 1.6 : 5.5) * loose * dt); }
    c.om += ((c.l - c.r) / 2 * WMAX - c.om) * k((ice ? 4 : 8) * (c.stun > 0 ? 0.4 : 1), dt);
    c.h = wrap(c.h + c.om * dt); c.vx = vf * fx - vs * fz + b; c.vz = vf * fz + vs * fx;
    c.x += c.vx * dt; c.z += c.vz * dt;
  }
  function bump(a, b) {
    let best = null;
    for (const p of [OFF, -OFF]) for (const q of [OFF, -OFF]) {
      const ax = a.x + Math.cos(a.h) * p, az = a.z + Math.sin(a.h) * p, bx = b.x + Math.cos(b.h) * q, bz = b.z + Math.sin(b.h) * q, d = Math.hypot(bx - ax, bz - az), o = R * 2 - d;
      if (o > 0 && (!best || o > best.o)) best = { o, x: (bx - ax) / (d || 1), z: (bz - az) / (d || 1), ax: ax - a.x, az: az - a.z, bx: bx - b.x, bz: bz - b.z, mx: (ax + bx) / 2, mz: (az + bz) / 2 };
    }
    if (!best) return;
    const nX = best.x, nZ = best.z; a.x -= nX * best.o / 2; a.z -= nZ * best.o / 2; b.x += nX * best.o / 2; b.z += nZ * best.o / 2;
    const pa = Math.max(0, a.vx * nX + a.vz * nZ), pb = Math.max(0, -(b.vx * nX + b.vz * nZ)), app = (a.vx - b.vx) * nX + (a.vz - b.vz) * nZ; if (app <= 0.2) return;
    const j = 0.64 * app, ka = pa * (a.rocket > 0 ? 0.8 : 0.4), kb = pb * (b.rocket > 0 ? 0.8 : 0.4), st = 0.25 + app * 0.045;
    if (b.prot <= 0) { knock(b, nX * (j + ka), nZ * (j + ka), st); b.om = cl(b.om + (best.bx * nZ - best.bz * nX) * app * 0.5, -7, 7); if (pa > 1.4) b.last = { by: a.i, t: w.t }; }
    if (a.prot <= 0) { knock(a, -nX * (j + kb), -nZ * (j + kb), st * (pa > pb ? 0.4 : 1)); a.om = cl(a.om - (best.ax * nZ - best.az * nX) * app * 0.3, -7, 7); if (pb > 1.4) a.last = { by: b.i, t: w.t }; }
    if (a.rocket > 0) a.rocket = 0.01; if (b.rocket > 0) b.rocket = 0.01;
    say('hit', { x: best.mx, z: best.mz, p: app, a, b, who: pa > pb ? a : b, whom: pa > pb ? b : a });
  }
  function fences(c) {
    for (const o of w.walls) {
      if (o.dead) continue; const ns = o.side === 'n' || o.side === 's', s = o.side === 's' || o.side === 'e' ? 1 : -1;
      if (Math.abs(ns ? c.x - o.x : c.z - o.z) > T / 2 + 0.1) continue;
      const pen = s * ((ns ? c.z - o.z : c.x - o.x)) + R + 0.15; if (pen <= 0 || pen > 1.7) continue;
      const v = s * (ns ? c.vz : c.vx); if (v <= 0) { if (ns) c.z -= s * pen; else c.x -= s * pen; continue; }
      if (v > 8.5) { o.dead = true; if (ns) c.vz *= 0.7; else c.vx *= 0.7; say('crumble', { o, p: v }); continue; }
      if (ns) { c.z -= s * pen; c.vz *= -0.65; } else { c.x -= s * pen; c.vx *= -0.65; }
      if (v > 2) say('clang', { x: c.x, z: c.z, p: v });
    }
    for (const o of w.vents) { const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz) || 1, m = o.r + 1.1; if (o.dead || d > m) continue; const nX = dx / d, nZ = dz / d, v = -(c.vx * nX + c.vz * nZ); c.x = o.x + nX * m; c.z = o.z + nZ * m; if (v > 0) { knock(c, nX * (v * 1.5 + 4), nZ * (v * 1.5 + 4), 0.3); o.hit = 1; c.rocket = 0; say('vent', { x: o.x, z: o.z, p: v + 4, o, c }); } }
  }
  function fall(c) {
    const near = c.last && w.t - c.last.t < 4.5 ? c.last.by : null, goosed = w.goose && w.goose.on && w.goose.c === c;
    const s = Math.hypot(c.vx, c.vz) || 1, t = Math.max(4, s * 0.75); c.vx *= t / s; c.vz *= t / s;
    c.state = 'fall'; c.st = 0; c.vy = 2.5; c.press = null; c.rocket = 0; c.flat = 0; c.falls++; c.last = null; c.cool = 0;
    say('fall', { c, by: near, why: near != null ? 'hit' : goosed ? 'goose' : w.t - c.chick < 3 ? 'chicken' : tile(c.x, c.z) ? 'roof' : 'self' });
    if (goosed) { w.goose = null; say('gooseoff', { c }); }
  }
  function spot() {
    let best = null, bs = -1e9; const h = w.half();
    for (const t of w.tiles) {
      if (t.s || t.ring < w.ring + 1 || Math.abs(t.x) > h.x - T * 1.4 || (h.z > 3 && Math.abs(t.z) > h.z - T * 1.2)) continue;
      let s = rnd() * 1.5 - Math.hypot(t.x / h.x, t.z / h.z) * 3; for (const c of w.carts) if (c.state === 'on' || c.state === 'drop') s += Math.min(5, Math.hypot(c.x - t.x, c.z - t.z)) * 1.2;
      for (const v of w.vents) if (!v.dead && Math.hypot(v.x - t.x, v.z - t.z) < 2.4) s -= 20;
      if (s > bs) { bs = s; best = t; }
    }
    return best || { x: 0, z: 0 };
  }
  function dropRing() { w.tiles.forEach((t) => { if (t.ring === w.ring && !t.s) { t.s = 1; t.t = 4 + rnd() * 0.5; } }); w.walls.forEach((o) => { if (!o.dead) { o.dead = true; say('crumble', { o, p: 4 }); } }); say('shrink', {}); w.shrinking = true; }
  const cues = [[20, () => { say('mean', {}); dropRing(); if (belts) w.beltK = -1.5; }], [8, () => { if (round === 0) dropRing(); }]];
  let hen = 5, drop = 2.5, geese = [between(14, 20), between(36, 41)], dir = rnd() < 0.5 ? 1 : -1;

  w.step = (dt) => {
    w.t += dt; if (!w.over) w.left -= dt;
    if (w.left <= 0 && !w.over) { w.over = true; w.left = 0; say('time', {}); }
    while (cues.length && w.left < cues[0][0]) cues.shift()[1]();
    let gone = false; for (const t of w.tiles) if (t.s === 1 && (t.t -= dt) < 0) { t.s = 2; t.t = 0; gone = true; } else if (t.s === 2) t.t += dt;
    if (gone) say('tiles', {}); if (w.shrinking && !w.tiles.some((t) => t.s === 1)) { w.shrinking = false; w.ring++; }
    for (const v of w.vents) v.hit = Math.max(0, v.hit - dt * 3);
    for (const c of w.carts) {
      c.st += dt; for (const q of ['stun', 'rocket', 'prot', 'hop', 'immune']) if (c[q] > 0) c[q] = Math.max(0, c[q] - dt);
      if (c.cool > 0 && (c.cool -= dt) <= 0) { c.cool = 0; say('ready', { c }); }
      if (c.flat > 0 && (c.flat -= dt) <= 0) { c.flat = 0; say('unflat', { c }); }
      if (c.press && (c.press.t += dt) > 0.6) { const pid = c.press.pid; c.press = null; c.hop = 0.45; c.cool = 0.8; knock(c, Math.cos(c.h) * 1.2, Math.sin(c.h) * 1.2, 0); say('hop', { c, pid }); }
      if (c.state === 'on') drive(c, dt);
      else if (c.state === 'fall') { c.vy -= 24 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; c.h += dt * 2; if (c.y < -17 && !c.splat) { c.splat = true; say('splat', { c }); } if (c.st > 2.5 && !w.over) { const s = spot(); Object.assign(c, { state: 'drop', st: 0, x: s.x, z: s.z, y: 11, vx: 0, vz: 0, om: 0, stun: 0, splat: false, h: Math.atan2(-s.z, -s.x) || 0 }); say('back', { c }); } }
      else { c.y = Math.max(0, 11 * (1 - (c.st / 0.6) * (c.st / 0.6))); if (c.st >= 0.6) { c.state = 'on'; c.y = 0; c.prot = 1.9; say('land', { c }); } }
    }
    const on = w.carts.filter((c) => c.state === 'on');
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) bump(on[i], on[j]);
    for (const c of on) { fences(c); if (!solid(c.x, c.z)) { fall(c); } }
    if (w.over) return;
    // the chicken
    if (ice && (hen -= dt) < 0) {
      hen = w.left < 20 ? 4.6 : 7.5; const aim = on.length ? on[Math.floor(rnd() * on.length)] : { z: 0 }, h = w.half(); dir = -dir;
      const o = { dir, z: cl(aim.z + between(-0.6, 0.6), -h.z + 2, h.z - 2), x: -dir * (h.x - 0.4), v: 0, wait: 1.5, roll: 0, y: 0, done: 0 }; w.hens.push(o); say('henwarn', { o });
    }
    for (const o of w.hens) {
      if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0) say('hen', { o }); continue; }
      o.v = Math.min(8.5, o.v + 14 * dt); o.x += o.dir * o.v * dt; o.roll += o.dir * o.v * dt / 1.5;
      if (o.x * o.dir > w.half().x + 0.6) { if (!o.done) say('henoff', { o }); o.done += dt; o.y -= 26 * o.done * dt; }
      else for (const c of on) if (c.state === 'on' && c.immune <= 0 && c.prot <= 0 && Math.abs(c.x - o.x) < 1.9 && Math.abs(c.z - o.z) < 2.9) { c.flat = 1.3; c.immune = 2; c.rocket = 0; c.press = null; c.chick = w.t; c.vx = o.dir * o.v * 0.62; c.vz = (c.z > o.z ? 1 : -1) * 1.5; say('flat', { c, o }); }
    }
    w.hens = w.hens.filter((o) => o.done < 1.3);
    // groceries from the sky
    if (belts && (drop -= dt) < 0) {
      drop = w.left < 20 ? 0.75 : 1.3; const h = w.half(), aim = on.length && rnd() < 0.4 ? on[Math.floor(rnd() * on.length)] : null;
      w.rain.push({ x: aim ? aim.x + aim.vx * 0.7 + between(-1, 1) : between(-h.x, h.x), z: aim ? aim.z + aim.vz * 0.7 + between(-1, 1) : between(-h.z, h.z), t: 1.25, kind: Math.floor(rnd() * 6), spin: between(-4, 4) });
    }
    for (const o of w.rain) if (o.t > 0 && (o.t -= dt) <= 0) {
      const ok = solid(o.x, o.z); if (ok) for (const c of on) { const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz); if (c.state === 'on' && d < 2 && c.prot <= 0) { const p = 6 - d * 1.3; knock(c, dx / (d || 1) * p, dz / (d || 1) * p, 0.45); c.om += (rnd() - 0.5) * 9; say('bonk', { c, o }); } }
      if (ok) say('grocery', { o });
    }
    w.rain = w.rain.filter((o) => o.t > 0);
    // the goose
    if (geese.length && w.t > geese[0] && !w.goose) { geese.shift(); const l = w.carts[lead ? lead() : 0], c = l && l.state === 'on' ? l : on[0]; if (c) { w.goose = { c, on: false, t: 1.3 }; say('goosewarn', { c }); } }
    if (w.goose) { const g = w.goose; g.t -= dt; if (!g.on && g.t <= 0) { if (g.c.state === 'on') { g.on = true; g.t = 4; say('goose', { c: g.c }); } else g.t = 0.2; } else if (g.on && g.t <= 0) { w.goose = null; say('gooseoff', { c: g.c }); } }
  };
  /** What a robot can "see" on the TV. */
  w.see = (pid) => { const me = by(pid), h = w.half(); return me ? { t: Math.round(w.t), me: me.i, hx: h.x - (w.shrinking ? T : 0), hz: h.z - (w.shrinking ? T : 0), ice, belt: belts, hens: w.hens.map((o) => [o.x, o.z, o.dir]), carts: w.carts.map((c) => [c.x, c.z, c.h, c.vx, c.vz, c.state === 'on' ? 1 : 0, c.prot > 0 ? 1 : 0].map((v) => Math.round(v * 100) / 100)) } : null; };
  return w;
}
