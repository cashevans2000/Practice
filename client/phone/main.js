import '../css/phone.css';
import games from 'virtual:games';
import drawer from 'virtual:junk';
import { h, put, clear, press, fitLine, calm, clamp } from '../lib/dom.js';
import { GREMLINS, gremlin, gremlinSvg, gremlinCanvas } from '../lib/gremlins.js';
import { connect } from '../lib/net.js';
import { session, local } from '../lib/store.js';
import { motion } from '../lib/motion.js';
import * as audio from '../lib/audio.js';
import * as synth from '../lib/audio/synth.js';

const byId = {}; games.forEach((g) => { byId[g.meta.id] = g; });
const app = document.getElementById('app'), bar = h('div', { id: 'bar', class: 'hide' }), main = h('div', { id: 'main' }); app.appendChild(bar); app.appendChild(main);
let me = null, room = null, layer = null, sceneKey = '', scene = null, joining = false, lastUi = null, wantCode = '', look = local.get('look'), errText = '', timers = [];
if (look == null) look = Math.floor(Math.random() * 8);
const m0 = location.pathname.match(/^\/([a-zA-Z]{4})\/?$/); if (m0) wantCode = m0[1].toUpperCase();
const saved = () => local.get('seat') || {};
const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* iPhones don't */ } };
const cmd = (c) => net.send({ t: 'cmd', c });
function fresh(cls) { timers.forEach(clearTimeout); timers = []; if (scene && scene.destroy) try { scene.destroy(); } catch (e) { console.error(e); } scene = null; clear(main); layer = h('div.layer', { class: cls || '' }); main.appendChild(layer); document.body.style.background = ''; return layer; }

function joinScreen() {
  sceneKey = 'join'; bar.classList.add('hide'); const el = fresh('scroll'); el.classList.add('join');
  const code = h('input', { id: 'code', maxlength: '4', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: wantCode, placeholder: 'ABCD' }), name = h('input', { id: 'name', maxlength: '12', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'go', value: local.get('name') || '' });
  const looks = h('div.looks'), err = h('div.err', { role: 'alert' }, errText); errText = '';
  const paint = () => put(looks, GREMLINS.map((g, i) => h('button', { type: 'button', class: i === look ? 'on' : '', 'aria-label': g.name, onclick: () => { look = i; local.set('look', i); paint(); } }, gremlin(i, 3.7, i === look ? 'happy' : 'normal'))));
  paint();
  const goBtn = h('button.btn', { id: 'join', type: 'button', onclick: () => { audio.unlock(); wantCode = code.value.trim().toUpperCase(); if (wantCode.length !== 4) { err.textContent = 'The code is 4 letters. It is on the TV.'; return; } if (!name.value.trim()) { err.textContent = 'You need a name.'; name.focus(); return; } local.set('name', name.value.trim()); joining = true; name.blur(); hello(); } }, 'Get on the couch');
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') goBtn.click(); });
  el.appendChild(h('div', h('h1', 'Living Room ', h('span', 'Riot')), wantCode ? null : h('label', 'Code on the TV'), wantCode ? null : code, h('label', 'Your name'), name, h('label', 'Pick your gremlin'), looks, goBtn, err));
}
function hello() { const s = saved(); net.send({ t: 'join', code: wantCode || s.code, name: local.get('name') || '', look, token: s.code === (wantCode || s.code) ? s.token : null }); }

