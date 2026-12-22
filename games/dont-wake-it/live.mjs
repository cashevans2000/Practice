// node games/dont-wake-it/live.mjs [sensor|thumb] : a real phone page played by a script, in near real time, with pictures. Also checks the sensor sums.
import { spawn } from 'node:child_process'; import { mkdir, rm } from 'node:fs/promises'; import { openSync, closeSync, unlinkSync, statSync } from 'node:fs';
import { launch } from '../../test/browser.mjs'; import { buildAll } from '../../build.mjs';
const mode = process.argv[2] || 'sensor', N = Number(process.argv[3] || 4), PORT = '4130', dist = 'dist-4130', LOCK = '/tmp/riot-browser.lock', wait = (ms) => new Promise((r) => setTimeout(r, ms)), dir = 'shots/dont-wake-it-' + mode;
await buildAll({ out: dist, only: 'dont-wake-it' });
for (;;) { try { closeSync(openSync(LOCK, 'wx')); break; } catch { try { if (Date.now() - statSync(LOCK).mtimeMs > 400000) unlinkSync(LOCK); } catch { /* gone */ } await wait(500); } }
const srv = spawn('node', ['server/index.js'], { env: { ...process.env, PORT, DIST: dist } }); srv.stderr.on('data', (d) => process.stdout.write(d));
process.on('exit', () => { srv.kill(); try { unlinkSync(LOCK); } catch { /* gone */ } }); await wait(900); await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
const b = await launch(), base = 'http://127.0.0.1:' + PORT, tv = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), ph = await (await b.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true })).newPage();
[tv, ph].forEach((p, i) => { p.on('pageerror', (e) => console.log(i ? 'PHONE' : 'TV', 'CRASH', e.stack)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) console.log(i ? 'phone' : 'tv', m.text()); }); });
if (mode === 'sensor') await ph.addInitScript(() => { window.__amp = 0.4; setInterval(() => { const a = window.__amp, r = () => (Math.random() - 0.5) * 2, l = a * (0.75 + Math.random() * 0.5), v = [r(), r(), r()], n = Math.hypot(...v) || 1, x = v.map((q) => q / n * l); window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: x[0], y: x[1], z: x[2] }, accelerationIncludingGravity: { x: x[0], y: x[1] + 6, z: x[2] + 7.7 }, interval: 16 })); }, 16); });
await tv.goto(`${base}/tv?manual=1&bots=${N - 1}`); await tv.waitForFunction(() => window.__riot && window.__riot.room); await tv.mouse.click(600, 300);
await ph.goto(base + '/' + await tv.evaluate(() => window.__riot.room.code)); await ph.fill('#name', 'Cash'); await ph.tap('#join'); await tv.waitForFunction((k) => window.__riot.everyone().length === k, N);
await tv.evaluate(() => window.__riot.choose('dont-wake-it')); await ph.waitForSelector('#ready'); await ph.tap('#ready'); await wait(1900); await tv.evaluate(() => { for (let i = 0; i < 6; i++) window.__riot.step(0.2); });
const cdp = await ph.context().newCDPSession(ph); let k = 0, t = 0, down = false, log = '', lastSt = '', shotAt = -9;
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
const look = () => ph.evaluate(() => { const r = document.querySelector('.dwp-ring'), q = r && !r.classList.contains('hide') ? r.getBoundingClientRect() : null, w = document.querySelector('.dwp-word'), f = document.querySelector('.dwp-foot'); return { x: q && q.left + 52, y: q && q.top + 52, word: w && w.textContent, foot: f && f.textContent, hold: !!document.querySelector('.dwp-two'), pill: (document.querySelector('.dwp-pill') || {}).textContent }; });
const shot = async (n) => { const f = `${dir}/${String(k++).padStart(3, '0')}-${n}`; await tv.screenshot({ path: f + '-tv.jpg', type: 'jpeg', quality: 80 }); await ph.screenshot({ path: f + '-phone.jpg', type: 'jpeg', quality: 80 }); };
const trail = []; let rocked = false, cur = '', since = 0, heat = 0, poke = 0; const NAMES = { Bedtime: 1, 'Hook elbows': 2, 'New partners': 2, Sabotage: 3, 'The Alarm': 4 }; const T0 = Date.now();
while (Date.now() - T0 < 480000) {
  const at = Date.now(), L = await look(), round = await tv.evaluate(() => (document.querySelector('.dwi-btext') || {}).textContent);
  if (await tv.evaluate(() => window.__riot.mode) !== 'play') break;
  if (NAMES[round] && round !== cur) { cur = round; since = 0; } if (L.pill && !/Relax|Hook|Stand|secret mission\./.test(L.foot)) since += 0.12;
  const oops = NAMES[cur] === 2 && since > 1.6 && since < 3 && !rocked || NAMES[cur] === 1 && since > 6 && since < 9;
  if (NAMES[cur] === 3 && since > 1.5 && t - poke > 5) { poke = t; await tv.evaluate(() => { const G = window.__riot.live, bots = G.players.filter((p) => p.bot), q = bots[(window.__q = (window.__q || 0) + 1) % bots.length]; for (let e = 0; e < 40; e++) G.game.input(q.id, { woke: 1, e }); }); }
  if (/That was me/.test(L.foot)) { await shot('claim'); await ph.locator('.dwp-me').tap().catch(() => {}); down = false; }
  if (/^(Rock it|Slower|It likes|Almost)/.test(L.word) ) rocked = true; else if (!oops && NAMES[cur] !== 2) rocked = false;
  if (mode === 'sensor') { const lim = { Creep: 0.8, Walk: 1.6, 'Move it': 2.6, Freeze: 0.4 }[L.pill] || 0.8; let a = /Rock it|Slower|likes|Almost/.test(L.word) ? 1.7 : /Hold still/.test(L.foot) ? 0.4 : lim; if (oops) a = 9; await ph.evaluate((v) => { window.__amp = v; }, a); }
  else if (oops && !/Rock it|Slower|likes|Almost/.test(L.word)) { if (down) { await touch('touchEnd'); down = false; } }
  else if (L.x) { const rock = /Rock it|Slower|likes|Almost/.test(L.word), p = trail.length > 1 ? trail.shift() : L, x = rock ? 187 + 70 * Math.sin(t * 2) : p.x + (Math.random() - 0.5) * 36; trail.push({ x: L.x, y: L.y }); await touch(down ? 'touchMove' : 'touchStart', x, p.y + (Math.random() - 0.5) * 36); down = true; if (oops && !rock) { await touch('touchEnd'); down = false; } } else if (down) { await touch('touchEnd'); down = false; }
  const st = L.word + '/' + L.foot.slice(0, 26); if (st !== lastSt) { console.log(t.toFixed(1), '|', round, '|', L.pill, '|', st); }
  if ((st.split('/')[1] !== lastSt.split('/')[1] || t - shotAt > 9) && t - shotAt > 1.2) { shotAt = t; if (L.hold && mode === 'sensor') { const bx = await ph.locator('.dwp-foot .btn').boundingBox(); if (bx) { await touch('touchStart', bx.x + 60, bx.y + 20); await wait(60); await shot('mission'); await touch('touchEnd'); } } else await shot(String(Math.round(t))); } lastSt = st;
  const real = Math.min(0.5, (Date.now() - at) / 1000 + 0.05); await wait(50); await tv.evaluate((s) => { for (let i = 0; i < 5; i++) window.__riot.step(s / 5); }, real); t += real;
}
await tv.evaluate(() => { for (let i = 0; i < 30; i++) window.__riot.step(0.25); }); await wait(700); await shot('end'); console.log('game took', t.toFixed(0), 's');
await b.close(); srv.kill(); await rm(dist, { recursive: true, force: true }); await new Promise((r) => spawn('python3', ['test/sheet.py', dir], { stdio: 'inherit' }).on('exit', r)); process.exit(0);
