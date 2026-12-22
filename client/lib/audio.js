// Sound for the TV: a 70s couch band, a set of effects and a narrator. Everything is made here, no files.
// sfx names: join submit tick timeup reveal vote point win whoosh buzz ding drumroll pop boing zap powerdown
// music names: lobby think vote tense results none
// If the browser has no sound at all, every function quietly does nothing.
import { master, canRender } from './audio/synth.js';
import { SONGS } from './audio/songs.js';
import { drawLoop } from './audio/loops.js';
import { EFFECTS, DIP, FANFARE, renderEffect } from './audio/effects.js';
import * as voice from './audio/voice.js';
import * as hosts from './voices.js';

const W = typeof window !== 'undefined' ? window : {};
const Live = W.AudioContext || W.webkitAudioContext;
const nav = W.navigator || {};
const weak = (nav.deviceMemory && nav.deviceMemory <= 1) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2);
const RATE = weak ? 24000 : 32000; // plenty for TV speakers, and a third less memory

let ctx = null, out = null, musicBus = null, dipBus = null, talkBus = null, fxBus = null;
let open = !Live, muted = false, narrator = true, paused = false;
const waiting = [];

/** Smooth move from wherever the value is now. Never clicks. */
const glide = (param, to, tau, at) => param.setTargetAtTime(to, at == null ? ctx.currentTime : at, tau);
const gain = (to) => { const g = ctx.createGain(); g.connect(to); return g; };

function wake() {
  if (ctx || !Live) return;
  try {
    ctx = new Live();
    out = gain(master(ctx)); out.gain.value = muted ? 0 : 1;
    fxBus = gain(out); talkBus = gain(out); dipBus = gain(talkBus); musicBus = gain(dipBus);
    ctx.onstatechange = check;
  } catch (e) { ctx = null; open = true; }
}
const running = () => !!ctx && (ctx.state === 'running' || ctx.state === undefined);
function check() {
  if (!running() || open) return;
  open = true;
  if (!W.document || !W.document.body.classList.contains('phone')) hosts.load(ctx);
  apply();
  waiting.splice(0).forEach((fn) => { try { fn(); } catch (e) { /* theirs */ } });
}

/** Call on every click, key or touch. */
export function unlock() {
  if (!Live || running()) return;
  if (nav.userActivation && !nav.userActivation.hasBeenActive) return; // not a real key press yet, asking would only log a warning
  wake(); if (!ctx) return;
  try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) { /* only old iOS needs it */ }
  if (ctx.resume) { const p = ctx.resume(); if (p && p.then) p.then(check, () => {}); }
  voice.primeVoice(); check();
}
/** True while the browser still blocks sound: show "Press any key for sound". */
export function locked() { return !open; }
/** Runs fn once, when sound starts to work (soon, if it already does). Returns a function that cancels it. */
export function onUnlock(fn) {
  if (open) { let on = true; setTimeout(() => { if (on) fn(); }, 0); return () => { on = false; }; }
  waiting.push(fn); return () => { const i = waiting.indexOf(fn); if (i >= 0) waiting.splice(i, 1); };
}

// ---------- effects ----------
const fxReady = {}, last = {}; // name -> [AudioBuffer...], name -> time
let voicesOn = 0, tickLevel = 0, fanfareEnd = 0;
export function sfx(name) {
  if (!running() || muted || !Object.prototype.hasOwnProperty.call(EFFECTS, name)) return;
  const now = ctx.currentTime, since = now - (last[name] == null ? -99 : last[name]);
  if (since < 0.035 || voicesOn >= 10 || !fxReady[name]) return; // ten people pressing at once is one sound, not a click
  last[name] = now;
  const all = EFFECTS[name].length;
  let k = Math.floor(Math.random() * all), rate = 1;
  if (name === 'tick') { tickLevel = since < 2.6 ? Math.min(tickLevel + 1, all - 1) : 0; k = tickLevel; }
  if (name === 'pop' || name === 'submit') rate = 0.92 + Math.random() * 0.2;
  const buf = fxReady[name][k]; if (!buf) return; // still being drawn, in the first second after the page loads
  const g = gain(fxBus), s = ctx.createBufferSource();
  s.buffer = buf; s.playbackRate.value = rate; s.connect(g); voicesOn++;
  s.onended = () => { voicesOn--; s.disconnect(); g.disconnect(); };
  s.start();
  if (name === 'win') { fanfareEnd = now + FANFARE; if (cur && cur.name === 'results' && now - cur.t0 < 1) { stop(0.02); apply(); return; } }
  if (DIP[name]) { const [to, len] = DIP[name], p = dipBus.gain; p.cancelScheduledValues(now); glide(p, to, 0.04, now); glide(p, 1, 0.18, now + len); }
}

