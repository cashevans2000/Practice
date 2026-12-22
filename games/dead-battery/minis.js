// Short Circuit mini-games, server side. All times are in game seconds since the mini-game began.
// make(level) -> shared setup. begin(m) -> one player's state. input(m, s, d, t) -> 'now' | 'soft' | false (how fast to tell the screens).
// score(m, s) -> 0..1. done(m, s). tv(m, s) and phone(m, s) -> what may be shown. shared(m, t) -> setup that every screen may see.
import { rand, shuffle } from '../../server/util.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const int = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
const num = (x) => typeof x === 'number' && Number.isFinite(x);
export const LAG = 0.35; // seconds of network delay we forgive
export const TAIL = 0.7; // extra seconds at the end, so the last taps can arrive

const pump = {
  id: 'pump', title: 'Pump it up', rule: 'Tap the big button as fast as you can.', dur: 8,
  make: () => ({ goal: 45 }),
  begin: () => ({ n: 0 }),
  // Nobody taps faster than about 14 times a second with one thumb.
  input(m, s, d, t) {
    if (!Number.isInteger(d.taps) || d.taps < 1 || d.taps > 30) return false;
    s.n = Math.max(s.n, Math.min(s.n + d.taps, Math.floor(t * 14) + 4));
    return 'soft';
  },
  score: (m, s) => clamp(s.n / m.goal, 0, 1),
  done: () => false,
  tv: (m, s) => ({ n: s.n }), phone: (m, s) => ({ n: s.n }), shared: (m) => ({ goal: m.goal }),
};

const hold = {
  id: 'hold', title: 'Do not overcharge', rule: 'Hold to fill it. Let go right on the line. Best of 3.', dur: 12,
  make: () => ({ line: [1.5, 1.8, 2.1, 2.4][rand(4)] }),
  begin: () => ({ tries: [], down: null }),
  input(m, s, d, t) {
    if (s.tries.length >= 3) return false;
    if (d.down === true) { if (s.down != null) return false; s.down = t; return 'soft'; }
    if (d.up !== true || s.down == null) return false;
    const mine = t - s.down; // what the server saw. The phone's own measurement may only correct for lag.
    const held = num(d.held) ? clamp(d.held, mine - LAG, mine + LAG) : mine;
    s.down = null;
    s.tries.push(Math.round((clamp(held, 0, m.line * 2) - m.line) * 100) / 100);
    return 'now';
  },
  best: (s) => (s.tries.length ? s.tries.slice().sort((a, b) => Math.abs(a) - Math.abs(b))[0] : null),
  score(m, s) { const b = hold.best(s); return b == null ? 0 : clamp(1 - (Math.abs(b) - 0.09) / 0.6, 0, 1); },
  done: (m, s) => s.tries.length >= 3 || (s.tries.length > 0 && hold.score(m, s) >= 1),
  tv: (m, s) => ({ tries: s.tries, down: s.down }), phone: (m, s) => ({ tries: s.tries, holding: s.down != null }), shared: (m) => ({ line: m.line }),
};

const wires = {
  id: 'wires', title: 'Remember the wires', rule: 'Watch them light up. Then tap the same order.', dur: 10.5,
  make(level) {
    const seq = []; const len = level > 2 ? 6 : 5;
    while (seq.length < len) { const c = rand(4); if (c !== seq[seq.length - 1]) seq.push(c); }
    return { seq, step: 0.6, from: 0.7, end: 0.7 + len * 0.6 };
  },
  begin: () => ({ p: 0, miss: 0 }),
  input(m, s, d, t) {
    if (!int(d.wire, 4) || t < m.end - 0.1 || s.p >= m.seq.length || s.miss >= 3) return false;
    if (d.wire === m.seq[s.p]) s.p++; else s.miss++;
    return 'now';
  },
  score: (m, s) => clamp(s.p / m.seq.length - 0.2 * s.miss, 0, 1),
  done: (m, s) => s.p >= m.seq.length || s.miss >= 3,
  tv: (m, s) => ({ p: s.p, miss: s.miss }), phone: (m, s) => ({ p: s.p, miss: s.miss }),
  // The order is only sent while it is being shown.
  shared: (m, t) => ({ len: m.seq.length, step: m.step, from: m.from, end: m.end, seq: t < m.end ? m.seq : null }),
};

const ODD = ['bolt', 'plug', 'bulb', 'cell', 'fuse', 'smile'];
const odd = {
  id: 'odd', title: 'Odd one out', rule: 'One of them is wrong. Find it and tap it. Five times.', dur: 11,
  make: () => { const kinds = shuffle(ODD); return { grids: [0, 1, 2, 3, 4].map((i) => ({ kind: kinds[i], at: rand(16) })) }; },
  begin: () => ({ g: 0, miss: 0, last: 0 }),
  input(m, s, d, t) {
    if (d.grid !== s.g || s.g >= 5 || !int(d.cell, 16) || t - s.last < 0.2) return false;
    s.last = t;
    if (d.cell === m.grids[s.g].at) s.g++; else s.miss++;
    return 'now';
  },
  score: (m, s) => clamp(s.g / 5 - 0.1 * s.miss, 0, 1),
  done: (m, s) => s.g >= 5,
  tv: (m, s) => ({ g: s.g, miss: s.miss }), phone: (m, s) => ({ g: s.g, miss: s.miss }), shared: (m) => ({ grids: m.grids }),
};

