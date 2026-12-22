// The junk drawer itself: every instrument is a function (c, out, t, v, options) that schedules
// a few short-lived WebAudio nodes. They work the same in a live context and in an offline one.
// c = context, out = node to play into, t = start time, v = loudness 0..1.
export const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "C#5" -> 73 */
export function midi(name) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (!m) throw new Error('bad note ' + name);
  return 12 * (Number(m[3]) + 1) + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
/** Small repeatable random generator, so a loop sounds the same on every TV. */
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// One second of noise per sample rate, shared by everything.
const noises = {};
function noiseBuffer(c) {
  const r = c.sampleRate;
  if (!noises[r]) { const b = c.createBuffer(1, Math.floor(r), r), d = b.getChannelData(0), n = rng(77); for (let i = 0; i < d.length; i++) d[i] = n() * 2 - 1; noises[r] = b; }
  return noises[r];
}
let grain = 0;
function noise(c, t, len, rate = 1) {
  const s = c.createBufferSource(); s.buffer = noiseBuffer(c); s.loop = true; s.playbackRate.value = rate;
  grain = (grain + 0.137) % 0.9; s.start(t, grain); s.stop(t + len); return s;
}
function osc(c, type, f, t, len) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + len); return o; }
function filt(c, type, f, q = 0.7, gain = 0) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(f, c.sampleRate * 0.45); b.Q.value = q; if (gain) b.gain.value = gain; return b; }
/** Struck or plucked: quick rise, exponential fall, exact zero at the end (no clicks). */
function hit(c, t, v, decay, attack = 0.0015) {
  const g = c.createGain(), p = g.gain;
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + attack); p.exponentialRampToValueAtTime(Math.max(v * 0.003, 1e-5), t + attack + decay); p.linearRampToValueAtTime(0, t + attack + decay + 0.01);
  return g;
}
/** Blown or bowed: rise, hold, release. */
function blow(c, t, v, len, attack, release) {
  const g = c.createGain(), p = g.gain, a = Math.min(attack, len * 0.5);
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + a); p.linearRampToValueAtTime(v * 0.8, t + len); p.linearRampToValueAtTime(0, t + len + release);
  return g;
}
const chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; };
function wobble(c, param, t, len, rate, depth, delay = 0) {
  const l = osc(c, 'sine', rate, t, len), g = c.createGain();
  g.gain.setValueAtTime(delay ? 0 : depth, t); if (delay) g.gain.linearRampToValueAtTime(depth, t + delay);
  chain(l, g); g.connect(param); return l;
}

