// Everything the TV shows around the games. Lobby: you look down into an open junk drawer and players fall in.
// Exports used by main.js: scenes {lobby, intro, results}, pauseScreen(ctx), frontScreen(...), remote(event, roots).
import qrcode from 'qrcode-generator';
import { h, put, fit, fitName, tape, crown, confetti, countUp } from '../lib/ui.js';
import { avatar, AVATARS } from '../lib/avatars.js';
import * as art from '../lib/art.js';
import * as audio from '../lib/audio.js';
import { podium, list } from '../lib/timeline.js';

/** A QR code with its quiet zone, as a white square. size in rem, quiet zone included. */
export function qr(text, size) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w - 1; }
  return h('div.qr', { style: { width: size + 'rem', height: size + 'rem' }, role: 'img', 'aria-label': 'QR code to join', html: `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" width="100%" height="100%" shape-rendering="crispEdges"><path d="${d}" fill="#1B1436"/></svg>` });
}

const INK = '#1B1436';
const nameOf = (room, id) => (room.players.filter((p) => p.id === id)[0] || {}).name;


// ---------- the four letters of the room code, each on its own piece of junk ----------
const TOKENS = [
  `<path d="M22 4H78L96 26V136H4V26Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="21" r="7.5" fill="#3D4BE0" stroke="${INK}" stroke-width="5"/>`, // luggage tag
  `<path d="${cap(50, 74, 47, 41, 18)}" fill="#FFC02E" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="74" r="35" fill="none" stroke="${INK}" stroke-width="3"/>`, // bottle cap
  `<rect x="16" y="10" width="26" height="20" fill="#5FD3A6" stroke="${INK}" stroke-width="5"/><rect x="58" y="10" width="26" height="20" fill="#5FD3A6" stroke="${INK}" stroke-width="5"/><rect x="4" y="27" width="92" height="106" rx="5" fill="#5FD3A6" stroke="${INK}" stroke-width="5"/>`, // toy brick
  `<path d="M50 136C36 128 3 74 4 42 5 12 95 12 96 42 97 74 64 128 50 136Z" fill="#FF7FB0" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`, // guitar pick
];
function cap(x, y, r1, r2, n) { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, r = i % 2 ? r2 : r1; d += (i ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1); } return d + 'Z'; }
function codeRow(code) {
  return h('div.lb-code', { role: 'img', 'aria-label': 'Room code ' + code.split('').join(' ') }, code.split('').map((c, i) => h('div.lb-token.t' + i, h('div', { html: `<svg viewBox="0 0 100 140" width="100%" height="100%">${TOKENS[i % 4]}</svg>` }), h('b', c))));
}

// ---------- seats ----------
// Spots are filled in this order so that a half-full drawer still looks like a mess and not like a queue.
const ORDER = [1, 7, 3, 5, 9, 6, 2, 8, 0, 4];
const TILT = [-7, 5, -4, 9, -6, 6, -8, 3, 7, -5], NUDGE = [[0, 0.3], [0.4, -0.2], [-0.5, 0.4], [0.3, 0], [0, 0.4], [0.5, 0.4], [-0.3, 0.7], [0.6, 0.3], [-0.4, 0.7], [0, 0.5]];
function seatStyle(i) { return { left: (i % 5) * 11.4 + NUDGE[i][0] + 'rem', top: Math.floor(i / 5) * 10.1 + NUDGE[i][1] + 'rem' }; }

