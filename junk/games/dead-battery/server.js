import { Game } from '../../server/game.js';
import { rand, shuffle } from '../../server/util.js';
import { QUESTIONS, RACE } from './content.js';
import { MINIS, TAIL } from './minis.js';

const LEVELS = { 1: [], 2: [], 3: [] };
for (const q of QUESTIONS) LEVELS[q.level].push(q);
// Tests may fix the order of the mini-games with an environment variable. Phones and TVs cannot reach it.
const FORCED = (process.env.DEAD_BATTERY_MINIS || '').split(',').map((id) => MINIS.find((m) => m.id === id)).filter(Boolean);

const TARGET = 500; // seconds of questions before the finale. The number of questions follows from it, so slow and fast groups both take about 12 minutes.
const MAX_ROUNDS = 20;
const Q_TIME = 15;
const REVIVE = 30; // a ghost is alive again at this charge
const LEECH = 6; // charge a ghost takes from its victim
const LEECH_MAX = 12; // the most one victim can lose to ghosts in one round
export const TRACK = 12; // finale steps. 11 is right at the outlet, 12 is plugged in.
const MAX_STEPS = 18;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export default class DeadBattery extends Game {
  static meta = {
    id: 'dead-battery', order: 5, title: 'Dead Battery', tagline: 'Answer fast. Do not run out of juice.',
    min: 3, max: 10, minutes: 12, color: '#2A1E7A',
    howTo: ['Answer fast for points. A wrong answer drains your battery.', 'Got it wrong? Save your charge in a Short Circuit.', 'Dead batteries play on as ghosts, and can still win the last race.'],
  };

  start() {
    this.bat = {};
    for (const id of this.ids) this.bat[id] = { charge: 100, before: 100, dead: false, haunt: null, right: 0, wrong: 0, time: 0, stole: 0, revived: 0, died: 0, minis: 0, saved: 0, boom: 0, plugRight: 0 };
    this.round = 0;
    this.spent = 0;
    this.crowdPicks = new Map();
    this.miniDeck = [];
    this.nextRound();
  }

  // ---------- clock ----------
  /** setPhase, plus what we need to measure time on the server. */
  go(name, secs, then, clock = false) {
    if (this.t0) this.spent += this.secs * Math.min(1, (Date.now() - this.t0) / this.full);
    this.secs = secs;
    this.t0 = Date.now();
    this.soft = false;
    this.setPhase(name, clock ? { seconds: secs, then } : { hold: secs, then });
    this.full = this.msLeft() || 1;
  }
  /** Game seconds since this phase began, by the server's clock. Pauses do not count. */
  elapsed() { return this.secs * (1 - this.msLeft() / this.full); }
  /** For live progress: at most about 7 updates a second, however fast people tap. */
  syncSoon() {
    if (this.soft) return;
    this.soft = true;
    this.after(0.15, () => { this.soft = false; this.sync(); });
  }

  // ---------- questions ----------
  nextRound() {
    if (this.last || this.round >= MAX_ROUNDS) return this.finaleIntro();
    this.round++;
    this.last = this.spent > TARGET - 38 || this.round === MAX_ROUNDS;
    const k = this.spent / TARGET;
    this.level = k < 0.33 ? 1 : k < 0.72 ? 2 : 3;
    const q = this.draw('q' + this.level, LEVELS[this.level])[0];
    const opts = shuffle([q.a, ...q.wrong]);
    this.q = { text: q.q, cat: q.cat, opts, right: opts.indexOf(q.a) };
    this.picks = {}; // id -> {i, t}
    this.crowdPicks.clear();
    this.clearGains();
    for (const id of this.ids) this.bat[id].before = this.bat[id].charge;
    this.go('category', 2.4, this.ask);
  }
  ask() { this.go('question', Q_TIME, this.reveal, true); }
  drain(answered) { return (this.round > 7 ? 35 : 25) + (answered ? 0 : 5); }

  reveal() {
    const mult = this.last ? 2 : 1;
    this.leeches = [];
    this.wrong = [];
    const took = {};
    const ghosts = [];
    for (const id of this.ids) {
      const b = this.bat[id], p = this.picks[id];
      b.before = b.charge;
      if (p && p.i === this.q.right) {
        b.right++; b.time += p.t;
        const pts = Math.round((500 + 500 * (1 - clamp((p.t - 2) / 11, 0, 1))) / 10) * 10;
        this.award(id, pts * mult * (b.dead ? 0.5 : 1));
        if (b.dead) ghosts.push(id);
      } else {
        if (p) b.wrong++;
        this.wrong.push(id);
        if (!b.dead) b.charge = Math.max(0, b.charge - this.drain(!!p));
      }
    }
    for (const id of ghosts) {
      const to = this.victim(id), v = to && this.bat[to];
      const n = v ? clamp(Math.min(LEECH, v.charge - 5, LEECH_MAX - (took[to] || 0)), 0, LEECH) : 0;
      if (n) { v.charge -= n; took[to] = (took[to] || 0) + n; this.bat[id].stole += n; this.leeches.push({ from: id, to, n }); }
      this.bat[id].charge = Math.min(REVIVE, this.bat[id].charge + 10);
    }
    // Everyone who missed it goes into the Short Circuit. If nobody did, everyone plays for extra charge.
    this.inMini = this.wrong.filter((id) => this.here(id));
    this.surge = !this.inMini.length;
    if (this.surge) this.inMini = this.ids.filter((id) => this.here(id));
    if (!this.inMini.length) this.inMini = this.ids.slice();
    this.go('reveal', 7 + (this.leeches.length ? 0.8 : 0), this.warmup);
  }
  living() { return this.ids.filter((id) => !this.bat[id].dead); }
  /** The battery a ghost sucks on: its own choice, or else the fullest one. */
  victim(id) {
    const live = this.living(), h = this.bat[id].haunt;
    if (h && live.includes(h)) return h;
    return live.sort((a, b) => this.bat[b].charge - this.bat[a].charge)[0] || null;
  }

  // ---------- Short Circuit ----------
  warmup() {
    if (!this.miniDeck.length) this.miniDeck = shuffle(MINIS.filter((m) => m !== this.mini));
    this.mini = FORCED.length ? FORCED[(this.round - 1) % FORCED.length] : this.miniDeck.pop();
    this.setup = this.mini.make(this.level);
    this.runs = {};
    for (const id of this.inMini) this.runs[id] = this.mini.begin(this.setup);
    this.bets = {}; // safe player -> participant id, or 'yes' / 'no' when there is only one
    this.go('warmup', 5.5, this.play);
  }
  play() { this.go('mini', this.mini.dur + TAIL, this.judge, true); }
  canBet(id) { return !this.inMini.includes(id) && (this.phase === 'warmup' || (this.phase === 'mini' && this.elapsed() < this.mini.dur * 0.35)); }
  miniCheck() {
    const done = this.inMini.filter((id) => this.mini.done(this.setup, this.runs[id]));
    if (this.allIn(this.inMini, done) && !this.closing) { this.closing = true; this.after(1.1, () => this.advance()); }
  }

  judge() {
    this.closing = false;
    const back = this.drain(true);
    this.results = this.inMini.map((id) => {
      const b = this.bat[id], run = this.runs[id], s = this.mini.score(this.setup, run);
      b.before = b.charge;
      b.minis++;
      if (run.boom != null) b.boom++;
      if (s >= 0.6) b.saved++;
      let d;
      if (b.dead) d = s * 10;
      else if (this.surge) d = s * 15;
      else d = s * back - (1 - s) * 15; // perfect: all of it back. Hopeless: 15 more gone.
      b.charge = Math.round(clamp(b.charge + d, 0, b.dead ? REVIVE : 100));
      this.award(id, Math.round(s * 15) * 10);
      return { id, s: Math.round(s * 100) / 100, before: b.before, after: b.charge, ghost: b.dead };
    }).sort((a, b) => b.s - a.s);
    const top = this.results[0].s;
    this.best = top > 0 ? this.results.filter((r) => r.s === top).map((r) => r.id) : [];
    this.betWins = Object.keys(this.bets).filter((id) => (this.inMini.length > 1 ? this.best.includes(this.bets[id]) : (this.bets[id] === 'yes') === (top >= 0.6)));
    for (const id of this.betWins) this.award(id, 150);
    // Who died, who came back?
    this.died = this.ids.filter((id) => !this.bat[id].dead && this.bat[id].charge <= 0);
    this.back = this.ids.filter((id) => this.bat[id].dead && this.bat[id].charge >= REVIVE);
    this.go('results', 5.6, this.afterMini);
  }
  afterMini() {
    for (const id of this.died) { const b = this.bat[id]; b.dead = true; b.charge = 0; b.died++; }
    for (const id of this.back) { const b = this.bat[id]; b.dead = false; b.charge = REVIVE; b.revived++; }
    if (this.died.length || this.back.length) return this.go('lights', this.died.length ? (this.back.length ? 8.5 : 6) : 4.5, this.afterLights);
    this.afterLights();
  }
  afterLights() {
    if (!this.last && this.round % 5 === 0) return this.go('scores', 6, this.nextRound);
    this.nextRound();
  }

  // ---------- finale ----------
  finaleIntro() {
    this.clearGains();
    // Living batteries start on steps 1 to 4, best first. Ghosts start at 0.
    const rate = (id) => this.scores[id] + this.bat[id].charge * 20;
    const live = this.living().sort((a, b) => rate(b) - rate(a));
    this.pos = {};
    for (const id of this.ids) this.pos[id] = 0;
    live.forEach((id, i) => { this.pos[id] = live.length === 1 ? 4 : 4 - Math.round((i / (live.length - 1)) * 3); });
    this.wasDead = this.ids.filter((id) => this.bat[id].dead);
    this.fullest = this.living().sort((a, b) => this.bat[b].charge - this.bat[a].charge)[0];
    this.step = 0; this.quiet = 0; this.items = [];
    this.go('finale', 11, this.nextStep);
  }
  nextStep() {
    this.step++;
    this.fresh = !this.items.length;
    if (this.fresh) {
      const c = this.draw('race', RACE)[0];
      let four;
      // Four items per category, never all yes or all no.
      do four = shuffle([...c.yes.map((t) => ({ t, yes: true })), ...c.no.map((t) => ({ t, yes: false }))]).slice(0, 4); while (four.every((x) => x.yes === four[0].yes));
      this.race = { q: c.q };
      this.items = four;
    }
    this.item = this.items.pop();
    this.calls = {}; // id -> {yes, t}
    this.crowdPicks.clear();
    this.go('race', this.fresh ? 8 : 6, this.raceReveal, true);
  }
  raceReveal() {
    const quick = this.fresh ? 4.5 : 3;
    const plugs = [];
    this.moves = {};
    for (const id of this.ids) {
      const c = this.calls[id], from = this.pos[id];
      let to = from;
      if (c && c.yes === this.item.yes) {
        this.bat[id].plugRight++;
        if (from === TRACK - 1) { to = TRACK; plugs.push(id); } else to = Math.min(TRACK - 1, from + (c.t <= quick ? 2 : 1));
      } else if (c) to = Math.max(0, from - 1);
      this.pos[id] = to;
      this.moves[id] = { from, to, ok: c ? c.yes === this.item.yes : null };
    }
    // Two plugs at once: the faster one wins. Closer than 0.3 s is the network talking, so the score decides.
    plugs.sort((a, b) => Math.floor(this.calls[a].t / 0.3) - Math.floor(this.calls[b].t / 0.3) || this.scores[b] - this.scores[a]);
    this.plugged = plugs;
    this.quiet = Object.keys(this.calls).length ? 0 : this.quiet + 1;
    const over = plugs.length || this.step >= MAX_STEPS || this.quiet >= 3;
    this.go('raceout', plugs.length ? 3.4 : 2.7, over ? this.plugIn : this.nextStep);
  }
  plugIn() {
    // The finishing order decides the game, so hand out points until the scores say the same thing.
    const at = (id) => { const i = this.plugged.indexOf(id); return i < 0 ? 99 : i; };
    const order = this.ids.slice().sort((a, b) => at(a) - at(b) || this.pos[b] - this.pos[a] || this.scores[b] - this.scores[a]);
    this.clearGains();
    order.forEach((id, i) => this.award(id, this.pos[id] * 100 + (i === 0 && this.pos[id] > 0 ? 1000 : 0)));
    for (let i = order.length - 2; i >= 0; i--) {
      const a = order[i], b = order[i + 1];
      if (this.scores[a] > this.scores[b]) continue;
      if (this.pos[a] === this.pos[b] && this.scores[a] === this.scores[b] && at(a) === at(b)) continue; // a real tie
      this.award(a, this.scores[b] - this.scores[a] + 50);
    }
    this.order = order;
    this.go('plugin', 8, this.wrapUp);
  }
  wrapUp() {
    const out = [], used = new Set();
    const give = (key, min, title, note, low) => {
      const list = this.ids.filter((id) => !used.has(id) && key(this.bat[id], id) >= min).sort((a, b) => key(this.bat[b], b) - key(this.bat[a], a));
      if (!list.length || out.length >= 4) return;
      used.add(list[0]);
      out.push({ id: list[0], title, note: note(this.bat[list[0]]) });
    };
    const s = (n) => (n === 1 ? '' : 's');
    give((b, id) => (id === this.order[0] && (b.dead || b.died) ? 1 : 0), 1, 'Undead champion', () => 'Died, then won anyway');
    give((b) => b.stole, 6, 'Vampire cable', (b) => `Sucked ${b.stole}% out of the living`);
    give((b) => b.boom, 2, 'Cuts the red wire', (b) => `Hit the live one ${b.boom} times`);
    give((b) => b.revived, 1, 'Jump-started', (b) => `Came back to life ${b.revived} time${s(b.revived)}`);
    give((b, id) => (id === this.fullest && b.charge > 0 ? 1 : 0), 1, 'Never unplugged', (b) => `Reached the finale with ${b.charge}% left`);
    give((b) => (b.right >= 3 ? 20 - b.time / b.right : 0), 5, 'Greased thumb', (b) => `Right answers in ${(b.time / b.right).toFixed(1)} seconds`);
    give((b) => b.saved, 2, 'Rubber gloves', (b) => `Walked out of ${b.saved} Short Circuits`);
    give((b) => b.wrong, 3, 'Loose connection', (b) => `${b.wrong} wrong answers, all confident`);
    this.finish(out);
  }

  // ---------- inputs ----------
  input(p, d) {
    const b = this.bat[p.id];
    if (typeof d.haunt === 'string' && ['question', 'lights', 'scores'].includes(this.phase)) {
      if (!b.dead || !this.has(d.haunt) || this.bat[d.haunt].dead || b.haunt === d.haunt) return;
      b.haunt = d.haunt;
      return this.sync();
    }
    if (this.phase === 'question') {
      if (this.picks[p.id] || !Number.isInteger(d.pick) || d.pick < 0 || d.pick > 3) return;
      this.picks[p.id] = { i: d.pick, t: this.elapsed() };
      return this.check();
    }
    if (d.bet != null && this.canBet(p.id)) {
      if (this.bets[p.id]) return;
      if (this.inMini.length > 1 ? !this.inMini.includes(d.bet) : d.bet !== 'yes' && d.bet !== 'no') return;
      this.bets[p.id] = d.bet;
      return this.syncSoon();
    }
    if (this.phase === 'mini') {
      const run = this.has(p.id) && this.inMini.includes(p.id) && this.runs[p.id];
      if (!run || this.mini.done(this.setup, run)) return;
      const r = this.mini.input(this.setup, run, d, this.elapsed());
      if (!r) return;
      this.miniCheck();
      return r === 'now' ? this.sync() : this.syncSoon();
    }
    if (this.phase === 'race') {
      if (this.calls[p.id] || typeof d.yes !== 'boolean') return;
      this.calls[p.id] = { yes: d.yes, t: this.elapsed() };
      return this.check();
    }
  }
  presence() { if (this.phase === 'question' || this.phase === 'race') this.check(); else if (this.phase === 'mini') this.miniCheck(); }
  check() { if (this.allIn(this.ids, this.phase === 'race' ? this.calls : this.picks)) this.advance(); else this.sync(); }
  crowdInput(m, d) {
    if (this.crowdPicks.has(m.id)) return;
    if (this.phase === 'question' && Number.isInteger(d.pick) && d.pick >= 0 && d.pick < 4) this.crowdPicks.set(m.id, d.pick);
    else if (this.phase === 'race' && typeof d.yes === 'boolean') this.crowdPicks.set(m.id, d.yes ? 0 : 1);
    else return;
    this.syncSoon();
  }
  /** Percent of the audience for each option, or null when there is no audience. */
  crowdShare(n) {
    const all = [...this.crowdPicks.values()];
    if (!all.length) return null;
    return Array.from({ length: n }, (_, i) => Math.round((all.filter((x) => x === i).length / all.length) * 100));
  }

  // ---------- views ----------
  bats() { return this.ids.map((id) => ({ id, charge: this.bat[id].charge, before: this.bat[id].before, dead: this.bat[id].dead })); }
  /** The clock of a mini-game: real milliseconds, so phones can line up their own animation. */
  tick() { return { t: Math.round(this.elapsed() * 100) / 100, secs: this.secs, left: Math.round(this.msLeft()), full: Math.round(this.full) }; }
  miniInfo() { return { id: this.mini.id, title: this.mini.title, rule: this.mini.rule, dur: this.mini.dur }; }

  /** What both the TV and the phones may know about this phase. */
  common() {
    const v = { n: this.round, last: !!this.last };
    switch (this.phase) {
      case 'category': v.cat = this.q.cat; break;
      case 'question': Object.assign(v, { cat: this.q.cat, q: this.q.text, opts: this.q.opts }); break;
      case 'reveal': Object.assign(v, { cat: this.q.cat, q: this.q.text, opts: this.q.opts, right: this.q.right, crowd: this.crowdShare(4), surge: this.surge }); break;
      case 'warmup': Object.assign(v, { mini: this.miniInfo(), who: this.inMini, surge: this.surge }); break;
      case 'mini': Object.assign(v, { mini: this.miniInfo(), who: this.inMini, surge: this.surge, shared: this.mini.shared(this.setup, this.elapsed()) }, this.tick()); break;
      case 'results': Object.assign(v, { mini: this.miniInfo(), best: this.best, surge: this.surge }); break;
      case 'lights': Object.assign(v, { died: this.died, back: this.back }); break;
      case 'finale': v.track = TRACK; break;
      case 'race': Object.assign(v, { step: this.step, q: this.race.q, item: this.item.t, fresh: this.fresh, track: TRACK }); break;
      case 'raceout': Object.assign(v, { step: this.step, q: this.race.q, item: this.item.t, yes: this.item.yes, plugged: this.plugged, crowd: this.crowdShare(2), track: TRACK }); break;
      case 'plugin': Object.assign(v, { order: this.order, won: this.plugged.length > 0 }); break;
      default:
    }
    return v;
  }
  tv() {
    const v = this.common();
    v.bats = this.bats();
    switch (this.phase) {
      case 'question': v.doneIds = Object.keys(this.picks); break;
      case 'reveal':
        v.picks = this.ids.filter((id) => this.picks[id]).map((id) => ({ id, i: this.picks[id].i }));
        v.gains = Object.assign({}, this.gains); v.leeches = this.leeches; v.inMini = this.inMini;
        break;
      case 'warmup': case 'mini':
        v.bets = Object.keys(this.bets).map((id) => ({ id, on: this.bets[id] }));
        if (this.phase === 'mini') v.runs = this.inMini.map((id) => ({ id, done: this.mini.done(this.setup, this.runs[id]), ...this.mini.tv(this.setup, this.runs[id]) }));
        break;
      case 'results': v.results = this.results; v.betWins = this.betWins; break;
      case 'scores': v.board = this.board(); break;
      case 'finale': case 'race': case 'raceout': case 'plugin':
        v.lanes = this.ids.map((id) => ({ id, pos: this.pos[id], ghost: this.wasDead.includes(id) }));
        if (this.phase === 'race') v.doneIds = Object.keys(this.calls);
        if (this.phase === 'raceout') v.moves = this.moves;
        break;
      default:
    }
    return v;
  }
  phone(p) {
    const v = this.common(), b = this.bat[p.id];
    v.me = { charge: b.charge, before: b.before, dead: b.dead };
    v.revive = REVIVE;
    const haunting = () => { if (b.dead) { v.haunts = this.living(); v.haunt = v.haunts.includes(b.haunt) ? b.haunt : null; } };
    switch (this.phase) {
      case 'question': v.pick = this.picks[p.id] ? this.picks[p.id].i : null; v.done = v.pick != null; if (v.done) haunting(); break;
      case 'reveal': {
        v.pick = this.picks[p.id] ? this.picks[p.id].i : null; v.gain = this.gains[p.id]; v.inMini = this.inMini.includes(p.id);
        v.lost = this.leeches.filter((l) => l.to === p.id).map((l) => l.from); v.stole = (this.leeches.find((l) => l.from === p.id) || {}).n || 0;
        break;
      }
      case 'warmup': case 'mini': {
        v.inMini = this.inMini.includes(p.id); v.bet = this.bets[p.id] || null; v.canBet = this.canBet(p.id);
        if (this.phase === 'mini' && v.inMini) { v.run = this.mini.phone(this.setup, this.runs[p.id]); v.done = this.mini.done(this.setup, this.runs[p.id]); } else v.done = v.inMini || !!v.bet || !v.canBet;
        break;
      }
      case 'results': v.result = this.results.find((r) => r.id === p.id) || null; v.betWon = this.betWins.includes(p.id); v.bet = this.bets[p.id] || null; break;
      case 'lights': v.iDied = this.died.includes(p.id); v.iBack = this.back.includes(p.id); haunting(); v.done = !b.dead || !!v.haunt; break;
      case 'scores': haunting(); v.done = !b.dead || !!v.haunt; break;
      case 'finale': v.pos = this.pos[p.id]; v.ghost = b.dead; break;
      case 'race': v.pos = this.pos[p.id]; v.call = this.calls[p.id] ? this.calls[p.id].yes : null; v.done = v.call != null; break;
      case 'raceout': v.move = this.moves[p.id]; break;
      case 'plugin': v.place = this.order.indexOf(p.id) + 1; break;
      default:
    }
    return v;
  }
  crowd(m) {
    const v = this.common();
    if (this.phase === 'question' || this.phase === 'race') { v.done = this.crowdPicks.has(m.id); }
    if (this.phase === 'reveal' || this.phase === 'raceout') v.mine = this.crowdPicks.has(m.id) ? this.crowdPicks.get(m.id) : null;
    if (this.phase === 'mini') { delete v.shared; } // nothing to do here but watch
    return v;
  }
}
