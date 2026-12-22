// node test/play.mjs <id|all> [--players 4] [--every 5] [--phone] [--port 4100] [--max 900] [--counts 2,3,4,5,8] [--from 0] [--to 9999] [--seedless]
// Plays whole games in a real browser with robots, on a stepped clock (fast, no waiting). Saves pictures to shots/<id>/ and one sheet per run.
import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { launch } from './browser.mjs';
import { buildAll } from '../build.mjs';
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { readdirSync, openSync, closeSync, unlinkSync, statSync } from 'node:fs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true; };
const ids = A[0] === 'all' ? readdirSync(path.join(ROOT, 'games')).filter((d) => d !== 'demo' && !d.startsWith('.')) : [A[0]];
const port = Number(opt('port', 4100)), every = Number(opt('every', 5)), max = Number(opt('max', 900)), dist = 'dist-' + port, LOCK = '/tmp/riot-browser.lock';
let bad = 0; const fail = (m) => { bad++; console.log('  FAIL', m); };
await buildAll({ out: dist, only: ids.join(',') });
for (;;) { try { closeSync(openSync(LOCK, 'wx')); break; } catch { try { if (Date.now() - statSync(LOCK).mtimeMs > 400000) unlinkSync(LOCK); } catch { /* gone */ } await wait(500); } } // one browser at a time on this small machine
const free = () => { try { unlinkSync(LOCK); } catch { /* gone */ } }; process.on('exit', free); process.on('SIGINT', () => process.exit(1)); process.on('SIGTERM', () => process.exit(1));
const srv = spawn('node', ['server/index.js'], { cwd: ROOT, env: { ...process.env, PORT: String(port), DIST: dist } }); let log = ''; srv.stdout.on('data', (d) => { log += d; }); srv.stderr.on('data', (d) => { log += d; process.stdout.write(d); });
process.on('exit', () => srv.kill()); for (let i = 0; i < 100 && !log.includes('Phones scan'); i++) await wait(50);
const b = await launch(), base = 'http://127.0.0.1:' + port;
for (const id of ids) {
  const meta = (await import(pathToFileURL(path.join(ROOT, 'games', id, 'meta.js')).href)).default;
  const counts = String(opt('counts', opt('players', Math.max(meta.min, Math.min(4, meta.max))))).split(',').map(Number);
  for (const n of counts) {
    const withPhone = !!opt('phone', false), shots = n === counts[0] && every > 0, dir = path.join(ROOT, 'shots', id); if (shots) { await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true }); }
    const cx = await b.newContext({ viewport: { width: 1280, height: 720 } }), tv = await cx.newPage(), seen = new Set();
    const hear = (who) => (m) => { if (/^(error|warning)$/.test(m.type()) && !/GPU|GL Driver|swiftshader|AudioContext|WebGL|preload|404/i.test(m.text())) { const t = who + ': ' + m.text().slice(0, 300); if (!seen.has(t)) { seen.add(t); fail(t); } } };
    tv.on('console', hear('tv')); tv.on('pageerror', (e) => fail('tv crashed: ' + (e.stack || e.message).slice(0, 400)));
    await tv.goto(`${base}/tv?manual=1&bots=${withPhone ? n - 1 : n}`); await tv.waitForFunction(() => window.__riot && window.__riot.room);
    let ph = null;
    if (withPhone) { const c2 = await b.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); ph = await c2.newPage(); ph.on('console', hear('phone')); ph.on('pageerror', (e) => fail('phone crashed: ' + (e.stack || e.message).slice(0, 400)));
      await ph.goto(base + '/' + await tv.evaluate(() => window.__riot.room.code)); await ph.fill('#name', 'Cash'); await ph.tap('#join'); await tv.waitForFunction((k) => window.__riot.everyone().length === k, n); }
    await tv.evaluate((g) => window.__riot.choose(g), id); await tv.evaluate(() => window.__riot.step(0.5));
    if (ph) { await ph.waitForSelector('#ready'); await wait(200); if (shots) { await tv.screenshot({ path: `${dir}/000-how-tv.jpg`, type: 'jpeg', quality: 80 }); await ph.screenshot({ path: `${dir}/000-how-phone.jpg`, type: 'jpeg', quality: 80 }); } await ph.tap('#ready'); await wait(ph ? 1900 : 100); }
    await tv.evaluate(() => { window.__riot.step(0.7); if (window.__riot.mode === 'how') window.__riot.step(31); });
    if (await tv.evaluate(() => window.__riot.mode) !== 'play') fail('did not start, mode ' + await tv.evaluate(() => window.__riot.mode));
    let t = 0, mode = 'play'; const t0 = Date.now(), chunk = shots ? every : 5;
    while (t < max && mode === 'play') {
      const on = shots && t >= Number(opt('from', 0)) && t <= Number(opt('to', 9999)); if (on) { await wait(Number(opt('settle', 60))); const f = String(Math.round(t * 10)).padStart(5, '0'); await tv.screenshot({ path: `${dir}/${f}-tv.jpg`, type: 'jpeg', quality: 80 }); if (ph) await ph.screenshot({ path: `${dir}/${f}-phone.jpg`, type: 'jpeg', quality: 80 }); }
      const r = await tv.evaluate(([s, look]) => { let r; const n = s * 4; for (let i = 0; i < n && (!r || r.mode === 'play'); i++) r = window.__riot.step(0.25, !look && i < n - 1); return r; }, [chunk, shots]); mode = r.mode; t += chunk; if (ph) await wait(15);
      if (Date.now() - t0 > 330000) { fail('too slow to test: ' + t + 's of game in 330s'); break; }
    }
    if (mode !== 'end') fail(`${n} players: game never ended (${t}s)`);
    else { await tv.evaluate(() => { for (let i = 0; i < 30; i++) window.__riot.step(0.25); }); await wait(700); if (shots) { await tv.screenshot({ path: `${dir}/99999-end-tv.jpg`, type: 'jpeg', quality: 80 }); if (ph) await ph.screenshot({ path: `${dir}/99999-end-phone.jpg`, type: 'jpeg', quality: 80 }); } }
    console.log(`${id} ${n} players: ${mode === 'end' ? 'finished' : 'STUCK'} at ~${t}s of game time (${Math.round((Date.now() - t0) / 1000)}s real)`);
    if (shots) spawn('python3', [path.join(ROOT, 'test/sheet.py'), dir], { stdio: 'inherit' });
    await cx.close(); if (ph) await ph.context().close();
  }
}
await b.close(); srv.kill(); await rm(path.join(ROOT, dist), { recursive: true, force: true }); free(); console.log(bad ? `${bad} problems` : 'all good'); process.exitCode = bad ? 1 : 0;
