// The narrator. Every promise from say() resolves, whatever the browser does.
const synth = typeof window !== 'undefined' && window.speechSynthesis && window.SpeechSynthesisUtterance ? (() => { try { return window.parent.speechSynthesis || window.speechSynthesis; } catch (e) { return window.speechSynthesis; } })() : null;
const RATE = 1.08, PITCH = 1.15, LONGEST = 150; // Chrome goes silent after about 15 s of one utterance, so lines are cut well before that

export function clean(text) {
  return String(text == null ? '' : text)
    .replace(/_{2,}/g, ' blank ').replace(/[\u2018\u2019\u02BC]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2026/g, '...').replace(/[\u2013\u2014]/g, ', ')
    .replace(/&/g, ' and ').replace(/\+(?=\d)/g, ' plus ').replace(/@/g, ' at ')
    .replace(/[^A-Za-z0-9\u00C0-\u024F\s.,!?'":;$%()-]/g, ' ')
    .replace(/([!?])[!?]+/g, '$1').replace(/\s+/g, ' ').replace(/\s+([.,!?;:])/g, '$1').replace(/^[\s.,;:!?-]+/, '').trim();
}
/** Cuts a long line at sentences, then commas, then words. */
export function split(text, max = LONGEST) {
  const out = []; let left = text;
  while (left.length > max) {
    const head = left.slice(0, max + 1);
    let cut = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? ')) + 1;
    if (cut < 20) cut = Math.max(head.lastIndexOf(', '), head.lastIndexOf('; '), head.lastIndexOf(': ')) + 1;
    if (cut < 20) cut = head.lastIndexOf(' ');
    if (cut < 1) cut = max;
    out.push(left.slice(0, cut).trim()); left = left.slice(cut).trim();
  }
  if (left) out.push(left);
  return out;
}

const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|zarvox|wobble|fred|junior|kathy|ralph|grandma|grandpa|rocko|shelley|sandy|flo|eddy|reed)\b/i;
const broken = {};
export function pickVoice(list) {
  let best = null, top = -1e9;
  for (let i = 0; i < list.length; i++) {
    const v = list[i], name = v.name || '', lang = String(v.lang || '').replace('_', '-').toLowerCase();
    if (lang.slice(0, 2) !== 'en' || broken[v.voiceURI]) continue;
    let s = lang === 'en-us' ? 12 : lang === 'en-gb' ? 9 : 6;
    if (/natural|neural|premium|enhanced|siri/i.test(name)) s += 40;
    if (/^google/i.test(name)) s += 30;
    if (/samantha|karen|daniel|moira|aria|jenny|guy|zira|ava|allison|tom\b/i.test(name)) s += 15;
    if (/espeak|compact|robot/i.test(name)) s -= 25;
    if (NOVELTY.test(name)) s -= 60;
    if (v.default) s += 3;
    if (v.localService) s += 2;
    if (s > top) { top = s; best = v; }
  }
  return best;
}

let voices = [], line = null, paused = false, onTalk = () => {};
function load() { try { const v = synth.getVoices(); if (v && v.length) voices = v; } catch (e) { /* no voices */ } }
if (synth) { load(); if (synth.addEventListener) synth.addEventListener('voiceschanged', load); else synth.onvoiceschanged = load; }
/** fn(true) when the narrator starts, fn(false) when it is quiet again. */
export function onTalking(fn) { onTalk = fn; }

function finish(L) {
  if (L.done) return;
  L.done = true; clearTimeout(L.timer); L.now = null;
  if (line === L) { line = null; onTalk(false); }
  L.resolve();
}
function silence() { try { synth.cancel(); } catch (e) { /* fine */ } }
function next(L) {
  if (L.done || L !== line || paused) return;
  if (L.i >= L.parts.length) { finish(L); return; }
  const u = new window.SpeechSynthesisUtterance(L.parts[L.i]), voice = pickVoice(voices);
  let over = false, started = false;
  const step = (ok) => { if (over || L.now !== u) return; over = true; clearTimeout(L.timer); if (ok) { L.i++; next(L); } else { silence(); finish(L); } };
  if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
  u.rate = RATE; u.pitch = PITCH; u.volume = 1;
  u.onstart = () => { started = true; };
  u.onend = () => step(true);
  u.onerror = (e) => {
    if (over || L.now !== u) return;
    // An online voice without internet: do not use it again, say this part with another one.
    if (voice && !voice.localService && /network|synthesis|voice/.test((e && e.error) || '') && !broken[voice.voiceURI]) { broken[voice.voiceURI] = true; if (pickVoice(voices)) { over = true; clearTimeout(L.timer); next(L); return; } }
    step(false);
  };
  L.now = u; // also keeps Chrome from losing the utterance to garbage collection
  L.timer = setTimeout(() => step(started && L.i < L.parts.length - 1), 2600 + L.parts[L.i].length * 105);
  onTalk(true);
  try { synth.speak(u); } catch (e) { step(false); }
}

export function say(text) {
  if (!synth) return Promise.resolve();
  hush();
  if (!voices.length) load();
  const parts = split(clean(text));
  if (!voices.length || !parts.length || !/[A-Za-z0-9\u00C0-\u024F]/.test(parts.join(''))) return Promise.resolve();
  return new Promise((resolve) => {
    const L = line = { parts, i: 0, resolve, done: false, timer: 0, now: null };
    if (synth.speaking || synth.pending) silence();
    L.timer = setTimeout(() => next(L), 40); // Chrome drops a line spoken in the same breath as cancel()
  });
}
export function hush() { if (!synth) return; const L = line; if (L) { L.now = null; silence(); finish(L); } }
/** speechSynthesis.pause() is unreliable on TVs and phones: stop, and start the same sentence again later. */
export function pauseVoice(on) {
  if (on === paused) return;
  paused = on;
  const L = line; if (!L || !synth) return;
  clearTimeout(L.timer); L.now = null;
  if (on) { silence(); onTalk(false); } else L.timer = setTimeout(() => next(L), 40);
}
/** Safari only lets a page talk later if it said something during a key press. */
export function primeVoice() { if (!synth || line || !/Apple/.test(navigator.vendor || '')) return; try { const u = new window.SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) { /* fine */ } }