// ---------- music ----------
const loops = {}, drawing = {}, place = {};
let want = 'none', cur = null, resumeAt = null, busy = false;
const KEEP_PLACE = { think: 1, vote: 1, lobby: 1 }; // heard again and again: carry on with the next phrase instead of the same opening

export function music(name) {
  const to = Object.prototype.hasOwnProperty.call(SONGS, name) ? name : 'none';
  if (to === want) return;
  want = to; apply();
}
const offset = () => { const t = ctx.currentTime - cur.t0; return t < 0 ? 0 : (cur.from + t) % cur.buf.duration; };
function stop(tau) {
  if (!cur) return;
  const c = cur, now = ctx.currentTime; place[c.name] = offset(); cur = null;
  c.g.gain.cancelScheduledValues(now); glide(c.g.gain, 0, tau, now);
  try { c.s.stop(now + tau * 7); } catch (e) { /* already over */ }
  c.s.onended = () => { c.s.disconnect(); c.g.disconnect(); };
}
function start(name, from, tau) {
  const now = ctx.currentTime, at = name === 'results' && fanfareEnd > now ? fanfareEnd : now + 0.02;
  const s = ctx.createBufferSource(), g = gain(musicBus); s.buffer = loops[name]; s.loop = true; s.connect(g);
  g.gain.setValueAtTime(0, now); if (at > now + 0.1) g.gain.setValueAtTime(1, at); else glide(g.gain, 1, tau, at);
  s.start(at, from); cur = { name, s, g, t0: at, from, buf: s.buffer };
}
/** Makes what you hear match what was asked for. */
function apply() {
  if (want !== 'none') draw(want);
  if (!running()) return;
  if (cur && (cur.name !== want || paused)) stop(paused ? 0.03 : 0.12); // about 400 ms to silence
  if (cur || paused || want === 'none' || !loops[want]) return;
  let from = 0;
  if (resumeAt && resumeAt.name === want) from = resumeAt.at;
  else if (KEEP_PLACE[want] && place[want]) { const four = 4 * 4 * 60 / SONGS[want].bpm, n = Math.round(loops[want].duration / four); from = (Math.ceil(place[want] / four) % n) * four; }
  resumeAt = null; start(want, from, 0.12);
}

// Loops are drawn one after the other while nothing much happens; one that is needed now goes first.
const queue = ['lobby', 'think', 'vote', 'results', 'tense'];
function draw(name) { if (loops[name] || drawing[name] || !canRender) return; const i = queue.indexOf(name); if (i > 0) { queue.splice(i, 1); queue.unshift(name); } pump(); }
function pump() {
  if (busy || !queue.length || !canRender) return;
  const name = queue.shift(); busy = true; drawing[name] = true;
  const done = () => { busy = false; drawing[name] = false; setTimeout(pump, 60); };
  drawLoop(name, RATE, { breathe: weak ? 30 : 8 }).then((d) => {
    const make = ctx || new (W.OfflineAudioContext || W.webkitOfflineAudioContext)(1, 1, d.rate);
    const b = make.createBuffer(2, d.L.length, d.rate); b.getChannelData(0).set(d.L); b.getChannelData(1).set(d.R);
    loops[name] = b; apply(); done();
  }).catch(done);
}
async function prepare() {
  const phone = W.document && W.document.body && W.document.body.classList.contains('phone'); if (phone) queue.length = 0; // phones only need effects
  if (!canRender || !Live) return;
  for (const name of Object.keys(EFFECTS)) {
    fxReady[name] = [];
    for (let k = 0; k < EFFECTS[name].length; k++) try { fxReady[name][k] = await renderEffect(name, k, 44100); } catch (e) { /* stays silent */ }
  }
  pump();
}

