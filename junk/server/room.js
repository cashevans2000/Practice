import { cleanText, maskSlurs, maskSwears, rand, shuffle, token } from './util.js';

const SCALE = Number(process.env.TIME_SCALE || 1); // tests run the clock faster
export const MAX_PLAYERS = 10;
export const MAX_AUDIENCE = 50;
const GRACE_MS = 15000;
const INTRO_MS = 17000; // title, three rules read out loud, 3-2-1
const OPEN = 1;

export const AVATAR_IDS = ['duck', 'battery', 'key', 'spork', 'die', 'sock', 'tape', 'cork', 'magnet', 'bulb', 'pickle', 'remote', 'g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7']; // g0-g7 are the couch gremlins

export class Room {
  constructor(code, registry, onEmpty) {
    this.code = code;
    this.registry = registry; // Map id -> GameClass
    this.onEmpty = onEmpty;
    this.hostKey = token();
    this.tvs = new Set();
    this.members = new Map(); // id -> {id, token, name, avatar, role, ws, lastSeen}
    this.nextId = 1;
    this.vipId = null;
    this.stage = 'lobby'; // lobby | intro | game | results
    this.selected = [...registry.keys()][0];
    this.settings = { family: false, narrator: true };
    this.game = null;
    this.results = null;
    this.paused = false;
    this.pausedBy = null;
    this.timers = new Set();
    this.decks = {};
    this.wins = {};
    this.touched = Date.now();
    this._queued = false;
    this.joinHost = '';
  }

  // ---------- people ----------
  get players() { return [...this.members.values()].filter((m) => m.role === 'player'); }
  get audience() { return [...this.members.values()].filter((m) => m.role === 'audience'); }
  member(id) { return this.members.get(id); }
  isHere(id) {
    const m = this.members.get(id);
    return !!m && (!!m.ws || Date.now() - m.lastSeen < GRACE_MS / SCALE);
  }

  join(ws, { name, avatar, token: tok }) {
    let m = tok && [...this.members.values()].find((x) => x.token === tok);
    if (m) {
      if (m.ws && m.ws !== ws) { const old = m.ws; m.ws = null; old.member = null; send(old, { t: 'bye', why: 'elsewhere' }); old.close(); }
      m.ws = ws;
      m.lastSeen = Date.now();
    } else {
      name = cleanText(name, 12);
      name = this.settings.family ? maskSwears(name) : maskSlurs(name);
      if (!name) return { error: 'name', msg: 'Type a name first.' };
      const same = [...this.members.values()].find((x) => !x.gone && x.name.toLowerCase() === name.toLowerCase());
      if (same) return { error: 'name', msg: 'Someone already took that name. Try another.' };
      const live = this.stage !== 'lobby' && this.stage !== 'results';
      const role = live || this.players.filter((p) => !p.gone).length >= MAX_PLAYERS ? 'audience' : 'player';
      if (role === 'audience' && this.audience.length >= MAX_AUDIENCE) return { error: 'full', msg: 'This room is totally full.' };
      m = { id: 'p' + this.nextId++, token: token(), name, avatar: this.freeAvatar(avatar), role, ws, lastSeen: Date.now() };
      this.members.set(m.id, m);
      this.fx('join', { id: m.id });
    }
    ws.member = m;
    this.fixVip();
    send(ws, { t: 'you', id: m.id, token: m.token, code: this.code });
    this.presence();
    this.sync();
    return { member: m };
  }

  freeAvatar(want, forId) {
    const used = new Set(this.players.filter((p) => p.id !== forId).map((p) => p.avatar));
    if (AVATAR_IDS.includes(want) && !used.has(want)) return want;
    const free = AVATAR_IDS.filter((a) => !used.has(a) && !/^g\d/.test(a));
    return free.length ? free[rand(free.length)] : AVATAR_IDS[rand(AVATAR_IDS.length)];
  }

  drop(ws) {
    if (this.tvs.delete(ws)) {
      if (!this.tvs.size && (this.stage === 'game' || this.stage === 'intro') && !this.paused) this.pause('tv');
      this.touched = Date.now();
      this.sync();
      return;
    }
    const m = ws.member;
    if (!m || m.ws !== ws) return;
    m.ws = null;
    m.lastSeen = Date.now();
    this.touched = Date.now();
    this.sync();
    // Give phones a moment to come back before the game stops waiting for them.
    setTimeout(() => {
      if (m.ws || !this.members.has(m.id)) return;
      if (this.stage === 'lobby') setTimeout(() => { if (!m.ws && this.stage === 'lobby' && this.members.get(m.id) === m) this.remove(m.id); }, 60000 / SCALE).unref();
      this.fixVip();
      this.presence();
      this.sync();
    }, GRACE_MS / SCALE + 50).unref();
  }

  remove(id) {
    const m = this.members.get(id);
    if (!m) return;
    if (m.ws) { send(m.ws, { t: 'bye', why: 'kicked' }); m.ws.member = null; const w = m.ws; m.ws = null; w.close(); }
    m.lastSeen = 0;
    if (this.stage === 'game' || this.stage === 'intro' || this.stage === 'results') m.gone = true; // keep name for the screen
    else this.members.delete(id);
    if (m.gone) m.token = token();
    this.fixVip();
    this.presence();
    this.sync();
  }

