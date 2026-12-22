import { Game } from '../../server/game.js';
import { looseKey, pickOne, rand, shuffle } from '../../server/util.js';
import { FACE, FINAL, SAFETY, LINES } from './content.js';

const MAX = 60;
const PER_VOTE = 500; // last round: three times what an average round 1 answer pays
const FINAL_VOTES = 3;
const FEW = 3; // the kitchen tops the last round up to this many slips

const pairKey = (a, b) => [a, b].sort().join('+');
const add = (o, id, n = 1) => { o[id] = (o[id] || 0) + n; };

export default class Clapback extends Game {
  static meta = {
    id: 'clapback', order: 1, title: 'Clapback', tagline: 'Two answers enter. One gets eaten.',
    min: 3, max: 10, minutes: 12, color: '#F04A2A',
    howTo: ['Finish two prompts on your phone. Be funny, not correct.', 'Two answers go head to head. Everyone else picks the better one.', 'Every vote pays. Get all of them for a clean plate bonus.'],
  };

  start() {
    this.round = 0;
    this.usedPairs = {};
    this.stat = { sweeps: {}, lost: {}, wins: {}, jinx: {}, safety: {}, zero: {}, odd: {}, froze: {}, chars: {}, votes: {} };
    this.nextRound();
  }

  nextRound() {
    this.round++;
    this.mult = this.round;
    this.clearGains();
    this.duels = [];
    this.duel = null;
    this.setPhase('round', { hold: 6, then: this.round < 3 ? this.openKitchen : this.openFinal });
  }

  // ---------- rounds 1 and 2: writing ----------
  /** Seats in a ring: prompt i goes to seat i and seat i+1, so everyone gets exactly two. */
  ring() {
    let best = null, low = Infinity;
    for (let t = 0; t < 60 && low > 0; t++) {
      const o = shuffle(this.ids);
      const again = o.filter((id, i) => this.usedPairs[pairKey(id, o[(i + 1) % o.length])]).length;
      if (again < low) { low = again; best = o; }
    }
    return best;
  }
  openKitchen() {
    const o = this.ring();
    const prompts = this.draw('face', FACE, o.length);
    this.duels = o.map((id, i) => {
      const other = o[(i + 1) % o.length];
      this.usedPairs[pairKey(id, other)] = true;
      return { prompt: prompts[i], who: rand(2) ? [id, other] : [other, id], slips: {} };
    });
    this.work = {};
    for (const id of this.ids) this.work[id] = shuffle(this.duels.filter((d) => d.who.includes(id)));
    this.drafts = {};
    this.setPhase('write', { seconds: 80, then: this.closeKitchen });
  }
  slot(id) { return this.work[id].filter((d) => d.slips[id]).length; }

  /** A premade joke nobody else in this pile is using. */
  house(taken) {
    let t = SAFETY[0];
    for (let i = 0; i < 12; i++) { t = this.draw('safety', SAFETY)[0]; if (!taken.includes(looseKey(t))) break; }
    return t;
  }

  inWrite(p, d) {
    const n = this.slot(p.id);
    const duel = this.work[p.id][n];
    if (!duel || d.slot !== n) return; // a double tap must not answer the next prompt
    if (typeof d.draft === 'string') { this.drafts[p.id] = this.text(d.draft, MAX); return; }
    if (d.safety === true) duel.slips[p.id] = { text: this.house(Object.values(duel.slips).map((s) => looseKey(s.text))), kind: 'safety' };
    else if (typeof d.text === 'string') {
      const text = this.text(d.text, MAX);
      if (!text) return this.fxTo(p.id, 'reject', { msg: 'That came through blank. Try again.' });
      duel.slips[p.id] = { text, kind: 'typed' };
    } else return;
    delete this.drafts[p.id];
    this.checkWrite();
  }
  checkWrite() {
    const done = this.ids.filter((id) => this.slot(id) >= this.work[id].length);
    if (this.allIn(this.ids, done)) this.advance(); else this.sync();
  }

