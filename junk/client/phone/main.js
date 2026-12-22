import '../css/phone.css';
import games from 'virtual:games';
import { h, put } from '../lib/ui.js';
import * as ui from '../lib/ui.js';
import { connect } from '../lib/net.js';
import { local } from '../lib/store.js';
import { sceneRunner } from '../lib/scenes.js';
import { avatar } from '../lib/avatars.js';
import * as shell from './shell.js';

const app = document.getElementById('app');
const bar = h('div.bar');
const clockBar = h('i');
const clockEl = h('div.clock', clockBar);
const scene = h('div.scene');
const cover = h('div.cover');
[bar, clockEl, scene, cover].forEach((e) => app.appendChild(e));

let S = null, catalog = [], online = false, clock = null, joined = false, want = null, joinForm = null, barSig = '', coverSig = '', leaving = false, closeSheet = null, dropped = 0;
const pathCode = ((location.pathname.match(/^\/junk\/([A-Za-z]{4})\/?$/) || [])[1] || '').toUpperCase();
const saved = local.get('me'); // {code, token, name, avatar}
const byId = (id) => S && S.room.players.filter((p) => p.id === id)[0];
const tell = (o) => { const ok = net.send(o); if (!ok) toast('Reconnecting. Try that again in a second.'); return ok; };

const base = {
  h, ui, avatar, player: byId,
  metaOf: (id) => catalog.filter((g) => g.id === id)[0],
  get room() { return S.room; }, get me() { return S.me; }, get catalog() { return catalog; },
  cmd: (a, d) => tell({ t: 'cmd', a, d }),
  raw: (o) => net.send(o),
  leave,
  menu: () => openSheet((close) => shell.menu(base, close)),
  sheet: (f) => openSheet((close) => shell.sheet(f(close), close)),
  buzz: (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not supported */ } },
};
const runner = sceneRunner(scene, (extra, env) => {
  const ctx = Object.create(base);
  ctx.after = extra.after; ctx.on = extra.on; ctx.crowd = !!env.crowd;
  ctx.send = (d) => tell({ t: 'in', k: env.key, d });
  return ctx;
});

const net = connect({
  onOpen() { if (want) net.send(Object.assign({ t: 'join' }, want)); },
  onStatus(ok) { online = ok; if (ok) drawCover(); else { const n = ++dropped; setTimeout(() => { if (n === dropped) drawCover(); }, 600); } },
  onMessage(m) {
    if (m.t === 'catalog') catalog = m.catalog;
    else if (m.t === 'you') {
      joined = true; leaving = false;
      want = Object.assign({}, want, { token: m.token, code: m.code });
      local.set('me', want);
      try { history.replaceState(null, '', '/junk/' + m.code); } catch (e) { /* fine */ }
    } else if (m.t === 's') { S = m; draw(); } else if (m.t === 'fx') runner.fx(m.name, m.data);
    else if (m.t === 'err') {
      const back = want && want.token; // this phone was in a room before
      joined = false; want = null;
      if (m.error === 'code' && back) { forget(); showNotice('That room closed', 'Look at the TV for a new code.', [['Join a room', () => showJoin(), true]]); } else if (m.error === 'full') showNotice('No space left', m.msg, [['Try again', () => showJoin(), true]]);
      else showJoin(m.msg, m.error);
    } else if (m.t === 'bye') {
      const name = S && S.me.name;
      joined = false; want = null;
      if (m.why === 'elsewhere') showNotice('You are playing somewhere else', 'This game is open in another tab or on another phone.', [['Play here instead', rejoin, true]], 'shock');
      else {
        const code = (local.get('me') || {}).code;
        forget();
        if (m.why === 'closed') showNotice('That room closed', 'Open the TV page again for a new code.', [['Join a room', () => showJoin(), true]], 'asleep');
        else if (leaving) showNotice('You left', name ? `Bye, ${name}.` : '', [['Come back', () => { linked = code; showJoin(); }, true]], undefined);
        else showNotice('You got taken out of the drawer', 'The person who runs the room removed you.', [['Join again', () => { linked = code; showJoin(); }, true]]);
      }
      leaving = false;
    }
  },
});
let linked = pathCode;
/** Forget the seat, but keep the name for next time. */
function forget() { const old = local.get('me') || {}; local.set('me', { name: old.name, avatar: old.avatar }); }
function join(code, name) {
  const old = local.get('me') || {};
  code = code.toUpperCase();
  want = { code, name, avatar: old.avatar, token: old.code === code ? old.token : undefined };
  if (joinForm) joinForm.busy(true);
  net.send(Object.assign({ t: 'join' }, want)); // if we are offline, onOpen sends it
}
function rejoin() { want = local.get('me'); if (!want || !want.token) { want = null; return showJoin(); } put(scene, h('div.waiting', h('h2', 'Getting you back in...'))); net.send(Object.assign({ t: 'join' }, want)); }
function leave() { leaving = true; if (!net.send({ t: 'leave' })) { leaving = false; toast('Reconnecting. Try that again in a second.'); } }

