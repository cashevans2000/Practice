// node test/shots.mjs <gameId> [--players 5] [--scale 2] [--port 4200] [--at 1200,5000] [--out shots/<id>] [--audience]
// Plays one game with a real TV page and a real phone page and saves a picture of every phase.
// Files: 03-reveal-1200-tv.jpg, 03-reveal-phone.jpg. Also prints browser console errors and text overflow.
import { createRequire } from 'node:module';
import { mkdir, rm, open, unlink, stat } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, startServer, botPhone, until, wait, rnd } from './lib.mjs';
import { buildAll } from '../build.mjs';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const id = process.argv[2];
const PORT = Number(arg('port', 4200)), SCALE = Number(arg('scale', 2)), N = Number(arg('players', 5));
const AT = arg('at', '1200,5000').split(',').map(Number);
const out = path.resolve(ROOT, arg('out', 'shots/' + id));
const NAMES = ['Cash', 'Maximiliano', 'Jo', 'Big Steve', 'WWWWWWWWWWWW', 'Priya', 'Ty', 'Grandma Lou', 'Beckett', 'Zo'];

// One browser run at a time: the machine is small.
const LOCK = '/tmp/junk-shots.lock';
for (;;) { try { await (await open(LOCK, 'wx')).close(); break; } catch { try { if (Date.now() - (await stat(LOCK)).mtimeMs > 8 * 60e3) await unlink(LOCK); } catch { /* gone */ } await wait(500); } }
let srv, browser;
const cleanup = async () => { try { await browser?.close(); } catch { /* */ } srv?.stop(); await unlink(LOCK).catch(() => {}); };
process.on('SIGINT', async () => { await cleanup(); process.exit(1); });
process.on('SIGTERM', async () => { await cleanup(); process.exit(1); });
const problems = new Set();
try {
  const dist = 'dist-shots-' + PORT;
  await buildAll({ out: dist, only: id });
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  srv = await startServer({ port: PORT, scale: SCALE, only: id, dist });
  const bot = await import(path.join(ROOT, 'games', id, 'bot.js'));
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--no-proxy-server'] });
  const watch = (page, who) => { page.on('pageerror', (e) => problems.add(`${who} error: ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.add(`${who} console: ${m.text()}`); }); };
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  watch(tv, 'tv');
  const shot = (page, name) => page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 80 }).catch(() => {});
  await tv.goto(`http://127.0.0.1:${PORT}/tv`);
  const code = await until2(() => tv.evaluate(() => window.__jd.state && window.__jd.state.room.code));
  const phone = await (await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage();
  watch(phone, 'phone');
  await phone.goto(`http://127.0.0.1:${PORT}/${code}`);
  await phone.waitForSelector('#name');
  await shot(phone, '00-join-phone');
  await phone.fill('#name', NAMES[0]);
  await phone.click('#join');
  await until2(() => phone.evaluate(() => window.__jd.state && window.__jd.state.me));
  const bots = [];
  for (let i = 1; i < N; i++) { bots.push(botPhone(PORT, code, NAMES[i], bot.default, { delay: [1500, 3500] })); await wait(80); }
  await wait(900);
  await shot(tv, '00-lobby-tv'); await shot(phone, '00-lobby-phone');
  await phone.evaluate(() => window.__jd.send({ t: 'cmd', a: 'start' }));
  await wait(1200);
  await shot(tv, '00-intro-tv'); await shot(phone, '00-intro-phone');
  await phone.evaluate(() => window.__jd.send({ t: 'cmd', a: 'skip' }));
  const seen = {};
  let n = 0, last = '', t0 = Date.now(), pend = [], acted = '';
  for (;;) {
    const s = await tv.evaluate(() => { const x = window.__jd.state; return { stage: x.room.stage, key: x.game && x.game.key, phase: x.game && x.game.phase }; });
    if (s.stage === 'results' || s.stage === 'lobby') { await wait(1500); await shot(tv, '99-results-early-tv'); await wait(16000); await shot(tv, '99-results-tv'); await shot(phone, '99-results-phone'); if (s.stage === 'lobby') problems.add('game crashed back to the lobby'); break; }
    if (Date.now() - t0 > 7 * 60e3) { problems.add('gave up after 7 minutes'); break; }
    if (s.key !== last && s.key != null) { last = s.key; n++; seen[s.phase] = (seen[s.phase] || 0) + 1; const start = Date.now(); pend = seen[s.phase] <= Number(arg('repeat', 2)) ? AT.map((ms) => ({ at: start + ms, name: `${String(n).padStart(2, '0')}-${s.phase}-${ms}`, key: s.key })) : []; if (pend.length) pend.push({ at: start + 900, name: `${String(n).padStart(2, '0')}-${s.phase}`, key: s.key, phone: true }); }
    for (const p of pend.slice()) if (Date.now() >= p.at) {
      pend.splice(pend.indexOf(p), 1);
      if (p.key !== last) continue;
      await shot(p.phone ? phone : tv, p.name + (p.phone ? '-phone' : '-tv'));
      const pg = p.phone ? phone : tv;
      const over = await pg.evaluate((tvp) => { const W = innerWidth, H = innerHeight, bad = []; document.querySelectorAll('#app *').forEach((e) => { if (e.closest('svg') || !e.childNodes.length || ![].some.call(e.childNodes, (c) => c.nodeType === 3 && c.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width) return; if (r.right > W + 2 || r.left < -2 || (tvp && (r.bottom > H + 2 || r.top < -2))) bad.push((e.className || e.tagName) + ': "' + e.textContent.slice(0, 30) + '"'); }); return bad.slice(0, 3); }, !p.phone).catch(() => []);
      over.forEach((o) => problems.add(`off screen on ${p.phone ? 'phone' : 'tv'} in ${s.phase}: ${o}`));
    }
    // The real phone answers after its picture is taken.
    const ps = await phone.evaluate(() => { const x = window.__jd.state; return x && x.game && !x.game.crowd ? { key: x.game.key, phase: x.game.phase, v: x.game.v, me: x.me.id, players: x.room.players } : null; }).catch(() => null);
    if (ps && ps.key === last && !pend.some((p) => p.phone)) { const sig = ps.key + JSON.stringify(ps.v); if (sig !== acted) { acted = sig; const d = bot.default(ps.v, { phase: ps.phase, me: ps.me, rand: rnd, players: ps.players }); if (d) for (const x of Array.isArray(d) ? d : [d]) await phone.evaluate(([k, y]) => window.__jd.send({ t: 'in', k, d: y }), [ps.key, x]); if (d) { await wait(250); if (seen[ps.phase] === 1) await shot(phone, `${String(n).padStart(2, '0')}-${ps.phase}-after-phone`); } } }
    await wait(80);
  }
  bots.forEach((b) => b.close());
  const e = srv.errors(); if (e) problems.add('server: ' + e.slice(0, 1200));
  await rm(path.join(ROOT, dist), { recursive: true, force: true });
} finally { await cleanup(); }
async function until2(f) { for (let i = 0; i < 100; i++) { const v = await f().catch(() => null); if (v) return v; await wait(60); } throw new Error('page did not load'); }
console.log(`pictures in ${path.relative(ROOT, out)}`);
console.log(problems.size ? 'PROBLEMS:\n' + [...problems].join('\n') : 'No problems found.');
process.exit(0);