function people(ctx) {
  const el = h('div.lb-seats', ORDER.map((_, i) => h('div.lb-ghost', { style: seatStyle(i) }, h('div', { style: { transform: `rotate(${TILT[i]}deg)` } }, avatar(AVATARS[(i * 5 + 3) % AVATARS.length].id, { size: 6.4 })))));
  const ghosts = [].slice.call(el.children), here = {};
  let first = true;
  return {
    el,
    hop(id) { const s = here[id]; if (!s) return; ctx.sfx('boing'); again(s.body, 'is-hopping'); again(s.art, 'shake'); },
    set(room) {
      const ids = room.players.map((p) => p.id);
      for (const id in here) if (ids.indexOf(id) < 0) { const s = here[id]; ghosts[s.seat].classList.remove('off'); s.el.classList.add('is-leaving'); setTimeout(() => s.el.remove(), 500); delete here[id]; ctx.sfx('whoosh'); }
      let fresh = 0;
      room.players.forEach((p) => {
        let s = here[p.id];
        if (!s) {
          const used = Object.keys(here).map((k) => here[k].seat);
          const seat = ORDER.filter((n) => used.indexOf(n) < 0)[0];
          if (seat == null) return;
          s = here[p.id] = { seat, art: h('div.lb-art.shake'), label: h('div.lb-name'), top: h('div.lb-crown') };
          s.body = h('div.lb-body', { style: { transform: `rotate(${TILT[seat]}deg)` } }, s.top, s.art);
          const wait = first ? 0.5 + fresh * 0.13 : 0.05;
          s.el = h('div.lb-seat', { style: seatStyle(seat) }, h('div.lb-fall', { style: { animationDelay: wait + 's' } }, h('div.lb-hop', s.body)), s.label);
          el.appendChild(s.el);
          ghosts[seat].classList.add('off');
          ctx.after(wait * 1000 + 330, () => ctx.sfx('boing'));
          fresh++;
        }
        const look = p.avatar + (p.on ? '' : ' asleep');
        if (s.look !== look) { put(s.art, avatar(p.avatar, { size: 6.7, mood: p.on ? undefined : 'asleep' })); if (s.look) { ctx.sfx('pop'); again(s.art, 'pop'); } s.look = look; }
        const tag = p.name + (p.id === room.vip);
        if (s.tag !== tag) { s.tag = tag; put(s.label, fitName(tape(p.name, p.id === room.vip ? 'mustard' : 'ink'), 1.2)); }
        if (s.wins !== p.wins) { s.wins = p.wins; put(s.top, p.wins ? crown(3.4, p.wins) : null); }
        s.el.classList.toggle('is-off', !p.on);
      });
      first = false;
    },
  };
}
/** Restart a CSS animation class. */
function again(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

// ---------- lobby ----------
function status(room, meta) {
  const on = room.players.filter((p) => p.on && !p.gone).length, miss = meta.min - on;
  if (!room.players.length) return 'Nobody in here yet';
  if (miss > 0) return `Need ${miss} more ${miss === 1 ? 'person' : 'people'}`;
  return `${nameOf(room, room.vip) || 'Someone'} can start`;
}
function front(...kids) { return h('div.front', h('div.front-chips', { html: CHIPS }), kids); }
// Chipped paint on the front of the drawer.
const CHIPS = `<svg viewBox="0 0 960 80" width="100%" height="100%" preserveAspectRatio="none"><g fill="#FFC98A" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"><path d="M0 0H92L84 7 70 5 61 11 48 6 30 9 22 5 9 8 0 5Z"/><path d="M612 0H668L661 6 650 4 641 9 630 5 620 6Z"/><path d="M880 0H960V22L951 17 953 9 938 12 926 5 905 8 893 4Z"/></g></svg>`;

const lobby = (root, view, ctx) => {
  ctx.music('lobby');
  const url = view.room.joinHost + '/' + view.room.code;
  const short = view.room.joinHost.replace(/^https?:\/\//, '');
  const seats = people(ctx);
  const plate = h('div.plate-text');
  const boss = h('div.lb-boss');
  const crowd = h('div.lb-crowd');
  const show = h('div.lb-game');
  const start = h('button.tv-btn.tv-go', { type: 'button', onclick: () => ctx.cmd('start') }, 'Start');
  const tiles = {};
  const n = ctx.catalog.length, w = Math.min(9.6, 57.4 / Math.max(1, n));
  const strip = h('div.lb-strip', ctx.catalog.map((g) => (tiles[g.id] = h('button.lb-tile', {
    type: 'button', 'aria-label': g.title, style: { width: w - 0.4 + 'rem' },
    onclick: () => { ctx.cmd('select', { id: g.id }); if (document.body.classList.contains('keys') && !start.disabled) start.focus(); },
    onfocus: () => { if (document.body.classList.contains('keys')) ctx.cmd('select', { id: g.id }); },
  }, art.gameArt(g.id, 5.3), fitName(h('span', g.title), 1.2)))));
  const addr = h('b.lb-addr', short);
  put(root,
    h('div.drawer',
      h('div.liner'),
      h('div.wall.wall-top'), h('div.wall.wall-left'), h('div.wall.wall-right'), h('div.wall.wall-mid'), h('div.wall.wall-cross'),
      h('div.lb-left',
        h('div.lb-logo', art.logo(18.6)),
        h('div.lb-qr', qr(url, 16), h('p', 'Point your phone camera here')),
        h('div.lb-type', h('p', 'Or type this, then the four letters'), addr),
        codeRow(view.room.code)),
      seats.el, crowd, show, strip,
      front(boss, h('div.plate', plate), start, h('div.lb-hints', sound(ctx), desktop() ? h('p.lb-f', 'Press F for full screen') : null))));
  fit(addr, 2.5, 1.2);
  let shown = '';
  const update = ({ room }) => {
    const m = ctx.metaOf(room.selected) || ctx.catalog[0];
    seats.set(room);
    const vip = room.players.filter((p) => p.id === room.vip)[0];
    const b = vip ? vip.id + vip.avatar + vip.name : '';
    if (boss.sig !== b) { boss.sig = b; put(boss, vip ? [avatar(vip.avatar, { size: 3.8 }), h('p', fitName(h('b', vip.name)), 'picks the game')] : h('p.lb-first', 'First one in picks the game')); }
    const text = status(room, m);
    if (plate.textContent !== text) { put(plate, text); again(plate, 'pop'); }
    if (start.disabled !== !room.ready) {
      const had = document.activeElement === start;
      start.disabled = !room.ready;
      if (had && start.disabled) tiles[m.id].focus();
    }
    put(crowd, room.audience ? tape(room.audience === 1 ? '1 person in the audience' : room.audience + ' in the audience') : null);
    for (const id in tiles) { tiles[id].classList.toggle('is-on', id === m.id); if (id === m.id) tiles[id].setAttribute('data-first', ''); else tiles[id].removeAttribute('data-first'); }
    if (shown !== m.id) {
      if (shown) ctx.sfx('pop');
      shown = m.id;
      const t = h('h2.lb-title', m.title);
      put(show, h('div.lb-box', art.gameArt(m.id, 11.4)), h('div.lb-about', t, h('p.lb-tag', m.tagline), h('div.lb-facts', tape(`${m.min} to ${m.max} people`), tape(`About ${m.minutes} minutes`))));
      again(show, 'is-new');
      fit(t, 4.4, 2.4);
    }
  };
  update(view);
  ctx.on('hop', (d) => seats.hop(d.id));
  return update;
};
const desktop = () => !/TV|Tizen|Web0S|webOS|SmartTV|CrKey|AFT|BRAVIA|Android|iPad/i.test(navigator.userAgent) && document.documentElement.requestFullscreen;
/** "Sound is off" hint. Goes away by itself as soon as the browser allows sound. */
function sound(ctx) {
  const { locked, onUnlock } = audio;
  if (!locked()) return null;
  const el = h('p.lb-sound', { html: `<svg viewBox="0 0 40 34" width="100%" height="100%"><path d="M4 12H11L21 4V30L11 22H4Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M27 12 37 23M37 12 27 23" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></svg>` });
  const wrap = h('div.lb-mute', el, h('p', desktop() ? 'Click anywhere for sound' : 'Press OK on the remote for sound'));
  onUnlock(() => wrap.remove());
  const look = () => { if (!locked()) wrap.remove(); else ctx.after(1000, look); };
  ctx.after(1000, look);
  return wrap;
}

// ---------- intro: title card, three rules read out loud, 3-2-1 ----------
const RULE_AT = [3000, 6700, 10400], COUNT_AT = 14000; // of 17 seconds, see INTRO_MS on the server
const intro = (root, view, ctx) => {
  const m = ctx.metaOf(view.room.selected);
  ctx.music('none');
  
  const rules = m.howTo.slice(0, 3).map((t, i) => h('div.in-rule.r' + i, h('b', { html: `<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="${cap(50, 50, 47, 41, 18)}" fill="#FFC02E" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="50" r="34" fill="none" stroke="${INK}" stroke-width="3"/></svg>` }, h('i', String(i + 1))), h('p', t)));
  const count = h('div.in-count');
  const vip = nameOf(view.room, view.room.vip);
  put(root, h('div.in-art', h('div.in-slam', art.gameArt(m.id, 28))), h('div.in-title', h('div.in-slam2', { role: 'heading', 'aria-label': m.title }, art.titleArt(m.id, 33))), h('div.in-rules', rules), vip ? h('p.in-skip', `${vip} can skip this`) : null, count);
  rules.forEach((r) => fit(r.lastChild, 2.9, 1.8));
  let end = 0, total = 17000, frozen = null, step = -1, num = 0, first = true;
  const sync = (v) => { total = v.introTotal || 17000; frozen = v.room.paused ? v.introLeft : null; end = Date.now() + v.introLeft; };
  sync(view);
  // A new line cuts off the one before it, so each waits its turn. The pictures never wait for the voice.
  let talk = Promise.resolve(), live = true;
  const read = (t) => { talk = talk.then(() => (live ? ctx.say(t) : null)); };
  const tick = () => {
    const left = frozen != null ? frozen : end - Date.now();
    const t = ((total - left) / total) * 17000; // position in the show, whatever the test clock speed is
    let s = 0;
    RULE_AT.forEach((at, i) => { if (t >= at) s = i + 1; });
    if (s !== step && frozen == null) {
      const jump = first && s > 0;
      if (first && !s) { ctx.sfx('reveal'); read(m.title); }
      root.classList.toggle('is-rules', t > RULE_AT[0] - 700);
      rules.forEach((r, i) => { r.classList.toggle('on', i < s); if (jump && i < s - 1) r.classList.add('still'); });
      if (s > 0) { ctx.sfx('whoosh'); read(m.howTo[s - 1]); }
      step = s; first = false;
    }
    if (t > RULE_AT[0] - 700) root.classList.add('is-rules');
    const c = t >= COUNT_AT ? Math.max(1, Math.ceil((17000 - t) / 1000)) : 0;
    if (c && c !== num && c <= 3) { num = c; ctx.sfx('tick'); put(count, h('div.in-num', h('span', String(c)))); }
    ctx.after(80, tick);
  };
  tick();
  return { update: sync, destroy() { live = false; } };
};

// ---------- results ----------
/** What each place stands on. w and h in rem. */
function block(rank, w, hh) {
  const W = w * 10, H = hh * 10, s = `stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"`;
  let d;
  if (rank === 1) { // tin can
    let ribs = '';
    for (let y = 34; y < H - 6; y += 11) ribs += `<path d="M3 ${y}Q${W / 2} ${y + 13} ${W - 3} ${y}" fill="none" stroke="${INK}" stroke-width="2.5"/>`;
    d = `<path d="M3 14V${H + 20}H${W - 3}V14" fill="#5AB8F5" ${s}/>${ribs}<path d="M3 40Q${W / 2} 53 ${W - 3} 40V${Math.max(96, H - 20)}Q${W / 2} ${Math.max(109, H - 7)} 3 ${Math.max(96, H - 20)}Z" fill="#fff" ${s}/><ellipse cx="${W / 2}" cy="14" rx="${W / 2 - 3}" ry="11.5" fill="#fff" ${s}/><ellipse cx="${W / 2}" cy="14" rx="${W / 2 - 16}" ry="6.5" fill="none" stroke="${INK}" stroke-width="2.5"/>`;
  } else if (rank === 2) { // battery
    d = `<rect x="${W / 2 - 18}" y="2.5" width="36" height="16" fill="#fff" ${s}/><rect x="3" y="14" width="${W - 6}" height="${H + 20}" rx="7" fill="#5FD3A6" ${s}/><path d="M3 34H${W - 3}" ${s}/><path d="M${W / 2 - 7} 24H${W / 2 + 7}M${W / 2} 17V31" stroke="${INK}" stroke-width="4"/>`;
  } else { // domino
    d = `<rect x="3" y="3" width="${W - 6}" height="${H + 20}" rx="9" fill="#fff" ${s}/>` + [-1, 0, 1].map((k) => `<circle cx="${W / 2 + k * Math.min(26, W / 5)}" cy="17" r="5" fill="${INK}"/>`).join('') + `<path d="M12 31H${W - 12}" ${s}/>`;
  }
  return h('div.po-block', { style: { height: hh + 'rem' }, html: `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%">${d}</svg>` });
}
const results = (root, { room }, ctx) => {
  const board = room.results.board, awards = room.results.awards || [];
  const T = podium(board, awards.length);
  const P = (id) => ctx.player(id) || { name: '???', avatar: 'duck', wins: 0 };
  ctx.music('results');
  const order = T.top.filter((r) => r.rank === 2).concat(T.top.filter((r) => r.rank === 1), T.top.filter((r) => r.rank === 3));
  const w = Math.min(15.5, 57 / Math.max(1, order.length));
  const head = h('h1.re-head', T.flat ? 'Nobody scored a single point' : 'Who won?');
  const people = {};
  const stand = h('div.po', order.map((r) => {
    const p = P(r.id), one = r.rank === 1, size = Math.min(one ? 13.5 : 9.5, w - 1);
    const pts = h('b.po-pts', { style: { fontSize: Math.min(3, w * 0.24) + 'rem' } }, one ? '0' : String(r.score));
    const face = h('div.po-face', avatar(p.avatar, { size, mood: one ? 'happy' : undefined }));
    const el = people[r.id] = h('div.po-spot.rank' + r.rank, { style: { width: w - 0.6 + 'rem' } }, h('div.po-who', one ? h('div.po-crown', crown(Math.min(6, size * 0.5), p.wins)) : null, face, h('div.po-name', fitName(tape(p.name, one ? 'mustard' : 'ink')))), block(r.rank, w - 0.6, [0, 15, 10.4, 7.4][r.rank]), pts);
    el.pts = pts; el.score = r.score;
    return el;
  }));
  const rowH = T.flat ? Math.min(6, 40 / board.length) : T.rest.length <= 3 ? 3.7 : 2.75;
  const rest = h('div.re-rest', { class: T.flat ? 'is-flat' : '' }, T.rest.map((r) => {
    const p = P(r.id);
    return (people[r.id] = h('div.re-row', { style: { height: rowH - 0.3 + 'rem', fontSize: Math.min(2.6, rowH * 0.56) + 'rem' } }, h('i', T.flat ? '' : String(r.rank)), avatar(p.avatar, { size: rowH - 0.5, mood: T.flat ? 'sad' : undefined }), fitName(h('span', p.name)), h('b', String(r.score))));
  }));
  const free = 42 - (T.flat ? 0 : T.rest.length * rowH) - (T.rest.length ? 1 : 0);
  const aH = Math.min(8.6, free / Math.max(1, awards.length));
  const prizes = h('div.re-awards', awards.map((a) => { const p = P(a.id); return h('div.re-award', { style: { height: aH - 0.7 + 'rem' } }, avatar(p.avatar, { size: Math.min(6, aH - 2), mood: 'happy' }), h('div', { style: { fontSize: Math.min(1.75, aH * 0.25) + 'rem' } }, h('h3', a.title), h('p', h('b', p.name), a.note ? ' ' + a.note : ''))); }));
  const side = h('div.re-side', T.flat ? null : rest, prizes);
  const idle = h('div.re-idle');
  const main = h('div.re-main', head, T.flat ? rest : stand);
  const wide = T.flat ? awards.length : awards.length || T.rest.length;
  put(root, main, side, front(idle));
  if (!wide) root.classList.add('is-alone');
  fit(head, 5.6, 2.6);

  board.forEach((r) => { if (!(T.top.indexOf(r) >= 0 && r.rank === 1)) ctx.after(T.at[r.id], () => { people[r.id].classList.add('on'); ctx.sfx(r.rank > 3 || T.flat ? 'pop' : 'reveal'); }); });
  if (T.flat) ctx.after(T.win, () => ctx.sfx('powerdown'));
  else {
    const winners = T.top.filter((r) => r.rank === 1), names = list(winners.map((r) => P(r.id).name));
    ctx.after(T.drum, () => { ctx.sfx('drumroll'); root.classList.add('is-tense'); });
    ctx.after(T.win, () => {
      root.classList.remove('is-tense');
      winners.forEach((r) => { people[r.id].classList.add('on'); countUp(people[r.id].pts, 0, r.score, 900); });
      const line = winners.length === board.length && board.length > 1 ? 'Everybody ties. Weird.' : winners.length > 1 ? names + ' tie' : names + ' wins';
      put(head, line); again(head, 'pop');
      ctx.sfx('win');
      ctx.say(line);
      confetti(root);
    });
  }
  awards.forEach((a, i) => ctx.after(T.awardsAt + i * 1500, () => { prizes.children[i].classList.add('on'); ctx.sfx('ding'); ctx.say(`${a.title}. ${P(a.id).name}.`); }));
  const bye = h('div.re-bye');
  const update = ({ room: now }) => {
    const vip = nameOf(now, now.vip);
    const m = ctx.metaOf(now.selected);
    const text = !vip ? 'Join again to keep playing' : now.ready ? `${vip} can play again or pick another game` : `Need ${m.min} people to play again`;
    if (bye.textContent !== text) put(bye, text);
    if (idle.again) idle.again.disabled = !now.ready;
  };
  ctx.after(T.end, () => {
    idle.again = h('button.tv-btn.tv-go', { type: 'button', 'data-first': '', onclick: () => ctx.cmd('start') }, 'Play again');
    put(idle, h('div.plate', bye), idle.again, h('button.tv-btn', { type: 'button', onclick: () => ctx.cmd('lobby') }, 'Pick another'));
    idle.classList.add('on');
    update({ room: ctx.room });
  });
  ctx.on('hop', (d) => { const el = people[d.id]; if (el && el.classList.contains('on')) { ctx.sfx('boing'); again(el.querySelector('.av'), 'hopping'); } });
  return update;
};

export const scenes = { lobby, intro, results };

// ---------- the drawer is shut: paused, reconnecting, closed ----------
/** Full-screen drawer front with a label plate. buttons: [[label, fn, main?]] */
export function frontScreen(head, text, buttons = [], extra) {
  const t = h('h1', head);
  const el = h('div.overlay.shut', h('div.shut-grain', { html: `<svg viewBox="0 0 960 540" width="100%" height="100%"><rect x="26" y="26" width="908" height="488" rx="14" fill="none" stroke="${INK}" stroke-width="5"/><g fill="#FFC98A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M0 0H118L109 9 92 6 80 15 61 8 44 12 30 7 18 34 9 30 12 60 0 66Z"/><path d="M960 540H810L822 531 846 534 858 524 884 530 903 527 918 516 934 519 941 492 951 495 960 470Z"/><path d="M700 0H772L762 8 748 5 737 12 722 6Z"/></g></svg>` }),
    h('div.shut-plate', h('i.screw'), h('i.screw'), h('i.screw'), h('i.screw'), h('div.shut-card', t)),
    extra || h('div.shut-pull', { html: `<svg viewBox="0 0 300 96" width="100%" height="100%"><path d="M12 12H288V24C288 66 236 90 150 90S12 66 12 24Z" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M12 28H288" stroke="${INK}" stroke-width="5"/><circle cx="36" cy="20" r="0" /></svg>` }),
    text ? h('p.shut-text', text) : null,
    buttons.length ? h('div.shut-btns', buttons.map((b) => h('button.tv-btn', { type: 'button', class: b[2] ? 'tv-go' : '', 'data-first': b[2] ? '' : null, onclick: b[1] }, b[0]))) : null);
  fit(t, 9, 4);
  return el;
}
export function pauseScreen(ctx) {
  const { room } = ctx, vip = nameOf(room, room.vip);
  return frontScreen('Paused', vip ? `${vip} has the menu on their phone.` : 'The game waits right here.', [
    ['Keep playing', () => ctx.cmd('resume'), true],
    ['Skip this part', () => { ctx.cmd('resume'); ctx.cmd('skip'); }],
    ['Back to the lobby', () => ctx.cmd('lobby')],
  ]);
}

// ---------- TV remote ----------
/** Arrow keys move between the buttons on screen. roots: elements to search, first one that has buttons wins. Returns true if it used the key. */
export function remote(e, roots) {
  const dir = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] }[e.keyCode];
  const enter = e.keyCode === 13;
  if (!dir && !enter) return false;
  let all = [];
  for (let i = 0; i < roots.length && !all.length; i++) all = [].filter.call(roots[i].querySelectorAll('button'), (b) => !b.disabled && b.offsetWidth);
  if (!all.length) return false;
  document.body.classList.add('keys');
  const cur = document.activeElement;
  if (all.indexOf(cur) < 0) { (all.filter((b) => b.hasAttribute('data-first'))[0] || all[0]).focus(); e.preventDefault(); return true; }
  if (enter) return true; // the browser clicks the button
  const c = mid(cur);
  let best = null, score = 1e9;
  all.forEach((b) => {
    if (b === cur) return;
    const p = mid(b), x = p[0] - c[0], y = p[1] - c[1];
    const along = x * dir[0] + y * dir[1], side = Math.abs(x * dir[1]) + Math.abs(y * dir[0]);
    if (along < 6 || side > along * 6 + 40) return;
    const s = along + side * 2.2;
    if (s < score) { score = s; best = b; }
  });
  if (best) best.focus();
  e.preventDefault();
  return true;
}
function mid(b) { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
