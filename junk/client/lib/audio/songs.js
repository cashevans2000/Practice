// Five original tunes for a junk band. No sound here, only notes, so the test can check them.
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
  // Ragtime changes, sixteenth swing, 24 bars: tune, answer, bridge with a stop.
  lobby: {
    bpm: 112, swing: 0.2, gain: 0.38, room: 0.5, key: 'C', tune: { knock: ['G5', 'C6'], tin: ['D5'], boing: ['G2'] }, swell: [0.9, 0.95, 0.97, 1.03, 0.92, 1.06],
    chords: 'C|C|A7|A7|D7|G7|C|G7 | C|E7|A7|A7|D7|G7|C F7|C G7 | F|F#dim|C/G|A7|D7|D7|G7|G7',
    tracks: [
      { id: 'lead', inst: 'kazoo', vol: 0.5, pan: 0.1, mel: `
        G4.2 C5.2 E5.3 G5.3 E5.2 C5.2 -.2 | A5.3 G5.3 E5.2 G5.4 -.4 | G5.3 E5.3 C#5.2 E5.4 -.4 | C#5.2 E5.2 G5.3 A5.3 G5.2 E5.4 |
        F#5.3 A5.3 F#5.2 D5.2 F#5.2 A5.2 C6.2 | B5.3 G5.3 F5.2 D5.4 -.4 | E5.2 E5.2 D5.2 C5.3 A4.3 C5.2 -.2 | -.16 |
        -.2 C5.2 E5.2 G5.2 A5.3 G5.3 E5.2 | G#5.3 E5.3 B4.2 D5.2 E5.2 -.4 | -.2 A4.2 C#5.2 E5.2 G5.3 F#5.3 E5.2 | C#5.3 E5.3 A5.2 G5.4 E5.4 |
        F#5.2 F#5.2 A5.3 F#5.3 D5.2 C5.4 | B4.2 D5.2 G5.3 F5.3 D5.2 B4.4 | C5.3 E5.3 G5.2 A5.2 F5.2 Eb5.4 | E5.3 C5.3 -.2 -.8 |
        -.16 | -.16 | -.16 | -.16 | A5.3 F#5.3 D5.2 A5.3 F#5.3 D5.2 | C6.3 A5.3 F#5.2 A5.4 -.4 | G5.1 -.3 F5.1 -.3 D5.1 -.3 B4.1 -.3 | G4.2 B4.2 D5.2 B4.2 D5.2 F5.2 G5.4` },
      { id: 'toy', inst: 'tine', vol: 0.42, pan: -0.35, mel: `
        -.16 | -.12 E5.2 G5.2 | -.12 E5.2 C#5.2 | -.16 | -.16 | -.12 B5.2 G5.2 | -.16 | -.4 G4.2 B4.2 D5.2 F5.2 G5.2 -.2 |
        -.14 E5.2 | -.12 G#5.2 B5.2 | -.16 | -.12 C#6.2 A5.2 | -.12 F#5.2 A5.2 | -.12 D6.2 B5.2 | -.16 | -.8 G5.2 F5.2 D5.2 B4.2 |
        C5.2 F5.2 A5.4 C6.2 A5.2 F5.4 | C5.2 F#5.2 A5.4 C6.2 A5.2 F#5.4 | C5.2 E5.2 G5.4 C6.2 G5.2 E5.4 | C#5.2 E5.2 G5.4 A5.2 G5.2 E5.4 |
        -.16 | -.12 F#5.2 A5.2 | G5.1 -.3 F5.1 -.3 D5.1 -.3 B4.1 -.3 | -.16` },
      { id: 'bass', inst: 'tub', vol: 0.66, bass: 'ABABABAC ABABABDD ABABABSC', pats: { A: 'R.....R.5.....5.', B: 'R.....R.5...3.a.', C: 'R...5...R.3.5.a.', D: 'R.....5.R...5.a.', S: 'R...R...R...R...' } },
      { id: 'comp', inst: 'strum', vol: 0.4, pan: 0.3, comp: 'AAAAAAAB AAAAAAAB CCCCAAS.', pats: { A: '....X..x....X.x.', B: '....X.......X...', C: '..x.X.x...x.X.x.', S: 'X...X...X...X...', '.': '' } },
    ],
    drums: {
      kick: ['AAAAAAAB AAAAAAAB AAAAAASC', { A: 'X.....x.X.......', B: 'X.......X.x.x...', S: 'X...X...X...X...', C: 'X.......X...X.X.' }],
      can: ['AAABAAAC AAABAAAC AAABAA.D', { A: '....X..o....X...', B: '....X..o....X..x', C: '....X.....xoX.xx', D: '....X...x.x.xxXX', '.': '' }],
      hat: ['AAAAAAAA AAAAAAAA BBBBBB.B', { A: 'x.oox.oox.oox.oo', B: 'o.x.o.x.o.x.o.x.', '.': '' }],
      knock: ['..A...AB ..A...A. ABABAB..', { A: '......x..x..x...', B: 'x..x..x...x.....', '.': '' }],
      boing: ['.......A ........ .......A', { A: '..........x.....', '.': '' }],
      coin: ['........ .......A ........', { A: '......x.........', '.': '' }],
      pop: ['........ ........ AAAABB..', { A: '......x.......x.', B: '..x...x...x...x.', '.': '' }],
      squeak: ['.....A.. .....A.. ........', { A: '............x.x.', '.': '' }],
    },
  },

  // Quiet: people are reading and typing. Toy piano and blown bottles, lots of air. 24 bars.
  think: {
    bpm: 92, swing: 0.12, gain: 0.3, room: 0.8, key: 'F', tune: { knock: ['C6', 'A5'] },
    chords: 'Fmaj7|Dm7|Gm7|C7|Fmaj7|Dm7|Bbmaj7|C7 | Am7|Dm7|Gm7|C7|F|F7|Bb|Bbm6 | Fmaj7|D7|Gm7|C7|Am7|Dm7|Gm7 C7|C7',
    tracks: [
      { id: 'lead', inst: 'tine', vol: 0.5, pan: -0.15, mel: `
        A4.4 C5.2 E5.6 -.4 | D5.4 C5.2 A4.6 -.4 | Bb4.4 D5.2 F5.6 -.4 | E5.4 D5.2 C5.2 -.8 | A4.4 C5.2 F5.6 G5.2 -.2 | A5.6 F5.2 D5.4 -.4 | F5.4 D5.2 Bb4.4 A4.2 -.4 | G4.4 Bb4.2 C5.6 -.4 |
        -.16 | -.12 A5.2 F5.2 | -.16 | -.12 C5.2 E5.2 | -.16 | -.12 C5.2 A4.2 | -.16 | -.8 Db5.2 -.2 Bb4.2 -.2 |
        C5.2 -.2 A4.2 -.2 C5.2 E5.2 -.4 | C5.2 -.2 A4.2 -.2 C5.2 F#5.2 -.4 | D5.2 -.2 Bb4.2 -.2 D5.2 F5.2 -.4 | E5.2 -.2 C5.2 -.2 Bb4.2 G4.2 -.4 | E5.4 G5.2 E5.6 -.4 | F5.4 A5.2 F5.6 -.4 | Bb4.4 D5.4 E5.4 C5.4 | C5.2 -.2 Bb4.2 -.2 G4.2 -.6` },
      { id: 'air', inst: 'bottle', vol: 0.34, pan: 0.25, mel: `
        -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | E5.8 C5.4 E5.4 | F5.8 A4.4 -.4 | D5.8 Bb4.4 D5.4 | E5.8 G4.4 -.4 | C5.6 A4.2 C5.4 F5.4 | Eb5.8 C5.4 A4.4 | D5.8 F5.4 D5.4 | Db5.8 F5.4 -.4 |
        -.16 | -.16 | -.16 | -.16 | C5.12 -.4 | A4.12 -.4 | -.16 | E4.8 G4.4 -.4` },
      { id: 'arp', inst: 'tine', vol: 0.13, pan: 0.4, lo: 65, arp: '........ AAAAAAAA BBBBAA..', pats: { A: '0.2.1.3.2.1.3.1.', B: '....1...2...3...', '.': '' } },
      { id: 'bass', inst: 'tub', vol: 0.42, bass: 'AAAAAAAB AAAAAAAB AAAAAACD', pats: { A: 'R.........R.5...', B: 'R.......5.....a.', C: 'R.......R.......', D: 'R.......5.......' } },
      { id: 'comp', inst: 'strum', vol: 0.12, pan: -0.4, len: 2.4, comp: '....AAAA AAAAAAAA BBBBAAC.', pats: { A: '........x.......', B: '......x.......x.', C: '....x.......x...', '.': '' } },
    ],
    drums: {
      kick: ['AAAAAAAA AAAAAAAA AAAAAAAA', { A: 'o.........o.....' }],
      knock: ['.A.A.A.B AAABAAAB CCCCAAAB', { A: '....o.......o...', B: '....o.....o.o...', C: '....o..o....o...', '.': '' }],
      hat: ['....AAAA AAAAAAAA AAAAAAAA', { A: '..o...o...o...o.', '.': '' }],
      pop: ['........ .......A .......A', { A: '..............o.', '.': '' }],
    },
  },

  // Sneaky rubber-band funk in D minor for pointing fingers at each other.
  vote: {
    bpm: 120, swing: 0.1, gain: 0.36, room: 0.45, key: 'Dm', tune: { knock: ['A5', 'D6'], boing: ['A2'] }, swell: [0.94, 1, 1, 1.06],
    chords: 'Dm7|G7|Dm7|G7|Dm7|G7|Bb|A7 | F|C|Gm7|A7|Bb|C|Dm7|A7',
    tracks: [
      { id: 'lead', inst: 'band', vol: 1.0, pan: -0.15, mel: `
        D5.2 -.1 D5.1 F5.2 D5.2 C5.2 A4.2 -.1 C5.3 | D5.2 -.2 B4.2 D5.2 G4.4 -.4 | D5.2 -.1 D5.1 F5.2 D5.2 A5.2 G5.2 F5.2 D5.2 | B4.2 D5.2 F5.2 D5.2 B4.4 -.4 |
        D5.2 -.1 D5.1 F5.2 D5.2 C5.2 A4.2 -.1 C5.3 | D5.2 -.2 G5.2 F5.2 D5.4 -.4 | F5.3 D5.3 Bb4.2 D5.3 F5.3 -.2 | E5.2 C#5.2 A4.2 C#5.2 E5.2 G5.2 -.4 |
        -.12 C5.2 A4.2 | -.12 G4.2 C5.2 | -.12 D5.2 Bb4.2 | -.10 A4.2 C#5.2 E5.2 | -.16 | -.16 | D5.2 -.1 D5.1 F5.2 D5.2 A4.2 D5.2 -.4 | -.16` },
      { id: 'zoo', inst: 'kazoo', vol: 0.44, pan: 0.2, mel: `
        -.16 | -.12 G5.1 -.1 G5.1 -.1 | -.16 | -.12 D5.1 -.1 D5.1 -.1 | -.16 | -.12 B5.1 -.1 B5.1 -.1 | -.16 | -.16 |
        A5.3 A5.3 F5.2 C5.4 F5.4 | G5.3 G5.3 E5.2 C5.6 -.2 | F5.3 F5.3 D5.2 Bb4.4 D5.4 | E5.3 E5.3 C#5.2 A4.6 -.2 | D5.2 F5.2 Bb5.4 F5.2 A5.2 F5.4 | E5.2 G5.2 C6.4 G5.2 E5.2 G5.4 | A5.3 F5.3 D5.2 A5.3 F5.3 D5.2 | C#5.2 E5.2 G5.2 E5.2 A5.4 -.4` },
      { id: 'bass', inst: 'tub', vol: 0.62, bass: 'ABABABCD EEEEEEAD', pats: { A: 'R..R..7.R...5.7.', B: 'R..R..5.R...3.a.', C: 'R..R..3.5...3.R.', D: 'R...R...R.3.5.a.', E: 'R..R..R.5..5..a.' } },
      { id: 'comp', inst: 'strum', vol: 0.36, pan: 0.35, comp: 'AAAAAAAB CCCCCCAB', pats: { A: '....x.....x.....', B: 'x...x...x.......', C: '..x..x....x..x..' } },
    ],
    drums: {
      kick: ['ABABABAB ABABABAB', { A: 'X..x....X.x.....', B: 'X..x......x..x..' }],
      clap: ['AAAAAAAB AAAAAAAB', { A: '....X.......X...', B: '....X.......X.X.' }],
      hat: ['AAAAAAAA BBBBBBBB', { A: 'x.x.x.xox.x.x.xo', B: 'xoxoxoxoxoxoxoxo' }],
      knock: ['ABABAB.. A.A.A.A.', { A: '..x....x..x.....', B: '.......x..x..x..', '.': '' }],
      tin: ['........ AAAAAAAB', { A: 'x...o...x...o...', B: 'x...x...x.x.x.x.', '.': '' }],
      pop: ['.A.A.A.. ........', { A: '......x.........', '.': '' }],
      boing: ['.......A ........', { A: '............x...', '.': '' }],
    },
  },

  // Tick, tock, then everyone panics. E minor, straight, a new layer every four bars.
  tense: {
    bpm: 126, swing: 0, gain: 0.33, room: 0.55, key: 'Em', tune: { knock: ['B5', 'E5'], can: ['E4'] }, swell: [0.95, 1, 1.02, 1.2],
    chords: 'Em|Em|C|B7|Em|Em|Am|B7|C|D|Em|Em|Am|F|B7|B7',
    tracks: [
      { id: 'clock', inst: 'tine', vol: 0.56, pan: -0.3, mel: `
        E5.1 -.3 E5.1 -.3 G5.1 -.3 E5.1 -.3 | E5.1 -.3 E5.1 -.3 B5.1 -.3 G5.1 -.3 | E5.1 -.3 E5.1 -.3 G5.1 -.3 E5.1 -.3 | D#5.1 -.3 D#5.1 -.3 F#5.1 -.3 A5.1 -.3 |
        -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | A5.1 -.3 A5.1 -.3 C6.1 -.3 A5.1 -.3 | A5.1 -.3 A5.1 -.3 C6.1 -.3 A5.1 -.3 | B5.1 -.3 B5.1 -.3 A5.1 -.3 F#5.1 -.3 | B5.1 -.3 A5.1 -.3 F#5.1 -.3 D#5.1 -.3` },
      { id: 'lead', inst: 'kazoo', vol: 0.44, pan: 0.15, mel: `
        -.16 | -.16 | -.16 | -.16 | -.2 B4.2 E5.2 F#5.2 G5.4 E5.4 | -.2 B4.2 E5.2 F#5.2 G5.2 B5.2 -.4 | -.2 E5.2 A5.2 B5.2 C6.4 A5.4 | -.2 F#5.2 A5.2 F#5.2 D#5.4 B4.4 |
        G5.6 E5.2 C5.4 E5.4 | A5.6 F#5.2 D5.4 F#5.4 | B5.6 G5.2 E5.4 G5.4 | B5.2 -.2 B5.2 -.2 G5.2 -.2 E5.2 -.2 |
        C5.2 E5.2 A5.2 E5.2 C5.2 E5.2 A5.4 | C5.2 F5.2 A5.2 F5.2 C5.2 F5.2 A5.4 | D#5.2 F#5.2 A5.2 F#5.2 D#5.2 F#5.2 A5.4 | B5.2 -.2 B5.2 -.2 B5.1 -.1 B5.1 -.1 B5.1 -.1 B5.1 -.1` },
      { id: 'ghost', inst: 'saw', vol: 0.3, pan: -0.1, mel: `
        -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | -.16 | E5.16 | F#5.16 | G5.16 | B5.16 | E5.8 A5.8 | F5.8 C6.8 | B5.16 | D#5.4 F#5.4 A5.4 B5.4` },
      { id: 'arp', inst: 'band', vol: 0.6, pan: 0.4, lo: 57, arp: '....AAAA BBBBBBBB', pats: { A: '0...1...2...1...', B: '0.1.2.1.0.1.2.1.', '.': '' } },
      { id: 'bass', inst: 'tub', vol: 0.66, bass: 'AAAAAAAA BBBBBBCC', pats: { A: 'R...R...R...5.a.', B: 'R.R.R.R.R.R.5.a.', C: 'R.R.R.R.R.R.R.R.' } },
      { id: 'comp', inst: 'strum', vol: 0.36, pan: 0.25, comp: '........ AAAAAABC', pats: { A: '..x...x...x...x.', B: '..x...x...x.x.x.', C: 'X...X...X.X.X.X.', '.': '' } },
    ],
    drums: {
      knock: ['AAAAAAAA AAAAAAAA', { A: 'X...o...x...o...' }],
      kick: ['..AAAAAA BBBBBBBB', { A: 'x.......x.......', B: 'X...x...X...x...', '.': '' }],
      hat: ['....AAAA BBBBBBBB', { A: '..o...o...o...o.', B: 'x.xox.xox.xox.xo', '.': '' }],
      can: ['.......B AAAAAADE', { A: '....x.......x...', B: '............x.xx', D: 'o.o.o.o.x.x.x.x.', E: 'xoxoxoxoxxxxXXXX', '.': '' }],
      squeak: ['...A...A ........', { A: '..............x.', '.': '' }],
    },
  },

  // Second-line strut in B flat with a kazoo section. The win fanfare is its pick-up bar.
  results: {
    bpm: 100, swing: 0.22, gain: 0.38, room: 0.5, key: 'Bb', tune: { tin: ['Bb4'] }, swell: [0.9, 1, 0.94, 1.1],
    chords: 'Bb|Bb|Eb|Edim|Bb/F|G7|C7|F7 | Bb|D7|Gm|Ebm6|Bb/F|G7|C7 F7|Bb F7',
    tracks: [
      { id: 'lead', inst: 'kazoo', vol: 0.5, pan: -0.12, mel: `
        F5.3 F5.1 D5.2 F5.2 Bb5.4 -.2 F5.2 | G5.3 F5.3 D5.2 Bb4.4 -.4 | G5.3 G5.1 Eb5.2 G5.2 Bb5.4 -.2 G5.2 | G5.3 E5.3 Db5.2 Bb4.4 -.4 |
        D5.2 F5.2 Bb5.3 F5.3 D5.2 F5.2 -.2 | D5.2 F5.2 B5.3 F5.3 D5.2 B4.2 -.2 | E5.3 G5.3 Bb5.2 G5.3 E5.3 C5.2 | A4.2 C5.2 Eb5.2 F5.2 A5.4 -.4 |
        Bb5.3 Bb5.1 F5.2 D5.2 F5.4 -.2 F5.2 | F#5.3 A5.3 F#5.2 D5.4 -.4 | G5.3 G5.1 D5.2 Bb4.2 D5.4 -.2 D5.2 | Eb5.3 Gb5.3 Bb5.2 C6.4 -.4 |
        Bb5.2 F5.2 D5.2 F5.2 Bb5.2 F5.2 D5.4 | B5.2 F5.2 D5.2 F5.2 B5.2 F5.2 D5.4 | E5.2 G5.2 Bb5.4 A5.2 F5.2 Eb5.4 | D5.2 F5.2 Bb5.4 -.8` },
      { id: 'under', inst: 'kazoo', vol: 0.26, pan: 0.3, harm: 'lead' },
      { id: 'toy', inst: 'tine', vol: 0.75, pan: 0.4, mel: `
        -.16 | -.10 D6.2 Bb5.2 F5.2 | -.16 | -.10 E5.2 G5.2 Bb5.2 | -.16 | -.16 | -.16 | -.12 C6.2 A5.2 |
        -.16 | -.10 A5.2 C6.2 D6.2 | -.16 | -.12 Bb5.2 Gb5.2 | -.16 | -.16 | -.16 | -.8 A5.2 C6.2 Eb6.2 C6.2` },
      { id: 'bass', inst: 'tub', vol: 0.72, bass: 'ABABABAC ABABABDD', pats: { A: 'R..R..5.R...5...', B: 'R..R..5.3...5.a.', C: 'R..5..R.5...3.a.', D: 'R...3.a.R...5.a.' } },
      { id: 'comp', inst: 'strum', vol: 0.38, pan: 0.2, comp: 'AAAAAAAB AAAAAAAB', pats: { A: '..x.X..x..x.X...', B: '..x.X...X...X...' } },
    ],
    drums: {
      kick: ['AAAAAAAB AAAAAAAB', { A: 'X..x....X.....x.', B: 'X..x....X...X...' }],
      can: ['AAABAAAC AAABAAAC', { A: 'o.oXo.oxo.ooX.o.', B: 'o.oXo.oxo.ooXoxx', C: 'o.oXo.xxo.xxXxXx' }],
      hat: ['AAAAAAAA AAAAAAAA', { A: 'x.o.x.o.x.o.x.o.' }],
      tin: ['AAAAAAAA AAAAAAAA', { A: 'x..x..x...x.x...' }],
      clap: ['.A.A.A.A .A.A.A.A', { A: '....x.......x...', '.': '' }],
      coin: ['...A.... .......A', { A: '..............x.', '.': '' }],
      crash: ['A....... A.......', { A: 'x...............', '.': '' }],
    },
  },
};

const VEL = { X: 1, x: 0.76, o: 0.4 };
const spread = (s) => s.replace(/\s+/g, '').split('');
// Wood and tin ring at a pitch too. Each tune says which notes (first half of the bar, second half).
const RINGS = { knock: 'A5', tin: 'D5', can: 'F4', boing: 'D3' };
export const DRUM_LEVEL = { kick: 0.66, can: 0.5, hat: 0.6, clap: 0.42, knock: 0.42, tin: 0.26, boing: 0.34, coin: 0.3, pop: 0.42, squeak: 0.24, crash: 0.34 };
const DRUM_PAN = { hat: 0.35, knock: -0.4, tin: 0.45, coin: 0.5, pop: -0.5, squeak: 0.5, clap: -0.1, boing: -0.3 };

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
