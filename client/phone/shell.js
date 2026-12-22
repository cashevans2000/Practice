// Everything the phone shows around the games. main.js uses: joinForm, chooser, notice, topBar, menu, pauseScreen, crowdWait, scenes.
import { h, put, fitName, crown, confetti } from '../lib/ui.js';
import { avatar, AVATARS } from '../lib/avatars.js';
import * as art from '../lib/art.js';
import { podium, nth } from '../lib/timeline.js';

const nameOf = (room, id) => (room.players.filter((p) => p.id === id)[0] || {}).name;

// ---------- getting in ----------
/** linked: the code came from the QR link, so only the name is asked. */
export function joinForm({ code, name, onJoin, linked = false }) {
  const c = h('input.entry-box.jf-code', { id: 'code', type: 'text', maxlength: '4', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', placeholder: 'BKRT', 'aria-label': 'Room code', 'aria-describedby': 'code-err' });
  const n = h('input.entry-box', { id: 'name', type: 'text', maxlength: '12', autocapitalize: 'words', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'Up to 12 letters', 'aria-label': 'Your name', 'aria-describedby': 'name-err' });
  c.value = code; n.value = name;
  const codeErr = h('div.jf-err', { id: 'code-err', role: 'alert' }), nameErr = h('div.jf-err', { id: 'name-err', role: 'alert' }), other = h('div.jf-err', { role: 'alert' });
  const b = h('button.btn.btn-main', { id: 'join', type: 'submit' }, 'Get in the drawer');
  const codeField = h('div.jf-field', h('label', { for: 'code' }, 'Code on the TV'), c, codeErr);
  const chip = h('div.jf-chip', 'Room ', h('b', code), h('button', { type: 'button', onclick: () => { showCode(); c.focus(); c.select(); } }, 'Wrong room?'));
  const top = h('div');
  const showCode = () => { put(top, codeField); };
  if (linked && code) put(top, chip); else showCode();
  const say = (el, box, m) => { el.textContent = m || ''; box.classList.toggle('is-bad', !!m); if (m) box.setAttribute('aria-invalid', 'true'); else box.removeAttribute('aria-invalid'); };
  c.addEventListener('input', () => {
    const v = c.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    if (v !== c.value) c.value = v;
    say(codeErr, c, '');
    if (v.length === 4 && !n.value) n.focus();
  });
  n.addEventListener('input', () => say(nameErr, n, ''));
  const el = h('form.jf', { novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    other.textContent = '';
    if (!/^[A-Za-z]{4}$/.test(c.value.trim())) { showCode(); say(codeErr, c, 'The code is 4 letters. It is on the TV.'); c.focus(); return; }
    if (!n.value.trim()) { say(nameErr, n, 'Type a name first.'); n.focus(); return; }
    onJoin(c.value.trim(), n.value.trim());
  } }, h('div.jf-logo', art.logo(17)), top, h('div.jf-field', h('label', { for: 'name' }, 'Your name'), n, nameErr), b, other, h('p.jf-tv', h('a', { href: '/tv' }, 'This screen is the TV')));
  // With the keyboard up, the logo steps aside so both the box and the button stay visible.
  const kb = () => {
    const on = document.activeElement === c || document.activeElement === n;
    if (Math.min(window.innerWidth, window.innerHeight) > 600) return;
    el.classList.toggle('is-typing', on);
    if (on) [60, 350, 700].forEach((ms) => setTimeout(() => { if (el.classList.contains('is-typing')) window.scrollTo(0, 0); }, ms));
  };
  let off = 0;
  [c, n].forEach((x) => { x.addEventListener('focus', () => { clearTimeout(off); kb(); }); x.addEventListener('blur', () => { off = setTimeout(kb, 250); }); });
  return {
    el,
    busy(x) { b.disabled = x; b.textContent = x ? 'Getting you in...' : 'Get in the drawer'; },
    /** field: 'code' | 'name' | anything else goes under the button */
    error(m, field) {
      say(codeErr, c, field === 'code' ? m : ''); say(nameErr, n, field === 'name' ? m : '');
      other.textContent = field === 'code' || field === 'name' ? '' : m || '';
      if (m && field === 'code') { showCode(); c.focus(); c.select(); } else if (m && field === 'name') { n.focus(); n.select(); }
    },
  };
}
/** Computers and tablets at "/": is this the TV or a player? */
export function chooser(onJoin) {
  return h('div.pick', h('div.pick-logo', art.logo(26)), h('div.pick-two',
    h('a.pick-card.pick-tv', { href: '/tv' }, h('div.pick-pic', { html: '<svg viewBox="0 0 200 130" width="100%" height="100%"><path d="M62 124H138M100 104V124" stroke="#1B1436" stroke-width="9" stroke-linecap="round"/><rect x="10" y="8" width="180" height="98" rx="8" fill="#FFC02E" stroke="#1B1436" stroke-width="8"/><g fill="#fff" stroke="#1B1436" stroke-width="6"><circle cx="74" cy="56" r="25"/><circle cx="126" cy="56" r="25"/></g><circle cx="80" cy="63" r="10" fill="#1B1436"/><circle cx="120" cy="48" r="10" fill="#1B1436"/></svg>' }), h('h2', 'This is the TV'), h('p', 'Everybody looks at this screen.')),
    h('button.pick-card.pick-me', { type: 'button', onclick: onJoin }, h('div.pick-pic', { html: '<svg viewBox="0 0 200 130" width="100%" height="100%"><rect x="66" y="5" width="68" height="120" rx="12" fill="#5FD3A6" stroke="#1B1436" stroke-width="8"/><g fill="#fff" stroke="#1B1436" stroke-width="5"><circle cx="87" cy="55" r="14"/><circle cx="114" cy="55" r="14"/></g><circle cx="90" cy="59" r="6" fill="#1B1436"/><circle cx="110" cy="50" r="6" fill="#1B1436"/><path d="M90 108H110" stroke="#1B1436" stroke-width="6" stroke-linecap="round"/></svg>' }), h('h2', 'Join on this device'), h('p', 'You have a code from the TV.'))));
}
/** A full-screen message with one way forward. buttons: [[label, fn, main?]] */
export function notice(head, text, buttons = [], mood = 'sad', who = 'sock') {
  return h('div.waiting.notice', avatar(who, { size: 8, mood }), h('h2', head), text ? h('p', text) : null, h('div.notice-btns', buttons.map((b) => h('button.btn', { type: 'button', class: b[2] ? 'btn-main' : 'btn-quiet', onclick: b[1] }, b[0]))));
}

// ---------- in the room ----------
export function topBar(ctx, p) {
  const { me, room } = ctx, who = p || { name: me.name || 'You', avatar: me.avatar || 'duck' };
  const live = room.stage === 'game' && me.score != null;
  if (room.stage === 'lobby') return [h('div.bar-name', 'Room ', h('b.bar-code', room.code)), h('button.bar-menu', { type: 'button', id: 'menu', onclick: () => ctx.menu() }, 'Menu')];
  return [
    h('div.bar-face', avatar(who.avatar, { size: 2.3 })),
    h('div.bar-name', who.name, me.role === 'audience' ? h('small', ' in the audience') : null),
    live ? h('div.bar-score', String(me.score)) : null,
    h('button.bar-menu', { type: 'button', id: 'menu', onclick: () => ctx.menu() }, 'Menu'),
  ];
}
/** Bottom sheet. Nothing here happens with a single stray tap. */
export function menu(ctx, close) {
  const { me, room } = ctx, live = room.stage === 'game' || room.stage === 'intro';
  const body = h('div.sheet-body');
  const act = (fn) => () => { fn(); close(); };
  const sure = (q, note, yes, fn) => () => { put(body, h('h2', q), h('p', note), h('button.btn.btn-danger', { type: 'button', id: 'sure', onclick: act(fn) }, yes), h('button.btn', { type: 'button', onclick: close }, 'Never mind')); };
  put(body,
    h('h2', me.vip ? 'You run this room' : 'Menu'),
    me.vip && live ? [
      room.paused ? h('button.btn.btn-main', { type: 'button', onclick: act(() => ctx.cmd('resume')) }, 'Keep playing') : h('button.btn.btn-main', { type: 'button', id: 'pause', onclick: act(() => ctx.cmd('pause')) }, 'Pause'),
      room.paused ? null : h('button.btn', { type: 'button', id: 'skip', onclick: act(() => ctx.cmd('skip')) }, 'Skip this part'),
      h('button.btn', { type: 'button', id: 'tolobby', onclick: sure('Stop this game?', 'Everybody goes back to the lobby. The scores of this game are gone.', 'Stop the game', () => ctx.cmd('lobby')) }, 'Back to the lobby'),
    ] : null,
    h('button.btn', { type: 'button', id: 'leave', onclick: sure('Leave the room?', live && me.role === 'player' ? 'The game goes on without you. You can only watch if you come back.' : 'You can come back with the code on the TV.', 'Leave', () => ctx.leave()) }, 'Leave the room'),
    h('button.btn.btn-quiet', { type: 'button', onclick: close }, 'Close'));
  return h('div.sheet', { onclick: (e) => { if (e.target.className === 'sheet') close(); } }, body);
}
export function sheet(body, close) { return h('div.sheet', { onclick: (e) => { if (e.target.className === 'sheet') close(); } }, h('div.sheet-body', body)); }
export function crowdWait(root, v, ctx) {
  put(root, h('div.waiting', avatar((ctx && ctx.me.avatar) || 'duck', { size: 7 }), h('h2', 'You are in the audience'), h('p', 'Watch the TV. You get a seat when this game is over, if there is room.')));
}
export function pauseScreen(ctx) {
  const { room, me } = ctx, vip = nameOf(room, room.vip);
  if (!room.tv) return h('div.waiting', avatar('remote', { size: 7, mood: 'shock' }), h('h2', 'The TV lost connection'), h('p', 'The game is paused. It goes on by itself when the TV is back.'), me.vip ? h('div.notice-btns', h('button.btn', { type: 'button', onclick: () => ctx.cmd('lobby') }, 'Back to the lobby')) : null);
  return h('div.waiting', avatar(me.avatar || 'duck', { size: 7, mood: 'asleep' }), h('h2', 'Paused'), me.vip ? h('div.notice-btns', h('button.btn.btn-main', { type: 'button', id: 'resume', onclick: () => ctx.cmd('resume') }, 'Keep playing'), h('p', 'Stopping the game is in the menu.')) : h('p', vip ? `${vip} can start it again.` : 'Hang on.'));
}

// ---------- lobby ----------
const lobby = (root, view, ctx) => {
  const parts = {}, sigs = {};
  const box = (k) => (parts[k] = h('section.lo-' + k));
  put(root, h('div.lo', box('me'), box('pick'), box('faces'), box('who'), box('opts')), box('go'));
  /** Redraw a part only when its data changes, so taps and scrolling are never interrupted. */
  const part = (k, data, f) => { const s = JSON.stringify(data); if (sigs[k] === s) return; sigs[k] = s; put(parts[k], f()); };
  const update = ({ room, me }) => {
    const others = room.players.filter((p) => p.id !== me.id), mine = room.players.filter((p) => p.id === me.id)[0];
    const m = ctx.metaOf(room.selected), vip = nameOf(room, room.vip);
    const on = room.players.filter((p) => p.on).length, miss = m.min - on;
    root.classList.toggle('is-vip', !!me.vip);
    part('me', [me.vip, me.role, mine && mine.avatar, mine && mine.name, vip, room.tv], () => {
      if (me.role === 'audience') return [avatar(me.avatar, { size: 5.5 }), h('div', h('h2', 'You are in the audience'), h('p', 'All 10 seats are taken. If one opens up before a game starts, it is yours.'))];
      const pic = h('button.lo-poke', { type: 'button', 'aria-label': 'Make yourself jump on the TV', onclick: () => { ctx.raw({ t: 'hop' }); ctx.buzz(20); pic.classList.remove('hopping'); void pic.offsetWidth; pic.classList.add('hopping'); } }, avatar(mine.avatar, { size: me.vip ? 4.6 : 6.4 }));
      return [pic, h('div', me.vip ? h('h2', 'You run this room') : h('h2', 'You are in'), h('p', 'Poke yourself. Then look at the TV.'))];
    });
    part('pick', [me.vip, room.selected, vip], () => (me.vip ? [
      h('h3', 'Pick a game'),
      h('div.lo-games', ctx.catalog.map((g) => h('button.lo-game', { type: 'button', class: g.id === room.selected ? 'is-on' : '', 'aria-pressed': g.id === room.selected ? 'true' : 'false', 'data-id': g.id, onclick: () => ctx.cmd('select', { id: g.id }) }, art.gameArt(g.id, 5.6), h('span', g.title)))),
      h('p.lo-tag', m.tagline, h('br'), h('b', `${m.min} to ${m.max} people, about ${m.minutes} minutes`)),
    ] : [h('div.lo-next', art.gameArt(m.id, 4.4), h('div', h('h3', m.title), h('p', m.tagline)))]));
    part('faces', me.role === 'audience' ? null : [mine.avatar, others.map((p) => [p.avatar, p.name])], () => (me.role === 'audience' ? null : [
      h('h3', 'Your face'),
      h('div.lo-grid', AVATARS.map((a) => {
        const by = others.filter((p) => p.avatar === a.id)[0], sel = mine.avatar === a.id;
        return h('button.lo-face', { type: 'button', class: sel ? 'is-on' : by ? 'is-taken' : '', disabled: !!by, 'data-id': a.id, 'aria-label': a.name + (by ? ', taken by ' + by.name : ''), 'aria-pressed': sel ? 'true' : 'false', onclick: () => { ctx.raw({ t: 'avatar', id: a.id }); ctx.buzz(15); } }, avatar(a.id, { size: 3.6 }), by ? fitName(h('small', by.name), 0.62) : null);
      })),
    ]));
    part('who', [me.vip, room.audience, room.players.map((p) => [p.id, p.name, p.avatar, p.on, p.wins, p.id === room.vip])], () => [
      h('h3', room.players.length === 1 ? 'Just you so far' : `${room.players.length} people in here` + (room.audience ? `, ${room.audience} watching` : '')),
      h('div.lo-list', room.players.map((p) => h('div.lo-row', { class: p.on ? '' : 'is-off' }, avatar(p.avatar, { size: 2.6, mood: p.on ? undefined : 'asleep' }), fitName(h('b', p.name)), p.wins ? crown(2, p.wins) : null, p.on ? null : h('small', 'asleep'), p.id === room.vip && !me.vip ? h('small', 'runs the room') : null,
        me.vip && p.id !== me.id ? h('button.lo-kick', { type: 'button', 'data-id': p.id, onclick: () => ctx.sheet((close) => [h('h2', `Remove ${p.name}?`), h('p', 'They can come back with the code.'), h('button.btn.btn-danger', { type: 'button', id: 'sure', onclick: () => { ctx.cmd('kick', { id: p.id }); close(); } }, 'Remove'), h('button.btn', { type: 'button', onclick: close }, 'Never mind')]) }, 'Remove') : null))),
    ]);
    part('opts', me.vip ? room.settings : null, () => (me.vip ? [h('h3', 'Options'),
      flip('Family mode', 'Swaps swear words for #@%!', 'family', room.settings.family, ctx),
      flip('Narrator', 'A voice on the TV reads things out loud', 'narrator', room.settings.narrator, ctx)] : null));
    part('go', [me.vip, me.role, miss, vip, room.ready, room.tv, m.title], () => [
      room.tv ? null : h('p.lo-notv', 'The TV lost connection'),
      me.vip ? [h('button.btn.btn-main', { type: 'button', id: 'start', disabled: !room.ready, onclick: () => ctx.cmd('start') }, room.ready ? `Start ${m.title}` : `Need ${miss} more ${miss === 1 ? 'person' : 'people'}`)]
        : h('p.lo-wait', `Waiting for ${vip || 'someone'} to start`),
    ]);
  };
  update(view);
  return update;
};
function flip(label, note, key, on, ctx) {
  return h('button.flip', { type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', class: on ? 'is-on' : '', id: 'set-' + key, onclick: () => ctx.cmd('set', { [key]: !on }) }, h('span', h('b', label), h('small', note)), h('i', h('em', on ? 'On' : 'Off')));
}

const intro = (root, view, ctx) => {
  const m = ctx.metaOf(ctx.room.selected);
  put(root, h('div.waiting', art.gameArt(m.id, 9), h('h2', m.title), h('p', 'Look at the TV. The rules are up there.'), ctx.me.vip ? h('div.notice-btns', h('button.btn', { type: 'button', id: 'skip-intro', onclick: () => ctx.cmd('skip') }, 'Skip the rules')) : null));
};

const results = (root, view, ctx) => {
  const { board, awards } = view.room.results, T = podium(board, awards.length), id = ctx.me.id;
  const mine = board.filter((r) => r.id === id)[0], won = !!mine && !T.flat && mine.rank === 1;
  const body = h('div.waiting'), foot = h('div.rs-foot');
  put(root, body, foot);
  put(body, h('h2', 'Look at the TV'), h('p', 'Scores are coming out.'));
  let open = false;
  const update = ({ room, me }) => {
    if (!open) return;
    const vip = nameOf(room, room.vip), sig = [me.vip, room.ready, vip, me.role].join();
    if (foot.sig === sig) return;
    foot.sig = sig;
    put(foot, me.vip ? [h('button.btn.btn-main', { type: 'button', id: 'again', disabled: !room.ready, onclick: () => ctx.cmd('start') }, room.ready ? 'Play again' : 'Not enough people to play again'), h('button.btn', { type: 'button', id: 'another', onclick: () => ctx.cmd('lobby') }, 'Pick another game')] : h('p.lo-wait', `Waiting for ${vip || 'someone'} to pick what is next`));
  };
  const prizes = awards.filter((a) => a.id === id);
  if (mine) ctx.after(T.at[id] + 500, () => {
    const p = ctx.player(id), head = h('h2', T.flat ? 'Zero points' : won ? 'You win' : nth(mine.rank));
    put(body, avatar(ctx.me.avatar || p.avatar, { size: won ? 9 : 7.5, mood: won ? 'happy' : mine.rank === board.length ? 'sad' : undefined }), head, h('p', T.flat ? 'You and everybody else. Impressive.' : `${mine.score} points` + (won ? '' : `, ${nth(mine.rank)} of ${board.length}`)));
    if (won) { body.insertBefore(h('div.rs-crown', crown(4.4, p && p.wins)), body.firstChild); confetti(document.getElementById('app'), { n: 22 }); ctx.buzz(200); } else ctx.buzz(60);
    body.firstChild.classList.add('pop');
  });
  else ctx.after(T.win + 500, () => { const w = board.filter((r) => r.rank === 1)[0], p = ctx.player(w.id); if (T.flat || !p) put(body, h('h2', 'That is a wrap')); else put(body, avatar(p.avatar, { size: 8, mood: 'happy' }), h('h2', p.name + ' wins'), h('p', `${w.score} points. You get a seat in the next game if there is room.`)); });
  prizes.forEach((a) => ctx.after(T.awardsAt + awards.indexOf(a) * 1500 + 500, () => { body.appendChild(h('div.rs-prize.pop', h('h3', a.title), a.note ? h('p', a.note) : null)); ctx.buzz(60); }));
  ctx.after(T.win + 1200, () => { open = true; update({ room: ctx.room, me: ctx.me }); });
  return update;
};
export const scenes = { lobby, intro, results };
