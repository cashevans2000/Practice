// Sound effects: name -> list of versions, each {len, draw(c, out)}. Tuned to D, G and A, which fit every tune.
import * as I from './synth.js';
const n = (name) => I.hz(I.midi(name));
const E = (len, draw) => ({ len, draw });

export const EFFECTS = {
  // somebody drops into the drawer: clunk, clink, hello
  join: [E(0.85, (c, o) => { I.knock(c, o, 0, 0.7, { f: 520 }); I.pop(c, o, 0.07, 0.5, { f: 360 }); [['D5', 0.12], ['G5', 0.2], ['A5', 0.28], ['D6', 0.36]].forEach(([f, t], i) => I.tine(c, o, t, 0.5 + i * 0.07, { f: n(f), len: 0.2 })); })],
  // tok-tok: a lid snapping shut
  submit: [560, 640].map((f) => E(0.22, (c, o) => { I.knock(c, o, 0, 0.6, { f }); I.knock(c, o, 0.075, 0.95, { f: f * 1.5 }); I.pop(c, o, 0.075, 0.3, { f: 500 }); })),
  // five weights of the same clock
  tick: [0, 1, 2, 3, 4].map((w) => E(0.3, (c, o) => {
    I.knock(c, o, 0, 0.68 + w * 0.06, { f: 1050 - w * 90 }); if (w > 0) I.knock(c, o, 0, 0.17 * w, { f: 420 - w * 25 });
    if (w > 1) I.kick(c, o, 0, 0.12 * w); if (w > 2) I.tin(c, o, 0.002, 0.13 * w, { f: 587, d: 0.16 });
  })),
  // kitchen timer goes off, then falls over
  timeup: [E(1.25, (c, o) => { for (let i = 0; i < 15; i++) { const v = 0.55 * (0.8 + (i % 2) * 0.2); I.coin(c, o, i * 0.047, v, { f: i % 2 ? 1760 : 1568, d: 0.16 }); I.tin(c, o, i * 0.047, 0.24, { f: 784, d: 0.05 }); } I.kick(c, o, 0.76, 0.8); I.tin(c, o, 0.76, 0.75, { f: 392, d: 0.3 }); I.knock(c, o, 0.9, 0.45, { f: 420 }); I.knock(c, o, 0.98, 0.26, { f: 460 }); })],
  // lid comes off the tin
  reveal: [E(1.15, (c, o) => { I.wind(c, o, 0, 0.4, { from: 500, to: 4200, len: 0.2, peak: 0.9 }); I.squeak(c, o, 0.04, 0.35, { f: 500 }); I.strum(c, o, 0.19, 0.85, { fs: ['G3', 'D4', 'G4', 'B4'].map(n), len: 0.5 }); ['G5', 'B5', 'D6', 'G6'].forEach((f, i) => I.tine(c, o, 0.19 + i * 0.035, 0.42, { f: n(f), len: 0.4 })); I.can(c, o, 0.19, 0.5); I.kick(c, o, 0.19, 0.6); })],
  // rubber band flicks a stamp down
  vote: [E(0.42, (c, o) => { I.band(c, o, 0, 0.8, { f: n('D4'), len: 0.1 }); I.band(c, o, 0.075, 0.8, { f: n('A4'), len: 0.1 }); I.kick(c, o, 0.075, 0.5); I.knock(c, o, 0.078, 0.6, { f: 480 }); })],
  // coins into a jar
  point: [E(0.7, (c, o) => { I.coin(c, o, 0, 0.75, { f: n('D6'), d: 0.12 }); I.coin(c, o, 0.075, 1.0, { f: n('G6'), d: 0.5 }); I.tine(c, o, 0.075, 0.4, { f: n('G5'), len: 0.2 }); I.knock(c, o, 0.075, 0.3, { f: 900 }); })],
  // one bar of 100 bpm in B flat, so the results strut can walk in right behind it
  win: [E(3.0, (c, o) => {
    const b = 0.6, K = (t, v, len, ...f) => f.forEach((x, i) => I.kazoo(c, o, t, v * (i ? 0.62 : 1), { f: n(x), len }));
    K(0, 0.62, 0.11, 'F5', 'D5'); K(b / 3, 0.62, 0.11, 'F5', 'D5'); K(b * 2 / 3, 0.66, 0.11, 'F5', 'D5'); K(b, 0.78, 0.34, 'Bb5', 'F5', 'D5');
    K(b * 1.667, 0.68, 0.12, 'A5', 'F5', 'C5'); K(b * 2, 0.86, 0.95, 'Bb5', 'F5', 'D5');
    [0, 1 / 3, 2 / 3, 5 / 3].forEach((k) => I.can(c, o, b * k, 0.4)); [1, 2].forEach((k) => { I.kick(c, o, b * k, 0.75); I.can(c, o, b * k, 0.45); I.crash(c, o, b * k, k === 2 ? 0.75 : 0.45, { d: k === 2 ? 0.9 : 0.4 }); });
    I.tub(c, o, 0, 0.5, { f: n('F2'), len: 0.4 }); I.tub(c, o, b, 0.6, { f: n('Bb2'), len: 0.3 }); I.tub(c, o, b * 1.667, 0.55, { f: n('F2'), len: 0.15 }); I.tub(c, o, b * 2, 0.7, { f: n('Bb2'), len: 0.6 });
    ['Bb5', 'D6', 'F6', 'Bb6', 'D6', 'F6', 'Bb6'].forEach((f, i) => I.tine(c, o, b * 2.17 + i * 0.075, 0.42, { f: n(f), len: 0.3 }));
    I.coin(c, o, b * 3.1, 0.5); I.coin(c, o, b * 3.35, 0.4, { f: 1865 }); I.boing(c, o, b * 3.3, 0.4, { f: n('Bb2'), len: 0.55 });
  })],
  whoosh: [E(0.55, (c, o) => { I.wind(c, o, 0, 1.5, { from: 380, to: 3000, len: 0.3, peak: 0.75 }); I.wind(c, o, 0.16, 0.95, { from: 2800, to: 600, len: 0.34, peak: 0.25 }); })],
  // wrong! two kazoos who disagree
  buzz: [E(0.75, (c, o) => { [0, 0.24].forEach((t, i) => { const len = i ? 0.38 : 0.16; I.kazoo(c, o, t, 0.95, { f: n('D3') * (i ? 0.89 : 1), len }); I.kazoo(c, o, t, 0.8, { f: n('D3') * 1.06 * (i ? 0.89 : 1), len }); }); I.kick(c, o, 0.24, 0.5); })],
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
/** Final volume of each effect, set by measuring (test/audio-check.mjs). */
export const LEVEL = { join: 0.67, submit: 0.95, tick: 0.85, timeup: 0.8, reveal: 0.6, vote: 0.95, point: 0.9, win: 0.33, whoosh: 0.4, buzz: 0.52, ding: 0.7, drumroll: 0.85, pop: 0.9, boing: 0.95, zap: 0.5, powerdown: 0.67 };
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
