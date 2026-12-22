// node test/audio-check.mjs [--wav /tmp/junk-audio] [--quick]
// Draws every tune and effect in headless Chrome and measures it: peaks, loudness, balance, silence, loop seams,
// DC, note pitches, rhythm, tune against chords. Then plays the real audio.js through a session. Exit code 1 if anything is off.
import { createRequire } from 'node:module';
import { mkdir, writeFile, open, unlink, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const WAV = arg('wav', ''), QUICK = process.argv.includes('--quick'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const bad = []; const check = (ok, msg) => { if (!ok) bad.push(msg); return ok ? '' : ' <--'; };
const db = (x) => 20 * Math.log10(Math.max(x, 1e-9)), f1 = (x) => (x >= 0 ? ' ' : '') + x.toFixed(1);

const LOCK = '/tmp/junk-shots.lock';
for (;;) { try { await (await open(LOCK, 'wx')).close(); break; } catch { try { if (Date.now() - (await stat(LOCK)).mtimeMs > 8 * 60e3) await unlink(LOCK); } catch { /* gone */ } await wait(500); } }
let browser;
const cleanup = async () => { try { await browser?.close(); } catch { /* */ } await unlink(LOCK).catch(() => {}); };
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, async () => { await cleanup(); process.exit(1); });

// ---------- measuring ----------
/** K-weighted loudness (ITU-R BS.1770, no gating): whole thing and loudest 400 ms. */
function loudness(chs, sr) {
  const biquad = (x, [b0, b1, b2, a1, a2]) => { const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  let K = Math.tan(Math.PI * 1681.97 / sr), Q = 0.7072; const Vh = 10 ** (3.99984 / 20), Vb = Vh ** 0.49967; let a0 = 1 + K / Q + K * K;
  const shelf = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  K = Math.tan(Math.PI * 38.135 / sr); Q = 0.50033; a0 = 1 + K / Q + K * K;
  const hp = [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  const n = chs[0].length, p = new Float64Array(n + 1); const ys = chs.map((x) => biquad(biquad(x, shelf), hp));
  const w = chs.length === 1 ? 2 : 1; // a mono effect comes out of both speakers
  for (let i = 0; i < n; i++) { let s = 0; for (const y of ys) s += y[i] * y[i]; p[i + 1] = p[i] + s * w; }
  const L = (a, b) => -0.691 + 10 * Math.log10(Math.max((p[b] - p[a]) / (b - a), 1e-12)), win = Math.min(n, Math.round(sr * 0.4)); let top = -200; const bars = [];
  for (let i = 0; i + win <= n; i += win >> 2) top = Math.max(top, L(i, i + win));
  return { all: L(0, n), top, part: (a, b) => L(Math.round(a * sr), Math.min(n, Math.round(b * sr))), bars };
}
const stats = (x) => { let pk = 0, sum = 0, sq = 0; for (const v of x) { pk = Math.max(pk, Math.abs(v)); sum += v; sq += v * v; } return { pk, dc: sum / x.length, rms: Math.sqrt(sq / x.length) }; };
/** Pitch at a moment by normalized autocorrelation around the expected period; returns cents away from the expected note. */
function cents(x, sr, t, len, f) {
  const n = Math.min(Math.round(sr * Math.min(len, 0.16)), Math.round(sr * 0.16)), s = Math.round(t * sr), lo = sr / f / 1.12, hi = sr / f * 1.12; let best = -2, at = 0; const c = (lag) => { let a = 0, b = 0, d = 0; for (let i = s; i < s + n; i++) { const u = x[i] || 0, v = x[i + lag] || 0; a += u * v; b += u * u; d += v * v; } return a / Math.sqrt(b * d + 1e-20); };
  for (let l = Math.floor(lo); l <= Math.ceil(hi); l++) { const v = c(l); if (v > best) { best = v; at = l; } }
  const y0 = c(at - 1), y1 = c(at), y2 = c(at + 1), p = at + (y0 - y2) / (2 * (y0 - 2 * y1 + y2) || 1);
  return { off: 1200 * Math.log2(sr / p / f), sure: best };
}
function wav(chs, sr) { const n = chs[0].length, C = chs.length, b = Buffer.alloc(44 + n * C * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * C * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(C, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * C * 2, 28); b.writeUInt16LE(C * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * C * 2, 40); let o = 44; for (let i = 0; i < n; i++) for (const c of chs) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, c[i])) * 32767), o); o += 2; } return b; }