// ---------- things with a pitch: opt {f, len} ----------
/** Comb and paper / kazoo: buzzy, nasal, scoops up into the note. */
export function kazoo(c, out, t, v, { f, len }) {
  const end = len + 0.07, o = osc(c, 'sawtooth', f * 0.955, t, end);
  o.frequency.linearRampToValueAtTime(f, t + Math.min(0.045, len * 0.4));
  if (len > 0.26) wobble(c, o.detune, t, end, 6.1, 26, 0.24);
  chain(o, filt(c, 'highpass', 330), filt(c, 'peaking', 1250, 1.3, 9), filt(c, 'lowpass', 3600, 0.9), blow(c, t, v * 0.42, len, 0.018, 0.045), out);
}
/** Rubber band over a tissue box: twangy, starts sharp. */
export function band(c, out, t, v, { f, len }) {
  const d = Math.max(0.16, Math.min(0.42, len + 0.1)), o = osc(c, 'sawtooth', f * 1.03, t, d + 0.03), lp = filt(c, 'lowpass', 1000, 4);
  o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
  lp.frequency.setValueAtTime(Math.min(f * 7, 6000), t); lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + d);
  chain(o, lp, hit(c, t, v * 0.6, d), out);
}
/** Washtub bass: a soft thud that slides into the note, with enough upper harmonics for small TV speakers. */
export function tub(c, out, t, v, { f, len }) {
  const d = Math.max(0.18, Math.min(0.62, len + 0.12)), g = hit(c, t, v, d, 0.004), lp = filt(c, 'lowpass', 900, 1.2);
  lp.frequency.setValueAtTime(1500, t); lp.frequency.exponentialRampToValueAtTime(260, t + d * 0.8);
  ['triangle', 'sawtooth'].forEach((type, i) => { const o = osc(c, type, f * 1.05, t, d + 0.03), m = c.createGain(); o.frequency.exponentialRampToValueAtTime(f, t + 0.04); m.gain.value = i ? 0.34 : 0.8; chain(o, m, lp); });
  chain(lp, g, out);
}
/** Forks and spoons laid out as a toy piano. */
export function tine(c, out, t, v, { f, len }) {
  const d = Math.max(0.28, Math.min(0.95, len * 1.5 + 0.2));
  chain(osc(c, 'sine', f, t, d + 0.03), hit(c, t, v * 0.62, d), out);
  chain(osc(c, 'sine', f * 4, t, d * 0.3 + 0.03), hit(c, t, v * 0.2, d * 0.3), out);
  chain(osc(c, 'triangle', f * 2, t, 0.09), hit(c, t, v * 0.16, 0.06), out);
}
/** Someone blowing across a bottle. */
export function bottle(c, out, t, v, { f, len }) {
  const end = len + 0.12, g = blow(c, t, v * 0.6, len, 0.06, 0.1), air = c.createGain(), o = osc(c, 'triangle', f * 0.985, t, end);
  o.frequency.linearRampToValueAtTime(f, t + 0.07);
  if (len > 0.5) wobble(c, o.detune, t, end, 4.6, 12, 0.4);
  air.gain.value = 0.35;
  chain(o, filt(c, 'lowpass', f * 2.5), g); chain(noise(c, t, end), filt(c, 'bandpass', f, 9), air, g); g.connect(out);
}
/** Musical saw: a wobbly ghost. */
export function saw(c, out, t, v, { f, len }) {
  const end = len + 0.16, o = osc(c, 'sine', f * 0.94, t, end), o2 = osc(c, 'sine', f * 2, t, end), m = c.createGain(), g = blow(c, t, v * 0.5, len, 0.05, 0.13);
  o.frequency.linearRampToValueAtTime(f, t + 0.08); m.gain.value = 0.12;
  wobble(c, o.detune, t, end, 5.4, 30, 0.18); o.connect(g); chain(o2, m, g); g.connect(out);
}
/** Cigar-box guitar: one short strummed chord. opt {fs: [hz...], len} */
export function strum(c, out, t, v, { fs, len }) {
  const d = Math.max(0.09, Math.min(0.5, len)), lp = filt(c, 'lowpass', 2600, 0.8), g = c.createGain();
  lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(900, t + d);
  g.gain.value = 0.3; chain(lp, filt(c, 'highpass', 260), g, out);
  fs.forEach((f, i) => { const at = t + i * 0.009; chain(osc(c, i % 2 ? 'square' : 'sawtooth', f, at, d + 0.03), hit(c, at, v * (i % 2 ? 0.6 : 0.85), d), lp); });
}

