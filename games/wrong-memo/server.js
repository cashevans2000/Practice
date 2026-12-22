import { Game } from '../../server/game.js';
import { rand, shuffle } from '../../server/util.js';
import { TEXT, NUMBER, PICK, CHOICE } from './content.js';

const DECKS = { text: TEXT, number: NUMBER, pick: PICK, choice: CHOICE };
const SECONDS = { text: 45, number: 35, pick: 30, choice: 30 };
const QUIPS = 14; // how many lines tv.js has for the bottom of a memo
const RIGHT = 600; // you voted for someone who got the wrong memo
const SURVIVE = 800; // you got the wrong memo and the room did not single you out
const DODGE = 50; // each vote that went to somebody else while you had the wrong memo
const MAX_ANSWER = 40;
const MAX_VOIDS = 2; // replays of voided cases, so leaving can never make the game endless

/** A shuffled list with no kind twice in a row. */
function mixKinds(list) {
  for (let i = 0; i < 200; i++) { const s = shuffle(list); if (s.every((k, j) => !j || s[j - 1] !== k)) return s; }
  return list;
}

export default class WrongMemo extends Game {
  static meta = {
    id: 'wrong-memo', order: 4, title: 'Wrong Memo', tagline: 'One of you got a different question. It might be you.',
    min: 3, max: 10, minutes: 12, color: '#5AB8F5',
    howTo: ['Answer the question on your phone. One person secretly got a different one.', 'Nobody is told who it is. Not even them.', 'See the answers, argue out loud, then vote for the odd one out.'],
  };

  start() {
    const n = this.ids.length;
    this.kinds = mixKinds(n <= 6 ? ['text', 'text', 'number', 'pick', 'pick', 'choice'] : ['text', 'text', 'number', 'pick', 'choice']);
    this.cases = this.kinds.length;
    // Big rooms get two wrong memos in two of the cases, so more people get a turn. Never in the first one.
    this.twos = n >= 8 ? shuffle(this.kinds.map((_, i) => i).slice(1)).slice(0, 2) : [];
    this.round = -1;
    this.voids = 0;
    this.lastOdd = [];
    this.oddCount = {};
    this.stats = {};
    for (const id of this.ids) { this.oddCount[id] = 0; this.stats[id] = { right: 0, blamed: 0, blank: 0, fooled: 0, of: 0 }; }
    this.nextCase();
  }

  gone(id) { const m = this.room.member(id); return !m || !!m.gone; }
  staff() { return this.ids.filter((id) => !this.gone(id)); }

  nextCase() {
    this.round++;
    if (this.round >= this.cases) return this.wrapUp();
    this.deal();
  }

  deal() {
    const staff = this.staff();
    if (staff.length < 3) return this.closeOffice();
    const present = staff.filter((id) => this.here(id));
    this.cast = present.length >= 3 ? present : staff; // who this case is about
    this.kind = this.kinds[this.round];
    this.mult = this.round === this.cases - 1 ? 2 : 1;
    this.pair = this.draw(this.kind, DECKS[this.kind])[0];
    this.quip = this.draw('quip', Array.from({ length: QUIPS }, (_, i) => i))[0];
    this.options = this.pair.options ? shuffle(this.pair.options) : null;
    this.odds = this.pickOdds(this.twos.includes(this.round) && this.cast.length >= 7 ? 2 : 1);
    this.answers = {};
    this.ready = {};
    this.votes = {}; // voter -> suspect
    this.crowdVotes = {}; // audience member -> suspect
    this.tally = null;
    this.result = null;
    this.clearGains();
    this.setPhase('memo', { seconds: SECONDS[this.kind], then: this.pinUp });
  }

