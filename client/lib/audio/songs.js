// Five original tunes for a 70s couch band. No sound here, only notes, so the test can check them.
// Melodies: note.length in sixteenths ("E5.3"), "-.2" is a rest, bars are split with "|".
// Bass: R root, 5 fifth, 3 third, 7 seventh/sixth, 8 octave, a = half step below the next root.
// Drums: X accent, x normal, o ghost. One letter per bar picks a pattern.
import { hz, midi, rng } from './synth.js';

const CHORDS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m6: [0, 3, 7, 9], dim: [0, 3, 6, 9] };
export function chord(name) {
  const m = /^([A-G][#b]?)(maj7|m7|m6|m|7|dim)?(?:\/([A-G][#b]?))?$/.exec(name);
  if (!m) throw new Error('bad chord ' + name);
  const root = midi(m[1] + '4') % 12, tones = CHORDS[m[2] || ''].map((i) => (root + i) % 12);
  return { name, root, tones, low: m[3] ? midi(m[3] + '4') % 12 : root };
}

export const SONGS = {
  // The couch: a lazy E minor groove, then the lights change for eight bars.
  lobby: {
    bpm: 101, swing: 0.16, gain: 0.36, room: 0.35, key: 'Em', tune: { conga: ['E4', 'B3'] }, swell: [0.88, 0.96, 1, 1.04, 0.9, 1.05],
    chords: 'Em7|A7|Em7|A7|Em7|A7|Cmaj7|B7 | Em7|A7|Em7|A7|G|A7|Cmaj7|B7 | Am7|D7|Gmaj7|Cmaj7|Am7|D7|B7|B7',
    tracks: [
      { id: 'lead', inst: 'fuzz', vol: 0.5, pan: 0.12, mel: `
        -.16 | -.16 | -.16 | -.10 D5.2 E5.2 -.2 | G5.3 E5.3 D5.2 E5.4 -.4 | -.2 G5.2 A5.3 G5.3 E5.2 D5.4 | E5.3 G5.3 B5.6 -.4 | A5.2 F#5.2 D#5.2 B4.6 -.4 |
        G5.3 E5.3 D5.2 E5.4 -.4 | -.2 A5.2 -.1 B5.3 A5.2 G5.2 E5.4 | B5.3 A5.3 G5.2 E5.4 D5.2 E5.2 | C#5.3 E5.3 A5.6 -.4 | B5.4 -.2 A5.2 G5.4 D5.4 | C#5.4 -.2 E5.2 A5.4 G5.4 | E5.2 G5.2 -.2 E5.2 G5.2 B5.4 -.2 | A5.2 -.2 F#5.2 -.2 D#5.2 -.2 B4.4 |
        -.16 | -.16 | -.16 | -.16 | E5.6 C5.2 E5.4 A5.4 | F#5.6 D5.2 A5.8 | B5.2 -.2 B5.2 -.2 A5.2 F#5.2 D#5.4 | -.16` },
      { id: 'air', inst: 'flute', vol: 0.36, pan: -0.3, mel: `
        -.16 | -.16 | -.8 B5.2 A5.2 G5.4 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.12 E6.4 | D6.8 B5.8 | C#6.8 A5.8 | -.16 | -.16 |
        C6.6 A5.2 E5.4 A5.4 | C6.4 D6.4 A5.8 | B5.6 D6.2 G5.8 | B5.4 G5.4 E5.8 | -.16 | -.16 | -.16 | B5.1 -.1 B5.1 -.1 B5.2 D#6.2 F#6.6 -.2` },
      { id: 'keys', inst: 'epiano', vol: 0.2, pan: 0.35, lo: 60, arp: '........ BBBBBBBB AAAAAAAB', pats: { A: '0.2.3.2.1.2.3.1.', B: '..2...3.....1.2.', '.': '' } },
      { id: 'bass', inst: 'slap', vol: 0.68, bass: 'ABABABCD ABABABCD CCCCCCEF', pats: { A: 'R..R..8...7.5.7.', B: 'R..R..8.R...5.a.', C: 'R.....8.R.5...a.', D: 'R...R...8.7.5...', E: 'R..R..R...5.7.8.', F: 'R.R.R.R.8.....a.' } },
      { id: 'comp', inst: 'wah', vol: 0.4, pan: -0.32, comp: '..AAAAAB AAAAAAAB CCCCAAAS', pats: { A: '..x.X..x..x.X.o.', B: '..x.X..xx.x.X.xx', C: '....X..o....X...', S: 'X.X.X.X.X.......', '.': '' } },
    ],
    drums: {
      kick: ['AAAAAAAB AAAAAAAB AAAAAABC', { A: 'X..x....x.X.....', B: 'X..x....x.X..x.x', C: 'X.X.X.X.X.......' }],
      snare: ['AAAAAAAB AAAAAAAB AAAAAAAC', { A: '....X..o.o..X...', B: '....X..o.o..X.xx', C: '........X...x.XX' }],
      hat: ['AAAAAAAA AAAAAAAA BBBBAAA.', { A: 'x.xox.xxx.xox.xo', B: 'x...x...x...x...', '.': '' }],
      conga: ['AAAAAAAA ........ AAAAAAA.', { A: '..x..xx...x.x..x', '.': '' }],
      clap: ['........ .A.A.A.A ........', { A: '............X...', '.': '' }],
    },
  },
  // Reading the rules: electric piano, soft kit.
  think: {
    bpm: 88, swing: 0.14, gain: 0.32, room: 0.6, key: 'D', tune: { conga: ['D4', 'A3'] },
    chords: 'Dmaj7|Bm7|Em7|A7|Dmaj7|Bm7|Gmaj7|A7 | F#m7|Bm7|Em7|A7|Gmaj7|F#m7|Em7|A7',
    tracks: [
      { id: 'lead', inst: 'epiano', vol: 0.52, pan: -0.1, mel: `
        F#5.4 A5.2 C#6.6 -.4 | B5.4 A5.2 F#5.6 -.4 | G5.4 B5.2 D6.4 -.6 | C#6.3 B5.3 A5.2 G5.4 -.4 | F#5.4 A5.2 C#6.6 -.4 | D6.4 B5.2 F#5.6 -.4 | B5.4 A5.2 F#5.4 D5.4 -.2 | E5.8 -.8 |
        A5.3 F#5.3 E5.2 A5.4 -.4 | B5.3 F#5.3 D5.2 B5.4 -.4 | G5.3 E5.3 D5.2 G5.4 -.4 | A5.3 G5.3 E5.2 C#5.4 -.4 | D5.4 F#5.4 B5.8 | C#5.4 E5.4 A5.8 | B4.4 D5.4 G5.8 | A5.6 -.10` },
      { id: 'air', inst: 'flute', vol: 0.24, pan: 0.3, mel: `
        -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.8 C#6.4 E6.4 | C#6.12 -.4 | D6.12 -.4 | B5.12 -.4 | C#6.12 -.4 | -.16 | -.16 | -.16 | -.8 E5.2 G5.2 A5.2 -.2` },
      { id: 'bass', inst: 'slap', vol: 0.46, bass: 'AAAAAAAB AAAAAAAB', pats: { A: 'R......5..R.....', B: 'R.....5...7...a.' } },
      { id: 'comp', inst: 'wah', vol: 0.18, pan: 0.36, comp: '........ AAAAAAAA', pats: { A: '....x.......x..o', '.': '' } },
    ],
    drums: { kick: ['AAAAAAAA AAAAAAAA', { A: 'x.........x.....' }], snare: ['AAAAAAAA AAAAAAAA', { A: '....o.......o...' }], hat: ['AAAAAAAA AAAAAAAA', { A: 'o.o.o.o.o.o.o.oo' }], conga: ['........ AAAAAAAA', { A: '......x...x..x..', '.': '' }] },
  },
  // Pointing fingers: a sneaky bass line that knows something.
  vote: {
    bpm: 96, swing: 0.1, gain: 0.37, room: 0.45, key: 'Cm', tune: { conga: ['G3', 'C4'] },
    chords: 'Cm7|Cm7|Fm7|Fm7|Cm7|Cm7|G7|G7 | Fm7|Cm7|Fm7|Cm7|Dm7|G7|Cm7|G7',
    tracks: [
      { id: 'bass', inst: 'slap', vol: 0.78, bass: 'ABABABCD CBCBCDAE', pats: { A: 'R...R.7.8.7.5...', B: 'R...R.3.5.......', C: 'R...5...8...5...', D: 'R...R...R.5.7.8.', E: 'R.......5...a...' } },
      { id: 'lead', inst: 'flute', vol: 0.4, pan: 0.15, mel: `
        -.16 | -.8 G5.2 Bb5.2 C6.4 | -.16 | -.8 Ab5.2 G5.2 F5.4 | -.16 | -.8 Eb5.2 F5.2 G5.4 | B5.4 -.4 D6.4 -.4 | B5.2 -.2 G5.2 -.2 F5.4 -.4 |
        C6.6 Ab5.2 F5.8 | Eb5.6 G5.2 C6.8 | C6.6 Ab5.2 F5.8 | G5.6 Eb5.2 C5.8 | D5.4 F5.4 A5.8 | G5.4 B5.4 D6.8 | C6.2 -.14 | -.16` },
      { id: 'comp', inst: 'wah', vol: 0.28, pan: -0.3, comp: 'AAAAAAAA AAAAAAAS', pats: { A: '......X.....x...', S: 'X.....X.....X.X.' } },
    ],
    drums: { kick: ['AAAAAAAA AAAAAAAB', { A: 'X.......x.......', B: 'X.......x...x.x.' }], snare: ['........ AAAAAAAA', { A: '....x.......x...', '.': '' }], hat: ['AAAAAAAA AAAAAAAA', { A: 'o.x.o.x.o.x.o.xo' }], conga: ['AAAAAAAA AAAAAAAA', { A: 'x..x..x...x.x...' }] },
  },
  // Chase scene.
  tense: {
    bpm: 132, swing: 0, gain: 0.34, room: 0.35, key: 'Am', tune: { conga: ['A3', 'E4'] }, swell: [0.94, 1, 1.02, 1.08],
    chords: 'Am7|Am7|D7|D7|Am7|Am7|F|E7 | Am7|Am7|C|D7|F|G|E7|E7',
    tracks: [
      { id: 'bass', inst: 'slap', vol: 0.7, bass: 'AAAAAABC AAAABBCC', pats: { A: 'R.8.R.8.7.8.5.7.', B: 'R.8.R.8.R.8.R.8.', C: 'R.8.R.8.5.3.R.a.' } },
      { id: 'lead', inst: 'fuzz', vol: 0.44, pan: 0.15, mel: `
        -.16 | -.16 | -.16 | -.16 | A5.2 -.2 A5.2 G5.2 A5.4 E5.4 | A5.2 -.2 A5.2 G5.2 C6.4 A5.4 | C6.6 A5.2 F5.8 | B5.6 G#5.2 E5.8 |
        -.4 E5.2 G5.2 A5.4 C6.4 | B5.2 A5.2 G5.2 E5.2 A5.8 | G5.4 E5.4 C5.4 G5.4 | F#5.4 D5.4 A5.8 | A5.4 C6.4 F5.8 | B5.4 D6.4 G5.8 | E5.2 -.2 E5.2 -.2 G#5.2 -.2 B5.4 | D6.2 B5.2 G#5.2 E5.2 -.8` },
      { id: 'comp', inst: 'wah', vol: 0.36, pan: -0.32, comp: 'AAAAAAAB AAAAAAAB', pats: { A: 'X.oxo.X.ox.oX.ox', B: 'X.X.X.X.X.X.X.X.' } },
    ],
    drums: { kick: ['AAAAAAAB AAAAAAAB', { A: 'X...X...X...X...', B: 'X...X...X.X.X.X.' }], snare: ['AAAAAAAB AAAAAAAB', { A: '....X.......X..o', B: '....X...x.x.xxXX' }], hat: ['AAAAAAAA AAAAAAAA', { A: 'x.X.x.X.x.X.x.X.' }], conga: ['AAAAAAAA AAAAAAAA', { A: 'x.xx.xx.x.xx.x.x' }] },
  },
  // The winner walks to the good end of the couch.
  results: {
    bpm: 100, swing: 0.18, gain: 0.37, room: 0.4, key: 'G', tune: { conga: ['G3', 'D4'] },
    chords: 'G7|G7|C7|C7|G7|E7|Am7|D7 | G7|G7|C7|C7|G7 E7|Am7 D7|G7|D7',
    tracks: [
      { id: 'lead', inst: 'fuzz', vol: 0.48, pan: 0.1, mel: `
        G5.3 B5.3 D6.4 B5.2 G5.4 | F5.3 G5.3 B5.2 G5.4 -.4 | G5.3 Bb5.3 C6.4 Bb5.2 G5.4 | E5.3 G5.3 C6.6 -.4 | B5.4 D6.2 B5.6 G5.4 | G#5.4 B5.2 E6.6 -.4 | C6.3 A5.3 E5.2 G5.4 A5.4 | F#5.3 A5.3 C6.2 D6.4 -.4 |
        D6.3 B5.3 G5.2 D6.4 -.4 | -.2 D6.2 E6.2 D6.2 B5.4 G5.4 | E6.3 C6.3 G5.2 E6.4 -.4 | -.2 E5.2 G5.2 Bb5.2 C6.4 -.4 | B5.4 D6.4 B5.4 G#5.4 | A5.4 C6.4 A5.4 F#5.4 | G5.2 -.2 G5.2 -.2 B5.2 D6.6 | C6.2 A5.2 F#5.2 D5.2 -.8` },
      { id: 'keys', inst: 'epiano', vol: 0.18, pan: 0.36, lo: 62, arp: '........ AAAAAAAA', pats: { A: '..1...3...2...1.', '.': '' } },
      { id: 'bass', inst: 'slap', vol: 0.68, bass: 'ABABABAB ABABCCAD', pats: { A: 'R..R..8.7...5...', B: 'R..R..3...5.7.a.', C: 'R...8...R...8.a.', D: 'R.R.....5.6.a...'.replace('6', '7') } },
      { id: 'comp', inst: 'wah', vol: 0.4, pan: -0.32, comp: 'AAAAAAAB AAAAAAAB', pats: { A: '....X..x....X.o.', B: 'X..X..X...X.X...' } },
    ],
    drums: { kick: ['AAAAAAAB AAAAAAAB', { A: 'X.....x.x.X.....', B: 'X..x..x...x.x...' }], snare: ['AAAAAAAB AAAAAAAB', { A: '....X..o....X...', B: '....X..o..x.x.XX' }], hat: ['AAAAAAAA AAAAAAAA', { A: 'x.oxx.oxx.oxx.ox' }], clap: ['AAAAAAAA AAAAAAAA', { A: '....x.......x...' }], conga: ['........ AAAAAAAA', { A: '..x..xx...x..xx.', '.': '' }] },
  },
};
const spread = (code) => code.replace(/ /g, '').split('');
const VEL = { X: 1, x: 0.72, o: 0.36 };
// Wood and tin ring at a pitch too. Each tune says which notes (first half of the bar, second half).
const RINGS = { conga: 'C4', knock: 'A5', tin: 'D5', can: 'F4', boing: 'D3' };
export const DRUM_LEVEL = { kick: 0.7, snare: 0.6, conga: 0.34, can: 0.5, hat: 0.6, clap: 0.42, knock: 0.42, tin: 0.26, boing: 0.34, coin: 0.3, pop: 0.42, squeak: 0.24, crash: 0.34 };
const DRUM_PAN = { conga: 0.45, hat: 0.35, knock: -0.4, tin: 0.45, coin: 0.5, pop: -0.5, squeak: 0.5, clap: -0.1, boing: -0.3 };

/** Turns a song into a flat list of events with times in seconds. */
export function compile(name) {
  const S = SONGS[name], step = 60 / S.bpm / 4, r = rng(name.length * 991 + S.bpm);
  const bars = S.chords.split('|').map((b) => b.trim().split(/\s+/).map(chord)), n = bars.length;
  const swell = (i) => (S.swell ? S.swell[Math.floor(i / 64)] : 1); // loudness of each four-bar phrase
  const at = (i) => (i + (i % 2 ? S.swing : 0)) * step;
  const chordAt = (i) => { const b = bars[Math.floor(i / 16) % n]; return b[Math.floor((i % 16) / (16 / b.length))]; };
  const feel = (i) => (i % 4 === 0 ? 1 : i % 2 === 0 ? 0.9 : 0.8) * (0.94 + r() * 0.12); // beats lean in, nobody plays like a machine
  const events = [], lines = {}, warn = [];
  const add = (track, i, steps, v, o) => events.push(Object.assign({ track: track.id, inst: track.inst, bar: Math.floor(i / 16), step: i, t: at(i), len: steps * step * 0.92, v: v * swell(i), pan: track.pan || 0, chord: chordAt(i) }, o));
  const patterns = (track, code, fn) => { const list = spread(code); if (list.length !== n) warn.push(`${name}.${track.id}: ${list.length} patterns for ${n} bars`); list.forEach((k, b) => { const p = track.pats[k]; if (p == null) warn.push(`${name}.${track.id}: no pattern ${k}`); else if (p) { if (p.length !== 16) warn.push(`${name}.${track.id}.${k} is ${p.length} long`); fn(p, b * 16); } }); };
  const near = (pc, lo) => { let m = lo; while (m % 12 !== pc) m++; return m; };
  for (const T of S.tracks) {
    if (T.mel) {
      const list = []; let i = 0;
      T.mel.split('|').forEach((bar, b) => { bar.trim().split(/\s+/).forEach((tok) => { const [a, l] = tok.split('.'), len = Number(l); if (a !== '-') list.push({ i, len, m: midi(a) }); i += len; }); if (i !== (b + 1) * 16) { warn.push(`${name}.${T.id} bar ${b + 1} ends at ${i - b * 16}`); i = (b + 1) * 16; } });
      if (i !== n * 16) warn.push(`${name}.${T.id} has ${i / 16} bars, not ${n}`);
      lines[T.id] = list; list.forEach((x) => add(T, x.i, x.len, T.vol * feel(x.i), { midi: x.m, f: hz(x.m) }));
    } else if (T.harm) { // nearest chord note at least a third below
      lines[T.harm].forEach((x) => { const c = chordAt(x.i); let m = x.m - 3; while (c.tones.indexOf(m % 12) < 0) m--; add(T, x.i, x.len, T.vol * feel(x.i), { midi: m, f: hz(m) }); });
    } else if (T.bass) {
      patterns(T, T.bass, (p, o) => { for (let k = 0; k < 16; k++) if (p[k] !== '.') {
        const i = o + k, c = chordAt(i), R = near(c.low, 40), third = c.tones[1], fifth = c.tones[2], sev = c.tones[3] == null ? (c.root + 9) % 12 : c.tones[3];
        const next = near(chordAt((Math.floor(i / 16) + (bars[Math.floor(i / 16)].length > 1 && k < 8 ? 0.5 : 1)) * 16).low, 40);
        const m = { R, 8: R + 12, 5: c.low === c.root ? near(fifth, 40) : near(c.root, 40), 3: near(third, 40), 7: near(sev, 40), a: next - 1 }[p[k]];
        let gap = 1; while (k + gap < 16 && p[k + gap] === '.') gap++;
        add(T, i, Math.min(gap, 4), T.vol * feel(i), { midi: m, f: hz(m), approach: p[k] === 'a' });
      } });
    } else if (T.comp) {
      patterns(T, T.comp, (p, o) => { for (let k = 0; k < 16; k++) if (VEL[p[k]]) { const c = chordAt(o + k), t = c.tones.length > 3 ? c.tones.slice(1) : c.tones, ms = t.map((x) => near(x, 55)).sort((a, b) => a - b); add(T, o + k, T.len || 1.1, T.vol * VEL[p[k]] * feel(o + k), { midis: ms, fs: ms.map(hz) }); } });
    } else if (T.arp) {
      patterns(T, T.arp, (p, o) => { for (let k = 0; k < 16; k++) if (p[k] !== '.') { const c = chordAt(o + k), ms = c.tones.map((x) => near(x, T.lo)).sort((a, b) => a - b), d = Number(p[k]), m = ms[d % ms.length] + (d >= ms.length ? 12 : 0); add(T, o + k, 1.6, T.vol * feel(o + k), { midi: m, f: hz(m) }); } });
    }
  }
  const pitchOf = (id, k) => { const t = S.tune && S.tune[id]; return t ? hz(midi(t[k >= 8 && t[1] ? 1 : 0])) / hz(midi(RINGS[id])) : 1; };
  Object.keys(S.drums).forEach((id) => patterns({ id, pats: S.drums[id][1] }, S.drums[id][0], (p, o) => { for (let k = 0; k < 16; k++) if (VEL[p[k]]) add({ id, inst: id, pan: DRUM_PAN[id] || 0 }, o + k, 1, DRUM_LEVEL[id] * VEL[p[k]] * (0.92 + r() * 0.16), { drum: true, rate: pitchOf(id, k) }); }));
  return { name, bars: n, bar: step * 16, step, seconds: step * 16 * n, gain: S.gain, room: S.room, key: S.key, events, warn };
}