  fixVip() {
    const cur = this.members.get(this.vipId);
    if (cur && cur.role === 'player' && !cur.gone && this.isHere(cur.id)) return;
    const next = this.players.find((p) => p.ws && !p.gone);
    if (next) this.vipId = next.id;
    else if (!cur) this.vipId = null;
  }

  presence() { if (this.stage === 'game' && this.game && !this.game.over) this.guard(() => this.game.presence()); }

  // ---------- timers that respect pause ----------
  addTimer(ms, fn) {
    const t = {
      remaining: ms / SCALE, started: 0, handle: null,
      left: () => Math.max(0, t.handle ? t.remaining - (Date.now() - t.started) : t.remaining),
      go: () => { if (t.handle || !this.timers.has(t)) return; t.started = Date.now(); t.handle = setTimeout(() => { this.timers.delete(t); t.handle = null; this.guard(fn); }, t.remaining); },
      stop: () => { if (!t.handle) return; clearTimeout(t.handle); t.remaining = t.left(); t.handle = null; },
      cancel: () => { clearTimeout(t.handle); t.handle = null; this.timers.delete(t); },
    };
    this.timers.add(t);
    if (!this.paused) t.go();
    return t;
  }
  pause(by) { if (this.paused) return; this.paused = true; this.pausedBy = by; for (const t of this.timers) t.stop(); this.sync(); }
  resume() { if (!this.paused) return; this.paused = false; this.pausedBy = null; for (const t of [...this.timers]) t.go(); this.sync(); }

  /** A bug in one game must never take the server down. */
  guard(fn) {
    try { fn(); } catch (e) {
      console.error(`[room ${this.code}] ${this.selected} crashed in phase ${this.game && this.game.phase}:`, e);
      this.crashed = String(e && e.stack || e);
      this.toLobby();
      this.fx('oops', {});
    }
  }

  draw(key, list, n) {
    const out = [];
    let d = this.decks[key];
    while (out.length < n && list.length) {
      if (!d || !d.length) {
        d = shuffle(list.map((_, i) => i)).filter((i) => n > list.length || !out.some((o) => o === list[i]));
        if (!d.length) break;
      }
      out.push(list[d.pop()]);
    }
    this.decks[key] = d;
    return out;
  }

  // ---------- flow ----------
  select(id) { if (this.stage === 'lobby' && this.registry.has(id)) { this.selected = id; this.sync(); } }
  ready() { const meta = this.registry.get(this.selected).meta; return this.players.filter((p) => p.ws && !p.gone).length >= meta.min; }

  startGame() {
    if (this.stage !== 'lobby' && this.stage !== 'results') return;
    this.sweep();
    if (!this.ready()) return;
    this.clearTimers();
    this.results = null;
    this.paused = false;
    this.stage = 'intro';
    this.crashed = null;
    this.introTimer = this.addTimer(INTRO_MS, () => this.beginPlay());
    this.sync();
  }
  beginPlay() {
    if (this.stage !== 'intro') return;
    if (this.introTimer) this.introTimer.cancel();
    this.stage = 'game';
    const G = this.registry.get(this.selected);
    this.guard(() => { this.game = new G(this); this.game.start(); });
    this.sync();
  }
  finishGame(awards) {
    const board = this.game.board();
    this.clearTimers();
    for (const r of board) if (r.rank === 1 && r.score > 0) this.wins[r.id] = (this.wins[r.id] || 0) + 1;
    this.results = { board, awards: (awards || []).filter((a) => a && this.member(a.id)).slice(0, 4) };
    this.game = null;
    this.stage = 'results';
    this.sync();
  }
  toLobby() {
    this.clearTimers();
    if (this.game) this.game.over = true;
    this.game = null;
    this.results = null;
    this.paused = false;
    this.stage = 'lobby';
    this.sweep();
    this.sync();
  }
  /** Drop people who left, and promote the audience into free seats. */
  sweep() {
    for (const m of [...this.members.values()]) if (m.gone || (!m.ws && Date.now() - m.lastSeen > 60000 / SCALE)) this.members.delete(m.id);
    for (const a of this.audience) if (a.ws && this.players.length < MAX_PLAYERS) { a.avatar = this.freeAvatar(a.avatar, a.id); a.role = 'player'; }
    this.fixVip();
  }
  clearTimers() { for (const t of [...this.timers]) t.cancel(); this.introTimer = null; }