  /** Spread evenly but not predictably: rarely picked people are likelier, nobody goes twice in a row. */
  pickOdds(n) {
    const out = [];
    const present = this.cast.filter((id) => this.here(id));
    let pool = (present.length >= 3 ? present : this.cast).filter((id) => !this.lastOdd.includes(id));
    if (!pool.length) pool = this.cast.slice();
    while (out.length < n && pool.length) {
      const least = Math.min(...pool.map((id) => this.oddCount[id]));
      const ok = pool.filter((id) => this.oddCount[id] <= least + 1);
      const weights = ok.map((id) => (this.oddCount[id] === least ? 5 : 1));
      let r = rand(weights.reduce((a, b) => a + b, 0));
      const id = ok.find((_, i) => (r -= weights[i]) < 0);
      out.push(id);
      pool = pool.filter((x) => x !== id);
    }
    this.lastOdd = out;
    for (const id of out) this.oddCount[id]++;
    return out;
  }

  // ---------- inputs ----------
  input(p, d) {
    if (!this.cast.includes(p.id)) return;
    if (this.phase === 'memo') return this.answer(p, d);
    if (this.phase === 'discuss') { if (d.ready === true && !this.ready[p.id]) { this.ready[p.id] = true; this.check(); } return; }
    if (this.phase === 'vote') {
      if (this.votes[p.id] || d.vote === p.id || !this.suspects().includes(d.vote)) return;
      this.votes[p.id] = d.vote;
      this.check();
    }
  }
  answer(p, d) {
    if (this.answers[p.id]) return;
    let a;
    if (this.kind === 'text') {
      if (typeof d.text !== 'string') return;
      const text = this.text(d.text, MAX_ANSWER);
      if (!text) return this.fxTo(p.id, 'reject', { msg: 'That is empty. The form needs words.' });
      a = { text };
    } else if (this.kind === 'number') {
      if (!Number.isInteger(d.n) || d.n < 0 || d.n > 9999) return;
      a = { text: String(d.n) };
    } else if (this.kind === 'pick') {
      if (!this.suspects().includes(d.pick)) return;
      a = { text: this.name(d.pick), pick: d.pick };
    } else {
      if (!Number.isInteger(d.choice) || d.choice < 0 || d.choice >= this.options.length) return;
      a = { text: this.options[d.choice] };
    }
    this.answers[p.id] = a;
    this.check();
  }
  crowdInput(m, d) {
    if ((this.phase !== 'discuss' && this.phase !== 'vote') || !this.suspects().includes(d.vote)) return;
    this.crowdVotes[m.id] = d.vote; // they may change their mind until the vote closes
    this.sync();
  }
  /** People in this case who have not walked out. */
  suspects() { return this.cast.filter((id) => !this.gone(id)); }

  presence() {
    if (!['memo', 'pin', 'discuss', 'vote'].includes(this.phase)) return;
    if (this.odds.every((id) => this.gone(id))) return this.voidCase();
    this.check();
  }
  check() {
    if (this.phase === 'memo' && this.allIn(this.cast, this.answers)) return this.advance();
    if (this.phase === 'vote' && this.allIn(this.cast, this.votes)) return this.advance();
    // Phones fall asleep while people argue, so one phone that is still awake must not end the talk for everybody.
    if (this.phase === 'discuss' && this.allIn(this.cast, this.ready) && Object.keys(this.ready).length * 2 >= this.suspects().length) return this.advance();
    this.sync();
  }

  // ---------- the case ----------
  pinUp() {
    // The only odd one wandered off without answering: there is nothing to find.
    if (this.odds.every((id) => !this.answers[id] && !this.here(id))) return this.voidCase();
    this.board_ = shuffle(this.cast).map((id) => ({ id, ...(this.answers[id] || { blank: true }) }));
    for (const id of this.cast) if (!this.answers[id]) this.stats[id].blank++;
    this.setPhase('pin', { hold: 5 + this.board_.length * 0.75, then: this.discuss });
  }
  discuss() { this.setPhase('discuss', { seconds: Math.min(75, 52 + this.cast.length * 2.5), then: this.vote }); }
  vote() { this.setPhase('vote', { seconds: this.cast.length > 6 ? 25 : 20, then: this.count }); }