// ---------- the couch band: 70s funk ----------
/** Fuzz lead: two detuned saws through a closing filter. */
export function fuzz(c, out, t, v, { f, len }) {
  const end = len + 0.09, lp = filt(c, 'lowpass', 1800, 5), g = blow(c, t, v * 0.34, len, 0.01, 0.06);
  lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(1100, t + Math.min(0.3, end));
  [-7, 7].forEach((d) => { const o = osc(c, 'sawtooth', f, t, end); o.detune.value = d; if (len > 0.3) wobble(c, o.detune, t, end, 5.6, 18, 0.2); o.connect(lp); });
  chain(lp, filt(c, 'highpass', 220), g, out);
}
/** Slap bass: a click, a growl that closes fast, a round bottom. */
export function slap(c, out, t, v, { f, len }) {
  const d = Math.max(0.12, Math.min(0.5, len + 0.06)), lp = filt(c, 'lowpass', 2200, 6), g = hit(c, t, v * 0.8, d, 0.003);
  lp.frequency.setValueAtTime(Math.min(f * 22, 3600), t); lp.frequency.exponentialRampToValueAtTime(Math.max(180, f * 2.4), t + 0.13);
  const o = osc(c, 'sawtooth', f, t, d + 0.03), m = c.createGain(); m.gain.value = 0.55; chain(o, m, lp); chain(osc(c, 'triangle', f, t, d + 0.03), lp); chain(lp, g, out);
  chain(noise(c, t, 0.02), filt(c, 'bandpass', 2600, 1.2), hit(c, t, v * 0.2, 0.014, 0.001), out);
}
/** Electric piano: bell on top, warm underneath, slow shimmer. */
export function epiano(c, out, t, v, { f, len }) {
  const d = Math.max(0.35, Math.min(1.4, len * 1.4 + 0.25)), g = hit(c, t, v * 0.6, d, 0.004);
  const mod = osc(c, 'sine', f * 2, t, d + 0.03), idx = c.createGain(), car = osc(c, 'sine', f, t, d + 0.03); idx.gain.setValueAtTime(f * 1.7 * Math.min(1, v + 0.3), t); idx.gain.exponentialRampToValueAtTime(f * 0.12, t + d * 0.7);
  chain(mod, idx); idx.connect(car.frequency); wobble(c, car.detune, t, d, 4.2, 6); chain(car, g, out);
}
/** Wah guitar: one scratchy chord, the pedal opens and shuts. {fs, len} */
export function wah(c, out, t, v, { fs, len }) {
  const d = Math.max(0.07, Math.min(0.4, len)), bp = filt(c, 'bandpass', 700, 3.2), g = c.createGain(); g.gain.value = 0.42;
  bp.frequency.setValueAtTime(550, t); bp.frequency.exponentialRampToValueAtTime(2300, t + d * 0.45); bp.frequency.exponentialRampToValueAtTime(800, t + d);
  chain(bp, g, out); fs.forEach((f, i) => chain(osc(c, 'sawtooth', f * 2, t + i * 0.006, d + 0.03), hit(c, t + i * 0.006, v * 0.7, d, 0.002), bp));
}
/** Flute with a lot of breath. */
export function flute(c, out, t, v, { f, len }) {
  const end = len + 0.1, g = blow(c, t, v * 0.5, len, 0.045, 0.08), air = c.createGain(), o = osc(c, 'triangle', f * 0.98, t, end); o.frequency.linearRampToValueAtTime(f, t + 0.05); if (len > 0.35) wobble(c, o.detune, t, end, 5.2, 20, 0.25);
  air.gain.value = 0.5; chain(o, filt(c, 'lowpass', f * 3), g); chain(noise(c, t, end), filt(c, 'bandpass', f * 2, 5), air, g); g.connect(out);
}
export function snare(c, out, t, v) { chain(noise(c, t, 0.2), filt(c, 'highpass', 1500, 0.7), hit(c, t, v * 0.55, 0.15), out); const o = osc(c, 'triangle', 240, t, 0.13); o.frequency.exponentialRampToValueAtTime(165, t + 0.06); chain(o, hit(c, t, v * 0.6, 0.1, 0.002), out); }
export function conga(c, out, t, v, { f = 260 } = {}) { const o = osc(c, 'sine', f * 1.25, t, 0.25); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); chain(o, hit(c, t, v * 0.75, 0.2, 0.002), out); chain(noise(c, t, 0.02), filt(c, 'bandpass', 1400, 1), hit(c, t, v * 0.25, 0.012, 0.001), out); }