const net = connect({
  onOpen() { const s = saved(); if (me || joining || (s.token && (!wantCode || wantCode === s.code))) hello(); else if (sceneKey !== 'join') joinScreen(); },
  onStatus(ok) { lost(ok ? null : 'Reconnecting...'); },
  onMessage(m) {
    if (m.t === 'you') { me = m; joining = false; look = m.look; wantCode = m.code; local.set('seat', { code: m.code, token: m.token }); try { history.replaceState(null, '', '/' + m.code); } catch (e) { /* fine */ } }
    else if (m.t === 'room') { room = m; render(); }
    else if (m.t === 'ui') { lastUi = m; if (scene && scene.ui && room && m.run === room.stage.run) scene.ui(m.s); }
    else if (m.t === 'fx') { if (scene && scene.fx) scene.fx(m.d); }
    else if (m.t === 'err') { const was = me; me = null; room = null; joining = false; errText = m.msg || ''; if (m.error === 'code') { if (saved().code === wantCode || !wantCode) { local.del('seat'); if (was) errText = 'That couch is gone. Scan the new code on the TV.'; } wantCode = ''; } if (m.error === 'kicked') local.del('seat'); if (m.error === 'moved') { net.stop(); fresh('center').appendChild(h('div', h('h2', 'Open somewhere else'), h('p', 'You are playing in another tab.'))); return; } joinScreen(); }
  },
});
let lostEl = null; function lost(t) { if (lostEl) { app.removeChild(lostEl); lostEl = null; } if (t && me) { lostEl = h('div.center', { id: 'lost' }, gremlin(look, 8, 'dead'), h('h2', t), h('p', 'Hang on. Your spot is saved.')); app.appendChild(lostEl); } }
const people = () => room.players.concat(room.stage.bots || []);
const isVip = () => room.vip === me.id;

