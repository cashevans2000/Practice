import { Game } from '../../server/game.js';
import { shuffle } from '../../server/util.js';
import { FACTS } from './content.js';
import { simple, tidy, tooTrue } from './match.js';

const PLAN = [1, 1, 1, 2, 2, 2, 3]; // points multiplier of each question
const MIN_OPTIONS = 5;
const MAX_LIE = 40;
const NUDGES = ['Too true. Lie better.', 'That is basically the truth. Lie better.', 'Way too honest. Try a lie.'];

export default class FullOfIt extends Game {
  static meta = {
    id: 'full-of-it', order: 2, title: 'Full of It', tagline: 'Weird true facts. Weirder lies.',
    min: 3, max: 10, minutes: 13, color: '#FFC02E',
    howTo: ['A weird true fact is missing a piece. Fill it with a lie that sounds real.', 'Then find the truth hiding in everyone\'s lies.', 'Score for finding the truth, and for every person you fool.'],
  };

  start() {
    this.n = -1;
    this.stats = {}; // id -> {fooled, fell, found, loved}
    for (const id of this.ids) this.stats[id] = { fooled: 0, fell: 0, found: 0, loved: 0 };
    this.bestLie = null; // {id, text, likes}
    this.next();
  }

  get mult() { return PLAN[this.n]; }
  get fact() { return this._fact; }

  next() {
    this.n++;
    if (this.n >= PLAN.length) return this.wrapUp();
    this._fact = this.draw('facts', FACTS)[0];
    this.lies = {};
    this.picks = {};
    this.likes = {};
    this.crowdPicks = new Map();
    this.options = [];
    this.beats = [];
    this.step = 0;
    this.closing = false;
    this.clearGains();
    if (this.n === 0 || PLAN[this.n - 1] !== this.mult) return this.setPhase('round', { hold: 4.5, then: this.askLie });
    this.askLie();
  }
  askLie() { this.setPhase('lie', { seconds: 50, then: this.askPick }); }

  // ---------- inputs ----------
  input(p, d) {
    if (this.phase === 'lie') return this.takeLie(p, d);
    if (this.phase !== 'pick') return;
    if (d.pick !== undefined) this.takePick(p, d.pick);
    else if (d.like !== undefined) this.takeLike(p, d.like);
  }
  takeLie(p, d) {
    if (this.lies[p.id] || typeof d.text !== 'string') return;
    const text = this.text(d.text, MAX_LIE);
    if (!text) return this.fxTo(p.id, 'reject', { msg: 'Type a lie first.' });
    if (tooTrue(text, this.fact)) return this.fxTo(p.id, 'reject', { msg: NUDGES[(this.nudge = (this.nudge || 0) + 1) % NUDGES.length] });
    this.lies[p.id] = text;
    this.check();
  }
  valid(i) { return Number.isInteger(i) && i >= 0 && i < this.options.length; }
  takePick(p, i) {
    if (p.id in this.picks || !this.valid(i) || this.options[i].authors.includes(p.id)) return;
    this.picks[p.id] = i;
    this.check();
  }
  takeLike(p, i) {
    if (!(p.id in this.picks) || p.id in this.likes || !this.valid(i)) return;
    if (i === this.picks[p.id] || this.options[i].authors.includes(p.id)) return;
    this.likes[p.id] = i;
    this.check();
  }
  crowdInput(m, d) {
    if (this.phase !== 'pick' || this.crowdPicks.has(m.id) || !this.valid(d.pick)) return;
    this.crowdPicks.set(m.id, d.pick);
    this.sync();
  }
  presence() { this.check(); }
  check() {
    if (this.phase === 'lie' && this.allIn(this.ids, this.lies)) return this.advance();
    if (this.phase === 'pick' && this.allIn(this.ids, this.picks)) {
      if (this.allIn(this.ids, this.likes)) return this.advance();
      // Everybody picked. Leave a few seconds for thumbs, then go.
      if (!this.closing) { this.closing = true; this.after(6, this.advance); }
    }
    this.sync();
  }

  // ---------- options ----------
  askPick() {
    const q = this.fact.q, byKey = new Map();
    for (const id of this.ids) {
      if (!this.lies[id]) continue;
      const k = simple(this.lies[id]);
      if (byKey.has(k)) byKey.get(k).authors.push(id);
      else byKey.set(k, { t: tidy(this.lies[id], q), authors: [id], truth: false });
    }
    for (const d of shuffle(this.fact.decoys)) {
      if (byKey.size + 1 >= MIN_OPTIONS) break;
      if (!byKey.has(simple(d))) byKey.set(simple(d), { t: tidy(d, q), authors: [], truth: false });
    }
    this.options = shuffle([...byKey.values(), { t: tidy(this.fact.a, q), authors: [], truth: true }]);
    this.setPhase('pick', { seconds: 25 + Math.max(0, this.options.length - 6) * 2, then: this.reveal });
  }

