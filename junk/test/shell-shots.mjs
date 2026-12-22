// node test/shell-shots.mjs [--port 4320] [--only lobby,results] [--out shots/shell]
// Photographs everything around the games (lobby, intro, results, pause, errors...) with a real server and real pages.
// States with 10 players use robot phones. Also decodes the QR code from the picture and lists text that runs off the screen.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT, startServer, botPhone, wait } from './lib.mjs';
import { buildAll } from '../build.mjs';
import { lock } from './lock.mjs';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('port', 4320)), only = arg('only', ''), out = path.resolve(ROOT, arg('out', 'shots/shell'));
const want = (k) => !only || only.split(',').includes(k);
const NAMES = ['Cash', 'Maximiliano', 'Jo', 'Big Steve', 'WWWWWWWWWWWW', 'Priya', 'Ty', 'Grandma Lou', 'Beckett', 'Zo'];
const done = (d) => ['server.js', 'tv.js', 'phone.js', 'bot.js'].every((f) => existsSync(path.join(ROOT, 'games', d, f)));
const GAMES = arg('games', readdirSync(path.join(ROOT, 'games')).filter(done).join(','));
const dist = 'dist-shell-' + PORT, problems = new Set();
let srv, browser;
const unlock = await lock(async () => { await browser?.close().catch(() => {}); srv?.stop(); await rm(path.join(ROOT, dist), { recursive: true, force: true }); });