function render() {
  if (!me || !room) return;
  const s = room.stage, mine = room.players.filter((p) => p.id === me.id)[0]; if (mine) { look = mine.look; me.name = mine.name; }
  bar.classList.remove('hide'); put(bar, gremlin(look, 2.1), h('div.nm', me.name), h('button', { type: 'button', onclick: menu, 'aria-label': 'Menu' }, 'Menu'));
  if (!room.tv) return lost('Waiting for the TV'); lost(null);
  const inGame = !s.ids || s.ids.indexOf(me.id) >= 0;
  const key = s.stage + s.run + (inGame ? '' : 'x') + (s.stage === 'lobby' || s.stage === 'end' ? JSON.stringify([isVip(), people().map((p) => [p.id, p.name, p.look, p.on])]) : '');
  if (s.paused) { if (!pausedEl) { pausedEl = h('div.center', { id: 'lost' }, h('h2', 'Paused'), isVip() ? h('button.btn', { type: 'button', onclick: () => cmd({ do: 'pause' }) }, 'Keep playing') : h('p', 'Snack break.')); app.appendChild(pausedEl); } } else if (pausedEl) { app.removeChild(pausedEl); pausedEl = null; }
  if (s.stage === 'junk') { if (sceneKey === key + s.junk) return; sceneKey = key + s.junk; return hop(s); }
  if (key === sceneKey) return; sceneKey = key;
  if (!inGame && s.stage !== 'end') { fresh('center').appendChild(h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center' } }, gremlin(look, 9, 'asleep'), h('h2', 'You are in the next one'), h('p', 'They already started. Heckle them.'))); return; }
  if (s.stage === 'lobby') lobby(); else if (s.stage === 'how') how(byId[s.game]); else if (s.stage === 'end') end(s); else if (s.stage === 'play') play(byId[s.game], s);
}
/** A Junk Drawer game is on: this phone moves to its page with the same name and gremlin, and comes back by itself afterwards. */
function hop(s) {
  const go = () => { session.set('hopped', s.run); jd.set('home', me.code); const old = jd.get('me') || {}; jd.set('me', { code: s.junk, name: me.name, avatar: 'g' + look, token: old.code === s.junk ? old.token : undefined }); location.href = '/junk/' + s.junk; };
  const again = session.get('hopped') === s.run, m = drawer.filter((x) => x.id === s.game)[0] || {}, el = fresh('center'); document.body.style.background = m.color || '';
  el.style.color = m.ink || '#fff'; el.appendChild(gremlin(look, 8, 'happy')); el.appendChild(h('h2', m.title || '')); el.appendChild(h('p', again ? 'They are still playing.' : 'Hopping over...'));
  if (s.junk && !again) go(); else if (s.junk) el.appendChild(h('button.btn', { type: 'button', id: 'backin', onclick: go }, 'Get back in'));
}
const raw = (() => { try { return window.localStorage; } catch (e) { return null; } })(), jd = { get(k) { try { return JSON.parse(raw.getItem('jd_' + k)); } catch (e) { return null; } }, set(k, v) { try { raw.setItem('jd_' + k, JSON.stringify(v)); } catch (e) { /* they get to type their name */ } } };
let pausedEl = null;
function gameList() { const n = people().filter((p) => p.on).length; return games.map((g) => { const no = n < g.meta.min; return h('button.pick', { type: 'button', disabled: no, style: { background: g.meta.color, color: g.meta.ink || '#fff' }, 'data-game': g.meta.id, onclick: () => { audio.unlock(); cmd({ do: 'start', game: g.meta.id }); } }, h('b', g.meta.title), h('span', no ? 'Needs ' + g.meta.min + ' people' : g.meta.tagline)); }); }
/** Six more games: write, draw, lie, trivia. These need real people. */
function drawerList() { const n = room.players.filter((p) => p.on).length; return drawer.length ? [h('h2', { style: { marginTop: '22px' } }, 'From the junk drawer'), h('p', { style: { marginBottom: '10px' } }, 'Type, draw, lie, vote. ' + (n < 3 ? 'Needs 3 real people.' : 'About 12 minutes each.')), drawer.map((g) => h('button.pick', { type: 'button', disabled: n < g.min, style: { background: g.color, color: g.ink }, 'data-game': g.id, onclick: () => { audio.unlock(); cmd({ do: 'start', game: g.id }); } }, h('b', g.title), h('span', g.tagline)))] : null; }
function lobby() {
  const el = fresh('scroll'), g = gremlin(look, 7), others = people().filter((p) => p.id !== me.id && p.on);
  const box = h('div.me', g, h('small', 'Tap to jump')); press(box, { down() { cmd({ do: 'jump' }); audio.sfx('boing'); buzz(12); g.mood('happy'); if (g.animate && !calm()) g.animate([{ transform: 'none' }, { transform: 'translateY(-34px) scale(.95,1.08)' }, { transform: 'scale(1.1,.88)' }, { transform: 'none' }], 420); timers.push(setTimeout(() => g.mood('normal'), 500)); } }); box.style.touchAction = 'manipulation';
  el.appendChild(h('div.lob', box, others.length ? h('p', 'Hit somebody with a pillow:') : null, h('div.targets', others.map((p) => h('button', { type: 'button', 'aria-label': 'Throw at ' + p.name, onclick: () => { cmd({ do: 'throw', at: p.id }); buzz(12); } }, gremlin(p.look, 2.9)))),
    isVip() ? [h('h2', 'Pick a game'), gameList(), drawerList(), h('button.btn.plain', { type: 'button', onclick: () => cmd({ do: 'bot' }) }, 'Add a robot player'), (room.stage.bots || []).length ? h('button.btn.plain', { type: 'button', style: { marginTop: '8px' }, onclick: () => cmd({ do: 'nobots' }) }, 'Kick the robots out') : null]
      : h('p', ((people().filter((p) => p.id === room.vip)[0] || {}).name || 'Someone') + ' picks the game.')));
}
function how(g) {
  const el = fresh('center'); document.body.style.background = g.meta.color; el.style.color = g.meta.ink || '#fff'; const gr = gremlin(look, 8);
  const b = h('button.btn', { type: 'button', id: 'ready', onclick: async () => { audio.unlock(); b.disabled = true; if (g.meta.motion) { b.textContent = 'Checking your phone...'; const ok = await motion.ask(); session.set('motion', ok); } b.textContent = 'Ready'; gr.mood('happy'); cmd({ do: 'ready' }); buzz(15); } }, 'Got it');
  el.appendChild(gr); el.appendChild(h('h2', g.meta.title)); el.appendChild(h('p', g.meta.motion ? 'Read the TV, then tap this. If your phone asks to use motion, say yes.' : 'Read the TV, then tap this.')); el.appendChild(b);
  if (isVip()) el.appendChild(h('button.btn.plain', { type: 'button', onclick: () => cmd({ do: 'skip' }) }, 'Start without the slow people'));
}
function end(s) {
  const el = fresh('scroll'), r = (s.end && s.end.rows || []).filter((x) => x.id === me.id)[0], g = byId[s.game];
  el.appendChild(h('div.lob', h('div.me', gremlin(look, 7, r && r.rank === 1 ? 'happy' : 'sad')), r ? h('h2', r.rank === 1 ? 'You won' : ['', '', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'][r.rank] + ' place') : null, r && r.note ? h('p', { style: { marginBottom: '16px' } }, r.note) : null,
    isVip() ? [h('button.btn', { type: 'button', style: { marginBottom: '18px' }, onclick: () => { audio.unlock(); cmd({ do: 'again' }); } }, 'Play ' + g.meta.title + ' again'), gameList(), drawerList(), h('button.btn.plain', { type: 'button', onclick: () => cmd({ do: 'couch' }) }, 'Back to the couch')] : null));
}
function play(g, s) {
  const el = fresh(''), run = s.run;
  const pl = people().filter((p) => s.ids.indexOf(p.id) >= 0).map((p) => ({ id: p.id, name: p.name, look: p.look, color: GREMLINS[p.look].color })), mine = pl.filter((p) => p.id === me.id)[0];
  const ctx = { root: el, me: mine, players: pl, player: (id) => pl.filter((p) => p.id === id)[0], h, put, clear, press, fitLine, calm, clamp, gremlin, gremlinSvg, gremlinCanvas, motion, hasMotion: session.get('motion') === true, buzz, synth, sfx: audio.sfx, audioOut: audio.bus, say: audio.say, hush: audio.hush, background: (c) => { document.body.style.background = c; },
    after: (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); return () => clearTimeout(t); }, send: (d) => net.send({ t: 'in', d, run }) };
  try { scene = g.start(ctx) || {}; } catch (e) { console.error(e); return; }
  if (lastUi && lastUi.run === run && scene.ui) scene.ui(lastUi.s);
}
let menuEl = null;
function menu() {
  if (menuEl) { app.removeChild(menuEl); menuEl = null; return; } const s = room.stage, close = (f) => () => { menu(); if (f) f(); }, B = (t, f) => h('button.btn.plain', { type: 'button', onclick: close(f) }, t);
  menuEl = h('div.center', { id: 'menu' }, h('h2', 'Couch ' + me.code), isVip() ? [s.stage === 'play' ? B(s.paused ? 'Keep playing' : 'Pause', () => cmd({ do: 'pause' })) : null, s.stage !== 'lobby' ? B('Quit to the couch', () => cmd({ do: 'couch' })) : null, B(s.narrator === false ? 'Turn the narrator on' : 'Turn the narrator off', () => cmd({ do: 'narrator' }))] : null,
    B('Leave', () => { net.send({ t: 'leave' }); local.del('seat'); me = null; room = null; wantCode = ''; joinScreen(); }), h('button.btn', { type: 'button', onclick: close() }, 'Close'));
  app.appendChild(menuEl);
}
['touchend', 'click'].forEach((n) => window.addEventListener(n, () => audio.unlock())); audio.setNarrator(true); audio.music('none');
document.addEventListener('gesturestart', (e) => e.preventDefault());
let lockT = null; const awake = () => { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then((l) => { lockT = l; }).catch(() => {}); }; window.addEventListener('click', () => { if (!lockT || lockT.released) awake(); }); document.addEventListener('visibilitychange', () => { if (me) awake(); });
window.__phone = { get scene() { return scene; }, get room() { return room; }, get me() { return me; } };
if (sceneKey !== 'join' && !saved().token) joinScreen();