  closeKitchen() {
    // Half a joke in the box still counts. Often it is funnier.
    for (const id of this.ids) {
      const duel = this.work[id][this.slot(id)];
      if (duel && this.drafts[id]) duel.slips[id] = { text: this.drafts[id], kind: 'typed' };
    }
    this.duels = this.duels.filter((d) => d.who.some((id) => d.slips[id]));
    for (const d of this.duels) for (const id of d.who) if (!d.slips[id]) {
      d.slips[id] = { text: this.house(Object.values(d.slips).map((s) => looseKey(s.text))), kind: 'missing' };
      add(this.stat.froze, id);
    }
    // Try not to show the same person twice in a row.
    let best = this.duels, low = Infinity;
    for (let t = 0; t < 80 && low > 0; t++) {
      const o = shuffle(this.duels);
      const n = o.filter((d, i) => i && d.who.some((id) => o[i - 1].who.includes(id))).length;
      if (n < low) { low = n; best = o; }
    }
    this.duels = best;
    this.total = best.length;
    this.at = -1;
    if (!best.length) return this.setPhase('empty', { hold: 6, then: this.standings });
    this.nextDuel();
  }

  // ---------- face-offs ----------
  nextDuel() {
    this.at++;
    const d = this.duel = this.duels[this.at];
    if (!d) return this.standings();
    d.no = 100 + rand(900);
    d.votes = new Map();
    d.crowd = new Map();
    d.open = false;
    const [a, b] = d.who.map((id) => d.slips[id]);
    d.slamA = 1700 + d.prompt.length * 26;
    d.slamB = d.slamA + 1300 + a.text.length * 14;
    if (looseKey(a.text) === looseKey(b.text)) {
      for (const id of d.who) { this.stat.jinx[id] = d.who.find((x) => x !== id); }
      d.line = pickOne(LINES.jinx);
      return this.setPhase('jinx', { hold: d.slamB / 1000 + 7, then: this.nextDuel });
    }
    const open = d.slamB / 1000 + 0.9;
    this.setPhase('vote', { seconds: Math.round(open + 15), then: this.countVotes });
    this.after(open, () => { d.open = true; this.sync(); this.checkVote(); });
  }
  voters() { return this.ids.filter((id) => !this.duel.who.includes(id)); }
  inVote(p, d) {
    const u = this.duel;
    if (!u.open || u.who.includes(p.id) || u.votes.has(p.id) || (d.vote !== 0 && d.vote !== 1)) return;
    u.votes.set(p.id, d.vote);
    this.checkVote();
  }
  checkVote() {
    const u = this.duel, v = this.voters();
    if (!u.open) return this.sync();
    const crowdHere = this.room.audience.some((a) => a.ws && !u.crowd.has(a.id));
    const playersDone = this.allIn(v, u.votes) || !v.some((id) => this.here(id));
    if (!playersDone) return this.sync();
    // Give the audience a moment to finish, but never make the room wait for them.
    if (!crowdHere) return this.advance();
    if (!u.lastCall) { u.lastCall = true; this.after(3, this.advance); }
    this.sync();
  }

  countVotes() {
    const u = this.duel;
    const got = [0, 1].map((i) => [...u.votes].filter(([, v]) => v === i).map(([id]) => id));
    const cr = [0, 1].map((i) => [...u.crowd.values()].filter((v) => v === i).length);
    const crowd = cr[0] === cr[1] ? -1 : cr[0] > cr[1] ? 0 : 1; // the audience is one extra voter, together
    const n = got.map((g, i) => g.length + (crowd === i ? 1 : 0));
    const total = n[0] + n[1];
    const lead = n[0] === n[1] ? -1 : n[0] > n[1] ? 0 : 1;
    const sweep = lead >= 0 && total >= 2 && n[1 - lead] === 0;
    const slips = u.who.map((id, i) => {
      const s = u.slips[id];
      const rate = s.kind === 'typed' ? 1 : s.kind === 'safety' ? 0.5 : 0;
      const share = total ? n[i] / total : 0;
      const pts = Math.round(1000 * share * this.mult * rate / 10) * 10;
      const bonus = sweep && lead === i ? 500 * this.mult * rate : 0;
      this.award(id, pts + bonus);
      if (s.kind !== 'missing') {
        add(this.stat.votes, id, n[i]);
        if (lead === i) add(this.stat.wins, id); else add(this.stat.lost, id, n[i]);
        if (sweep && lead === i) add(this.stat.sweeps, id);
        if (total && !n[i]) add(this.stat.zero, id);
      }
      if (s.kind === 'safety') add(this.stat.safety, id);
      if (s.kind === 'typed') add(this.stat.chars, id, s.text.length);
      return { text: s.text, kind: s.kind, author: id, pct: Math.round(share * 100), pts, bonus };
    });
    if (lead >= 0 && got[1 - lead].length === 1 && total >= 3) add(this.stat.odd, got[1 - lead][0]);
    const drops = shuffle([...u.votes].map(([id, side]) => ({ id, side })).concat(crowd >= 0 ? [{ crowd: true, side: crowd }] : []));
    const step = Math.min(520, 3600 / Math.max(1, drops.length));
    const tPct = 700 + drops.length * step + 500; // when each beat lands on the TV, in ms
    const tWho = tPct + (sweep ? 3000 : 1100);
    const tPts = tWho + 1500;
    this.result = {
      slips, drops, step, lead, sweep, tPct, tWho, tPts, total,
      line: sweep ? pickOne(LINES.sweep) : !total ? pickOne(LINES.none) : lead < 0 ? pickOne(LINES.tie) : '',
      sent: pickOne(LINES.sent),
    };
    this.setPhase('reveal', { hold: tPts / 1000 + 3.4, then: this.nextDuel });
  }
  standings() { this.duel = null; this.setPhase('scores', { hold: 7, then: this.nextRound }); }