try {
  // Bundled with the same language target as the real build.
  const out = await build({
    stdin: { resolveDir: ROOT, contents: `export * as audio from './client/lib/audio.js'; export * as synth from './client/lib/audio/synth.js'; export { SONGS, compile } from './client/lib/audio/songs.js'; export { drawLoop } from './client/lib/audio/loops.js'; export * as fx from './client/lib/audio/effects.js'; export * as voice from './client/lib/audio/voice.js';` },
    bundle: true, write: false, format: 'iife', globalName: 'JD', target: ['es2017', 'chrome60', 'safari12'], supported: { destructuring: true }, logLevel: 'error',
  });
  const code = out.outputFiles[0].text;
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--no-proxy-server'] });
  const page = await browser.newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('error: ' + e.message)); page.on('console', (m) => logs.push(m.type() + ': ' + m.text()));
  const pull = async (fn, a) => { // floats come over as base64
    const r = await page.evaluate(`(async (a) => { const r = await (${fn})(a); const b64 = (f) => { const u = new Uint8Array(f.buffer, f.byteOffset, f.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }; r.chs = r.chs.map(b64); return r; })(${JSON.stringify(a)})`);
    r.chs = r.chs.map((s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }); return r;
  };
  await page.goto('about:blank');
  await page.addScriptTag({ content: code });
  if (WAV) await mkdir(WAV, { recursive: true });

  // ---------- effects ----------
  const effects = await page.evaluate(() => Object.keys(JD.fx.EFFECTS).map((n) => [n, JD.fx.EFFECTS[n].length]));
  const NAMES = 'join submit tick timeup reveal vote point win whoosh buzz ding drumroll pop boing zap powerdown'.split(' ');
  check(NAMES.every((n) => effects.some((e) => e[0] === n)), 'an effect is missing');
  console.log('effect        len  peak dBFS  loud(400ms)  DC');
  for (const [n, k] of effects) for (let v = 0; v < k; v++) {
    const r = await pull(`async ([n, v]) => { const b = await JD.fx.renderEffect(n, v, 44100); return { chs: [b.getChannelData(0)] }; }`, [n, v]);
    const x = r.chs[0], s = stats(x), L = loudness(r.chs, 44100); let end = x.length - 1; while (end > 0 && Math.abs(x[end]) < 0.001) end--;
    let first = 0; while (first < x.length && Math.abs(x[first]) < 0.02) first++;
    // Ones that fire a lot sit lower; the big moments may be louder.
    const [lo, hi] = { tick: [-27, -16], pop: [-24, -18], submit: [-24, -18], win: [-16, -11], whoosh: [-23, -17] }[n] || [-20, -13];
    console.log(`${(n + (k > 1 ? v : '')).padEnd(11)} ${(end / 44100).toFixed(2)}  ${f1(db(s.pk))}${check(db(s.pk) < -0.5, `${n} peaks at ${f1(db(s.pk))} dBFS`)}   ${f1(L.top)}${check(L.top > lo && L.top < hi, `${n}${v} loudness ${f1(L.top)} is outside ${lo}..${hi}`)}   ${s.dc.toFixed(5)}${check(Math.abs(s.dc) < 0.002, `${n} has DC`)}`);
    check(first / 44100 < 0.06, `${n} starts late (${Math.round(first / 44.1)} ms)`); check(Math.abs(x[x.length - 1]) < 0.002, `${n} is cut off at the end`);
    if (n === 'drumroll') { check(end / 44100 > 1.5 && end / 44100 < 1.9, 'drumroll length'); check(L.part(1.2, 1.55) > L.part(0, 0.4) + 6, 'drumroll does not grow'); }
    if (WAV) await writeFile(path.join(WAV, `sfx-${n}${k > 1 ? v : ''}.wav`), wav(r.chs, 44100));
  }

  // ---------- tunes ----------
  console.log('\ntune      bars  sec   peak dBFS  loudness  bar range  draw ms  seam');
  const LEVELS = { lobby: [-22, -18], think: [-30, -25], vote: [-22, -18], tense: [-23, -18], results: [-21, -16] };
  for (const n of Object.keys(LEVELS)) {
    const S = await page.evaluate((n) => { const c = JD.compile(n); return { bars: c.bars, bar: c.bar, step: c.step, seconds: c.seconds, warn: c.warn, events: c.events.map((e) => ({ track: e.track, inst: e.inst, drum: !!e.drum, step: e.step, t: e.t, len: e.len, midi: e.midi, f: e.f, approach: e.approach, chord: e.chord })) }; }, n);
    S.warn.forEach((w) => bad.push(w)); check(S.bars >= 16, `${n} is shorter than 16 bars`);
    const r = await pull(`async (n) => { const t = performance.now(), d = await JD.drawLoop(n, 32000); return { ms: performance.now() - t, chs: [d.L, d.R] }; }`, n);
    const [L, R] = r.chs, sl = stats(L), sr = stats(R), pk = Math.max(sl.pk, sr.pk), loud = loudness(r.chs, 32000), size = L.length;
    const perBar = []; for (let b = 0; b < S.bars; b++) perBar.push(loud.part(b * S.bar, (b + 1) * S.bar));
    // Seam: the jump across the loop point compared with the biggest jump right next to it.
    let near = 0; for (let i = 1; i < 320; i++) near = Math.max(near, Math.abs(L[size - i] - L[size - i - 1])); const seam = Math.abs(L[0] - L[size - 1]);
    console.log(`${n.padEnd(8)}  ${S.bars}  ${S.seconds.toFixed(1)}  ${f1(db(pk))}${check(db(pk) < -1.5, `${n} peaks at ${f1(db(pk))}`)}     ${f1(loud.all)}${check(loud.all > LEVELS[n][0] && loud.all < LEVELS[n][1], `${n} loudness ${f1(loud.all)}`)}   ${f1(Math.min(...perBar))} to ${f1(Math.max(...perBar))}  ${Math.round(r.ms)}   ${seam.toFixed(4)} (nearby ${near.toFixed(4)})${check(seam <= near * 1.5 + 0.003, `${n} clicks at the loop point`)}`);
    check(Math.abs(sl.dc) < 0.001 && Math.abs(sr.dc) < 0.001, `${n} has DC`); check(Math.min(...perBar) > loud.all - 14, `${n} has a nearly empty bar`); check(Math.abs(db(sl.rms / sr.rms)) < 2, `${n} leans to one side`); check(Math.abs(size / 32000 - S.seconds) < 0.001, `${n} is not a whole number of bars`);
    if (n === 'tense') { const q = [0, 4, 8, 12].map((b) => loud.part(b * S.bar, (b + 4) * S.bar)); console.log('          tense by four bars:', q.map(f1).join(' ')); check(q[1] > q[0] && q[2] > q[1] && q[3] > q[2] - 0.3, 'tense does not build'); }
    if (WAV) await writeFile(path.join(WAV, `music-${n}.wav`), wav(r.chs, 32000));

    // Tune against chords: on a beat or held, a note must be in the chord or a mild color (6th, 9th).
    const tonal = S.events.filter((e) => e.midi && !e.drum); let inn = 0, clash = 0;
    for (const e of tonal) { const pc = e.midi % 12; if (e.chord.tones.includes(pc)) { inn++; continue; } if (e.approach) continue; const up = (pc - e.chord.root + 12) % 12, strong = e.step % 4 === 0 || e.len > S.step * 3.2; if (strong && ![2, 9].includes(up)) { clash++; bad.push(`${n}.${e.track} bar ${Math.floor(e.step / 16) + 1} step ${e.step % 16}: clashes with ${e.chord.name}`); } }
    // Voices that sound together must not grind (half step or tritone-free is too strict for blues, so only half steps).
    const top = tonal.filter((e) => e.track !== 'bass' && !e.approach); let grind = 0; for (const a of top) for (const b of top) if (a.track < b.track && Math.min(a.t + a.len, b.t + b.len) - Math.max(a.t, b.t) > S.step * 1.5 && [1, 13].includes(Math.abs(a.midi - b.midi)) && !(a.chord.tones.includes(a.midi % 12) && a.chord.tones.includes(b.midi % 12))) { grind++; bad.push(`${n}: ${a.track} and ${b.track} rub in bar ${Math.floor(a.step / 16) + 1}`); }
    let line = `          notes in chord ${Math.round(100 * inn / tonal.length)}%, clashes ${clash}, rubs ${grind}`;
    if (!QUICK) { // Each tune line alone: is the pitch that comes out the pitch that was written, and is it on time?
      for (const tr of [...new Set(tonal.filter((e) => !e.f || !['tine'].includes(e.inst) || e.track !== 'arp').map((e) => e.track))]) {
        const solo = await pull(`async ([n, t]) => { const d = await JD.drawLoop(n, 32000, { only: [t] }); return { chs: [d.L] }; }`, [n, tr]), x = solo.chs[0], ev = tonal.filter((e) => e.track === tr); let off = [], wrong = 0, late = [];
        const env = (a, b) => { let s = 0; for (let i = Math.round(a * 32000); i < b * 32000; i++) s += (x[i] || 0) ** 2; return s; };
        for (const e of ev) {
          const c = cents(x, 32000, e.t + Math.min(0.06, e.len * 0.45), Math.max(0.05, e.len * 0.6), e.f); if (c.sure > 0.6) { off.push(c.off); if (Math.abs(c.off) > 45) wrong++; }
          const before = env(Math.max(0, e.t - 0.012), e.t - 0.002), after = env(e.t, e.t + 0.02); late.push(after > before * 0.7 ? 1 : 0);
        }
        off.sort((a, b) => a - b); const mid = off[off.length >> 1];
        line += `\n          ${tr.padEnd(6)} ${ev.length} notes, median ${f1(mid)} cents, ${wrong} off pitch, ${Math.round(100 * late.reduce((a, b) => a + b, 0) / late.length)}% on time, ${f1(loudness(solo.chs, 32000).all)} LUFS`;
        check(Math.abs(mid) < 15, `${n}.${tr} is out of tune`); check(wrong <= ev.length * 0.06, `${n}.${tr}: ${wrong} wrong pitches`); check(off.length > ev.length * 0.8, `${n}.${tr}: pitch unclear`);
      }
    }
    console.log(line);
  }

  // ---------- worst case through the limiter ----------
  const mix = await pull(`async () => { const d = await JD.drawLoop('results', 44100), fx = []; for (const n of ['win', 'timeup', 'reveal', 'buzz', 'drumroll', 'boing', 'zap', 'ding']) fx.push(await JD.fx.renderEffect(n, 0, 44100));
    const b = await JD.synth.render(2, 6, 44100, (c) => { const m = JD.synth.master(c); const play = (buf, t) => { const s = c.createBufferSource(); s.buffer = buf; s.connect(m); s.start(t); }; const mb = c.createBuffer(2, d.L.length, 44100); mb.getChannelData(0).set(d.L); mb.getChannelData(1).set(d.R); play(mb, 0); fx.forEach((f) => play(f, 2)); }); return { chs: [b.getChannelData(0), b.getChannelData(1)] }; }`);
  const mp = db(Math.max(stats(mix.chs[0]).pk, stats(mix.chs[1]).pk)), clean = await pull(`async () => { const d = await JD.drawLoop('results', 44100); const b = await JD.synth.render(2, 6, 44100, (c) => { const m = JD.synth.master(c), s = c.createBufferSource(), mb = c.createBuffer(2, d.L.length, 44100); mb.getChannelData(0).set(d.L); mb.getChannelData(1).set(d.R); s.buffer = mb; s.connect(m); s.start(0); }); return { chs: [b.getChannelData(0), d.L.slice(0, 6 * 44100)] }; }`);
  const thru = db(stats(clean.chs[0]).rms) - db(stats(clean.chs[1]).rms);
  console.log(`\nresults + 8 effects at once through the limiter: peak ${f1(mp)} dBFS${check(mp < -0.5, 'the master clips')}; music alone changes by ${f1(thru)} dB`); check(Math.abs(thru) < 3, 'the limiter changes normal music too much');

  // ---------- narrator text ----------
  const T = await page.evaluate(() => ({ a: JD.voice.clean('The worst gift is ____.'), b: JD.voice.clean('*Wow*~ #1 \u{1F600} \u201Chi\u201D & bye_now ______?!'), long: JD.voice.split(JD.voice.clean('This is a sentence, with a comma. '.repeat(20))), blob: JD.voice.split('x'.repeat(400)).map((s) => s.length) }));
  check(T.a === 'The worst gift is blank.', 'blank: ' + T.a); check(T.b === 'Wow 1 "hi" and bye now blank?', 'symbols: ' + T.b); check(T.long.every((s) => s.length <= 151 && /[.]$/.test(s)), 'long lines are cut badly'); check(Math.max(...T.blob) <= 151, 'unbroken text is not cut');

  // ---------- the real thing ----------
  await browser.close();
  const session = async (label, before, run, policy = 'document-user-activation-required') => {
    browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--autoplay-policy=' + policy] });
    const p = await browser.newPage(), out = []; p.on('pageerror', (e) => out.push(e.message)); p.on('console', (m) => { if (/error|warning/.test(m.type())) out.push(m.text()); });
    await p.goto('about:blank'); if (before) await p.evaluate(before); await p.addScriptTag({ content: code });
    try { await run(p); } catch (e) { bad.push(`${label}: ${e.message.split('\n')[0]}`); }
    out.forEach((o) => bad.push(`${label} console: ${o}`)); await browser.close(); console.log('session:', label, 'done');
  };
  const st = (p) => p.evaluate(() => JD.audio.audioState());
  const until = async (p, f, ms = 60000) => { for (let t = 0; t < ms; t += 100) { const s = await st(p); if (f(s)) return s; await wait(100); } throw new Error('timed out: ' + f); };
  // A pretend narrator: speaks 60 characters in about a second, and can be told to hang.
  const FAKE = `(() => { let cur = null; const vs = [{ name: 'Zarvox', lang: 'en-US', voiceURI: 'z', localService: true }, { name: 'Anna', lang: 'de-DE', voiceURI: 'a', localService: true }, { name: 'Google US English', lang: 'en-US', voiceURI: 'g', localService: false }]; window.said = []; window.hang = false; const s = { speaking: false, pending: false, getVoices: () => vs, addEventListener() {}, speak(u) { said.push([u.text, u.voice && u.voice.name]); s.speaking = true; cur = u; if (window.hang) return; setTimeout(() => { if (cur === u) { u.onstart && u.onstart({}); } }, 10); u.t = setTimeout(() => { if (cur === u) { s.speaking = false; cur = null; u.onend && u.onend({}); } }, u.text.length * 17); }, cancel() { const u = cur; cur = null; s.speaking = false; if (u) { clearTimeout(u.t); setTimeout(() => u.onerror && u.onerror({ error: 'interrupted' }), 5); } } }; Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; })()`;
  await session('normal evening', FAKE, async (p) => {
    let s = await st(p); check(!s.running && await p.evaluate(() => JD.audio.locked()), 'should start locked');
    await p.evaluate(() => { window.un = 0; JD.audio.onUnlock(() => { window.un++; }); JD.audio.music('lobby'); JD.audio.sfx('join'); document.addEventListener('keydown', () => JD.audio.unlock()); });
    await p.keyboard.press('a'); s = await until(p, (x) => x.running && x.playing === 'lobby'); check(await p.evaluate(() => window.un === 1 && !JD.audio.locked()), 'onUnlock did not run once');
    const a = s.at; await p.evaluate(() => { for (let i = 0; i < 20; i++) JD.audio.music('lobby'); }); await wait(500); s = await st(p); check(s.at > a + 0.3 && s.at < a + 2, 'music restarted on sync');
    await until(p, (x) => x.loops.length === 5 && x.effects === 16);
    await p.evaluate(() => { for (const n of ['pop', 'submit', 'join', 'pop', 'tick', 'constructor', 'nope']) JD.audio.sfx(n); }); s = await st(p); check(s.voicesOn === 4, `expected 4 effects playing, got ${s.voicesOn}`);
    for (let i = 0; i < 4; i++) { await wait(300); await p.evaluate(() => JD.audio.sfx('tick')); } s = await st(p); check(s.tickLevel === 4, 'tick does not get heavier'); await wait(1200); s = await st(p); check(s.voicesOn === 0, 'effects are not cleaned up');
    await p.evaluate(() => JD.audio.music('think')); await wait(3000); s = await st(p); check(s.playing === 'think', 'think not playing');
    await p.evaluate(() => JD.audio.setPaused(true)); const at = s.at; await wait(1500); check((await st(p)).playing === null, 'pause did not stop music'); await p.evaluate(() => JD.audio.setPaused(false)); await wait(200); s = await st(p); check(s.playing === 'think' && Math.abs(s.at - at) < 0.7, `resume jumped from ${at} to ${s.at}`);
    await p.evaluate(() => JD.audio.music('none')); await wait(100); await p.evaluate(() => JD.audio.music('think')); await wait(150); s = await st(p); check(s.at > 5, 'think starts from the same opening again');
    await p.evaluate(() => { JD.audio.music('results'); JD.audio.sfx('win'); }); await wait(1000); s = await st(p); check(s.playing === 'results' && s.at === 0, 'results should wait for the fanfare'); await wait(2000); s = await st(p); check(s.at > 0.2 && s.at < 1.2, 'results did not follow the fanfare: ' + s.at);
    const talk = (js) => p.evaluate(`(async () => { const t = performance.now(); await ${js}; return performance.now() - t; })()`);
    let ms = await talk(`JD.audio.say('The worst thing to find in a drawer is ____.')`); check(ms > 300 && ms < 2500, 'say took ' + ms); check(await p.evaluate(() => said[0][0].includes('blank') && said[0][1] === 'Google US English'), 'wrong voice or text');
    ms = await talk(`(() => { const a = JD.audio.say('A first line that is long enough to be cut off by another.'); setTimeout(() => JD.audio.say('Second.'), 200); return a; })()`); check(ms < 500, 'a replaced line did not resolve');
    ms = await talk(`(() => { const a = JD.audio.say('Hush this line please, it is long and nobody wants to hear all of it.'); setTimeout(JD.audio.hush, 200); return a; })()`); check(ms < 400, 'hush did not resolve');
    ms = await talk(`(() => { const a = JD.audio.say('A line with a pause in the middle of everything.'); setTimeout(() => JD.audio.setPaused(true), 200); setTimeout(() => JD.audio.setPaused(false), 1400); return a; })()`); check(ms > 1900 && ms < 4000, 'pause during speech: ' + ms);
    ms = await talk(`(() => { hang = true; return JD.audio.say('Broken browser.'); })()`); check(ms > 2000 && ms < 6000, 'safety timeout: ' + ms); await p.evaluate(() => { hang = false; });
    await p.evaluate(() => JD.audio.setNarrator(false)); check(await talk(`JD.audio.say('Quiet')`) < 60, 'narrator off should resolve at once'); await p.evaluate(() => { JD.audio.setNarrator(true); JD.audio.setMuted(true); }); check(await talk(`JD.audio.say('Quiet')`) < 60, 'muted should resolve at once');
  });
  await session('sound allowed right away', '', async (p) => { await p.evaluate(() => JD.audio.music('lobby')); await until(p, (x) => x.playing === 'lobby'); check(!(await p.evaluate(() => JD.audio.locked())), 'still says locked'); }, 'no-user-gesture-required');
  await session('no voices', '', async (p) => { await p.evaluate(() => { document.addEventListener('keydown', () => JD.audio.unlock()); }); await p.keyboard.press('a'); check(await p.evaluate(async () => { const t = performance.now(); await JD.audio.say('Hello there'); return performance.now() - t; }) < 200, 'no voices should resolve at once'); });
  await session('no audio at all', `['AudioContext', 'webkitAudioContext', 'OfflineAudioContext', 'webkitOfflineAudioContext', 'speechSynthesis', 'Audio'].forEach((k) => Object.defineProperty(window, k, { value: undefined }))`, async (p) => { check(await p.evaluate(async () => { const a = JD.audio; let n = 0; a.onUnlock(() => n++); a.unlock(); a.music('lobby'); a.sfx('win'); a.setPaused(true); a.setPaused(false); a.setMuted(true); a.setMuted(false); a.setNarrator(true); await a.say('Hi'); a.hush(); await new Promise((r) => setTimeout(r, 400)); return n === 1 && !a.locked(); }), 'no-audio browser misbehaves'); });
  await session('old webkit', `(() => { const A = window.AudioContext, O = window.OfflineAudioContext; class W extends A { resume() { super.resume(); } } class X extends O { startRendering() { super.startRendering(); } } window.AudioContext = undefined; window.OfflineAudioContext = undefined; window.webkitAudioContext = W; window.webkitOfflineAudioContext = X; })()`, async (p) => { await p.evaluate(() => { JD.audio.music('vote'); document.addEventListener('keydown', () => JD.audio.unlock()); }); await p.keyboard.press('a'); await until(p, (x) => x.playing === 'vote'); });
  logs.filter((l) => /^(error|warning)/.test(l)).forEach((l) => bad.push('page ' + l));
} finally { await cleanup(); }
console.log(bad.length ? '\nPROBLEMS:\n' + [...new Set(bad)].join('\n') : '\nAll good.');
process.exit(bad.length ? 1 : 0);
