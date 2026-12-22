import '../css/tv.css';
import games from 'virtual:games';
import { h, put } from '../lib/ui.js';
import * as ui from '../lib/ui.js';
import * as audio from '../lib/audio.js';
import { connect } from '../lib/net.js';
import { local, session } from '../lib/store.js';
import { sceneRunner } from '../lib/scenes.js';
import { avatar } from '../lib/avatars.js';
import * as shell from './shell.js';

// 1rem = 1/96 of the stage, whatever the TV's resolution is.
function size() { document.documentElement.style.fontSize = Math.min(window.innerWidth / 96, window.innerHeight / 54) + 'px'; }
size();
window.addEventListener('resize', size);

const app = document.getElementById('app');
const stage = h('div.scene');
const timer = h('div.hud-timer', { role: 'timer' });
const code = h('div.hud-code');
const cover = h('div');
app.appendChild(stage); app.appendChild(timer); app.appendChild(code); app.appendChild(cover);

let S = null, catalog = [], mode = '', clock = null, lastTick = -1, online = true, closed = '', gone = false, coverSig = '';
const byId = (id) => S && S.room.players.filter((p) => p.id === id)[0];
const metaOf = (id) => catalog.filter((g) => g.id === id)[0];

const base = {
  h, ui, avatar, sfx: audio.sfx, music: audio.music, say: audio.say, hush: audio.hush,
  player: byId, metaOf,
  get room() { return S.room; }, get catalog() { return catalog; },
  cmd: (a, d) => net.send({ t: 'cmd', a, d }),
};
const runner = sceneRunner(stage, (extra, env) => {
  const ctx = Object.create(base);
  ctx.after = extra.after; ctx.on = extra.on; ctx.phaseKey = env.key;
  return ctx;
});

const net = connect({
  onOpen() {
    // Same tab: always the same room. A TV browser that was closed and opened again also gets its room back, unless that room is on another screen.
    const old = local.get('host');
    net.send({ t: 'host', resume: session.get('host') || (old && { code: old.code, key: old.key, soft: true }) });
  },
  onStatus(ok) { online = ok; if (ok) drawCover(); else setTimeout(drawCover, 700); },
  onMessage(m) {
    if (m.t === 'hosting') {
      const was = S && S.room.code !== m.code;
      const host = { code: m.code, key: m.key };
      session.set('host', host); local.set('host', host); catalog = m.catalog; closed = ''; coverSig = '';
      if (was) { runner.stop(); mode = ''; } // the server restarted: this is a new room with a new code
    } else if (m.t === 's') { S = m; draw(); } else if (m.t === 'fx') {
      if (!runner.fx(m.name, m.data)) { if (m.name === 'join') audio.sfx('join'); if (m.name === 'oops') oops(); }
    } else if (m.t === 'bye') { session.del('host'); local.del('host'); closed = 'This drawer is shut'; gone = true; drawCover(); } else if (m.t === 'err') { closed = m.msg; drawCover(); }
  },
});

