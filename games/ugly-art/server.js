import { Game } from '../../server/game.js';
import { looseKey, shuffle, rand, token } from '../../server/util.js';
import { PROMPTS, BLANK } from './content.js';
import { PAIRS, cleanStrokes, countPoints, lite } from './ink.js';

const OPTIONS = 5;      // at least this many titles to choose from; the house fills the gaps
const FIND = 1000, FOOL = 500, BEST = 1000;
/** Seconds by number of drawings in the whole game, so every party lands between 10 and 15 minutes. */
const clocks = (total) => (total <= 8 ? { draw: 80, title: 35, guess: 20 } : total <= 10 ? { draw: 75, title: 31, guess: 18 } : { draw: 70, title: 28, guess: 17 });

/** Fridge magnets only come in lowercase. It also hides which title came from the box. */
const magnet = (s) => s.toLowerCase().replace(/[.\s]+$/, '');
/** Same title, give or take a typo or a plural? */
function near(a, b) {
  a = looseKey(a).replace(/ /g, ''); b = looseKey(b).replace(/ /g, '');
  if (a === b) return true;
  const max = Math.min(a.length, b.length) >= 9 ? 2 : 0;
  if (!max || Math.abs(a.length - b.length) > max) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= max;
}

export default class UglyArt extends Game {
  static meta = {
    id: 'ugly-art', order: 3, title: 'Ugly Art', tagline: 'Draw it badly. Lie about it well.',
    min: 3, max: 10, minutes: 14, color: '#5FD3A6',
    howTo: ['Draw the weird thing on your phone.', 'Make up fake titles for the other drawings.', 'Find the real title. Fool everybody else.'],
  };

  start() {
    const n = this.ids.length;
    this.rounds = n <= 6 ? 2 : 1;
    this.total = n * this.rounds;
    this.t = clocks(this.total);
    this.round = 0;
    this.wall = []; // every finished drawing, in the order it was shown
    this.pairs = shuffle(PAIRS.map((_, i) => i));
    this.stats = {};
    for (const id of this.ids) this.stats[id] = { fooled: 0, fell: 0, right: 0, points: 0, strokes: 0, blank: 0 };
    this.startDraw();
  }

  // ---------- drawing ----------
  startDraw() {
    this.round++;
    const deal = this.draw('prompts', PROMPTS, this.ids.length);
    this.art = {};
    this.ids.forEach((id, i) => {
      const p = deal[i % deal.length];
      this.art[id] = { by: id, key: token().slice(0, 10), title: p.title, house: p.house, pair: this.pairs[(i + (this.round - 1) * 3) % this.pairs.length], strokes: [] };
    });
    this.handed = new Set();
    this.queue = shuffle(this.ids);
    this.setPhase('draw', { seconds: this.t.draw, then: this.pensDown });
  }
  /** A short beat. Phones send whatever was still wet. */
  pensDown() { this.setPhase('pens', { hold: 2.4, then: this.nextPiece }); }

  inputDraw(p, d) {
    const art = this.art[p.id];
    if (d.need === true) return this.fxTo(p.id, 'draft', { key: art.key, strokes: art.strokes });
    if (this.handed.has(p.id)) {
      if (d.undone === true && this.phase === 'draw') { this.handed.delete(p.id); this.sync(); }
      return;
    }
    const s = cleanStrokes(d.strokes);
    if (s) art.strokes = s;
    if (d.done === true && this.phase === 'draw') { this.handed.add(p.id); this.check(); }
  }

  // ---------- one drawing on the fridge ----------
  nextPiece() {
    // Nobody waits for a blank page from someone who went home.
    while (this.queue.length && !this.here(this.queue[0]) && !this.art[this.queue[0]].strokes.length) this.queue.shift();
    if (!this.queue.length) return this.round < this.rounds ? this.standings(this.startDraw) : this.gallery();
    const a = this.piece = this.art[this.queue.shift()];
    a.blank = a.strokes.length ? null : BLANK[rand(BLANK.length)];
    this.stats[a.by].strokes += a.strokes.length;
    this.stats[a.by].points += countPoints(a.strokes);
    if (a.blank) this.stats[a.by].blank++;
    a.thumb = lite(a.strokes, 5, 450);
    this.number = this.wall.push(a);
    this.fakes = new Map();
    this.picks = new Map();
    this.crowdPicks = new Map();
    this.options = null;
    this.setPhase('title', { seconds: this.t.title, then: this.guessing });
  }
  others() { return this.ids.filter((id) => id !== this.piece.by); }

