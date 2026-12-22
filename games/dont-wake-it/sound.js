// Every noise in the nursery, on the TV and on the phones. All made here with WebAudio.
import * as I from '../../client/lib/audio/synth.js';
let nb = null, nr = 0;
function hiss(c) { if (!nb || nr !== c.sampleRate) { nr = c.sampleRate; nb = c.createBuffer(1, nr, nr); const d = nb.getChannelData(0); for (let i = 0; i < nr; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(); s.buffer = nb; s.loop = true; return s; }
const bp = (c, f, q) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; return b; };
const env = (c, t, v, len, a, r) => { const g = c.createGain(), p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + a); p.setValueAtTime(v, t + Math.max(a, len - r)); p.linearRampToValueAtTime(0, t + len); return g; };
/** A throat: buzzy tone through two mouth shapes, sliding through the pitches in fs. */
export function yowl(c, out, t, v, { fs, len, rate = 7, depth = 0.05, f1 = 800, f2 = 1500 }) {
  const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = env(c, t, v, len, 0.03, Math.min(0.12, len * 0.4)), a = bp(c, f1, 2.2), b = bp(c, f2, 3);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(fs[0], t); fs.slice(1).forEach((f, i) => o.frequency.exponentialRampToValueAtTime(f, t + len * (i + 1) / (fs.length - 1)));
  l.frequency.value = rate; lg.gain.value = fs[0] * depth; l.connect(lg); lg.connect(o.frequency);
  o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(out); o.start(t); l.start(t); o.stop(t + len + 0.02); l.stop(t + len + 0.02);
}
/** One snore. f is this monster's own pitch. In: a rattle. Out: a whistle or a flap of lips. */
export function snoreIn(c, out, t, v, f, len) {
  const n = hiss(c), a = bp(c, f * 3.2, 2.5), b = bp(c, f * 7, 4), rat = c.createGain(), l = c.createOscillator(), lg = c.createGain(), g = env(c, t, v * 1.5, len, len * 0.55, len * 0.25);
  l.type = 'sawtooth'; l.frequency.value = 22 + f / 18; lg.gain.value = 0.55; rat.gain.value = 0.45; l.connect(lg); lg.connect(rat.gain);
  n.connect(a); n.connect(b); a.connect(rat); b.connect(rat); rat.connect(g); g.connect(out); n.start(t, Math.random() * 0.8); l.start(t); n.stop(t + len); l.stop(t + len);
  yowl(c, out, t + len * 0.1, v * 0.5, { fs: [f * 0.8, f, f * 0.9], len: len * 0.8, rate: 24, depth: 0.12, f1: f * 2.5, f2: f * 5 });
}
export function snoreOut(c, out, t, v, f, len, whistle) {
  if (whistle) I.slide(c, out, t, v * 0.16, { type: 'sine', from: f * 7, to: f * 4.6, len: len * 0.8, cut: 5000 });
  const n = hiss(c), a = bp(c, f * 5, 1.2), g = env(c, t, v * 0.35, len, 0.05, len * 0.7); n.connect(a); a.connect(g); g.connect(out); n.start(t, Math.random() * 0.8); n.stop(t + len);
}
export const grunt = (c, out, t, v, f) => yowl(c, out, t, v, { fs: [f * 1.2, f * 1.9, f * 1.3], len: 0.32, rate: 11, depth: 0.1, f1: f * 3, f2: f * 6 });
export function scream(c, out, t, v, f) { [[0, 0.75, 3, 4.6], [0.8, 0.45, 3.6, 3], [1.3, 0.95, 3.2, 5.2]].forEach(([d, len, a, b]) => { yowl(c, out, t + d, v, { fs: [f * a, f * b, f * a * 0.8], len, rate: 13, depth: 0.35, f1: 1100, f2: 2500 }); }); }
export function babyCry(c, out, t, v) { [0, 0.62, 1.24].forEach((d, i) => yowl(c, out, t + d, v, { fs: [430, 640 + i * 40, 560, 360], len: 0.52, rate: 8, depth: 0.06, f1: 1000, f2: 2700 })); }
export function rooster(c, out, t, v) { [[0, 0.14, [520, 700]], [0.17, 0.12, [700, 760]], [0.32, 0.2, [760, 1000]], [0.54, 0.75, [900, 1180, 1000, 520]]].forEach(([d, len, fs]) => yowl(c, out, t + d, v, { fs, len, rate: 26, depth: 0.05, f1: 1200, f2: 2300 })); }
export function bell(c, out, t, v) { for (let i = 0; i < 12; i++) { I.coin(c, out, t + i * 0.045, v, { f: i % 2 ? 1480 : 1318, d: 0.2 }); I.tin(c, out, t + i * 0.045, v * 0.4, { f: 698, d: 0.05 }); } }

