// Sound effects: name -> list of versions, each {len, draw(c, out)}. Tuned to D, G and A, which fit every tune.
import * as I from './synth.js';
const n = (name) => I.hz(I.midi(name));
const E = (len, draw) => ({ len, draw });

export const EFFECTS = {
  // somebody drops into the drawer: clunk, clink, hello
  join: [E(0.9, (c, o) => { I.boing(c, o, 0, 0.5, { f: n('D3'), len: 0.35 }); [['D5', 0.06], ['F#5', 0.13], ['A5', 0.2], ['D6', 0.27]].forEach(([x, t]) => I.epiano(c, o, t, 0.6, { f: n(x), len: 0.25 })); })],
  // tok-tok: a lid snapping shut
  submit: [300, 340].map((f) => E(0.24, (c, o) => { I.conga(c, o, 0, 0.7, { f }); I.conga(c, o, 0.08, 1, { f: f * 1.4 }); })),
  // five weights of the same clock
  tick: [0, 1, 2, 3, 4].map((w) => E(0.3, (c, o) => {
    I.knock(c, o, 0, 0.68 + w * 0.06, { f: 1050 - w * 90 }); if (w > 0) I.knock(c, o, 0, 0.17 * w, { f: 420 - w * 25 });
    if (w > 1) I.kick(c, o, 0, 0.12 * w); if (w > 2) I.tin(c, o, 0.002, 0.13 * w, { f: 587, d: 0.16 });
  })),
  // kitchen timer goes off, then falls over
  timeup: [E(1.25, (c, o) => { for (let i = 0; i < 15; i++) { const v = 0.55 * (0.8 + (i % 2) * 0.2); I.coin(c, o, i * 0.047, v, { f: i % 2 ? 1760 : 1568, d: 0.16 }); I.tin(c, o, i * 0.047, 0.24, { f: 784, d: 0.05 }); } I.kick(c, o, 0.76, 0.8); I.tin(c, o, 0.76, 0.75, { f: 392, d: 0.3 }); I.knock(c, o, 0.9, 0.45, { f: 420 }); I.knock(c, o, 0.98, 0.26, { f: 460 }); })],
  // lid comes off the tin
  reveal: [E(1.2, (c, o) => { I.wind(c, o, 0, 0.35, { from: 400, to: 4000, len: 0.2, peak: 0.9 }); I.kick(c, o, 0.19, 0.9); I.snare(c, o, 0.19, 0.6); I.wah(c, o, 0.19, 1, { fs: ['D4', 'F#4', 'A4', 'C5'].map((x) => n(x) / 2), len: 0.38 }); I.slap(c, o, 0.19, 0.9, { f: n('D2'), len: 0.4 }); I.epiano(c, o, 0.24, 0.5, { f: n('F#6'), len: 0.6 }); })],
  // rubber band flicks a stamp down
  vote: [E(0.42, (c, o) => { I.slap(c, o, 0, 1, { f: n('D3'), len: 0.12 }); I.snare(c, o, 0.08, 0.6); I.kick(c, o, 0.08, 0.7); })],
  // coins into a jar
  point: [E(0.7, (c, o) => { I.epiano(c, o, 0, 0.8, { f: n('A5'), len: 0.12 }); I.epiano(c, o, 0.08, 1, { f: n('D6'), len: 0.4 }); I.coin(c, o, 0.08, 0.3, { f: n('D7'), d: 0.3 }); })],
  // one bar of 100 bpm in B flat, so the results strut can walk in right behind it
  win: [E(3.0, (c, o) => {
    const b = 0.6, st = (t, v, len, ...f) => { I.wah(c, o, t, v, { fs: f.map((x) => n(x) / 2), len }); I.fuzz(c, o, t, v * 0.8, { f: n(f[f.length - 1]), len }); };
    st(0, 0.8, 0.12, 'G4', 'B4', 'D5'); st(b * 0.5, 0.8, 0.12, 'G4', 'B4', 'D5'); st(b, 0.9, 0.2, 'C5', 'E5', 'G5'); st(b * 1.5, 0.9, 0.2, 'C5', 'D5', 'F#5'); st(b * 2, 1, 1.0, 'B4', 'D5', 'G5');
    [['G2', 0], ['G2', 0.5], ['C3', 1], ['D3', 1.5], ['G2', 2]].forEach(([x, k]) => { I.slap(c, o, b * k, 0.9, { f: n(x), len: 0.3 }); I.kick(c, o, b * k, 0.8); });
    [1, 1.75, 2, 3].forEach((k) => I.snare(c, o, b * k, 0.8)); [2, 2.25, 2.5, 2.75, 3].forEach((k, i) => I.epiano(c, o, b * k, 0.5, { f: n(['G5', 'B5', 'D6', 'F6', 'G6'][i]), len: 0.4 }));
  })],
  whoosh: [E(0.55, (c, o) => { I.wind(c, o, 0, 1.5, { from: 380, to: 3000, len: 0.3, peak: 0.75 }); I.wind(c, o, 0.16, 0.95, { from: 2800, to: 600, len: 0.34, peak: 0.25 }); })],
  // wrong! two kazoos who disagree
  buzz: [E(0.75, (c, o) => { I.fuzz(c, o, 0, 1, { f: n('D3'), len: 0.16 }); I.fuzz(c, o, 0.22, 1, { f: n('G#2'), len: 0.4 }); I.fuzz(c, o, 0.22, 0.7, { f: n('D3'), len: 0.4 }); I.kick(c, o, 0.22, 0.6); })],
  // spoon on a glass
  ding: [E(1.5, (c, o) => { I.knock(c, o, 0, 0.25, { f: 1500 }); I.coin(c, o, 0, 1.0, { f: n('D6'), d: 1.3 }); I.coin(c, o, 0.004, 0.35, { f: n('A6'), d: 0.7 }); I.tine(c, o, 0, 0.4, { f: n('D5'), len: 0.5 }); })],
  // pencils on a tin, faster and louder, and then... nothing. Someone has to finish it.
  drumroll: [E(1.66, (c, o) => { let t = 0, i = 0; while (t < 1.58) { const k = t / 1.58, v = 0.16 + 0.6 * k * k; I.can(c, o, t, v * (i % 2 ? 0.8 : 1)); if (i % 2 === 0) I.knock(c, o, t, v * 0.7, { f: 380 + 260 * k }); if (i % 4 === 0) I.kick(c, o, t, v * 0.6); t += 0.088 - 0.043 * k; i++; } })],
  pop: [380, 430, 490].map((f) => E(0.16, (c, o) => { I.pop(c, o, 0, 0.95, { f }); })),
  boing: [E(0.95, (c, o) => { I.knock(c, o, 0, 0.35, { f: 500 }); I.boing(c, o, 0, 0.95, { f: n('D3'), len: 0.85 }); })],
  // rubber band meets toaster
  zap: [E(0.5, (c, o) => { I.slide(c, o, 0, 0.3, { type: 'square', from: 2400, to: 120, len: 0.26, cut: 4200 }); I.slide(c, o, 0, 0.26, { from: 1610, to: 88, len: 0.3, cut: 3500 }); for (let i = 0; i < 6; i++) I.hat(c, o, i * 0.038, 0.8 - i * 0.08); I.tin(c, o, 0.25, 0.5, { f: 294, d: 0.18 }); })],
  // the toy runs out of battery
  powerdown: [E(1.45, (c, o) => { I.slide(c, o, 0, 0.3, { from: 420, to: 52, len: 1.15, cut: 1500 }); I.slide(c, o, 0, 0.18, { type: 'square', from: 425, to: 50, len: 1.15, cut: 1100 }); let t = 0, g = 0.05; while (t < 1.1) { I.knock(c, o, t, 0.42 * (1 - t * 0.4), { f: 900 - t * 560 }); t += g; g *= 1.24; } I.tin(c, o, 1.2, 0.6, { f: 220, d: 0.2 }); I.kick(c, o, 1.2, 0.5); })],
};
/** Final volume of each effect, set by measuring (test/audio.mjs). */
export const LEVEL = { join: 0.67, submit: 0.95, tick: 0.85, timeup: 0.8, reveal: 0.42, vote: 0.62, point: 0.9, win: 0.33, whoosh: 0.4, buzz: 0.52, ding: 0.7, drumroll: 0.85, pop: 0.9, boing: 0.95, zap: 0.5, powerdown: 0.67 };
/** How far the music steps back, and for how long: [level, seconds]. */
export const DIP = { win: [0.12, 2.4], drumroll: [0.45, 1.6], timeup: [0.45, 0.9], reveal: [0.6, 0.6] };
export const FANFARE = 2.4;

export function drawEffect(c, out, name, version) {
  const e = EFFECTS[name][version], g = c.createGain(), low = c.createBiquadFilter();
  low.type = 'highpass'; low.frequency.value = 45; g.gain.value = LEVEL[name];
  g.connect(low); low.connect(out); if (name !== 'whoosh') g.connect(I.room(c, low, 0.4));
  e.draw(c, g);
}
export const renderEffect = (name, version, rate) => I.render(1, EFFECTS[name][version].len + I.ROOM_TAIL, rate, (c, out) => drawEffect(c, out, name, version));