// ---------- narrator ----------
/** Says a line on the TV: a recorded host if there is one, else the browser's voice. Resolves when the line is over (or right away if muted). */
export function say(text) { return cue(null, text); }
let clip = null;
const talkDip = (on) => { if (!ctx) return; const p = talkBus.gain, t = ctx.currentTime; p.cancelScheduledValues(t); glide(p, on ? 0.3 : 1, on ? 0.07 : 0.3, t + (on ? 0 : 0.1)); };
function cut() { if (!clip) return; const c = clip; clip = null; try { c.g.gain.setTargetAtTime(0, ctx.currentTime, 0.02); c.s.stop(ctx.currentTime + 0.1); } catch (e) { /* over */ } talkDip(false); c.done(); }
/** Like say, but first looks for a recorded clip by key or numbered group, for example cue('cw_hit', 'Cash dumped Milk'). quiet: say nothing when there is no clip.
 *  names: whose line it is, so a clip like cw_win_dax can play. always: never the general one if there is a personal one. */
export function cue(keys, text, { quiet, names, always } = {}) {
  if (!narrator || muted || !open) { hush(); return Promise.resolve(); }
  const c = running() && !paused ? hosts.find(keys, text, names && Object.assign(names.slice(), { always })) : null;
  if (!c) { if (quiet || !text) return Promise.resolve(); cut(); return voice.say(text); }
  voice.hush(); cut();
  return new Promise((done) => {
    const s = ctx.createBufferSource(), g = gain(out), me = clip = { s, g, done, key: c.key }; s.buffer = c.buffer; s.connect(g); g.gain.value = 1.15; talkDip(true);
    s.onended = () => { g.disconnect(); if (clip === me) { clip = null; talkDip(false); } done(); }; s.start(0, c.at, c.len);
  });
}
export function hush() { cut(); voice.hush(); }
voice.onTalking((on) => { if (!ctx) return; talkBus.gain.cancelScheduledValues(ctx.currentTime); glide(talkBus.gain, on ? 0.3 : 1, on ? 0.07 : 0.3, ctx.currentTime + (on ? 0 : 0.2)); });

// ---------- switches (called on every sync, so doing nothing twice is the point) ----------
export function setMuted(m) { m = !!m; if (m === muted) return; muted = m; if (m) hush(); if (ctx) glide(out.gain, m ? 0 : 1, 0.03); }
export function setNarrator(on) { on = !!on; if (on === narrator) return; narrator = on; if (!on) hush(); }
export function setPaused(p) {
  p = !!p; if (p === paused) return; paused = p; if (p) cut(); voice.pauseVoice(p);
  if (p && cur) resumeAt = { name: cur.name, at: offset() };
  apply();
}
/** For tests and debugging. */
export function audioState() { return { running: running(), open, muted, narrator, paused, want, playing: cur && cur.name, at: cur ? offset() : 0, loops: Object.keys(loops), effects: Object.keys(fxReady).length, voicesOn, tickLevel, clip: clip && clip.key }; }

// Some TVs and settings allow sound right away. Asking a silent <audio> tells us without console warnings.
function probe() {
  if (!Live || !W.Audio) return;
  try {
    const bytes = 'RIFF\x2c\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00\x40\x1f\x00\x00\x40\x1f\x00\x00\x01\x00\x08\x00data\x08\x00\x00\x00\x80\x80\x80\x80\x80\x80\x80\x80';
    const p = new W.Audio('data:audio/wav;base64,' + W.btoa(bytes)).play();
    if (p && p.then) p.then(() => { wake(); check(); if (ctx && !running() && ctx.resume) ctx.resume().then(check, () => {}); }, () => {});
  } catch (e) { /* stays locked until a key press */ }
}
if (Live) { probe(); setTimeout(prepare, 250); }
/** For a game's own sounds: bus() is {ctx, out} once sound works, or null. Draw with synth.js instruments into `out`. */
export function bus() { return running() && !muted ? { ctx, out: fxBus } : null; }
