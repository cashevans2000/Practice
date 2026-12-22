// node test/join.mjs [--port 4330]
// Real taps on 3 real phone pages and a real TV page: everything between opening the page and playing again.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { rm, unlink } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, startServer, wait } from './lib.mjs';
import { buildAll } from '../build.mjs';
import { lock } from './lock.mjs';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const i = process.argv.indexOf('--port'), PORT = i > 0 ? Number(process.argv[i + 1]) : 4330;
const GAME = 'read-the-room', dist = 'dist-join-' + PORT, pic = `/tmp/join-qr-${PORT}.png`;
let srv, browser, failed = 0;
const errors = [];
const unlock = await lock(async () => { await browser?.close().catch(() => {}); srv?.stop(); await rm(path.join(ROOT, dist), { recursive: true, force: true }); await unlink(pic).catch(() => {}); });
const ok = (name, yes, more = '') => { if (!yes) failed++; console.log(`  ${yes ? 'ok  ' : 'FAIL'} ${name}${yes ? '' : ' ' + more}`); };
const till = async (f, what, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await Promise.resolve().then(f).catch(() => null); if (v) return v; await wait(50); } throw new Error('waited too long for: ' + what); };
try {
  await buildAll({ out: dist, only: GAME });
  srv = await startServer({ port: PORT, only: GAME, dist, scale: 1 });
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--no-proxy-server'] });
  const page = async (o) => { const p = await (await browser.newContext(o)).newPage(); p.on('pageerror', (e) => errors.push(e.message)); p.setDefaultTimeout(9000); return p; };
  const phone = (w = 375, h = 667) => page({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const st = (p) => p.evaluate(() => window.__jd.state);
  const text = (p, sel) => p.locator(sel).first().innerText();
  const stage = (p, s) => till(async () => (await st(p)).room.stage === s, 'stage ' + s);

  const tv = await page({ viewport: { width: 1280, height: 720 } });
  await tv.goto(`http://127.0.0.1:${PORT}/tv`);
  const code = (await till(() => st(tv), 'the TV')).room.code;
  await wait(1200); await tv.screenshot({ path: pic });
  const link = execFileSync('python3', ['-c', 'import cv2,sys;print(cv2.QRCodeDetector().detectAndDecode(cv2.imread(sys.argv[1]))[0])', pic]).toString().trim();
  ok('QR code on the TV leads to this room', link.endsWith(':' + PORT + '/' + code), link);

  // 1. Join through the QR link: only the name is asked.
  const a = await phone();
  await a.goto(link);
  await a.waitForSelector('#name');
  ok('QR link asks only for a name', !(await a.locator('#code').count()));
  await a.tap('#join'); ok('empty name is explained at the name box', /name/i.test(await text(a, '#name-err')));
  await a.fill('#name', 'Cash'); await a.tap('#join');
  await till(() => st(a), 'phone A in the room');
  ok('first one in is the VIP', (await st(a)).me.vip);
  ok('start is off and says why', await a.locator('#start').isDisabled() && /Need 2 more people/.test(await text(a, '#start')));

  // 2. Wrong code, then a name that is taken.
  const b = await phone(320, 568);
  await b.goto(`http://127.0.0.1:${PORT}/`);
  const bad = code === 'ZZZZ' ? 'XXXX' : 'ZZZZ';
  await b.tap('#code'); await b.keyboard.type(bad.toLowerCase());
  ok('code box types capitals', (await b.inputValue('#code')) === bad);
  await b.fill('#name', 'cash'); await b.tap('#join');
  ok('wrong code is explained at the code box', /No room/.test(await till(() => text(b, '#code-err'), 'code error')));
  await b.fill('#code', code); await b.tap('#join');
  ok('taken name is explained at the name box', /already took/.test(await till(() => text(b, '#name-err'), 'name error')) && !(await text(b, '#code-err')));
  ok('the join button stays on a 320x568 screen', await b.evaluate(() => { const r = document.getElementById('join').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
  await b.fill('#name', 'Maximiliano'); await b.tap('#join');
  await till(() => st(b), 'phone B in the room');
  const c = await phone(); await c.goto(link); await c.fill('#name', 'Jo'); await c.tap('#join'); await till(() => st(c), 'phone C in the room');

  // 3. Characters.
  const me = async (p) => { const s = await st(p); return s.room.players.find((x) => x.id === s.me.id); };
  const mine = (await me(b)).avatar, want = await b.locator('.lo-face:not([disabled]):not(.is-on)').first().getAttribute('data-id');
  await b.tap(`.lo-face[data-id="${want}"]`);
  await till(async () => (await me(b)).avatar === want, 'new face');
  ok('character changes', mine !== want);
  await till(() => c.locator(`.lo-face[data-id="${want}"]`).isDisabled(), 'taken on C'); ok('and is blocked on the other phones', true);
  ok('others wait for the VIP by name', /Waiting for Cash/.test(await text(c, '.lo-wait')));

  // 4. VIP starts.
  await a.tap('.lo-game[data-id="' + GAME + '"]'); await a.tap('#start');
  await stage(tv, 'intro'); await a.tap('#skip-intro'); await stage(tv, 'game'); ok('VIP starts a game and skips the rules', true);

  // 5. Refresh a phone and the TV in the middle of the game.
  const idB = (await st(b)).me.id;
  await b.reload(); const again = await till(() => st(b), 'B again');
  ok('refreshed phone is the same player, in the game', again.me.id === idB && !!again.game && !again.game.crowd);
  ok('refreshed phone shows the question', (await b.locator('.scene .btn').count()) > 0);
  await tv.reload(); const back = await till(() => st(tv), 'TV again');
  ok('refreshed TV is in the same room and game', back.room.code === code && back.room.stage === 'game');
  await till(async () => !(await st(tv)).room.paused, 'resume'); ok('the game goes on by itself', true);

  // 6. Menu: pause, resume, stop with a confirm.
  await a.tap('#menu'); await a.tap('#pause'); await till(async () => (await st(tv)).room.paused, 'pause');
  ok('everybody sees the pause', /Paused/.test(await text(tv, '.overlay h1')) && /Paused/.test(await text(c, '.cover h2')));
  await a.tap('#resume'); await till(async () => !(await st(tv)).room.paused, 'resume');
  ok('guests cannot stop the game', await (async () => { await c.tap('#menu'); const n = await c.locator('#tolobby').count(); await c.tap('.sheet-body .btn-quiet'); return n === 0; })());
  // Play it to the end by skipping, with the menu each time.
  for (let k = 0; k < 40 && (await st(tv)).room.stage === 'game'; k++) { await a.evaluate(() => window.__jd.send({ t: 'cmd', a: 'skip' })); await wait(120); }
  await stage(a, 'results'); await a.waitForSelector('#again', { timeout: 20000 });
  await a.tap('#again'); await stage(tv, 'intro'); ok('play again works from the results', true);
  await a.tap('#menu'); await a.tap('#tolobby'); ok('stopping a game asks first', (await st(tv)).room.stage === 'intro'); await a.tap('#sure'); await stage(tv, 'lobby');

  // 7. Kick with a confirm.
  await a.tap(`.lo-kick[data-id="${idB}"]`); await wait(200); ok('kick asks first', (await st(tv)).room.players.length === 3);
  await a.tap('#sure'); await b.waitForSelector('.notice');
  ok('kicked phone is told', /taken out/.test(await text(b, '.notice h2')) && (await till(async () => (await st(tv)).room.players.length === 2, 'two left')));
  await b.tap('.notice .btn-main'); await b.waitForSelector('#name'); ok('its name is still filled in', (await b.inputValue('#name')) === 'Maximiliano');
  await b.tap('#join'); await till(async () => (await st(tv)).room.players.length === 3, 'B back'); ok('and can come back', true);

  // 8. Leave: the VIP goes, the next person takes over.
  await a.tap('#menu'); await a.tap('#leave'); await a.tap('#sure'); await a.waitForSelector('.notice');
  ok('leaving says goodbye', /You left/.test(await text(a, '.notice h2')));
  await till(async () => (await st(c)).me.vip, 'new VIP'); ok('the next person becomes the VIP', await c.locator('#start').isVisible());

  // 9. TV remote.
  await a.tap('.notice .btn-main'); await a.tap('#join'); await till(async () => (await st(tv)).room.ready, 'three again');
  await tv.keyboard.press('ArrowRight'); await tv.keyboard.press('Enter'); await tv.keyboard.press('Enter');
  await stage(tv, 'intro'); ok('the TV remote alone can start a game', true);
  ok('no script errors', !errors.length, errors.join(' | '));
  const e = srv.errors(); ok('no server errors', !e, e.slice(0, 600));
} catch (e) { failed++; console.log('  FAIL ' + e.message.split('\n').slice(0, 3).join(' ')); if (errors.length) console.log(errors.join('\n')); } finally { await unlock(); }
console.log(failed ? `\n${failed} FAILED` : '\nAll good.');
process.exit(failed ? 1 : 0);
