import { Game } from '../../server/game.js';
import { YESNO, WHO } from './content.js';

const ROUNDS = ['yesno', 'who', 'yesno', 'who', 'yesno', 'who', 'yesno'];

export default class ReadTheRoom extends Game {
  static meta = {
    id: 'read-the-room', order: 6, title: 'Read the Room', tagline: 'Everyone has secrets. Guess how many.',
    min: 3, max: 10, minutes: 10, color: '#FF7FB0',
    howTo: ['Answer honestly. Nobody sees who said what.', 'Guess how many people said yes, or who the room picked.', 'The closer you are, the more you score.'],
  };

  start() { this.round = -1; this.exact = {}; this.picked = {}; this.miss = {}; this.nextRound(); }

  nextRound() {
    this.round++;
    if (this.round >= ROUNDS.length) return this.wrapUp();
    this.kind = ROUNDS[this.round];
    this.mult = this.round === ROUNDS.length - 1 ? 2 : 1;
    this.prompt = this.kind === 'yesno' ? this.draw('yesno', YESNO)[0] : this.draw('who', WHO)[0];
    this.answers = {}; // yesno: {yes, guess}; who: {pick}
    this.result = null;
    this.clearGains();
    this.setPhase('answer', { seconds: 40, then: this.reveal });
  }

  input(p, d) {
    if (this.phase !== 'answer' || this.answers[p.id]) return;
    if (this.kind === 'yesno') {
      if (typeof d.yes !== 'boolean' || !Number.isInteger(d.guess) || d.guess < 0 || d.guess > this.ids.length) return;
      this.answers[p.id] = { yes: d.yes, guess: d.guess };
    } else {
      if (!this.has(d.pick)) return;
      this.answers[p.id] = { pick: d.pick };
    }
    this.check();
  }
  presence() { if (this.phase === 'answer') this.check(); }
  check() { if (this.allIn(this.ids, this.answers)) this.advance(); else this.sync(); }

  reveal() {
    const in_ = Object.keys(this.answers);
    if (this.kind === 'yesno') {
      const yes = in_.filter((id) => this.answers[id].yes).length;
      const guesses = in_.map((id) => {
        const off = Math.abs(this.answers[id].guess - yes);
        const pts = (off === 0 ? 1000 : off === 1 ? 400 : 0) * this.mult;
        this.award(id, pts);
        this.miss[id] = (this.miss[id] || 0) + off;
        if (!off) this.exact[id] = (this.exact[id] || 0) + 1;
        return { id, guess: this.answers[id].guess, pts };
      }).sort((a, b) => b.pts - a.pts || a.guess - b.guess);
      this.result = { yes, total: in_.length, guesses, at: 2000 + yes * 320 };
    } else {
      const votes = {};
      for (const id of in_) votes[this.answers[id].pick] = (votes[this.answers[id].pick] || 0) + 1;
      const top = Math.max(0, ...Object.values(votes));
      const winners = Object.keys(votes).filter((id) => votes[id] === top);
      const right = in_.filter((id) => top > 1 && winners.includes(this.answers[id].pick));
      for (const id of right) { this.award(id, 700 * this.mult); this.exact[id] = (this.exact[id] || 0) + 1; }
      for (const id in votes) this.picked[id] = (this.picked[id] || 0) + votes[id];
      this.result = { votes, winners: top > 1 ? winners : [], right: right.length, at: 1700 + in_.length * 300 };
    }
    // `at` (ms) is when the TV shows who scored. The phones wait for it too. The last round goes straight to the podium.
    this.setPhase('reveal', { hold: this.result.at / 1000 + 5.5, then: this.round === ROUNDS.length - 1 ? this.wrapUp : this.standings });
  }
  standings() { this.setPhase('scores', { hold: 6, then: this.nextRound }); }

  wrapUp() {
    const most = (map) => this.ids.filter((id) => map[id]).sort((a, b) => map[b] - map[a])[0];
    const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');
    const out = [], reader = most(this.exact), suspect = most(this.picked), alien = most(this.miss);
    if (reader) out.push({ id: reader, title: 'Mind reader', note: `got it exactly right ${times(this.exact[reader])}` });
    if (suspect) out.push({ id: suspect, title: 'The usual suspect', note: `got picked ${times(this.picked[suspect])}` });
    if (alien && this.miss[alien] > 3 && alien !== reader) out.push({ id: alien, title: 'New to this planet', note: `missed by ${this.miss[alien]} people in total` });
    this.finish(out);
  }

  common() { return { round: this.round + 1, rounds: ROUNDS.length, kind: this.kind, prompt: this.prompt, double: this.mult === 2 }; }
  tv() {
    const v = this.common();
    if (this.phase === 'answer') v.doneIds = Object.keys(this.answers);
    if (this.phase === 'answer') v.ids = this.ids;
    if (this.phase === 'reveal') v.result = this.result;
    if (this.phase === 'scores') v.board = this.board();
    return v;
  }
  phone(p) {
    const v = this.common();
    v.done = !!this.answers[p.id];
    if (this.phase === 'answer') v.ids = this.ids;
    if (this.phase === 'answer' && v.done) v.mine = this.answers[p.id];
    if (this.phase !== 'answer') { v.gain = this.gains[p.id]; v.at = this.result ? this.result.at : 0; }
    return v;
  }
}
