import '../css/tv.css';
import qrcode from 'qrcode-generator';
import games from 'virtual:games';
import drawer from 'virtual:junk';
import { h, put, clear, press, fitLine, calm, clamp } from '../lib/dom.js';
import { GREMLINS, gremlin, gremlinSvg, gremlinCanvas } from '../lib/gremlins.js';
import { connect } from '../lib/net.js';
import { local } from '../lib/store.js';
import * as audio from '../lib/audio.js';
import * as synth from '../lib/audio/synth.js';
import { couch } from './couch.js';

const Q = new URLSearchParams(location.search);
const MANUAL = Q.has('manual'), SPEED = Number(Q.get('speed') || 1), BOTS = Number(Q.get('bots') || 0), NOW = Q.get('game');
const byId = {}; games.forEach((g) => { byId[g.meta.id] = g; });

// ---------- a 96 x 54 rem stage at any size ----------
const app = document.getElementById('app'), stage = h('div', { id: 'stage' }); app.appendChild(stage);
const size = () => { document.documentElement.style.fontSize = Math.min(innerWidth / 96, innerHeight / 54) + 'px'; if (live && live.game && live.game.resize) live.game.resize(); };
let live = null; window.addEventListener('resize', size); size();
const layer = () => { const l = h('div.layer'); stage.insertBefore(l, hud); return l; };
const note = h('div.tv-note.hide'), corner = h('div.corner.hide'), hud = h('div', note, corner); stage.appendChild(hud);

// ---------- people ----------
let humans = [], bots = [], vip = null, room = null, wins = {};
const freeLook = () => { const used = {}; humans.concat(bots).forEach((p) => { used[p.look] = 1; }); for (let i = 7; i >= 0; i--) if (!used[i]) return i; return 0; };
const BOT_NAMES = ['Toaster', 'Roomba', 'Clippo', 'Beepo', 'Kevin 2', 'Fax', 'Modem', 'Blender'];
function addBot() { if (humans.length + bots.length >= 8) return; const look = freeLook(); const used = bots.map((b) => b.name); bots.push({ id: 'b' + (bots.length + 1) + Math.floor(Math.random() * 1e6), name: BOT_NAMES.filter((n) => used.indexOf(n) < 0)[0], look, on: true, bot: true }); }
function fixBotLooks() { const used = {}; humans.forEach((p) => { used[p.look] = 1; }); bots.forEach((b) => { if (used[b.look]) { for (let i = 0; i < 8; i++) if (!used[i]) { b.look = i; break; } } used[b.look] = 1; }); }
const everyone = () => humans.concat(bots);

// ---------- game clock: everything in a game runs on this, so pause and test speed just work ----------
function clock() {
  const c = { t: 0, jobs: [], loops: [] };
  c.after = (ms, fn) => { const j = { at: c.t + ms / 1000, fn }; c.jobs.push(j); return () => { j.dead = true; }; };
  c.every = (ms, fn) => { let stop = false, cancel; const go = () => { if (stop) return; fn(); cancel = c.after(ms, go); }; cancel = c.after(ms, go); return () => { stop = true; cancel(); }; };
  c.step = (dt) => { c.t += dt; const due = c.jobs.filter((j) => !j.dead && j.at <= c.t).sort((a, b) => a.at - b.at); c.jobs = c.jobs.filter((j) => !j.dead && j.at > c.t); due.forEach((j) => { if (!j.dead && !c.stopped) j.fn(); }); c.loops.slice().forEach((l) => { if (!c.stopped && l.sim) l.sim(dt, c.t); }); };
  c.draw = (dt) => c.loops.slice().forEach((l) => { if (!c.stopped && l.draw) l.draw(dt, c.t); });
  return c;
}