  /** Commands from the VIP's phone or from the TV itself. */
  command(a, d = {}, byTv = false) {
    switch (a) {
      case 'select': return this.select(d.id);
      case 'start': return this.startGame();
      case 'pause': if (this.stage === 'game' || this.stage === 'intro') this.pause('vip'); return;
      case 'resume': return this.resume();
      case 'skip':
        if (this.paused) return;
        if (this.stage === 'intro') return this.beginPlay();
        if (this.stage === 'game' && this.game) this.guard(() => this.game.advance());
        return;
      case 'lobby': return this.toLobby();
      case 'boss': { const b = byTv && this.players.find((p) => p.name === d.name && p.ws && !p.gone); if (b && b.id !== this.vipId) { this.vipId = b.id; this.sync(); } return; }
      case 'kick': if (d.id !== this.vipId) this.remove(d.id); return;
      case 'set':
        if (typeof d.family === 'boolean') this.settings.family = d.family;
        if (typeof d.narrator === 'boolean') this.settings.narrator = d.narrator;
        return this.sync();
      default:
    }
  }

  onMessage(ws, m) {
    this.touched = Date.now();
    if (this.tvs.has(ws)) { if (m.t === 'cmd') this.command(m.a, m.d && typeof m.d === 'object' ? m.d : {}, true); return; }
    const me = ws.member;
    if (!me || me.gone) return;
    if (m.t === 'cmd' && me.id === this.vipId) return this.command(m.a, m.d && typeof m.d === 'object' ? m.d : {});
    if (m.t === 'avatar' && this.stage === 'lobby') {
      if (AVATAR_IDS.includes(m.id) && !this.players.some((p) => p.id !== me.id && p.avatar === m.id)) { me.avatar = m.id; this.sync(); }
      return;
    }
    // Tapping your own face in the lobby makes it jump on the TV.
    if (m.t === 'hop') { if ((this.stage === 'lobby' || this.stage === 'results') && me.role === 'player') this.fx('hop', { id: me.id }); return; }
    if (m.t === 'leave') return this.remove(me.id);
    if (m.t === 'in' && this.stage === 'game' && this.game && !this.paused && m.d && typeof m.d === 'object') {
      // `k` is the phase the phone was looking at. Late taps for an old phase are ignored.
      if (m.k !== this.game.phaseKey) return;
      if (me.role === 'player' && this.game.has(me.id)) this.guard(() => this.game.input(me, m.d));
      else if (me.role === 'audience') this.guard(() => this.game.crowdInput(me, m.d));
    }
  }

  // ---------- output ----------
  sync() {
    if (this._queued) return;
    this._queued = true;
    setImmediate(() => { this._queued = false; this.flush(); });
  }
  publicState() {
    return {
      code: this.code, stage: this.stage, joinHost: this.joinHost, vip: this.vipId, paused: this.paused, pausedBy: this.pausedBy,
      tv: this.tvs.size > 0, selected: this.selected, ready: this.ready(), settings: this.settings,
      players: this.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, on: !!p.ws, wins: this.wins[p.id] || 0, gone: !!p.gone })),
      audience: this.audience.filter((a) => a.ws).length,
      results: this.results,
    };
  }
  gameEnvelope(view) {
    const g = this.game;
    return { id: this.selected, phase: g.phase, key: g.phaseKey, left: Math.round(g.msLeft()), clock: !!g._showClock && !!g._timer, v: view };
  }
  flush() {
    const room = this.publicState();
    const live = this.stage === 'game' && this.game;
    const introLeft = this.stage === 'intro' && this.introTimer ? Math.round(this.introTimer.left()) : 0;
    const introTotal = this.stage === 'intro' ? Math.round(INTRO_MS / SCALE) : 0;
    const safe = (f) => { try { return f(); } catch (e) { console.error(`[room ${this.code}] view error`, e); this.crashed = String(e.stack || e); return {}; } };
    if (this.tvs.size) {
      const s = JSON.stringify({ t: 's', room, introLeft, introTotal, game: live ? this.gameEnvelope(safe(() => this.game.tv())) : null });
      for (const ws of this.tvs) raw(ws, s);
    }
    for (const m of this.members.values()) {
      if (!m.ws) continue;
      let game = null;
      if (live) game = m.role === 'player' && this.game.has(m.id) ? this.gameEnvelope(safe(() => this.game.phone(m))) : { ...this.gameEnvelope(safe(() => this.game.crowd(m))), crowd: true };
      send(m.ws, { t: 's', room, me: { id: m.id, role: m.role, vip: m.id === this.vipId, name: m.name, avatar: m.avatar, score: live ? this.game.shownScore(m.id) : null }, introLeft, introTotal, game });
    }
  }
  fx(name, data) { const s = JSON.stringify({ t: 'fx', name, data: data || {} }); for (const ws of this.tvs) raw(ws, s); }
  fxTo(id, name, data) { const m = this.members.get(id); if (m && m.ws) send(m.ws, { t: 'fx', name, data: data || {} }); }

  destroy() {
    this.clearTimers();
    for (const ws of this.tvs) { send(ws, { t: 'bye', why: 'closed' }); ws.close(); }
    for (const m of this.members.values()) if (m.ws) { send(m.ws, { t: 'bye', why: 'closed' }); m.ws.close(); }
  }
}

function raw(ws, s) { if (ws.readyState === OPEN) ws.send(s); }
export function send(ws, o) { raw(ws, JSON.stringify(o)); }