  inputTitle(p, d) {
    if (p.id === this.piece.by || this.fakes.has(p.id)) return;
    const t = magnet(this.text(d.text, 40));
    if (!t || !/[\p{L}\p{N}\p{S}]/u.test(t)) { if (typeof d.text === 'string') this.fxTo(p.id, 'reject', { msg: 'That one needs some letters.' }); return; }
    // The same words for both cases, so a rejection never gives the real title away.
    if (near(t, this.piece.title) || [...this.fakes.values()].some((x) => looseKey(x) === looseKey(t))) return this.fxTo(p.id, 'reject', { msg: 'That one is taken. Try another.' });
    this.fakes.set(p.id, t);
    this.check();
  }

  guessing() {
    const real = this.piece.title;
    const list = [{ text: real, real: true, by: null }];
    for (const [by, text] of this.fakes) list.push({ text, by });
    const spare = shuffle(this.piece.house);
    while (list.length < OPTIONS && spare.length) { const text = spare.pop(); if (!list.some((o) => near(o.text, text))) list.push({ text, by: null }); }
    this.options = shuffle(list);
    this.setPhase('guess', { seconds: this.t.guess + (list.length > 7 ? 3 : 0), then: this.reveal });
  }
  inputGuess(p, d) {
    if (p.id === this.piece.by || this.picks.has(p.id)) return;
    const o = Number.isInteger(d.pick) ? this.options[d.pick] : null;
    if (!o || o.by === p.id) return;
    this.picks.set(p.id, d.pick);
    this.check();
  }

  // ---------- reveal ----------
  reveal() {
    this.turn = {};
    const give = (id, pts, why) => { this.award(id, pts); const g = this.turn[id] = this.turn[id] || { pts: 0, why: [] }; g.pts += pts; g.why.push(why); };
    const crowd = this.options.map(() => 0);
    for (const i of this.crowdPicks.values()) crowd[i]++;
    const rows = this.options.map((o, i) => ({ text: o.text, by: o.by, real: !!o.real, who: [...this.picks].filter(([, x]) => x === i).map(([id]) => id), crowd: crowd[i] }));
    const steps = [];

    const flops = rows.filter((r) => !r.real && r.by && !r.who.length);
    const hits = rows.filter((r) => !r.real && r.who.length).sort((a, b) => a.who.length - b.who.length);
    if (flops.length) steps.push({ k: 'flops', items: flops.map((r) => ({ text: r.text, by: r.by, crowd: r.crowd })), s: 2 + flops.length * 0.5 });
    const each = Math.max(2.7, Math.min(4, 16 / Math.max(1, hits.length)));
    for (const r of hits) {
      const pts = r.by ? FOOL * r.who.length : 0;
      if (r.by) { give(r.by, pts, `Your title fooled ${r.who.length}`); this.stats[r.by].fooled += r.who.length; }
      for (const id of r.who) this.stats[id].fell++;
      steps.push({ k: 'fake', text: r.text, by: r.by, who: r.who, crowd: r.crowd, pts, s: each + r.who.length * 0.2 });
    }
    const real = rows.find((r) => r.real);
    const guessers = this.others().filter((id) => this.picks.has(id) || this.here(id)).length;
    // The artist wants to be understood: the whole 1000 when everyone gets it, and never less than 250 a head.
    const per = Math.max(250, Math.ceil(FIND / Math.max(1, guessers) / 50) * 50);
    for (const id of real.who) { give(id, FIND, 'You found the real title'); this.stats[id].right++; }
    const pts = per * real.who.length;
    if (pts) give(this.piece.by, pts, `${real.who.length} understood your art`);
    this.piece.right = real.who.length;
    this.piece.guessers = guessers;
    steps.push({ k: 'drum', s: 1.7 });
    steps.push({ k: 'real', text: real.text, who: real.who, crowd: real.crowd, pts: FIND, artist: pts, s: 5.6 + real.who.length * 0.15 });

    this.steps = steps;
    this.step = 0;
    let at = 0;
    steps.forEach((s, i) => { at += s.s; s.at = at; });
    this.setPhase('reveal', { hold: at, then: this.afterPiece });
    for (let i = 1; i < steps.length; i++) this.after(steps[i - 1].at, () => { this.step = i; this.sync(); });
  }
  afterPiece() {
    // One round only? Then check the score halfway through.
    if (this.rounds === 1 && this.number === Math.ceil(this.ids.length / 2) && this.queue.length > 1) return this.standings(this.nextPiece);
    this.nextPiece();
  }
  standings(next) {
    this.table = this.board();
    this.clearGains();
    this.setPhase('scores', { hold: 6, then: next });
  }