// ---------- things you hit, shake and drop ----------
export function kick(c, out, t, v) { // cardboard box
  const o = osc(c, 'sine', 170, t, 0.27); o.frequency.exponentialRampToValueAtTime(52, t + 0.09);
  chain(o, hit(c, t, v * 0.95, 0.24, 0.002), out); chain(osc(c, 'triangle', 330, t, 0.04), hit(c, t, v * 0.3, 0.022), out);
}
export function can(c, out, t, v) { // tin can snare
  chain(noise(c, t, 0.17), filt(c, 'bandpass', 2300, 0.8), hit(c, t, v * 0.75, 0.13), out);
  const g = hit(c, t, v * 0.22, 0.09), bp = filt(c, 'bandpass', 900, 1.5);
  osc(c, 'square', 349, t, 0.12).connect(bp); osc(c, 'square', 523, t, 0.12).connect(bp); chain(bp, g, out);
}
export function hat(c, out, t, v, { open } = {}) { // jar of screws
  const d = open ? 0.16 : 0.04; chain(noise(c, t, d + 0.03), filt(c, 'highpass', 6200, 0.9), hit(c, t, v * 0.42, d, open ? 0.02 : 0.003), out);
}
export function knock(c, out, t, v, { f = 880 } = {}) { // wood
  chain(osc(c, 'sine', f, t, 0.1), hit(c, t, v * 0.62, 0.07, 0.001), out);
  chain(osc(c, 'triangle', f * 2.42, t, 0.05), hit(c, t, v * 0.22, 0.026, 0.001), out);
}
export function tin(c, out, t, v, { f = 587.33, d = 0.14 } = {}) { // biscuit tin / cowbell
  const bp = filt(c, 'bandpass', f * 2, 1.4); osc(c, 'square', f, t, d + 0.03).connect(bp); osc(c, 'square', f * 1.483, t, d + 0.03).connect(bp);
  chain(bp, hit(c, t, v * 0.4, d), out);
}
export function clap(c, out, t, v) { // hands
  const bp = filt(c, 'bandpass', 1350, 1.1); bp.connect(out);
  [0, 0.011, 0.024].forEach((o, i) => chain(noise(c, t + o, i === 2 ? 0.14 : 0.03), hit(c, t + o, v * (i === 2 ? 0.95 : 0.6), i === 2 ? 0.1 : 0.012), bp));
}
export function pop(c, out, t, v, { f = 420 } = {}) { // finger in the cheek
  const o = osc(c, 'sine', f, t, 0.1); o.frequency.exponentialRampToValueAtTime(f * 3.1, t + 0.045);
  chain(o, hit(c, t, v * 0.85, 0.075, 0.003), out); chain(noise(c, t, 0.03), filt(c, 'bandpass', 1700, 1), hit(c, t, v * 0.22, 0.012), out);
}
export function squeak(c, out, t, v, { f = 620, up = true } = {}) { // wet finger on a balloon
  const o = osc(c, 'triangle', up ? f : f * 1.7, t, 0.18); o.frequency.exponentialRampToValueAtTime(up ? f * 1.7 : f, t + 0.12);
  chain(o, filt(c, 'bandpass', f * 1.6, 1), blow(c, t, v * 0.6, 0.12, 0.015, 0.04), out);
}
export function coin(c, out, t, v, { f = 2349, d = 0.4 } = {}) { // dropped change
  [[1, 0.36, 1], [2.71, 0.14, 0.45], [4.1, 0.06, 0.2]].forEach(([k, a, l]) => { if (f * k < c.sampleRate * 0.45) chain(osc(c, 'sine', f * k, t, d * l + 0.03), hit(c, t, v * a, d * l), out); });
}
export function boing(c, out, t, v, { f = 146.83, len = 0.75 } = {}) { // door stop spring
  const o = osc(c, 'sawtooth', f, t, len + 0.05), lp = filt(c, 'bandpass', f * 5, 1.1);
  o.frequency.linearRampToValueAtTime(f * 1.25, t + len);
  const w = wobble(c, o.detune, t, len + 0.05, 13, 420); w.frequency.linearRampToValueAtTime(27, t + len);
  const w2 = wobble(c, lp.frequency, t, len + 0.05, 13, f * 2.6); w2.frequency.linearRampToValueAtTime(27, t + len);
  chain(o, lp, hit(c, t, v * 1.1, len, 0.004), out);
}
export function crash(c, out, t, v, { d = 0.7 } = {}) { // cutlery tray hits the floor
  chain(noise(c, t, d + 0.03), filt(c, 'highpass', 3800, 0.6), hit(c, t, v * 0.4, d, 0.002), out);
  [1187, 1733, 2519].forEach((f, i) => chain(osc(c, 'square', f, t, d * 0.6 + 0.03), hit(c, t, v * 0.05, d * (0.6 - i * 0.12)), out));
}
/** Air rushing past: {from, to, len}. */
export function wind(c, out, t, v, { from, to, len, peak = 0.55, q = 1.4 }) {
  const b = filt(c, 'bandpass', from, q), g = c.createGain(), p = g.gain;
  b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + len * 0.9);
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + len * peak); p.linearRampToValueAtTime(0, t + len);
  chain(noise(c, t, len + 0.02), b, g, out);
}
/** A tone that slides: {type, from, to, len, cut}. */
export function slide(c, out, t, v, { type = 'sawtooth', from, to, len, cut = 3000 }) {
  const o = osc(c, type, from, t, len + 0.05); o.frequency.exponentialRampToValueAtTime(to, t + len);
  chain(o, filt(c, 'lowpass', cut, 1), blow(c, t, v, len, 0.012, 0.035), out); return o;
}

