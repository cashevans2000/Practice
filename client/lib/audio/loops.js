// Draws a tune into an AudioBuffer once, one bar at a time (so a slow TV never stalls), then it
// just loops. Every ringing tail is added back in at the start of the loop, so the seam is silent.
import * as I from './synth.js';
import { compile } from './songs.js';

const MELODIC = { fuzz: I.fuzz, slap: I.slap, epiano: I.epiano, wah: I.wah, flute: I.flute };
const KIT = { // name: [seconds, draw]
  kick: [0.32, I.kick], snare: [0.26, I.snare], conga: [0.28, I.conga], can: [0.24, I.can], hat: [0.1, I.hat], clap: [0.22, I.clap], knock: [0.14, I.knock], tin: [0.2, I.tin],
  boing: [0.5, (c, o, t, v) => I.boing(c, o, t, v, { len: 0.42 })], coin: [0.5, I.coin], pop: [0.14, I.pop], squeak: [0.2, I.squeak], crash: [0.8, I.crash],
};
const kits = {};
/** Every drum is synthesized once and then reused. */
function kit(rate) {
  if (!kits[rate]) {
    const names = Object.keys(KIT); let total = 0; const at = {};
    names.forEach((n) => { at[n] = total; total += KIT[n][0]; });
    kits[rate] = I.render(1, total, rate, (c, out) => names.forEach((n) => KIT[n][1](c, out, at[n], 1, {}))).then((b) => {
      const d = b.getChannelData(0), k = {};
      names.forEach((n) => { k[n] = d.subarray(Math.round(at[n] * rate), Math.round((at[n] + KIT[n][0]) * rate)); });
      return k;
    });
    kits[rate].catch(() => { delete kits[rate]; });
  }
  return kits[rate];
}
const rest = (ms) => new Promise((r) => setTimeout(r, ms));

/** -> Promise<{rate, seconds, L, R}>. only: track or drum names (used by the test). breathe: ms to wait between bars. */
export async function drawLoop(name, rate, { only, breathe = 0 } = {}) {
  const S = compile(name), drums = await kit(rate), size = Math.round(S.seconds * rate), L = new Float32Array(size), R = new Float32Array(size);
  const bars = []; for (let i = 0; i < S.bars; i++) bars.push([]);
  S.events.forEach((e) => { if (!only || only.indexOf(e.track) >= 0) bars[e.bar].push(e); });
  for (let b = 0; b < S.bars; b++) {
    if (!bars[b].length) continue;
    const start = Math.round(b * S.bar * rate), t0 = start / rate;
    let end = 0; bars[b].forEach((e) => { end = Math.max(end, e.t - t0 + (e.drum ? 0.8 : Math.max(e.len * 1.5 + 0.25, 0.66))); });
    const buf = await I.render(2, end + I.ROOM_TAIL + 0.08, rate, (c, dest) => { // eslint-disable-line no-loop-func
      const low = c.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 38; low.connect(dest); // keeps DC and rumble out
      const merge = c.createChannelMerger(2), wet = c.createGain(), verb = I.room(c, wet, S.gain * S.room); merge.connect(low); wet.connect(low);
      const bus = {}, shots = {};
      const lane = (e) => {
        if (bus[e.track]) return bus[e.track];
        const g = c.createGain(), l = c.createGain(), r = c.createGain(), a = (e.pan + 1) * Math.PI / 4;
        l.gain.value = Math.cos(a) * 1.414; r.gain.value = Math.sin(a) * 1.414; g.gain.value = S.gain; // StereoPanner is missing on old Safari
        g.connect(l); g.connect(r); l.connect(merge, 0, 0); r.connect(merge, 0, 1);
        const tap = c.createGain(); tap.connect(g); if (e.track !== 'bass' && e.track !== 'kick') tap.connect(verb);
        return (bus[e.track] = tap);
      };
      bars[b].forEach((e) => {
        const t = Math.max(0, e.t - t0);
        if (!e.drum) { MELODIC[e.inst](c, lane(e), t, e.v, e); return; }
        if (!shots[e.inst]) { shots[e.inst] = c.createBuffer(1, drums[e.inst].length, rate); shots[e.inst].getChannelData(0).set(drums[e.inst]); }
        const s = c.createBufferSource(), g = c.createGain(); s.buffer = shots[e.inst]; s.playbackRate.value = e.rate; g.gain.value = e.v; s.connect(g); g.connect(lane(e)); s.start(t);
      });
    });
    [L, R].forEach((to, ch) => { const d = buf.getChannelData(ch); for (let i = 0, p = start; i < d.length; i++, p++) { if (p >= size) p = 0; to[p] += d[i]; } });
    if (breathe) await rest(breathe);
  }
  return { rate, seconds: S.seconds, L, R };
}