  // ---------- reveal ----------
  reveal() {
    const pickers = (i) => this.ids.filter((id) => this.picks[id] === i);
    const lies = [], unsold = [];
    let truth;
    this.options.forEach((o, i) => {
      const who = pickers(i);
      const crowd = [...this.crowdPicks.values()].filter((x) => x === i).length;
      const beat = { t: o.t, picks: who, crowd, authors: o.authors, truth: o.truth, pts: 0 };
      const likes = Object.values(this.likes).filter((x) => x === i).length;
      if (o.truth) {
        beat.pts = 1000 * this.mult;
        for (const id of who) { this.award(id, beat.pts); this.stats[id].found++; }
        truth = beat;
        return;
      }
      beat.pts = 500 * this.mult * who.length;
      for (const id of who) this.stats[id].fell++;
      for (const id of o.authors) {
        this.award(id, beat.pts);
        this.stats[id].fooled += who.length;
        this.stats[id].loved += likes;
        if (likes && (!this.bestLie || likes > this.bestLie.likes)) this.bestLie = { id, text: o.t, likes };
      }
      if (who.length) lies.push(beat); else if (o.authors.length) unsold.push({ t: o.t, authors: o.authors });
    });
    // Smallest catch first; at a tie, house lies go before player lies.
    lies.sort((a, b) => a.picks.length - b.picks.length || Math.min(1, a.authors.length) - Math.min(1, b.authors.length));
    this.unsold = unsold;
    this.beats = [...lies, truth];
    this.step = 0;
    const quick = lies.length > 5, look = quick ? 1.9 : 2.4, flip = quick ? 2.1 : 2.8;
    const steps = []; // [seconds, step]
    let t = 0;
    this.beats.forEach((b, i) => {
      if (i) steps.push([t, i * 2]);
      t += b.truth ? 2.6 : look;
      steps.push([t, i * 2 + 1]);
      if (!b.truth) t += flip;
    });
    const end = 7 + (this.fact.note ? 1.5 : 0) + Math.min(2, unsold.length * 0.5);
    this.setPhase('reveal', { hold: t + end, then: this.standings });
    for (const [at, step] of steps) this.after(at, () => { this.step = step; this.sync(); });
  }
  standings() { this.setPhase('scores', { hold: 6.5, then: this.next }); }

  wrapUp() {
    const top = (k) => this.ids.slice().sort((a, b) => this.stats[b][k] - this.stats[a][k])[0];
    const s = (n, one, many) => (n === 1 ? one : many.replace('#', n));
    const out = [];
    const add = (k, title, note) => { const id = top(k), n = this.stats[id][k]; if (n) out.push({ id, title, note: note(n) }); };
    add('fooled', 'Best liar', (n) => s(n, 'Fooled 1 person', 'Fooled people # times'));
    add('fell', 'Will believe anything', (n) => s(n, 'Fell for 1 lie', 'Fell for # lies'));
    add('found', 'Truth hound', (n) => s(n, 'Sniffed out 1 truth', 'Sniffed out # truths'));
    if (this.bestLie) out.push({ id: this.bestLie.id, title: 'Best loved lie', note: '"' + this.bestLie.text + '"' });
    this.finish(out);
  }

  // ---------- views ----------
  common() { return { n: this.n + 1, of: PLAN.length, mult: this.mult, q: this.fact.q }; }
  /** What the current moment of the reveal may show. Nothing about later moments is included. */
  moment() {
    const i = this.step >> 1, open = this.step % 2 === 1, b = this.beats[i];
    const total = this.crowdPicks.size;
    if (b.truth && !open) return { i, kind: 'truth', open };
    const m = { i, kind: b.truth ? 'truth' : 'lie', open, t: b.t, picks: b.picks, crowd: total ? { n: b.crowd, total } : null };
    if (!open) return m;
    m.pts = b.pts;
    if (b.truth) { m.note = this.fact.note || null; m.unsold = this.unsold; } else m.authors = b.authors;
    return m;
  }
  tv() {
    if (this.phase === 'round') return { n: this.n + 1, of: PLAN.length, mult: this.mult };
    const v = this.common();
    if (this.phase === 'lie') { v.ids = this.ids; v.doneIds = Object.keys(this.lies); }
    if (this.phase === 'pick') { v.ids = this.ids; v.doneIds = Object.keys(this.picks); v.options = this.options.map((o) => ({ t: o.t })); v.closing = this.closing; }
    if (this.phase === 'reveal') v.m = this.moment();
    if (this.phase === 'scores') v.board = this.board();
    return v;
  }
  phone(p) {
    if (this.phase === 'round') return { n: this.n + 1, of: PLAN.length, mult: this.mult };
    const v = this.common(), id = p.id;
    if (this.phase === 'lie') { v.max = MAX_LIE; v.done = !!this.lies[id]; if (v.done) v.lie = this.lies[id]; }
    if (this.phase === 'pick') {
      v.options = this.options.map((o) => (o.authors.includes(id) ? { t: o.t, mine: true } : { t: o.t }));
      v.pick = id in this.picks ? this.picks[id] : null;
      v.like = id in this.likes ? this.likes[id] : null;
      v.done = v.pick !== null && v.like !== null;
    }
    if (this.phase === 'reveal') v.news = this.news(id);
    if (this.phase === 'scores') { v.gain = this.gains[id]; v.score = this.scores[id]; v.rank = this.board().find((r) => r.id === id).rank; }
    return v;
  }
  /** Only the moments the TV has already opened. */
  news(id) {
    const out = [];
    this.beats.forEach((b, i) => {
      if (this.step < i * 2 + 1) return;
      if (b.truth) out.push(b.picks.includes(id) ? { k: 'found', pts: b.pts } : { k: 'missed', a: b.t });
      else if (b.picks.includes(id)) out.push({ k: 'fell', by: b.authors.map((x) => this.name(x)) });
      else if (b.authors.includes(id)) out.push({ k: 'fooled', n: b.picks.length, pts: b.pts });
    });
    return out;
  }
  crowd(m) {
    if (this.phase === 'round') return { mult: this.mult };
    const v = this.common();
    if (this.phase === 'pick') { v.options = this.options.map((o) => ({ t: o.t })); v.pick = this.crowdPicks.has(m.id) ? this.crowdPicks.get(m.id) : null; v.done = v.pick !== null; }
    if (this.phase === 'reveal' && this.step === this.beats.length * 2 - 1) {
      const i = this.crowdPicks.get(m.id);
      v.right = i === undefined ? null : this.options[i].truth;
    }
    return v;
  }
}