  count() {
    const cast = shuffle(Object.keys(this.votes)).map((by) => ({ by, to: this.votes[by] }));
    const room = {};
    for (const to of Object.values(this.crowdVotes)) if (this.cast.includes(to)) room[to] = (room[to] || 0) + 1;
    const most = Math.max(0, ...Object.values(room));
    const fav = Object.keys(room).filter((id) => room[id] === most);
    if (most && fav.length === 1) cast.push({ by: null, to: fav[0] }); // the whole audience is one vote, and it lands last
    const counts = {};
    for (const v of cast) counts[v.to] = (counts[v.to] || 0) + 1;
    const top = Math.max(0, ...Object.values(counts));
    this.tally = { votes: cast, counts, top: Object.keys(counts).filter((id) => counts[id] === top) };
    this.setPhase('tally', { hold: 1 + cast.length * 0.6 + 3, then: this.unmask });
  }

  unmask() {
    const { counts, top } = this.tally;
    const innocentMax = Math.max(0, ...this.cast.filter((id) => !this.odds.includes(id)).map((id) => counts[id] || 0));
    const voters = Object.keys(this.votes);
    const pay = {}; // paid out on the points beat, because phones show live scores and would spoil the reveal
    const odds = this.odds.map((id) => {
      const got = voters.filter((v) => this.votes[v] === id).length;
      const could = voters.filter((v) => v !== id).length;
      const caught = (counts[id] || 0) > innocentMax;
      const blank = !this.answers[id];
      // Hiding from the form is not a disguise: a blank answer earns nothing for getting away.
      const pts = blank || !could ? 0 : ((caught ? 0 : SURVIVE) + (could - got) * DODGE) * this.mult;
      pay[id] = (pay[id] || 0) + pts;
      const s = this.stats[id];
      if (!caught && !blank && could && (could - got) / could >= (s.of ? s.fooled / s.of : 0)) { s.fooled = could - got; s.of = could; }
      return { id, caught, blank, text: blank ? '' : this.answers[id].text, votes: counts[id] || 0, pts };
    });
    const right = voters.filter((v) => this.odds.includes(this.votes[v]));
    for (const id of right) { pay[id] = (pay[id] || 0) + RIGHT * this.mult; this.stats[id].right++; }
    for (const v of voters) if (!this.odds.includes(this.votes[v])) this.stats[this.votes[v]].blamed++;
    const accused = top.length === 1 ? top[0] : null;
    // When each beat happens, in milliseconds. The TV and the phones both follow this.
    const t = {};
    t.stamp = accused ? 2400 : 0;
    const same = accused && odds.length === 1 && odds[0].id === accused;
    t.odd = same ? 2400 : accused ? 6000 : 3400;
    t.memos = t.odd + (same ? 1700 : 2700);
    t.wrong = t.memos + 1700;
    t.points = t.wrong + 2300;
    const theirs = accused ? this.answers[accused] : null;
    this.result = { accused, accusedText: theirs ? theirs.text : '', innocent: !!accused && !this.odds.includes(accused), tie: top.length > 1, odds, right, rightPts: RIGHT * this.mult, same, t, pay };
    this.owed = pay;
    this.setPhase('unmask', { hold: t.points / 1000 + 5, then: this.standings });
    this.after(t.points / 1000, this.payOut);
  }
  payOut() {
    if (!this.owed) return;
    const pay = this.owed;
    this.owed = null;
    for (const id of Object.keys(pay)) this.award(id, pay[id]);
    this.sync();
  }
  standings() { this.payOut(); this.setPhase('scores', { hold: 6, then: this.nextCase }); }

  voidCase() {
    const names = this.odds.map((id) => this.name(id));
    this.voided = { who: names.join(' and '), wrong: this.pair.wrong };
    this.clearGains();
    const replay = this.voids++ < MAX_VOIDS;
    this.setPhase('void', { hold: 7, then: replay ? this.deal : this.nextCase });
  }
  closeOffice() { this.setPhase('closed', { hold: 6, then: this.wrapUp }); }