// ---------- the lullaby: one tune, three speeds. Steps are eighth notes. ----------
const S = [0, 2, 4, 5, 7, 9, 11], deg = (d, base) => I.hz(base + 12 * Math.floor(d / 7) + S[((d % 7) + 7) % 7]), _ = null;
const WALTZ = [[4, _, _, _, 2, _], [3, _, _, _, 1, _], [2, _, 0, _, 2, _], [4, _, _, _, _, _], [5, _, _, _, 3, _], [4, _, _, _, 2, _], [1, _, 2, _, 1, _], [0, _, _, _, _, _]];
const POLKA = [[4, 2, 4, 2], [3, 1, 3, 1], [2, 0, 2, 4], [4, 4, 4, _], [5, 3, 5, 3], [4, 2, 4, 2], [1, 2, 3, 1], [0, _, 0, _], [4, 5, 6, 7], [3, 4, 5, 6], [2, 4, 7, 4], [9, 8, 7, _], [5, 7, 5, 3], [4, 7, 4, 2], [1, 3, 5, 6], [7, _, 7, _]];
const CHORD = [0, 4, 0, 4, 3, 0, 4, 0], BPM = { slow: 56, mid: 104, fast: 178 };
export function lullaby(ctx) {
  let mode = null, step = 0, acc = 0, bus = null, duck = 0; const L = { beat: 0, mode: () => mode };
  const line = () => { const a = ctx.audioOut(); if (!a) return null; if (!bus || bus.context !== a.ctx) { bus = a.ctx.createGain(); bus.gain.value = 0.6; bus.connect(a.out); } return a.ctx; };
  L.play = (m) => { if (m !== mode) { mode = m; step = 0; acc = 1; } };
  L.duck = (sec) => { duck = sec; const c = line(); if (c) bus.gain.setTargetAtTime(0.2, c.currentTime, 0.05); };
  /** The half second of warning: the record gets grabbed and pulled to the new speed. */
  L.warn = (to) => { mode = null; const c = line(); if (!c) return; const t = c.currentTime + 0.01, up = to === 'fast'; I.slide(c, bus, t, 0.5, { from: up ? 180 : 620, to: up ? 900 : 90, len: 0.45, cut: 2400 }); I.tin(c, bus, t, 0.7, { f: up ? 784 : 392 }); I.tin(c, bus, t + 0.22, 0.7, { f: up ? 988 : 294 }); };
  L.fx = (fn) => { const a = ctx.audioOut(); if (a) fn(a.ctx, a.out, a.ctx.currentTime + 0.01); };
  L.tick = (dt) => {
    if (duck > 0 && (duck -= dt) <= 0) { const c = line(); if (c) bus.gain.setTargetAtTime(0.6, c.currentTime, 0.2); }
    const bpm = BPM[mode]; if (!bpm) return; const eighth = 30 / bpm; acc += dt / eighth; L.beat += dt * bpm / 60;
    if (acc < 1) return; acc -= 1; if (acc > 1) acc = 0;
    const c = line(), i = step++; if (!c) return; const t = c.currentTime + 0.03 + Math.max(0, 0.016 - acc * eighth), o = bus;
    if (mode === 'fast') {
      const bar = Math.floor(i / 4) % 16, k = i % 4, d = POLKA[bar][k], ch = CHORD[bar % 8];
      if (d !== _) { I.kazoo(c, o, t, 0.5, { f: deg(d, 67), len: eighth * 0.75 }); I.tine(c, o, t, 0.3, { f: deg(d, 79), len: 0.1 }); }
      if (k % 2 === 0) { I.tub(c, o, t, 0.8, { f: deg(k ? ch - 3 : ch, 43), len: eighth }); I.kick(c, o, t, 0.5); } else { I.strum(c, o, t, 0.6, { fs: [deg(ch, 55), deg(ch + 2, 55), deg(ch + 4, 55)], len: 0.1 }); I.can(c, o, t, 0.35); }
    } else {
      const slow = mode === 'slow', bar = Math.floor(i / 6) % 8, k = i % 6, d = WALTZ[bar][k], ch = CHORD[bar];
      if (d !== _) { I.tine(c, o, t, slow ? 0.62 : 0.6, { f: deg(d, slow ? 79 : 67), len: slow ? 0.9 : 0.4 }); if (!slow) I.band(c, o, t, 0.35, { f: deg(d, 67), len: 0.2 }); }
      if (slow) { if (k === 0) I.saw(c, o, t, 0.24, { f: deg(ch, 55), len: eighth * 5 }); } else if (k === 0) I.tub(c, o, t, 0.6, { f: deg(ch, 43), len: 0.3 }); else if (k === 2 || k === 4) { I.strum(c, o, t, 0.35, { fs: [deg(ch, 55), deg(ch + 2, 55), deg(ch + 4, 55)], len: 0.12 }); I.hat(c, o, t, 0.3); }
    }
  };
  L.stop = () => { mode = null; }; L.destroy = () => { mode = null; if (bus) try { bus.disconnect(); } catch (e) { /* gone */ } };
  return L;
}