/** Everything that is not a room: join form, choices, messages. */
function outside(node) {
  S = null; clock = null; barSig = ''; coverSig = '';
  if (closeSheet) closeSheet();
  runner.stop(); put(bar); put(cover); toastOff();
  document.body.setAttribute('data-stage', 'join'); document.body.setAttribute('data-game', '');
  scene.style.display = '';
  document.body.classList.toggle('is-wide', node.className === 'pick');
  put(scene, node);
  window.scrollTo(0, 0);
}
function showNotice(...a) { if (local.get('home')) return home(); joinForm = null; outside(shell.notice(...a)); }
function showJoin(msg, field) {
  const old = local.get('me') || {};
  if (!joinForm || !joinForm.el.isConnected) { joinForm = shell.joinForm({ code: linked || old.code || '', linked: !!linked, name: old.name || '', onJoin: join }); outside(joinForm.el); }
  joinForm.busy(false);
  joinForm.error(msg || '', field);
}
function openSheet(make) {
  if (closeSheet) closeSheet();
  let el = null;
  const close = () => { if (el) el.remove(); el = null; closeSheet = null; };
  closeSheet = close;
  el = make(close);
  app.appendChild(el);
}
let stageWas = '', played = false;
/** Back to the couch this phone came from. */
function home() { const c = local.get('home'); location.replace(c ? '/' + c : '/'); }
function draw() {
  const { room, game, me } = S;
  if (room.stage !== 'lobby') played = true; else if (played) return home();
  joinForm = null;
  if (stageWas !== room.stage + room.paused + me.vip) { stageWas = room.stage + room.paused + me.vip; if (closeSheet) closeSheet(); }
  document.body.setAttribute('data-stage', room.stage);
  document.body.setAttribute('data-game', room.stage === 'lobby' ? '' : room.selected);
  const mine = byId(me.id);
  const sig = JSON.stringify([mine, me, room.stage, room.paused, room.code]);
  if (sig !== barSig) { barSig = sig; put(bar, shell.topBar(base, mine)); }
  clock = game && game.clock ? { end: Date.now() + game.left, total: clock && clock.key === game.key ? clock.total : game.left, key: game.key, paused: room.paused, left: game.left } : null;
  if (game && games[game.id]) runner.show(game, game.crowd ? Object.assign({ fallback: shell.crowdWait }, games[game.id].crowd || {}) : games[game.id].default);
  else runner.show({ id: 'shell', phase: room.stage, key: room.stage, v: { room, me } }, shell.scenes);
  scene.style.display = room.paused ? 'none' : '';
  drawCover();
}
function drawCover() {
  const room = S && S.room;
  const sig = !joined ? '' : JSON.stringify([online, room && room.paused, room && room.tv, room && room.vip, S && S.me.avatar]);
  if (sig === coverSig) return;
  coverSig = sig;
  if (!joined) return put(cover);
  put(cover, room && room.paused ? shell.pauseScreen(base) : null, online ? null : h('div.toast', { role: 'status' }, 'Reconnecting...'));
}
let toastEl = null, toastTimer = 0;
function toastOff() { clearTimeout(toastTimer); if (toastEl) toastEl.remove(); toastEl = null; }
function toast(t) { toastOff(); toastEl = h('div.toast', { role: 'status' }, t); app.appendChild(toastEl); toastTimer = setTimeout(toastOff, 2200); }
(function tick() {
  clockEl.classList.toggle('on', !!clock);
  if (clock) { const left = clock.paused ? clock.left : clock.end - Date.now(); clockBar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, left / clock.total)) + ')'; }
  requestAnimationFrame(tick);
})();
let lock = null;
const wake = () => { if (joined && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then((l) => { lock = l; }, () => {}); };
document.addEventListener('visibilitychange', wake); document.addEventListener('touchend', () => { if (!lock || lock.released) wake(); });

// iPhones count the browser bars in 100vh. This does not.
const vh = () => document.documentElement.style.setProperty('--vh', window.innerHeight / 100 + 'px');
vh(); window.addEventListener('resize', vh); window.addEventListener('orientationchange', () => setTimeout(vh, 300));
document.addEventListener('gesturestart', (e) => e.preventDefault()); // iOS ignores maximum-scale

// Coming back to a room this phone was already in? Skip the form.
if (saved && (saved.token || (saved.name && local.get('home'))) && (!pathCode || pathCode === saved.code)) want = saved;
if (want) put(scene, h('div.waiting', h('h2', 'Getting you back in...')));
else if (!pathCode && Math.min(window.innerWidth, window.innerHeight) >= 600 && window.innerWidth >= 760) {
  const pick = shell.chooser(() => showJoin());
  outside(pick);
  document.addEventListener('keydown', (e) => { // a TV that opened the wrong page
    if (!pick.isConnected || (e.keyCode !== 37 && e.keyCode !== 39)) return;
    pick.querySelectorAll('.pick-card')[e.keyCode === 37 ? 0 : 1].focus();
  });
} else showJoin();
window.__jd = { get state() { return S; }, send: (o) => net.send(o) }; // used by the tests