  wrapUp() {
    const best = (f) => { const id = this.ids.slice().sort((a, b) => f(this.stats[b]) - f(this.stats[a]))[0]; return f(this.stats[id]) > 0 ? id : null; };
    const s = this.stats, out = [], times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');
    const face = best((x) => (x.of ? x.fooled / x.of + x.fooled / 1000 : 0));
    if (face) out.push({ id: face, title: 'Best poker face', note: `Wrong memo, and fooled ${s[face].fooled} of ${s[face].of}` });
    const nose = best((x) => x.right);
    if (nose) out.push({ id: nose, title: 'Sharpest nose', note: `Sniffed out the wrong memo ${times(s[nose].right)}` });
    const blamed = best((x) => x.blamed);
    if (blamed) out.push({ id: blamed, title: 'Most wrongly accused', note: `${s[blamed].blamed} ${s[blamed].blamed === 1 ? 'vote' : 'votes'} while completely innocent` });
    const blank = best((x) => x.blank);
    if (blank) out.push({ id: blank, title: 'Allergic to paperwork', note: `Left it blank ${times(s[blank].blank)}` });
    this.finish(out);
  }

  // ---------- views ----------
  // Before 'unmask' nothing here may hint that a second question exists, or who has it. Not even on that player's own phone.
  common() { return { round: this.round + 1, rounds: this.cases, kind: this.kind, double: this.mult === 2 }; }
  tv() {
    const v = this.common(), ph = this.phase;
    if (ph === 'memo') { v.ids = this.cast; v.doneIds = Object.keys(this.answers); v.quip = this.quip; }
    if (['pin', 'discuss', 'vote', 'tally'].includes(ph)) { v.q = this.pair.real; v.board = this.board_; v.wrongs = this.odds.length; v.staff = this.suspects().length; }
    if (ph === 'discuss') v.ready = Object.keys(this.ready).length;
    if (ph === 'vote') v.votedIds = Object.keys(this.votes);
    if (ph === 'tally') v.tally = this.tally;
    if (ph === 'unmask') { v.q = this.pair.real; v.wrong = this.pair.wrong; v.result = this.result; }
    if (ph === 'scores') v.board = this.board();
    if (ph === 'void') v.voided = this.voided;
    return v;
  }
  phone(p) {
    const v = this.common(), ph = this.phase, id = p.id;
    if (ph === 'closed') return v;
    if (!this.cast.includes(id)) return { ...v, out: true, done: true };
    if (ph === 'memo') {
      v.done = !!this.answers[id];
      v.q = this.odds.includes(id) ? this.pair.wrong : this.pair.real;
      if (this.kind === 'choice') v.options = this.options;
      if (this.kind === 'pick') v.ids = this.suspects();
    }
    if (ph === 'discuss') { v.done = !!this.ready[id]; v.mine = this.answers[id] ? this.answers[id].text : ''; v.waiting = this.suspects().filter((x) => this.here(x) && !this.ready[x]).length; }
    if (ph === 'vote') { v.done = !!this.votes[id]; v.list = this.lineup(id); v.wrongs = this.odds.length; }
    if (ph === 'unmask') {
      const o = this.result.odds.find((x) => x.id === id);
      v.at = this.result.t.points;
      v.gain = this.result.pay[id] || 0;
      v.odd = o ? { caught: o.caught, blank: o.blank } : null;
      v.voted = this.votes[id] || null;
      v.right = this.result.right.includes(id);
    }
    return v;
  }
  lineup(not) { const ok = this.suspects(); return this.board_.filter((b) => b.id !== not && ok.includes(b.id)).map((b) => ({ id: b.id, text: b.blank ? null : b.text })); }
  crowd(m) {
    const v = { ...this.common(), watch: true };
    if (this.phase === 'discuss' || this.phase === 'vote') { v.list = this.lineup(null); v.mine = this.crowdVotes[m.id] || null; }
    return v;
  }
}
