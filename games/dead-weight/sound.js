// The noises of a balloon that should not be flying. Every level is only booked for half a second ahead, so a pause goes quiet by itself.
import * as I from '../../client/lib/audio/synth.js';
export function noises(ctx) {
  let N = null, creak = 2, alarm = 0;
  const get = () => { const b = ctx.audioOut(); if (!b) return null; if (N && N.c === b.ctx) return N; const c = b.ctx, buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const line = (type, f, q) => { const s = c.createBufferSource(), b2 = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; b2.type = type; b2.frequency.value = f; b2.Q.value = q; g.gain.value = 0; s.connect(b2); b2.connect(g); g.connect(b.out); s.start(); return { s, f: b2, g }; };
    return (N = { c, out: b.out, wind: line('bandpass', 500, 1.6), burn: line('lowpass', 420, 0.6), hiss: line('highpass', 3500, 0.5) }); };
  const set = (g, v, c) => { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, 0.09); g.gain.setTargetAtTime(0, t + 0.45, 0.12); };
  const play = (fn) => { const n = get(); if (n) try { fn(n.c, n.out, n.c.currentTime + 0.01); } catch (e) { /* quiet */ } };
  return {
    frame(dt, { low, burn, hiss, on }) {
      const n = get(); if (!n) return; set(n.wind.g, on ? 0.05 + low * low * 0.42 : 0.025, n.c); n.wind.f.frequency.setTargetAtTime(300 + low * 900 + Math.sin(n.c.currentTime * 1.7) * 90, n.c.currentTime, 0.1); set(n.burn.g, burn * 0.8, n.c); set(n.hiss.g, hiss ? 0.16 : 0, n.c);
      if (!on) return; if ((creak -= dt) < 0) { creak = 0.7 + (1 - low) * 3 + Math.random() * 1.6; play((c, o, t) => I.squeak(c, o, t, 0.18 + low * 0.3, { f: 150 + Math.random() * 90, up: Math.random() < 0.5 })); }
      if (low > 0.78 && (alarm -= dt) < 0) { alarm = 0.9; play((c, o, t) => { I.kazoo(c, o, t, 0.28, { f: 392, len: 0.16 }); I.kazoo(c, o, t + 0.24, 0.28, { f: 311, len: 0.2 }); }); }
    },
    up: () => play((c, o, t) => { I.wind(c, o, t, 0.9, { from: 180, to: 700, len: 0.7, peak: 0.25, q: 0.8 }); I.tine(c, o, t + 0.04, 0.3, { f: 587, len: 0.2 }); I.tine(c, o, t + 0.12, 0.3, { f: 880, len: 0.25 }); }),
    down: () => play((c, o, t) => { I.slide(c, o, t, 0.22, { from: 480, to: 130, len: 0.5, cut: 1500 }); I.kick(c, o, t + 0.4, 0.6); }),
    boom: () => play((c, o, t) => { I.kick(c, o, t, 1); I.crash(c, o, t, 0.6, { d: 0.6 }); I.boing(c, o, t + 0.1, 0.6, { f: 98, len: 0.6 }); }),
    rope: () => play((c, o, t) => { I.band(c, o, t, 1, { f: 440, len: 0.1 }); I.clap(c, o, t, 0.9); I.squeak(c, o, t + 0.12, 0.7, { f: 500, up: false }); }),
    gull: () => play((c, o, t) => { for (let i = 0; i < 3; i++) I.squeak(c, o, t + i * 0.19, 0.55, { f: 950 - i * 60, up: false }); }),
    thunder: () => play((c, o, t) => { I.crash(c, o, t, 0.9, { d: 0.5 }); I.wind(c, o, t, 1.6, { from: 240, to: 60, len: 1.8, peak: 0.1, q: 0.5 }); I.kick(c, o, t + 0.05, 1); I.kick(c, o, t + 0.24, 0.8); }),
    splat: () => play((c, o, t) => { I.pop(c, o, t, 0.9, { f: 160 }); I.wind(c, o, t, 1, { from: 900, to: 200, len: 0.3, peak: 0.1 }); }),
    crash: () => play((c, o, t) => { I.kick(c, o, t, 1); I.crash(c, o, t, 1, { d: 1.4 }); I.kick(c, o, t + 0.35, 0.8); I.tin(c, o, t + 0.5, 0.7, { f: 300, d: 0.4 }); I.boing(c, o, t + 0.75, 0.7, { f: 73, len: 1.1 }); I.crash(c, o, t + 1.1, 0.4, { d: 0.5 }); I.coin(c, o, t + 1.9, 0.6, { f: 900, d: 0.7 }); I.kazoo(c, o, t + 2.5, 0.5, { f: 233, len: 0.3 }); I.kazoo(c, o, t + 2.85, 0.5, { f: 185, len: 0.7 }); }),
    bye: () => play((c, o, t) => I.slide(c, o, t, 0.3, { type: 'triangle', from: 1500, to: 140, len: 1.5, cut: 4000 })),
    far: () => play((c, o, t) => { I.crash(c, o, t, 0.5, { d: 0.6 }); I.kick(c, o, t, 0.8); I.coin(c, o, t + 0.3, 0.5, { f: 1200 }); }),
    click: () => play((c, o, t) => { I.knock(c, o, t, 1, { f: 240 }); I.tin(c, o, t, 0.5, { f: 300, d: 0.05 }); }),
    stop() { if (N) { [N.wind, N.burn, N.hiss].forEach((x) => { try { x.s.stop(); x.g.disconnect(); } catch (e) { /* done */ } }); N = null; } },
  };
}
