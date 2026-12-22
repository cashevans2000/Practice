// Rattles, clangs, honks and screams. Rolling carts are one looping buffer each; everything else is a short burst.
export function makeSounds(ctx) {
  const I = ctx.synth, rolls = []; let buf = null, last = {};
  const bus = () => ctx.audioOut();
  const ok = (k, gap) => { const b = bus(); if (!b) return null; const t = b.ctx.currentTime; if (last[k] && t - last[k] < gap) return null; last[k] = t; return b; };
  function rattle(c) { // one second of a shopping cart with a bad wheel
    if (buf && buf.sampleRate === c.sampleRate) return buf; const r = c.sampleRate, n = Math.floor(r), b = c.createBuffer(1, n, r), d = b.getChannelData(0), rnd = I.rng(5); let lp = 0;
    for (let i = 0; i < n; i++) { lp += (rnd() * 2 - 1 - lp) * 0.09; d[i] = lp * 0.55; }
    for (let k = 0; k < 17; k++) { const at = Math.floor((k / 17 + rnd() * 0.02) * n), f = 900 + rnd() * 1900, v = 0.16 + rnd() * 0.3; for (let i = 0; i < r * 0.05; i++) { const q = i / r; d[(at + i) % n] += Math.sin(6.283 * f * q) * Math.exp(-q * 95) * v + Math.sin(6.283 * f * 2.76 * q) * Math.exp(-q * 150) * v * 0.6; } }
    return (buf = b);
  }
  const voice = (b, t, from, to, len, v, wob) => { const o = b.ctx.createOscillator(), o2 = b.ctx.createOscillator(), g = b.ctx.createGain(), f = b.ctx.createBiquadFilter(), l = b.ctx.createOscillator(), lg = b.ctx.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(1500, t); f.frequency.linearRampToValueAtTime(800, t + len); [o, o2].forEach((x, i) => { x.frequency.setValueAtTime(from * (i ? 1.01 : 1), t); x.frequency.linearRampToValueAtTime(from * 1.12, t + len * 0.15); x.frequency.exponentialRampToValueAtTime(to, t + len); lg.connect(x.detune); x.connect(f); x.start(t); x.stop(t + len + 0.05); }); l.frequency.value = wob; lg.gain.value = 60; l.connect(lg); l.start(t); l.stop(t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setValueAtTime(v, t + len * 0.5); g.gain.linearRampToValueAtTime(0, t + len); f.connect(g); g.connect(b.out); };
  const honk = (b, t, v = 0.7) => { I.kazoo(b.ctx, b.out, t, v, { f: 330, len: 0.09 }); I.kazoo(b.ctx, b.out, t + 0.1, v, { f: 247, len: 0.17 }); I.squeak(b.ctx, b.out, t, v * 0.3, { f: 420, up: false }); };
  const S = {
    hit(d) { const p = Math.min(1, d.p / 15), b = ok('hit', 0.07); if (!b) return; const c = b.ctx, o = b.out, t = c.currentTime; I.tin(c, o, t, 0.35 + p * 0.65, { f: 420 - p * 190, d: 0.16 + p * 0.4 }); I.kick(c, o, t, 0.3 + p * 0.7); if (p > 0.35) I.crash(c, o, t, p * 0.7, { d: 0.3 + p * 0.5 }); if (p > 0.6) for (let i = 0; i < 4; i++) I.tin(c, o, t + 0.09 + i * 0.07, 0.35 * (1 - i / 5), { f: 700 + i * 160, d: 0.1 }); },
    clang(d) { const b = ok('clang', 0.09); if (b) { I.knock(b.ctx, b.out, b.ctx.currentTime, 0.6, { f: 260 }); I.tin(b.ctx, b.out, b.ctx.currentTime, Math.min(0.7, d.p / 12), { f: 330 }); } }, crumble() { const b = ok('crumble', 0.12); if (b) { const t = b.ctx.currentTime; I.kick(b.ctx, b.out, t, 0.9); for (let i = 0; i < 4; i++) I.knock(b.ctx, b.out, t + i * 0.05, 0.5, { f: 200 + i * 60 }); } },
    vent() { const b = ok('vent', 0.1); if (b) { const t = b.ctx.currentTime; I.boing(b.ctx, b.out, t, 0.9, { f: 196, len: 0.5 }); I.tin(b.ctx, b.out, t, 0.6, { f: 500, d: 0.4 }); } },
    rocket() { const b = ok('rocket', 0.05); if (b) { const t = b.ctx.currentTime; I.wind(b.ctx, b.out, t, 1.5, { from: 300, to: 3400, len: 0.5, peak: 0.4 }); I.slide(b.ctx, b.out, t, 0.35, { from: 110, to: 520, len: 0.4, cut: 1800 }); } },
    wait() { const b = ok('wait', 0.05); if (b) I.band(b.ctx, b.out, b.ctx.currentTime, 0.5, { f: 147, len: 0.1 }); }, hop() { const b = ok('hop', 0.05); if (b) { const t = b.ctx.currentTime; I.squeak(b.ctx, b.out, t, 0.9, { f: 760 }); I.pop(b.ctx, b.out, t + 0.3, 0.5, { f: 260 }); } },
    fall(d) { const b = bus(); if (!b) return; const t = b.ctx.currentTime; voice(b, t, 880, 170, 1.7, 0.34, 7); if (!d.c.solo) voice(b, t + 0.12, 620, 120, 1.7, 0.34, 9); I.wind(b.ctx, b.out, t, 0.5, { from: 1800, to: 300, len: 1.6, peak: 0.3 }); },
    splat() { const b = ok('splat', 0.05); if (b) { const t = b.ctx.currentTime, c = b.ctx, o = b.out; I.kick(c, o, t, 1); I.wind(c, o, t, 1.6, { from: 1500, to: 180, len: 0.25, peak: 0.1 }); I.crash(c, o, t + 0.03, 0.8, { d: 0.6 }); [0.06, 0.13, 0.22].forEach((q, i) => I.pop(c, o, t + q, 0.6, { f: 220 + i * 90 })); I.coin(c, o, t + 0.5, 0.4, { f: 1400 }); } },
    land() { const b = ok('land', 0.05); if (b) { I.kick(b.ctx, b.out, b.ctx.currentTime, 0.9); I.tin(b.ctx, b.out, b.ctx.currentTime, 0.5, { f: 300, d: 0.3 }); } },
    goosewarn() { const b = bus(); if (b) { honk(b, b.ctx.currentTime + 0.1, 0.35); honk(b, b.ctx.currentTime + 0.7, 0.55); } }, goose() { const b = bus(); if (b) for (let i = 0; i < 5; i++) honk(b, b.ctx.currentTime + i * 0.72, 0.8); }, gooseoff() { const b = bus(); if (b) honk(b, b.ctx.currentTime, 0.4); },
    henwarn() { const b = bus(); if (b) for (let i = 0; i < 3; i++) I.kazoo(b.ctx, b.out, b.ctx.currentTime + i * 0.42, 0.5, { f: i % 2 ? 392 : 523, len: 0.24 }); }, hen() { const b = bus(); if (b) { const t = b.ctx.currentTime; I.kick(b.ctx, b.out, t, 1); for (let i = 0; i < 14; i++) I.kick(b.ctx, b.out, t + 0.15 + i * 0.15, 0.5); } },
    flat() { const b = ok('flat', 0.05); if (b) { const t = b.ctx.currentTime; I.crash(b.ctx, b.out, t, 0.7, { d: 0.4 }); I.squeak(b.ctx, b.out, t + 0.05, 0.9, { f: 500, up: false }); } }, unflat() { const b = ok('unflat', 0.05); if (b) I.pop(b.ctx, b.out, b.ctx.currentTime, 1, { f: 500 }); },
    bonk() { const b = ok('bonk', 0.05); if (b) { I.tin(b.ctx, b.out, b.ctx.currentTime, 0.8, { f: 260, d: 0.3 }); I.boing(b.ctx, b.out, b.ctx.currentTime, 0.4, { f: 220, len: 0.4 }); } }, grocery() { const b = ok('grocery', 0.06); if (b) { const t = b.ctx.currentTime; I.pop(b.ctx, b.out, t, 0.6, { f: 240 }); I.wind(b.ctx, b.out, t, 0.6, { from: 1200, to: 250, len: 0.14, peak: 0.1 }); } },
    shrink() { const b = bus(); if (b) for (let i = 0; i < 5; i++) I.tin(b.ctx, b.out, b.ctx.currentTime + i * 0.5, 0.6, { f: i % 2 ? 392 : 523, d: 0.3 }); }, tiles() { const b = ok('tiles', 0.12); if (b) { const t = b.ctx.currentTime; I.kick(b.ctx, b.out, t, 1); I.crash(b.ctx, b.out, t, 0.5, { d: 0.8 }); I.wind(b.ctx, b.out, t, 1, { from: 500, to: 90, len: 0.9, peak: 0.15 }); } },
  };
  return {
    on(n, d) { if (S[n]) try { S[n](d); } catch (e) { /* a missed clang is fine */ } },
    /** Call every frame: wheel noise follows speed, and dies by itself when the frames stop (pause). */
    roll(carts, quiet) {
      const b = bus(); if (!b) return; const c = b.ctx, t = c.currentTime;
      carts.forEach((k, i) => {
        let r = rolls[i]; if (!r) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = rattle(c); s.loop = true; g.gain.value = 0; s.connect(g); g.connect(b.out); s.start(t, i * 0.23); r = rolls[i] = { s, g }; }
        const v = quiet || k.state !== 'on' ? 0 : Math.min(1, Math.hypot(k.vx, k.vz) / 9); r.s.playbackRate.setTargetAtTime(0.45 + v * 1.25, t, 0.08);
        r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(v * 0.62 / Math.sqrt(carts.length), t, 0.06); r.g.gain.setTargetAtTime(0, t + 0.25, 0.08);
      });
    },
    destroy() { rolls.forEach((r) => { try { r.s.stop(); } catch (e) { /* done */ } r.s.disconnect(); r.g.disconnect(); }); },
  };
}