  // ---------- last round ----------
  openFinal() {
    this.prompt = this.draw('final', FINAL)[0];
    this.orders = {};
    this.drafts = {};
    this.setPhase('fwrite', { seconds: 60, then: this.closeFinal });
  }
  taken() { return Object.values(this.orders).map((o) => looseKey(o.text)); }
  inFinalWrite(p, d) {
    if (this.orders[p.id] || d.slot !== 0) return;
    if (typeof d.draft === 'string') { this.drafts[p.id] = this.text(d.draft, MAX); return; }
    if (d.safety === true) { this.orders[p.id] = { text: this.house(this.taken()), kind: 'safety' }; add(this.stat.safety, p.id); } else if (typeof d.text === 'string') {
      const text = this.text(d.text, MAX);
      if (!text) return this.fxTo(p.id, 'reject', { msg: 'That came through blank. Try again.' });
      if (this.taken().includes(looseKey(text))) return this.fxTo(p.id, 'reject', { msg: 'Somebody already ordered that. Try another.' });
      this.orders[p.id] = { text, kind: 'typed' };
    } else return;
    delete this.drafts[p.id];
    this.checkFinalWrite();
  }
  checkFinalWrite() { if (this.allIn(this.ids, this.orders)) this.advance(); else this.sync(); }
  closeFinal() {
    for (const id of this.ids) {
      const t = !this.orders[id] && this.drafts[id];
      if (t && !this.taken().includes(looseKey(t))) this.orders[id] = { text: t, kind: 'typed' };
    }
    if (!Object.keys(this.orders).length) return this.setPhase('empty', { hold: 6, then: this.wrapUp });
    const slips = Object.keys(this.orders).map((id) => ({ ...this.orders[id], author: id }));
    while (slips.length < FEW) slips.push({ text: this.house(slips.map((s) => looseKey(s.text))), kind: 'house', author: null });
    this.slips = shuffle(slips);
    this.picks = {}; // id -> list of slip indexes
    this.locked = {};
    this.crowdPick = new Map();
    this.setPhase('fvote', { seconds: 30 + this.slips.length * 2, then: this.countFinal });
  }
  inFinalVote(p, d) {
    if (this.locked[p.id] || !Array.isArray(d.votes) || d.votes.length > FINAL_VOTES) return;
    if (!d.votes.every((i) => Number.isInteger(i) && i >= 0 && i < this.slips.length && this.slips[i].author !== p.id)) return;
    this.picks[p.id] = d.votes.slice(); // kept as they tap, so running out of time never eats a vote
    if (d.send !== true || d.votes.length !== FINAL_VOTES) return;
    this.locked[p.id] = true;
    this.checkFinalVote();
  }
  checkFinalVote() { if (this.allIn(this.ids, this.locked)) this.advance(); else this.sync(); }
  countFinal() {
    const drops = [];
    for (const id of Object.keys(this.picks)) for (const i of this.picks[id]) drops.push({ id, side: i });
    const cr = this.slips.map((_, i) => [...this.crowdPick.values()].filter((v) => v === i).length);
    const most = Math.max(...cr);
    if (most > 0) drops.push({ crowd: true, side: pickOne(cr.map((n, i) => (n === most ? i : -1)).filter((i) => i >= 0)) });
    const slips = this.slips.map((s, i) => {
      const votes = drops.filter((d) => d.side === i).length;
      const pts = s.author ? votes * PER_VOTE * (s.kind === 'safety' ? 0.5 : 1) : 0;
      if (s.author) {
        this.award(s.author, pts);
        add(this.stat.votes, s.author, votes);
        if (!votes && drops.length) add(this.stat.zero, s.author);
        if (s.kind === 'typed') add(this.stat.chars, s.author, s.text.length);
      }
      return { ...s, votes, pts };
    });
    const top = Math.max(...slips.map((s) => s.votes));
    const best = top ? slips.map((s, i) => (s.votes === top ? i : -1)).filter((i) => i >= 0) : [];
    const step = Math.min(300, 4800 / Math.max(1, drops.length));
    const tWho = 900 + drops.length * step + 700;
    const tBest = tWho + 2600 + slips.length * 260;
    this.result = { slips, drops: shuffle(drops), step, best, tWho, tBest };
    this.setPhase('freveal', { hold: (tBest + (best.length ? 7000 : 2500)) / 1000, then: this.wrapUp });
  }