const CUTS = [0, 0.5, 0.7, 0.88, 1];
const cut = {
  id: 'cut', title: 'Cut the wire', rule: 'One wire is live. Cut as many as you dare, then walk away.', dur: 10,
  make: () => ({}),
  begin: () => ({ live: rand(5), cuts: [], boom: null, out: false }),
  input(m, s, d, t) {
    if (s.out || t < 0.2) return false;
    if (d.stop === true) { if (!s.cuts.length) return false; s.out = true; return 'now'; }
    if (!int(d.cut, 5) || s.cuts.includes(d.cut)) return false;
    if (d.cut === s.live) { s.boom = d.cut; s.out = true; return 'now'; }
    s.cuts.push(d.cut);
    if (s.cuts.length >= 4) s.out = true;
    return 'now';
  },
  score: (m, s) => (s.boom != null ? 0 : CUTS[s.cuts.length]),
  done: (m, s) => s.out,
  // Where the live wire was is only told once this player is finished.
  tv: (m, s) => ({ cuts: s.cuts, boom: s.boom, out: s.out, live: s.out ? s.live : null }), phone: (m, s) => cut.tv(m, s), shared: () => ({}),
};

const green = {
  id: 'green', title: 'Green means go', rule: 'Tap once each time it turns green. Never on red.', dur: 11,
  make() {
    let order;
    do order = shuffle(['go', 'go', 'go', 'go', 'go', 'stop', 'stop', 'stop', 'wait']); while (order.join().includes('go,go,go') || order.slice(0, 5).filter((k) => k === 'go').length > 3);
    const list = []; let t = 0.8;
    for (const k of order) { const len = 0.72 + rand(35) / 100; list.push({ k, a: Math.round(t * 100) / 100, b: Math.round((t + len) * 100) / 100 }); t += len + 0.22; }
    return { list };
  },
  begin: () => ({ hits: [], miss: 0, taps: 0, bad: [] }),
  input(m, s, d, t) {
    if (!num(d.at) || ++s.taps > 60) return false;
    // The phone says when its owner tapped. Believe it only if that fits when the tap got here.
    const at = clamp(d.at, t - 0.9, t + 0.15);
    let i = m.list.findIndex((x) => at >= x.a && at <= x.b + 0.15);
    // Tapping just as green ends still counts as green.
    if (i >= 0 && m.list[i].k !== 'go' && i > 0 && at < m.list[i].a + 0.12) return false;
    if (i < 0) return false;
    if (m.list[i].k === 'go') { if (s.hits.includes(i)) return false; s.hits.push(i); } else { if (s.bad.includes(i)) return false; s.bad.push(i); s.miss++; }
    return 'now';
  },
  score: (m, s) => clamp((s.hits.length - s.miss) / 5, 0, 1),
  done: () => false,
  tv: (m, s) => ({ hits: s.hits.length, miss: s.miss }), phone: (m, s) => ({ hits: s.hits, bad: s.bad }), shared: (m) => ({ list: m.list }),
};

const math = {
  id: 'math', title: 'Fuse box math', rule: 'Six quick sums. Wrong ones cost you.', dur: 13,
  make(level) {
    const rows = [];
    for (let i = 0; i < 6; i++) {
      let q, a;
      const k = i < 2 ? 0 : i < 4 ? 1 : 2;
      if (k === 0) { const x = 3 + rand(9), y = 3 + rand(9); a = x + y; q = `${x} + ${y}`; } else if (k === 1) { const x = 11 + rand(9), y = 3 + rand(7); a = x - y; q = `${x} - ${y}`; } else { const x = 3 + rand(level > 1 ? 6 : 3), y = 2 + rand(level > 1 ? 7 : 4); a = x * y; q = `${x} x ${y}`; }
      const wrong = shuffle([1, 2, 3, 10].map((n) => (rand(2) && a - n > 0 ? a - n : a + n))).slice(0, 2);
      const opts = shuffle([a, ...wrong]);
      rows.push({ q, opts, right: opts.indexOf(a) });
    }
    return { rows };
  },
  begin: () => ({ marks: [], last: 0 }),
  input(m, s, d, t) {
    if (d.sum !== s.marks.length || s.marks.length >= 6 || !int(d.opt, 3) || t - s.last < 0.15) return false;
    s.last = t;
    s.marks.push(d.opt === m.rows[d.sum].right);
    return 'now';
  },
  score: (m, s) => clamp((2 * s.marks.filter(Boolean).length - s.marks.length) / 6, 0, 1),
  done: (m, s) => s.marks.length >= 6,
  tv: (m, s) => ({ marks: s.marks }), phone: (m, s) => ({ marks: s.marks }), shared: (m) => ({ rows: m.rows.map(({ q, opts }) => ({ q, opts })) }),
};

const torch = {
  id: 'torch', title: 'Lights out', rule: 'Drag your flashlight around. Find all 5 fuses.', dur: 11,
  make() {
    // A jittered 4x4 grid, so nothing overlaps. First 5 are fuses, the rest is junk.
    const cells = shuffle([...Array(16).keys()]).slice(0, 10);
    return { items: cells.map((c, i) => ({ x: ((c % 4) + 0.35 + rand(30) / 100) / 4, y: (Math.floor(c / 4) + 0.35 + rand(30) / 100) / 4, k: i < 5 ? 'fuse' : ['sock', 'spoon', 'key', 'bug', 'cork'][i - 5] })) };
  },
  begin: () => ({ got: [], last: 0 }),
  input(m, s, d, t) {
    if (!int(d.fuse, 5) || s.got.includes(d.fuse) || t - s.last < 0.2 || t < 0.3) return false;
    s.last = t; s.got.push(d.fuse);
    return 'now';
  },
  score: (m, s) => s.got.length / 5,
  done: (m, s) => s.got.length >= 5,
  tv: (m, s) => ({ got: s.got.length }), phone: (m, s) => ({ got: s.got }), shared: (m) => ({ items: m.items }),
};

export const MINIS = [pump, hold, wires, odd, cut, green, math, torch];