// This page lives inside the couch's TV page. The couch says which game and who is playing; this starts it as soon as they are in.
const couch = (o) => window.parent.postMessage(Object.assign({ junk: 1 }, o), location.origin);
let job = null, began = false, told = '', since = 0;
window.addEventListener('message', (e) => { if (e.origin === location.origin && e.source === window.parent && e.data && e.data.play) { job = e.data; began = false; told = ''; since = Date.now(); if (S) drive(); } });
function drive() {
  if (!job || !S) return; const { room } = S;
  if (!began) {
    if (room.stage !== 'lobby') { base.cmd('lobby'); return; }
    if (told !== room.code) { told = room.code; couch({ code: room.code }); }
    const here = room.players.filter((p) => p.on && job.names.indexOf(p.name) >= 0).length, late = Date.now() - since > 12000;
    if (here >= job.names.length || (late && here >= metaOf(job.play).min)) { began = true; base.cmd('set', { narrator: job.narrator }); base.cmd('boss', { name: job.boss }); base.cmd('select', { id: job.play }); base.cmd('start'); }
    else if (Date.now() - since > 35000) { job = null; couch({ done: 1, why: 'Not everybody made it in. Try again.' }); }
    return;
  }
  if (room.stage === 'results' && told !== 'r' + room.results.board.map((r) => r.id + r.score)) { told = 'r' + room.results.board.map((r) => r.id + r.score); couch({ won: room.results.board.filter((r) => r.rank === 1 && r.score > 0).map((r) => (byId(r.id) || {}).name) }); }
  if (room.stage === 'intro') job.on = true;
  if (room.stage === 'lobby' && job.on) { job = null; couch({ done: 1 }); }
}
setInterval(() => { if (job && !began) drive(); }, 500);
function draw() {
  const { room, game } = S;
  drive();
  document.body.classList.toggle('is-opening', room.stage === 'lobby');
  audio.setNarrator(room.settings.narrator);
  audio.setPaused(room.paused);
  code.textContent = room.stage === 'lobby' ? '' : 'Join ' + ((job && job.couch) || room.code);
  document.body.setAttribute('data-stage', room.stage);
  document.body.setAttribute('data-game', room.stage === 'lobby' ? '' : room.selected);
  if (game && games[game.id]) {
    mode = 'game';
    clock = game.clock ? { end: Date.now() + game.left, paused: room.paused, left: game.left } : null;
    const fresh = runner.show(game, games[game.id].default);
    if (fresh) lastTick = -1;
  } else {
    clock = null;
    // Lobby, intro and results are drawn by the shell, using the same scene rules as games.
    const env = { id: 'shell', phase: room.stage, key: room.stage + (room.stage === 'intro' ? room.selected : ''), v: { room, introLeft: S.introLeft, introTotal: S.introTotal } };
    mode = env.key;
    runner.show(env, shell.scenes);
  }
  drawCover();
}
/** The cover is rebuilt only when it says something new, so its buttons keep focus. */
function drawCover() {
  const room = S && S.room;
  const kind = closed ? 'closed' : !online ? (room ? 'offline' : '') : room && room.paused && room.stage !== 'lobby' ? 'paused' : '';
  const sig = kind + (kind === 'closed' ? closed : kind === 'paused' ? room.vip : '');
  if (sig === coverSig) return;
  coverSig = sig;
  if (kind) audio.hush();
  if (kind === 'closed') put(cover, shell.frontScreen(closed, gone ? 'Nobody used this room for a while, so it closed.' : '', [['Open a new room', () => location.reload(), true]]));
  else if (kind === 'offline') put(cover, shell.frontScreen('The drawer is stuck', 'Reconnecting. Your game is saved, so hang on.'));
  else if (kind === 'paused') put(cover, shell.pauseScreen(base));
  else put(cover);
}
/** A game broke and the room fell back to the lobby. Say so instead of leaving everybody puzzled. */
function oops() {
  const el = h('div.tv-note', 'That game fell apart. Sorry. Pick it again or try another.');
  app.appendChild(el); audio.sfx('powerdown');
  setTimeout(() => el.remove(), 7000);
}
setInterval(() => {
  if (!clock) { timer.classList.remove('on'); return; }
  const left = clock.paused ? clock.left : clock.end - Date.now();
  const s = Math.max(0, Math.ceil(left / 1000));
  timer.classList.add('on');
  timer.classList.toggle('low', s <= 5);
  if (timer.textContent !== String(s)) timer.textContent = String(s);
  if (!clock.paused && s !== lastTick) { if (s <= 5 && s > 0) audio.sfx('tick'); if (s === 0 && lastTick === 1) audio.sfx('timeup'); lastTick = s; }
}, 100);

// Browsers block sound until someone presses something.
let wasLocked = false; // the key press that turns the sound on should do nothing else
['click', 'keydown', 'touchend'].forEach((e) => document.addEventListener(e, () => { wasLocked = audio.locked(); audio.unlock(); }));
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'f' || e.key === 'F') { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen().catch(() => {}); return; }
  if (shell.remote(e, cover.firstChild ? [cover] : [stage])) return;
  // No buttons on screen means a game is running: OK, space or P opens the pause menu.
  if (S && S.room.stage !== 'lobby' && S.room.stage !== 'results' && !S.room.paused && !cover.firstChild && (e.keyCode === 13 || e.key === ' ' || e.key === 'p' || e.key === 'P') && !wasLocked) base.cmd('pause');
});
document.addEventListener('mousemove', () => document.body.classList.remove('keys'));
let lock = null;
function wake() { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then((l) => { lock = l; }, () => {}); }
wake(); document.addEventListener('visibilitychange', wake);
couch({ here: 1 });
window.__jd = { audio: audio.audioState, get state() { return S; } }; // read by the tests