  wrapUp() {
    const s = this.stat;
    const pool = shuffle(this.ids);
    const lead = (o, min) => { const id = pool.filter((x) => !given.has(x)).sort((a, b) => (o[b] || 0) - (o[a] || 0))[0]; return id && (o[id] || 0) >= min ? id : null; };
    const given = new Set(), awards = [];
    const give = (id, title, note) => { if (id && awards.length < 4) { given.add(id); awards.push({ id, title, note }); } };
    const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const sweep = lead(s.sweeps, 1);
    give(sweep, 'Clean plate club', sweep && `Every single vote, ${pl(s.sweeps[sweep], 'time')}`);
    const robbed = {};
    for (const id of this.ids) if (!s.wins[id]) robbed[id] = s.lost[id] || 0;
    const rob = lead(robbed, 2);
    give(rob, 'Always the side dish', rob && `${s.lost[rob]} votes in the face-offs, zero wins`);
    const jinx = lead(Object.fromEntries(Object.keys(s.jinx).map((id) => [id, 1])), 1);
    give(jinx, 'Half a brain cell', jinx && `Shares the other half with ${this.name(s.jinx[jinx])}`);
    const safe = lead(s.safety, 2);
    give(safe, 'Friend of the kitchen', safe && `Let the cook write ${safe && s.safety[safe]} jokes`);
    const odd = lead(s.odd, 2);
    give(odd, 'Extremely picky eater', odd && `The only vote for the loser, ${pl(s.odd[odd], 'time')}`);
    const zero = lead(s.zero, 1);
    give(zero, 'Acquired taste', zero && `${pl(s.zero[zero], 'answer')} with no votes at all`);
    const froze = lead(s.froze, 2);
    give(froze, 'Still reading the menu', froze && `Ran out of time on ${froze && s.froze[froze]} orders`);
    const long = lead(s.chars, 120);
    give(long, 'Paid by the letter', long && `Typed ${long && s.chars[long]} letters of comedy`);
    this.finish(awards);
  }

  // ---------- plumbing ----------
  input(p, d) {
    if (this.phase === 'write') this.inWrite(p, d);
    else if (this.phase === 'vote') this.inVote(p, d);
    else if (this.phase === 'fwrite') this.inFinalWrite(p, d);
    else if (this.phase === 'fvote') this.inFinalVote(p, d);
  }
  crowdInput(m, d) {
    if (this.phase === 'vote' && this.duel.open && !this.duel.crowd.has(m.id) && (d.vote === 0 || d.vote === 1)) { this.duel.crowd.set(m.id, d.vote); this.checkVote(); }
    if (this.phase === 'fvote' && !this.crowdPick.has(m.id) && Number.isInteger(d.vote) && d.vote >= 0 && d.vote < this.slips.length) { this.crowdPick.set(m.id, d.vote); this.sync(); }
  }
  presence() {
    if (this.phase === 'write') this.checkWrite();
    else if (this.phase === 'vote') this.checkVote();
    else if (this.phase === 'fwrite') this.checkFinalWrite();
    else if (this.phase === 'fvote') this.checkFinalVote();
  }

