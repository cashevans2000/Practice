import { cleanText, maskSlurs, maskSwears } from './util.js';

/**
 * Base class for every game. The server owns all state; clients only draw views and send inputs.
 * See CONTRACT.md for the full guide.
 */
export class Game {
  constructor(room) {
    this.room = room;
    this.ids = room.players.map((p) => p.id); // seats are fixed for the whole game
    this.scores = {};
    this.gains = {}; // points gained since the last clearGains()
    for (const id of this.ids) { this.scores[id] = 0; this.gains[id] = 0; }
    this.phase = 'boot';
    this.phaseKey = 0;
    this._shown = {}; this._snap = {}; // see shownScore()
    this._then = null;
    this._timer = null;
    this._extras = [];
    this.over = false;
  }

  // ---- override these ----
  start() {}
  /** What the TV sees. Plain JSON. Never put secrets here before they are revealed. */
  tv() { return {}; }
  /** What one player's phone sees. Never include secrets that player should not know. */
  phone(_player) { return {}; }
  /** What an audience member's phone sees. */
  crowd(_member) { return { watch: true }; }
  /** A player's phone sent data. Treat it as hostile: validate phase, type, range, duplicates. */
  input(_player, _data) {}
  crowdInput(_member, _data) {}
  /** Someone dropped or came back. Re-check "is everybody done" here. */
  presence() {}

  // ---- helpers ----
  get players() { return this.ids.map((id) => this.room.member(id)).filter(Boolean); }
  has(id) { return this.ids.includes(id); }
  name(id) { const p = this.room.member(id); return p ? p.name : '???'; }
  /** Connected, or dropped only a moment ago. */
  here(id) { return this.room.isHere(id); }
  /** True when every present player in `ids` is in `done` (Set, array, or object keyed by id). */
  allIn(ids, done) {
    const has = done instanceof Set || done instanceof Map ? (i) => done.has(i)
      : Array.isArray(done) ? (i) => done.includes(i) : (i) => Object.prototype.hasOwnProperty.call(done, i);
    if (ids.length && ids.every(has)) return true;
    const here = ids.filter((i) => this.here(i));
    return here.length > 0 && here.every(has);
  }
  /**
   * Enter a phase. `then` runs once, when time runs out, when you call advance(), or when the VIP skips.
   * Omit seconds for a phase with no visible clock (you must call advance() yourself, or use hold).
   * `hold`: like seconds, but shows no countdown. Use for reveals.
   */
  setPhase(name, { seconds, hold, then } = {}) {
    if (this.over) return;
    this._clear();
    this.phase = name;
    this.phaseKey++;
    this._shown = this._snap;
    this._snap = { ...this.scores };
    this._then = then || null;
    const s = seconds ?? hold;
    this._showClock = seconds != null;
    if (s != null) this._timer = this.room.addTimer(s * 1000, () => this.advance());
    this.sync();
  }
  /** Finish the current phase now. */
  advance() {
    if (this.over) return;
    const f = this._then;
    this._clear();
    this._then = null;
    if (f) f.call(this);
  }
  /** Run fn later. Cancelled automatically if the phase changes first. */
  after(seconds, fn) {
    const t = this.room.addTimer(seconds * 1000, () => fn.call(this));
    this._extras.push(t);
    return t;
  }
  _clear() {
    if (this._timer) this._timer.cancel();
    this._timer = null;
    for (const t of this._extras) t.cancel();
    this._extras = [];
  }
  /** Milliseconds left in this phase (0 if untimed). */
  msLeft() { return this._timer ? this._timer.left() : 0; }

  award(id, points) {
    if (!(id in this.scores)) return;
    points = Math.round(points);
    this.scores[id] += points;
    this.gains[id] += points;
  }
  /** The score in the phone's top bar. One phase behind on purpose, so it never gives away a reveal on the TV. */
  shownScore(id) { return this.has(id) ? this._shown[id] || 0 : null; }
  clearGains() { for (const id of this.ids) this.gains[id] = 0; }
  /** Sorted [{id, score, gain, rank}] for ctx.ui.scoreboard on the TV. */
  board() {
    const rows = this.ids.map((id) => ({ id, score: this.scores[id], gain: this.gains[id] })).sort((a, b) => b.score - a.score);
    rows.forEach((r, i) => { r.rank = i && rows[i - 1].score === r.score ? rows[i - 1].rank : i + 1; });
    return rows;
  }
  /** Clean text a player typed. Honors family mode. Returns '' if there is nothing usable. */
  text(s, max = 60) {
    const t = cleanText(s, max);
    return this.room.settings.family ? maskSwears(t) : maskSlurs(t);
  }
  /** Draw n items from a list without repeats, remembered for the whole life of the room. */
  draw(deckName, list, n = 1) { return this.room.draw(this.constructor.meta.id + ':' + deckName, list, n); }
  /** Push fresh views to every screen. Call after any state change (setPhase does it for you). */
  sync() { this.room.sync(); }
  /** One-shot event on the TV: ctx.on(name, fn) or a sound. */
  fx(name, data) { this.room.fx(name, data); }
  /** One-shot event on one player's phone (vibrate, flash). */
  fxTo(id, name, data) { this.room.fxTo(id, name, data); }
  /** End the game. awards: up to 4 of {id, title, note}, silly superlatives for the results screen. */
  finish(awards = []) {
    if (this.over) return;
    this._clear();
    this.over = true;
    this.room.finishGame(awards);
  }
}