// ---------- stages: lobby -> how -> play -> end ----------
let run = Date.now() % 1e9, mode = 'lobby', view = null, root = null, clk = clock(), paused = false, pauseEl = null, ended = null;
function publish() {
  net.send({ t: 'stage', s: { stage: mode, run, game: mode === 'junk' ? visit.game : live ? live.g.meta.id : null, junk: mode === 'junk' ? visit.code || '' : null, ids: live ? live.ids : null, paused, bots: bots.map((b) => ({ id: b.id, name: b.name, look: b.look, on: true, bot: true })), narrator: narrate, end: mode === 'end' ? ended : null } });
}
function go(next) {
  clk.stopped = true; clk = clock(); audio.hush();
  if (view && view.destroy) try { view.destroy(); } catch (e) { console.error(e); }
  if (root) stage.removeChild(root);
  root = layer(); mode = next; run++; setPaused(false, true); view = null;
}
function lobby() { live = null; ended = null; box = visit = null; go('lobby'); publish(); view = couch(root, { h, clk, join: room, people: everyone, wins, sfx: audio.sfx, count: games.length + drawer.length }); audio.music('lobby'); hudUp(); }
// ---------- the six Junk Drawer games: their own page inside this one ----------
let box = null, visit = null;
function openDrawer(m) {
  const who = humans.filter((p) => p.on); if (who.length < m.min) return flash(m.title + ' needs ' + m.min + ' people with phones');
  ended = null; live = null; go('junk'); audio.music('none'); visit = { game: m.id, names: who.map((p) => p.name) }; publish(); hudUp();
  root.appendChild(h('div.opening', h('h1', m.title), h('p', 'Look at your phone. It is hopping over.')));
  box = h('iframe.drawer', { src: '/junk/tv', allow: 'autoplay; fullscreen; screen-wake-lock', title: 'Junk Drawer' }); root.appendChild(box);
  const mine = visit; clk.after(45000, () => { if (visit === mine && !mine.code) { lobby(); flash('The junk drawer is jammed. Try again.'); } });
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || !box || e.source !== box.contentWindow || !e.data || !e.data.junk || !visit) return; const d = e.data;
  if (d.here) box.contentWindow.postMessage({ play: visit.game, names: visit.names, boss: (humans.filter((p) => p.id === vip)[0] || humans[0] || {}).name, narrator: narrate, couch: room.code }, location.origin);
  else if (d.code) { visit.code = d.code; publish(); box.classList.add('on'); try { box.contentWindow.focus(); } catch (x) { /* fine */ } }
  else if (d.won) d.won.forEach((n) => { const p = humans.filter((x) => x.name === n)[0]; if (p) wins[p.id] = (wins[p.id] || 0) + 1; });
  else if (d.done) { lobby(); if (d.why) flash(d.why); }
});
function choose(id) {
  const m = drawer.filter((x) => x.id === id)[0]; if (m) return openDrawer(m);
  const g = byId[id]; if (!g) return;
  const crew = everyone().filter((p) => p.on).slice(0, g.meta.max);
  if (crew.length < g.meta.min) return;
  ended = null; live = null; go('how');
  live = { g, ids: crew.map((p) => p.id), crew, ui: {}, ready: {} }; publish();
  root.style.setProperty('--game', g.meta.color); root.style.setProperty('--game-ink', g.meta.ink || '#fff');
  const faces = {}, L = live;
  const row = h('div.ready', crew.map((p) => (faces[p.id] = gremlin(p.look, 6.4))), h('p', 'Tap "Got it" on your phone'));
  root.appendChild(h('div.how', h('h1', g.meta.title), h('p.tagline', g.meta.tagline), h('ol', g.meta.howTo.map((t) => h('li', t))), row));
  audio.music('think'); audio.cue(g.meta.voice + '_how', g.meta.title + '. ' + g.meta.howTo.join(' '));
  view = { ready(pid) { if (!faces[pid] || L.ready[pid]) return; L.ready[pid] = 1; faces[pid].classList.add('on'); faces[pid].mood('happy'); audio.sfx('pop'); if (crew.every((p) => L.ready[p.id] || p.bot || !p.on)) clk.after(500, play); } };
  clk.after(30000, play); hudUp();
  if (crew.every((p) => p.bot)) clk.after(MANUAL ? 100 : 6000, play);
}
function play() {
  if (mode !== 'how' || !live) return;
  const L = live, g = L.g; go('play'); live = L; L.ui = {}; publish(); audio.music('none');
  const players = L.crew.map((p) => { const q = everyone().filter((x) => x.id === p.id)[0] || p; return { id: p.id, name: q.name, look: q.look, color: GREMLINS[q.look].color, on: q.on !== false && everyone().some((x) => x.id === p.id), bot: !!q.bot }; });
  const minds = {}, my = clk;
  L.players = players; L.minds = minds;
  const ctx = {
    root, players, player: (id) => players.filter((p) => p.id === id)[0], h, put, clear, press, fitLine, calm, clamp, gremlin, gremlinSvg, gremlinCanvas, synth,
    sfx: audio.sfx, music: audio.music, say: audio.say, cue: audio.cue, hush: audio.hush, audioOut: audio.bus,
    rand: (n) => Math.floor(Math.random() * n), pick: (a) => a[Math.floor(Math.random() * a.length)], shuffle: (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; } return b; },
    after: my.after, every: my.every, now: () => my.t,
    loop: (sim, draw) => { const l = { sim, draw }; my.loops.push(l); return () => { my.loops = my.loops.filter((x) => x !== l); }; },
    ui(id, s) { if (my.stopped) return; if (id === '*') return players.forEach((p) => ctx.ui(p.id, s)); L.ui[id] = s; if (minds[id]) { const c = JSON.parse(JSON.stringify(s)); my.after(120, () => minds[id] && minds[id].ui && minds[id].ui(c)); } else net.send({ t: 'ui', id, s, run }); },
    fx(id, d) { if (my.stopped) return; if (id === '*') return players.forEach((p) => ctx.fx(p.id, d)); if (minds[id]) { if (minds[id].fx) minds[id].fx(d); } else net.send({ t: 'fx', id, d }); },
    /** 3, 2, 1. Then fn. */
    countdown(fn, from = 3) { const el = h('div.count'); root.appendChild(el); let n = from; const tick = () => { if (n > 0) { el.textContent = n--; audio.sfx('tick'); if (el.animate && !calm()) el.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.2,1.4,.4,1)' }); my.after(800, tick); } else { root.removeChild(el); audio.sfx('whoosh'); fn(); } }; tick(); },
    end(rows, title) { if (!my.stopped) finish(rows, title); },
  };
  let game;
  try { game = g.start(ctx) || {}; } catch (e) { console.error(e); lobby(); flash('That game tripped over the rug. Pick again.'); return; }
  L.game = game; view = game;
  players.filter((p) => p.bot).forEach((p) => {
    const m = g.bot({ me: p.id, players, rand: ctx.rand, pick: ctx.pick, after: my.after, send: (d) => { if (!my.stopped && game.input) game.input(p.id, JSON.parse(JSON.stringify(d))); } }) || {};
    minds[p.id] = m; if (m.tick) ctx.loop((dt, t) => m.tick(dt, t));
    if (L.ui[p.id]) ctx.ui(p.id, L.ui[p.id]);
  });
  hudUp();
}
function finish(rows, title) {
  const L = live, g = L.g; go('end'); live = L;
  const known = {}; L.players.forEach((p) => { known[p.id] = p; });
  rows = rows.filter((r) => known[r.id]).sort((a, b) => b.score - a.score); let rank = 0; rows.forEach((r, i) => { if (!i || r.score < rows[i - 1].score) rank = i + 1; r.rank = rank; r.score = Math.round(r.score); });
  const top = rows.filter((r) => r.rank === 1); top.forEach((r) => { wins[r.id] = (wins[r.id] || 0) + 1; });
  ended = { rows: rows.map((r) => ({ id: r.id, rank: r.rank, score: r.score, note: r.note || '' })), title: title || '' }; publish();
  root.style.setProperty('--game', g.meta.color); root.style.setProperty('--game-ink', g.meta.ink || '#fff');
  const big = Math.max(1, ...rows.map((r) => r.score)), head = h('h1'), n = rows.length;
  const w = Math.min(15, 78 / n * 0.8);
  const cols = rows.map((r) => { const p = known[r.id]; const face = gremlin(p.look, r.rank === 1 ? w : w * 0.78, r.rank === 1 ? 'happy' : r.rank === rank && n > 2 ? 'sad' : 'normal'); return h('div.col', face, h('div.bar', { style: { minHeight: 11.5 + 12 * Math.max(0, r.score) / big + 'rem' } }, fitLine(h('div.nm', p.name)), h('div.sc', r.score + ''), r.note ? h('div.nt', r.note) : null)); });
  root.appendChild(h('div.end', head, h('div.cols', cols), h('div.foot', ((humans.filter((p) => p.id === vip)[0] || {}).name || 'Somebody') + ' picks what is next')));
  const order = cols.slice().reverse(); order.forEach((c, i) => clk.after(500 + i * 650, () => { c.classList.add('in'); audio.sfx(i === order.length - 1 ? 'win' : 'boing'); }));
  clk.after(500 + n * 650, () => { const names = top.map((r) => known[r.id].name); head.textContent = title || (names.length > 1 ? names.join(' and ') + ' tie' : names[0] + ' wins'); fitLine(head); audio.cue(names.length > 1 ? 'tie' : [g.meta.voice + '_win', 'win'], head.textContent + '!', { names: names.length > 1 ? null : names, always: true }); audio.music('results'); });
  hudUp();
}
function hudUp() { corner.classList.toggle('hide', mode === 'lobby' || mode === 'how' || mode === 'junk' || !room); if (room) put(corner, 'Join', h('b', room.code)); }
let noteT = 0; function flash(t, stay) { clearTimeout(noteT); note.textContent = t; note.classList.remove('hide'); if (!stay) noteT = setTimeout(() => note.classList.add('hide'), 4500); }
function setPaused(on, quiet) { on = !!on && mode === 'play'; if (on === paused) return; paused = on; audio.setPaused(on); if (pauseEl) { stage.removeChild(pauseEl); pauseEl = null; } if (on) { pauseEl = h('div.pause', h('h1', 'Paused'), h('p', 'Somebody is getting snacks')); stage.appendChild(pauseEl); } if (!quiet) publish(); }
let narrate = local.get('narrator') !== false; audio.setNarrator(narrate);

// ---------- messages ----------
function command(id, c) {
  if (!c || typeof c !== 'object') return;
  if (mode === 'lobby' && view && (c.do === 'jump' || c.do === 'throw')) return view.act(id, c);
  if (mode === 'how' && c.do === 'ready') return view.ready(id);
  if (id !== vip) return;
  if (c.do === 'start' && mode !== 'play' && mode !== 'how' && mode !== 'junk') choose(String(c.game));
  else if (c.do === 'skip' && mode === 'how') play();
  else if (c.do === 'again' && mode === 'end') choose(live.g.meta.id);
  else if (c.do === 'couch') lobby();
  else if (c.do === 'pause') setPaused(!paused);
  else if (c.do === 'narrator') { narrate = !narrate; local.set('narrator', narrate); audio.setNarrator(narrate); publish(); }
  else if (c.do === 'bot' && mode !== 'play') { addBot(); after(); } else if (c.do === 'nobots' && mode !== 'play') { bots = []; after(); }
}
function after() { publish(); if (mode === 'lobby' && view) view.sync(); }
let first = true;
const net = connect({
  onOpen() { net.send({ t: 'host', resume: Object.assign({ fresh: first }, local.get('room') || { code: '', key: '' }) }); },
  onStatus(ok) { if (!ok) flash('Lost the internet. Trying again...', true); else note.classList.add('hide'); },
  onMessage(m) {
    if (m.t === 'hosting') {
      const again = room && room.code === m.code; room = m; local.set('room', { code: m.code, key: m.key });
      if (first) { first = false; for (let i = 0; i < BOTS; i++) addBot(); lobby(); if (NOW) waitFor = NOW; }
      else if (!again) lobby(); // the server restarted: new code
      else { publish(); if (live) for (const id in live.ui) if (!live.minds || !live.minds[id]) net.send({ t: 'ui', id, s: live.ui[id], run }); }
      hudUp();
    } else if (m.t === 'players') {
      const old = humans; humans = m.players; vip = m.vip; fixBotLooks();
      if (humans.length > old.length) audio.sfx('join');
      if (mode === 'lobby' && view) view.sync();
      if (live && live.players && mode === 'play') live.players.forEach((p) => { if (p.bot) return; const q = humans.filter((x) => x.id === p.id)[0], on = !!(q && q.on); if (on === p.on) return; p.on = on; const f = on ? 'back' : 'gone'; if (view && view[f]) view[f](p.id); });
      if (mode === 'how' && live) live.crew.forEach((p) => { const q = humans.filter((x) => x.id === p.id)[0]; if (!p.bot) p.on = !!(q && q.on); });
      if (waitFor && everyone().length >= Number(Q.get('wait') || 0) + BOTS) { const g = waitFor; waitFor = null; choose(g); }
    } else if (m.t === 'in') { if (mode === 'play' && !paused && m.run === run && view && view.input && live.players.some((p) => p.id === m.id)) try { view.input(m.id, m.d); } catch (e) { console.error(e); } }
    else if (m.t === 'cmd') command(m.id, m.c);
    else if (m.t === 'err') flash(m.msg || 'Something broke', true);
  },
});
let waitFor = null;

// ---------- the heartbeat ----------
let last = performance.now();
function step(dt) { if (paused) return; for (let left = dt; left > 1e-6;) { const d = Math.min(1 / 60, left); clk.step(d); left -= d; } }
function frame(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; step(dt * SPEED); if (!paused) clk.draw(dt * SPEED); requestAnimationFrame(frame); }
if (!MANUAL) requestAnimationFrame(frame);
window.__riot = { audio: audio.audioState, step(s, blind) { step(s); if (!blind) clk.draw(1 / 60); return { mode, t: clk.t }; }, get mode() { return mode; }, get live() { return live; }, get room() { return room; }, command, choose, everyone };
const poke = () => audio.unlock(); ['pointerdown', 'keydown', 'touchstart', 'click'].forEach((n) => window.addEventListener(n, poke));
window.addEventListener('keydown', (e) => { if (e.key === 'f' && document.documentElement.requestFullscreen) { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } if (e.key === ' ' && mode !== 'junk') setPaused(!paused); });
if (navigator.wakeLock) { const lock = () => { if (!document.hidden) navigator.wakeLock.request('screen').catch(() => {}); }; lock(); document.addEventListener('visibilitychange', lock); }