try {
  await buildAll({ out: dist, only: GAMES });
  if (!only) await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--no-proxy-server'] });
  const URL_ = `http://127.0.0.1:${PORT}`;
  const start = async (scale = 1) => { srv?.stop(); await wait(150); srv = await startServer({ port: PORT, scale, only: GAMES, dist }); };
  const watch = (p, who) => { p.on('pageerror', (e) => problems.add(`${who}: ${e.message}`)); p.on('console', (m) => { if (/error|warning/.test(m.type()) && !/WebSocket|ERR_/.test(m.text())) problems.add(`${who} console: ${m.text()}`); }); return p; };
  const ctx = (o) => browser.newContext(o);
  const newTv = async (o = {}) => watch(await (await ctx({ viewport: { width: 1280, height: 720 }, ...o })).newPage(), 'tv');
  const newPhone = async (w = 375, h = 667, o = {}) => watch(await (await ctx({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, ...o })).newPage(), 'phone');
  const st = (p) => p.evaluate(() => window.__jd.state);
  const till = async (f, what) => { for (let i = 0; i < 150; i++) { const v = await Promise.resolve().then(f).catch(() => null); if (v) return v; await wait(60); } throw new Error('waited too long for ' + what); };
  const shot = async (p, name, full) => {
    const tv = name.startsWith('tv');
    await p.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 85, fullPage: !!full });
    const bad = await p.evaluate((isTv) => { const W = innerWidth, H = innerHeight, r = []; document.querySelectorAll('#app *').forEach((e) => { if (e.closest('svg') || ![].some.call(e.childNodes, (c) => c.nodeType === 3 && c.textContent.trim())) return; const b = e.getBoundingClientRect(); if (!b.width || getComputedStyle(e).opacity === '0') return; if (b.right > W + 2 || b.left < -2 || (isTv && (b.bottom > H + 2 || b.top < -2))) r.push(e.className + ' "' + e.textContent.slice(0, 24) + '" off screen'); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow === 'hidden') r.push(e.className + ' "' + e.textContent.slice(0, 24) + '" cut off'); }); return r.slice(0, 4); }, tv);
    bad.forEach((b) => problems.add(`${name}: ${b}`));
  };
  const openTv = async (o) => { const tv = await newTv(o); await tv.goto(URL_ + '/tv'); const s = await till(() => st(tv), 'tv'); return { tv, code: s.room.code }; };
  const joinPhone = async (code, name, w, h, o) => { const p = await newPhone(w, h, o); await p.goto(`${URL_}/${code}`); await p.fill('#name', name); await p.tap('#join'); await till(() => st(p), 'phone in room'); return p; };
  const idle = () => null;
  const bots = (code, from, to) => { const l = []; for (let i = from; i < to; i++) l.push(botPhone(PORT, code, NAMES[i], idle, { silent: true })); return l; };
  const bye = async (...ps) => { for (const p of ps) await p.context().close(); };
  const section = async (name, f) => { if (!want(name)) return; try { await f(); console.log('  ' + name); } catch (e) { problems.add(`${name} failed: ${e.message.split('\n')[0]}`); } };

  await start();
  await section('join', async () => {
    const { tv, code } = await openTv();
    for (const [w, h] of [[375, 667], [320, 568]]) {
      const p = await newPhone(w, h);
      await p.goto(URL_ + '/'); await wait(500); await shot(p, `phone-join-empty-${w}`);
      await p.fill('#code', 'ZZZZ'); await p.fill('#name', 'Cash'); await p.tap('#join'); await wait(400); await shot(p, `phone-join-badcode-${w}`);
      await p.goto(`${URL_}/${code}`); await wait(400); await shot(p, `phone-join-qr-${w}`);
      await p.focus('#name'); await p.setViewportSize({ width: w, height: h - 260 }); await wait(800); await shot(p, `phone-join-keyboard-${w}`);
      await bye(p);
    }
    const land = await newPhone(667, 375); await land.goto(`${URL_}/${code}`); await wait(400); await shot(land, 'phone-join-landscape'); await bye(land);
    const wide = watch(await (await ctx({ viewport: { width: 1280, height: 800 } })).newPage(), 'computer'); await wide.goto(URL_ + '/'); await wait(500); await shot(wide, 'wide-choice'); await bye(wide, tv);
  });
  await section('lobby', async () => {
    const { tv, code } = await openTv();
    await wait(1800); await shot(tv, 'tv-lobby-0');
    try { console.log('  QR says ' + execFileSync('python3', ['-c', 'import cv2,sys\nim=cv2.imread(sys.argv[1])\nt=cv2.QRCodeDetector().detectAndDecode(im)[0]\nprint(t)', path.join(out, 'tv-lobby-0.jpg')]).toString().trim()); } catch (e) { problems.add('QR check: ' + e.message); }
    const vip = await joinPhone(code, NAMES[0]);
    await wait(420); await shot(tv, 'tv-lobby-1-falling'); await wait(1200); await shot(tv, 'tv-lobby-1'); await shot(vip, 'phone-lobby-vip-alone');
    const p2 = await joinPhone(code, NAMES[1], 375, 667); await wait(300); await shot(p2, 'phone-lobby-guest');
    let b = bots(code, 2, 5); await wait(1600); await shot(tv, 'tv-lobby-5');
    b = b.concat(bots(code, 5, 10)); await wait(600);
    const aud = await joinPhone(code, 'Latecomer'); await wait(1600);
    await shot(tv, 'tv-lobby-10'); await shot(aud, 'phone-lobby-audience'); await shot(vip, 'phone-lobby-vip'); await shot(vip, 'phone-lobby-vip-full', true); await shot(p2, 'phone-lobby-guest-full', true);
    await tv.keyboard.press('ArrowLeft'); await wait(400); await shot(tv, 'tv-lobby-remote');
    await vip.tap('.lo-kick'); await wait(400); await shot(vip, 'phone-kick'); await vip.tap('.sheet-body .btn:last-child');
    const small = await newPhone(320, 568); await small.context().addInitScript(([c, t]) => localStorage.setItem('jd_me', JSON.stringify({ code: c, token: t, name: 'x' })), [code, b[0].you.token]);
    await small.goto(`${URL_}/${code}`); await till(() => st(small), 'small'); await wait(300); await shot(small, 'phone-lobby-guest-320'); await bye(small);
    b.forEach((x) => x.close()); await wait(700); await shot(tv, 'tv-lobby-asleep');
    await tv.reload(); await till(() => st(tv), 'tv again'); if ((await st(tv)).room.code !== code) problems.add('TV refresh changed the room'); await bye(tv); await wait(300); await shot(vip, 'phone-lobby-no-tv');
    await bye(vip, p2, aud);
  });
  await section('intro', async () => {
    const { tv, code } = await openTv();
    const vip = await joinPhone(code, NAMES[0]); const b = bots(code, 1, 5); await wait(500);
    const cat = GAMES.split(',').length;
    for (let i = 0; i < cat; i++) {
      await vip.evaluate((n) => { const l = document.querySelectorAll('.lo-game'); l[n].click(); }, i); await wait(200);
      await vip.tap('#start'); await wait(1300);
      if (i === 0) { await shot(tv, 'tv-intro-title'); await shot(vip, 'phone-intro'); }
      await wait(6300 - (i ? 0 : 200)); if (i === 0) await shot(tv, 'tv-intro-two-rules');
      await wait(4000); await shot(tv, 'tv-intro-rules-' + i);
      if (i === 0) { await wait(2700); await shot(tv, 'tv-intro-count'); }
      await vip.tap('#menu'); await wait(300); if (i === 0) await shot(vip, 'phone-menu-vip');
      await vip.tap('#tolobby'); await wait(200); if (i === 0) await shot(vip, 'phone-menu-sure'); await vip.tap('#sure'); await wait(400);
    }
    b.forEach((x) => x.close()); await bye(vip, tv);
  });
  await section('pause', async () => {
    const { tv, code } = await openTv();
    const vip = await joinPhone(code, NAMES[0]), guest = await joinPhone(code, NAMES[1]); const b = bots(code, 2, 5); await wait(300);
    await vip.evaluate(() => { const l = [...document.querySelectorAll('.lo-game')]; (l.find((x) => x.dataset.id === 'read-the-room') || l[0]).click(); }); await wait(200);
    await vip.tap('#start'); await wait(600); await vip.tap('#skip-intro'); await wait(900); await shot(vip, 'phone-game');
    await guest.tap('#menu'); await wait(300); await shot(guest, 'phone-menu-guest'); await guest.tap('.sheet-body .btn-quiet');
    const late = await joinPhone(code, 'Late Larry'); await wait(300); await shot(late, 'phone-audience');
    await vip.tap('#menu'); await vip.tap('#pause'); await wait(700); await shot(tv, 'tv-paused'); await shot(vip, 'phone-paused-vip'); await shot(guest, 'phone-paused-guest');
    await vip.tap('#resume'); await wait(300);
    const tv2 = await newTv(); // same room in a fresh browser is not possible, so just drop the TV
    await tv.context().setOffline(true); await tv.evaluate(() => 0); await bye(tv2);
    await guest.context().setOffline(true);
    await tv.goto('about:blank').catch(() => {}); await wait(500); await shot(vip, 'phone-tv-lost');
    await guest.context().setOffline(false);
    const token = await guest.evaluate(() => localStorage.getItem('jd_me'));
    const twin = await newPhone(); await twin.addInitScript((t) => localStorage.setItem('jd_me', t), token); await twin.goto(`${URL_}/${code}`); await till(() => st(twin), 'twin'); await wait(300); await shot(guest, 'phone-elsewhere');
    await vip.evaluate(() => window.__jd.send({ t: 'cmd', a: 'kick', d: { id: window.__jd.state.room.players[1].id } })); await wait(400); await shot(twin, 'phone-kicked');
    b.forEach((x) => x.close()); await bye(vip, guest, late, twin, tv);
  });
  await section('offline', async () => {
    const { tv, code } = await openTv(); const p = await joinPhone(code, NAMES[0]); await wait(300);
    srv.stop(); await wait(1500); await shot(tv, 'tv-reconnecting'); await shot(p, 'phone-reconnecting');
    await start(); await wait(4500); await shot(p, 'phone-room-closed'); await till(() => st(tv).then((s) => s.room.code !== code), 'new room'); await shot(tv, 'tv-new-room'); await bye(tv, p);
  });
  await section('results', async () => {
    // Real pages, made-up scores: the server message is replaced on the way in.
    const cases = { 3: [[4200, 3100, 900]], 5: [[8450, 7300, 7300, 2100, 400]], 10: [[12400, 11800, 9000, 8800, 7700, 6100, 5200, 3300, 1200, 0]], tie: [[5000, 5000, 3000, 3000, 100]], flat: [[0, 0, 0, 0]] };
    const awards = [['Mind reader', 'Nailed it 6 times'], ['Slowest thumbs in the west', 'Answered with one second left, every single time'], ['Bold liar', 'Fooled 9 people'], ['Participation sock', 'It is still warm']];
    for (const [k, [scores]] of Object.entries(cases)) {
      const rows = scores.map((score, i) => ({ id: 'p' + (i + 1), score, gain: 0 })); rows.forEach((r, i) => { r.rank = i && rows[i - 1].score === r.score ? rows[i - 1].rank : i + 1; });
      const n = k === '3' ? 1 : k === 'flat' ? 0 : k === '10' ? 4 : 3;
      const res = { board: rows, awards: awards.slice(0, n).map((a, i) => ({ id: rows[(i * 2 + (k === '10' ? 1 : 0)) % rows.length].id, title: a[0], note: a[1] })) };
      const fake = (r) => { const W = window.WebSocket; window.WebSocket = function (u) { const ws = new W(u); let cb; Object.defineProperty(ws, 'onmessage', { set(f) { cb = f; } }); ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.t === 's' && window.__fake) { m.room.stage = 'results'; m.room.results = r; m.game = null; m.room.players.forEach((p, i) => { p.wins = i === 0 ? 2 : i === 3 ? 1 : 0; }); } cb({ data: JSON.stringify(m) }); }); return ws; }; };
      const tv = await newTv(); await tv.addInitScript(fake, res); await tv.goto(URL_ + '/tv'); const code = (await till(() => st(tv), 'tv')).room.code;
      const ph = []; for (const who of [0, 1]) { const p = await newPhone(); await p.addInitScript(fake, res); await p.goto(`${URL_}/${code}`); await p.fill('#name', NAMES[who]); await p.tap('#join'); await till(() => st(p), 'in'); ph.push(p); }
      const b = bots(code, 2, rows.length); await wait(700);
      const vipSet = (key) => ph[0].evaluate((x) => window.__jd.send({ t: 'cmd', a: 'set', d: { narrator: x } }), key);
      for (const p of [tv, ...ph]) await p.evaluate(() => { window.__fake = true; }); await vipSet(false);
      if (k === '10') { await wait(4700); await shot(tv, 'tv-results-10-early'); await wait(3200); await shot(tv, 'tv-results-10-tense'); await wait(2300); await shot(tv, 'tv-results-10-win'); await wait(8500); } else if (k === '5') { await wait(1800); await shot(ph[0], 'phone-results-wait'); await wait(14500); } else await wait(k === 'flat' ? 4000 : 14500);
      await shot(tv, 'tv-results-' + k); await shot(ph[0], `phone-results-${k}-vip`); if (k !== 'flat') await shot(ph[1], `phone-results-${k}-second`);
      b.forEach((x) => x.close()); await bye(tv, ...ph);
    }
  });
  await section('calm', async () => {
    const { tv, code } = await openTv({ reducedMotion: 'reduce' }); const b = bots(code, 0, 5); await wait(1200); await shot(tv, 'tv-lobby-reduced-motion'); b.forEach((x) => x.close()); await bye(tv);
  });
  const e = srv.errors(); if (e) problems.add('server: ' + e.slice(0, 800));
} catch (e) { problems.add('stopped: ' + e.stack); } finally { await unlock(); }
console.log(`pictures in ${path.relative(ROOT, out)}`);
console.log(problems.size ? 'PROBLEMS:\n' + [...problems].join('\n') : 'No problems found.');
process.exit(problems.size ? 1 : 0);