  // ---------- best in show ----------
  gallery() {
    this.clearGains();
    if (this.wall.length < 2) return this.wrapUp();
    for (const a of this.wall) a.small = lite(a.strokes, 1.8, 1500);
    this.votes = new Map();
    this.crowdPicks = new Map();
    this.setPhase('vote', { seconds: 32, then: this.best });
  }
  inputVote(p, d) {
    if (this.votes.has(p.id)) return;
    const a = Number.isInteger(d.pick) ? this.wall[d.pick] : null;
    if (!a || a.by === p.id) return;
    this.votes.set(p.id, d.pick);
    this.check();
  }
  best() {
    const n = this.wall.map(() => 0), c = this.wall.map(() => 0);
    for (const i of this.votes.values()) n[i]++;
    for (const i of this.crowdPicks.values()) c[i]++;
    // The whole audience together is worth one vote.
    const cm = Math.max(0, ...c), loved = cm && c.filter((x) => x === cm).length === 1 ? c.indexOf(cm) : -1;
    if (loved >= 0) n[loved]++;
    const top = Math.max(0, ...n);
    let win = top ? n.map((x, i) => i).filter((i) => n[i] === top) : [];
    // Ties go to the drawing more people understood. Still tied? Two gold frames, or more.
    if (win.length > 1) { const r = Math.max(...win.map((i) => this.wall[i].right || 0)); win = win.filter((i) => (this.wall[i].right || 0) === r); }
    const paid = new Set();
    this.champs = win.map((i) => { const a = this.wall[i]; if (!paid.has(a.by)) { paid.add(a.by); this.award(a.by, BEST); } a.gold = true; return { n: i + 1, by: a.by, title: a.title, pair: a.pair, strokes: a.strokes, blank: a.blank, votes: n[i], who: [...this.votes].filter(([, x]) => x === i).map(([id]) => id), crowd: loved === i }; });
    this.setPhase('best', { hold: win.length ? 9 : 5, then: this.wrapUp });
  }

  wrapUp() {
    const taken = new Set(), out = [];
    const S = this.stats;
    const top = (f, title, note, min = 1) => {
      if (out.length >= 4) return;
      const id = this.ids.filter((i) => !taken.has(i)).sort((a, b) => f(b) - f(a))[0];
      if (!id || !(f(id) >= min)) return;
      taken.add(id);
      out.push({ id, title, note: note(f(id), id) });
    };
    const s = (n) => (n === 1 ? '' : 's');
    top((i) => S[i].blank, 'Minimalist of the year', (n) => (n > 1 ? 'Handed in nothing. Twice.' : 'Handed in a blank page'));
    top((i) => S[i].fooled, 'Master forger', (n) => `Fooled ${n} poor soul${s(n)}`, 2);
    const seen = {};
    for (const a of this.wall) if (a.guessers) seen[a.by] = (seen[a.by] || 0) + (a.right || 0) / a.guessers / this.rounds;
    top((i) => (seen[i] >= 0.6 ? seen[i] : 0), 'An actual artist', () => 'People could tell what it was', 0.6);
    top((i) => S[i].fell, 'Believes everything', (n) => `Fell for ${n} fake title${s(n)}`, 2);
    top((i) => (i in seen && !S[i].blank && seen[i] === 0 ? 1 : 0), 'Ahead of their time', () => 'Nobody understood the work');
    top((i) => S[i].points, 'Used all the ink', (_n, i) => `${S[i].strokes} stroke${s(S[i].strokes)} of pure feeling`, 400);
    top((i) => S[i].right, 'Art critic', (n) => `Found ${n} real title${s(n)}`, 2);
    this.finish(out);
  }