/** The inside of a wooden drawer: a very short reverb. Returns a node to send into. */
export function room(c, out, amount) {
  const n = Math.floor(c.sampleRate * 0.26), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), r = rng(5);
  let lp = 0; for (let i = 0; i < n; i++) { const x = (r() * 2 - 1) * Math.pow(1 - i / n, 3.2); lp += (x - lp) * 0.45; d[i] = lp; }
  const cv = c.createConvolver(), g = c.createGain(); cv.buffer = b; g.gain.value = amount; chain(cv, g, out); return cv;
}
export const ROOM_TAIL = 0.28;

/** Last stage before the speakers. Squeezes peaks, then a curve that cannot go above -0.6 dBFS. */
export function master(c) {
  const input = c.createGain(), comp = c.createDynamicsCompressor(), trim = c.createGain(), shaper = c.createWaveShaper();
  comp.threshold.value = -7; comp.knee.value = 4; comp.ratio.value = 16; comp.attack.value = 0.002; comp.release.value = 0.14;
  trim.gain.value = 0.68; // browsers add make-up gain after the squeeze; take it back
  const N = 2049, cur = new Float32Array(N), K = 0.807, TOP = 0.93;
  for (let i = 0; i < N; i++) { const x = (i / (N - 1)) * 2 - 1, a = Math.abs(x); cur[i] = (x < 0 ? -1 : 1) * (a <= K ? a : K + (TOP - K) * Math.sin(((a - K) / (1 - K)) * Math.PI / 2)); }
  shaper.curve = cur; chain(input, comp, trim, shaper, c.destination);
  return input;
}

const Offline = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
export const canRender = !!Offline;
/** Draws sound into memory: render(channels, seconds, rate, (ctx, out) => ...) -> Promise<AudioBuffer>. */
export function render(channels, seconds, rate, draw) {
  return new Promise((ok, no) => {
    const c = new Offline(channels, Math.ceil(seconds * rate), rate);
    draw(c, c.destination);
    c.oncomplete = (e) => ok(e.renderedBuffer); // works in the old prefixed version too
    const p = c.startRendering(); if (p && p.catch) p.catch(no);
  });
}