  common() {
    const v = { round: this.round };
    const u = this.duel;
    if (u && ['vote', 'reveal', 'jinx'].includes(this.phase)) { v.prompt = u.prompt; v.no = u.no; v.at = this.at + 1; v.of = this.total; }
    if (this.phase === 'vote') { v.open = u.open; v.slips = u.who.map((id) => ({ text: u.slips[id].text })); }
    if (['fwrite', 'fvote', 'freveal'].includes(this.phase)) { v.prompt = this.prompt; v.worth = PER_VOTE; }
    if (this.phase === 'fvote') { v.slips = this.slips.map((s) => ({ text: s.text })); v.votes = FINAL_VOTES; }
    return v;
  }
  tv() {
    const v = this.common(), u = this.duel;
    switch (this.phase) {
      case 'write': v.ids = this.ids; v.made = {}; for (const id of this.ids) v.made[id] = this.slot(id); break;
      // No names here: listing who can vote would tell the room who wrote these.
      case 'vote': v.slamA = u.slamA; v.slamB = u.slamB; v.seats = this.voters().length; v.cast = u.votes.size; v.crowd = this.room.audience.some((a) => a.ws); break;
      case 'jinx': v.slamA = u.slamA; v.slamB = u.slamB; v.slips = u.who.map((id) => ({ text: u.slips[id].text, author: id })); v.line = u.line; break;
      case 'reveal': case 'freveal': v.result = this.result; break;
      case 'scores': v.board = this.board(); break;
      case 'fwrite': v.ids = this.ids; v.doneIds = Object.keys(this.orders); break;
      case 'fvote': v.ids = this.ids; v.doneIds = Object.keys(this.locked); break;
      default:
    }
    return v;
  }
  phone(p) {
    const v = this.common(), u = this.duel;
    v.done = true;
    if (this.phase === 'write') {
      const n = this.slot(p.id), mine = this.work[p.id];
      v.slot = n;
      v.of = mine.length;
      v.done = n >= mine.length;
      if (!v.done) v.prompt = mine[n].prompt;
      if (n && mine[n - 1].slips[p.id].kind === 'safety') v.cooked = mine[n - 1].slips[p.id].text;
      if (this.drafts[p.id]) v.draft = this.drafts[p.id];
    } else if (this.phase === 'fwrite') {
      const o = this.orders[p.id];
      v.slot = 0;
      v.of = 1;
      v.done = !!o;
      if (o && o.kind === 'safety') v.cooked = o.text;
      if (this.drafts[p.id]) v.draft = this.drafts[p.id];
    } else if (this.phase === 'vote') {
      v.wrote = u.who.indexOf(p.id);
      v.done = v.wrote >= 0 || u.votes.has(p.id);
      if (u.votes.has(p.id)) v.pick = u.votes.get(p.id);
    } else if (this.phase === 'fvote') {
      v.wrote = this.slips.findIndex((s) => s.author === p.id);
      v.done = !!this.locked[p.id];
      v.mine = this.picks[p.id] || [];
    } else if (this.phase === 'jinx') {
      v.jinxed = u.who.includes(p.id);
      v.wait = u.slamB + 1800;
    } else if (this.phase === 'reveal') {
      const r = this.result, i = u.who.indexOf(p.id);
      v.wait = r.tPts;
      if (i >= 0) v.got = { pts: r.slips[i].pts + r.slips[i].bonus, pct: r.slips[i].pct, sweep: r.sweep && r.lead === i, kind: r.slips[i].kind };
      else v.backed = !u.votes.has(p.id) ? 'none' : r.lead < 0 ? 'tie' : u.votes.get(p.id) === r.lead ? 'win' : 'lose';
    } else if (this.phase === 'freveal') {
      const s = this.result.slips.find((x) => x.author === p.id);
      v.wait = this.result.tWho + 1000;
      v.got = s ? { pts: s.pts, votes: s.votes } : null;
    }
    return v;
  }
  crowd(m) {
    const v = this.common();
    if (this.phase === 'vote') v.done = this.duel.crowd.has(m.id);
    if (this.phase === 'fvote') v.done = this.crowdPick.has(m.id);
    return v;
  }
}