  // ---------- plumbing ----------
  input(p, d) {
    if (this.phase === 'draw' || this.phase === 'pens') this.inputDraw(p, d);
    else if (this.phase === 'title') this.inputTitle(p, d);
    else if (this.phase === 'guess') this.inputGuess(p, d);
    else if (this.phase === 'vote') this.inputVote(p, d);
  }
  crowdInput(m, d) {
    if (this.crowdPicks == null || !Number.isInteger(d.pick) || d.pick < 0 || this.crowdPicks.has(m.id)) return;
    if (this.phase === 'guess' ? d.pick >= this.options.length : this.phase === 'vote' ? d.pick >= this.wall.length : true) return;
    this.crowdPicks.set(m.id, d.pick);
    this.sync();
  }
  presence() { this.check(); }
  check() {
    const [ids, done] = this.phase === 'draw' ? [this.ids, this.handed] : this.phase === 'title' ? [this.others(), this.fakes]
      : this.phase === 'guess' ? [this.others(), this.picks] : this.phase === 'vote' ? [this.ids, this.votes] : [null];
    if (!ids) return;
    if (this.allIn(ids, done)) this.advance(); else this.sync();
  }

  // ---------- views ----------
  tv() {
    const v = { round: this.round, rounds: this.rounds };
    if (this.phase === 'draw' || this.phase === 'pens') { v.ids = this.ids; v.doneIds = [...this.handed]; }
    if (this.phase === 'title' || this.phase === 'guess' || this.phase === 'reveal') {
      const a = this.piece;
      v.piece = { by: a.by, pair: a.pair, strokes: a.strokes, blank: a.blank };
      v.number = this.number;
      v.total = this.wall.length + this.queue.length + (this.rounds - this.round) * this.ids.length;
      if (this.phase !== 'reveal') { v.ids = this.others(); v.doneIds = [...(this.phase === 'title' ? this.fakes : this.picks).keys()]; }
      if (this.phase === 'guess') v.options = this.options.map((o) => o.text);
      if (this.phase === 'reveal') { v.step = this.step; v.now = this.steps[this.step]; }
    }
    if (this.phase === 'scores') { v.board = this.table; v.more = this.round < this.rounds; }
    if (this.phase === 'vote') {
      v.wall = this.wall.map((a) => ({ by: a.by, title: a.title, pair: a.pair, strokes: a.small, blank: a.blank }));
      v.voted = this.votes.size;
      v.voters = this.ids.length;
    }
    if (this.phase === 'best') { v.champs = this.champs; v.bonus = BEST; }
    return v;
  }
  phone(p) {
    const v = { round: this.round, rounds: this.rounds };
    if (this.phase === 'draw' || this.phase === 'pens') {
      const a = this.art[p.id];
      Object.assign(v, { key: a.key, title: a.title, pair: a.pair, done: this.phase === 'pens' || this.handed.has(p.id), handed: this.handed.has(p.id) });
    }
    if (this.phase === 'title' || this.phase === 'guess') {
      const a = this.piece;
      v.by = a.by;
      v.artist = a.by === p.id;
      v.done = v.artist || (this.phase === 'title' ? this.fakes : this.picks).has(p.id);
      if (v.artist) v.title = a.title;
      if (this.phase === 'title') { v.mine = this.fakes.get(p.id) || null; if (!v.done) Object.assign(v, { thumb: a.thumb, pair: a.pair, blank: a.blank }); }
      else if (!v.artist) { v.options = this.options.map((o) => o.text); v.own = this.options.findIndex((o) => o.by === p.id); v.pick = this.picks.has(p.id) ? this.picks.get(p.id) : null; }
    }
    if (this.phase === 'reveal') {
      v.done = true;
      if (this.steps[this.step].k === 'real') { v.over = true; v.gain = this.turn[p.id] || null; }
    }
    if (this.phase === 'vote') {
      v.done = this.votes.has(p.id);
      v.pick = v.done ? this.votes.get(p.id) : null;
      if (!v.done) v.wall = this.thumbs((a) => a.by === p.id);
    }
    if (this.phase === 'best') { v.done = true; v.won = this.champs.some((c) => c.by === p.id) ? BEST : 0; }
    return v;
  }
  thumbs(mine) { return this.wall.map((a) => ({ pair: a.pair, strokes: a.thumb, mine: mine(a) })); }
  crowd(m) {
    const v = {};
    if (this.phase === 'guess') { v.options = this.options.map((o) => o.text); v.done = this.crowdPicks.has(m.id); }
    if (this.phase === 'vote') { v.done = this.crowdPicks.has(m.id); if (!v.done) v.wall = this.thumbs(() => false); }
    return v;
  }
}
